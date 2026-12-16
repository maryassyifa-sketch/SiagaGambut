import { useMemo } from 'react';
import { imputeDataset } from '../lib/impute.js';
import { evaluateImputation } from '../lib/evaluate.js';
import { backtestForecasts, buildDayForecast } from '../lib/forecast.js';
import { classifyDataset } from '../lib/classify.js';
import { computePfvi } from '../lib/pfvi.js';

/**
 * Wires the entire pure-function data pipeline:
 * rawRows -> impute -> evaluate -> backtest -> classify -> pfvi -> selected-day forecast
 */
export function usePeatData(parsedDataset, imputeMethod, selectedDayIndex) {
  const rawRows = parsedDataset?.rows ?? [];

  const imputedRows = useMemo(() => {
    if (!rawRows.length) return [];
    return imputeDataset(rawRows, imputeMethod);
  }, [rawRows, imputeMethod]);

  const imputationEval = useMemo(() => {
    if (!rawRows.length) return null;
    return evaluateImputation(rawRows);
  }, [rawRows]);

  const forecastBacktest = useMemo(() => {
    if (!imputedRows.length) return null;
    return backtestForecasts(imputedRows.map((r) => r.waterTable));
  }, [imputedRows]);

  const riskData = useMemo(() => {
    if (!imputedRows.length) return null;
    return classifyDataset(imputedRows);
  }, [imputedRows]);

  const pfviResult = useMemo(() => {
    if (!imputedRows.length) return null;
    return computePfvi(imputedRows);
  }, [imputedRows]);

  const safeIndex = useMemo(() => {
    if (!imputedRows.length) return 0;
    return Math.max(0, Math.min(selectedDayIndex, imputedRows.length - 1));
  }, [imputedRows.length, selectedDayIndex]);

  const selectedForecast = useMemo(() => {
    if (!imputedRows.length || !forecastBacktest) return [];
    return buildDayForecast(imputedRows, safeIndex, forecastBacktest);
  }, [imputedRows, safeIndex, forecastBacktest]);

  const selectedRow = imputedRows[safeIndex] ?? null;
  const selectedRisk = riskData?.items?.[safeIndex] ?? null;
  const selectedPfvi = pfviResult?.items?.[safeIndex] ?? null;

  return {
    rawRows,
    meta: parsedDataset?.meta ?? null,
    imputedRows,
    imputationEval,
    forecastBacktest,
    riskData,
    pfviResult,
    safeIndex,
    selectedRow,
    selectedRisk,
    selectedPfvi,
    selectedForecast,
  };
}
