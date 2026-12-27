# Spesifikasi Teknis — Sistem Web Scoreboard Multi-Olahraga Real-Time
**Versi:** 1.1 | **Status:** Draft untuk tim developer | **Terakhir diperbarui:** 19 September 2026

---

## 1. Ringkasan Sistem
Platform web untuk mengelola turnamen multi-olahraga (20 cabang) secara real-time, terdiri dari 4 antarmuka utama:

| Antarmuka | Pengguna | Perangkat Utama |
| :--- | :--- | :--- |
| **Dashboard Admin** | Panitia / Admin | Laptop / Desktop |
| **Panel Kontrol (Controller)** | Wasit / Operator | Tablet / HP (Landscape) |
| **Output Live (Overlay, Full View)** | Broadcast / Jumbotron / Audiens | TV, LED, OBS |
| **Bracket & Halaman Publik** | Penonton | HP / Laptop (View-only) |

### Karakteristik Non-Negosiabel:
- **Real-time < 100ms** antara aksi wasit dan tampilan di layar publik.
- **Zero-Scroll** pada halaman Output Live (`height: 100vh; overflow: hidden;`, menggunakan unit `vmin`).
- **Dynamic Template Engine**: Satu basis kode, UI berubah otomatis sesuai olahraga yang dipilih.
- **Access Control**: Pembatasan jumlah koneksi per tautan (link), dilengkapi dengan waiting room yang dapat dikustomisasi.
- **Tema**: Gelap/Terang otomatis + override manual, kecuali Output Live (selalu mode gelap/transparan).

---

## 2. Tech Stack

| Layer | Teknologi | Alasan |
| :--- | :--- | :--- |
| **Frontend** | React.js (Vite) + Tailwind CSS | Reaktif, cepat dikembangkan, mudah di-theme via CSS variables. |
| **Realtime** | Socket.IO (WebSocket) + Rooms | Isolasi data per pertandingan, fallback ke long-polling otomatis. |
| **Backend API** | Node.js + Express.js | Satu bahasa dengan frontend, ekosistem matang. |
| **DB Persisten** | PostgreSQL | Data tim, pemain, riwayat pertandingan, relasi turnamen. |
| **DB In-Memory** | Redis | Skor & timer live, hitungan koneksi aktif untuk kontrol akses, sub-milidetik. |
| **Streaming Kamera** | WebRTC + HTML5 Canvas | Gabungkan video wasit + overlay grafis langsung di browser klien. |
| **Auth Admin** | JWT (access + refresh token) | Stateless, cocok untuk beberapa admin/turnamen sekaligus. |
| **Deployment** | Docker Compose | Mudah direplikasi di server manapun (`app` + `postgres` + `redis` + `nginx`). |

---

## 3. Arsitektur & Alur Data

### Diagram Alur
```text
[ Dashboard Admin ] --(REST)--> [ Express API ] --(Write)--> [ PostgreSQL ]
                                      |
[ Controller Wasit ] --(Socket)--> [ Socket.IO Gateway ] --(Update)--> [ Redis (Live State) ]
                                      |
                                      +--(Broadcast Room)--> [ Output Live / Jumbotron ]
                                      +--(Broadcast Room)--> [ Live Overlay OBS ]
                                      +--(Broadcast Room)--> [ Bracket Publik ]
```

### Alur Satu Aksi (Contoh: Gol)
1. Wasit menekan tombol skor di Controller → `socket.emit('match:goal', {roomId, team, playerId, timestamp})`.
2. Server memvalidasi otoritas pengirim (token wasit terikat ke `roomId`).
3. Redis di-update (skor + play-by-play list) — menjadi *source of truth* selama pertandingan live.
4. Server mem-broadcast `io.to(roomId).emit('state:update', payload)` ke semua klien di room tersebut.
5. Setiap klien merender ulang bagian UI yang relevan tanpa reload.
6. Event juga ditulis secara async ke PostgreSQL untuk arsip (tidak memblokir broadcast).

> **Prinsip Penting:** Redis = state real-time selama match berlangsung; PostgreSQL = catatan permanen setelah/selama match untuk arsip, statistik, dan bracket publik.

---

## 4. Skema Database

### PostgreSQL (Data Permanen)
```sql
-- Inti
CREATE TABLE tournaments (id, name, sport_code, bracket_type, viewer_capacity, created_by, created_at);
CREATE TABLE teams (id, tournament_id, name, short_code, logo_url, primary_color, secondary_color);
CREATE TABLE players (id, team_id, full_name, jersey_number, jersey_name, position, photo_url, is_active);

-- Pertandingan
CREATE TABLE matches (id, tournament_id, team_a_id, team_b_id, sport_code, round, status /* scheduled|live|paused|ended */, score_a, score_b, started_at, ended_at);
CREATE TABLE match_events (id, match_id, type /* goal|card|sub|foul|timeout|... */, player_id, team_id, minute, payload_json, created_at);
CREATE TABLE match_periods (id, match_id, period_label /* 1H/2H/Q1/Set1/... */, start_time, end_time);

-- Bracket
CREATE TABLE bracket_nodes (id, tournament_id, round_number, slot_number, match_id, next_node_id);

-- Akses & Link
CREATE TABLE share_links (id, match_id, type /* controller|jumbotron|overlay|bracket */, token, device_limit, current_connections, waiting_message, created_at);

-- Admin
CREATE TABLE admin_users (id, email, password_hash, role);
```

### Redis (In-Memory per Pertandingan Aktif)
Key format: `match:{roomId}`
- `match:{roomId}:state` → **HASH** (`score_a`, `score_b`, `period`, `timer_ms`, `status`)
- `match:{roomId}:events` → **LIST** (log ringkas untuk replay ke klien baru)
- `match:{roomId}:clients` → **Socket.IO Room** (dipakai untuk `clientsCount`)
- `match:{roomId}:waiting` → **STRING** (pesan waiting room aktif saat ini)

---

## 5. Kontrak Event WebSocket (Socket.IO)

### 5.1 Klien → Server
| Event | Payload | Keterangan |
| :--- | :--- | :--- |
| `join:room` | `{roomId, role, token}` | role: referee, viewer, admin |
| `match:score` | `{roomId, team, delta, playerId?}` | delta bisa +1/+2/+3/-1 |
| `match:card` | `{roomId, team, playerId, cardType}` | cardType: yellow/red |
| `match:sub` | `{roomId, team, playerOutId, playerInId}` | Pertukaran pemain |
| `match:timer` | `{roomId, action}` | action: play/pause/reset/+injury |
| `match:period` | `{roomId, nextPeriod}` | Ganti babak/set/kuarter |
| `admin:broadcast_message` | `{roomId, text, backgroundUrl?}` | Override waiting room real-time |

### 5.2 Server → Klien
| Event | Payload | Diterima oleh |
| :--- | :--- | :--- |
| `state:update` | Full state object | Semua klien di room |
| `state:goal_animation` | `{team, playerName, minute}` | Output Live |
| `state:sub_animation` | `{team, playerOut, playerIn}` | Output Live (tahan ~7 detik) |
| `state:card_animation` | `{team, playerName, cardType}` | Output Live |
| `access:waiting` | `{position, capacity, message}` | Klien yang melebihi device limit |
| `access:promoted` | `{}` | Klien antrean dipindah ke live view saat ada slot kosong |

> **Aturan Reconnect:** Klien baru yang join mid-match menerima snapshot state penuh dari Redis via REST (`GET /api/match/:id/state`) sebelum mulai mendengarkan event delta.

---

## 6. Dynamic Template Engine (20 Olahraga → 4 Template)

Konfigurasi file JSON berdasarkan `sport_code`:
```json
{
  "code": "football",
  "template": "time_and_goal",
  "timer": { "mode": "count_up", "period_minutes": 45, "periods": ["1H","2H","ET","PEN"], "stoppage_time": true },
  "score_actions": [{ "label": "Goal", "delta": 1 }],
  "sanctions": ["yellow_card", "red_card"],
  "substitution": { "enabled": true, "mode": "1-in-1-out" },
  "extra_ui": ["penalty_shootout_circles"]
}
```

### 4 Kategori Template:
1. **Template Waktu & Gol**: Sepak Bola, Futsal, Handball, Polo Air, Hoki Lapangan, Hoki Es, Rugby.
2. **Template Poin/Set/Kuarter**: Basket, Voli, Bulu Tangkis, Tenis, Tenis Meja, Sepak Takraw.
3. **Template Babak/Inning/Ronde**: Baseball, Softball, Kriket, Tinju, MMA, Kabaddi.
4. **Template Khusus**: E-Sports (KDA, Gold, Objective, Best-of-Series).

---

## 7. Detail Mendalam UI/UX Tiap Tampilan

### 7.1 Dashboard Admin
- **Layout Global**: Desktop dengan Sidebar kiri (240px); Mobile/Tablet menggunakan Bottom Navigation + Hamburger menu. Header sticky top dengan status latency/uptime.
- **Tab 1 — Overview**: Metrik utama & tabel match live dengan quick actions.
- **Tab 2 — Tournament Maker**: Form pemilihan olahraga dinamis, bracket, kapasitas audiens, jadwal.
- **Tab 3 — Team & Roster**: Pengelolaan tim & bulk import CSV/Excel.
- **Tab 4 — Access & Limit Manager**: Pengaturan device limit & waiting room builder.
- **Tab 5 — Media Assets**: Manajemen sponsor, logo, animasi video/Lottie.
- **Tab 6 — Link Generator**: 4 tautan instan (Controller, Overlay, Jumbotron, Bracket).
- **Tab 7 — Bracket Management**: Canvas drag-and-drop penataan bagan turnamen.

### 7.2 Panel Kontrol Wasit (Controller)
- **Layout**: Wajib landscape (Peringatan putar layar saat portrait).
- **Area Tengah**: Timer digital ketuk-ubah, tombol raksasa Play/Pause, indikator babak, shot clock/injury time.
- **Area Sisi**: Touch target skor besar (±30% lebar layar), tombol Undo -1 dengan delay toast 3 detik.
- **Bottom Bar**: Foul/Kartu modal, Substitution modal 2-kolom, Broadcast Message override.

### 7.3 Output Live
- **Full View (Jumbotron)**: Gelap permanen, unit `vmin`, zero-scroll. Animasi event pop-up 5-7 detik.
- **Live Overlay (OBS/vMix)**: Format pita ramping (chroma-key ready), slide-in/slide-out.
- **Live dengan Kamera**: WebRTC camera stream wasit + grafis canvas overlay.
- **Waiting Room**: Halaman zero-scroll antrean dengan auto-promote socket trigger.

### 7.4 Bracket & Halaman Publik
- **Canvas Bracket**: Pinch-zoom mobile, drag desktop.
- **Popup Detail Match**: 4 Tab (Summary, Lineups, Play-by-play auto-scroll, Statistik Tim).

---

## 8. Katalog Ringkas Popup / Modal

| Popup / Modal | Dipicu dari | Isi Utama | Aksi |
| :--- | :--- | :--- | :--- |
| **Konfirmasi Buat Turnamen** | Tournament Maker | Peringatan kapasitas besar (> 5000) | Lanjutkan / Batal |
| **Import Excel/CSV** | Team & Roster | Upload, mapping kolom, preview | Import X Pemain / Batal |
| **Set Limit (Device)** | Access Manager | Slider limit, pesan waiting room | Simpan / Batal |
| **Konfirmasi Hapus Aset** | Media Assets | Peringatan aksi permanen | Hapus / Batal |
| **Preview Link** | Link Generator | Simulasi Jumbotron / Bracket | Tutup |
| **Konfirmasi Regenerate Token** | Link Generator | Peringatan pemutusan link lama | Lanjutkan / Batal |
| **Detail Node Bracket** | Bracket Management | Pilih tim, jadwal | Buat Match / Batal |
| **Edit Waktu Manual** | Controller (Timer) | Input MM:SS + konfirmasi ganda | Terapkan / Batal |
| **Konfirmasi Next Round** | Controller (Timer) | Lanjut babak berikutnya | Ya / Tidak |
| **Injury Time** | Controller (Timer) | Input tambahan menit | Terapkan |
| **Roster Pelanggaran** | Controller (Bawah) | Cari pemain, beri kartu/pelanggaran | Submit |
| **Substitution** | Controller (Bawah) | Pilih pemain (OUT & IN) 2 kolom | Confirm Sub |
| **Broadcast Message** | Controller (⚙️) | Textarea + upload gambar latar | Kirim Sekarang |
| **Detail Match (4 tab)** | Bracket Publik | Summary, Lineups, Log, Statistik | Tutup |

---

## 9. Daftar Endpoint REST Utama

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Login admin, terbitkan JWT |
| `POST` | `/api/tournaments` | Membuat turnamen baru |
| `POST` | `/api/teams` | Menambah tim |
| `POST` | `/api/teams/:id/players/import` | Import roster dari Excel/CSV |
| `POST` | `/api/matches` | Buat pertandingan + otomatis generate link |
| `GET` | `/api/match/:id/state` | Snapshot state Redis (untuk reconnect) |
| `PATCH` | `/api/match/:id/access-limit` | Update limit perangkat & pesan antrean |
| `GET` | `/api/bracket/:tournamentId` | Mengambil struktur bracket lengkap |
| `GET` | `/api/match/:id/export` | Ekspor hasil ke CSV/PDF |

---

## 10. Struktur Folder Aplikasi (Monorepo)

```text
/
├── apps/
│   ├── admin-dashboard/      # React (Panel manajerial admin)
│   ├── controller/           # React (Mobile-first landscape wasit)
│   ├── live-output/          # React (Zero-scroll, optimasi render tanpa lag)
│   └── bracket-public/       # React (Bagan publik, SSR/SSG opsional)
├── server/
│   ├── src/
│   │   ├── sockets/          # Handler event real-time Socket.IO
│   │   ├── routes/           # REST API endpoints
│   │   ├── services/         # redis, postgres, access-control
│   │   └── sports-config/    # 20 file JSON template olahraga
│   └── prisma/               # Schema PostgreSQL
├── packages/
│   └── shared-types/         # TypeScript interfaces frontend & backend
└── docker-compose.yml        # Deployment orchestrator
```

---

## 11. Roadmap Implementasi

| Fase | Cakupan Fungsionalitas | Target Deliverable |
| :---: | :--- | :--- |
| **Fase 1** | Fondasi Backend & Admin | Auth JWT, CRUD turnamen/tim/pemain, PostgreSQL Schema. |
| **Fase 2** | MVP Real-Time | Integrasi Socket.IO + Template Sepak Bola End-to-End. |
| **Fase 3** | Traffic Management | Modul Access Control & sistem Waiting Room dinamis. |
| **Fase 4** | Area Publik & Arsip | Halaman Bracket interaktif + Log Play-by-play. |
| **Fase 5** | Ekspansi Olahraga | Perluas ke 3 template lanjutan (20 cabor JSON config). |
| **Fase 6** | Integrasi Video | Integrasi Kamera WebRTC + Canvas Overlay. |
| **Fase 7** | Polishing UI & Beban | Load-testing koneksi Socket.IO & theme toggle. |
