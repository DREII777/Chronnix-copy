import { useState } from 'react';
import { WorkerProfile } from '../types';
import { computeCompliance, formatPercent, getDocumentState, getBceStatus } from '../utils';
import IdentityTab from './tabs/IdentityTab';
import DocumentsTab from './tabs/DocumentsTab';
import TeamsTab from './tabs/TeamsTab';
import CostsTab from './tabs/CostsTab';
import { useAppStore } from '../../../state/appStore';

interface WorkerProfileDrawerProps {
  worker: WorkerProfile;
  onOpenCompanySettings: () => void;
}

const tabs = [
  { id: 'identity', label: 'Identité & Contact' },
  { id: 'documents', label: 'Documents' },
  { id: 'teams', label: 'Équipes & rôles' },
  { id: 'costs', label: 'Coûts & export' },
] as const;

type TabId = (typeof tabs)[number]['id'];

const WorkerProfileDrawer = ({ worker, onOpenCompanySettings }: WorkerProfileDrawerProps) => {
  const {
    state: { company },
  } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('identity');
  const compliance = computeCompliance(worker, company);
  const identityState = getDocumentState(worker.documents.identity);
  const vcaState = getDocumentState(worker.documents.vca);
  const bceStatus = getBceStatus(company);
  const hasExpired = identityState === 'expired' || vcaState === 'expired';
  const fullName = `${worker.firstName} ${worker.lastName}`.trim() || 'Ouvrier sans nom';

  return (
    <section className="bg-white border rounded-2xl shadow-sm">
      <header className="border-b px-6 py-4 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <h2 className="text-xl font-semibold text-gray-900">{fullName}</h2>
          <p className="text-sm text-gray-500">Dernière mise à jour : {new Date(worker.updatedAt).toLocaleDateString('fr-BE')}</p>
        </div>
        <div className="text-right">
          <span className="text-sm text-gray-500 block">Conformité</span>
          <span
            className={`text-lg font-semibold ${
              compliance.color === 'green'
                ? 'text-emerald-600'
                : compliance.color === 'orange'
                ? 'text-amber-600'
                : 'text-rose-600'
            }`}
          >
            {formatPercent(compliance.score)}
          </span>
        </div>
      </header>

      {hasExpired ? (
        <div className="bg-rose-50 text-rose-800 border-b border-rose-200 px-6 py-3 text-sm">
          Document expiré : mettez à jour les pièces d'identité ou VCA pour revenir en conformité.
        </div>
      ) : null}

      {bceStatus !== 'valid' ? (
        <div className="bg-amber-50 text-amber-800 border-b border-amber-200 px-6 py-3 text-sm">
          BCE non vérifiée. <button type="button" className="underline" onClick={onOpenCompanySettings}>Gérer dans Paramètres → Entreprise</button>
        </div>
      ) : null}

      <nav className="px-6 py-3 border-b flex gap-2 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-full text-sm border transition ${
              activeTab === tab.id ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="p-6">
        {activeTab === 'identity' && <IdentityTab worker={worker} />}
        {activeTab === 'documents' && <DocumentsTab worker={worker} onOpenCompanySettings={onOpenCompanySettings} />}
        {activeTab === 'teams' && <TeamsTab worker={worker} />}
        {activeTab === 'costs' && <CostsTab worker={worker} />}
      </div>
    </section>
  );
};

export default WorkerProfileDrawer;
