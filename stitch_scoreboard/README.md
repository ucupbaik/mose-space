# ARENA TELEMETRY OS — Real-Time Web Scoreboard & Broadcast Suite

Platform terpadu untuk pengoperasian papan skor multi-olahraga (20 cabang olahraga, 87 layar antarmuka), penyiaran langsung (OBS / vMix), tampilan stadion (Jumbotron 4K), bagan turnamen publik, dan panel kontrol wasit (Tactical Desk). Dibangun sesuai spesifikasi teknis **PRD v1.1** dan design system **APEX Broadcast Engine**.

---

## 🚀 Fitur Utama

1. **Menu Score Board Hub (`/` atau `/scoreboard/`)**:
   - Memuat suite broadcast utama dan seluruh 86 layar cabang olahraga lainnya.
   - Dikelompokkan per jenis antarmuka: **Controller (19)**, **Jumbotron 4K (15)**, **OBS Overlay (19)**, **Bracket (12)**, **Hub & Dashboard (14)**.
   - Dikelompokkan per cabang olahraga: Sepak Bola, Futsal, Basket, Voli, Badminton, Tenis, Tenis Meja, Esports, MMA, Tinju, Baseball, Ice Hockey, Rugby, Pencak Silat.
   - Kolom pencarian real-time dan input ID Room untuk isolasi pertandingan.

2. **Server-Side Truth & Ticker Engine (Node.js Express + WebSocket)**:
   - Server menjalankan timer pertandingan (bukan browser).
   - Multi-room terisolasi penuh (`arena-01`, `football-01`, dsb.).
   - Klien yang terkoneksi langsung menerima full state snapshot.
   - REST Snapshot endpoint: `GET /api/match/:id/state`.
   - Role-Based Access Control (RBAC): Role `viewer` diblokir dari mengubah skor/timer/kartu, hanya role `referee` / `admin` yang diizinkan.
   - Validasi ketat payload (delta skor [-10, 10], sanitasi XSS tag HTML, proteksi JSON rusak).

3. **Suite Utama Terhubung Real-Time (`arena_telemetry_os_real_time_web_scoreboard_broadcast_suite`)**:
   - Tombol skor (+1, +2, +3, -1), Goal, Timer (Start, Pause, +1m, -1m, Reset), Kartu Kuning/Merah, VAR Review, Setup Nama Tim, dan Reset Match dikirim via WebSocket ke server.
   - UI bereaksi murni berdasarkan event `state:update` dari server.
   - Lencana koneksi (`LIVE CONNECTED`) dan telemetry latensi nyata (ms).
   - Tombol Sync WebSocket mengirim ping nyata dan menampilkan roundtrip latency ms.

4. **4 Link Output Terisolasi per Room**:
   - `?room=...&view=controller`: Mode Wasit / Operator (dapat mengubah skor).
   - `?room=...&view=jumbotron`: Layar penuh stadion, zero-scroll (`height: 100vh; overflow: hidden;`), tanpa UI admin, view-only.
   - `?room=...&view=obs&bg=chroma`: Overlay broadcast dengan latar hijau chroma atau transparan untuk vMix/OBS Studio, view-only.
   - `?room=...&view=bracket`: Bagan turnamen publik, view-only.

5. **82 Layar Mockup Terintegrasi**:
   - Dilengkapi floating header navigasi: tombol `⬅ Menu Score Board` dan lencana `MOCKUP PREVIEW`.
   - Intersep link `href="#"` agar tidak melompat ke atas halaman dan menampilkan info status mockup interaktif.

6. **Suite Sepak Bola End-to-End (Tahap Lanjutan)**:
   - Terhubung end-to-end pada room `football-01`:
     - **Layar B1**: Wasit Controller 90' (Tombol Goal Persija/Persib, Timer 2H, Disiplin VAR).
     - **Layar B2**: Jumbotron 4K Stadion Gelora Bung Karno (Skor raksasa, jam digital, interlock modal VAR).
     - **Layar B3**: OBS Broadcast Scorebug (Pita skor TV FIFA master & alert lower-third VAR).
     - **Layar B4**: Knockout Bracket 16 Besar (Update skor pertandingan live).

---

## 🛠️ Cara Menjalankan & Mengetes

### 1. Menjalankan Server
```bash
# Dari root mose-space:
npm install
npm start
# Server berjalan di http://localhost:3000

# Atau standalone dari folder stitch_scoreboard:
cd stitch_scoreboard
npm start
```

### 2. Mengakses Antarmuka
- **Menu Score Board Hub**: `http://localhost:3000/scoreboard/`
- **Suite Broadcast Utama**: `http://localhost:3000/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html?room=arena-01`
- **Output Jumbotron**: `http://localhost:3000/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html?room=arena-01&view=jumbotron`
- **Output OBS Chroma**: `http://localhost:3000/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html?room=arena-01&view=obs&bg=chroma`
- **Sepak Bola Controller (B1)**: `http://localhost:3000/scoreboard/football_suite_referee_desk_match_controller_90_layar_b1/code.html?room=football-01`
- **Sepak Bola Jumbotron (B2)**: `http://localhost:3000/scoreboard/football_suite_jumbotron_stadium_screen_4k_fullscreen_output_layar_b2/code.html?room=football-01`

### 3. Menjalankan Tes Otomatis
```bash
npm test
# atau:
node tests/test_scoreboard.js
```
Hasil uji: **9 / 9 TESTS PASSED** (REST snapshot, WebSocket referee, RBAC viewer block, room isolation, server ticker, broken payload & XSS validation, reconnect snapshot, football suite E2E sync).

---

## 📁 Daftar File yang Dibuat & Diubah

| File | Status | Keterangan |
|---|---|---|
| `server/scoreboard_engine.js` | **BARU** | Source of truth state per room, server match ticker, validasi, dan RBAC |
| `server/routes/scoreboard_routes.js` | **BARU** | Endpoint REST `GET /api/match/:id/state` & `GET /api/scoreboard/screens` |
| `server/server.js` | **DIUBAH** | Mounting rute `/scoreboard`, `/api`, dan router WebSocket message |
| `stitch_scoreboard/index.html` | **BARU** | Master Menu Score Board Hub (katalog 87 layar, filter cabor & tipe, search) |
| `stitch_scoreboard/screens_catalog.json` | **BARU** | Metadata dan indeks 87 layar terklasifikasi |
| `stitch_scoreboard/stitch_screen_helper.js` | **BARU** | Helper floating back bar & link click interceptor untuk 82 layar mockup |
| `stitch_scoreboard/main_suite_client.js` | **BARU** | Client WebSocket real-time, 4 views, RBAC, latency, dan timer sync |
| `stitch_scoreboard/football_suite_client.js`| **BARU** | Client sinkronisasi real-time Sepak Bola (B1 Wasit, B2 Jumbotron, B3 OBS, B4 Bracket) |
| `stitch_scoreboard/server.js` | **BARU** | Server standalone untuk testing lokal independen |
| `stitch_scoreboard/package.json` | **BARU** | Package descriptor standalone |
| `public/js/views/scoreboard.js` | **DIUBAH** | Integrasi Menu 3 Score Board Studio OS (Suite Utama, Sepak Bola, Katalog, 4 Link) |
| `public/index.html` | **DIUBAH** | Bump cache version `scoreboard.js?v=2.0` |
| `package.json` | **DIUBAH** | Script `"start": "node server/server.js"` & `"test": "node tests/test_scoreboard.js"` |
| `tests/test_scoreboard.js` | **BARU** | Automated test suite komprehensif |

---

## ⚖️ Daftar Batasan yang Tersisa (Jujur & Transparan)

1. **State Tersimpan di Memori (In-Memory)**:
   State pertandingan aktif saat ini disimpan di memori server (`ScoreboardEngine.rooms`). Jika server Node.js direstart total, state kembali ke default template. (Pada tahap arsitektur lanjutan PRD Fase 1-2, disarankan penambahan Redis / PostgreSQL adapter).
2. **Ketergantungan CDN Tailwind**:
   File HTML dari Google Stitch menggunakan Tailwind CDN runtime (`https://cdn.tailwindcss.com`) dan Google Fonts. Membutuhkan koneksi internet aktif untuk render styling.
3. **Status Layar Mockup Sekunder**:
   Layar selain Suite Utama dan Suite Sepak Bola (82 layar dari kode olahraga C–M) berstatus **mockup visual interaktif**. Layar tersebut sudah dilengkapi link interceptor dan tombol kembali ke menu, namun tombol spesifik di dalamnya belum terhubung ke database cabor masing-masing.
