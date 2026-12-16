import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SAFE_WATER_TABLE } from '../config.js';
import { formatWaterTable } from '../lib/format.js';
import ForecastStrip from './ForecastStrip.jsx';

function HistoricalDot(props) {
  const { cx, cy, payload } = props;
  if (
    cx === undefined ||
    cy === undefined ||
    payload?.observedWt === null ||
    payload?.observedWt === undefined
  ) {
    return null;
  }
  if (payload.isImputed) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill="var(--surface)"
        stroke="var(--wt-line)"
        strokeWidth={2.3}
      />
    );
  }
  if (payload.isCurrent) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill="var(--accent)"
        stroke="var(--surface)"
        strokeWidth={2}
      />
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3}
      fill="var(--wt-line)"
      stroke="var(--surface)"
      strokeWidth={1.2}
    />
  );
}

function ForecastDot(props) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload?.isForecast) {
    return null;
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3.5}
      fill="var(--surface)"
      stroke="var(--accent)"
      strokeWidth={2}
    />
  );
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">
        Hari ke-{item.day} {item.stepLabel ? `(${item.stepLabel})` : ''}
      </div>
      {item.observedWt !== null && item.observedWt !== undefined && (
        <div className="chart-tooltip-row">
          <span>{item.isImputed ? 'Estimasi' : 'Pengamatan'}</span>
          <strong className="num">{formatWaterTable(item.observedWt, 3)}</strong>
        </div>
      )}
      {item.isForecast && (
        <>
          <div className="chart-tooltip-row">
            <span>Holt teredam</span>
            <strong className="num">{formatWaterTable(item.forecastWt, 3)}</strong>
          </div>
          <div className="chart-tooltip-row">
            <span>±RMSE</span>
            <strong className="num">
              {formatWaterTable(item.uncertaintyRange[0], 2)} s.d.{' '}
              {formatWaterTable(item.uncertaintyRange[1], 2)}
            </strong>
          </div>
        </>
      )}
    </div>
  );
}

function buildCleanTicks(yMin, yMax) {
  const ticks = [];
  const step = 0.4;
  for (let v = yMax; v >= yMin - 1e-6; v -= step) {
    ticks.push(Number(v.toFixed(1)));
  }
  return ticks;
}

export default function TrendChart({ imputedRows, selectedIndex, forecast }) {
  if (!imputedRows || imputedRows.length === 0) return null;

  const startIdx = Math.max(0, selectedIndex - 13);
  const windowRows = imputedRows.slice(startIdx, selectedIndex + 1);
  const currentRow = imputedRows[selectedIndex];

  const data = windowRows.map((row, i) => {
    const isCurrent = i === windowRows.length - 1;
    return {
      key: `H${row.day}`,
      label: `H-${row.day}`,
      day: row.day,
      observedWt: row.waterTable,
      forecastWt: isCurrent ? row.waterTable : null,
      uncertaintyRange: isCurrent ? [row.waterTable, row.waterTable] : null,
      isImputed: row.isImputed.waterTable,
      isCurrent,
      isForecast: false,
      stepLabel: null,
    };
  });

  for (const step of forecast) {
    data.push({
      key: `F${step.step}`,
      label: step.label,
      day: step.day,
      observedWt: null,
      forecastWt: step.waterTable,
      uncertaintyRange: [step.lower, step.upper],
      isImputed: false,
      isCurrent: false,
      isForecast: true,
      stepLabel: step.label,
    });
  }

  const allY = [];
  for (const d of data) {
    if (d.observedWt !== null) allY.push(d.observedWt);
    if (d.forecastWt !== null) allY.push(d.forecastWt);
    if (d.uncertaintyRange) {
      allY.push(d.uncertaintyRange[0], d.uncertaintyRange[1]);
    }
  }
  const minVal = Math.min(...allY, -0.8);
  const maxVal = Math.max(...allY);
  const yMin = Math.floor((minVal - 0.05) / 0.4) * 0.4;
  const yMax = maxVal <= 0 ? 0 : Math.ceil(maxVal / 0.4) * 0.4;
  const yTicks = buildCleanTicks(yMin, yMax);

  return (
    <section className="panel" aria-label="Grafik tren dan proyeksi muka air tanah">
      <div className="panel-head">
        <h3 className="panel-title">
          Muka Air Tanah · {windowRows.length} Hari &amp; Proyeksi 4 Hari
        </h3>
        <span className="panel-meta">Holt teredam (±RMSE)</span>
      </div>

      <div className="chart-box">
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <ReferenceArea
              y1={yMin}
              y2={SAFE_WATER_TABLE}
              fill="var(--danger-zone)"
              ifOverflow="extendDomain"
            />
            <ReferenceLine
              y={SAFE_WATER_TABLE}
              stroke="var(--danger-line)"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: 'Batas −0,4 m (PP 57/2016)',
                position: 'insideTopLeft',
                fill: 'var(--danger-line)',
                fontSize: 11,
                fontWeight: 600,
              }}
            />
            <ReferenceLine
              x={`H-${currentRow.day}`}
              stroke="var(--border-strong)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[yMin, yMax]}
              ticks={yTicks}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              tickFormatter={(v) =>
                `${v.toFixed(1).replace('.', ',').replace('-', '−')} m`
              }
              width={54}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="uncertaintyRange"
              stroke="none"
              fill="var(--accent)"
              fillOpacity={0.16}
              isAnimationActive={false}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="observedWt"
              stroke="var(--wt-line)"
              strokeWidth={2.4}
              dot={<HistoricalDot />}
              activeDot={{ r: 5, fill: 'var(--wt-line)' }}
              isAnimationActive={false}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="forecastWt"
              stroke="var(--accent)"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              dot={<ForecastDot />}
              activeDot={{ r: 5, fill: 'var(--accent)' }}
              isAnimationActive={false}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-legend" aria-label="Legenda grafik">
        <span className="chart-legend-item">
          <span className="swatch-dot-solid" aria-hidden="true" />
          Pengamatan
        </span>
        <span className="chart-legend-item">
          <span className="swatch-dot-hollow" aria-hidden="true" />
          Estimasi
        </span>
        <span className="chart-legend-item">
          <span className="swatch-dashed" aria-hidden="true" />
          Proyeksi
        </span>
        <span className="chart-legend-item">
          <span className="swatch-band" aria-hidden="true" />
          ±RMSE
        </span>
      </div>

      <ForecastStrip forecast={forecast} />
    </section>
  );
}
