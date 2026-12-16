import { useEffect, useMemo, useState } from 'react';
import { STUDENT_META, VARIABLES } from './config.js';
import { parseCsv } from './lib/parseCsv.js';
import { imputeDataset } from './lib/impute.js';
import { evaluateImputation } from './lib/evaluate.js';
import { backtestForecasts, buildDayForecast } from './lib/forecast.js';
import { classifyDataset, classifyDay } from './lib/classify.js';

export default function App() {
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/data/sabangau.csv')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat public/data/sabangau.csv');
        return res.text();
      })
      .then((text) => {
        if (!active) return;
        setParsed(parseCsv(text));
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const linearData = useMemo(
    () => (parsed ? imputeDataset(parsed.rows, 'linear') : []),
    [parsed]
  );

  const evaluation = useMemo(
    () => (parsed ? evaluateImputation(parsed.rows) : null),
    [parsed]
  );

  const backtest = useMemo(
    () =>
      linearData.length
        ? backtestForecasts(linearData.map((r) => r.waterTable))
        : null,
    [linearData]
  );

  const riskSummary = useMemo(
    () => (linearData.length ? classifyDataset(linearData) : null),
    [linearData]
  );

  const day192Forecast = useMemo(
    () =>
      linearData.length && backtest
        ? buildDayForecast(linearData, linearData.length - 1, backtest)
        : [],
    [linearData, backtest]
  );

  if (error) {
    return (
      <main className="app-shell">
        <div className="card">
          <h1>{STUDENT_META.appName}</h1>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  if (!parsed || !riskSummary || !backtest) {
    return (
      <main className="app-shell">
        <div className="card">
          <h1>{STUDENT_META.appName}</h1>
          <p>Memuat data Sabangau...</p>
        </div>
      </main>
    );
  }

  const lastRisk = riskSummary.items[riskSummary.items.length - 1];

  return (
    <main className="app-shell">
      <header className="stage-header">
        <span className="stage-badge">
          {STUDENT_META.course} · NIM {STUDENT_META.nim}
        </span>
        <h1>{STUDENT_META.appName}</h1>
        <p>{STUDENT_META.subtitle}</p>
      </header>

      <section className="stage-grid">
        <div className="card">
          <h2>Klasifikasi Risiko (Hari ke-{lastRisk.day})</h2>
          <p style={{ marginTop: 8 }}>
            Status: <strong>{lastRisk.label.toUpperCase()}</strong> —{' '}
            {lastRisk.reason}
          </p>
          <p style={{ marginTop: 8 }}>
            Distribusi 192 hari: Rendah{' '}
            <strong className="num">{riskSummary.counts.rendah}</strong>, Sedang{' '}
            <strong className="num">{riskSummary.counts.sedang}</strong>, Tinggi{' '}
            <strong className="num">{riskSummary.counts.tinggi}</strong>,
            Ekstrem <strong className="num">{riskSummary.counts.ekstrem}</strong>.
          </p>
          <p style={{ marginTop: 8 }}>
            Tindakan: {lastRisk.recommendation}
          </p>
        </div>

        <div className="card">
          <h2>Proyeksi 4 Hari (Holt Teredam) &amp; Uji Mundur</h2>
          <div className="data-table-wrap" style={{ marginTop: 10 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Langkah</th>
                  <th>Hari</th>
                  <th>WT (m)</th>
                  <th>Rentang (±RMSE)</th>
                  <th>Kelas</th>
                </tr>
              </thead>
              <tbody>
                {day192Forecast.map((f) => {
                  const fcRisk = classifyDay({ waterTable: f.waterTable });
                  return (
                    <tr key={f.step}>
                      <td>{f.label}</td>
                      <td className="num">Hari ke-{f.day}</td>
                      <td className="num">{f.waterTable.toFixed(2)} m</td>
                      <td className="num">
                        {f.lower.toFixed(2)} s.d. {f.upper.toFixed(2)}
                      </td>
                      <td>{fcRisk.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Perbandingan Uji Mundur Proyeksi 4 Hari</h2>
          <div className="data-table-wrap" style={{ marginTop: 10 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metode</th>
                  <th>RMSE WT (m)</th>
                </tr>
              </thead>
              <tbody>
                {backtest.ranked.map((m) => (
                  <tr key={m.id}>
                    <td>{m.label}</td>
                    <td className="num">{m.rmse.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Evaluasi Imputasi (10% Masking × 30 Uji)</h2>
          <div className="data-table-wrap" style={{ marginTop: 10 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Variabel</th>
                  <th>RMSE Linier</th>
                  <th>RMSE Spline</th>
                </tr>
              </thead>
              <tbody>
                {VARIABLES.map((v) => {
                  const res = evaluation.byVariable[v.key];
                  return (
                    <tr key={v.key}>
                      <td>{v.label}</td>
                      <td className="num">{res.linear.rmse.toFixed(v.evalDecimals)}</td>
                      <td className="num">{res.spline.rmse.toFixed(v.evalDecimals)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
