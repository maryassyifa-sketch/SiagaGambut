import { PFVI_CONFIG, RISK_CLASSES } from '../config.js';
import { computeRmse } from './evaluate.js';
import { minimizeNelderMead } from './nelderMead.js';

function clamp(val, min, max) {
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

/**
 * Target drought index proxy derived from Soil Moisture (%):
 *   300 * (1 - (SM - 40) / 30), clamped to [0, 300]
 */
export function smToDroughtIndex(soilMoisture) {
  const raw =
    PFVI_CONFIG.MAX_VALUE *
    (1 - (soilMoisture - PFVI_CONFIG.SM_REF) / PFVI_CONFIG.SM_SPAN);
  return clamp(raw, PFVI_CONFIG.MIN_VALUE, PFVI_CONFIG.MAX_VALUE);
}

/**
 * Classify a PFVI value (0-300):
 *   <= 75  -> Rendah
 *   <= 150 -> Sedang
 *   <= 225 -> Tinggi
 *   <= 300 -> Ekstrem
 */
export function classifyPfvi(value) {
  const clamped = clamp(value, PFVI_CONFIG.MIN_VALUE, PFVI_CONFIG.MAX_VALUE);
  let level = 3;
  if (clamped <= PFVI_CONFIG.THRESHOLDS.RENDAH_MAX) level = 0;
  else if (clamped <= PFVI_CONFIG.THRESHOLDS.SEDANG_MAX) level = 1;
  else if (clamped <= PFVI_CONFIG.THRESHOLDS.TINGGI_MAX) level = 2;

  return {
    value: clamped,
    ...RISK_CLASSES[level],
  };
}

/**
 * Compute daily rainfall factor RF_t (mm) strictly following the formula definition:
 *   - If yesterday's rainfall > 5.1 mm, the full rainfall today counts (RF_t = rain_t)
 *   - Otherwise RF_t = max(0, rain_t - 5.1)
 */
export function computeRainfallFactor(rainTodayMm, rainYesterdayMm) {
  const today = Math.max(0, rainTodayMm ?? 0);
  const yesterday = Math.max(0, rainYesterdayMm ?? 0);
  if (yesterday > PFVI_CONFIG.RAIN_THRESHOLD_MM) {
    return today;
  }
  return Math.max(0, today - PFVI_CONFIG.RAIN_THRESHOLD_MM);
}

/**
 * Forward simulate PFVI series for a given parameter set { a, b, n, alpha }
 * following Taufik et al. (2022).
 */
export function simulatePfviSeries(imputedRows, params) {
  const { a, b, n, alpha } = params;
  if (!imputedRows || imputedRows.length === 0) return [];
  if (!(n > 1) || !(alpha > 0)) return null;

  const r0Denom = 1 + 10.88 * Math.exp(-0.001736 * PFVI_CONFIG.R0);
  const mExp = -(1 - 1 / n);

  const values = new Array(imputedRows.length);
  values[0] = smToDroughtIndex(imputedRows[0].soilMoisture);

  for (let t = 1; t < imputedRows.length; t += 1) {
    const prev = values[t - 1];
    const row = imputedRows[t];
    const prevRow = imputedRows[t - 1];

    const tempTerm = 0.4982 * Math.exp(0.0905 * row.temperature + 1.6096) - 4.268;
    const df = ((PFVI_CONFIG.MAX_VALUE - prev) * tempTerm * 0.001) / r0Denom;

    const rf = computeRainfallFactor(row.rainfallMm, prevRow.rainfallMm);

    const depthH = Math.max(0, -row.waterTable);
    const theta =
      depthH === 0 ? 1 : Math.pow(1 + Math.pow(depthH / alpha, n), mExp);
    const wtf = a - b * (1 - theta) * PFVI_CONFIG.MAX_VALUE;

    const nextVal = clamp(
      prev + df - rf - wtf,
      PFVI_CONFIG.MIN_VALUE,
      PFVI_CONFIG.MAX_VALUE
    );
    values[t] = nextVal;
  }

  return values;
}

/**
 * Reparameterize unconstrained vector [a, b, rawN, rawAlpha] -> { a, b, n, alpha }
 * guaranteeing n > 1 and alpha > 0 smoothly everywhere.
 */
function unpackParams(vec) {
  const a = vec[0];
  const b = vec[1];
  const rawN = clamp(vec[2], -6, 4);
  const rawAlpha = clamp(vec[3], -6, 4);
  const n = 1.01 + Math.exp(rawN);
  const alpha = Math.exp(rawAlpha);
  return { a, b, n, alpha };
}

/**
 * Calibrate PFVI parameters (a, b, n, alpha) with Nelder-Mead against the
 * soil-moisture drought index proxy across the full dataset, and return the
 * classified daily PFVI series.
 */
export function computePfvi(imputedRows) {
  if (!imputedRows || imputedRows.length === 0) return null;

  const target = imputedRows.map((r) => smToDroughtIndex(r.soilMoisture));

  function loss(vec) {
    const params = unpackParams(vec);
    const sim = simulatePfviSeries(imputedRows, params);
    if (!sim) return 1e12;
    let sumSq = 0;
    for (let i = 0; i < sim.length; i += 1) {
      const diff = sim[i] - target[i];
      sumSq += diff * diff;
    }
    const rmse = Math.sqrt(sumSq / sim.length);
    return Number.isFinite(rmse) ? rmse : 1e12;
  }

  // Multi-start deterministic Nelder-Mead to avoid poor local minima
  const starts = [
    [0.5, 0.05, Math.log(0.8), Math.log(0.6)],
    [2.0, 0.02, Math.log(1.5), Math.log(0.8)],
    [5.0, 0.1, Math.log(0.5), Math.log(0.4)],
    [-1.0, 0.03, Math.log(1.2), Math.log(1.0)],
  ];

  let bestOpt = null;
  for (const start of starts) {
    const res = minimizeNelderMead(loss, start, {
      maxIterations: 450,
      tol: 1e-6,
      steps: [0.5, 0.05, 0.35, 0.35],
    });
    if (!bestOpt || res.fx < bestOpt.fx) {
      bestOpt = res;
    }
  }

  const params = unpackParams(bestOpt.x);
  const series = simulatePfviSeries(imputedRows, params);
  const rmse = computeRmse(target, series);

  let minVal = Infinity;
  let maxVal = -Infinity;

  const items = series.map((val, idx) => {
    if (val < minVal) minVal = val;
    if (val > maxVal) maxVal = val;
    return {
      day: imputedRows[idx].day,
      targetSmIndex: target[idx],
      ...classifyPfvi(val),
    };
  });

  return {
    params,
    calibration: {
      rmse,
      iterations: bestOpt.iterations,
    },
    minVal,
    maxVal,
    items,
  };
}
