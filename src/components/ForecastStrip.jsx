import { classifyDay } from '../lib/classify.js';
import { formatWaterTable } from '../lib/format.js';

export default function ForecastStrip({ forecast, currentWt }) {
  if (!forecast || forecast.length === 0) return null;

  return (
    <section className="card forecast-card" aria-label="Proyeksi 4 hari ke depan">
      <div className="section-head-row">
        <div>
          <h3 className="section-title">PREDIKSI 4 HARI KE DEPAN (HOLT TEREDAM)</h3>
          <p className="section-sub">
            Tren muka air tanah dengan pita ketidakpastian ±RMSE uji mundur
          </p>
        </div>
      </div>

      <div className="forecast-grid">
        {forecast.map((step) => {
          const risk = classifyDay({ waterTable: step.waterTable });
          const delta = currentWt !== null ? step.waterTable - currentWt : 0;
          const arrow = delta < -0.005 ? '↘' : delta > 0.005 ? '↗' : '→';

          return (
            <div key={step.step} className="forecast-row">
              <div className="forecast-day-info">
                <span className="forecast-arrow" aria-hidden="true">
                  {arrow}
                </span>
                <div>
                  <div className="forecast-step-title">
                    <strong>{step.label}</strong> · Hari ke-{step.day}
                  </div>
                  <div className="forecast-range num">
                    Rentang: {formatWaterTable(step.lower, 2)} s.d.{' '}
                    {formatWaterTable(step.upper, 2)}
                  </div>
                </div>
              </div>

              <div className="forecast-metric">
                <span
                  className="forecast-val num"
                  style={{ color: risk.softText }}
                >
                  {formatWaterTable(step.waterTable, 2)}
                </span>
                <span
                  className="risk-mini-badge"
                  style={{
                    backgroundColor: risk.softBg,
                    color: risk.softText,
                  }}
                >
                  {risk.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
