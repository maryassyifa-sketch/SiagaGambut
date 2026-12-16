import { NavIcon } from './Icons.jsx';

export const TABS = [
  { id: 'status', label: 'Status' },
  { id: 'data', label: 'Data' },
  { id: 'uji', label: 'Uji' },
  { id: 'metode', label: 'Metode' },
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
