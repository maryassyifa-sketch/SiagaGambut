import { formatIdNumber } from '../lib/format.js';

export default function SensorHealth({
  row,
  meta,
  imputeMethod,
  imputationEval,
  pfviDay = null,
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

  return (
    <section
      className="sensor-footer-block"
      aria-label="Kondisi sensor dan indeks pendamping PFVI"
    >
      <div className="sensor-subcard">
        <div className="sensor-label">KONDISI SENSOR</div>
        <div className="sensor-main">{sensorText}</div>
        <div className="sensor-meta">
          Total sel kosong di dataset: <strong className="num">{meta?.totalMissing ?? 0}</strong>{' '}
          · RMSE imputasi WT:{' '}
          <strong className="num">
            {wtRmse !== undefined && wtRmse !== null
              ? `${formatIdNumber(wtRmse, 4)} m`
              : '—'}
          </strong>
        </div>
      </div>

      <div className="sensor-subcard">
        <div className="sensor-label">INDEKS PENDAMPING (PFVI)</div>
        {pfviDay ? (
          <>
            <div className="sensor-main">
              <strong className="num">PFVI {Math.round(pfviDay.value)}</strong> ·{' '}
              <span
                className="pfvi-pill"
                style={{
                  backgroundColor: pfviDay.softBg,
                  color: pfviDay.softText,
                }}
              >
                {pfviDay.label}
              </span>
            </div>
            <div className="sensor-meta">
              Indeks kekeringan pendamping (Taufik dkk. 2022). Status utama tetap mengacu aturan muka air tanah.
            </div>
          </>
        ) : (
          <>
            <div className="sensor-main">Kalibrasi PFVI akan aktif di Tahap 5</div>
            <div className="sensor-meta">
              Status utama mengacu kedalaman muka air tanah terhadap ambang PP No. 57/2016.
            </div>
          </>
        )}
      </div>
    </section>
  );
}
