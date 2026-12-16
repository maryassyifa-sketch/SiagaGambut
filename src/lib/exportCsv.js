function csvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function fmtNum(val, decimals = 6) {
  if (val === null || val === undefined || !Number.isFinite(val)) return '';
  return Number(val.toFixed(decimals));
}

/**
 * Build export CSV string containing:
 * day, original raw values, imputed values, imputation flags, risk class, and PFVI.
 */
export function buildExportCsv(imputedRows, riskData, pfviResult) {
  const headers = [
    'day',
    'raw_temperature',
    'raw_water_table',
    'raw_soil_moisture',
    'raw_rainfall',
    'imputed_temperature',
    'imputed_water_table',
    'imputed_soil_moisture',
    'imputed_rainfall_raw',
    'imputed_rainfall_mm',
    'is_imputed_temperature',
    'is_imputed_water_table',
    'is_imputed_soil_moisture',
    'is_imputed_rainfall',
    'risk_class',
    'risk_upgraded',
    'pfvi_value',
    'pfvi_class',
  ];

  const lines = [headers.join(',')];

  for (let i = 0; i < imputedRows.length; i += 1) {
    const row = imputedRows[i];
    const risk = riskData?.items?.[i];
    const pfvi = pfviResult?.items?.[i];

    const record = [
      row.day,
      fmtNum(row.raw.temperature, 4),
      fmtNum(row.raw.waterTable, 6),
      fmtNum(row.raw.soilMoisture, 6),
      fmtNum(row.raw.rainfall, 8),
      fmtNum(row.temperature, 4),
      fmtNum(row.waterTable, 6),
      fmtNum(row.soilMoisture, 6),
      fmtNum(row.rainfall, 8),
      fmtNum(row.rainfallMm, 4),
      row.isImputed.temperature ? 'true' : 'false',
      row.isImputed.waterTable ? 'true' : 'false',
      row.isImputed.soilMoisture ? 'true' : 'false',
      row.isImputed.rainfall ? 'true' : 'false',
      risk?.label ?? '',
      risk?.upgraded ? 'true' : 'false',
      pfvi ? fmtNum(pfvi.value, 2) : '',
      pfvi?.label ?? '',
    ];

    lines.push(record.map(csvCell).join(','));
  }

  return lines.join('\r\n');
}

export function downloadExportCsv(csvText, filename = 'siagagambut-hasil.csv') {
  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
