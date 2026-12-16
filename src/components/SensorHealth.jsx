import { formatIdNumber } from '../lib/format.js';

export default function SensorHealth({
  row,
  imputeMethod,
  pfviDay = null,
  pfviRmse = null,
  onOpenMethod,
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

  const sensorSummary =
    missingToday.length === 0
      ? 'Lengkap (4/4 sensor)'
      : `Estimasi ${imputeMethod === 'linear' ? 'linier' : 'spline'}: ${missingToday.join(', ')}`;

  return (
    <section className="sensor-strip" aria-label="Kondisi sensor dan PFVI">
      <div className="sensor-strip-item">
        <span>Sensor:</span>
        <strong>{sensorSummary}</strong>
      </div>

      {pfviDay && (
        <div className="sensor-strip-item">
          <span>PFVI pendamping:</span>
          <strong className="num">{Math.round(pfviDay.value)}/300</strong>
          <span
            className="risk-mini-badge"
            style={{
              backgroundColor: pfviDay.softBg,
              color: pfviDay.softText,
            }}
          >
            {pfviDay.label}
          </span>
          {pfviRmse !== null && (
            <span className="num">(RMSE {formatIdNumber(pfviRmse, 1)})</span>
          )}
          {onOpenMethod && (
            <button
              type="button"
              className="text-btn"
              onClick={onOpenMethod}
              style={{ minHeight: 28, padding: '0 6px' }}
            >
              Metode →
            </button>
          )}
        </div>
      )}
    </section>
  );
}
