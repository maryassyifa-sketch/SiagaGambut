import { RISK_CLASSES, RAIN_FACTOR } from '../config.js';
import { RiskIcon } from '../components/Icons.jsx';

export default function Method() {
  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="page-title">Metodologi &amp; Keterbatasan (W6)</h2>
        <p className="prose-lead" style={{ marginTop: 10 }}>
          SiagaGambut memakai 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah, yang
          dibagikan dosen. Variabelnya meliputi suhu udara, muka air tanah, kelembapan tanah, dan
          curah hujan. Data yang hilang diisi dengan interpolasi linier atau spline kubik natural,
          lalu kedua metode diuji dengan menyembunyikan sekitar sepuluh persen nilai yang diketahui
          (diulang 30 kali dengan seed tetap) dan menghitung RMSE. Muka air tanah diproyeksikan
          empat hari ke depan dengan pemulusan eksponensial Holt teredam. Kelas risiko ditentukan
          terutama oleh kedalaman muka air tanah terhadap ambang −0,4 m menurut PP No. 57 Tahun
          2016, dengan penyesuaian satu tingkat lebih tinggi bila tanah kering (SM &lt; 45%) dan
          total hujan 7 hari &lt; 5 mm. PFVI ditampilkan sebagai indeks pendamping.
        </p>

        <div className="disclaimer-box" style={{ marginTop: 14 }}>
          <strong>Penafian Akademik:</strong> Aplikasi ini adalah tugas UAS mata kuliah Sistem
          Informasi Kehutanan dan <strong>bukan alat peringatan dini resmi</strong>. Keputusan
          patroli atau pemadaman di lapangan harus mengacu pada pengamatan langsung serta informasi
          instansi berwenang (BPBD, Manggala Agni, KLHK/BRGM).
        </div>
      </section>

      <section className="card">
        <h3 className="section-title">ATURAN KLASIFIKASI RISIKO (W5)</h3>
        <p className="section-sub" style={{ marginTop: 4 }}>
          Ambang −0,4 m mengacu pada PP No. 57 Tahun 2016. Ambang antar kelas lainnya (−0,7 m dan
          −1,0 m) adalah aturan kerja buatan sendiri dan belum divalidasi dengan catatan kejadian
          kebakaran historis.
        </p>

        <div className="data-table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Kelas</th>
                <th>Ambang Muka Air Tanah</th>
                <th>Rekomendasi Tindakan Utama</th>
              </tr>
            </thead>
            <tbody>
              {RISK_CLASSES.map((cls) => (
                <tr key={cls.id}>
                  <td>
                    <span
                      className="method-risk-pill"
                      style={{
                        backgroundColor: cls.color,
                        color: cls.textColor,
                      }}
                    >
                      <RiskIcon level={cls.level} size={16} />
                      {cls.label}
                    </span>
                  </td>
                  <td className="num">{cls.thresholdText}</td>
                  <td style={{ whiteSpace: 'normal', minWidth: 220 }}>{cls.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="section-sub" style={{ marginTop: 10 }}>
          <strong>Aturan tambahan:</strong> Kelas dinaikkan 1 tingkat (maksimal Ekstrem) apabila{' '}
          <span className="num">SM &lt; 45%</span> <strong>dan</strong> total hujan 7 hari terakhir{' '}
          <span className="num">&lt; 5 mm</span>.
        </p>
      </section>

      <section className="card">
        <h3 className="section-title">RUMUS &amp; ALUR PERHITUNGAN</h3>

        <div className="formula-grid" style={{ marginTop: 12 }}>
          <article className="formula-card">
            <h4>1. Imputasi Celah Data (W2)</h4>
            <p>
              <strong>Linier:</strong> menarik garis lurus antara dua titik diketahui terdekat{' '}
              <code>y(t) = y₁ + ((t − t₁) / (t₂ − t₁)) × (y₂ − y₁)</code>.
            </p>
            <p style={{ marginTop: 6 }}>
              <strong>Spline kubik natural:</strong> menyusun polinomial kubik tiap segmen yang
              halus pada turunan pertama dan kedua dengan syarat batas natural{' '}
              <code>S″(t₀) = S″(tₙ) = 0</code>. Nilai estimasi SM dan hujan dibatasi ≥ 0, dan data
              asli tidak pernah ditimpa.
            </p>
          </article>

          <article className="formula-card">
            <h4>2. Proyeksi 4 Hari — Holt Teredam (W4)</h4>
            <pre className="formula-pre">{`l_t = α·y_t + (1 − α)·(l_(t−1) + φ·b_(t−1))
b_t = β·(l_t − l_(t−1)) + (1 − β)·φ·b_(t−1)
ŷ_(t+h) = l_t + (φ + φ² + ... + φ^h)·b_t
Parameter: α = 0,6 · β = 0,2 · φ = 0,5`}</pre>
            <p style={{ marginTop: 6 }}>
              Pita ketidakpastian grafik menggunakan ±RMSE uji mundur per langkah H+1 sampai H+4.
            </p>
          </article>

          <article className="formula-card">
            <h4>3. Konversi Hujan &amp; Cakupan Hari Terpilih</h4>
            <p>
              Satuan kolom <code>Rainfall</code> tidak tertulis di CSV asli. Pola angkanya
              mengindikasikan rata-rata per 10 menit (dugaan), sehingga digunakan asumsi kerja:
            </p>
            <pre className="formula-pre">{`Hujan harian (mm) = Nilai mentah × ${RAIN_FACTOR}`}</pre>
            <p style={{ marginTop: 6 }}>
              <strong>Cakupan perhitungan:</strong> saat petugas memilih hari tertentu lewat pita
              riwayat risiko, status risiko dan proyeksi 4 hari hanya memakai data sampai hari
              tersebut. Sementara itu, imputasi data hilang dan kalibrasi parameter PFVI memakai
              seluruh seri data.
            </p>
          </article>

          <article className="formula-card">
            <h4>4. Indeks Pendamping PFVI (Bonus)</h4>
            <pre className="formula-pre">{`PFVI_t = batas(PFVI_(t−1) + DF_t − RF_t − WTF_t, 0, 300)
DF  = (300 − PFVI_(t−1)) × (0,4982·e^(0,0905·T + 1,6096) − 4,268)
      × 0,001 / (1 + 10,88·e^(−0,001736·R0)),  R0 = 3000 mm
RF  = max(0, hujan_t − 5,1); jika hujan_(t−1) > 5,1 mm maka RF = hujan_t
θ   = (1 + (h / α)^n)^(−(1 − 1/n)),  h = max(0, −WT)
WTF = a − b × (1 − θ) × 300`}</pre>
            <p style={{ marginTop: 6 }}>
              Nilai awal <code>300 × (1 − (SM − 40) / 30)</code> dibatasi 0–300. Parameter{' '}
              <code>a, b, n, α</code> dikalibrasi dengan optimasi Nelder-Mead (<code>n &gt; 1</code>,{' '}
              <code>α &gt; 0</code>). Kelas: Rendah ≤ 75, Sedang ≤ 150, Tinggi ≤ 225, Ekstrem ≤
              300. Catatan: pada paket rujukan <code>peatfr</code>, &ldquo;hujan kemarin&rdquo;
              tampaknya terisi hujan hari yang sama; SiagaGambut mengikuti definisi rumus asli
              (memakai hujan hari <code>t−1</code>).
            </p>
          </article>
        </div>
      </section>

      <section className="card">
        <h3 className="section-title">KETERBATASAN UTAMA</h3>
        <ul className="plain-list" style={{ marginTop: 10 }}>
          <li>
            Data hanya berisi 192 hari tanpa tanggal kalender dan mewakili satu titik lokasi
            pengamatan (Sabangau). Aplikasi menulis &ldquo;Hari ke-192&rdquo;, bukan tanggal
            karangan.
          </li>
          <li>
            Satuan curah hujan diasumsikan (nilai × 144 untuk total harian mm) dan perlu konfirmasi
            dari penyedia data / dosen.
          </li>
          <li>
            Batas antar kelas risiko selain −0,4 m belum divalidasi terhadap data kejadian kebakaran
            aktual.
          </li>
          <li>
            Hasil uji mundur proyeksi Holt teredam setara dengan model naif (mengulang nilai
            terakhir), dan evaluasi imputasi acak terutama mengukur celah pendek.
          </li>
          <li>
            Kalibrasi PFVI mengikuti sensor kelembapan tanah yang fluktuatif di akhir seri data,
            sehingga PFVI hanya ditempatkan sebagai indikator pendamping.
          </li>
        </ul>
      </section>

      <section className="card">
        <h3 className="section-title">SUMBER &amp; REFERENSI</h3>
        <ul className="plain-list" style={{ marginTop: 10 }}>
          <li>
            Mahdiyasa dkk. (2025), <em>Ecological Informatics</em>,
            doi:10.1016/j.ecoinf.2025.103532.
          </li>
          <li>
            Taufik dkk. (2022), <em>Agricultural and Forest Meteorology</em> (konsep Peat Fire
            Vulnerability Index / PFVI).
          </li>
          <li>
            Paket <code>peatfr</code>, github.com/mellygsln/peatfr (dipelajari secara konseptual;
            seluruh kode ditulis mandiri dari awal tanpa menyalin).
          </li>
          <li>
            Peraturan Pemerintah (PP) No. 57 Tahun 2016 tentang Perubahan atas PP No. 71 Tahun 2014
            tentang Perlindungan dan Pengelolaan Ekosistem Gambut (ambang muka air tanah −0,4 m).
          </li>
          <li>
            Syam&rsquo;ani (2025),{' '}
            <em>Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine</em>,
            Vol. 1, ULM Press.
          </li>
        </ul>
      </section>
    </div>
  );
}
