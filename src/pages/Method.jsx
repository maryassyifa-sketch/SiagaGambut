import { RAIN_FACTOR, RISK_CLASSES } from '../config.js';
import { RiskIcon } from '../components/Icons.jsx';

export default function Method() {
  return (
    <div className="method-doc">
      <section className="panel">
        <h2 className="page-title">Metodologi &amp; Keterbatasan</h2>
        <p className="prose-text" style={{ marginTop: 10 }}>
          SiagaGambut memakai 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah,
          dengan variabel suhu, muka air tanah, kelembapan tanah, dan curah hujan. Data yang hilang
          diisi dengan interpolasi linier atau spline kubik natural, lalu diuji dengan menyembunyikan
          10% nilai diketahui sebanyak 30 kali. Muka air tanah diproyeksikan empat hari ke depan
          memakai pemulusan eksponensial Holt teredam. Kelas risiko ditentukan terutama oleh
          kedalaman air terhadap ambang −0,4 m menurut PP No. 57 Tahun 2016, dengan kenaikan satu
          tingkat bila tanah kering (SM &lt; 45%) dan hujan 7 hari &lt; 5 mm. PFVI ditampilkan
          sebagai indeks pendamping.
        </p>

        <div className="disclaimer-strip">
          Aplikasi ini adalah tugas akademik dan <strong>bukan alat peringatan resmi</strong>.
          Keputusan lapangan harus mengacu pada pengamatan langsung dan informasi instansi
          berwenang.
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3 className="panel-title">Aturan Klasifikasi Risiko</h3>
          <span className="panel-meta">Acuan batas aman: PP No. 57/2016</span>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kelas</th>
                <th>Muka Air Tanah</th>
                <th>Tindakan Utama</th>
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
                      <RiskIcon level={cls.level} size={15} />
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

        <p className="footnote-line">
          <strong>Aturan tambahan:</strong> naik satu kelas (maksimal Ekstrem) bila{' '}
          <span className="num">SM &lt; 45%</span> dan total hujan 7 hari{' '}
          <span className="num">&lt; 5 mm</span>. Ambang selain −0,4 m adalah aturan buatan sendiri
          dan belum divalidasi dengan data kejadian kebakaran.
        </p>
      </section>

      <section className="panel">
        <h3 className="panel-title">Rumus &amp; Cakupan Perhitungan</h3>

        <div className="formula-list">
          <div className="formula-item">
            <h4>Imputasi (Linier &amp; Spline Kubik Natural)</h4>
            <p>
              Linier menarik garis lurus antar titik diketahui terdekat; spline kubik menyusun
              kurva halus berbatas natural (<code>S″ = 0</code> di ujung). Hasil estimasi SM dan
              hujan dibatasi ≥ 0 dan data asli tidak pernah ditimpa.
            </p>
          </div>

          <div className="formula-item">
            <h4>Proyeksi 4 Hari — Holt Teredam</h4>
            <pre className="formula-pre">{`l_t = α·y_t + (1 − α)·(l_(t−1) + φ·b_(t−1))
b_t = β·(l_t − l_(t−1)) + (1 − β)·φ·b_(t−1)
ŷ_(t+h) = l_t + (φ + φ² + ... + φ^h)·b_t   (α=0,6; β=0,2; φ=0,5)`}</pre>
          </div>

          <div className="formula-item">
            <h4>Konversi Hujan &amp; Pemilihan Hari</h4>
            <p>
              Asumsi kerja curah hujan: <code>total harian (mm) = nilai mentah × {RAIN_FACTOR}</code>.
              Saat memilih hari lewat pita riwayat, status risiko dan proyeksi 4 hari hanya memakai
              data hingga hari tersebut, sedangkan imputasi celah dan kalibrasi PFVI memakai seluruh
              seri data.
            </p>
          </div>

          <div className="formula-item">
            <h4>Indeks Pendamping PFVI (Taufik dkk. 2022)</h4>
            <pre className="formula-pre">{`PFVI_t = batas(PFVI_(t−1) + DF_t − RF_t − WTF_t, 0, 300)
DF  = (300 − PFVI_(t−1)) × (0,4982·e^(0,0905·T + 1,6096) − 4,268) × 0,001
      / (1 + 10,88·e^(−0,001736·3000))
RF  = max(0, hujan_t − 5,1); jika hujan_(t−1) > 5,1 mm maka RF = hujan_t
θ   = (1 + (h/α)^n)^(−(1 − 1/n)),   WTF = a − b × (1 − θ) × 300`}</pre>
            <p>
              Nilai awal <code>300 × (1 − (SM − 40) / 30)</code> dibatasi 0–300; parameter{' '}
              <code>a, b, n, α</code> dikalibrasi dengan Nelder-Mead (<code>n &gt; 1</code>,{' '}
              <code>α &gt; 0</code>). Kelas: Rendah ≤ 75, Sedang ≤ 150, Tinggi ≤ 225, Ekstrem ≤
              300. Berbeda dari paket <code>peatfr</code> yang tampak mengisi &ldquo;hujan
              kemarin&rdquo; dengan hari yang sama, perhitungan di sini mengikuti definisi rumus
              (memakai hujan <code>t−1</code>).
            </p>
          </div>
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-title">Keterbatasan</h3>
        <ul className="plain-list">
          <li>Data 192 hari tidak bertanggal dan hanya mewakili satu lokasi (Sabangau).</li>
          <li>Satuan curah hujan tidak tertulis di CSV dan diasumsikan (nilai × 144).</li>
          <li>Batas kelas selain −0,4 m belum divalidasi dengan data kejadian kebakaran.</li>
          <li>Proyeksi Holt teredam tidak lebih akurat daripada mengulang nilai terakhir.</li>
          <li>Kalibrasi PFVI bergantung pada sensor kelembapan yang fluktuatif di akhir data.</li>
        </ul>
      </section>

      <section className="panel">
        <h3 className="panel-title">Sumber</h3>
        <ul className="plain-list">
          <li>Mahdiyasa dkk. (2025), <em>Ecological Informatics</em>, doi:10.1016/j.ecoinf.2025.103532.</li>
          <li>Taufik dkk. (2022), <em>Agricultural and Forest Meteorology</em>.</li>
          <li>Paket <code>peatfr</code>, github.com/mellygsln/peatfr (dipelajari, kode ditulis mandiri).</li>
          <li>PP No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut.</li>
          <li>Syam&rsquo;ani (2025), <em>Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine</em>, Vol. 1, ULM Press.</li>
        </ul>
      </section>
    </div>
  );
}
