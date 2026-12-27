# CamPlot Studio — Analisis Arsitektur & Master Prompt Clone

Sumber: file `stitch_camplot_studio_web_clone.zip` (hasil export Google Stitch berisi 27 varian mockup halaman + `DESIGN.md` sistem desain "Cinema Plot Precision") dan struktur konten asli di https://camplot.studio/

---

## 1. Gambaran Umum Produk

CamPlot Studio bukan satu aplikasi, melainkan **satu akun untuk tiga instrumen terpisah** yang dipakai di tiga momen berbeda dalam produksi kamera multicam (TV kompetisi, siaran langsung, dsb):

| App | Fungsi inti | Momen pakai | Platform |
|---|---|---|---|
| **CamPlot Creator** | Plot kamera overhead (denah studio dari atas) dengan cone lensa akurat sesuai sensor & lensa asli | Prep / sebelum syuting | Web, iPhone, iPad, Mac (PWA installable) |
| **CamPlot Viewfinder** | Viewfinder kamera sinema virtual — lihat framing lewat body & lensa sungguhan, lengkap LUT | Scouting lokasi | iPhone, iPad, + embed di dalam Creator (web) |
| **CamPlot Calculators** | 5 kalkulator produksi (DOF, Media, Exposure, Sensor Size, Sun & Moon) | Prep & di lapangan | iPhone, iPad, embed di Creator, gratis semua akun |

**Model bisnis:** satu subscription lintas 3 app — `CamPlot Crew (gratis selamanya)` → `CamPlot Plus ($29.99/th)` → `CamPlot Max ($49.99/th)`. Kru yang hanya melihat plot selalu gratis; hanya pembuat plot yang perlu bayar.

---

## 2. Arsitektur Informasi (Sitemap)

```
/                       → Landing "Studio" (3 app overview, hero, social proof, tabel harga ringkas, FAQ)
/creator.html           → Landing marketing CamPlot Creator (fitur, screenshot, feature grid lengkap)
/viewfinder.html        → Landing marketing Director's Viewfinder (5 mode, LUT, shot list)
/calculators.html       → Landing marketing 5 Calculators
/pricing.html           → (alias/duplikat konten landing) tabel harga 3 tier
/help.html              → Help & FAQ (14 kategori: Getting started, Cameras & Subjects, Lighting & Set,
                          Pictures/Text/Pen, Layers, Movement & Animation, Setups & Projects,
                          Inventory, Tools & Features, Viewfinder, Calculators,
                          Floating Controls & Layout, Settings, Sharing, Touch/iPad tips,
                          Account & Billing)
/links.html             → Link hub (App Store, DMG, dsb)
/privacy.html           → Privacy Policy
/terms.html             → Terms of Service
/app.html               → APLIKASI ITU SENDIRI (CamPlot Creator — web app penuh, bukan landing)
/CamPlot.dmg            → Installer Mac native
```

**Pola navigasi global (header):**
`[CAMPLOTSTUDIO logo] — Creator | Viewfinder | Calculators | Pricing — [Sign In]`
Header berubah kontekstual per landing page (mis. di `/creator.html` sub-nav-nya: `Plot · Ground · Light · Movement · Crew · Features · Pricing`).

**Pola footer (konsisten di semua landing):**
`(C) 2026 CamPlot.Studio · Creator · Viewfinder · Calculators · Help · Links · Privacy Policy · Terms`

---

## 3. Arsitektur Halaman Landing (pola berulang)

Semua landing page (`/`, `/creator.html`, `/viewfinder.html`, `/calculators.html`) memakai **skeleton naratif yang sama**, hanya kontennya berbeda:

1. **Sticky Header** — logo, nav app, CTA "Sign In" / modal auth (Apple / Google / email+password)
2. **Hero Section** — headline besar (Space Grotesk, bold), sub-headline, CTA ganda ("Open in browser — no install" + tombol App Store/Mac), badge trust ("Free trial · works offline · crew views free")
3. **Social proof strip** — logo produksi TV yang memakai produk (ABC, Hulu, Amazon)
4. **Stat bar** — 3–4 angka besar dengan label kecil (mis. `50+ Camera bodies`, `150+ Sensor windows`)
5. **Feature sections berselang-seling** (alternating image/text), masing-masing dengan:
   - Eyebrow label kecil (uppercase, monospace)
   - Judul H2
   - Deskripsi singkat
   - Bullet list fitur (3–6 poin, bold di kata kunci)
   - Screenshot mockup device (iPad/iPhone) di sisi berlawanan, dengan caption kecil
6. **Feature grid lengkap "Every feature"** (khusus `/creator.html`) — tabel/daftar 30+ fitur dikelompokkan per kategori (Plotting, Director's Toolkit, Composition, Projects Workflow, Collaboration, Install & Access), masing-masing ditandai tier akses (`Free` / `CamPlot Plus` / `CamPlot Max`)
7. **Cross-sell tabel harga ringkas** — matriks 3 tier × 3 app
8. **Testimonial** — satu quote figur otoritatif (sutradara pemenang Emmy)
9. **FAQ accordion** — 7–8 pertanyaan umum
10. **Closing CTA** — ulang hero dengan CTA final
11. **Footer**

---

## 4. Arsitektur Aplikasi (Web App — `/app.html`, dari mockup "Creator")

Berdasarkan nama-nama mockup di ZIP (mis. *"master studio console with all modals/toolbars"*, *"complete master console with all modals sub-engines"*), aplikasi Creator memakai **layout workbench 3 panel**:

```
┌─────────────────────────────────────────────────────────────────┐
│ Top Bar: Project name · Setup tabs · Sync status · Account menu │
├───────────┬─────────────────────────────────────┬───────────────┤
│ Left      │                                     │ Right         │
│ Toolbar   │        CANVAS (2D overhead plot)     │ Inspector     │
│ (ikon)    │  - grid dotted 1m                    │ panel (320px  │
│           │  - kamera + FOV cone                 │ fixed)        │
│ - Camera  │  - subjek                            │  - properti   │
│ - Subject │  - lighting                          │    objek      │
│ - Ground  │  - ground plan (raster/vector)        │    terpilih   │
│   plan    │  - set pieces, foto, teks, pen        │  - lens/FOV   │
│ - Light   │  - path pergerakan + playback         │  - shot type  │
│ - Text/   │                                       │  - operator   │
│   shape   │                                       │               │
│ - Pen     │                                       │               │
├───────────┴─────────────────────────────────────┴───────────────┤
│ Bottom dock: Layers (7 layer + custom) · Setup switcher/tabs ·   │
│ Transport/playback pergerakan kamera · Timecode/telemetry strip │
└─────────────────────────────────────────────────────────────────┘

Modal-modal yang mengambang di atas console (dari nama file mockup):
- Modal kamera (pilih body + scan window + lensa)
- Modal roster operator
- Modal inventory equipment
- Modal ground plan library (import PDF/LiDAR/satellite/draw)
- Modal share/collaborator + live viewer count
- Modal camera report (generate PDF)
- Modal Sun & Moon / Exposure / DOF / Media / Sensor size (5 calculator sebagai sub-engine)
- Modal Viewfinder (dipanggil dari dalam Creator di web)
- Toolbar sub-menu (multi-level) untuk tiap kategori objek
```

**Konsep desain kunci arsitektur app:**
- Semua sub-app (Viewfinder, 5 Calculator) **ter-embed** sebagai modal/mode di dalam Creator versi web, sekaligus berdiri sendiri sebagai app native iOS.
- Data model utama: `Account → Projects → Setups → Layers → Objects (Camera/Subject/Light/Set/Picture/Annotation) → Roster/Inventory (shared antar setup)`.
- State offline-first: semua tersimpan lokal dulu, sinkron ke cloud saat online, dengan merge otomatis dan rolling backup 10 hari.
- Real-time sync channel per project untuk live share ke kru (view-only gratis) dan kolaborator (edit access + change-log + undo per sesi).

---

## 5. Sistem Desain (dari `DESIGN.md` — nama: "Cinema Plot Precision")

### Filosofi
Ditujukan untuk DP, sutradara multicam, dan DIT yang bekerja di ruangan gelap (studio/control room). Gaya: **brutalism teknis kontras-tinggi + minimalis konsol siaran**, terinspirasi monitor kamera hardware, laras lensa, waveform monitor, dan field recorder militer.

### Palet Warna
| Token | Hex | Peran |
|---|---|---|
| `surface-base` | `#08080A` | Kanvas dasar (lantai studio/grid overhead) |
| `surface-panel` | `#101014` | Panel & tray, border 1px `#27272A` |
| `surface-element` | `#18181B` | Kartu gear/input, border `#3F3F46` |
| `amber-glow` / `primary-container` | `#F59E0B` / `#F2B64F` | Aksen utama — kamera aktif, tombol primer, tally |
| `secondary` (emerald) | `#4EDEA3` / `#00A572` | Kamera B/aux, sync terkunci |
| `tertiary` (cyan) | `#96E9FF` / `#43D1F0` | Feed wireless aktif, koordinat vektor |
| `tally-rec` | `#EF4444` | Alert REC — dipakai ketat hanya untuk status rekam |
| `optic-white` / `telemetry-text` | `#F1EEE6` / `#A5A29B` | Teks utama & metadata |

### Tipografi (3 tier ketat)
1. **Space Grotesk** — display/navigasi struktural (judul rack, mode switch, header modal)
2. **Geist** — body & kontrol (catatan, metadata lensa, deskripsi shot)
3. **JetBrains Mono** — telemetry/angka: timecode SMPTE (`01:24:16:08`), focal length (`35mm T1.5`), semua UPPERCASE + letter-spacing lebar

### Layout & Grid
- Grid 12/24 kolom, sidebar inspector **fixed 320px**, kanvas 2D infinite di tengah, dock switcher/timeline di bawah
- Baseline 4px, gutter ketat `0.75rem`
- Breakpoint: Desktop ≥1280px (multi-bay), Tablet 768–1279px (inspector collapsible + radial dial), Mobile <768px (mode tersegmentasi: full-screen Stage Plot ⇄ Gear Roster, timecode tetap di bawah)

### Elevasi (tanpa drop-shadow difus)
Layer 0 (kanvas hitam pekat) → Layer 1 (panel, border tipis) → Layer 2 (kartu gear) → Layer 3 (fokus aktif = glow amber `box-shadow: 0 0 12px -2px rgba(245,158,11,.35)`). Modal & HUD pakai backdrop-blur 12px @ 85% opacity.

### Bentuk
- Radius dasar 4px (`rounded`), container 8px (`rounded-lg`), indikator status selalu lingkaran penuh (`rounded-full`)
- Objek plot (kamera, dolly, flag, lampu) punya panah arah & cone chamfer untuk orientasi

### Komponen kunci
- **Tombol primer**: fill amber, teks gelap, glow saat hover
- **Tombol ghost/sekunder**: fill gelap + border 1px
- **Tombol tally REC**: merah dengan pip berdenyut
- **Kartu gear kamera**: header callsign monospace + badge status warna, body spek lensa tabular, footer toggle FOV/wireless
- **Input & stepper**: fill `#18181B`, border fokus jadi amber + glow tipis, suffix unit monospace (`mm`, `°`, `fps`)
- **Chip telemetry**: uppercase monospace 11px, radius 2px, background transparan tipis
- **Diagram overhead**: grid dot 1px per 1 meter, node kamera + cone semi-transparan amber `rgba(242,182,79,.15)`, node terpilih dapat ring konsentris + crosshair
- **Switch/checkbox**: mekanis, thumb menyala amber/emerald saat aktif

---

## 6. Rekomendasi Tumpukan Teknologi (untuk membangun ulang)

| Layer | Rekomendasi |
|---|---|
| Landing pages | Next.js/Astro (static/SSG) + Tailwind CSS (token warna di atas sebagai `tailwind.config`) |
| Web App (Creator) | React/Next.js + Canvas API atau `konva.js`/`fabric.js` untuk kanvas 2D vektor plot; state management (Zustand/Redux) untuk layer & objek |
| Realtime sync | WebSocket / Firestore / Supabase Realtime untuk live share & kolaborasi |
| Offline-first | IndexedDB + service worker (PWA) dengan sync-on-reconnect & conflict merge |
| Auth & billing | Sign in with Apple/Google + email; Stripe (web) & StoreKit (iOS) dengan entitlement sync lintas platform |
| Mobile (Viewfinder/Calculators) | Native Swift/SwiftUI (AVFoundation untuk kamera live + Metal untuk grading LUT real-time, ARKit/RoomPlan untuk LiDAR) |
| LUT engine | 3D LUT (.cube) diterapkan via shader GPU (Metal/CoreImage), kompilasi log→709 per manufacturer sebelum look diterapkan |
| Export | PDF generation (plot & camera report), JPEG export, USDZ untuk scan LiDAR |
| Font | Space Grotesk, Geist, JetBrains Mono (Google Fonts / self-hosted) |

---

## 7. MASTER PROMPT — untuk regenerasi lengkap (AI design tool / Stitch / Claude / v0 / Figma AI)

Salin blok di bawah ini sebagai satu prompt utuh:

```
Rancang ulang website marketing + web-app "CamPlot Studio", sebuah suite 3 aplikasi untuk
departemen kamera film/TV multicam (CamPlot Creator, CamPlot Viewfinder, CamPlot Calculators)
dengan satu akun & satu subscription lintas ketiganya.

=== DESAIN SISTEM: "Cinema Plot Precision" ===
Gaya: brutalism teknis kontras tinggi + minimalis konsol siaran TV, terinspirasi monitor kamera
hardware, laras lensa presisi, waveform monitor, dan field recorder militer. Target pengguna:
DP, sutradara multicam, DIT yang bekerja di ruang gelap — hindari silau, prioritaskan
keterbacaan telemetry instan.

Palet warna (mode gelap permanen, TIDAK ADA mode terang):
- Base kanvas: #08080A (hitam pekat)
- Panel: #101014, border #27272A
- Kartu/elemen: #18181B, border #3F3F46
- Aksen utama (amber optik, warna tungsten/tally): #F2B64F / #F59E0B / #D97706
- Aksen sekunder (emerald telemetry): #4EDEA3 / #00A572
- Aksen tersier (cyan telemetry): #96E9FF / #43D1F0
- Alert (tally REC, HANYA untuk status rekam): #EF4444
- Teks: #F1EEE6 (utama), #A5A29B (metadata/telemetry)

Tipografi 3 tier:
1. Space Grotesk (700/600) — judul, navigasi, header modal
2. Geist (400) — body text, deskripsi, catatan
3. JetBrains Mono (500-700, uppercase, letter-spacing lebar) — SEMUA angka: timecode,
   focal length, resolusi, sudut pan/tilt/roll — wajib tabular-nums

Layout: grid 12/24 kolom, radius dasar 4px, kartu 8px, indikator status selalu lingkaran
penuh. Depth dibentuk oleh tonal layering + border tipis + glow amber pada fokus aktif
(box-shadow amber blur, BUKAN drop-shadow difus). Modal pakai backdrop-blur 12px @ 85% opacity.

=== ARSITEKTUR SITUS (buat semua halaman ini) ===
1. Landing utama "/" — hero 3-app overview, logo trust (jaringan TV), stat bar, kartu
   3 app (Creator/Viewfinder/Calculators) tiap kartu berisi 5 bullet fitur + CTA,
   matriks harga 3 tier × 3 app, testimoni, FAQ accordion, CTA penutup, footer.
2. "/creator.html" — landing khusus plot tool: hero, stat bar (50+ camera bodies,
   150+ sensor window, 4 cara ground plan, 4 platform), section berselang-seling untuk:
   coverage lensa akurat, shot card, ground plan (import/LiDAR/satelit/gambar manual),
   lighting layer, movement (path/jib/dolly + playback), collaboration (live share,
   collaborator, private markup, notify crew, camera report, export), workflow produksi
   (setup & grup, roster operator, inventory, layer, works offline), lalu feature grid
   lengkap 30+ item terkelompok per kategori dengan badge tier akses (Free/Plus/Max).
3. "/viewfinder.html" — landing kamera virtual: hero, stat bar (40+ body, 185 sensor
   window, 5 mode kerja, 230+ LUT), 5 mode kerja dijelaskan detail (Photo, Video,
   Exposure Meter, Groundplan Scanner via LiDAR, Monitor Calibrator), section LUT
   library & dial scrub, section shot list & export PDF, section mode potret/lanskap,
   grid fitur tambahan (sun/moon overlay, false color, torch, dsb).
4. "/calculators.html" — landing 5 kalkulator: Depth of Field, Media, Exposure,
   Sensor Size, Sun & Moon — tiap satu section dengan mockup dial interaktif.
5. "/pricing.html" — 3 tier: Crew (gratis selamanya), Plus ($29.99/th atau $3.99/bln),
   Max ($49.99/th atau $4.99/bln, free trial) + FAQ billing.
6. "/help.html" — FAQ terkategori (14 kategori: getting started, cameras & subjects,
   lighting & set, pictures/text/pen, layers, movement, setups & projects, inventory,
   tools & features, viewfinder, calculators, floating controls, settings, sharing,
   touch/iPad tips, account & billing), dengan anchor jump-list di atas.
7. "/app.html" — WEB APP itu sendiri (bukan landing): workbench 3 panel —
   toolbar ikon kiri (camera/subject/ground plan/light/text/pen), kanvas 2D overhead
   plot infinite di tengah (grid dotted 1m, node kamera dengan FOV cone semi-transparan
   amber, subjek, lighting throw), inspector kanan fixed 320px (properti objek terpilih),
   dock bawah (7 layer + custom, tab setup, transport playback pergerakan kamera,
   strip status sync). Modal mengambang untuk: pilih body kamera + lensa + scan window,
   roster operator, inventory equipment, ground plan library, share/collaborator +
   live viewer count, generate camera report (PDF), dan 5 calculator sebagai sub-engine
   yang bisa dibuka dari dalam workbench.

=== KOMPONEN UI WAJIB ===
- Header sticky: logo "CAMPLOTSTUDIO", nav app (Creator/Viewfinder/Calculators/Pricing),
  tombol Sign In (modal: Continue with Apple/Google, atau email+password)
- Kartu gear kamera: callsign monospace bold + badge lingkaran warna status
  (amber=primary, cyan=aux/B-cam, emerald=locked), body spek lensa tabular, footer
  toggle FOV/wireless
- Chip telemetry uppercase monospace kecil (radius 2px) untuk tag LUT/resolusi/channel
- Tombol primer (fill amber, teks gelap, glow hover), tombol ghost (fill gelap +
  border 1px), tombol tally (merah, pip berdenyut) — hanya untuk status REC
- Diagram overhead plot: grid dot 1px/1m di atas hitam pekat, node kamera + cone
  vektor arah, ring seleksi konsentris + crosshair pada objek aktif
- Footer konsisten: "(C) 2026 CamPlot.Studio" + link Creator/Viewfinder/Calculators/
  Help/Links/Privacy/Terms

=== KONTEN/NARASI (nada penulisan) ===
Tulis dengan nada teknis, presisi, langsung ke fakta (angka: "50+ body kamera",
"230+ LUT", "182 format rekam") — bukan bahasa pemasaran yang berlebihan. Setiap
klaim fitur harus konkret dan dapat diverifikasi (nama merek kamera, satuan mm/°/fps,
harga dalam USD). Testimoni singkat dari figur otoritas industri (sutradara pemenang
penghargaan). Tagline penutup: "Plot the day. See the shot. Run the numbers."

=== RESPONSIVE ===
Desktop ≥1280px: multi-panel penuh dengan kanvas plot + inspector + strip live selalu
terlihat. Tablet 768–1279px: inspector collapsible + radial dial. Mobile <768px: mode
tersegmentasi (toggle penuh antara Stage Plot dan Gear Roster) dengan strip timecode
tetap menempel di bawah.

Output akhir: sistem desain (token warna+tipografi+spacing) sebagai Tailwind config,
lalu setiap halaman di atas sebagai HTML/React terpisah yang memakai token yang sama.
```

---

## 8. Catatan Penting

- Semua konten teks, nama merek kamera, harga, dan copy pemasaran di atas berasal dari materi yang **sudah Anda unggah/scrape sendiri** (situs asli camplot.studio) — gunakan sebagai referensi struktural, bukan untuk publikasi ulang produk milik pihak lain tanpa izin jika tujuannya komersial.
- Jika Anda ingin, saya bisa langsung membangun salah satu halaman (mis. landing `/` atau workbench `/app.html`) sebagai file HTML/React nyata memakai token desain di atas — beri tahu halaman mana yang ingin diprioritaskan.
