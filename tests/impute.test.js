import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import {
  cubicSplineImputeSeries,
  imputeDataset,
  linearImputeSeries,
} from '../src/lib/impute.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('impute', () => {
  it('mengisi celah hari 114-116 dan 145 secara linier tanpa menimpa data asli', () => {
    const { rows } = parseCsv(sabangauText);
    const snapshotBefore = JSON.stringify(rows);
    const imputed = imputeDataset(rows, 'linear');

    // Original rows untouched
    expect(JSON.stringify(rows)).toBe(snapshotBefore);

    // Day 113 and Day 117 WT exact originals
    const wt113 = rows[112].waterTable; // -0.747
    const wt117 = rows[116].waterTable; // -0.8094285714
    const step = (wt117 - wt113) / 4;

    expect(imputed[113].waterTable).toBeCloseTo(wt113 + step, 8);
    expect(imputed[114].waterTable).toBeCloseTo(wt113 + 2 * step, 8);
    expect(imputed[115].waterTable).toBeCloseTo(wt113 + 3 * step, 8);

    for (const idx of [113, 114, 115]) {
      expect(imputed[idx].isImputed.waterTable).toBe(true);
      expect(imputed[idx].isImputed.soilMoisture).toBe(true);
      expect(imputed[idx].isImputed.rainfall).toBe(true);
      expect(imputed[idx].isImputed.temperature).toBe(false);
      expect(imputed[idx].raw.waterTable).toBeNull();
    }

    // Day 145 temperature imputed as midpoint of day 144 (32.4) and 146 (34.2)
    expect(imputed[144].temperature).toBeCloseTo(33.3, 6);
    expect(imputed[144].isImputed.temperature).toBe(true);
    expect(imputed[144].isImputed.waterTable).toBe(false);

    // No nulls remain
    for (const row of imputed) {
      expect(row.temperature).not.toBeNull();
      expect(row.waterTable).not.toBeNull();
      expect(row.soilMoisture).not.toBeNull();
      expect(row.rainfall).not.toBeNull();
    }
  });

  it('mengisi celah dengan spline kubik natural dan menjaga nilai non-negatif untuk SM & hujan', () => {
    const { rows } = parseCsv(sabangauText);
    const imputed = imputeDataset(rows, 'spline');

    for (const idx of [113, 114, 115]) {
      expect(imputed[idx].isImputed.waterTable).toBe(true);
      expect(imputed[idx].waterTable).toBeLessThan(-0.7);
      expect(imputed[idx].waterTable).toBeGreaterThan(-0.9);
      expect(imputed[idx].soilMoisture).toBeGreaterThanOrEqual(0);
      expect(imputed[idx].rainfall).toBeGreaterThanOrEqual(0);
    }

    // Exact knot interpolation: known values remain identical
    for (let i = 0; i < rows.length; i += 1) {
      if (rows[i].waterTable !== null) {
        expect(imputed[i].waterTable).toBe(rows[i].waterTable);
        expect(imputed[i].isImputed.waterTable).toBe(false);
      }
    }
  });

  it('membatasi nilai spline negatif menjadi >= 0 ketika min=0 diberikan', () => {
    // Sharp spike next to zeros causes cubic spline undershoot below 0 unless clamped
    const series = [0, 0, 10, null, 0, 0];
    const spl = cubicSplineImputeSeries(series, { min: 0 });
    expect(spl[3].isImputed).toBe(true);
    expect(spl[3].value).toBeGreaterThanOrEqual(0);

    const lin = linearImputeSeries([null, 5, null, 9, null], { min: 0 });
    expect(lin[0].value).toBe(5);
    expect(lin[2].value).toBe(7);
    expect(lin[4].value).toBe(9);
  });
});
