import { useState } from 'react';
import Dashboard from './components/dashboard/Dashboard';
import { WorkersModule } from './modules/workers';
import CompanySettings from './modules/company/CompanySettings';
import { AppStoreProvider } from './state/appStore';

const AppContent = () => {
  const [activeView, setActiveView] = useState<'dashboard' | 'workers' | 'settings'>('dashboard');

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`px-3 py-1.5 rounded-full text-sm border ${
              activeView === 'dashboard' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => setActiveView('dashboard')}
          >
            Timesheets
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-full text-sm border ${
              activeView === 'workers' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => setActiveView('workers')}
          >
            Ouvriers
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-full text-sm border ${
              activeView === 'settings' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => setActiveView('settings')}
          >
            Paramètres
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeView === 'dashboard' ? (
          <Dashboard />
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
