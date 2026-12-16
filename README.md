# SiagaGambut — Dashboard Petugas Lapangan

Aplikasi web statis peringatan dini kebakaran lahan gambut berbasis muka air tanah untuk petugas patroli lapangan.

- **Mata Kuliah:** Sistem Informasi Kehutanan (UAS)
- **NIM:** H243600300 · **Konsep Digit 0** (Dashboard Petugas Lapangan)
- **Dataset:** 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (`public/data/sabangau.csv`)
- **Arsitektur:** React + Vite (JavaScript), CSS biasa dengan variabel, tanpa backend, database, maupun login. Seluruh perhitungan berjalan lokal di peramban.

---

## Konsep Utama

Petugas lapangan membuka **satu layar Status** dan dalam kurang dari 3 detik langsung mengetahui:
1. **Kelas risiko hari terpilih** (warna, ikon berbeda tiap kelas, kedalaman air terhadap batas aman PP No. 57/2016 sebesar `−0,4 m`, dan rekomendasi tindakan).
2. **Pita riwayat risiko 192 hari** — ciri khas antarmuka berisi 192 garis tipis berwarna sesuai kelas harian yang bisa digeser dengan jari atau keyboard untuk meninjau hari lain.
3. **Daftar tindakan lapangan yang bisa dicentang** (tersimpan otomatis di `localStorage` peramban).
4. **Proyeksi 4 hari ke depan (Holt teredam)** dan **grafik muka air 14 hari + 4 hari proyeksi** lengkap dengan arsir zona rawan di bawah `−0,4 m`, titik estimasi berongga, garis proyeksi putus-putus, dan pita ketidakpastian `±RMSE`.
5. **Kondisi sensor dan indeks pendamping PFVI** (Taufik dkk. 2022) beserta **Mode Malam** untuk patroli malam.

---

## Cara Menjalankan Lokal

Pastikan Node.js (v18+) dan npm sudah terpasang:

```bash
npm install
npm run dev
```

Perintah pengujian dan build produksi:

```bash
npm test          # Menjalankan seluruh unit test (Vitest)
npm run build     # Membangun bundle statis ke folder dist/
npm run preview   # Meninjau hasil build produksi secara lokal
```

---

## Persiapan & Cara Deploy ke Vercel

Repositori sudah dilengkapi konfigurasi [`vercel.json`](./vercel.json) dan dataset statis di [`public/data/sabangau.csv`](./public/data/sabangau.csv).

1. Buat repositori publik baru di GitHub, lalu unggah proyek ini:
   ```bash
   git remote add origin https://github.com/<username>/siaga-gambut.git
   git push -u origin main
   ```
2. Masuk ke [Vercel](https://vercel.com/) (paket Hobby / gratis) → **Add New Project** → pilih repositori GitHub tersebut.
3. Vercel otomatis mendeteksi Vite (`npm run build`, output `dist`). Tidak perlu mengatur *environment variables* atau database.
4. Klik **Deploy**, lalu uji tautan hasil deploy melalui jendela penyamaran (*incognito*) di ponsel dan desktop tanpa login.

---

## Hasil Perhitungan Aktual Aplikasi (Data Sabangau)

Seluruh angka berikut dihitung langsung oleh kode JavaScript aplikasi pada `public/data/sabangau.csv` (192 hari, 10 sel kosong: WT/SM/Hujan hari 114–116 dan Suhu hari 145).

### 1. Evaluasi Imputasi — Masking 10% × 30 Uji (Seed `20261218`)

| Variabel | Titik Uji/Sesi | RMSE Linier | RMSE Spline | MAPE Linier | MAPE Spline | Terbaik |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Muka Air Tanah (m) | 19 | **0,0299** | 0,0328 | 2,16% | 2,52% | Linier |
| Kelembapan Tanah (%) | 19 | **1,70** | 2,45 | 2,15% | 3,09% | Linier |
| Curah Hujan (nilai mentah) | 19 | **0,0143** | 0,0194 | — (banyak nol) | — (banyak nol) | Linier |
| Suhu Udara (°C) | 19 | **1,28** | 1,52 | 2,91% | 3,51% | Linier |

Interpolasi **Linier** unggul pada keempat variabel sehingga dijadikan metode bawaan (pengguna tetap dapat beralih ke Spline Kubik Natural di tab Data atau Uji).

### 2. Uji Mundur Proyeksi 4 Hari Muka Air Tanah (168 Titik Asal Uji)

| Metode | RMSE Total (m) | H+1 | H+2 | H+3 | H+4 |
| --- | :---: | :---: | :---: | :---: | :---: |
| **Holt teredam (α 0,6; β 0,2; φ 0,5)** | **0,0670** | 0,0469 | 0,0632 | 0,0733 | 0,0799 |
| Naif (nilai terakhir diulang) | 0,0672 | 0,0446 | 0,0629 | 0,0741 | 0,0815 |
| Regresi linier 14 hari | 0,0803 | 0,0621 | 0,0750 | 0,0855 | 0,0947 |
| Regresi linier 7 hari | 0,0906 | 0,0607 | 0,0820 | 0,0983 | 0,1129 |

Holt teredam hampir setara dengan model naif sehingga tidak diklaim lebih akurat; RMSE per langkah (`H+1..H+4`) ditampilkan jujur sebagai pita ketidakpastian pada grafik.

### 3. Distribusi Kelas Risiko & Indeks Pendamping PFVI

- **Distribusi 192 hari (imputasi linier):** `0` Hari Rendah · `66` Hari Sedang · `73` Hari Tinggi · `53` Hari Ekstrem.
- **Hari ke-192:** **Ekstrem** — muka air tanah `−1,04 m` (`0,64 m` di bawah batas aman `−0,4 m`), kelembapan `48,3%`, hujan harian `0,05 mm` (asumsi ×144; 7 hari terakhir `5,3 mm`), suhu `34,2 °C`.
- **Kalibrasi PFVI (Nelder-Mead):** RMSE `15,74` (`a = 8,800`, `b = 0,078`, `n = 2,718`, `α = 1,148`), rentang nilai `82,3–258,1` (terkunci 0–300), Hari ke-192 = `258,1` (Ekstrem).

---

## Tangkapan Layar Aplikasi

### Layar Status (Desktop & Ponsel 360 px)
![Layar Status Desktop](docs/screenshots/app-status-desktop.png)

<p align="center">
  <img src="docs/screenshots/app-status-mobile.png" alt="Layar Status Ponsel 360 px" width="320" />
</p>

### Tab Data Lapangan (W1–W2, Unggah & Ekspor CSV)
![Tab Data Lapangan](docs/screenshots/app-data-desktop.png)

### Tab Evaluasi Model (W3–W4 & Kalibrasi PFVI)
![Tab Evaluasi Model](docs/screenshots/app-uji-desktop.png)

### Tab Metodologi (W6) & Mode Malam Patroli
![Tab Metodologi](docs/screenshots/app-metode-desktop.png)
![Mode Malam Patroli](docs/screenshots/app-status-dark-desktop.png)

---

## Struktur Folder

```text
siaga-gambut/
├── public/data/sabangau.csv       # Dataset 192 hari Sabangau
├── docs/
│   ├── PENJELASAN.md              # Penjelasan tiap file & rumus dengan bahasa sederhana
│   └── screenshots/               # Tangkapan layar aplikasi
├── src/
│   ├── main.jsx
│   ├── App.jsx                    # Tab utama, state, tema malam, unggah/ekspor
│   ├── config.js                  # Ambang batas, RAIN_FACTOR (144), seed, metadata
│   ├── lib/                       # Fungsi murni (terpisah dari UI React)
│   │   ├── parseCsv.js            # Parser koma desimal & validasi ketat
│   │   ├── impute.js              # Interpolasi linier & spline kubik natural
│   │   ├── evaluate.js            # Masking 10% × 30 uji (RMSE & MAPE)
│   │   ├── forecast.js            # Holt teredam, naif, regresi 14/7 hari & uji mundur
│   │   ├── classify.js            # Klasifikasi 4 kelas + aturan tambahan SM & hujan
│   │   ├── nelderMead.js          # Optimasi simplex Nelder-Mead dari nol
│   │   ├── pfvi.js                # Indeks pendamping PFVI (Taufik dkk. 2022)
│   │   ├── exportCsv.js           # Pembuat file ekspor CSV lengkap
│   │   └── format.js              # Pemformat angka koma desimal Indonesia
│   ├── hooks/usePeatData.js       # Merangkai seluruh alur data
│   ├── pages/
│   │   ├── Today.jsx              # Tab Status
│   │   ├── DataPage.jsx           # Tab Data (W1–W2)
│   │   ├── Lab.jsx                # Tab Uji (W3–W4)
│   │   └── Method.jsx             # Tab Metode (W6)
│   ├── components/                # StatusCard, DayPicker, ActionCard, ForecastStrip,
│   │                              # TrendChart, SensorHealth, UploadCsv, BottomNav, Icons
│   └── styles/                    # tokens.css & app.css (CSS biasa + mode malam)
├── tests/                         # 19 unit test (Vitest)
├── vercel.json
└── README.md
```

---

## Pustaka & Sumber Referensi

### Pustaka Perangkat Lunak
- **React 18** & **Vite 6** — antarmuka komponen dan build statis.
- **Recharts 2** — grafik seri waktu, arsir zona rawan, titik berongga, dan pita ketidakpastian.
- **PapaParse 5** — pembacaan CSV di peramban.
- **Vitest 3** — pengujian unit otomatis (`tests/`).

### Referensi Ilmiah & Regulasi
- Mahdiyasa dkk. (2025), *Ecological Informatics*, doi:10.1016/j.ecoinf.2025.103532.
- Taufik dkk. (2022), *Agricultural and Forest Meteorology* (Peat Fire Vulnerability Index / PFVI).
- Paket `peatfr`, `github.com/mellygsln/peatfr` (dipelajari secara konseptual; seluruh kode PFVI dan Nelder-Mead ditulis mandiri tanpa menyalin kode sumber paket).
- Peraturan Pemerintah (PP) No. 57 Tahun 2016 (batas aman muka air tanah gambut `−0,4 m`).
- Syam’ani (2025), *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine*, Vol. 1, ULM Press.

---

## Pengakuan Penggunaan AI

Sebagian penyusunan struktur kode, pembuatan fungsi uji otomatis, perapian gaya CSS responsif, serta dokumentasi pada proyek ini dibantu menggunakan asisten pemrograman berbasis AI. Seluruh keputusan arsitektur, pemilihan metode, verifikasi rumus terhadap data CSV Sabangau, pengecekan hasil perhitungan, dan validasi tampilan diperiksa langsung pada kode sumber dan hasil uji aplikasi.

---

## Ringkasan Satu Halaman

**SiagaGambut** menerjemahkan 192 hari data sensor gambut Sabangau (suhu, muka air tanah, kelembapan tanah, dan curah hujan) menjadi sistem pendukung keputusan lapangan yang ringan, cepat dibuka di ponsel (lebar 360 px) maupun desktop, serta bekerja tanpa server. Celah data pada hari 114–116 dan 145 diisi menggunakan interpolasi linier (unggulan pada evaluasi masking 10% × 30 uji di keempat variabel dibanding spline kubik natural) tanpa menimpa data asli. Muka air tanah diproyeksikan 4 hari ke depan dengan Holt teredam (`α=0,6; β=0,2; φ=0,5`; RMSE uji mundur `0,0670 m`, setara model naif `0,0672 m`) lengkap dengan pita ketidakpastian `±RMSE`. Status risiko diklasifikasikan ke empat kelas (**Rendah, Sedang, Tinggi, Ekstrem**) mengacu pada ambang `−0,4 m` PP No. 57/2016 beserta aturan tambahan kering (`SM < 45%` dan hujan 7 hari `< 5 mm`), menghasilkan 0 Rendah, 66 Sedang, 73 Tinggi, dan 53 Ekstrem (Hari ke-192 berstatus **Ekstrem**). Fitur bonus meliputi indeks pendamping PFVI berbasis kalibrasi Nelder-Mead (`RMSE 15,74`), unggah CSV lokal dengan validasi penuh, ekspor CSV hasil lengkap, serta Mode Malam patroli. **Keterbatasan utama:** data tidak bertanggal dan hanya satu lokasi, satuan curah hujan diasumsikan (`×144`), ambang selain `−0,4 m` belum divalidasi dengan data kejadian kebakaran aktual, dan aplikasi ini bersifat akademik (bukan alat peringatan resmi).
