import { FORECAST_CONFIG } from '../config.js';
import { computeRmse } from './evaluate.js';

/**
 * Damped Holt exponential smoothing forecast (Gardner & McKenzie).
 * Default parameters from architecture: alpha=0.6, beta=0.2, phi=0.5.
 */
export function forecastHoltDamped(series, horizon = FORECAST_CONFIG.HORIZON, params = {}) {
  const alpha = params.alpha ?? FORECAST_CONFIG.HOLT_ALPHA;
  const beta = params.beta ?? FORECAST_CONFIG.HOLT_BETA;
  const phi = params.phi ?? FORECAST_CONFIG.HOLT_PHI;

  const n = series.length;
  if (n === 0) return [];
  if (n === 1) return Array(horizon).fill(series[0]);

  let level = series[0];
  let trend = series[1] - series[0];

  for (let t = 1; t < n; t += 1) {
    const prevLevel = level;
    const prevTrend = trend;
    level = alpha * series[t] + (1 - alpha) * (prevLevel + phi * prevTrend);
    trend = beta * (level - prevLevel) + (1 - beta) * phi * prevTrend;
  }

  const forecasts = [];
  let phiSum = 0;
  let phiPow = 1;
  for (let h = 1; h <= horizon; h += 1) {
    phiPow *= phi;
    phiSum += phiPow;
    forecasts.push(level + phiSum * trend);
  }
  return forecasts;
}

/**
 * Naive persistence forecast: repeats the latest observed value.
 */
export function forecastNaive(series, horizon = FORECAST_CONFIG.HORIZON) {
  if (series.length === 0) return [];
  const last = series[series.length - 1];
  return Array(horizon).fill(last);
}

/**
 * Ordinary least squares linear regression forecast over the trailing window.
 */
export function forecastLinearRegression(
  series,
  windowSize = 14,
  horizon = FORECAST_CONFIG.HORIZON
) {
  const n = series.length;
  if (n === 0) return [];
  if (n === 1) return Array(horizon).fill(series[0]);

  const w = Math.min(windowSize, n);
  const slice = series.slice(n - w);

  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;

  for (let i = 0; i < w; i += 1) {
    sumX += i;
    sumY += slice[i];
    sumXX += i * i;
    sumXY += i * slice[i];
  }

  const denom = w * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (w * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / w;

  const forecasts = [];
  for (let h = 1; h <= horizon; h += 1) {
    forecasts.push(intercept + slope * (w - 1 + h));
  }
  return forecasts;
}

export const FORECAST_METHODS = [
  {
    id: 'holt',
    label: 'Holt teredam (α 0,6; β 0,2; φ 0,5)',
    shortLabel: 'Holt teredam',
    run: (series, horizon) => forecastHoltDamped(series, horizon),
  },
  {
    id: 'naive',
    label: 'Naif (nilai terakhir diulang)',
    shortLabel: 'Naif',
    run: (series, horizon) => forecastNaive(series, horizon),
  },
  {
    id: 'reg14',
    label: 'Regresi linier 14 hari',
    shortLabel: 'Regresi 14 hari',
    run: (series, horizon) => forecastLinearRegression(series, 14, horizon),
  },
  {
    id: 'reg7',
    label: 'Regresi linier 7 hari',
    shortLabel: 'Regresi 7 hari',
    run: (series, horizon) => forecastLinearRegression(series, 7, horizon),
  },
];

/**
 * Walk-forward backtesting for 4-day water table forecasts across all 4 methods.
 * Computes overall RMSE and per-horizon (H+1..H+4) RMSE for uncertainty bands.
 */
export function backtestForecasts(wtSeries, options = {}) {
  const horizon = options.horizon ?? FORECAST_CONFIG.HORIZON;
  const n = wtSeries.length;
  const startIdx = options.startIdx ?? Math.min(Math.max(14, FORECAST_CONFIG.MIN_BACKTEST_START), Math.max(2, n - horizon - 1));

  const results = {};

  for (const method of FORECAST_METHODS) {
    const allActual = [];
    const allPred = [];
    const byHorizonActual = Array.from({ length: horizon }, () => []);
    const byHorizonPred = Array.from({ length: horizon }, () => []);

    for (let origin = startIdx; origin + horizon < n; origin += 1) {
      const history = wtSeries.slice(0, origin + 1);
      const preds = method.run(history, horizon);
      for (let h = 0; h < horizon; h += 1) {
        const actualVal = wtSeries[origin + 1 + h];
        const predVal = preds[h];
        allActual.push(actualVal);
        allPred.push(predVal);
        byHorizonActual[h].push(actualVal);
        byHorizonPred[h].push(predVal);
      }
    }

    const rmse = computeRmse(allActual, allPred);
    const byHorizonRmse = byHorizonActual.map((act, idx) =>
      computeRmse(act, byHorizonPred[idx])
    );

    results[method.id] = {
      id: method.id,
      label: method.label,
      shortLabel: method.shortLabel,
      rmse,
      byHorizonRmse,
      originsTested: byHorizonActual[0].length,
    };
  }

  const ranked = Object.values(results)
    .filter((r) => r.rmse !== null)
    .sort((a, b) => a.rmse - b.rmse);

  return {
    horizon,
    startDay: startIdx + 1,
    methods: results,
    ranked,
  };
}

/**
 * Generates 4-day water table forecast strictly from data up to selectedIndex.
 * Includes uncertainty bands derived from backtest RMSE per horizon step.
 */
export function buildDayForecast(imputedRows, selectedIndex, backtestResult) {
  const horizon = FORECAST_CONFIG.HORIZON;
  const upToIdx = Math.max(0, Math.min(selectedIndex, imputedRows.length - 1));
  const history = imputedRows.slice(0, upToIdx + 1).map((r) => r.waterTable);
  const currentDay = imputedRows[upToIdx].day;

  const predicted = forecastHoltDamped(history, horizon);
  const holtStats = backtestResult?.methods?.holt;
  const fallbackRmse = holtStats?.rmse ?? 0.066;

  return predicted.map((wt, idx) => {
    const step = idx + 1;
    const band = holtStats?.byHorizonRmse?.[idx] ?? fallbackRmse;
    return {
      step,
      day: currentDay + step,
      label: `H+${step}`,
      waterTable: wt,
      lower: wt - band,
      upper: wt + band,
      uncertainty: band,
    };
  });
}
