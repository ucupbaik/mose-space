# Production Operations Platform — Data Architecture v2

## 1. Data baseline yang sudah diaudit

Sumber `Master_Database_Perlengkapan_Produksi_Full.xlsx` berisi 6 worksheet utama.
Setelah baris header/subheader dipisahkan dari data, terdapat **5.914 record equipment ber-ID**:

| Sumber | Record |
|---|---:|
| C1–C7 Komponen PC | 1.074 |
| C8 Peralatan Audio | 1.926 |
| C9 Visual/Kamera | 1.031 |
| C10 Capture/Switcher | 241 |
| C11 Komputasi/Network | 893 |
| C12 Pencahayaan | 749 |
| **Total** | **5.914** |

Terdapat **18.323 field `BELUM DIPROSES`** pada C8–C12. Nilai tersebut dipertahankan sebagai data sumber dan tidak boleh diisi secara spekulatif pada tahap import pertama.

## 2. Prinsip database

1. Satu database PostgreSQL untuk seluruh platform.
2. `projects`, `customers`, `users`, `equipment_models`, billing, files, dan audit menjadi shared core.
3. 7 menu utama tidak mempunyai database terpisah.
4. Excel menjadi sumber master inventory, bukan struktur database final.
5. Setiap baris Excel mempertahankan `source_sheet`, `source_id`, `source_row`, dan `raw_source` sehingga seluruh asal data dapat ditelusuri.
6. Spesifikasi penting dibuat sebagai subtype table agar dapat dipakai untuk compatibility engine, filter, kalkulator, dan budgeting.
7. Atribut yang belum divalidasi tetap nullable pada tabel terstruktur dan nilai asli tetap ada di JSONB.
8. Hapus data master menggunakan soft-delete/status, bukan DELETE fisik, kecuali data administratif yang memang aman dihapus.

## 3. Pemetaan Excel → database

| Sheet | Tabel utama | Subtype | Status import |
|---|---|---|---|
| C1 CPU | equipment_models | cpu_specs | terstruktur |
| C2 Motherboard | equipment_models | motherboard_specs | terstruktur |
| C3 RAM | equipment_models | ram_specs | terstruktur |
| C4 GPU/Chip/AIB | equipment_models | gpu_specs | sebagian perlu normalisasi |
| C5 Storage | equipment_models | storage_specs | terstruktur |
| C6 PSU | equipment_models | psu_specs | terstruktur |
| C7 Cooler | equipment_models | cooler_specs | terstruktur |
| C8 Audio | equipment_models | audio_specs | banyak field belum diproses |
| C9 Visual/Kamera | equipment_models | camera_specs | banyak field belum diproses |
| C10 Capture/Switcher | equipment_models | capture_switcher_specs | banyak field belum diproses |
| C11 Komputasi/Network | equipment_models | compute_network_specs | banyak field belum diproses |
| C12 Pencahayaan | equipment_models | lighting_specs | banyak field belum diproses |

## 4. Kenapa menggunakan `equipment_models` + subtype

Satu kamera dapat direferensikan oleh CamPlot, Live Setup, Rundown/Budget, dan Studio Planner tanpa menduplikasi baris.

Contoh:

`Sony FX6 → equipment_models → camera_specs`

Lalu:

`CamPlot → camplot_objects.equipment_id`

`Live Setup → live_setup_nodes.equipment_id`

`Budget → budget_lines.equipment_id`

## 5. Relasi antar 7 menu

### CamPlot → Live Setup
Kamera, lensa, dan objek shooting yang dipilih dalam CamPlot dapat dipetakan ke node video pada Live Setup.

### PC Build → Live Setup
Hasil PC Build dapat menjadi node komputasi/streaming/recording. Komponen yang dipilih berasal dari equipment master yang sama sehingga perubahan komponen dapat memicu compatibility check dan update kebutuhan node.

### Venue Planner → Studio Planner
Venue menyediakan geometri ruang, stage, posisi FOH, batas area, dan obstruction. Studio Planner memakai geometri tersebut untuk penempatan kamera, lighting, set, dan objek studio.

### Venue Planner → Live Setup
Geometri venue memengaruhi penempatan node, routing kabel, jarak antarnode, dan kebutuhan infrastructure path.

### Studio Planner → Live Setup
Objek studio dan lighting dapat diterjemahkan menjadi kebutuhan signal/power/control node.

### Rundown → Stage Timer
Rundown cue adalah source-of-truth jadwal. Stage Timer menggunakan binding ke `rundown_cues` agar timer tidak memiliki jadwal yang berbeda.

### Rundown/Budget → seluruh modul
Equipment yang digunakan modul dapat masuk ke budget; cue dapat memanggil state dari modul; actual cost dapat dibandingkan dengan planned cost.

## 6. Billing

Billing berada di shared core. Satu customer memiliki satu provider customer mapping, subscription/payment/invoice terpusat.

Alur:

`Checkout → provider → webhook_events → subscription/payment → entitlement → module access`

Browser tidak menjadi sumber kebenaran status pembayaran.

## 7. Role

### Admin
- kelola customer
- kelola user dan role
- kelola master equipment
- import Excel
- lihat dan koreksi data validasi
- akses seluruh project
- lihat billing
- lihat audit log
- konfigurasi sistem/integrasi

### User
- mengelola project yang dimiliki/diikutinya
- menggunakan 7 module
- menggunakan master equipment secara read-only
- membuat setup, rundown, budget, build, timer, dan planner
- tidak dapat menghapus customer global
- tidak dapat mengubah role
- tidak dapat mengakses audit log global

## 8. Deployment target

```text
Internet
  ↓
Cloudflare
  ↓
cloudflared (outbound tunnel)
  ↓
Nginx
  ↓
Application API + WebSocket
  ├── PostgreSQL
  ├── background worker
  └── object/file storage
```

Origin tidak perlu dibuka dengan inbound public port ketika memakai Cloudflare Tunnel. Cloudflare mendokumentasikan model outbound-only tersebut. Pastikan service URL tunnel menunjuk ke origin lokal yang benar, bukan ke hostname publik tunnel.

## 9. Runtime baseline

- Ubuntu LTS, sesuai server yang sudah ditetapkan.
- Node.js 24 LTS untuk baseline aplikasi server.
- PostgreSQL untuk data relational, JSONB, transaction, indexing, dan Row-Level Security.
- Nginx sebagai reverse proxy dan static asset layer.
- `cloudflared` sebagai public ingress melalui Cloudflare Tunnel.

## 10. Tahap pembangunan setelah schema dikunci

1. Migration SQL + seed categories.
2. Importer Excel dengan checksum, dry-run, validation report, rollback batch.
3. Auth + role + project/customer.
4. Home/Login/Dashboard/Projects.
5. Rundown & Budget.
6. Venue Planner.
7. Live Setup.
8. PC Build.
9. Studio Planner.
10. CamPlot.
11. Stage Timer.
12. Billing webhook + entitlements.
13. Audit/security hardening.
14. Nginx + Cloudflare deployment.

## 11. Aturan import Excel yang wajib

- Tidak menghapus data sumber.
- Tidak mengoreksi brand/model secara otomatis tanpa rules yang jelas.
- Tidak mengganti `BELUM DIPROSES` dengan nilai tebakan.
- Menyimpan checksum file.
- Menyimpan nomor baris sumber.
- Menyimpan raw row.
- Import harus idempotent berdasarkan `(source_sheet, source_id)`.
- Setiap batch memiliki jumlah inserted/updated/warning/error.
- Record yang belum tervalidasi diberi `needs_review=true`.

## 12. Keputusan final fase ini

Arsitektur data dianggap cukup matang untuk mulai fase implementasi karena:

- tujuh menu telah memiliki shared core;
- workbook telah dipetakan tanpa membuang data asli;
- PC Build dan Live Setup mempunyai jalur hubungan resmi;
- Stage Timer memakai Rundown sebagai sumber cue;
- Venue dan Studio mempunyai shared spatial context;
- Billing, entitlement, audit, dan role berada di shared core;
- server target tidak membutuhkan tujuh deployment atau tujuh database.
