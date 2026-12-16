# Penjelasan Proyek per Halaman — SiagaGambut

Dokumen ini merangkum penjelasan tiap halaman web **SiagaGambut** secara singkat, tepat, dan sesuai data aktual aplikasi untuk bahan penyusunan laporan UAS.

---

## Ringkasan Proyek

**SiagaGambut** adalah dashboard web statis peringatan dini kebakaran lahan gambut untuk petugas patroli lapangan menggunakan **192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah** (`public/data/sabangau.csv`). Aplikasi dibangun dengan **React + Vite (JavaScript)** dan CSS biasa tanpa backend, database, maupun login—seluruh pembacaan CSV, pengisian data kosong, proyeksi, klasifikasi risiko, dan indeks PFVI dihitung langsung di peramban.

Aplikasi terdiri atas **4 halaman (tab)** yang dapat diakses melalui navigasi atas (desktop ≥ 900 px) atau navigasi bawah (ponsel 360 px), dilengkapi tombol **Mode Malam** (ikon bulan/matahari) untuk penggunaan patroli malam.

---

## 1. Halaman Status (`src/pages/Today.jsx`)

**Fungsi utama:** Memberikan keputusan cepat kondisi bahaya kebakaran hari terpilih, tren muka air tanah, dan daftar tindakan lapangan dalam satu layar.

**Bagian di dalam halaman:**
1. **Blok Status Risiko & Telemetri 2×2** (`StatusCard.jsx`)
   - **Kartu Status:** Menampilkan nomor hari, kelas risiko (**Rendah**, **Sedang**, **Tinggi**, atau **Ekstrem**) dengan warna serta ikon berbeda tiap kelas, dan satu kalimat ringkas posisi muka air terhadap batas aman PP No. 57/2016 (`−0,4 m`).
   - **Panel Telemetri 2×2:** Menampilkan 4 angka hari tersebut: Muka Air Tanah (`m`), Kelembapan Tanah (`%`), Curah Hujan (`mm`, asumsi `nilai mentah × 144` beserta total 7 hari terakhir), dan Suhu Udara (`°C`). Nilai hasil pengisian celah ditandai label **Estimasi** dengan titik berongga.
   - *Contoh Hari ke-192:* Status **EKSTREM** (`−1,04 m` atau `0,64 m` di bawah batas aman `−0,4 m`; kelembapan `48,3%`; hujan harian `0,05 mm` / 7 hari `5,3 mm`; suhu `34,2 °C`).
2. **Pita Riwayat Risiko 192 Hari** (`DayPicker.jsx`)
   - Berisi **192 garis tipis berwarna** sesuai kelas risiko tiap hari (`0` Rendah, `66` Sedang, `73` Tinggi, `53` Ekstrem pada data Sabangau dengan imputasi linier).
   - Dapat digeser dengan jari/mouse, tombol panah keyboard (`ArrowLeft`/`ArrowRight`/`Home`/`End`), tombol `‹`/`›`, atau dropdown pilih hari. Mengubah hari hanya memakai data hingga hari tersebut untuk menentukan status dan proyeksi.
3. **Tindakan Lapangan** (`ActionCard.jsx`)
   - Daftar langkah operasional sesuai kelas risiko hari terpilih yang dapat dicentang petugas dan otomatis tersimpan di `localStorage` peramban (dilengkapi tombol `Reset`).
4. **Grafik Tren & Proyeksi 4 Hari** (`TrendChart.jsx` & `ForecastStrip.jsx`)
   - Menampilkan muka air tanah **14 hari terakhir** (garis cokelat, titik solid untuk pengamatan asli, titik berongga untuk estimasi) plus **4 hari proyeksi ke depan (`H+1` s.d. `H+4`)** memakai pemulusan eksponensial **Holt teredam** (`α = 0,6; β = 0,2; φ = 0,5`).
   - Area di bawah `−0,4 m` diarsir merah tipis sebagai zona rawan; garis proyeksi digambar putus-putus dengan pita ketidakpastian `±RMSE` uji mundur.
   - Di bawah grafik terdapat **4 kotak proyeksi horizontal** (`H+1` sampai `H+4`) yang menampilkan nilai prediksi, kelas risiko, dan rentang `±RMSE` (pada Hari ke-192, `H+1` s.d. `H+4` diproyeksikan sekitar `−1,04 m` / Ekstrem).
5. **Baris Sensor & PFVI** (`SensorHealth.jsx`)
   - Menunjukkan kelengkapan sensor pada hari terpilih (`Lengkap 4/4 sensor` atau variabel yang diestimasi) serta nilai **PFVI pendamping** (`258/300 · Ekstrem`, RMSE kalibrasi `15,7` pada Hari ke-192) dengan tautan cepat ke halaman **Metode**.

---

## 2. Halaman Data (`src/pages/DataPage.jsx`)

**Fungsi utama:** Eksplorasi data mentah 4 variabel, perbandingan metode pengisian celah kosong (imputasi), unggah CSV baru, dan ekspor hasil ke CSV.

**Bagian di dalam halaman:**
1. **Toolbar & Ringkasan Statistik**
   - **Pemilih Metode Imputasi (`Linier` / `Spline`):** Mengganti metode pengisian celah di seluruh aplikasi tanpa menimpa data asli.
   - **`+ Unggah CSV`** (`UploadCsv.jsx`): Memuat file CSV lain secara lokal di peramban. File divalidasi (wajib punya 5 kolom `day-`, `Temperature`, `Water Table`, `Soil Moisture`, `Rainfall`, angka valid, hari berurutan naik, minimal 30 baris). Jika memakai file unggahan, muncul tombol **Kembali ke Sabangau**.
   - **`Ekspor CSV`** (`exportCsv.js`): Mengunduh file `.csv` berisi hari, nilai asli, nilai setelah imputasi, penanda `is_imputed_*`, kelas risiko, dan nilai serta kelas PFVI.
   - **Ringkasan 4 Variabel:** Rentang minimum–maksimum dan rata-rata untuk WT (`−1,05 m` s.d. `−0,43 m`), SM (`12,9%` s.d. `61,7%`), Curah Hujan (`0,0` s.d. `19,8 mm`), dan Suhu (`28,2 °C` s.d. `36,4 °C`).
2. **Empat Grafik Variabel**
   - Grafik garis untuk Muka Air Tanah (garis batas `−0,4 m`), Kelembapan Tanah (garis batas `45%`), Curah Hujan (`mm`), dan Suhu Udara (`°C`). Nilai hasil imputasi digambar dengan **titik berongga** dan garis vertikal menandai hari yang sedang aktif.
3. **Tabel Celah Data**
   - Menampilkan khusus hari yang datanya kosong di CSV asli (**hari 114–116** untuk WT, SM, Hujan; **hari 145** untuk Suhu) beserta perbandingan angka hasil estimasi **Linier** vs **Spline** dan tombol `Buka →` untuk melompat ke halaman Status hari tersebut.
4. **Tabel Harian**
   - Menampilkan seluruh 192 baris pengamatan (24 baris per halaman) lengkap dengan filter (`Semua`, `Estimasi`, `Ekstrem`, `Tinggi`, `Sedang`, `Rendah`), kelas risiko, PFVI, dan tombol `Buka` ke hari terkait.

---

## 3. Halaman Uji (`src/pages/Lab.jsx`)

**Fungsi utama:** Membuktikan secara kuantitatif metode imputasi terbaik dan mengevaluasi akurasi proyeksi muka air tanah.

**Bagian di dalam halaman:**
1. **Evaluasi Imputasi (Masking 10% × 30 Uji)**
   - Menyembunyikan 10% titik yang diketahui (`19` titik per sesi) sebanyak `30` kali dengan seed tetap (`20261218`), lalu membandingkan **RMSE** dan **MAPE** antara **Linier** dan **Spline Kubik Natural**:
     - Muka Air Tanah: RMSE Linier **`0,0299 m`** vs Spline `0,0328 m` (MAPE `2,16%` vs `2,52%`)
     - Kelembapan Tanah: RMSE Linier **`1,70%`** vs Spline `2,45%` (MAPE `2,15%` vs `3,09%`)
     - Curah Hujan (nilai mentah): RMSE Linier **`0,0143`** vs Spline `0,0194` (MAPE tidak dihitung karena banyak nilai nol)
     - Suhu Udara: RMSE Linier **`1,28 °C`** vs Spline `1,52 °C` (MAPE `2,91%` vs `3,51%`)
   - Disertai grafik batang persentase penurunan RMSE Linier dibanding Spline. Karena Linier unggul di **4 dari 4 variabel**, Linier dipilih sebagai metode bawaan.
2. **Uji Mundur Proyeksi 4 Hari (Walk-Forward Backtest)**
   - Menguji 4 metode proyeksi dari `168` titik asal uji (mulai Hari ke-21) ke `H+1` s.d. `H+4`:
     - **Holt teredam (`α=0,6; β=0,2; φ=0,5`):** RMSE total **`0,0670 m`** (`H+1: 0,0469`, `H+2: 0,0632`, `H+3: 0,0733`, `H+4: 0,0799`)
     - **Naif (ulang nilai terakhir):** RMSE total `0,0672 m`
     - **Regresi linier 14 hari:** RMSE total `0,0803 m`
     - **Regresi linier 7 hari:** RMSE total `0,0906 m`
   - Disertai grafik pertumbuhan galat per langkah (`H+1` s.d. `H+4`). Dijelaskan secara jujur bahwa Holt teredam setara dengan model naif sehingga ketidakpastian `±RMSE` tetap ditampilkan.
3. **Kalibrasi PFVI (Nelder-Mead)**
   - Menampilkan hasil optimasi parameter PFVI terhadap indeks kekeringan berbasis kelembapan tanah: **RMSE `15,74`**, `a = 8,800`, `b = 0,078`, `n = 2,718`, `α = 1,148`, dan rentang nilai PFVI `82,3` s.d. `258,1` (dibatasi `0–300` dengan syarat `n > 1` dan `α > 0`).

---

## 4. Halaman Metode (`src/pages/Method.jsx`)

**Fungsi utama:** Dokumentasi ilmiah dan transparansi aturan, rumus, asumsi, keterbatasan, serta sumber pustaka agar aplikasi dapat dipertanggungjawabkan.

**Bagian di dalam halaman:**
1. **Ringkasan Metodologi & Penafian Akademik**
   - Menjelaskan alur data dari 192 hari Sabangau, pengisian celah, proyeksi, klasifikasi, dan penegasan bahwa aplikasi ini adalah **tugas akademik dan bukan alat peringatan resmi** (keputusan lapangan tetap mengikuti pengamatan langsung dan instansi berwenang).
2. **Aturan Klasifikasi Risiko**
   - Tabel 4 kelas berdasarkan muka air tanah: **Rendah** (`≥ −0,4 m`, PP No. 57/2016), **Sedang** (`−0,7 m ≤ WT < −0,4 m`), **Tinggi** (`−1,0 m ≤ WT < −0,7 m`), dan **Ekstrem** (`< −1,0 m`), beserta rekomendasi tindakannya.
   - Aturan tambahan: naik 1 tingkat (maksimal Ekstrem) bila `SM < 45%` dan hujan 7 hari `< 5 mm`.
3. **Rumus & Cakupan Perhitungan**
   - Merinci rumus **Imputasi Linier & Spline Kubik Natural**, **Holt Teredam**, **Konversi Hujan (`× 144`)**, **cakupan perhitungan saat memilih hari** (status & proyeksi hanya memakai data sampai hari terpilih; imputasi & kalibrasi PFVI memakai seluruh data), serta rumus **PFVI** (`DF_t`, `RF_t`, `θ`, `WTF_t`) termasuk catatan bahwa SiagaGambut memakai hujan kemarin (`t−1`) sesuai definisi rumus, bukan hujan hari yang sama seperti pada paket `peatfr`.
4. **Keterbatasan**
   - Data tidak bertanggal dan hanya satu lokasi (Sabangau); satuan hujan diasumsikan (`×144`); batas kelas selain `−0,4 m` belum divalidasi terhadap data kejadian kebakaran; proyeksi tidak lebih baik daripada model naif; kalibrasi PFVI bergantung pada sensor kelembapan.
5. **Sumber Pustaka**
   - Mahdiyasa dkk. (2025), Taufik dkk. (2022), paket `peatfr` (dipelajari secara konseptual tanpa menyalin kode), PP No. 57 Tahun 2016, dan Syam’ani (2025).
