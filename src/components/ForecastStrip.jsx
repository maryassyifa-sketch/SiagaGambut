import { classifyDay } from '../lib/classify.js';
import { formatIdNumber, formatWaterTable } from '../lib/format.js';

export default function ForecastStrip({ forecast }) {
  if (!forecast || forecast.length === 0) return null;

  return (
    <div className="forecast-strip" aria-label="Proyeksi 4 hari ke depan">
      {forecast.map((step) => {
        const risk = classifyDay({ waterTable: step.waterTable });
        return (
          <div key={step.step} className="forecast-cell">
            <div className="forecast-cell-head">
              <strong className="num">{step.label}</strong>
              <span className="num">H-{step.day}</span>
            </div>
            <div className="forecast-cell-val num">
              {formatWaterTable(step.waterTable, 2)}
            </div>
            <span className="risk-inline" style={{ color: risk.softText }}>
              <span
                className="legend-dot"
                style={{ backgroundColor: risk.color }}
                aria-hidden="true"
              />
              {risk.label}
            </span>
            <span className="forecast-cell-range num">
              {formatIdNumber(step.lower, 2)} s.d. {formatIdNumber(step.upper, 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
