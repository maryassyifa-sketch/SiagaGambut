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
      keunggulan: Number(diffPct.toFixed(1)),
    };
  });

  return (
    <div className="page-stack">
      <section className="panel">
        <div className="page-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="page-title">Evaluasi Imputasi</h2>
            <p className="panel-meta">
              Masking {Math.round(imputationEval.config.maskRatio * 100)}% ·{' '}
              {imputationEval.config.trials} uji acak (seed {imputationEval.config.seed})
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Metode imputasi aktif">
            <button
              type="button"
              className={`segmented-btn ${imputeMethod === 'linear' ? 'is-active' : ''}`}
              onClick={() => onChangeImputeMethod('linear')}
            >
              Linier
            </button>
            <button
              type="button"
              className={`segmented-btn ${imputeMethod === 'spline' ? 'is-active' : ''}`}
              onClick={() => onChangeImputeMethod('spline')}
            >
              Spline
            </button>
          </div>
        </div>

        <div className="lab-split">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Variabel</th>
                  <th>RMSE Linier</th>
                  <th>RMSE Spline</th>
                  <th>MAPE Linier</th>
                  <th>MAPE Spline</th>
                  <th>Terbaik</th>
                </tr>
              </thead>
              <tbody>
                {VARIABLES.map((v) => {
                  const res = imputationEval.byVariable[v.key];
                  return (
                    <tr key={v.key}>
                      <td>
                        <strong>{v.label}</strong>
                      </td>
                      <td className="num">
                        <strong>{formatIdNumber(res.linear.rmse, v.evalDecimals)}</strong>
                      </td>
                      <td className="num">{formatIdNumber(res.spline.rmse, v.evalDecimals)}</td>
                      <td className="num">
                        {res.allowMape ? `${formatIdNumber(res.linear.mape, 2)}%` : '—'}
                      </td>
                      <td className="num">
                        {res.allowMape ? `${formatIdNumber(res.spline.mape, 2)}%` : '—'}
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

          <div style={{ minWidth: 0 }}>
            <div className="panel-meta" style={{ marginBottom: 6 }}>
              Penurunan RMSE Linier vs Spline (%)
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={rmseDeltaData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip formatter={(val) => [`${formatIdNumber(val, 1)}%`, 'Lebih rendah']} />
                <Bar dataKey="keunggulan" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <p className="footnote-line">
          Linier unggul di {imputationEval.summary.linearWins} dari 4 variabel. MAPE tidak dipakai
          untuk hujan karena banyak nilai nol; uji acak terutama mengukur celah pendek, bukan
          gangguan sensor berhari-hari.
        </p>
      </section>

      <section className="panel">
        <div className="page-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="page-title">Uji Mundur Proyeksi 4 Hari</h2>
            <p className="panel-meta">
              Walk-forward {forecastBacktest.methods.holt.originsTested} titik asal · Muka Air Tanah
              (m)
            </p>
          </div>
        </div>

        <div className="lab-split">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metode</th>
                  <th>RMSE Total</th>
                  <th>H+1</th>
                  <th>H+2</th>
                  <th>H+3</th>
                  <th>H+4</th>
                </tr>
              </thead>
              <tbody>
                {forecastBacktest.ranked.map((m) => (
                  <tr key={m.id} className={m.id === 'holt' ? 'row-highlight' : ''}>
                    <td>
                      <strong>{m.shortLabel}</strong>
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

          <div style={{ minWidth: 0 }}>
            <div className="panel-meta" style={{ marginBottom: 6 }}>
              Galat RMSE per Langkah (m)
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={horizonData} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="step" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={(v) => formatIdNumber(v, 2)}
                />
                <Tooltip formatter={(val) => `${formatIdNumber(val, 4)} m`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="holt" name="Holt" stroke="var(--accent)" strokeWidth={2.2} isAnimationActive={false} />
                <Line type="monotone" dataKey="naive" name="Naif" stroke="var(--wt-line)" strokeWidth={1.8} strokeDasharray="4 4" isAnimationActive={false} />
                <Line type="monotone" dataKey="reg14" name="Reg 14h" stroke="var(--rf-line)" strokeWidth={1.6} isAnimationActive={false} />
                <Line type="monotone" dataKey="reg7" name="Reg 7h" stroke="var(--temp-line)" strokeWidth={1.6} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <p className="footnote-line">
          Holt teredam (α 0,6; β 0,2; φ 0,5) setara dengan model naif sehingga tidak diklaim lebih
          akurat. Parameter dipilih dari data yang sama sehingga hasil uji cenderung optimistis.
        </p>
      </section>

      {pfviResult && (
        <section className="panel">
          <div className="panel-head" style={{ marginBottom: 0 }}>
            <h3 className="panel-title">Kalibrasi PFVI (Nelder-Mead)</h3>
            <span className="panel-meta">n &gt; 1 · α &gt; 0</span>
          </div>
          <div className="metric-strip">
            <div className="metric-strip-item">
              <span className="metric-strip-label">RMSE Kalibrasi</span>
              <strong className="metric-strip-val num">
                {formatIdNumber(pfviResult.calibration.rmse, 2)}
              </strong>
            </div>
            <div className="metric-strip-item">
              <span className="metric-strip-label">Koefisien a / b</span>
              <strong className="metric-strip-val num">
                {formatIdNumber(pfviResult.params.a, 3)} / {formatIdNumber(pfviResult.params.b, 3)}
              </strong>
            </div>
            <div className="metric-strip-item">
              <span className="metric-strip-label">Retensi n / α</span>
              <strong className="metric-strip-val num">
                {formatIdNumber(pfviResult.params.n, 3)} /{' '}
                {formatIdNumber(pfviResult.params.alpha, 3)}
              </strong>
            </div>
            <div className="metric-strip-item">
              <span className="metric-strip-label">Rentang Nilai</span>
              <strong className="metric-strip-val num">
                {formatIdNumber(pfviResult.minVal, 1)} s.d. {formatIdNumber(pfviResult.maxVal, 1)}
              </strong>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
