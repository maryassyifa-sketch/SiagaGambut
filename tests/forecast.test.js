import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import { imputeDataset } from '../src/lib/impute.js';
import {
  backtestForecasts,
  buildDayForecast,
  forecastHoltDamped,
  forecastLinearRegression,
  forecastNaive,
} from '../src/lib/forecast.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('forecast', () => {
  it('menghitung proyeksi Holt teredam, naif, dan regresi linier 4 hari dengan benar', () => {
    const constant = [1, 1, 1, 1, 1, 1, 1, 1];
    expect(forecastHoltDamped(constant, 4)).toEqual([1, 1, 1, 1]);
    expect(forecastNaive(constant, 4)).toEqual([1, 1, 1, 1]);
    expect(forecastLinearRegression(constant, 7, 4)).toEqual([1, 1, 1, 1]);

    // Strictly linear series: regression should predict exact continuation
    const linear = [-0.5, -0.52, -0.54, -0.56, -0.58, -0.6, -0.62];
    const reg = forecastLinearRegression(linear, 7, 4);
    expect(reg[0]).toBeCloseTo(-0.64, 8);
    expect(reg[3]).toBeCloseTo(-0.7, 8);

    // Damped Holt dampens trend (step differences shrink with phi=0.5)
    const holt = forecastHoltDamped(linear, 4);
    const diff1 = holt[1] - holt[0];
    const diff2 = holt[2] - holt[1];
    expect(Math.abs(diff2)).toBeCloseTo(Math.abs(diff1) * 0.5, 6);
  });

  it('uji mundur pada data Sabangau menghasilkan RMSE realistis dan tidak bocor ke masa depan', () => {
    const { rows } = parseCsv(sabangauText);
    const imputed = imputeDataset(rows, 'linear');
    const wt = imputed.map((r) => r.waterTable);

    const bt = backtestForecasts(wt);
    expect(bt.methods.holt.rmse).toBeGreaterThan(0.03);
    expect(bt.methods.holt.rmse).toBeLessThan(0.1);
    expect(bt.methods.naive.rmse).toBeGreaterThan(0.03);
    expect(bt.methods.naive.rmse).toBeLessThan(0.1);
    expect(bt.methods.reg14.rmse).toBeGreaterThan(bt.methods.holt.rmse);
    expect(bt.methods.reg7.rmse).toBeGreaterThan(bt.methods.holt.rmse);

    // Horizon uncertainty grows or remains positive across H+1..H+4
    expect(bt.methods.holt.byHorizonRmse).toHaveLength(4);
    expect(bt.methods.holt.byHorizonRmse[3]).toBeGreaterThan(
      bt.methods.holt.byHorizonRmse[0]
    );

    // Forecasting for Day 100 must NOT depend on rows after Day 100
    const fDay100Full = buildDayForecast(imputed, 99, bt);
    const fDay100Truncated = buildDayForecast(imputed.slice(0, 100), 99, bt);
    expect(fDay100Full.map((d) => d.waterTable)).toEqual(
      fDay100Truncated.map((d) => d.waterTable)
    );
    expect(fDay100Full[0].day).toBe(101);
    expect(fDay100Full[3].day).toBe(104);
  });
});
