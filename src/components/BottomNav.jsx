import { NavIcon } from './Icons.jsx';

export const TABS = [
  { id: 'status', label: 'Status', desktopLabel: 'Status' },
  { id: 'data', label: 'Data', desktopLabel: 'Data Lapangan' },
  { id: 'uji', label: 'Uji', desktopLabel: 'Evaluasi Model' },
  { id: 'metode', label: 'Metode', desktopLabel: 'Metodologi' },
];

export default function BottomNav({ activeTab, onChangeTab }) {
  return (
    <nav className="bottom-nav" aria-label="Navigasi utama ponsel">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`bottom-nav-btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onChangeTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            data-tab={tab.id}
          >
            <NavIcon tab={tab.id} size={20} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
