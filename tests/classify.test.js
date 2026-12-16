import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import { imputeDataset } from '../src/lib/impute.js';
import {
  classifyDataset,
  classifyDay,
  getBaseRiskLevel,
} from '../src/lib/classify.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('classify', () => {
  it('menentukan batas kelas tepat di -0.4, -0.7, dan -1.0 m', () => {
    expect(getBaseRiskLevel(-0.39)).toBe(0); // Rendah
    expect(getBaseRiskLevel(-0.4)).toBe(0); // Rendah (>= -0.4)
    expect(getBaseRiskLevel(-0.4001)).toBe(1); // Sedang (< -0.4)
    expect(getBaseRiskLevel(-0.7)).toBe(1); // Sedang (-0.7 sampai < -0.4)
    expect(getBaseRiskLevel(-0.7001)).toBe(2); // Tinggi (< -0.7)
    expect(getBaseRiskLevel(-1.0)).toBe(2); // Tinggi (-1.0 sampai < -0.7)
    expect(getBaseRiskLevel(-1.0001)).toBe(3); // Ekstrem (< -1.0)
  });

  it('menaikkan satu kelas (maksimal Ekstrem) bila SM < 45 dan hujan 7 hari < 5 mm', () => {
    // Sedang -> Tinggi when both conditions hold
    const upgraded = classifyDay({
      waterTable: -0.55,
      soilMoisture: 42,
      rain7dMm: 2.5,
    });
    expect(upgraded.baseLabel).toBe('Sedang');
    expect(upgraded.label).toBe('Tinggi');
    expect(upgraded.upgraded).toBe(true);

    // Not upgraded if only SM < 45 (rain >= 5)
    const rainEnough = classifyDay({
      waterTable: -0.55,
      soilMoisture: 42,
      rain7dMm: 5.0,
    });
    expect(rainEnough.label).toBe('Sedang');
    expect(rainEnough.upgraded).toBe(false);

    // Not upgraded if only rain < 5 (SM >= 45)
    const smEnough = classifyDay({
      waterTable: -0.55,
      soilMoisture: 45,
      rain7dMm: 0,
    });
    expect(smEnough.label).toBe('Sedang');
    expect(smEnough.upgraded).toBe(false);

    // Ekstrem stays Ekstrem (capped at max level 3)
    const capped = classifyDay({
      waterTable: -1.05,
      soilMoisture: 20,
      rain7dMm: 0,
    });
    expect(capped.label).toBe('Ekstrem');
    expect(capped.level).toBe(3);
    expect(capped.upgraded).toBe(false);
  });

  it('menghasilkan 0 Rendah, 66 Sedang, 73 Tinggi, 53 Ekstrem pada Sabangau (imputasi linier) dan Hari 192 Ekstrem', () => {
    const { rows } = parseCsv(sabangauText);
    const imputed = imputeDataset(rows, 'linear');
    const classified = classifyDataset(imputed);

    expect(classified.counts).toEqual({
      rendah: 0,
      sedang: 66,
      tinggi: 73,
      ekstrem: 53,
    });

    const day192 = classified.items[191];
    expect(day192.day).toBe(192);
    expect(day192.label).toBe('Ekstrem');
    expect(day192.excessBelowSafe).toBeCloseTo(0.643729, 4);
  });
});
