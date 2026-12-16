import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import { imputeDataset } from '../src/lib/impute.js';
import { minimizeNelderMead } from '../src/lib/nelderMead.js';
import {
  classifyPfvi,
  computePfvi,
  computeRainfallFactor,
  smToDroughtIndex,
} from '../src/lib/pfvi.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('nelderMead & pfvi', () => {
  it('optimasi Nelder-Mead menemukan minimum fungsi kuadrat sederhana', () => {
    const res = minimizeNelderMead(
      ([x, y]) => (x - 3) ** 2 + (y + 2) ** 2,
      [0, 0],
      { maxIterations: 300, tol: 1e-8 }
    );
    expect(res.x[0]).toBeCloseTo(3, 3);
    expect(res.x[1]).toBeCloseTo(-2, 3);
    expect(res.fx).toBeLessThan(1e-5);
  });

  it('aturan RF memakai hujan kemarin > 5,1 mm sesuai definisi rumus', () => {
    // Yesterday <= 5.1 -> deduct 5.1, min 0
    expect(computeRainfallFactor(3.0, 0)).toBe(0);
    expect(computeRainfallFactor(5.1, 2.0)).toBe(0);
    expect(computeRainfallFactor(8.1, 5.1)).toBeCloseTo(3.0, 8);

    // Yesterday > 5.1 -> full rainfall today counts
    expect(computeRainfallFactor(3.0, 5.2)).toBeCloseTo(3.0, 8);
    expect(computeRainfallFactor(0.0, 10.0)).toBe(0);
  });

  it('mengklasifikasikan PFVI pada ambang 75, 150, 225, 300 dan membatasi 0-300', () => {
    expect(classifyPfvi(-10).value).toBe(0);
    expect(classifyPfvi(0).label).toBe('Rendah');
    expect(classifyPfvi(75).label).toBe('Rendah');
    expect(classifyPfvi(75.1).label).toBe('Sedang');
    expect(classifyPfvi(150).label).toBe('Sedang');
    expect(classifyPfvi(150.1).label).toBe('Tinggi');
    expect(classifyPfvi(225).label).toBe('Tinggi');
    expect(classifyPfvi(225.1).label).toBe('Ekstrem');
    expect(classifyPfvi(350).value).toBe(300);

    // SM drought proxy clamped 0..300
    expect(smToDroughtIndex(70)).toBe(0);
    expect(smToDroughtIndex(40)).toBe(300);
    expect(smToDroughtIndex(55)).toBeCloseTo(150, 6);
    expect(smToDroughtIndex(10)).toBe(300);
    expect(smToDroughtIndex(90)).toBe(0);
  });

  it('kalibrasi PFVI pada data Sabangau menjaga nilai selalu 0-300 dengan n > 1 dan alpha > 0', () => {
    const { rows } = parseCsv(sabangauText);
    const imputed = imputeDataset(rows, 'linear');
    const pfvi = computePfvi(imputed);

    expect(pfvi.items).toHaveLength(192);
    expect(pfvi.params.n).toBeGreaterThan(1);
    expect(pfvi.params.alpha).toBeGreaterThan(0);
    expect(Number.isFinite(pfvi.calibration.rmse)).toBe(true);
    expect(pfvi.calibration.rmse).toBeLessThan(60);

    for (const item of pfvi.items) {
      expect(item.value).toBeGreaterThanOrEqual(0);
      expect(item.value).toBeLessThanOrEqual(300);
      expect(Number.isFinite(item.value)).toBe(true);
    }
  });
});
