import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { VARIABLES } from '../config.js';
import { formatIdNumber } from '../lib/format.js';

export default function Lab({
  imputationEval,
  forecastBacktest,
  imputeMethod,
  onChangeImputeMethod,
  pfviResult = null,
}) {
  if (!imputationEval || !forecastBacktest) return null;

  const forecastBarData = forecastBacktest.ranked.map((m) => ({
    name: m.shortLabel,
    rmse: Number(m.rmse.toFixed(4)),
  }));

  const horizonData = [0, 1, 2, 3].map((idx) => ({
    step: `H+${idx + 1}`,
    holt: Number((forecastBacktest.methods.holt.byHorizonRmse[idx] ?? 0).toFixed(4)),
    naive: Number((forecastBacktest.methods.naive.byHorizonRmse[idx] ?? 0).toFixed(4)),
    reg14: Number((forecastBacktest.methods.reg14.byHorizonRmse[idx] ?? 0).toFixed(4)),
    reg7: Number((forecastBacktest.methods.reg7.byHorizonRmse[idx] ?? 0).toFixed(4)),
  }));

  const rmseDeltaData = VARIABLES.map((v) => {
    const res = imputationEval.byVariable[v.key];
    const diffPct =
      res.spline.rmse > 0
        ? ((res.spline.rmse - res.linear.rmse) / res.spline.rmse) * 100
        : 0;
    return {
      name: v.shortLabel,
      label: v.label,
      keunggulanLinier: Number(diffPct.toFixed(1)),
    };
  });

  return (
    <div className="page-stack">
      <section className="card">
        <div className="page-toolbar">
          <div>
            <h2 className="page-title">Evaluasi Imputasi (W3)</h2>
            <p className="section-sub">
              Sembunyikan {Math.round(imputationEval.config.maskRatio * 100)}% nilai diketahui
              secara acak (seed tetap <span className="num">{imputationEval.config.seed}</span>),
              diulang <strong className="num">{imputationEval.config.trials}</strong> kali lalu
              dirata-ratakan.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Pilih metode imputasi aktif">
            <button
              type="button"
              className={`segmented-btn ${imputeMethod === 'linear' ? 'is-active' : ''}`}
              onClick={() => onChangeImputeMethod('linear')}
            >
              Pakai Linier
            </button>
            <button
              type="button"
              className={`segmented-btn ${imputeMethod === 'spline' ? 'is-active' : ''}`}
              onClick={() => onChangeImputeMethod('spline')}
            >
              Pakai Spline
            </button>
          </div>
        </div>

        <div className="data-table-wrap" style={{ marginTop: 14 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Variabel</th>
                <th>Titik Uji / Sesi</th>
                <th>RMSE Linier</th>
                <th>RMSE Spline</th>
                <th>MAPE Linier</th>
                <th>MAPE Spline</th>
                <th>Lebih Baik</th>
              </tr>
            </thead>
            <tbody>
              {VARIABLES.map((v) => {
                const res = imputationEval.byVariable[v.key];
                return (
                  <tr key={v.key}>
                    <td>
                      <strong>{v.label}</strong> ({v.unit})
                    </td>
                    <td className="num">{res.maskedPerTrial}</td>
                    <td className="num">
                      <strong>{formatIdNumber(res.linear.rmse, v.evalDecimals)}</strong>
                    </td>
                    <td className="num">{formatIdNumber(res.spline.rmse, v.evalDecimals)}</td>
                    <td className="num">
                      {res.allowMape ? `${formatIdNumber(res.linear.mape, 2)}%` : '— (banyak nol)'}
                    </td>
                    <td className="num">
                      {res.allowMape ? `${formatIdNumber(res.spline.mape, 2)}%` : '— (banyak nol)'}
                    </td>
                    <td>
                      <span className="winner-pill">
                        {res.bestMethod === 'linear' ? 'Linier' : 'Spline'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lab-grid" style={{ marginTop: 16 }}>
          <div className="note-box">
            <strong>Mengapa Linier menjadi metode bawaan?</strong>
            <p>
              Pada evaluasi ini, interpolasi linier menghasilkan RMSE lebih rendah pada{' '}
              <strong className="num">{imputationEval.summary.linearWins}</strong> dari 4 variabel.
              Spline kubik cenderung berosilasi ketika ada lompatan mendadak (seperti hujan lebat
              atau sensor kelembapan yang turun tajam).
            </p>
            <p style={{ marginTop: 6 }}>
              <strong>Catatan keterbatasan:</strong> MAPE tidak dihitung untuk curah hujan karena
              sebagian besar hari bernilai nol. Selain itu, masking acak terutama mengukur celah
              pendek 1 hari, bukan gangguan sensor mati berhari-hari.
            </p>
          </div>

          <div className="chart-subpanel">
            <h3 className="section-title">PENURUNAN RMSE LINIER DIBANDING SPLINE (%)</h3>
            <p className="section-sub">Nilai positif berarti RMSE linier lebih kecil dari spline</p>
            <div className="mini-chart-box" style={{ marginTop: 8 }}>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={rmseDeltaData} margin={{ top: 8, right: 12, left: -12, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(val) => [`${formatIdNumber(val, 1)}% lebih rendah`, 'Keunggulan Linier']}
                  />
                  <Bar dataKey="keunggulanLinier" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="section-head-row">
          <div>
            <h2 className="page-title">Uji Mundur Proyeksi 4 Hari Muka Air Tanah (W4)</h2>
            <p className="section-sub">
              Evaluasi walk-forward mulai Hari ke-{forecastBacktest.startDay} (
              <strong className="num">
                {forecastBacktest.methods.holt.originsTested}
              </strong>{' '}
              titik asal uji × 4 langkah ke depan, metode imputasi aktif:{' '}
              <strong>{imputeMethod === 'linear' ? 'Linier' : 'Spline'}</strong>).
            </p>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Metode Proyeksi</th>
                <th>RMSE Total (m)</th>
                <th>RMSE H+1</th>
                <th>RMSE H+2</th>
                <th>RMSE H+3</th>
                <th>RMSE H+4</th>
              </tr>
            </thead>
            <tbody>
              {forecastBacktest.ranked.map((m) => (
                <tr key={m.id} className={m.id === 'holt' ? 'row-highlight' : ''}>
                  <td>
                    <strong>{m.label}</strong>
                    {m.id === 'holt' && <span className="winner-pill" style={{ marginLeft: 8 }}>Dipakai</span>}
                  </td>
                  <td className="num">
                    <strong>{formatIdNumber(m.rmse, 4)}</strong>
                  </td>
                  {m.byHorizonRmse.map((val, idx) => (
                    <td key={idx} className="num">
                      {formatIdNumber(val, 4)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lab-grid" style={{ marginTop: 16 }}>
          <div className="chart-subpanel">
            <h3 className="section-title">PERBANDINGAN RMSE TOTAL (m)</h3>
            <p className="section-sub">Semakin kecil semakin akurat</p>
            <div className="mini-chart-box" style={{ marginTop: 8 }}>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={forecastBarData} margin={{ top: 8, right: 12, left: -8, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickFormatter={(v) => formatIdNumber(v, 2)}
                  />
                  <Tooltip formatter={(val) => [`${formatIdNumber(val, 4)} m`, 'RMSE WT']} />
                  <Bar dataKey="rmse" fill="var(--wt-line)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-subpanel">
            <h3 className="section-title">PERTUMBUHAN GALAT PER LANGKAH (H+1 s.d. H+4)</h3>
            <p className="section-sub">RMSE Holt per langkah dipakai sebagai pita ketidakpastian grafik</p>
            <div className="mini-chart-box" style={{ marginTop: 8 }}>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={horizonData} margin={{ top: 8, right: 12, left: -8, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="step" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickFormatter={(v) => formatIdNumber(v, 2)}
                  />
                  <Tooltip formatter={(val) => `${formatIdNumber(val, 4)} m`} />
                  <Legend />
                  <Line type="monotone" dataKey="holt" name="Holt teredam" stroke="var(--accent)" strokeWidth={2.4} isAnimationActive={false} />
                  <Line type="monotone" dataKey="naive" name="Naif" stroke="var(--wt-line)" strokeWidth={2} strokeDasharray="4 4" isAnimationActive={false} />
                  <Line type="monotone" dataKey="reg14" name="Regresi 14h" stroke="var(--rf-line)" strokeWidth={1.8} isAnimationActive={false} />
                  <Line type="monotone" dataKey="reg7" name="Regresi 7h" stroke="var(--temp-line)" strokeWidth={1.8} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="note-box" style={{ marginTop: 14 }}>
          <strong>Interpretasi jujur hasil proyeksi:</strong>
          <p>
            Holt teredam menghasilkan RMSE yang hampir setara dengan tebakan naif (mengulang nilai
            terakhir), sehingga tidak diklaim lebih akurat. Karena parameter α, β, φ dipilih dari
            dataset yang sama, hasil uji mundur cenderung optimistis. Oleh sebab itu, tampilan
            status selalu menyertakan rentang ketidakpastian ±RMSE uji mundur.
          </p>
        </div>
      </section>

      {pfviResult && (
        <section className="card">
          <h3 className="section-title">KALIBRASI INDEKS PENDAMPING PFVI (NELDER-MEAD)</h3>
          <p className="section-sub" style={{ marginTop: 4 }}>
            Parameter dikalibrasi terhadap indeks kekeringan berbasis kelembapan tanah (SM) dengan
            batasan n &gt; 1 dan α &gt; 0.
          </p>
          <div className="stats-summary-grid" style={{ marginTop: 12 }}>
            <div className="stat-box">
              <span className="stat-label">RMSE Kalibrasi PFVI</span>
              <strong className="num">{formatIdNumber(pfviResult.calibration.rmse, 2)}</strong>
              <span className="stat-sub">Skala indeks 0–300</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Parameter a / b</span>
              <strong className="num">
                {formatIdNumber(pfviResult.params.a, 3)} / {formatIdNumber(pfviResult.params.b, 3)}
              </strong>
              <span className="stat-sub">Koefisien WTF</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Parameter n / α</span>
              <strong className="num">
                {formatIdNumber(pfviResult.params.n, 3)} / {formatIdNumber(pfviResult.params.alpha, 3)}
              </strong>
              <span className="stat-sub">Kurva retensi air θ</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Rentang Nilai PFVI</span>
              <strong className="num">
                {formatIdNumber(pfviResult.minVal, 1)} s.d. {formatIdNumber(pfviResult.maxVal, 1)}
              </strong>
              <span className="stat-sub">Dibatasi ketat 0–300</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
