import { useEffect, useMemo, useState } from 'react';
import { STUDENT_META, VARIABLES } from './config.js';
import { parseCsv } from './lib/parseCsv.js';
import { imputeDataset } from './lib/impute.js';
import { evaluateImputation } from './lib/evaluate.js';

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

  if (!parsed) {
    return (
      <main className="app-shell">
        <div className="card">
          <h1>{STUDENT_META.appName}</h1>
          <p>Memuat data Sabangau...</p>
        </div>
      </main>
    );
  }

  const lastRow = linearData[linearData.length - 1];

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
          <h2>Ringkasan Data Sabangau</h2>
          <p style={{ marginTop: 8 }}>
            Terbaca <strong className="num">{parsed.meta.rowCount}</strong> hari
            pengamatan (Hari ke-{parsed.meta.firstDay} sampai Hari ke-
            {parsed.meta.lastDay}).
          </p>
          <p style={{ marginTop: 6 }}>
            Nilai kosong terdeteksi:{' '}
            <strong className="num">{parsed.meta.totalMissing}</strong> sel (WT,
            SM, Hujan hari 114–116; Suhu hari 145).
          </p>
          <p style={{ marginTop: 6 }}>
            Hari ke-{lastRow.day}: WT{' '}
            <strong className="num">{lastRow.waterTable.toFixed(2)} m</strong>,
            SM <strong className="num">{lastRow.soilMoisture.toFixed(1)}%</strong>
            , Suhu{' '}
            <strong className="num">{lastRow.temperature.toFixed(1)} °C</strong>.
          </p>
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
                  <th>Terbaik</th>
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
                      <td>{res.bestMethod === 'linear' ? 'Linier' : 'Spline'}</td>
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
