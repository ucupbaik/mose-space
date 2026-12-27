# Arsitektur Master Web — 7 Menu Produksi Terintegrasi

## Status dokumen

Dokumen ini adalah **fase arsitektur dan validasi**, bukan implementasi web. Tidak ada kode produksi web yang dihasilkan pada fase ini. Tujuannya memastikan tujuh aplikasi referensi dapat menjadi satu sistem yang saling terhubung sebelum tahap development dimulai.

---

## 1. Hasil audit paket sumber

Paket sumber memiliki tepat tujuh folder aplikasi utama:

1. `CAMPLOT`
2. `LIVE SETUP`
3. `PC BUILD`
4. `RUNDUWN & BUDGET`
5. `STAGE TIMER`
6. `STUDIO PLANNER`
7. `VENUE PLANNER`

Masing-masing folder berisi beberapa varian mockup/console, desain sistem, serta halaman atau modal yang mendeskripsikan workflow aplikasi.

Workbook `Master_Database_Perlengkapan_Produksi_Full.xlsx` berisi 6 sheet master dengan total sekitar **5.922 record terisi** berdasarkan baris data yang memiliki ID.

Kelompok utama workbook:

| Sheet | Fungsi | Record terisi | Catatan |
|---|---|---:|---|
| C1-C7_Komponen_PC | CPU, motherboard, RAM, GPU, storage, PSU, cooler | 1.082 | Satu sheet berisi 7 sub-kelompok + beberapa header section |
| C8_Peralatan_Audio | Mikrofon, mixer, interface, headphone, processor, dll. | 1.926 | Paling lengkap secara atribut teknis |
| C9_Visual_Kamera | DSLR/mirrorless, camcorder, PTZ | 1.031 | Banyak atribut masih `BELUM DIPROSES` |
| C10_Capture_Switcher | Capture card, switcher/video mixer | 241 | Banyak atribut masih `BELUM DIPROSES` |
| C11_Komputasi_Network | PC/laptop produksi, switch, UPS, adapter, macro pad | 893 | Banyak atribut masih `BELUM DIPROSES` |
| C12_Pencahayaan | Lighting, key/fill/backlight/practical | 749 | Banyak atribut masih `BELUM DIPROSES` |

**Keputusan arsitektur:** workbook menjadi **master catalog terpusat**, bukan enam database yang berdiri sendiri.

---

## 2. Identitas tujuh menu utama

### 01 — CAMPLOT
Referensi fungsi: overhead camera plotting / director toolkit.

Fungsi inti yang harus dipertahankan:
- Project → Setup → plot.
- Kamera dengan sensor window, focal length dan field-of-view.
- Ground plan.
- Subject, set piece, lighting, text, annotation.
- Movement path.
- Inventory/roster.
- Viewfinder dan calculator sebagai sub-engine.
- Share/viewer dan report/export.

Sumber resmi CamPlot menjelaskan bahwa satu project dapat memiliki beberapa setup, dan Creator, Viewfinder, serta Calculators memakai satu account lintas aplikasi. https://camplot.studio/help

Arah folder implementasi:
`modules/camplot/`

### 02 — LIVE SETUP
Referensi fungsi: live-production wiring, signal routing, cable/BOM, patchbay dan Dante/AES67.

Fungsi inti:
- Workspace/Canvas wiring.
- Device nodes.
- Input/output ports.
- Signal routes.
- Cable cut sheet.
- BOM.
- Dante/AES67 patch matrix.
- Custom cable item.
- Routing validation dan conflict state.

Arah folder:
`modules/live-setup/`

### 03 — PC BUILD
Referensi fungsi: interactive 3D PC builder / part picker.

Fungsi inti:
- Part catalog.
- 3D build workspace.
- Compatibility.
- Power/wattage.
- Thermal/acoustic report.
- Price tracking.
- Completed builds.
- Export/telemetry.

BuildCores saat ini memposisikan produknya sebagai interactive 3D PC builder dengan compatibility, pricing, performance, dan ribuan model 3D. https://www.buildcores.com/

Arah folder:
`modules/pc-build/`

### 04 — RUNDOWN & BUDGET
Referensi fungsi: operasi event dengan rundown, cue, timecode, RAB/anggaran, negosiasi venue dan rekonsiliasi.

Fungsi inti:
- Rundown builder.
- Cue sheet.
- Agenda/session.
- Timecode.
- Live show-runner mode.
- Budget/RAB.
- Cost line item.
- Negotiation/adjustment.
- Reconciliation.
- PDF/Excel export.

Arah folder:
`modules/rundown-budget/`

### 05 — STAGE TIMER
Referensi fungsi: controller room, countdown/count-up, cue/timer display, flash message, share link/QR dan integrasi controller.

Fungsi inti:
- Room.
- Timer master.
- Speaker display.
- Cue list.
- Overtime/wrap warning.
- Flash message.
- Prompter.
- Remote/share links.
- Stream Deck/controller integration.
- Appearance, branding, alerts dan security.
- Pricing/event pass/billing state.

Arah folder:
`modules/stage-timer/`

### 06 — STUDIO PLANNER
Referensi fungsi: virtual studio setup, stage zoning, DMX/RDM patching, lighting cue sequencer.

Fungsi inti:
- Studio/scene.
- Stage zones.
- Fixtures.
- DMX universe.
- RDM addressing.
- Auto patching.
- Lighting presets.
- Cue sequence.
- Blackout/emergency state.
- House/work lights.

Arah folder:
`modules/studio-planner/`

### 07 — VENUE PLANNER
Referensi fungsi: venue blueprint, CAD-like technical plan, rigging, elevation/section, load check.

Fungsi inti:
- Venue/site.
- 2D plan.
- Elevation/section.
- Layers.
- Dimensions.
- Rigging points.
- Load/safety calculations.
- Technical report.
- Multi-perspective/3D view.

Arah folder:
`modules/venue-planner/`

---

## 3. Arsitektur yang dipilih

### Model: Modular Monolith + Shared Platform

Jangan membuat tujuh aplikasi dengan tujuh backend dan tujuh database. Untuk server laptop Ubuntu + Nginx + Cloudflare Tunnel, model tersebut terlalu berat dan akan memperbesar titik kegagalan.

Gunakan satu platform aplikasi dengan tujuh modul domain:

```text
Internet
   |
Cloudflare
   |
Cloudflare Tunnel (cloudflared)
   |
Nginx Reverse Proxy
   |
+-------------------------------+
| Application Platform          |
|                               |
| Web UI / React + TypeScript   |
| API / TypeScript              |
| Realtime/WebSocket layer      |
| Background jobs               |
+---------------+---------------+
                |
        PostgreSQL database
                |
        File/Object storage
```

Cloudflare Tunnel cocok dengan arsitektur ini karena origin tidak perlu memiliki public IP/listener inbound; `cloudflared` membuat koneksi outbound ke jaringan Cloudflare. https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/

### Runtime baseline

- Ubuntu LTS yang sudah terpasang di server dipertahankan; jangan melakukan upgrade OS hanya demi aplikasi.
- Node.js 24 LTS sebagai baseline runtime produksi karena statusnya LTS pada September 2026. https://nodejs.org/en/about/previous-releases
- PostgreSQL sebagai database utama.
- Nginx sebagai reverse proxy.
- `cloudflared` sebagai public ingress.
- Satu service aplikasi utama + worker seperlunya.

Ubuntu 24.04 LTS tetap mendapat standard security maintenance sampai Mei 2029; Ubuntu 26.04 LTS dirilis April 2026 dan mendapat standard maintenance sampai Mei 2031. https://ubuntu.com/about/release-cycle

---

## 4. Struktur repository yang direkomendasikan

```text
production-os/
├── app/
│   ├── (public)/
│   │   ├── home/
│   │   ├── login/
│   │   └── pricing/
│   │
│   ├── (protected)/
│   │   ├── dashboard/
│   │   ├── projects/
│   │   ├── camplot/
│   │   ├── live-setup/
│   │   ├── pc-build/
│   │   ├── rundown-budget/
│   │   ├── stage-timer/
│   │   ├── studio-planner/
│   │   └── venue-planner/
│   │
│   └── admin/
│       ├── customers/
│       ├── users/
│       ├── billing/
│       ├── equipment/
│       ├── audit-logs/
│       └── system/
│
├── modules/
│   ├── camplot/
│   ├── live-setup/
│   ├── pc-build/
│   ├── rundown-budget/
│   ├── stage-timer/
│   ├── studio-planner/
│   └── venue-planner/
│
├── core/
│   ├── auth/
│   ├── billing/
│   ├── projects/
│   ├── customers/
│   ├── equipment/
│   ├── files/
│   ├── notifications/
│   ├── audit/
│   ├── realtime/
│   └── permissions/
│
├── database/
│   ├── migrations/
│   ├── seed/
│   └── imports/
│
└── storage/
    ├── uploads/
    ├── exports/
    └── reports/
```

**Makna tujuh folder menu:** folder `modules/*` adalah boundary domain tujuh menu. `core/*` bukan menu tambahan; ia adalah layanan bersama supaya seluruh modul menggunakan account, project, equipment catalog, billing dan audit yang sama.

---

## 5. Shell UI bersama

### Halaman 1 — Landing/Home

Urutan:

```text
Hero
→ 7 capability cards
→ contoh workspace
→ workflow "one project / seven tools"
→ equipment catalog
→ pricing
→ security
→ CTA login/register
```

### Halaman 2 — Login

Satu halaman login untuk semua modul. Visual mengikuti pola auth modern pada referensi CamPlot: brand/header, sign-in provider buttons, email/password, forgot password, create account dan legal links. CamPlot juga menggunakan satu account untuk Creator, Viewfinder dan Calculators. https://camplot.studio/

Backend login tetap satu sumber identitas:

```text
users
 ├─ sessions
 ├─ auth_accounts
 └─ role = admin | user
```

### Halaman 3 — Dashboard Utama

Dashboard bukan ringkasan satu modul saja. Ia menjadi control center project.

Kartu KPI:
- Active Projects
- Upcoming Event
- Pending Payment
- Equipment Assigned
- Active Timers
- Open Cues / Warnings
- Storage / Reports

Widget project:
- timeline project
- latest activity
- module completion
- equipment usage
- budget burn
- upcoming stage cues

### Halaman 4 — Projects

Project menjadi pusat relasi tujuh menu.

```text
Project
 ├─ Overview
 ├─ Customer
 ├─ Event details
 ├─ Venue
 ├─ Schedule
 ├─ Equipment
 ├─ Financials
 └─ Seven modules
```

---

## 6. Struktur database inti

### Identity & authorization

#### users
- `id UUID PK`
- `email UNIQUE`
- `password_hash nullable`
- `full_name`
- `role ENUM('admin','user')`
- `status`
- `last_login_at`
- `created_at`
- `updated_at`

#### auth_accounts
Untuk Google/Apple/credential provider tanpa mengubah identitas user.

#### sessions
Session/token server-side.

### Customer

#### customers
- `id`
- `primary_user_id nullable`
- `company_name`
- `contact_name`
- `email`
- `phone`
- `billing_address`
- `tax_id nullable`
- `status`

### Project

#### projects
- `id`
- `customer_id`
- `name`
- `slug`
- `event_type`
- `status`
- `start_at`
- `end_at`
- `venue_id nullable`
- `created_by`
- `created_at`
- `updated_at`

#### project_members
- `project_id`
- `user_id`
- `membership_type`

### Equipment master

#### equipment_categories
- `id`
- `code`
- `name`
- `module_hint`

#### equipment_models
- `id UUID`
- `legacy_id UNIQUE`
- `category_id`
- `brand`
- `model_name`
- `equipment_type`
- `source_sheet`
- `source_row`
- `specs JSONB`
- `notes`
- `data_quality_status`
- `created_at`
- `updated_at`

#### equipment_import_batches
- `id`
- `filename`
- `checksum`
- `imported_at`
- `imported_by`

#### equipment_import_rows
Raw preservation table untuk menjaga nilai Excel sebelum normalisasi.

### Project equipment

#### project_equipment
- `id`
- `project_id`
- `equipment_model_id`
- `quantity`
- `asset_tag nullable`
- `status`
- `location`
- `assigned_to nullable`
- `notes`

Inilah tabel yang membuat satu alat dapat dipakai oleh beberapa modul pada project yang sama tanpa menggandakan master item.

---

## 7. Database modul 01 — CamPlot

#### camplot_setups
`project_id, name, version, status`

#### camplot_ground_plans
`setup_id, file_id, source_type, scale, units`

#### camplot_objects
`setup_id, object_type, x, y, rotation, z_index, properties JSONB`

`object_type` dapat berupa:
- camera
- subject
- light
- set
- picture
- text
- annotation
- path

#### camplot_camera_configs
`object_id, equipment_model_id, sensor_window, focal_length, aperture, lens_name, shot_type`

#### camplot_roster
`setup_id, user_id/customer contact, role`

#### camplot_shares
`setup_id, token, permission, expires_at`

---

## 8. Database modul 02 — Live Setup

#### live_workspaces
`project_id, name`

#### live_nodes
`workspace_id, equipment_model_id nullable, node_type, x, y, metadata JSONB`

#### live_ports
`node_id, port_name, direction, protocol, connector_type`

#### live_connections
`workspace_id, source_port_id, destination_port_id, signal_type, status`

#### live_cables
`workspace_id, cable_type, length, quantity, endpoints, label`

#### live_bom_items
`workspace_id, equipment_model_id/custom_item, qty, unit_cost`

#### live_patch_matrix
`workspace_id, matrix_type, payload JSONB`

---

## 9. Database modul 03 — PC Build

#### pc_builds
`project_id nullable, name, status, total_price, total_wattage`

#### pc_build_items
`build_id, equipment_model_id, component_type, qty, selected_specs JSONB`

#### pc_compatibility_checks
`build_id, rule_type, status, message`

#### pc_benchmark_snapshots
`build_id, metric, value, source, captured_at`

#### pc_thermal_reports
`build_id, profile, temperature JSONB, noise JSONB, generated_file_id`

Sumber catalog PC tetap berasal dari master inventory, sementara build adalah konfigurasi project-specific.

---

## 10. Database modul 04 — Rundown & Budget

#### rundowns
`project_id, version, status, title`

#### rundown_items
`rundown_id, sequence_no, start_timecode, duration, segment, cue_type, notes, status`

#### rundown_cues
`rundown_item_id, target_module, target_entity_id, action_type, payload JSONB`

#### budgets
`project_id, revision, approved_total, status`

#### budget_items
`budget_id, category, description, qty, unit_price, amount, vendor_id nullable, equipment_model_id nullable`

#### budget_adjustments
`budget_id, reason, delta, approved_by`

#### budget_reconciliations
`budget_id, planned, committed, actual, variance`

Ini adalah orchestrator utama schedule + cost.

---

## 11. Database modul 05 — Stage Timer

#### stage_rooms
`project_id, room_code, title, status`

#### stage_timers
`room_id, name, mode, duration_ms, status, color_state`

#### stage_cues
`room_id, sequence_no, target_time, action, payload JSONB`

#### stage_displays
`room_id, display_type, share_token, settings JSONB`

#### stage_messages
`room_id, message, priority, expires_at`

#### stage_integrations
`room_id, provider, config JSONB, status`

#### stage_event_passes
`room_id, package_id, started_at, expires_at`

---

## 12. Database modul 06 — Studio Planner

#### studios
`project_id, name, dimensions JSONB`

#### studio_zones
`studio_id, zone_type, geometry JSONB`

#### studio_fixtures
`studio_id, equipment_model_id, fixture_type, position JSONB, rotation JSONB, dmx_address`

#### dmx_universes
`studio_id, universe_no, protocol, ip_address nullable`

#### dmx_patches
`universe_id, fixture_id, channel_start, channel_count`

#### lighting_cues
`studio_id, cue_no, name, duration, commands JSONB`

#### studio_emergency_states
`studio_id, state_type, commands JSONB`

---

## 13. Database modul 07 — Venue Planner

#### venues
`customer_id nullable, name, address, latitude nullable, longitude nullable`

#### venue_plans
`venue_id, project_id nullable, version, units, scale`

#### venue_layers
`plan_id, name, layer_type, visible`

#### venue_objects
`layer_id, object_type, geometry JSONB, properties JSONB`

#### rigging_points
`plan_id, x, y, z, capacity_kg, point_type, status`

#### load_checks
`plan_id, point_id, calculated_load, safety_factor, result`

#### venue_reports
`plan_id, report_type, file_id`

---

## 14. Billing/payment architecture

### Prinsip

Semua tujuh modul **tidak memiliki payment gateway masing-masing**.

Satu Billing Core menjadi pintu pembayaran:

```text
Module / Pricing Page
       |
       v
Billing Core
       |
Stripe Checkout
       |
Stripe webhook
       v
billing_* tables
       |
subscription / payment / entitlement
       |
All seven modules
```

Stripe Checkout menyediakan hosted payment page dan mendukung one-time maupun subscription payment. Stripe juga menyediakan customer portal dan webhook untuk perubahan status subscription/payment yang terjadi secara asynchronous. https://docs.stripe.com/payments/checkout https://docs.stripe.com/connect/subscriptions

### Tabel billing

- `billing_customers`
- `billing_products`
- `billing_prices`
- `billing_subscriptions`
- `billing_payments`
- `billing_invoices`
- `billing_webhook_events`
- `billing_entitlements`

### Kenapa webhook wajib

UI pembayaran tidak boleh menjadi sumber kebenaran. Status akses user/project ditentukan dari webhook Stripe yang diverifikasi lalu disimpan di database. Ini penting untuk payment success, gagal, refund, renewal, cancel dan subscription state change.

### Model paket yang disarankan

```text
FREE
PRO
TEAM / BUSINESS
EVENT PASS
```

Namun harga dan nama final belum dikunci pada fase arsitektur.

---

## 15. Role & permission matrix

| Area | Admin | User |
|---|---:|---:|
| Login/logout | ✓ | ✓ |
| Dashboard pribadi | ✓ | ✓ |
| Melihat project sendiri | ✓ | ✓ |
| Membuat project | ✓ | ✓ |
| Edit project sendiri | ✓ | ✓ |
| Hapus project | ✓ | Terbatas ke project milik sendiri dengan soft-delete |
| Mengelola customer | ✓ | Tidak |
| Hapus customer | ✓ | Tidak |
| Melihat seluruh customer | ✓ | Tidak |
| Master equipment | ✓ | Read-only |
| Edit master equipment | ✓ | Tidak |
| Import Excel | ✓ | Tidak |
| Billing overview semua customer | ✓ | Hanya billing dirinya |
| Membuat payment | ✓ | ✓ |
| Melihat audit log | ✓ | Hanya aktivitas sendiri/project yang diizinkan |
| Menghapus log | Tidak dianjurkan | Tidak |
| Manage user role | ✓ | Tidak |
| Manage system settings | ✓ | Tidak |
| Tujuh module workspace | ✓ | ✓ sesuai project access |

Audit log sebaiknya append-only. Admin dapat melihat dan memfilter log, tetapi bukan menghapus histori operasional.

PostgreSQL Row-Level Security dapat dipakai sebagai lapisan kedua untuk memastikan query hanya melihat baris yang diizinkan; PostgreSQL menerapkan policy per-row pada SELECT/INSERT/UPDATE/DELETE ketika RLS diaktifkan. https://www.postgresql.org/docs/current/ddl-rowsecurity.html

---

## 16. Hubungan tujuh menu — inti dari sistem

### Project adalah hub utama

```text
                    PROJECT
                       |
       +---------------+----------------+
       |               |                |
     CUSTOMER        VENUE          EQUIPMENT
       |               |                |
       |               |                +-- Master Catalog
       |               |                       |
       |               +--------+--------------+---------------+
       |                        |              |               |
       v                        v              v               v
  RUNDOWN & BUDGET        CAMPLOT       STUDIO PLANNER    LIVE SETUP
       |                    |                |               |
       |                    |                |               |
       +--------------------+----------------+---------------+
                            |
                       STAGE TIMER
                            |
                      Live execution

                     PC BUILD berada di
                 sisi technical infrastructure
          dan dapat memasok node/device ke Live Setup.
```

---

## 17. Contoh relasi lintas-menu yang harus benar-benar bekerja

### A. PC Build → Live Setup

Contoh:

```text
PC Build
"Streaming PC #01"
CPU + GPU + RAM + Capture + NIC
         |
         v
Live Setup
Node: STREAM-PC-01
Inputs: HDMI/SDI/NDI/Audio/Network
Outputs: OBS/vMix/Encoder/Recorder
```

PC Build menghasilkan **logical equipment configuration**. Live Setup menggunakan build tersebut sebagai satu node atau sebagai kumpulan komponen teknis.

### B. PC Build → Stage Timer

PC yang menjalankan OBS/vMix atau browser controller dapat ditetapkan sebagai host/controller untuk Stage Timer. Hasilnya bukan duplikasi PC, melainkan referensi ke equipment/build yang sama.

### C. Venue Planner → Studio Planner

Venue Planner menentukan:
- ukuran ruangan
- area panggung
- rigging point
- ceiling height
- safety zone

Studio Planner mengimpor konteks tersebut untuk:
- menempatkan lighting fixture
- menentukan DMX layout
- membuat stage zones
- memeriksa clearance

### D. Venue Planner → Live Setup

Ukuran venue juga mempengaruhi:
- estimasi panjang cable
- routing path
- FOH/technical position
- network node placement
- audio/video cable BOM

### E. Studio Planner → Live Setup

Lighting cue yang dibuat pada Studio Planner dapat menghasilkan kebutuhan teknis:

```text
Lighting Cue
   -> Fixture list
   -> DMX universe
   -> Network path
   -> Live Setup node
   -> Patch / cable / port map
```

### F. CamPlot → Live Setup

Kamera yang digunakan pada CamPlot dapat dipilih dari master equipment. Kamera yang sama direferensikan di Live Setup untuk:
- input video
- SDI/HDMI path
- tally
- intercom
- recorder/CCU

### G. CamPlot → Studio Planner

Posisi kamera dan shot dapat menjadi referensi terhadap fixture lighting. Ini memungkinkan planner melihat apakah kamera memasuki area lampu/rigging yang bermasalah.

### H. Rundown & Budget → seluruh modul

Rundown adalah **temporal orchestrator**.

Contoh cue:

```text
00:00:00 OPEN
  -> Stage Timer START
  -> Studio Planner CUE 01
  -> Live Setup route PRESET-A
  -> CamPlot shot CAM-A/CAM-B reference
```

Budget menjadi **financial orchestrator**:

```text
Equipment selected in modules
        |
        v
Budget line items
        |
        v
Vendor / rental / cost
        |
        v
Project financials
```

### I. Stage Timer → Rundown

Stage Timer sebaiknya membaca cue dari rundown, bukan membuat daftar waktu terpisah. Dengan begitu satu perubahan rundown dapat memperbarui timer.

---

## 18. Alur kerja project end-to-end

```text
1. Admin/User login
        |
2. Create Project
        |
3. Select Customer
        |
4. Select/plan Venue
        |
5. Create Rundown + Budget
        |
6. Open Venue Planner
        |
7. Open Studio Planner
        |
8. Open CamPlot
        |
9. Build production PCs
        |
10. Open Live Setup
        |
11. Generate Stage Timer cues
        |
12. Validate dependencies
        |
13. Freeze version
        |
14. Execute event
        |
15. Collect logs / actual costs
        |
16. Export final report
```

---

## 19. Data import Excel → database

### Jangan melakukan import seperti ini

```text
Excel sheet -> satu tabel mentah tanpa relasi -> selesai
```

Karena hasilnya sulit dicari, sulit dipakai lintas modul dan akan memaksa duplikasi data.

### Strategi yang benar

```text
Excel
  |
  v
Import Parser
  |
  +--> Raw snapshot
  |
  +--> Normalized equipment_models
  |
  +--> category mapping
  |
  +--> brand mapping
  |
  +--> data quality flags
  |
  v
Master Equipment Catalog
```

### Raw preservation

Setiap record memiliki:
- nama file sumber
- sheet sumber
- nomor baris sumber
- legacy ID
- raw payload
- timestamp import

Dengan demikian jika nanti sebuah field teknis diperbaiki, nilai Excel asli tetap dapat diaudit.

### `BELUM DIPROSES`

Nilai ini harus disimpan apa adanya pada import pertama dan diberi status:

```text
data_quality_status = needs_review
```

Jangan menggantinya dengan nilai teknis yang tidak diverifikasi.

---

## 20. Search & equipment matching

Supaya tujuh modul bisa menggunakan satu inventory:

### User searches

```text
"Sony FX6"
```

System menemukan:

```text
equipment_models
legacy_id = VISxxxx
brand = Sony
model_name = Sony FX6
```

Lalu modul dapat memakai item yang sama:

```text
CamPlot        -> camera body
Live Setup     -> video node
Rundown        -> equipment reference
Budget         -> cost line
Project Assets -> assigned asset
```

Ini adalah alasan master equipment harus berada di `core/equipment`, bukan di folder menu masing-masing.

---

## 21. Realtime architecture

Realtime hanya dipakai untuk bagian yang benar-benar membutuhkan live state:

- Stage Timer.
- Rundown show-runner.
- Live Setup signal status.
- Collaborative CamPlot edits.
- Studio cue states.
- Venue collaborative editing jika diperlukan.

Database tetap menjadi source of truth; WebSocket menjadi transport state, bukan database kedua.

```text
Browser A ----\
Browser B ----- WebSocket ---- API ---- PostgreSQL
Controller ----/
```

---

## 22. File storage

File besar jangan disimpan sebagai blob besar di tabel PostgreSQL jika tidak dibutuhkan.

Gunakan object/file storage lokal yang terstruktur:

```text
storage/uploads/
  projects/{project_id}/
  venue-plans/{plan_id}/
  ground-plans/{setup_id}/
  reports/{project_id}/
  exports/{project_id}/
```

Database hanya menyimpan metadata file:
- id
- path/key
- mime
- size
- checksum
- owner/project
- created_at

---

## 23. Audit trail

Setiap tindakan sensitif wajib masuk `audit_logs`:

- login
- logout
- password change
- role change
- create/update/delete customer
- project create/delete/archive
- equipment import
- master equipment edit
- payment events
- subscription change
- export report
- permission change
- module destructive action

Kolom minimal:

`id, actor_user_id, action, entity_type, entity_id, project_id, ip_hash, user_agent, payload_json, created_at`

---

## 24. Admin Console

Menu Admin tidak menjadi salah satu dari tujuh aplikasi. Ia menjadi area sistem.

```text
ADMIN
├── Overview
├── Customers
├── Users & Roles
├── Projects
├── Equipment Master
├── Excel Imports
├── Payments & Subscriptions
├── Audit Logs
├── File Storage
├── System Health
└── Integration Settings
```

### Admin wajib bisa

- tambah/edit/nonaktifkan customer
- melihat seluruh project
- menghapus customer secara soft-delete
- melihat seluruh payment
- melihat webhook status
- import ulang master Excel
- memeriksa record `needs_review`
- melihat audit log
- mengontrol integrasi
- melihat service health

### Yang tidak disarankan

- hard-delete audit logs
- menyimpan secret payment dalam database aplikasi
- menyimpan nomor kartu
- mencampur production data dengan master catalog

---

## 25. UI strategy agar "persis seperti aslinya" namun tetap menjadi satu produk

Kesalahan yang harus dihindari adalah membuat seluruh tujuh aplikasi menjadi satu warna generik. Mockup asli justru menunjukkan identitas visual berbeda per instrumen.

### Global shell

Tetap sama:
- header
- login
- user menu
- project switcher
- notifications
- command search
- breadcrumb
- modal system
- toast
- admin shell

### Module accent

| Modul | Accent utama |
|---|---|
| CamPlot | Amber / `#F2B64F` |
| Live Setup | Blue / `#4D8EFF` |
| PC Build | Electric Magenta / `#FA005E` |
| Rundown & Budget | Slate + Blue selection / `#2563EB` |
| Stage Timer | Broadcast Teal / `#0F766E` |
| Studio Planner | Cyan / `#00E5FF` |
| Venue Planner | Blueprint Blue-Cyan / `#0EA5E9` |

Tipografi tetap dapat mengikuti identitas mockup setiap modul, sementara body/shared admin memakai Inter dan data telemetry memakai JetBrains Mono.

---

## 26. Halaman yang dibuat terlebih dahulu pada fase development

### Fase 0 — Foundation

1. Landing/Home.
2. Login.
3. Register/Forgot Password.
4. Main Dashboard.
5. Project list.
6. Project detail shell.
7. Global navigation.
8. User role middleware.
9. Database migration.
10. Master equipment import.

### Fase 1 — Core project

1. Customer.
2. Project.
3. Equipment assignment.
4. File storage.
5. Audit log.
6. Billing.

### Fase 2 — Tujuh menu

Urutan implementasi yang disarankan:

1. Rundown & Budget — menjadi temporal/financial backbone.
2. Venue Planner — menjadi spatial backbone.
3. Live Setup — menjadi technical routing backbone.
4. PC Build — menghasilkan compute nodes.
5. Studio Planner — lighting/studio layer.
6. CamPlot — camera layer.
7. Stage Timer — live execution layer.

Alasan Stage Timer ditempatkan terakhir adalah karena ia akan paling kuat ketika rundown, cue, integration dan project context sudah tersedia.

---

## 27. Definition of Done sebelum web boleh dibuat

Web **belum boleh dianggap siap dibuat** sebelum seluruh item berikut disetujui:

- [ ] Nama 7 menu final.
- [ ] Sitemap final.
- [ ] Global shell final.
- [ ] Login UI final.
- [ ] Role admin/user final.
- [ ] Customer model final.
- [ ] Project model final.
- [ ] Equipment master final.
- [ ] Mapping 6 sheet Excel ke database final.
- [ ] Semua `legacy_id` unik dan terindeks.
- [ ] Rule `needs_review` untuk placeholder final.
- [ ] Hubungan Project ↔ 7 module final.
- [ ] PC Build ↔ Live Setup final.
- [ ] Venue Planner ↔ Studio Planner final.
- [ ] CamPlot ↔ Live Setup final.
- [ ] Rundown ↔ Stage Timer final.
- [ ] Rundown ↔ Studio/Live/CamPlot cue model final.
- [ ] Billing/Stripe final.
- [ ] Webhook payment final.
- [ ] Audit log final.
- [ ] File storage final.
- [ ] Ubuntu/Nginx/Cloudflare deployment target final.

---

# Kesimpulan arsitektur

Sistem yang paling tepat bukan tujuh website yang saling menempel, tetapi **satu Production Operations Platform** dengan tujuh domain workspace yang memakai satu identitas, satu project, satu equipment catalog, satu billing core dan satu audit trail.

```text
                     PRODUCTION OPERATIONS PLATFORM

      +----------------------------------------------------------+
      |                    GLOBAL PLATFORM                        |
      | Auth | Customers | Projects | Equipment | Billing | Log |
      +----------------------------------------------------------+
             |        |          |         |         |        |
             v        v          v         v         v        v
         CAMPLOT   LIVE SETUP  PC BUILD  RUNDOWN  STAGE    STUDIO    VENUE
                                            TIMER    PLANNER  PLANNER

      Semua menu memakai Project + Equipment + Customer + Billing
                     sebagai shared business context.
```

Tahap berikutnya setelah arsitektur ini disetujui adalah **membuat schema SQL/migrations + import mapper Excel + kontrak API + wireframe halaman Home/Login/Dashboard/Project**, baru setelah itu implementasi tujuh workspace dimulai.

## Sumber riset web

1. CamPlot Studio — Home / account / pricing / integrated apps: https://camplot.studio/
2. CamPlot Help & FAQ — project/setup and application relationships: https://camplot.studio/help
3. CamPlot Creator — creator workflow and camera/lighting tools: https://camplot.studio/creator
4. CamPlot Calculators — calculator model and shared account: https://camplot.studio/calculators
5. BuildCores — 3D PC builder, compatibility, pricing and models: https://www.buildcores.com/
6. Ubuntu Release Cycle — LTS lifecycle: https://ubuntu.com/about/release-cycle
7. Node.js Releases — current supported/LTS versions: https://nodejs.org/en/about/previous-releases
8. Cloudflare Tunnel — outbound-only origin connectivity: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/
9. Stripe Checkout — hosted checkout and subscription payments: https://docs.stripe.com/payments/checkout
10. Stripe Billing — customer portal and subscription webhooks: https://docs.stripe.com/connect/subscriptions
11. PostgreSQL Row-Level Security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
