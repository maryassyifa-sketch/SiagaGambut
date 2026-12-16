import {
  formatIdNumber,
  formatMm,
  formatPercent,
  formatTemp,
  formatWaterTable,
} from '../lib/format.js';
import { MetricIcon, RiskIcon } from './Icons.jsx';

export default function StatusCard({ row, risk }) {
  if (!row || !risk) return null;

  const isDarkText = risk.textColor === '#17231F';
  const depthText =
    row.waterTable < 0
      ? `Air ${formatIdNumber(risk.depthBelowSurface, 2)} m di bawah permukaan`
      : `Air ${formatIdNumber(row.waterTable, 2)} m di atas permukaan`;

  const thresholdLine =
    risk.excessBelowSafe > 0
      ? `${formatIdNumber(risk.excessBelowSafe, 2)} m melewati batas aman PP No. 57/2016 (−0,4 m)`
      : `Berada pada batas aman PP No. 57/2016 (≥ −0,4 m)`;

  const wtSub =
    row.waterTable < -0.4 ? 'Melewati batas aman' : 'Dalam batas aman';
  const smSub =
    row.soilMoisture < 45 ? 'Kondisi kering (< 45%)' : 'Kelembapan moderat';
  const rain7dSub = `7 hari terakhir: ${formatMm(risk.rain7dMm, 1)}`;
  const tempSub =
    row.temperature >= 34
      ? 'Suhu terik / panas'
      : row.temperature >= 31
        ? 'Suhu hangat'
        : 'Suhu relatif sejuk';

  return (
    <section className="status-top-grid" aria-label="Ringkasan status risiko">
      <div
        className={`hero-status-card ${isDarkText ? 'hero-dark-text' : 'hero-light-text'}`}
        style={{
          backgroundColor: risk.color,
          color: risk.textColor,
        }}
        data-risk-level={risk.id}
      >
        <div className="hero-header-row">
          <div className="hero-title-group">
            <span className="hero-kicker">STATUS RISIKO · HARI KE-{row.day}</span>
            <h2 className="hero-class-name">{risk.label.toUpperCase()}</h2>
          </div>
          <div className="hero-icon-badge" aria-hidden="true">
            <RiskIcon level={risk.level} size={32} />
          </div>
        </div>

        <p className="hero-primary-fact">
          <strong>{depthText}</strong> · {thresholdLine}
        </p>

        <p className="hero-recommendation">
          <strong>Rekomendasi:</strong> {risk.recommendation}
        </p>

        <div className="hero-tags">
          <span className="hero-pill">{risk.severityTag}</span>
          {risk.upgraded && (
            <span className="hero-pill">
              Naik 1 kelas (SM &lt; 45% &amp; hujan 7 hari &lt; 5 mm)
            </span>
          )}
          {row.hasAnyImputed && (
            <span className="hero-pill">Sebagian data hasil estimasi</span>
          )}
        </div>
      </div>

      <div className="kpi-grid">
        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-wt">
              <MetricIcon type="waterTable" size={20} />
            </span>
            {row.isImputed.waterTable && (
              <span className="imputed-chip" title="Nilai hasil imputasi">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <span className="kpi-label">Muka Air Tanah</span>
          <strong className="kpi-value num">{formatWaterTable(row.waterTable, 2)}</strong>
          <span className="kpi-sub">{wtSub}</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-sm">
              <MetricIcon type="soilMoisture" size={20} />
            </span>
            {row.isImputed.soilMoisture && (
              <span className="imputed-chip" title="Nilai hasil imputasi">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <span className="kpi-label">Kelembapan Tanah</span>
          <strong className="kpi-value num">{formatPercent(row.soilMoisture, 1)}</strong>
          <span className="kpi-sub">{smSub}</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-rf">
              <MetricIcon type="rainfall" size={20} />
            </span>
            {row.isImputed.rainfall && (
              <span className="imputed-chip" title="Nilai hasil imputasi">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <span className="kpi-label">Curah Hujan (×144)</span>
          <strong className="kpi-value num">{formatMm(row.rainfallMm, 2)}</strong>
          <span className="kpi-sub">{rain7dSub}</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-temp">
              <MetricIcon type="temperature" size={20} />
            </span>
            {row.isImputed.temperature && (
              <span className="imputed-chip" title="Nilai hasil imputasi">
                <span className="hollow-dot" aria-hidden="true" />
                Estimasi
              </span>
            )}
          </div>
          <span className="kpi-label">Suhu Udara</span>
          <strong className="kpi-value num">{formatTemp(row.temperature, 1)}</strong>
          <span className="kpi-sub">{tempSub}</span>
        </article>
      </div>
    </section>
  );
}
