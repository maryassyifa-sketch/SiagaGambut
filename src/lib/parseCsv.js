import Papa from 'papaparse';
import { MIN_UPLOAD_ROWS } from '../config.js';

const COLUMN_ALIASES = {
  day: ['day-', 'day', 'hari', 'hari-'],
  temperature: ['temperature', 'temp', 'suhu', 'suhu udara'],
  waterTable: ['water table', 'water_table', 'watertable', 'wt', 'muka air tanah'],
  soilMoisture: ['soil moisture', 'soil_moisture', 'soilmoisture', 'sm', 'kelembapan tanah'],
  rainfall: ['rainfall', 'rain', 'rf', 'curah hujan', 'hujan'],
};

const REQUIRED_LABELS = {
  day: 'day-',
  temperature: 'Temperature',
  waterTable: 'Water Table',
  soilMoisture: 'Soil Moisture',
  rainfall: 'Rainfall',
};

function normalizeHeader(name) {
  return String(name ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function parseLocaleNumber(raw, { fieldLabel, rowNumber }) {
  if (raw === null || raw === undefined) {
    return null;
  }
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    return null;
  }
  const normalized = trimmed.replace(',', '.');
  if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(normalized)) {
    throw new Error(
      `Baris ${rowNumber}: nilai kolom "${fieldLabel}" ("${trimmed}") tidak terbaca sebagai angka.`
    );
  }
  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    throw new Error(
      `Baris ${rowNumber}: nilai kolom "${fieldLabel}" ("${trimmed}") bukan angka valid.`
    );
  }
  return num;
}

function resolveColumns(fields) {
  const normalizedToOriginal = new Map();
  for (const field of fields) {
    const norm = normalizeHeader(field);
    if (norm && !normalizedToOriginal.has(norm)) {
      normalizedToOriginal.set(norm, field);
    }
  }

  const mapping = {};
  const missing = [];

  for (const [key, aliases] of Object.entries(COLUMN_ALIASES)) {
    const matched = aliases.find((alias) => normalizedToOriginal.has(alias));
    if (matched) {
      mapping[key] = normalizedToOriginal.get(matched);
    } else {
      missing.push(REQUIRED_LABELS[key]);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Kolom wajib tidak lengkap. Kolom yang tidak ditemukan: ${missing.join(', ')}. ` +
        `Pastikan CSV memuat 5 kolom: day-, Temperature, Water Table, Soil Moisture, Rainfall.`
    );
  }

  return mapping;
}

export function parseCsv(csvText, options = {}) {
  const minRows = options.minRows ?? MIN_UPLOAD_ROWS;

  if (typeof csvText !== 'string' || csvText.trim() === '') {
    throw new Error('Isi file CSV kosong. Pilih file CSV yang berisi data pengamatan.');
  }

  const parsed = Papa.parse(csvText.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  if (parsed.errors && parsed.errors.length > 0) {
    const fatal = parsed.errors.find(
      (err) => err.type === 'Quotes' || err.type === 'Delimiter'
    );
    if (fatal) {
      throw new Error(
        `Format CSV tidak valid pada baris ${(fatal.row ?? 0) + 2}: ${fatal.message}`
      );
    }
  }

  const fields = parsed.meta?.fields ?? [];
  if (fields.length === 0) {
    throw new Error('Header kolom CSV tidak terbaca.');
  }

  const colMap = resolveColumns(fields);
  const rawRows = parsed.data ?? [];

  if (rawRows.length < minRows) {
    throw new Error(
      `Jumlah data hanya ${rawRows.length} baris. Minimal dibutuhkan ${minRows} baris pengamatan harian.`
    );
  }

  const rows = [];
  const missingDays = {
    temperature: [],
    waterTable: [],
    soilMoisture: [],
    rainfall: [],
  };

  let prevDay = null;

  for (let idx = 0; idx < rawRows.length; idx += 1) {
    const raw = rawRows[idx];
    const rowNumber = idx + 2; // +1 header, +1 1-indexed

    const dayVal = parseLocaleNumber(raw[colMap.day], {
      fieldLabel: colMap.day,
      rowNumber,
    });

    if (dayVal === null || !Number.isInteger(dayVal) || dayVal < 1) {
      throw new Error(
        `Baris ${rowNumber}: nilai hari ("${raw[colMap.day] ?? ''}") harus berupa bilangan bulat positif.`
      );
    }

    if (prevDay !== null && dayVal !== prevDay + 1) {
      throw new Error(
        `Baris ${rowNumber}: urutan hari tidak berurutan (setelah hari ${prevDay} ditemukan hari ${dayVal}). ` +
          `Hari harus berurutan naik satu per satu.`
      );
    }
    prevDay = dayVal;

    const temperature = parseLocaleNumber(raw[colMap.temperature], {
      fieldLabel: colMap.temperature,
      rowNumber,
    });
    const waterTable = parseLocaleNumber(raw[colMap.waterTable], {
      fieldLabel: colMap.waterTable,
      rowNumber,
    });
    const soilMoisture = parseLocaleNumber(raw[colMap.soilMoisture], {
      fieldLabel: colMap.soilMoisture,
      rowNumber,
    });
    const rainfall = parseLocaleNumber(raw[colMap.rainfall], {
      fieldLabel: colMap.rainfall,
      rowNumber,
    });

    if (temperature === null) missingDays.temperature.push(dayVal);
    if (waterTable === null) missingDays.waterTable.push(dayVal);
    if (soilMoisture === null) missingDays.soilMoisture.push(dayVal);
    if (rainfall === null) missingDays.rainfall.push(dayVal);

    rows.push({
      day: dayVal,
      temperature,
      waterTable,
      soilMoisture,
      rainfall,
    });
  }

  // Ensure each variable has at least 2 valid observations for interpolation
  for (const key of ['temperature', 'waterTable', 'soilMoisture', 'rainfall']) {
    const validCount = rows.length - missingDays[key].length;
    if (validCount < 2) {
      throw new Error(
        `Kolom ${REQUIRED_LABELS[key]} memiliki kurang dari 2 nilai yang terbaca sehingga tidak dapat diimputasi.`
      );
    }
  }

  const totalMissing =
    missingDays.temperature.length +
    missingDays.waterTable.length +
    missingDays.soilMoisture.length +
    missingDays.rainfall.length;

  return {
    rows,
    meta: {
      rowCount: rows.length,
      firstDay: rows[0].day,
      lastDay: rows[rows.length - 1].day,
      missingDays,
      totalMissing,
      rawColumns: colMap,
    },
  };
}
