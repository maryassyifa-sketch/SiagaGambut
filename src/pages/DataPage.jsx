import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ADDITIONAL_RULE, SAFE_WATER_TABLE } from '../config.js';
import { imputeDataset } from '../lib/impute.js';
import {
  formatIdNumber,
  formatMm,
  formatPercent,
  formatTemp,
  formatWaterTable,
} from '../lib/format.js';

function VariableDot(color) {
  return function RenderDot(props) {
    const { cx, cy, payload, dataKey } = props;
    if (cx === undefined || cy === undefined || !payload) return null;
    const isImp =
      (dataKey === 'waterTable' && payload.isImputed?.waterTable) ||
      (dataKey === 'soilMoisture' && payload.isImputed?.soilMoisture) ||
      (dataKey === 'rainfallMm' && payload.isImputed?.rainfall) ||
      (dataKey === 'temperature' && payload.isImputed?.temperature);

    if (!isImp) return null;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill="var(--surface)"
        stroke={color}
        strokeWidth={2.5}
      />
    );
  };
}

function MiniTooltip({ active, payload, label, unit, decimals, isRain }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  const val = payload[0]?.value;
  if (!row) return null;

  const isImp =
    (payload[0].dataKey === 'waterTable' && row.isImputed.waterTable) ||
    (payload[0].dataKey === 'soilMoisture' && row.isImputed.soilMoisture) ||
    (payload[0].dataKey === 'rainfallMm' && row.isImputed.rainfall) ||
    (payload[0].dataKey === 'temperature' && row.isImputed.temperature);

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">Hari ke-{label}</div>
      <div className="chart-tooltip-row">
        <span>{isImp ? 'Estimasi (Imputasi)' : 'Pengamatan asli'}</span>
        <strong className="num">
          {formatIdNumber(val, decimals)} {unit}
        </strong>
      </div>
      {isRain && (
        <div className="chart-tooltip-row">
          <span>Nilai mentah CSV</span>
          <strong className="num">{formatIdNumber(row.rainfall, 5)}</strong>
        </div>
      )}
    </div>
  );
}

const CHART_CONFIGS = [
  {
    key: 'waterTable',
    title: 'Muka Air Tanah (m)',
    color: 'var(--wt-line)',
    unit: 'm',
    decimals: 3,
    refY: SAFE_WATER_TABLE,
    refLabel: '−0,4 m (PP 57/2016)',
  },
  {
    key: 'soilMoisture',
    title: 'Kelembapan Tanah (%)',
    color: 'var(--sm-line)',
    unit: '%',
    decimals: 1,
    refY: ADDITIONAL_RULE.SOIL_MOISTURE_MAX,
    refLabel: 'Ambang kering 45%',
  },
  {
    key: 'rainfallMm',
    title: 'Curah Hujan Harian (mm · asumsi ×144)',
    color: 'var(--rf-line)',
    unit: 'mm',
    decimals: 2,
    isRain: true,
  },
  {
    key: 'temperature',
    title: 'Suhu Udara (°C)',
    color: 'var(--temp-line)',
    unit: '°C',
    decimals: 1,
  },
];

function computeStats(rows, getter) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let count = 0;
  for (const r of rows) {
    const v = getter(r);
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
      count += 1;
    }
  }
  return count > 0 ? { min, max, mean: sum / count } : { min: null, max: null, mean: null };
}

export default function DataPage({
  rawRows,
  imputedRows,
  meta,
  riskData,
  pfviResult = null,
  imputeMethod,
  onChangeImputeMethod,
  selectedDay,
  onInspectDay,
  uploadSlot = null,
  exportButton = null,
}) {
  const [filterMode, setFilterMode] = useState('all');
  const [page, setPage] = useState(0);
  const pageSize = 24;

  // Compute both linear & spline solely for gap comparison card
  const gapComparison = useMemo(() => {
    if (!rawRows || !rawRows.length) return [];
    const lin = imputeDataset(rawRows, 'linear');
    const spl = imputeDataset(rawRows, 'spline');
    const items = [];
    for (let i = 0; i < rawRows.length; i += 1) {
      const r = rawRows[i];
      if (
        r.waterTable === null ||
        r.soilMoisture === null ||
        r.rainfall === null ||
        r.temperature === null
      ) {
        items.push({
          day: r.day,
          raw: r,
          linear: lin[i],
          spline: spl[i],
        });
      }
    }
    return items;
  }, [rawRows]);

  const stats = useMemo(
    () => ({
      wt: computeStats(imputedRows, (r) => r.waterTable),
      sm: computeStats(imputedRows, (r) => r.soilMoisture),
      rf: computeStats(imputedRows, (r) => r.rainfallMm),
      temp: computeStats(imputedRows, (r) => r.temperature),
    }),
    [imputedRows]
  );

  const filteredRows = useMemo(() => {
    return imputedRows
      .map((row, idx) => ({
        row,
        idx,
        risk: riskData?.items?.[idx],
      }))
      .filter(({ row, risk }) => {
        if (filterMode === 'imputed') return row.hasAnyImputed;
        if (filterMode === 'ekstrem') return risk?.id === 'ekstrem';
        if (filterMode === 'tinggi') return risk?.id === 'tinggi';
        if (filterMode === 'sedang') return risk?.id === 'sedang';
        if (filterMode === 'rendah') return risk?.id === 'rendah';
        return true;
      });
  }, [imputedRows, riskData, filterMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filteredRows.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize
  );

  return (
    <div className="page-stack">
      <section className="card">
        <div className="page-toolbar">
          <div>
            <h2 className="page-title">Eksplorasi Data &amp; Imputasi (W1–W2)</h2>
            <p className="section-sub">
              {imputedRows.length} hari pengamatan · {meta?.totalMissing ?? 0} sel kosong diisi
              tanpa menimpa data asli. Titik berongga menandai nilai estimasi.
            </p>
          </div>

          <div className="toolbar-controls">
            <div className="segmented" role="group" aria-label="Pilih metode imputasi">
              <button
                type="button"
                className={`segmented-btn ${imputeMethod === 'linear' ? 'is-active' : ''}`}
                onClick={() => onChangeImputeMethod('linear')}
                data-testid="impute-linear"
              >
                Linier (Bawaan)
              </button>
              <button
                type="button"
                className={`segmented-btn ${imputeMethod === 'spline' ? 'is-active' : ''}`}
                onClick={() => onChangeImputeMethod('spline')}
                data-testid="impute-spline"
              >
                Spline Kubik
              </button>
            </div>
            {exportButton}
          </div>
        </div>

        <div className="stats-summary-grid">
          <div className="stat-box">
            <span className="stat-label">Muka Air Tanah</span>
            <strong className="num">
              {formatWaterTable(stats.wt.min, 2)} s.d. {formatWaterTable(stats.wt.max, 2)}
            </strong>
            <span className="stat-sub num">Rata-rata {formatWaterTable(stats.wt.mean, 2)}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Kelembapan Tanah</span>
            <strong className="num">
              {formatPercent(stats.sm.min, 1)} s.d. {formatPercent(stats.sm.max, 1)}
            </strong>
            <span className="stat-sub num">Rata-rata {formatPercent(stats.sm.mean, 1)}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Curah Hujan (×144)</span>
            <strong className="num">
              {formatMm(stats.rf.min, 1)} s.d. {formatMm(stats.rf.max, 1)}
            </strong>
            <span className="stat-sub num">Rata-rata {formatMm(stats.rf.mean, 2)}/hari</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Suhu Udara</span>
            <strong className="num">
              {formatTemp(stats.temp.min, 1)} s.d. {formatTemp(stats.temp.max, 1)}
            </strong>
            <span className="stat-sub num">Rata-rata {formatTemp(stats.temp.mean, 1)}</span>
          </div>
        </div>
      </section>

      {uploadSlot}

      <section className="four-charts-grid" aria-label="Grafik 4 variabel pengamatan">
        {CHART_CONFIGS.map((cfg) => (
          <article key={cfg.key} className="card">
            <div className="section-head-row">
              <div>
                <h3 className="section-title">{cfg.title}</h3>
                <p className="section-sub">
                  Titik berongga = estimasi {imputeMethod === 'linear' ? 'linier' : 'spline'}
                </p>
              </div>
            </div>
            <div className="mini-chart-box">
              <ResponsiveContainer width="100%" height={210}>
                <LineChart
                  data={imputedRows}
                  margin={{ top: 10, right: 12, left: -10, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickFormatter={(v) => formatIdNumber(v, cfg.key === 'waterTable' ? 1 : 0)}
                    width={52}
                  />
                  <Tooltip
                    content={
                      <MiniTooltip
                        unit={cfg.unit}
                        decimals={cfg.decimals}
                        isRain={cfg.isRain}
                      />
                    }
                  />
                  {cfg.refY !== undefined && (
                    <ReferenceLine
                      y={cfg.refY}
                      stroke="var(--danger-line)"
                      strokeDasharray="4 4"
                      label={{
                        value: cfg.refLabel,
                        position: 'insideTopRight',
                        fill: 'var(--danger-line)',
                        fontSize: 11,
                      }}
                    />
                  )}
                  {selectedDay && (
                    <ReferenceLine
                      x={selectedDay}
                      stroke="var(--accent)"
                      strokeDasharray="3 3"
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey={cfg.key}
                    stroke={cfg.color}
                    strokeWidth={2}
                    dot={VariableDot(cfg.color)}
                    activeDot={{ r: 4, fill: cfg.color }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>
        ))}
      </section>

      {gapComparison.length > 0 && (
        <section className="card">
          <div className="section-head-row">
            <div>
              <h3 className="section-title">
                DETAIL TITIK HILANG &amp; PERBANDINGAN IMPUTASI ({gapComparison.length} HARI)
              </h3>
              <p className="section-sub">
                Menunjukkan sel yang kosong pada CSV asli dan hasil estimasi Linier vs Spline Kubik
              </p>
            </div>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hari</th>
                  <th>Variabel Kosong</th>
                  <th>Linier</th>
                  <th>Spline Kubik</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {gapComparison.map((item) => {
                  const missingCols = [];
                  if (item.raw.waterTable === null) {
                    missingCols.push({
                      name: 'Muka Air Tanah',
                      lin: formatWaterTable(item.linear.waterTable, 3),
                      spl: formatWaterTable(item.spline.waterTable, 3),
                    });
                  }
                  if (item.raw.soilMoisture === null) {
                    missingCols.push({
                      name: 'Kelembapan Tanah',
                      lin: formatPercent(item.linear.soilMoisture, 2),
                      spl: formatPercent(item.spline.soilMoisture, 2),
                    });
                  }
                  if (item.raw.rainfall === null) {
                    missingCols.push({
                      name: 'Curah Hujan (×144)',
                      lin: formatMm(item.linear.rainfallMm, 2),
                      spl: formatMm(item.spline.rainfallMm, 2),
                    });
                  }
                  if (item.raw.temperature === null) {
                    missingCols.push({
                      name: 'Suhu Udara',
                      lin: formatTemp(item.linear.temperature, 2),
                      spl: formatTemp(item.spline.temperature, 2),
                    });
                  }

                  return missingCols.map((col, idx) => (
                    <tr key={`${item.day}-${col.name}`}>
                      <td className="num">Hari ke-{item.day}</td>
                      <td>{col.name}</td>
                      <td className="num">{col.lin}</td>
                      <td className="num">{col.spl}</td>
                      <td>
                        {idx === 0 && (
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => onInspectDay(item.day)}
                          >
                            Lihat Status →
                          </button>
                        )}
                      </td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <div className="page-toolbar">
          <div>
            <h3 className="section-title">TABEL PENGAMATAN HARIAN</h3>
            <p className="section-sub">
              Menampilkan {visibleRows.length} dari {filteredRows.length} baris yang sesuai filter
            </p>
          </div>

          <div className="filter-pills" role="group" aria-label="Filter tabel">
            {[
              { id: 'all', label: `Semua (${imputedRows.length})` },
              { id: 'imputed', label: `Ada Imputasi (${gapComparison.length})` },
              { id: 'ekstrem', label: 'Ekstrem' },
              { id: 'tinggi', label: 'Tinggi' },
              { id: 'sedang', label: 'Sedang' },
              { id: 'rendah', label: 'Rendah' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-pill ${filterMode === f.id ? 'is-active' : ''}`}
                onClick={() => {
                  setFilterMode(f.id);
                  setPage(0);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="data-table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Hari</th>
                <th>WT (m)</th>
                <th>SM (%)</th>
                <th>Hujan (mm)</th>
                <th>Suhu (°C)</th>
                <th>Kelas Risiko</th>
                <th>PFVI</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(({ row, idx, risk }) => {
                const pfvi = pfviResult?.items?.[idx];
                return (
                <tr key={row.day} className={row.day === selectedDay ? 'row-highlight' : ''}>
                  <td className="num">
                    <strong>Hari ke-{row.day}</strong>
                  </td>
                  <td className="num">
                    {formatIdNumber(row.waterTable, 3)}
                    {row.isImputed.waterTable && (
                      <span className="cell-imp-tag" title="Estimasi (data asli kosong)">
                        est
                      </span>
                    )}
                  </td>
                  <td className="num">
                    {formatIdNumber(row.soilMoisture, 1)}
                    {row.isImputed.soilMoisture && (
                      <span className="cell-imp-tag" title="Estimasi (data asli kosong)">
                        est
                      </span>
                    )}
                  </td>
                  <td className="num">
                    {formatIdNumber(row.rainfallMm, 2)}
                    {row.isImputed.rainfall && (
                      <span className="cell-imp-tag" title="Estimasi (data asli kosong)">
                        est
                      </span>
                    )}
                  </td>
                  <td className="num">
                    {formatIdNumber(row.temperature, 1)}
                    {row.isImputed.temperature && (
                      <span className="cell-imp-tag" title="Estimasi (data asli kosong)">
                        est
                      </span>
                    )}
                  </td>
                  <td>
                    {risk && (
                      <span
                        className="risk-mini-badge"
                        style={{
                          backgroundColor: risk.softBg,
                          color: risk.softText,
                        }}
                      >
                        {risk.label}
                      </span>
                    )}
                  </td>
                  <td className="num">
                    {pfvi ? `${Math.round(pfvi.value)} (${pfvi.label})` : '—'}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => onInspectDay(row.day)}
                    >
                      Tinjau
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="pagination-row">
            <button
              type="button"
              className="btn btn-compact"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
            >
              ‹ Sebelumnya
            </button>
            <span className="num">
              Halaman {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-compact"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage >= totalPages - 1}
            >
              Berikutnya ›
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
