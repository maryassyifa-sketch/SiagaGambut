import StatusCard from '../components/StatusCard.jsx';
import DayPicker from '../components/DayPicker.jsx';
import ActionCard from '../components/ActionCard.jsx';
import ForecastStrip from '../components/ForecastStrip.jsx';
import TrendChart from '../components/TrendChart.jsx';
import SensorHealth from '../components/SensorHealth.jsx';

export default function Today({
  imputedRows,
  meta,
  riskData,
  imputationEval,
  imputeMethod,
  selectedIndex,
  onSelectIndex,
  selectedRow,
  selectedRisk,
  selectedForecast,
  pfviDay = null,
  pfviRmse = null,
  datasetKey = 'sabangau',
}) {
  return (
    <div className="today-page">
      <StatusCard row={selectedRow} risk={selectedRisk} />

      <DayPicker
        riskItems={riskData?.items ?? []}
        counts={riskData?.counts}
        imputedRows={imputedRows}
        selectedIndex={selectedIndex}
        onSelectIndex={onSelectIndex}
      />

      <div className="status-main-grid">
        <div className="status-col-left">
          <ActionCard
            risk={selectedRisk}
            day={selectedRow?.day}
            datasetKey={datasetKey}
          />
          <ForecastStrip
            forecast={selectedForecast}
            currentWt={selectedRow?.waterTable ?? null}
          />
        </div>

        <div className="status-col-right">
          <TrendChart
            imputedRows={imputedRows}
            selectedIndex={selectedIndex}
            forecast={selectedForecast}
          />
          <SensorHealth
            row={selectedRow}
            meta={meta}
            imputeMethod={imputeMethod}
            imputationEval={imputationEval}
            pfviDay={pfviDay}
            pfviRmse={pfviRmse}
          />
        </div>
      </div>
    </div>
  );
}
