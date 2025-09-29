import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LocalProvider } from '../data/providers/LocalProvider';
import { DataProvider } from '../data/providers/DataProvider';
import {
  CompanySettingsRecord,
  DateRange,
  ProjectRecord,
  ProjectWorkerRecord,
  TeamRecord,
  TimeEntryRecord,
  WorkerDocumentRecord,
  WorkerRecord,
} from '../data/types';

interface WorkersFilters {
  search: string;
  teamId: string | 'all';
  bce: 'all' | 'missing';
}

interface AppState {
  ready: boolean;
  workers: WorkerRecord[];
  teams: TeamRecord[];
  projects: ProjectRecord[];
  projectWorkers: ProjectWorkerRecord[];
  timeEntries: TimeEntryRecord[];
  company: CompanySettingsRecord;
  documents: Record<string, WorkerDocumentRecord[]>;
  exportMonth: string;
  filters: WorkersFilters;
  selectedWorkerId: string | null;
  toasts: ToastMessage[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

interface AppActions {
  hydrateFromLocal: () => Promise<void>;
  persistOnChange: () => void;
  setFilters: (filters: Partial<WorkersFilters>) => void;
  setExportMonth: (month: string) => void;
  setSelectedWorkerId: (id: string | null) => void;
  showToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  createWorker: (worker: WorkerRecord) => Promise<WorkerRecord>;
  updateWorker: (id: string, patch: Partial<WorkerRecord>) => Promise<WorkerRecord>;
  deleteWorker: (id: string) => Promise<void>;
  createTeam: (team: TeamRecord) => Promise<TeamRecord>;
  assignWorkerToTeam: (workerId: string, teamId: string, role?: string) => Promise<void>;
  removeWorkerFromTeam: (workerId: string, teamId: string) => Promise<void>;
  toggleIncludeInExport: (workerId: string, include: boolean) => Promise<void>;
  setWorkerHours: (workerId: string, month: string, hours: number) => Promise<void>;
  createProject: (project: ProjectRecord) => Promise<ProjectRecord>;
  updateProject: (id: string, patch: Partial<ProjectRecord>) => Promise<ProjectRecord>;
  deleteProject: (id: string) => Promise<void>;
  assignWorkerToProject: (projectId: string, workerId: string) => Promise<void>;
  removeWorkerFromProject: (projectId: string, workerId: string) => Promise<void>;
  saveTimesheet: (entry: TimeEntryRecord) => Promise<TimeEntryRecord>;
  deleteTimesheet: (entryId: string) => Promise<void>;
  getTimesheetsInRange: (range: DateRange) => TimeEntryRecord[];
  saveCompanySettings: (patch: Partial<CompanySettingsRecord>) => Promise<CompanySettingsRecord>;
  saveDocument: (workerId: string, document: WorkerDocumentRecord) => Promise<WorkerDocumentRecord>;
  deleteDocument: (workerId: string, documentId: string) => Promise<void>;
}

const DEFAULT_FILTERS: WorkersFilters = {
  search: '',
  teamId: 'all',
  bce: 'all',
};

const EXPORT_MONTH_KEY = 'chronnix.exportMonth';
const FILTERS_KEY = 'chronnix.workerFilters';

const AppStoreContext = createContext<{ state: AppState; actions: AppActions } | undefined>(undefined);

const loadStoredFilters = (): WorkersFilters => {
  if (typeof window === 'undefined') {
    return DEFAULT_FILTERS;
  }
  const stored = window.localStorage.getItem(FILTERS_KEY);
  if (!stored) {
    return DEFAULT_FILTERS;
  }
  try {
    const parsed = JSON.parse(stored) as WorkersFilters;
    return { ...DEFAULT_FILTERS, ...parsed };
  } catch (error) {
    console.warn('Failed to parse stored filters', error);
    return DEFAULT_FILTERS;
  }
};

const loadStoredExportMonth = (fallback: string): string => {
  if (typeof window === 'undefined') {
    return fallback;
  }
  return window.localStorage.getItem(EXPORT_MONTH_KEY) || fallback;
};

const getDefaultMonth = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const AppStoreProvider = ({ children, provider = new LocalProvider() }: { children: React.ReactNode; provider?: DataProvider }) => {
  const [state, setState] = useState<AppState>(() => ({
    ready: false,
    workers: [],
    teams: [],
    projects: [],
    projectWorkers: [],
    timeEntries: [],
    company: { bceGlobal: null },
    documents: {},
    exportMonth: loadStoredExportMonth(getDefaultMonth()),
    filters: loadStoredFilters(),
    selectedWorkerId: null,
    toasts: [],
  }));

  const persistTimer = useRef<number | null>(null);

  const hydrateFromLocal = useCallback(async () => {
    const [workers, teams, projects, projectWorkers, company] = await Promise.all([
      provider.getWorkers(),
      provider.getTeams(),
      provider.getProjects(),
      provider.getProjectAssignments(),
      provider.getCompanySettings(),
    ]);

    const entries = await provider.getTimesheets({ from: '1970-01-01', to: '9999-12-31' });
    const documentEntries = await Promise.all(
      workers.map(async (worker) => {
        const docs = await provider.getDocuments(worker.id);
        return [worker.id, docs] as const;
      }),
    );
    const documents = Object.fromEntries(documentEntries);

    setState((prev) => ({
      ...prev,
      ready: true,
      workers,
      teams,
      projects,
      projectWorkers,
      timeEntries: entries,
      company,
      documents,
      selectedWorkerId: prev.selectedWorkerId ?? (workers[0]?.id ?? null),
    }));
  }, [provider]);

  const schedulePersist = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (persistTimer.current) {
      window.clearTimeout(persistTimer.current);
    }
    persistTimer.current = window.setTimeout(() => {
      try {
        window.localStorage.setItem(EXPORT_MONTH_KEY, state.exportMonth);
        window.localStorage.setItem(FILTERS_KEY, JSON.stringify(state.filters));
      } catch (error) {
        console.warn('Failed to persist preferences', error);
      }
    }, 300);
  }, [state.exportMonth, state.filters]);

  const persistOnChange = useCallback(() => {
    schedulePersist();
  }, [schedulePersist]);

  const setFilters = useCallback((filters: Partial<WorkersFilters>) => {
    setState((prev) => ({ ...prev, filters: { ...prev.filters, ...filters } }));
    persistOnChange();
  }, [persistOnChange]);

  const setExportMonth = useCallback((month: string) => {
    setState((prev) => ({ ...prev, exportMonth: month || prev.exportMonth }));
    persistOnChange();
  }, [persistOnChange]);

  const setSelectedWorkerId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, selectedWorkerId: id }));
    persistOnChange();
  }, [persistOnChange]);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    setState((prev) => ({
      ...prev,
      toasts: [...prev.toasts, { id: `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, type, message }],
    }));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setState((prev) => ({ ...prev, toasts: prev.toasts.filter((toast) => toast.id !== id) }));
  }, []);

  const createWorker = useCallback(
    async (worker: WorkerRecord) => {
      const created = await provider.createWorker(worker);
      setState((prev) => ({
        ...prev,
        workers: [created, ...prev.workers],
        documents: {
          ...prev.documents,
          [created.id]: prev.documents[created.id] ?? [],
        },
      }));
      setSelectedWorkerId(created.id);
      return created;
    },
    [provider, setSelectedWorkerId],
  );

  const updateWorker = useCallback(
    async (id: string, patch: Partial<WorkerRecord>) => {
      const updated = await provider.updateWorker(id, patch);
      setState((prev) => ({
        ...prev,
        workers: prev.workers.map((worker) => (worker.id === id ? updated : worker)),
      }));
      return updated;
    },
    [provider],
  );

  const deleteWorker = useCallback(
    async (id: string) => {
      await provider.deleteWorker(id);
      const nextSelected =
        state.selectedWorkerId === id
          ? state.workers.find((worker) => worker.id !== id)?.id ?? null
          : state.selectedWorkerId;
      setSelectedWorkerId(nextSelected);
      setState((prev) => {
        const { [id]: _removed, ...rest } = prev.documents;
        return {
          ...prev,
          workers: prev.workers.filter((worker) => worker.id !== id),
          projectWorkers: prev.projectWorkers.filter((assignment) => assignment.workerId !== id),
          timeEntries: prev.timeEntries.filter((entry) => entry.workerId !== id),
          documents: rest,
        };
      });
    },
    [provider, setSelectedWorkerId, state.selectedWorkerId, state.workers],
  );

  const createTeam = useCallback(
    async (team: TeamRecord) => {
      const created = await provider.createTeam(team);
      setState((prev) => ({ ...prev, teams: [created, ...prev.teams] }));
      return created;
    },
    [provider],
  );

  const assignWorkerToTeam = useCallback(
    async (workerId: string, teamId: string, role = '') => {
      await provider.assignWorkerToTeam(workerId, teamId, role);
      setState((prev) => ({
        ...prev,
        workers: prev.workers.map((worker) => {
          if (worker.id !== workerId) {
            return worker;
          }
          const existing = worker.teamAssignments.find((assignment) => assignment.teamId === teamId);
          const assignments = existing
            ? worker.teamAssignments.map((assignment) =>
                assignment.teamId === teamId ? { teamId, role } : assignment,
              )
            : [...worker.teamAssignments, { teamId, role }];
          return { ...worker, teamAssignments: assignments };
        }),
      }));
    },
    [provider],
  );

  const removeWorkerFromTeam = useCallback(
    async (workerId: string, teamId: string) => {
      await provider.removeWorkerFromTeam(workerId, teamId);
      setState((prev) => ({
        ...prev,
        workers: prev.workers.map((worker) =>
          worker.id === workerId
            ? {
                ...worker,
                teamAssignments: worker.teamAssignments.filter((assignment) => assignment.teamId !== teamId),
              }
            : worker,
        ),
      }));
    },
    [provider],
  );

  const toggleIncludeInExport = useCallback(
    async (workerId: string, include: boolean) => {
      await provider.updateWorker(workerId, { includeInExport: include });
      setState((prev) => ({
        ...prev,
        workers: prev.workers.map((worker) =>
          worker.id === workerId ? { ...worker, includeInExport: include } : worker,
        ),
      }));
    },
    [provider],
  );

  const setWorkerHours = useCallback(
    async (workerId: string, month: string, hours: number) => {
      const worker = state.workers.find((item) => item.id === workerId);
      const hoursByMonth = { ...(worker?.hoursByMonth ?? {}), [month]: hours };
      await provider.updateWorker(workerId, { hoursByMonth });
      setState((prev) => ({
        ...prev,
        workers: prev.workers.map((item) =>
          item.id === workerId ? { ...item, hoursByMonth } : item,
        ),
      }));
    },
    [provider, state.workers],
  );

  const createProject = useCallback(
    async (project: ProjectRecord) => {
      const created = await provider.createProject(project);
      setState((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      return created;
    },
    [provider],
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<ProjectRecord>) => {
      const updated = await provider.updateProject(id, patch);
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((project) => (project.id === id ? updated : project)),
      }));
      return updated;
    },
    [provider],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      await provider.deleteProject(id);
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((project) => project.id !== id),
        projectWorkers: prev.projectWorkers.filter((assignment) => assignment.projectId !== id),
        timeEntries: prev.timeEntries.filter((entry) => entry.projectId !== id),
      }));
    },
    [provider],
  );

  const assignWorkerToProject = useCallback(
    async (projectId: string, workerId: string) => {
      await provider.assignWorkerToProject(projectId, workerId);
      setState((prev) => ({
        ...prev,
        projectWorkers: prev.projectWorkers.some(
          (assignment) => assignment.projectId === projectId && assignment.workerId === workerId,
        )
          ? prev.projectWorkers
          : [...prev.projectWorkers, { projectId, workerId }],
      }));
    },
    [provider],
  );

  const removeWorkerFromProject = useCallback(
    async (projectId: string, workerId: string) => {
      await provider.removeWorkerFromProject(projectId, workerId);
      setState((prev) => ({
        ...prev,
        projectWorkers: prev.projectWorkers.filter(
          (assignment) => !(assignment.projectId === projectId && assignment.workerId === workerId),
        ),
      }));
    },
    [provider],
  );

  const saveTimesheet = useCallback(
    async (entry: TimeEntryRecord) => {
      const saved = await provider.saveTimesheet(entry);
      setState((prev) => ({
        ...prev,
        timeEntries: prev.timeEntries.some((item) => item.id === saved.id)
          ? prev.timeEntries.map((item) => (item.id === saved.id ? saved : item))
          : [...prev.timeEntries, saved],
      }));
      return saved;
    },
    [provider],
  );

  const deleteTimesheet = useCallback(
    async (entryId: string) => {
      await provider.deleteTimesheet(entryId);
      setState((prev) => ({
        ...prev,
        timeEntries: prev.timeEntries.filter((entry) => entry.id !== entryId),
      }));
    },
    [provider],
  );

  const getTimesheetsInRange = useCallback(
    (range: DateRange) => state.timeEntries.filter((entry) => entry.workDate >= range.from && entry.workDate <= range.to),
    [state.timeEntries],
  );

  const saveCompanySettings = useCallback(
    async (patch: Partial<CompanySettingsRecord>) => {
      const updated = await provider.saveCompanySettings(patch);
      setState((prev) => ({ ...prev, company: updated }));
      return updated;
    },
    [provider],
  );

  const saveDocument = useCallback(
    async (workerId: string, document: WorkerDocumentRecord) => {
      const saved = await provider.saveDocument(workerId, document);
      setState((prev) => {
        const docs = prev.documents[workerId] ?? [];
        const nextDocs = docs.some((item) => item.id === saved.id)
          ? docs.map((item) => (item.id === saved.id ? saved : item))
          : [...docs, saved];
        return {
          ...prev,
          documents: { ...prev.documents, [workerId]: nextDocs },
        };
      });
      return saved;
    },
    [provider],
  );

  const deleteDocument = useCallback(
    async (workerId: string, documentId: string) => {
      await provider.deleteDocument(workerId, documentId);
      setState((prev) => {
        const docs = prev.documents[workerId] ?? [];
        return {
          ...prev,
          documents: {
            ...prev.documents,
            [workerId]: docs.filter((document) => document.id !== documentId),
          },
        };
      });
    },
    [provider],
  );

  useEffect(() => {
    void hydrateFromLocal();
    return () => {
      if (persistTimer.current) {
        window.clearTimeout(persistTimer.current);
      }
    };
  }, [hydrateFromLocal]);

  const value = useMemo(
    () => ({
      state,
      actions: {
        hydrateFromLocal,
        persistOnChange,
        setFilters,
        setExportMonth,
        setSelectedWorkerId,
        createWorker,
        updateWorker,
        deleteWorker,
        createTeam,
        assignWorkerToTeam,
        removeWorkerFromTeam,
        toggleIncludeInExport,
        setWorkerHours,
        createProject,
        updateProject,
        deleteProject,
        assignWorkerToProject,
        removeWorkerFromProject,
        saveTimesheet,
        deleteTimesheet,
        getTimesheetsInRange,
        saveCompanySettings,
        saveDocument,
        deleteDocument,
        showToast,
        dismissToast,
      },
    }), [
      state,
      hydrateFromLocal,
      persistOnChange,
      setFilters,
      setExportMonth,
      setSelectedWorkerId,
      createWorker,
      updateWorker,
      deleteWorker,
      createTeam,
      assignWorkerToTeam,
      removeWorkerFromTeam,
      toggleIncludeInExport,
      setWorkerHours,
      createProject,
      updateProject,
      deleteProject,
      assignWorkerToProject,
      removeWorkerFromProject,
      saveTimesheet,
      deleteTimesheet,
      getTimesheetsInRange,
      saveCompanySettings,
      saveDocument,
      deleteDocument,
      showToast,
      dismissToast,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export const useAppStore = () => {
  const context = useContext(AppStoreContext);
  if (!context) {
    throw new Error('useAppStore must be used within AppStoreProvider');
  }
  return context;
};
