import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';
import { imputeDataset } from '../src/lib/impute.js';
import { classifyDataset } from '../src/lib/classify.js';
import { computePfvi } from '../src/lib/pfvi.js';
import { buildExportCsv } from '../src/lib/exportCsv.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('exportCsv', () => {
  it('menghasilkan CSV berisi hari, nilai asli, imputasi, penanda imputasi, kelas risiko, dan PFVI', () => {
    const { rows } = parseCsv(sabangauText);
    const imputed = imputeDataset(rows, 'linear');
    const riskData = classifyDataset(imputed);
    const pfvi = computePfvi(imputed);

    const csv = buildExportCsv(imputed, riskData, pfvi);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(193);

    const header = lines[0].split(',');
    expect(header).toContain('day');
    expect(header).toContain('raw_water_table');
    expect(header).toContain('imputed_water_table');
    expect(header).toContain('is_imputed_water_table');
    expect(header).toContain('risk_class');
    expect(header).toContain('pfvi_value');
    expect(header).toContain('pfvi_class');

    // Check Day 114 (line index 114): raw WT empty, imputed WT populated, is_imputed_water_table = true
    const day114 = lines[114].split(',');
    expect(day114[0]).toBe('114');
    expect(day114[header.indexOf('raw_water_table')]).toBe('');
    expect(Number(day114[header.indexOf('imputed_water_table')])).toBeLessThan(-0.7);
    expect(day114[header.indexOf('is_imputed_water_table')]).toBe('true');

    // Check Day 145 (line index 145): raw temperature empty, is_imputed_temperature = true
    const day145 = lines[145].split(',');
    expect(day145[0]).toBe('145');
    expect(day145[header.indexOf('raw_temperature')]).toBe('');
    expect(day145[header.indexOf('is_imputed_temperature')]).toBe('true');

    // Check Day 192 (line index 192)
    const day192 = lines[192].split(',');
    expect(day192[0]).toBe('192');
    expect(day192[header.indexOf('risk_class')]).toBe('Ekstrem');
    const pfviVal192 = Number(day192[header.indexOf('pfvi_value')]);
    expect(pfviVal192).toBeGreaterThanOrEqual(0);
    expect(pfviVal192).toBeLessThanOrEqual(300);
  });
});
