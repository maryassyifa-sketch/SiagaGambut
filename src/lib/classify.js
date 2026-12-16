import {
  ADDITIONAL_RULE,
  RISK_CLASSES,
  RISK_THRESHOLDS,
  SAFE_WATER_TABLE,
} from '../config.js';

/**
 * Base risk level purely from water table (m):
 *   >= -0.4          -> 0 (Rendah)
 *   -0.7 <= wt < -0.4 -> 1 (Sedang)
 *   -1.0 <= wt < -0.7 -> 2 (Tinggi)
 *   wt < -1.0        -> 3 (Ekstrem)
 */
export function getBaseRiskLevel(waterTable) {
  if (waterTable >= RISK_THRESHOLDS.RENDAH_MIN) return 0;
  if (waterTable >= RISK_THRESHOLDS.SEDANG_MIN) return 1;
  if (waterTable >= RISK_THRESHOLDS.TINGGI_MIN) return 2;
  return 3;
}

/**
 * Classify a single day using water table, soil moisture, and 7-day cumulative rainfall (mm).
 */
export function classifyDay({ waterTable, soilMoisture = null, rain7dMm = null }) {
  const baseLevel = getBaseRiskLevel(waterTable);
  const drySoil =
    soilMoisture !== null &&
    soilMoisture !== undefined &&
    soilMoisture < ADDITIONAL_RULE.SOIL_MOISTURE_MAX;
  const lowRain =
    rain7dMm !== null &&
    rain7dMm !== undefined &&
    rain7dMm < ADDITIONAL_RULE.RAIN_7D_MAX_MM;

  const additionalRuleTriggered = drySoil && lowRain;
  const upgraded = additionalRuleTriggered && baseLevel < 3;
  const finalLevel = upgraded ? baseLevel + 1 : baseLevel;

  const baseInfo = RISK_CLASSES[baseLevel];
  const info = RISK_CLASSES[finalLevel];

  const depthBelowSurface = waterTable < 0 ? Math.abs(waterTable) : 0;
  const excessBelowSafe =
    waterTable < SAFE_WATER_TABLE
      ? Math.abs(waterTable - SAFE_WATER_TABLE)
      : 0;

  let reason;
  if (waterTable >= SAFE_WATER_TABLE) {
    reason = `Muka air tanah (${waterTable.toFixed(2).replace('.', ',')} m) masih berada pada batas aman PP No. 57/2016 (≥ −0,40 m).`;
  } else {
    reason = `Muka air tanah berada ${depthBelowSurface.toFixed(2).replace('.', ',')} m di bawah permukaan (${excessBelowSafe.toFixed(2).replace('.', ',')} m melewati batas aman −0,40 m).`;
  }

  if (upgraded) {
    reason += ` Kelas dinaikkan satu tingkat dari ${baseInfo.label} ke ${info.label} karena kelembapan tanah < 45% (${soilMoisture.toFixed(1).replace('.', ',')}%) dan total hujan 7 hari < 5 mm (${rain7dMm.toFixed(1).replace('.', ',')} mm).`;
  } else if (additionalRuleTriggered && baseLevel === 3) {
    reason += ` Kondisi tanah sangat kering (SM < 45%) dan hujan 7 hari < 5 mm memperkuat status Ekstrem.`;
  }

  return {
    ...info,
    baseLevel,
    baseLabel: baseInfo.label,
    additionalRuleTriggered,
    upgraded,
    depthBelowSurface,
    excessBelowSafe,
    rain7dMm,
    reason,
  };
}

/**
 * Compute 7-day rolling rainfall sum (mm) up to and including index i.
 */
export function computeRain7dMm(imputedRows, index) {
  const start = Math.max(0, index - (ADDITIONAL_RULE.RAIN_WINDOW_DAYS - 1));
  let sum = 0;
  for (let i = start; i <= index; i += 1) {
    sum += imputedRows[i].rainfallMm ?? 0;
  }
  return sum;
}

/**
 * Classify every day in the imputed dataset strictly using data up to each day.
 */
export function classifyDataset(imputedRows) {
  const counts = {
    rendah: 0,
    sedang: 0,
    tinggi: 0,
    ekstrem: 0,
  };

  const items = imputedRows.map((row, idx) => {
    const rain7dMm = computeRain7dMm(imputedRows, idx);
    const risk = classifyDay({
      waterTable: row.waterTable,
      soilMoisture: row.soilMoisture,
      rain7dMm,
    });
    counts[risk.id] += 1;
    return {
      day: row.day,
      ...risk,
    };
  });

  return {
    items,
    counts,
  };
}
