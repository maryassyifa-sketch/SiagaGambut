import { formatIdNumber } from '../lib/format.js';

export default function SensorHealth({
  row,
  meta,
  imputeMethod,
  imputationEval,
  pfviDay = null,
  pfviRmse = null,
}) {
  if (!row) return null;

  const missingToday = Object.entries(row.isImputed)
    .filter(([, flag]) => flag)
    .map(([k]) => {
      if (k === 'waterTable') return 'WT';
      if (k === 'soilMoisture') return 'SM';
      if (k === 'rainfall') return 'Hujan';
      return 'Suhu';
    });

  const sensorText =
    missingToday.length === 0
      ? 'Data lengkap pada hari ini (4/4 sensor aktif)'
      : `Estimasi ${imputeMethod === 'linear' ? 'linier' : 'spline'} untuk: ${missingToday.join(', ')}`;

  const wtRmse =
    imputeMethod === 'linear'
      ? imputationEval?.byVariable?.waterTable?.linear?.rmse
      : imputationEval?.byVariable?.waterTable?.spline?.rmse;

  const pfviPct = pfviDay ? Math.round((pfviDay.value / 300) * 100) : 0;

  return (
    <section
      className="sensor-footer-block"
      aria-label="Kondisi sensor dan indeks pendamping PFVI"
    >
      <div className="sensor-subcard">
        <div className="sensor-label">INDEKS PENDAMPING (PFVI · TAUFIK DKK. 2022)</div>
        {pfviDay ? (
          <div className="pfvi-row">
            <div
              className="pfvi-ring"
              style={{
                background: `conic-gradient(${pfviDay.color} ${pfviPct * 3.6}deg, var(--surface-muted) 0deg)`,
              }}
              aria-hidden="true"
            >
              <span className="pfvi-ring-inner num">{Math.round(pfviDay.value)}</span>
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="sensor-main">
                <span className="num">PFVI {formatIdNumber(pfviDay.value, 1)} / 300</span>
                <span
                  className="pfvi-pill"
                  style={{
                    backgroundColor: pfviDay.softBg,
                    color: pfviDay.softText,
                  }}
                >
                  {pfviDay.label} (pendamping)
                </span>
              </div>
              <div className="sensor-meta">
                Kalibrasi Nelder-Mead mengikuti kelembapan tanah (RMSE{' '}
                <strong className="num">
                  {pfviRmse !== null ? formatIdNumber(pfviRmse, 1) : '—'}
                </strong>
                ). Status utama tetap mengacu aturan muka air tanah.
              </div>
            </div>
          </div>
        ) : (
          <div className="sensor-meta">Menghitung PFVI...</div>
        )}
      </div>

      <div className="sensor-subcard">
        <div className="sensor-label">KONDISI PERANGKAT &amp; AKURASI MODEL</div>
        <div className="sensor-main">{sensorText}</div>
        <div className="sensor-meta">
          Celah kosong dataset: <strong className="num">{meta?.totalMissing ?? 0}</strong> sel ·
          RMSE imputasi WT ({imputeMethod === 'linear' ? 'linier' : 'spline'}):{' '}
          <strong className="num">
            {wtRmse !== undefined && wtRmse !== null
              ? `${formatIdNumber(wtRmse, 4)} m`
              : '—'}
          </strong>
        </div>
      </div>
    </section>
  );
}
