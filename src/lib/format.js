export function formatIdNumber(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const fixed = value.toFixed(decimals).replace('.', ',');
  return fixed.replace('-', '−');
}

export function formatWaterTable(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${formatIdNumber(value, decimals)} m`;
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${formatIdNumber(value, decimals)}%`;
}

export function formatMm(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${formatIdNumber(value, decimals)} mm`;
}

export function formatTemp(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return `${formatIdNumber(value, decimals)} °C`;
}
