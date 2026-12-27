# MOSE Space — Master Project

Monorepo **MOSE Official**: platform produksi & studio kreatif — meliputi perencanaan event, stage timer, venue planner, rundown & budget, PC build showcase, scoreboard broadcast, dan CMS. Sebagian besar modul berupa prototipe UI HTML interaktif (hasil desain Stitch) plus server Node.js untuk production.

## Preview

👉 **https://ucupbaik.github.io/mose-space/** (GitHub Pages)

Setiap modul ada di foldernya masing-masing — buka folder lalu file `code.html`/`index.html` untuk melihat prototipe UI.

## Struktur Proyek

| Folder / File | Deskripsi |
|---|---|
| `index.html` | Landing utama |
| `server/` | Backend Node.js production (Express + SQLite) |
| `public/` | Asset web production |
| `CAMPLOT/` | Modul camplot / layout venue |
| `STAGE TIMER/` | Prototipe UI stage timer & broadcast suite |
| `STUDIO PLANNER/` | Prototipe UI perencanaan studio |
| `VENUE PLANNER/` | Prototipe UI perencanaan venue |
| `RUNDUWN & BUDGET/` | Prototipe UI rundown & budgeting |
| `PC BUILD/` | Prototipe UI 3D PC builder showcase |
| `LIVE SETUP/` | Prototipe UI live streaming setup |
| `stitch_cms/` | Prototipe UI CMS (Stitch) |
| `stitch_scoreboard/` | Prototipe UI scoreboard broadcast |
| `PROJECT_MASTER_SPEC_V3.md` | Spesifikasi master terbaru |
| `ARSITEKTUR_MASTER_7_MENU.md` | Arsitektur 7 menu utama |
| `DATA_ARCHITECTURE_V2.md` | Arsitektur data |
| `DB_SCHEMA_PRODUCTION_PLATFORM.sql` | Skema database production |
| `Master_Database_Perlengkapan_Produksi_Full.xlsx` | Master data perlengkapan |
| `deploy/` | Contoh konfigurasi nginx |
| `deploy_*.sh` | Skrip deployment |

## Menjalankan Server (Production)

```bash
npm install
cp .env.production.example .env.production   # isi kredensial Anda
node server/server.js
# atau dengan PM2:
cp ecosystem.config.example.js ecosystem.config.js
pm2 start ecosystem.config.js
```

## Environment Variables

Lihat `.env.production.example`. Yang wajib diisi:

- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — OAuth Google
- `AUTH_SECRET` — string acak panjang untuk sesi
- `PAKASIR_PROJECT` / `PAKASIR_API_KEY` — payment gateway QRIS
- `RESEND_API_KEY` — email OTP

## Keamanan

Repo ini **sudah disanitasi**: tidak ada `.env`, kredensial, database production, ataupun API key asli. Gunakan file `*.example` sebagai template.
