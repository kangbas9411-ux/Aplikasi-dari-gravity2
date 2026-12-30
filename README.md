# Kisah Shorts Generator (9:16)

Fondasi modular aplikasi generator YouTube Shorts cerita/narasi vertikal (`9:16`) bergaya animasi pendek (mengambil pola struktur penceritaan seperti `@kisahasalmula`: *hook* memancing rasa ingin tahu → skeptisisme → penjelasan → aksi → eskalasi → *payoff*).

Proyek ini dirancang agar **tidak menggabungkan semua logika di satu file**, tidak menyimpan API key di kode sumber, dan dapat diuji sepenuhnya dalam **mock/dry-run mode** tanpa menghabiskan kredit API.

## Struktur Folder

```text
kisah-shorts-generator/
├── config/
│   ├── default.config.json          # Parameter render 9:16, audio loudnorm, subtitle, review gate
│   ├── story-example.json           # Contoh cerita pendek (topik & beats)
│   └── presets/
│       └── kisahasalmula.json       # Anchor gaya visual, karakter, latar, pencahayaan
├── src/
│   ├── schema/
│   │   ├── video-project.schema.json # JSON Schema resmi (draft 2020-12)
│   │   └── video-project.ts          # Skema Zod + tipe TypeScript + validator
│   ├── prompts/
│   │   ├── consistency-anchors.ts    # Kunci konsistensi karakter, latar, palet, dan lighting
│   │   ├── story-blueprint.ts        # Ekspansi topik singkat → daftar beat naratif
│   │   └── prompt-builder.ts         # Pembangun storyboard konsisten per adegan
│   ├── adapters/
│   │   ├── tts/                      # Kontrak TTS, MockTtsAdapter, stub EnvTtsAdapter
│   │   ├── visual/                   # Kontrak Visual, MockVisual, CuratedAsset (3D/2D), stub I2V
│   │   └── subtitle/                 # Formatter SRT & ASS (safe zone 9:16) + generator
│   ├── render/
│   │   ├── ffmpeg-types.ts           # Kontrak input & output compositor
│   │   ├── ffmpeg-filters.ts         # Filtergraph 9:16, xfade/concat, acrossfade, loudnorm, sub
│   │   ├── ffmpeg-command-builder.ts # Pembangun argumen & skrip shell FFmpeg murni
│   │   └── ffmpeg-compositor.ts      # Dry-run exporter & eksekutor FFmpeg
│   ├── pipeline/
│   │   ├── storyboard-service.ts     # Pembuatan & penyimpanan storyboard.json tervalidasi
│   │   ├── asset-pipeline.ts         # Orkestrasi TTS + visual + subtitle + laporan lisensi
│   │   ├── review-gate.ts            # Generator review-manifest.json (human-in-the-loop)
│   │   └── run-pipeline.ts           # Orkestrator pipeline end-to-end
│   ├── config/                       # Loader config & pembaca environment variable
│   └── cli/                          # Entry point CLI (`--mode mock|live`)
├── tests/                            # Unit & integration tests (`node:test`)
├── output/                           # Hasil artefak dry-run & target MP4
├── .env.example                      # Contoh variabel environment (tanpa kunci rahasia)
└── package.json
```

## Menjalankan Mock Mode (Dry-Run)

Pastikan Node.js >= 20 terpasang:

```bash
npm install
npm run build
npm run dry-run
```

Opsi CLI kustom:

```bash
node dist/cli/index.js \
  --mode mock \
  --input config/story-example.json \
  --preset config/presets/kisahasalmula.json \
  --subtitle-format ass \
  --asset-mode image_to_video \
  --out output/demo-short
```

Hasil yang otomatis dibuat di `output/demo-short/` (tanpa biaya API dan tanpa memanggil FFmpeg):

- `storyboard.json` — Proyek video tervalidasi sesuai `video-project.schema.json` (berisi `title`, `aspect_ratio: "9:16"`, dan `scenes[]`).
- `audio/<scene_id>.tts.mock.json` — Estimasi durasi aktual narator per adegan.
- `visuals/<scene_id>.visual.mock.json` — Prompt final + anchor konsistensi karakter & latar.
- `subtitles/<scene_id>.ass` & `subtitles/timeline.ass` — Subtitle per adegan dan gabungan (mendukung `--subtitle-format srt`).
- `review-manifest.json` — Checklist review manual per adegan.
- `attribution-report.json` — Rekap status lisensi dan kebutuhan atribusi tiap aset.
- `render/render.sh` & `render/ffmpeg-command.json` — Perintah FFmpeg siap pakai (skala/crop 1080×1920, transisi, `loudnorm` -14 LUFS, *burn-in* subtitle, ekspor MP4 H.264/AAC).

Untuk menjalankan pengujian otomatis:

```bash
npm run build:tests && npm test
```

## Halaman Web Sederhana (Storyboard Viewer & Render Trigger)

Jalankan server lokal tanpa dependensi tambahan:

```bash
npm run web
```

Lalu buka `http://127.0.0.1:4173` di browser untuk:
- Meninjau `output/demo-short/storyboard.json` (atau memuat file JSON lokal lain).
- Melihat pratinjau bingkai vertikal `9:16` beserta subtitle, prompt visual, dan status lisensi tiap adegan.
- Memicu `dry_run`, uji 1 adegan pertama (`scene1_dry_run` / `scene1_synthetic_execute`), serta menampilkan/menyalin `render.sh`.

## Konfigurasi Provider Live (Opsional)

Salin `.env.example` menjadi `.env` dan isi di lingkungan lokal saja (file `.env` sudah masuk `.gitignore`):

- `TTS_PROVIDER`, `TTS_API_KEY`, `TTS_BASE_URL`, `TTS_VOICE_ID`
- `VISUAL_PROVIDER` (`curated` atau provider I2V Anda), `VISUAL_API_KEY`, `VISUAL_BASE_URL`, `CURATED_ASSETS_DIR`
- Untuk mode aset terkurasi lokal, letakkan file `<scene_id>.mp4` / `.png` / `.jpg` di `CURATED_ASSETS_DIR` disertai file sidecar `<nama-aset>.license.json`.
- Untuk menjalankan render MP4 sungguhan (membutuhkan FFmpeg terpasang di sistem), gunakan `--mode live --execute-ffmpeg`.

## Titik Review Manual per Adegan (Human-in-the-Loop)

Setiap pipeline menuliskan `review-manifest.json` dengan empat *checkpoint* default:

1. **`after_storyboard`** — Periksa kekuatan *hook* 3 detik pertama, alur logika cerita, dan akurasi fakta sebelum membuat aset berbayar.
2. **`after_tts_timing`** — Dengarkan/tinjau durasi aktual tiap adegan agar tempo narasi tidak terlalu padat atau lambat.
3. **`after_visual_assets`** — Periksa konsistensi wajah/pakaian karakter, pencahayaan, palet warna, artefak tangan/objek, serta ruang aman bawah (*subtitle-safe zone*).
4. **`before_final_render`** — Verifikasi keterbacaan subtitle (potongan baris & ejaan), kecocokan transisi audio-visual, serta status `license_verified` sebelum menjalankan `render.sh`.

## Kepatuhan Lisensi & Atribusi Aset

- **Jangan gunakan aset pihak ketiga tanpa izin**: Hindari menyalin potongan video, musik, suara, atau karakter berhak cipta milik kanal referensi (termasuk `@kisahasalmula`)—gunakan referensi hanya untuk pola struktur cerita dan *pacing*.
- **Catat lisensi di setiap adegan**: Setiap `asset_ref` memiliki objek `license` (`license_type`, `source_name`, `attribution_required`, `attribution_text`) yang dirangkum otomatis ke `attribution-report.json`.
- **Aset lokal terkurasi (3D/2D)**: Sertakan file `<nama-aset>.license.json` di samping aset. Jika tidak ada, adapter otomatis menandai status aset sebagai `needs_review` agar tidak lolos publikasi tanpa verifikasi.
- **Audio & pengungkapan AI**: Pastikan lisensi komersial untuk *voice/TTS* dan musik latar sudah terpenuhi, serta ikuti kebijakan pengungkapan konten sintetis/AI di YouTube Studio bila berlaku.
