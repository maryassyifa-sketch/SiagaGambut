import { useEffect, useState } from 'react';

const STORAGE_KEY = 'siagagambut_checked_actions_v1';

function loadChecklistMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChecklistMap(map) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export default function ActionCard({ risk, day, datasetKey = 'sabangau' }) {
  const [checkedMap, setCheckedMap] = useState(() => loadChecklistMap());

  useEffect(() => {
    saveChecklistMap(checkedMap);
  }, [checkedMap]);

  if (!risk) return null;

  const dayBucketKey = `${datasetKey}:day-${day}:${risk.id}`;
  const checkedForDay = checkedMap[dayBucketKey] ?? {};
  const totalActions = risk.actions.length;
  const completedCount = risk.actions.filter((_, idx) => Boolean(checkedForDay[idx])).length;

  function toggleAction(idx) {
    setCheckedMap((prev) => {
      const current = prev[dayBucketKey] ?? {};
      return {
        ...prev,
        [dayBucketKey]: {
          ...current,
          [idx]: !current[idx],
        },
      };
    });
  }

  function clearChecklist() {
    setCheckedMap((prev) => {
      const next = { ...prev };
      delete next[dayBucketKey];
      return next;
    });
  }

  return (
    <section className="card action-card" aria-label="Daftar tindakan lapangan">
      <div className="section-head-row">
        <div>
          <h3 className="section-title">
            {risk.level >= 2 ? 'PROTOKOL TINDAKAN DARURAT' : 'PANDUAN TINDAKAN LAPANGAN'}
          </h3>
          <p className="section-sub">
            Hari ke-{day} · <strong className="num">{completedCount}</strong> dari{' '}
            <strong className="num">{totalActions}</strong> langkah dicentang (tersimpan di peramban)
          </p>
        </div>
        {completedCount > 0 && (
          <button type="button" className="text-btn" onClick={clearChecklist}>
            Reset
          </button>
        )}
      </div>

      <ul className="action-list">
        {risk.actions.map((action, idx) => {
          const isChecked = Boolean(checkedForDay[idx]);
          const inputId = `action-${day}-${idx}`;
          return (
            <li key={idx} className={`action-item ${isChecked ? 'is-done' : ''}`}>
              <label htmlFor={inputId} className="action-label">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleAction(idx)}
                  className="action-checkbox"
                />
                <span>{action}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
