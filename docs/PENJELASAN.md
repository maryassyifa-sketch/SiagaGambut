# Penjelasan File dan Rumus — SiagaGambut

Dokumen ini menjelaskan peran tiap file dan rumus perhitungan pada proyek **SiagaGambut** dengan bahasa sederhana sebagai pegangan presentasi / tanya-jawab UAS.

---

## 1. Gambaran Besar Alur Data

Bayangkan data mengalir seperti ban berjalan dari kiri ke kanan, seluruhnya di dalam peramban (tanpa server):

```text
sabangau.csv (atau CSV unggahan)
  → parseCsv.js    (baca CSV, ubah koma jadi titik, kosong jadi null, cek error)
  → impute.js      (isi sel kosong pakai Linier atau Spline tanpa ubah data asli)
  → evaluate.js    (uji akurasi Linier vs Spline dengan menyembunyikan 10% data)
  → forecast.js    (proyeksi WT 4 hari ke depan + uji mundur untuk pita error)
  → classify.js    (tentukan kelas Rendah/Sedang/Tinggi/Ekstrem + tindakan)
  → pfvi.js        (hitung indeks pendamping PFVI lewat optimasi Nelder-Mead)
  → React UI       (tampilkan ke layar Status, Data, Uji, Metode + Ekspor CSV)
```

Semua file perhitungan murni diletakkan di `src/lib/` agar terpisah dari tampilan React, mudah diuji lewat `tests/`, dan mudah dijelaskan satu per satu.

---

## 2. Penjelasan Tiap File

### Konfigurasi & Data
- [`public/data/sabangau.csv`](../public/data/sabangau.csv): Data mentah 192 hari dari dosen. Memakai koma desimal (`"30,9"`). Hari 114–116 kosong pada WT, SM, dan Rainfall; hari 145 kosong pada Temperature.
- [`src/config.js`](../src/config.js): Pusat semua angka tetap (konstanta): batas aman PP No. 57/2016 (`-0.4`), ambang kelas risiko (`-0.4`, `-0.7`, `-1.0`), aturan tambahan (`SM < 45` dan hujan 7 hari `< 5 mm`), faktor hujan (`RAIN_FACTOR = 144`), parameter Holt (`α=0.6, β=0.2, φ=0.5`), seed evaluasi (`20261218`), serta teks rekomendasi tindakan.
- [`vercel.json`](../vercel.json): Pengaturan deploy statis untuk Vercel Hobby.

### Modul Perhitungan Murni (`src/lib/`)
- [`src/lib/parseCsv.js`](../src/lib/parseCsv.js): Membaca teks CSV menggunakan PapaParse. Mengubah koma desimal menjadi titik, sel kosong menjadi `null` (tidak pernah diubah menjadi 0), dan menolak file jika kolom wajib kurang, baris `< 30`, ada teks yang bukan angka, atau nomor hari tidak berurutan naik satu per satu.
- [`src/lib/impute.js`](../src/lib/impute.js): Mengisi celah kosong (`null`) memakai dua pilihan: **Linier** dan **Spline Kubik Natural**. Data asli selalu disimpan utuh di properti `.raw`, sedangkan sel yang diisi diberi penanda `.isImputed.<variabel> = true`. Kelembapan tanah (SM) dan curah hujan dibatasi tidak boleh negatif (`>= 0`). Juga menghitung `rainfallMm = rainfall * 144`.
- [`src/lib/evaluate.js`](../src/lib/evaluate.js): Menguji apakah Linier atau Spline lebih baik. Memakai generator acak deterministik (`createSeededRng` Mulberry32) agar hasilnya selalu sama setiap kali dijalankan. Menyembunyikan 10% data diketahui (19 titik per variabel), mengisinya kembali, menghitung RMSE (dan MAPE kecuali hujan), lalu mengulangi 30 kali dan mengambil rata-ratanya.
- [`src/lib/forecast.js`](../src/lib/forecast.js): Berisi 4 metode proyeksi muka air tanah 4 hari ke depan: **Holt teredam**, **Naif**, **Regresi linier 14 hari**, dan **Regresi linier 7 hari**. Juga berisi `backtestForecasts` (uji mundur berurutan tanpa membocorkan data masa depan) untuk memperoleh RMSE total dan RMSE per langkah `H+1..H+4` sebagai lebar pita ketidakpastian.
- [`src/lib/classify.js`](../src/lib/classify.js): Menentukan kelas risiko tiap hari berdasarkan kedalaman muka air tanah, menghitung total hujan 7 hari terakhir (hanya sampai hari itu), mengecek aturan tambahan (naik 1 kelas jika `SM < 45%` dan hujan 7 hari `< 5 mm`), serta menyusun kalimat alasan dan daftar tindakan.
- [`src/lib/nelderMead.js`](../src/lib/nelderMead.js): Algoritma optimasi **Nelder-Mead Simplex** yang ditulis mandiri dari nol. Tugasnya mencari kombinasi angka parameter `(a, b, n, α)` yang membuat galat (RMSE) PFVI sekecil mungkin tanpa perlu menghitung turunan matematis.
- [`src/lib/pfvi.js`](../src/lib/pfvi.js): Menghitung indeks kekeringan pendamping **PFVI** (0–300) mengikuti rumus Taufik dkk. (2022). Menjaga syarat `n > 1` dan `α > 0` secara matematis lewat transformasi eksponensial, lalu mengklasifikasikan nilai ke Rendah (≤75), Sedang (≤150), Tinggi (≤225), dan Ekstrem (≤300).
- [`src/lib/exportCsv.js`](../src/lib/exportCsv.js): Mengubah seluruh hasil perhitungan menjadi file CSV siap unduh berisi hari, nilai asli, nilai imputasi, penanda `is_imputed_*`, kelas risiko, dan PFVI.
- [`src/lib/format.js`](../src/lib/format.js): Memformat angka memakai koma desimal Indonesia (`−1,04 m`, `48,3%`).

### Hook & Komponen UI (`src/hooks/`, `src/pages/`, `src/components/`)
- [`src/hooks/usePeatData.js`](../src/hooks/usePeatData.js): Menggabungkan seluruh fungsi `src/lib/` memakai `useMemo` agar React tidak menghitung ulang jika data tidak berubah.
- [`src/App.jsx`](../src/App.jsx): Mengelola state utama (dataset aktif, metode imputasi, hari terpilih, tab aktif, mode malam) serta header atas dan navigasi.
- [`src/pages/Today.jsx`](../src/pages/Today.jsx): Layar **Status** yang merangkai `StatusCard`, `DayPicker` (pita riwayat risiko 192 hari), `ActionCard` (checklist tindakan tersimpan di `localStorage`), `ForecastStrip` (prakiraan 4 hari), `TrendChart` (grafik 14+4 hari), dan `SensorHealth` (sensor + PFVI).
- [`src/pages/DataPage.jsx`](../src/pages/DataPage.jsx): Tab **Data** berisi pemilih metode Linier/Spline, unggah CSV (`UploadCsv.jsx`), 4 grafik variabel dengan titik estimasi berongga, tabel detail hari kosong, dan tabel 192 hari yang bisa difilter.
- [`src/pages/Lab.jsx`](../src/pages/Lab.jsx): Tab **Uji** berisi hasil evaluasi imputasi (W3), hasil uji mundur 4 metode proyeksi (W4), grafik perbandingan RMSE, dan ringkasan parameter kalibrasi PFVI.
- [`src/pages/Method.jsx`](../src/pages/Method.jsx): Tab **Metode** berisi tabel aturan risiko, rumus perhitungan, asumsi hujan ×144, keterbatasan, penafian akademik, dan sumber pustaka (W6).
- [`src/styles/tokens.css`](../src/styles/tokens.css) & [`src/styles/app.css`](../src/styles/app.css): Warna, tipografi (`Barlow Semi Condensed` & `Barlow`), mode malam (`[data-theme='dark']`), serta tata letak responsif 360 px (1 kolom + navigasi bawah) hingga desktop ≥900 px (2 kolom).

### Pengujian Otomatis (`tests/`)
- `parseCsv.test.js`, `impute.test.js`, `evaluate.test.js`, `forecast.test.js`, `classify.test.js`, `pfvi.test.js`, `exportCsv.test.js` — total **19 unit test** yang memastikan seluruh rumus, batas ambang, koma desimal, celah hari 114–116 & 145, batas PFVI 0–300, dan validasi CSV bekerja tepat.

---

## 3. Penjelasan Rumus dengan Bahasa Sederhana

### A. Imputasi Linier vs Spline Kubik Natural
- **Linier:** Jika hari 114–116 kosong, kita cukup menarik garis lurus dari nilai hari 113 (`−0,747 m`) ke hari 117 (`−0,809 m`), lalu membaginya rata menjadi 4 langkah yang sama besar. Sederhana dan tidak pernah "melompat" berlebihan.
- **Spline Kubik Natural:** Alih-alih garis lurus kaku, metode ini menggambar kurva lengkung mulus (polinomial pangkat tiga) yang melewati seluruh titik yang diketahui dengan kemiringan dan kelengkungan yang menyambung mulus. Kekurangannya: jika ada hujan tiba-tiba atau penurunan tajam, kurva bisa sedikit melengkung berlebih (*overshoot*), itulah sebabnya di data Sabangau RMSE Linier lebih kecil.

### B. RMSE dan MAPE
- **RMSE (Root Mean Square Error):** Rata-rata besar kesalahan prediksi, dihitung dengan mengkuadratkan selisih `(estimasi − asli)`, merata-ratakannya, lalu mengakarkannya. Satuannya sama dengan data asli (misal meter untuk WT). Semakin kecil, semakin baik.
- **MAPE (Mean Absolute Percentage Error):** Rata-rata persentase kesalahan `|estimasi − asli| / |asli| × 100%`. Tidak dipakai untuk curah hujan karena banyak hari bernilai `0` (pembagian dengan nol membuat MAPE tak terdefinisi).

### C. Proyeksi 4 Hari — Pemulusan Eksponensial Holt Teredam
Holt teredam memperkirakan dua hal tiap hari:
1. **Level (`l_t`):** perkiraan posisi muka air hari ini (gabungan 60% data terbaru + 40% perkiraan kemarin, karena `α = 0,6`).
2. **Tren (`b_t`):** arah naik/turun harian (gabungan 20% perubahan level terbaru + 80% tren kemarin yang sudah diredam, karena `β = 0,2`).
3. **Faktor redaman (`φ = 0,5`):** untuk memprediksi 1, 2, 3, 4 hari ke depan, tren tidak dibiarkan meluncur terus tanpa henti, melainkan dikurangi setengahnya tiap hari (`0,5`, `0,25`, `0,125`, `0,0625`). Hasilnya lebih stabil daripada regresi garis lurus.

### D. Klasifikasi Risiko Kebakaran Gambut
1. Cek kedalaman muka air tanah (`WT`):
   - `WT ≥ −0,4 m` → **Rendah** (memenuhi ambang batas PP No. 57 Tahun 2016)
   - `−0,7 m ≤ WT < −0,4 m` → **Sedang**
   - `−1,0 m ≤ WT < −0,7 m` → **Tinggi**
   - `WT < −1,0 m` → **Ekstrem**
2. Cek aturan tambahan: jika **kelembapan tanah `< 45%`** DAN **total hujan 7 hari terakhir `< 5 mm`**, naikkan risiko 1 tingkat (maksimal tetap Ekstrem).

### E. Indeks Pendamping PFVI (Taufik dkk. 2022)
PFVI menilai kerentanan kekeringan gambut pada skala **0 (sangat basah)** sampai **300 (sangat kering)**. Setiap hari, nilai PFVI kemarin diperbarui dengan tiga komponen:
1. **Faktor Pengeringan (`DF_t`, menambah kekeringan):** makin panas suhu udara `T`, makin cepat gambut mengering.
2. **Faktor Hujan (`RF_t`, mengurangi kekeringan):** hujan hari ini dikurangi kehilangan intersepsi `5,1 mm`; namun jika kemarin sudah hujan lebat (`> 5,1 mm`), tajuk dianggap sudah basah sehingga seluruh hujan hari ini langsung membasahi gambut. *(Catatan: pada paket `peatfr` terdapat ketidaksesuaian karena variabel hujan kemarin tampak mengambil hujan hari yang sama; di SiagaGambut rumus diikuti secara tepat menggunakan hujan hari sebelumnya `t−1`.)*
3. **Faktor Muka Air Tanah (`WTF_t`, pengaruh pasokan air dari bawah):** dihitung lewat kurva retensi air tanah `θ` berbasis kedalaman muka air `h` dan 4 parameter `(a, b, n, α)` yang dicari lewat Nelder-Mead agar kurva PFVI sedekat mungkin dengan indeks kekeringan dari sensor kelembapan tanah `300 × (1 − (SM − 40) / 30)`.
