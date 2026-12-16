import { useEffect, useState } from 'react';
import { STUDENT_META } from './config.js';
import { parseCsv } from './lib/parseCsv.js';
import { buildExportCsv, downloadExportCsv } from './lib/exportCsv.js';
import { usePeatData } from './hooks/usePeatData.js';
import { BrandLogo, ThemeIcon } from './components/Icons.jsx';
import BottomNav, { TABS } from './components/BottomNav.jsx';
import Today from './pages/Today.jsx';
import DataPage from './pages/DataPage.jsx';
import Lab from './pages/Lab.jsx';
import Method from './pages/Method.jsx';

export default function App() {
  const [defaultDataset, setDefaultDataset] = useState(null);
  const [activeDataset, setActiveDataset] = useState(null);
  const [datasetLabel, setDatasetLabel] = useState('Sabangau');
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [imputeMethod, setImputeMethod] = useState('linear');
  const [selectedDayIndex, setSelectedDayIndex] = useState(191);
  const [activeTab, setActiveTab] = useState('status');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      darkMode ? 'dark' : 'light'
    );
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;
    fetch('/data/sabangau.csv')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat public/data/sabangau.csv');
        return res.text();
      })
      .then((text) => {
        if (!mounted) return;
        const parsed = parseCsv(text);
        setDefaultDataset(parsed);
        setActiveDataset(parsed);
        setSelectedDayIndex(parsed.rows.length - 1);
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError(err.message);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const data = usePeatData(activeDataset, imputeMethod, selectedDayIndex);

  function handleInspectDay(dayNumber) {
    const idx = data.imputedRows.findIndex((r) => r.day === dayNumber);
    if (idx !== -1) {
      setSelectedDayIndex(idx);
      setActiveTab('status');
    }
  }

  function handleUploadSuccess(parsed, fileName) {
    setActiveDataset(parsed);
    setDatasetLabel(fileName);
    setIsCustomDataset(true);
    setSelectedDayIndex(parsed.rows.length - 1);
  }

  function handleResetToSabangau() {
    if (!defaultDataset) return;
    setActiveDataset(defaultDataset);
    setDatasetLabel('Sabangau');
    setIsCustomDataset(false);
    setSelectedDayIndex(defaultDataset.rows.length - 1);
  }

  function handleExportCsv() {
    if (!data.imputedRows.length) return;
    const csvText = buildExportCsv(data.imputedRows, data.riskData, data.pfviResult);
    const slug = isCustomDataset
      ? datasetLabel.replace(/\.csv$/i, '').replace(/[^a-z0-9_-]/gi, '_')
      : 'sabangau';
    downloadExportCsv(csvText, `siagagambut-${slug}-${imputeMethod}.csv`);
  }

  if (loadError) {
    return (
      <main className="main-content">
        <div className="panel">
          <h1>{STUDENT_META.appName}</h1>
          <p style={{ marginTop: 8 }}>{loadError}</p>
        </div>
      </main>
    );
  }

  if (!activeDataset || !data.selectedRow) {
    return (
      <main className="main-content">
        <div className="panel">
          <h1>{STUDENT_META.appName}</h1>
          <p style={{ marginTop: 8 }}>Memuat data Sabangau...</p>
        </div>
      </main>
    );
  }

  return (
    <div className="app-frame">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand-lockup">
            <BrandLogo size={32} />
            <div className="brand-text">
              <h1 className="brand-title">{STUDENT_META.appName}</h1>
              <span className="brand-loc">· {datasetLabel}</span>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Navigasi utama">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`desktop-nav-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  data-tab={tab.id}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="top-actions">
            <span className="mobile-day-tag">H-{data.selectedRow.day}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Mode terang' : 'Mode malam'}
              title={darkMode ? 'Mode terang' : 'Mode malam'}
              data-testid="theme-toggle"
            >
              <ThemeIcon dark={darkMode} size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {isCustomDataset && (
          <div className="custom-banner">
            <span>
              Data aktif: <strong>{datasetLabel}</strong> ({data.imputedRows.length} hari)
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleResetToSabangau}
              data-testid="reset-sabangau-btn"
            >
              Kembali ke data Sabangau
            </button>
          </div>
        )}

        {activeTab === 'status' && (
          <Today
            imputedRows={data.imputedRows}
            meta={data.meta}
            riskData={data.riskData}
            imputationEval={data.imputationEval}
            imputeMethod={imputeMethod}
            selectedIndex={data.safeIndex}
            onSelectIndex={setSelectedDayIndex}
            selectedRow={data.selectedRow}
            selectedRisk={data.selectedRisk}
            selectedForecast={data.selectedForecast}
            pfviDay={data.selectedPfvi}
            pfviRmse={data.pfviResult?.calibration?.rmse ?? null}
            datasetKey={datasetLabel}
            onOpenMethod={() => setActiveTab('metode')}
          />
        )}

        {activeTab === 'data' && (
          <DataPage
            rawRows={data.rawRows}
            imputedRows={data.imputedRows}
            meta={data.meta}
            riskData={data.riskData}
            pfviResult={data.pfviResult}
            imputeMethod={imputeMethod}
            onChangeImputeMethod={setImputeMethod}
            selectedDay={data.selectedRow.day}
            onInspectDay={handleInspectDay}
            isCustomDataset={isCustomDataset}
            onUploadSuccess={handleUploadSuccess}
            onResetToSabangau={handleResetToSabangau}
            onExportCsv={handleExportCsv}
          />
        )}

        {activeTab === 'uji' && (
          <Lab
            imputationEval={data.imputationEval}
            forecastBacktest={data.forecastBacktest}
            imputeMethod={imputeMethod}
            onChangeImputeMethod={setImputeMethod}
            pfviResult={data.pfviResult}
          />
        )}

        {activeTab === 'metode' && <Method />}
      </main>

      <footer className="app-footer">
        <span>
          {STUDENT_META.appName} · {STUDENT_META.location}
        </span>
        <span>
          {STUDENT_META.course} · NIM {STUDENT_META.nim}
        </span>
      </footer>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}
