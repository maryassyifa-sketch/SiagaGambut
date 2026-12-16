import StatusCard from '../components/StatusCard.jsx';
import DayPicker from '../components/DayPicker.jsx';
import ActionCard from '../components/ActionCard.jsx';
import TrendChart from '../components/TrendChart.jsx';
import SensorHealth from '../components/SensorHealth.jsx';

export default function Today({
  imputedRows,
  riskData,
  imputeMethod,
  selectedIndex,
  onSelectIndex,
  selectedRow,
  selectedRisk,
  selectedForecast,
  pfviDay = null,
  pfviRmse = null,
  datasetKey = 'Sabangau',
  onOpenMethod,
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

      <div className="status-workspace">
        <div className="workspace-left">
          <ActionCard
            risk={selectedRisk}
            day={selectedRow?.day}
            datasetKey={datasetKey}
          />
        </div>

        <div className="workspace-right">
          <TrendChart
            imputedRows={imputedRows}
            selectedIndex={selectedIndex}
            forecast={selectedForecast}
          />
        </div>
      </div>

      <SensorHealth
        row={selectedRow}
        imputeMethod={imputeMethod}
        pfviDay={pfviDay}
        pfviRmse={pfviRmse}
        onOpenMethod={onOpenMethod}
      />
    </div>
  );
}
