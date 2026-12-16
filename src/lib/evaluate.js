import { EVAL_CONFIG, VARIABLES } from '../config.js';
import { cubicSplineImputeSeries, linearImputeSeries } from './impute.js';

/**
 * Mulberry32 deterministic PRNG so masking trials are reproducible.
 */
export function createSeededRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleIndices(pool, count, rng) {
  const arr = pool.slice();
  const k = Math.min(count, arr.length);
  for (let i = 0; i < k; i += 1) {
    const j = i + Math.floor(rng() * (arr.length - i));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr.slice(0, k);
}

export function computeRmse(actual, predicted) {
  if (!actual.length || actual.length !== predicted.length) return null;
  let sumSq = 0;
  for (let i = 0; i < actual.length; i += 1) {
    const diff = predicted[i] - actual[i];
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / actual.length);
}

export function computeMape(actual, predicted) {
  if (!actual.length || actual.length !== predicted.length) return null;
  let sumPct = 0;
  let count = 0;
  for (let i = 0; i < actual.length; i += 1) {
    if (Math.abs(actual[i]) > 1e-12) {
      sumPct += Math.abs((predicted[i] - actual[i]) / actual[i]) * 100;
      count += 1;
    }
  }
  if (count === 0) return null;
  return sumPct / count;
}

/**
 * Evaluate linear vs natural cubic spline imputation by masking 10% of known values
 * over 30 deterministic seeded trials and averaging RMSE (and MAPE where applicable).
 */
export function evaluateImputation(rawRows, options = {}) {
  const maskRatio = options.maskRatio ?? EVAL_CONFIG.MASK_RATIO;
  const trials = options.trials ?? EVAL_CONFIG.TRIALS;
  const seed = options.seed ?? EVAL_CONFIG.SEED;

  const rng = createSeededRng(seed);
  const byVariable = {};
  let linearWins = 0;
  let splineWins = 0;

  for (const variable of VARIABLES) {
    const values = rawRows.map((row) => row[variable.key]);
    const knownIndices = [];
    for (let i = 0; i < values.length; i += 1) {
      if (values[i] !== null && values[i] !== undefined && Number.isFinite(values[i])) {
        knownIndices.push(i);
      }
    }

    // Keep first and last known index unmasked so evaluation tests true interpolation
    const interiorKnown =
      knownIndices.length > 4 ? knownIndices.slice(1, -1) : knownIndices;
    const maskCount = Math.max(1, Math.round(knownIndices.length * maskRatio));
    const bounds = { min: variable.clampMin };

    let linearRmseSum = 0;
    let splineRmseSum = 0;
    let linearMapeSum = 0;
    let splineMapeSum = 0;
    let mapeTrials = 0;

    for (let t = 0; t < trials; t += 1) {
      const maskedIndices = sampleIndices(interiorKnown, maskCount, rng);
      const maskedSeries = values.slice();
      for (const idx of maskedIndices) {
        maskedSeries[idx] = null;
      }

      const linOut = linearImputeSeries(maskedSeries, bounds);
      const splOut = cubicSplineImputeSeries(maskedSeries, bounds);

      const actual = maskedIndices.map((idx) => values[idx]);
      const linPred = maskedIndices.map((idx) => linOut[idx].value);
      const splPred = maskedIndices.map((idx) => splOut[idx].value);

      linearRmseSum += computeRmse(actual, linPred);
      splineRmseSum += computeRmse(actual, splPred);

      if (variable.allowMape) {
        const lm = computeMape(actual, linPred);
        const sm = computeMape(actual, splPred);
        if (lm !== null && sm !== null) {
          linearMapeSum += lm;
          splineMapeSum += sm;
          mapeTrials += 1;
        }
      }
    }

    const linearRmse = linearRmseSum / trials;
    const splineRmse = splineRmseSum / trials;
    const linearMape =
      variable.allowMape && mapeTrials > 0 ? linearMapeSum / mapeTrials : null;
    const splineMape =
      variable.allowMape && mapeTrials > 0 ? splineMapeSum / mapeTrials : null;

    const bestMethod = linearRmse <= splineRmse ? 'linear' : 'spline';
    if (bestMethod === 'linear') {
      linearWins += 1;
    } else {
      splineWins += 1;
    }

    byVariable[variable.key] = {
      key: variable.key,
      label: variable.label,
      unit: variable.unit,
      knownCount: knownIndices.length,
      maskedPerTrial: Math.min(maskCount, interiorKnown.length),
      linear: { rmse: linearRmse, mape: linearMape },
      spline: { rmse: splineRmse, mape: splineMape },
      bestMethod,
      allowMape: variable.allowMape,
    };
  }

  return {
    config: { maskRatio, trials, seed },
    byVariable,
    summary: {
      linearWins,
      splineWins,
      recommendedMethod: linearWins >= splineWins ? 'linear' : 'spline',
    },
  };
}
