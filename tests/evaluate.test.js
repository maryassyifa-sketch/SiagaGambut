import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import { evaluateImputation } from '../src/lib/evaluate.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('evaluateImputation', () => {
  it('bersifat deterministik dengan seed tetap dan mengevaluasi 4 variabel', () => {
    const { rows } = parseCsv(sabangauText);
    const eval1 = evaluateImputation(rows);
    const eval2 = evaluateImputation(rows);

    expect(eval1).toEqual(eval2);
    expect(eval1.config.maskRatio).toBe(0.1);
    expect(eval1.config.trials).toBe(30);

    // All 4 variables have finite positive RMSE
    for (const key of ['waterTable', 'soilMoisture', 'rainfall', 'temperature']) {
      const entry = eval1.byVariable[key];
      expect(entry.linear.rmse).toBeGreaterThan(0);
      expect(entry.spline.rmse).toBeGreaterThan(0);
      expect(Number.isFinite(entry.linear.rmse)).toBe(true);
      expect(Number.isFinite(entry.spline.rmse)).toBe(true);
    }

    // Rainfall does not compute MAPE (many zeros)
    expect(eval1.byVariable.rainfall.linear.mape).toBeNull();
    expect(eval1.byVariable.rainfall.spline.mape).toBeNull();

    // WT, SM, Temperature compute MAPE
    expect(eval1.byVariable.waterTable.linear.mape).toBeGreaterThan(0);
    expect(eval1.byVariable.soilMoisture.linear.mape).toBeGreaterThan(0);
    expect(eval1.byVariable.temperature.linear.mape).toBeGreaterThan(0);

    // Linear outperforms spline on Sabangau
    expect(eval1.summary.recommendedMethod).toBe('linear');
    expect(eval1.byVariable.waterTable.linear.rmse).toBeLessThan(
      eval1.byVariable.waterTable.spline.rmse
    );
  });
});
