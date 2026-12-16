import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from '../src/lib/parseCsv.js';

const sabangauText = readFileSync(
  resolve(process.cwd(), 'public/data/sabangau.csv'),
  'utf-8'
);

describe('parseCsv', () => {
  it('membaca 192 baris Sabangau dengan koma desimal dan mengenali celah kosong sebagai null', () => {
    const { rows, meta } = parseCsv(sabangauText);

    expect(rows).toHaveLength(192);
    expect(meta.rowCount).toBe(192);
    expect(meta.firstDay).toBe(1);
    expect(meta.lastDay).toBe(192);

    // Day 1 decimal comma conversion
    expect(rows[0].day).toBe(1);
    expect(rows[0].temperature).toBeCloseTo(30.9, 6);
    expect(rows[0].waterTable).toBeCloseTo(-0.4335104895, 8);
    expect(rows[0].soilMoisture).toBeCloseTo(61.74685315, 6);
    expect(rows[0].rainfall).toBeCloseTo(0.005944055944, 10);

    // Day 114-116: WT, SM, Rainfall missing; Temperature present
    for (const day of [114, 115, 116]) {
      const row = rows[day - 1];
      expect(row.day).toBe(day);
      expect(row.temperature).not.toBeNull();
      expect(row.waterTable).toBeNull();
      expect(row.soilMoisture).toBeNull();
      expect(row.rainfall).toBeNull();
    }

    // Day 145: Temperature missing; others present
    const day145 = rows[144];
    expect(day145.day).toBe(145);
    expect(day145.temperature).toBeNull();
    expect(day145.waterTable).toBeCloseTo(-1.043465116, 8);

    expect(meta.missingDays.waterTable).toEqual([114, 115, 116]);
    expect(meta.missingDays.soilMoisture).toEqual([114, 115, 116]);
    expect(meta.missingDays.rainfall).toEqual([114, 115, 116]);
    expect(meta.missingDays.temperature).toEqual([145]);
    expect(meta.totalMissing).toBe(10);

    // Day 192 values
    const last = rows[191];
    expect(last.day).toBe(192);
    expect(last.temperature).toBeCloseTo(34.2, 6);
    expect(last.waterTable).toBeCloseTo(-1.043729167, 8);
    expect(last.soilMoisture).toBeCloseTo(48.25277778, 6);
    expect(last.rainfall).toBeCloseTo(0.0003472222222, 10);
  });

  it('menolak CSV jika kolom wajib kurang', () => {
    const csv = ['day-,Temperature,Water Table,Soil Moisture', ...Array.from({ length: 30 }, (_, i) => `${i + 1},30,-0.5,55`)].join('\n');
    expect(() => parseCsv(csv)).toThrow(/Kolom wajib tidak lengkap.*Rainfall/i);
  });

  it('menolak CSV jika jumlah baris kurang dari 30', () => {
    const csv = ['day-,Temperature,Water Table,Soil Moisture,Rainfall', ...Array.from({ length: 12 }, (_, i) => `${i + 1},30,-0.5,55,0`)].join('\n');
    expect(() => parseCsv(csv)).toThrow(/Minimal dibutuhkan 30 baris/i);
  });

  it('menolak CSV jika ada angka tidak terbaca', () => {
    const lines = ['day-,Temperature,Water Table,Soil Moisture,Rainfall'];
    for (let i = 1; i <= 30; i += 1) {
      lines.push(`${i},${i === 5 ? 'abc' : '30,5'},"-0,5","55,0",0`);
    }
    expect(() => parseCsv(lines.join('\n'))).toThrow(/Baris 6.*tidak terbaca sebagai angka/i);
  });

  it('menolak CSV jika hari tidak berurutan', () => {
    const lines = ['day-,Temperature,Water Table,Soil Moisture,Rainfall'];
    for (let i = 1; i <= 30; i += 1) {
      const day = i === 10 ? 12 : i;
      lines.push(`${day},"30,5","-0,5","55,0",0`);
    }
    expect(() => parseCsv(lines.join('\n'))).toThrow(/urutan hari tidak berurutan/i);
  });
});
