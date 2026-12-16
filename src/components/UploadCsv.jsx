import { useRef, useState } from 'react';
import { parseCsv } from '../lib/parseCsv.js';

export default function UploadCsv({
  isCustomDataset,
  datasetLabel,
  onUploadSuccess,
  onResetToSabangau,
}) {
  const inputRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      onUploadSuccess(parsed, file.name);
      setSuccessMsg(
        `Berhasil memuat "${file.name}" (${parsed.meta.rowCount} hari pengamatan, ${parsed.meta.totalMissing} sel kosong diimputasi lokal di peramban).`
      );
    } catch (err) {
      setErrorMsg(err.message || 'File CSV tidak valid.');
    } finally {
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <section className="card upload-card" aria-label="Unggah data CSV lokal">
      <div className="page-toolbar">
        <div>
          <h3 className="section-title">UNGGAH DATA CSV SENDIRI (DIPROSES LOKAL DI PERAMBAN)</h3>
          <p className="section-sub">
            File tidak dikirim ke server mana pun. Wajib memuat 5 kolom (<code>day-</code>,{' '}
            <code>Temperature</code>, <code>Water Table</code>, <code>Soil Moisture</code>,{' '}
            <code>Rainfall</code>), hari berurutan, dan minimal 30 baris.
          </p>
        </div>

        <div className="toolbar-controls">
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
            id="csv-upload-input"
            data-testid="csv-upload-input"
          />
          <label htmlFor="csv-upload-input" className="btn btn-primary">
            + Pilih File CSV
          </label>
          {isCustomDataset && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setErrorMsg(null);
                setSuccessMsg(null);
                onResetToSabangau();
              }}
              data-testid="reset-sabangau-btn"
            >
              Kembali ke data Sabangau
            </button>
          )}
        </div>
      </div>

      {isCustomDataset && (
        <div className="upload-status-info" style={{ marginTop: 10 }}>
          Dataset aktif saat ini: <strong>{datasetLabel}</strong>
        </div>
      )}

      {successMsg && (
        <div className="upload-alert upload-alert-ok" role="status" style={{ marginTop: 10 }}>
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="upload-alert upload-alert-err" role="alert" style={{ marginTop: 10 }}>
          <strong>Gagal memuat CSV:</strong> {errorMsg}
        </div>
      )}
    </section>
  );
}
