import { useState } from 'react';
import Dashboard from './components/dashboard/Dashboard';
import { WorkersModule } from './modules/workers';
import CompanySettings from './modules/company/CompanySettings';
import { AppStoreProvider, useAppStore } from './state/appStore';

type View = 'dashboard' | 'workers' | 'settings';

const NavButton = ({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) => (
  <button
    type="button"
    className={`px-3 py-1.5 rounded-full text-sm border transition ${
      active ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
    }`}
    onClick={onClick}
  >
    {label}
  </button>
);

const LoadingScreen = () => (
  <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-4 text-gray-600">
    <img src="./logo.png" alt="Chronix logo" className="h-16 w-auto rounded-2xl shadow" />
    <p className="text-sm">Chargement des données locales…</p>
  </div>
);

const AppContent = () => {
  const [activeView, setActiveView] = useState<View>('dashboard');
  const {
    state: { ready },
  } = useAppStore();

  if (!ready) {
    return <LoadingScreen />;
  }

  const navItems: { id: View; label: string }[] = [
    { id: 'dashboard', label: 'Timesheets' },
    { id: 'workers', label: 'Ouvriers' },
    { id: 'settings', label: 'Paramètres' },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2">
          {navItems.map((item) => (
            <NavButton key={item.id} active={activeView === item.id} label={item.label} onClick={() => setActiveView(item.id)} />
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeView === 'dashboard' ? (
          <Dashboard
            onOpenWorkers={() => setActiveView('workers')}
            onOpenSettings={() => setActiveView('settings')}
          />
        ) : activeView === 'workers' ? (
          <WorkersModule onOpenCompanySettings={() => setActiveView('settings')} />
        ) : (
          <CompanySettings onBackToWorkers={() => setActiveView('workers')} />
        )}
      </main>
    </div>
  );
};

const App = () => (
  <AppStoreProvider>
    <AppContent />
  </AppStoreProvider>
);

export default App;
