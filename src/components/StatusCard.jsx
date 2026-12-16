import {
  formatIdNumber,
  formatMm,
  formatPercent,
  formatTemp,
  formatWaterTable,
} from '../lib/format.js';
import { RiskIcon } from './Icons.jsx';

export default function StatusCard({ row, risk }) {
  if (!row || !risk) return null;

  const isDarkText = risk.textColor === '#17231F';

  const summarySentence =
    row.waterTable < -0.4
      ? `Air ${formatIdNumber(risk.depthBelowSurface, 2)} m di bawah permukaan — ${formatIdNumber(risk.excessBelowSafe, 2)} m melewati batas aman −0,4 m.`
      : `Muka air tanah ${formatWaterTable(row.waterTable, 2)}, berada dalam batas aman PP No. 57/2016 (≥ −0,4 m).`;

  return (
    <section className="status-top-grid" aria-label="Status risiko harian">
      <div
        className={`hero-status ${isDarkText ? 'hero-dark-text' : 'hero-light-text'}`}
        style={{
          backgroundColor: risk.color,
          color: risk.textColor,
        }}
        data-risk-level={risk.id}
      >
        <div className="hero-top-row">
          <div>
            <span className="hero-day num">Hari ke-{row.day}</span>
            <h2 className="hero-class">{risk.label.toUpperCase()}</h2>
          </div>
          <div className="hero-icon-wrap" aria-hidden="true">
            <RiskIcon level={risk.level} size={28} />
          </div>
        </div>

        <div>
          <p className="hero-sentence">{summarySentence}</p>
          {risk.upgraded && (
            <p className="hero-note" style={{ marginTop: 4 }}>
              Naik 1 kelas: SM &lt; 45% dan hujan 7 hari &lt; 5 mm.
            </p>
          )}
        </div>
      </div>

      <div className="telemetry-panel" aria-label="Pengukuran harian">
        <div className="telemetry-cell">
          <div className="telemetry-head">
            <span className="telemetry-label">Muka Air Tanah</span>
            {row.isImputed.waterTable && (
              <span className="est-tag imputed-chip">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <strong className="telemetry-val num">{formatWaterTable(row.waterTable, 2)}</strong>
          <span className="telemetry-sub">Batas aman −0,40 m</span>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-head">
            <span className="telemetry-label">Kelembapan</span>
            {row.isImputed.soilMoisture && (
              <span className="est-tag imputed-chip">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <strong className="telemetry-val num">{formatPercent(row.soilMoisture, 1)}</strong>
          <span className="telemetry-sub">Ambang kering 45%</span>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-head">
            <span className="telemetry-label">Hujan (×144)</span>
            {row.isImputed.rainfall && (
              <span className="est-tag imputed-chip">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <strong className="telemetry-val num">{formatMm(row.rainfallMm, 2)}</strong>
          <span className="telemetry-sub num">7 hari: {formatMm(risk.rain7dMm, 1)}</span>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-head">
            <span className="telemetry-label">Suhu Udara</span>
            {row.isImputed.temperature && (
              <span className="est-tag imputed-chip">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <strong className="telemetry-val num">{formatTemp(row.temperature, 1)}</strong>
        </div>
      </div>
    </section>
  );
}
