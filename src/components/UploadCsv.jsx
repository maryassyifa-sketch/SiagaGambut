import { useRef } from 'react';
import { parseCsv } from '../lib/parseCsv.js';

/**
 * Compact inline CSV uploader button (processed strictly locally in browser).
 */
export default function UploadCsv({
  isCustomDataset,
  onUploadSuccess,
  onResetToSabangau,
  onStatusChange,
}) {
  const inputRef = useRef(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    onStatusChange?.({ type: null, message: null });

    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      onUploadSuccess(parsed, file.name);
      onStatusChange?.({
        type: 'ok',
        message: `Memuat "${file.name}" (${parsed.meta.rowCount} hari, ${parsed.meta.totalMissing} sel kosong) secara lokal di peramban.`,
      });
    } catch (err) {
      onStatusChange?.({
        type: 'err',
        message: err.message || 'File CSV tidak valid.',
      });
    } finally {
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="sr-only"
        id="csv-upload-input"
        data-testid="csv-upload-input"
      />
      <label htmlFor="csv-upload-input" className="btn btn-sm">
        + Unggah CSV
      </label>
      {isCustomDataset && (
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            onStatusChange?.({ type: null, message: null });
            onResetToSabangau();
          }}
        >
          Kembali ke Sabangau
        </button>
      )}
    </>
  );
}
