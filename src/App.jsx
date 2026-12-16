import { useEffect, useState } from 'react';
import { STUDENT_META } from './config.js';
import { parseCsv } from './lib/parseCsv.js';
import { buildExportCsv, downloadExportCsv } from './lib/exportCsv.js';
import { usePeatData } from './hooks/usePeatData.js';
import { BrandLogo, ThemeIcon } from './components/Icons.jsx';
import BottomNav, { TABS } from './components/BottomNav.jsx';
import UploadCsv from './components/UploadCsv.jsx';
import Today from './pages/Today.jsx';
import DataPage from './pages/DataPage.jsx';
import Lab from './pages/Lab.jsx';
import Method from './pages/Method.jsx';

export default function App() {
  const [defaultDataset, setDefaultDataset] = useState(null);
  const [activeDataset, setActiveDataset] = useState(null);
  const [datasetLabel, setDatasetLabel] = useState('Data Sabangau');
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
        if (!res.ok) throw new Error('Gagal memuat file public/data/sabangau.csv');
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
    setDatasetLabel('Data Sabangau');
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
        <div className="card">
          <h1>{STUDENT_META.appName}</h1>
          <p style={{ marginTop: 8 }}>{loadError}</p>
        </div>
      </main>
    );
  }

  if (!activeDataset || !data.selectedRow) {
    return (
      <main className="main-content">
        <div className="card">
          <h1>{STUDENT_META.appName}</h1>
          <p style={{ marginTop: 8 }}>Memuat data pengamatan gambut Sabangau...</p>
        </div>
      </main>
    );
  }

  return (
    <div className="app-frame">
      <header className="top-header">
        <div className="top-header-inner">
          <div className="top-row-main">
            <div className="brand-lockup">
              <BrandLogo size={38} />
              <div style={{ minWidth: 0 }}>
                <h1 className="brand-title">{STUDENT_META.appName}</h1>
                <p className="brand-subtitle">{STUDENT_META.subtitle}</p>
              </div>
            </div>

            <div className="meta-pill">
              {STUDENT_META.course} · NIM {STUDENT_META.nim} · {STUDENT_META.concept} ·{' '}
              {STUDENT_META.deadline}
            </div>

            <div className="header-right-group">
              <span className="mobile-day-pill">
                Hari ke-{data.selectedRow.day}
              </span>
              <span className="officer-pill">
                <span className="status-dot-live" aria-hidden="true" />
                Petugas Lapangan · Aktif
              </span>
              <button
                type="button"
                className="theme-btn"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={darkMode ? 'Beralih ke mode terang' : 'Beralih ke mode malam'}
                title={darkMode ? 'Mode Terang' : 'Mode Malam (Patroli)'}
                data-testid="theme-toggle"
              >
                <ThemeIcon dark={darkMode} size={18} />
                <span className="theme-btn-text">
                  {darkMode ? 'Terang' : 'Malam'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="desktop-subbar">
          <div className="desktop-subbar-inner">
            <div className="subbar-context">
              <span className="subbar-heading">Dashboard Petugas Lapangan</span>
              <span className="dataset-tag num">
                {datasetLabel} · {data.imputedRows.length} hari
              </span>
            </div>

            <nav className="desktop-tabs" aria-label="Navigasi utama">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`desktop-tab-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    data-tab={tab.id}
                  >
                    {tab.desktopLabel}
                  </button>
                );
              })}
            </nav>

            <div className="subbar-actions">
              <button
                type="button"
                className="btn btn-compact"
                onClick={() => setActiveTab('data')}
              >
                + Unggah Data
              </button>
              <button
                type="button"
                className="btn btn-primary btn-compact"
                onClick={handleExportCsv}
                data-testid="header-export-btn"
              >
                Ekspor CSV
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main-content">
        {isCustomDataset && (
          <div className="custom-banner">
            <span>
              Sedang memakai file unggahan lokal: <strong>{datasetLabel}</strong> (
              {data.imputedRows.length} hari)
            </span>
            <button
              type="button"
              className="btn btn-compact"
              onClick={handleResetToSabangau}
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
            uploadSlot={
              <UploadCsv
                isCustomDataset={isCustomDataset}
                datasetLabel={datasetLabel}
                onUploadSuccess={handleUploadSuccess}
                onResetToSabangau={handleResetToSabangau}
              />
            }
            exportButton={
              <button
                type="button"
                className="btn btn-primary btn-compact"
                onClick={handleExportCsv}
                data-testid="data-export-btn"
              >
                Ekspor CSV
              </button>
            }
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

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}
