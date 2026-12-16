import { RAIN_FACTOR } from '../config.js';

function clamp(val, min, max) {
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

/**
 * Linear interpolation for a 1D numeric series with null gaps.
 * Original non-null values are preserved untouched.
 */
export function linearImputeSeries(values, { min = -Infinity, max = Infinity } = {}) {
  const n = values.length;
  const known = [];
  for (let i = 0; i < n; i += 1) {
    if (values[i] !== null && values[i] !== undefined && Number.isFinite(values[i])) {
      known.push(i);
    }
  }

  if (known.length === 0) {
    return values.map(() => ({ value: null, isImputed: false }));
  }

  const result = new Array(n);
  let ptr = 0;

  for (let i = 0; i < n; i += 1) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      result[i] = { value: v, isImputed: false };
      while (ptr + 1 < known.length && known[ptr + 1] <= i) {
        ptr += 1;
      }
      continue;
    }

    if (i < known[0]) {
      const edgeVal = clamp(values[known[0]], min, max);
      result[i] = { value: edgeVal, isImputed: true };
    } else if (i > known[known.length - 1]) {
      const edgeVal = clamp(values[known[known.length - 1]], min, max);
      result[i] = { value: edgeVal, isImputed: true };
    } else {
      while (ptr + 1 < known.length && known[ptr + 1] < i) {
        ptr += 1;
      }
      const leftIdx = known[ptr];
      const rightIdx = known[ptr + 1];
      const t = (i - leftIdx) / (rightIdx - leftIdx);
      const interpolated = values[leftIdx] + t * (values[rightIdx] - values[leftIdx]);
      result[i] = { value: clamp(interpolated, min, max), isImputed: true };
    }
  }

  return result;
}

/**
 * Natural cubic spline interpolation for a 1D numeric series with null gaps.
 * Uses the Thomas algorithm to solve the tridiagonal system in O(m).
 * Original non-null values are preserved untouched.
 */
export function cubicSplineImputeSeries(values, { min = -Infinity, max = Infinity } = {}) {
  const n = values.length;
  const xs = [];
  const ys = [];

  for (let i = 0; i < n; i += 1) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      xs.push(i);
      ys.push(v);
    }
  }

  const m = xs.length;
  if (m === 0) {
    return values.map(() => ({ value: null, isImputed: false }));
  }
  if (m <= 2) {
    return linearImputeSeries(values, { min, max });
  }

  const segCount = m - 1;
  const h = new Array(segCount);
  for (let i = 0; i < segCount; i += 1) {
    h[i] = xs[i + 1] - xs[i];
  }

  // Build and solve tridiagonal system for natural spline second derivatives c[0..m-1]
  // Natural boundary conditions: c[0] = 0, c[m-1] = 0
  const alpha = new Array(m).fill(0);
  for (let i = 1; i < segCount; i += 1) {
    alpha[i] =
      (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
  }

  const l = new Array(m).fill(1);
  const mu = new Array(m).fill(0);
  const z = new Array(m).fill(0);

  for (let i = 1; i < segCount; i += 1) {
    l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
    mu[i] = h[i] / l[i];
    z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
  }

  const c = new Array(m).fill(0);
  const b = new Array(segCount).fill(0);
  const d = new Array(segCount).fill(0);

  for (let j = segCount - 1; j >= 0; j -= 1) {
    c[j] = z[j] - mu[j] * c[j + 1];
    b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }

  const result = new Array(n);
  let seg = 0;

  for (let i = 0; i < n; i += 1) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      result[i] = { value: v, isImputed: false };
      while (seg + 1 < segCount && xs[seg + 1] <= i) {
        seg += 1;
      }
      continue;
    }

    if (i < xs[0]) {
      result[i] = { value: clamp(ys[0], min, max), isImputed: true };
    } else if (i > xs[m - 1]) {
      result[i] = { value: clamp(ys[m - 1], min, max), isImputed: true };
    } else {
      while (seg + 1 < segCount && xs[seg + 1] < i) {
        seg += 1;
      }
      const dx = i - xs[seg];
      const estimated =
        ys[seg] + b[seg] * dx + c[seg] * dx * dx + d[seg] * dx * dx * dx;
      result[i] = { value: clamp(estimated, min, max), isImputed: true };
    }
  }

  return result;
}

export function imputeSeries(values, method = 'linear', bounds = {}) {
  if (method === 'spline') {
    return cubicSplineImputeSeries(values, bounds);
  }
  return linearImputeSeries(values, bounds);
}

/**
 * Impute all 4 variables of the parsed dataset without modifying rawRows.
 * Soil moisture and rainfall are clamped to >= 0.
 */
export function imputeDataset(rawRows, method = 'linear') {
  const tempSeries = imputeSeries(
    rawRows.map((r) => r.temperature),
    method
  );
  const wtSeries = imputeSeries(
    rawRows.map((r) => r.waterTable),
    method
  );
  const smSeries = imputeSeries(
    rawRows.map((r) => r.soilMoisture),
    method,
    { min: 0 }
  );
  const rfSeries = imputeSeries(
    rawRows.map((r) => r.rainfall),
    method,
    { min: 0 }
  );

  return rawRows.map((raw, idx) => {
    const rainfall = rfSeries[idx].value;
    return {
      day: raw.day,
      temperature: tempSeries[idx].value,
      waterTable: wtSeries[idx].value,
      soilMoisture: smSeries[idx].value,
      rainfall,
      rainfallMm: rainfall !== null ? rainfall * RAIN_FACTOR : null,
      raw: {
        temperature: raw.temperature,
        waterTable: raw.waterTable,
        soilMoisture: raw.soilMoisture,
        rainfall: raw.rainfall,
        rainfallMm: raw.rainfall !== null ? raw.rainfall * RAIN_FACTOR : null,
      },
      isImputed: {
        temperature: tempSeries[idx].isImputed,
        waterTable: wtSeries[idx].isImputed,
        soilMoisture: smSeries[idx].isImputed,
        rainfall: rfSeries[idx].isImputed,
      },
      hasAnyImputed:
        tempSeries[idx].isImputed ||
        wtSeries[idx].isImputed ||
        smSeries[idx].isImputed ||
        rfSeries[idx].isImputed,
    };
  });
}
