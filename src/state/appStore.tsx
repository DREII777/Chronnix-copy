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

  const syncWorkers = useCallback(async () => {
    const workers = await provider.getWorkers();
    setState((prev) => ({ ...prev, workers }));
  }, [provider]);

  const syncTeams = useCallback(async () => {
    const teams = await provider.getTeams();
    setState((prev) => ({ ...prev, teams }));
  }, [provider]);

  const syncProjects = useCallback(async () => {
    const [projects, projectWorkers, entries] = await Promise.all([
      provider.getProjects(),
      provider.getProjectAssignments(),
      provider.getTimesheets({ from: '1970-01-01', to: '9999-12-31' }),
    ]);
    setState((prev) => ({ ...prev, projects, projectWorkers, timeEntries: entries }));
  }, [provider]);

  const syncCompany = useCallback(async () => {
    const company = await provider.getCompanySettings();
    setState((prev) => ({ ...prev, company }));
  }, [provider]);

  const syncDocuments = useCallback(async (workerId: string) => {
    const docs = await provider.getDocuments(workerId);
    setState((prev) => ({ ...prev, documents: { ...prev.documents, [workerId]: docs } }));
  }, [provider]);

  const createWorker = useCallback(
    async (worker: WorkerRecord) => {
      const created = await provider.createWorker(worker);
      await syncWorkers();
      setSelectedWorkerId(created.id);
      return created;
    },
    [provider, syncWorkers, setSelectedWorkerId],
  );

  const updateWorker = useCallback(
    async (id: string, patch: Partial<WorkerRecord>) => {
      const updated = await provider.updateWorker(id, patch);
      await syncWorkers();
      return updated;
    },
    [provider, syncWorkers],
  );

  const deleteWorker = useCallback(
    async (id: string) => {
      await provider.deleteWorker(id);
      await Promise.all([syncWorkers(), syncProjects()]);
      setState((prev) => {
        const { [id]: _removed, ...rest } = prev.documents;
        const nextSelected = prev.selectedWorkerId === id ? null : prev.selectedWorkerId;
        return { ...prev, documents: rest, selectedWorkerId: nextSelected };
      });
    },
    [provider, syncWorkers, syncProjects],
  );

  const createTeam = useCallback(
    async (team: TeamRecord) => {
      const created = await provider.createTeam(team);
      await syncTeams();
      return created;
    },
    [provider, syncTeams],
  );

  const assignWorkerToTeam = useCallback(
    async (workerId: string, teamId: string, role = '') => {
      await provider.assignWorkerToTeam(workerId, teamId, role);
      await syncWorkers();
    },
    [provider, syncWorkers],
  );

  const removeWorkerFromTeam = useCallback(
    async (workerId: string, teamId: string) => {
      await provider.removeWorkerFromTeam(workerId, teamId);
      await syncWorkers();
    },
    [provider, syncWorkers],
  );

  const toggleIncludeInExport = useCallback(
    async (workerId: string, include: boolean) => {
      await provider.updateWorker(workerId, { includeInExport: include });
      await syncWorkers();
    },
    [provider, syncWorkers],
  );

  const setWorkerHours = useCallback(
    async (workerId: string, month: string, hours: number) => {
      const worker = state.workers.find((item) => item.id === workerId);
      const hoursByMonth = { ...(worker?.hoursByMonth ?? {}), [month]: hours };
      await provider.updateWorker(workerId, { hoursByMonth });
      await syncWorkers();
    },
    [provider, syncWorkers, state.workers],
  );

  const createProject = useCallback(
    async (project: ProjectRecord) => {
      const created = await provider.createProject(project);
      await syncProjects();
      return created;
    },
    [provider, syncProjects],
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<ProjectRecord>) => {
      const updated = await provider.updateProject(id, patch);
      await syncProjects();
      return updated;
    },
    [provider, syncProjects],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      await provider.deleteProject(id);
      await syncProjects();
    },
    [provider, syncProjects],
  );

  const assignWorkerToProject = useCallback(
    async (projectId: string, workerId: string) => {
      await provider.assignWorkerToProject(projectId, workerId);
      await syncProjects();
    },
    [provider, syncProjects],
  );

  const removeWorkerFromProject = useCallback(
    async (projectId: string, workerId: string) => {
      await provider.removeWorkerFromProject(projectId, workerId);
      await syncProjects();
    },
    [provider, syncProjects],
  );

  const saveTimesheet = useCallback(
    async (entry: TimeEntryRecord) => {
      const saved = await provider.saveTimesheet(entry);
      await syncProjects();
      return saved;
    },
    [provider, syncProjects],
  );

  const deleteTimesheet = useCallback(
    async (entryId: string) => {
      await provider.deleteTimesheet(entryId);
      await syncProjects();
    },
    [provider, syncProjects],
  );

  const getTimesheetsInRange = useCallback(
    (range: DateRange) => state.timeEntries.filter((entry) => entry.workDate >= range.from && entry.workDate <= range.to),
    [state.timeEntries],
  );

  const saveCompanySettings = useCallback(
    async (patch: Partial<CompanySettingsRecord>) => {
      const updated = await provider.saveCompanySettings(patch);
      await syncCompany();
      return updated;
    },
    [provider, syncCompany],
  );

  const saveDocument = useCallback(
    async (workerId: string, document: WorkerDocumentRecord) => {
      const saved = await provider.saveDocument(workerId, document);
      await syncDocuments(workerId);
      return saved;
    },
    [provider, syncDocuments],
  );

  const deleteDocument = useCallback(
    async (workerId: string, documentId: string) => {
      await provider.deleteDocument(workerId, documentId);
      await syncDocuments(workerId);
    },
    [provider, syncDocuments],
  );

  useEffect(() => {
    void hydrateFromLocal();
    return () => {
      if (persistTimer.current) {
        window.clearTimeout(persistTimer.current);
      }
    };
  }, [hydrateFromLocal]);

  const value = useMemo(() => ({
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
    showToast,
    dismissToast,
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
  ]);

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export const useAppStore = () => {
  const context = useContext(AppStoreContext);
  if (!context) {
    throw new Error('useAppStore must be used within AppStoreProvider');
  }
  return context;
};
