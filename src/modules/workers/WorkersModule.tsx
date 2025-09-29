import { useMemo, useState } from 'react';
import WorkerList from './components/WorkerList';
import WorkerProfileDrawer from './components/WorkerProfileDrawer';
import ToastStack from './components/ToastStack';
import GlobalExportView from './components/GlobalExportView';
import { computeCompliance, getBceStatus, randomId } from './utils';
import { useAppStore } from '../../state/appStore';
import { WorkerRecord, WorkerDocumentRecord } from '../../data/types';
import { WorkerProfile } from './types';

interface WorkersModuleProps {
  onOpenCompanySettings: () => void;
}

const mapDocuments = (documents: WorkerDocumentRecord[] | undefined): WorkerProfile['documents'] => {
  const docByKind = (kind: 'identity' | 'vca') => documents?.find((doc) => doc.kind === kind) ?? null;
  return {
    identity: docByKind('identity'),
    vca: docByKind('vca'),
  };
};

const mapWorkerToProfile = (worker: WorkerRecord, docs: WorkerDocumentRecord[] | undefined): WorkerProfile => ({
  ...worker,
  documents: mapDocuments(docs),
});

const WorkersModule = ({ onOpenCompanySettings }: WorkersModuleProps) => {
  const {
    state: { workers, teams, company, filters, selectedWorkerId, documents },
    actions: { setFilters, createWorker, setSelectedWorkerId },
  } = useAppStore();

  const [moduleView, setModuleView] = useState<'list' | 'export'>('list');
  const { search, teamId, bce } = filters;

  const workerProfiles = useMemo(
    () => workers.map((worker) => mapWorkerToProfile(worker, documents[worker.id])),
    [workers, documents],
  );

  const selectedWorker = useMemo(
    () => workerProfiles.find((worker) => worker.id === selectedWorkerId) ?? null,
    [workerProfiles, selectedWorkerId],
  );

  const bceStatus = getBceStatus(company);

  const filteredWorkers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return workerProfiles.filter((worker) => {
      const compliance = computeCompliance(worker, company);
      if (bce === 'missing' && compliance.bceStatus === 'valid') {
        return false;
      }
      if (teamId !== 'all' && !worker.teamAssignments.some((assignment) => assignment.teamId === teamId)) {
        return false;
      }
      if (!term) {
        return true;
      }
      const fullName = `${worker.firstName} ${worker.lastName}`.toLowerCase();
      return (
        fullName.includes(term) ||
        worker.email.toLowerCase().includes(term) ||
        worker.nationalId.toLowerCase().includes(term)
      );
    });
  }, [workerProfiles, search, teamId, bce, company]);

  const handleCreateWorker = () => {
    setModuleView('list');
    const now = new Date().toISOString();
    const blankWorker: WorkerRecord = {
      id: `worker-${randomId()}`,
      firstName: '',
      lastName: '',
      email: '',
      nationalId: '',
      status: null,
      vatNumber: '',
      hourlyRate: null,
      chargesType: 'amount',
      chargesValue: null,
      includeInExport: true,
      teamAssignments: [],
      hoursByMonth: {},
      createdAt: now,
      updatedAt: now,
    };
    void createWorker(blankWorker);
  };

  return (
    <div className="space-y-6">
      <header className="bg-white border rounded-2xl shadow-sm p-6 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[240px]">
          <h1 className="text-2xl font-semibold text-gray-900">Ouvriers & profils</h1>
          <p className="text-sm text-gray-500">
            Suivez les documents, la conformité et les coûts de chaque ouvrier.
          </p>
        </div>
        <button type="button" className="btn" onClick={onOpenCompanySettings}>
          Paramètres → Entreprise
        </button>
        <button type="button" className="btn btn-primary" onClick={handleCreateWorker}>
          Créer un ouvrier
        </button>
      </header>

      <nav className="bg-white border rounded-2xl shadow-sm p-2 flex gap-2">
        <button
          type="button"
          className={`px-3 py-1.5 rounded-full text-sm border ${
            moduleView === 'list' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
          onClick={() => setModuleView('list')}
        >
          Liste & profils
        </button>
        <button
          type="button"
          className={`px-3 py-1.5 rounded-full text-sm border ${
            moduleView === 'export' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
          onClick={() => setModuleView('export')}
        >
          Export mensuel
        </button>
      </nav>

      {moduleView === 'list' ? (
        <>
          <section className="bg-white border rounded-2xl shadow-sm p-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <input
                type="search"
                value={search}
                onChange={(event) => setFilters({ search: event.target.value })}
                placeholder="Rechercher un nom, email ou numéro national"
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="team-filter" className="text-sm text-gray-600">
                Équipe
              </label>
              <select
                id="team-filter"
                value={teamId}
                onChange={(event) => setFilters({ teamId: event.target.value as typeof teamId })}
                className="px-3 py-2 border rounded-xl text-sm"
              >
                <option value="all">Toutes</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="bce-filter" className="text-sm text-gray-600">
                BCE
              </label>
              <select
                id="bce-filter"
                value={bce}
                onChange={(event) => setFilters({ bce: event.target.value as typeof bce })}
                className="px-3 py-2 border rounded-xl text-sm"
              >
                <option value="all">Toutes</option>
                <option value="missing">BCE non vérifiée</option>
              </select>
            </div>
          </section>

          <div className="space-y-3">
            {bceStatus !== 'valid' ? (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3 text-sm">
                L’extrait BCE global n’est pas vérifié. Ajoutez-le dans « Paramètres → Entreprise » pour repasser en conformité.
              </div>
            ) : null}

            <WorkerList
              workers={filteredWorkers}
              company={company}
              selectedId={selectedWorkerId}
              onSelect={setSelectedWorkerId}
              onOpenCompanySettings={onOpenCompanySettings}
            />
          </div>

          {selectedWorker ? (
            <WorkerProfileDrawer worker={selectedWorker} onOpenCompanySettings={onOpenCompanySettings} />
          ) : null}
        </>
      ) : (
        <GlobalExportView />
      )}

      <ToastStack />
    </div>
  );
};

export default WorkersModule;
