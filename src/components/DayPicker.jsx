import { useRef } from 'react';
import { RISK_CLASSES } from '../config.js';

/**
 * Signature Risk History Ribbon (Section 12).
 * Renders one thin vertical stripe per day colored by its risk class.
 * Supports pointer/touch scrubbing, clicking, keyboard arrows, and quick day select.
 */
export default function DayPicker({
  riskItems,
  counts,
  imputedRows,
  selectedIndex,
  onSelectIndex,
}) {
  const trackRef = useRef(null);
  const draggingRef = useRef(false);

  if (!riskItems || riskItems.length === 0) return null;

  const total = riskItems.length;
  const current = riskItems[selectedIndex] ?? riskItems[total - 1];
  const firstDay = riskItems[0].day;
  const lastDay = riskItems[total - 1].day;
  const thumbPct = total > 1 ? (selectedIndex / (total - 1)) * 100 : 100;

  function pickIndexFromClientX(clientX) {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (total - 1));
    onSelectIndex(idx);
  }

  function handlePointerDown(e) {
    draggingRef.current = true;
    if (e.currentTarget.setPointerCapture) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    pickIndexFromClientX(e.clientX);
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return;
    pickIndexFromClientX(e.clientX);
  }

  function handlePointerUp(e) {
    draggingRef.current = false;
    if (e.currentTarget.releasePointerCapture && e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelectIndex(Math.max(0, selectedIndex - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelectIndex(Math.min(total - 1, selectedIndex + 1));
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      onSelectIndex(Math.max(0, selectedIndex - 10));
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      onSelectIndex(Math.min(total - 1, selectedIndex + 10));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelectIndex(total - 1);
    }
  }

  return (
    <section className="card ribbon-card" aria-label="Pita riwayat risiko">
      <div className="ribbon-header">
        <div>
          <h3 className="section-title">
            GARIS WAKTU &amp; RIWAYAT RISIKO ({total} HARI PENGAMATAN)
          </h3>
          <p className="ribbon-hint">
            Geser pita atau gunakan tombol panah keyboard untuk meninjau kondisi hari lain.
          </p>
        </div>

        <div className="ribbon-controls">
          <button
            type="button"
            className="icon-step-btn"
            onClick={() => onSelectIndex(Math.max(0, selectedIndex - 1))}
            disabled={selectedIndex <= 0}
            aria-label="Hari sebelumnya"
            title="Hari sebelumnya"
          >
            ‹
          </button>

          <label className="sr-only" htmlFor="day-jump-select">
            Pilih hari pengamatan
          </label>
          <select
            id="day-jump-select"
            className="day-select"
            value={selectedIndex}
            onChange={(e) => onSelectIndex(Number(e.target.value))}
          >
            {riskItems.map((item, idx) => (
              <option key={item.day} value={idx}>
                Hari ke-{item.day} ({item.label})
              </option>
            ))}
          </select>

          <button
            type="button"
            className="icon-step-btn"
            onClick={() => onSelectIndex(Math.min(total - 1, selectedIndex + 1))}
            disabled={selectedIndex >= total - 1}
            aria-label="Hari berikutnya"
            title="Hari berikutnya"
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="ribbon-track-wrap"
        role="slider"
        tabIndex={0}
        aria-label="Pita riwayat risiko harian"
        aria-valuemin={firstDay}
        aria-valuemax={lastDay}
        aria-valuenow={current.day}
        aria-valuetext={`Hari ke-${current.day}, risiko ${current.label}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        data-testid="risk-ribbon"
      >
        <div className="ribbon-stripes" aria-hidden="true">
          {riskItems.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            const hasImp = imputedRows?.[idx]?.hasAnyImputed;
            return (
              <span
                key={item.day}
                className={`ribbon-stripe ${isSelected ? 'is-selected' : ''} ${hasImp ? 'has-imputed' : ''}`}
                style={{ backgroundColor: item.color }}
                title={`Hari ke-${item.day}: ${item.label}`}
              />
            );
          })}
        </div>

        <div
          className="ribbon-thumb"
          style={{
            left: `${thumbPct}%`,
            borderColor: current.color,
          }}
          aria-hidden="true"
        />
      </div>

      <div className="ribbon-scale">
        <span className="num">Hari {firstDay}</span>
        <span className="ribbon-current-label num">
          Terpilih: Hari ke-{current.day} · <strong>{current.label}</strong>
        </span>
        <span className="num">Hari {lastDay}</span>
      </div>

      <div className="ribbon-legend" aria-label="Distribusi kelas risiko">
        {RISK_CLASSES.map((cls) => (
          <span key={cls.id} className="legend-item">
            <span
              className="legend-dot"
              style={{ backgroundColor: cls.color }}
              aria-hidden="true"
            />
            <span className="num">{counts?.[cls.id] ?? 0}</span> Hari {cls.label}
          </span>
        ))}
      </div>
    </section>
  );
}
