import { useCallback, useEffect, useMemo, useRef, useState, Dispatch, SetStateAction } from 'react';
import { monthBounds, shiftYearMonth, yearMonthFromDate } from '../utils/dateUtils';
import { entriesByKey } from '../utils/entriesUtils';
import { toNum } from '../utils/numberUtils';
import { decimalToHHMM, hhmmToDecimal, validateTimeInput } from '../utils/timeUtils';
import { exportDetailXlsx, exportPayrollXlsx } from '../services/xlsxService';
import { useAppStore } from '../state/appStore';
import { ProjectRecord, ProjectWorkerRecord, TimeEntryRecord, WorkerRecord } from '../data/types';
import { Project, TimeEntry, Worker } from '../types/models';

type Feedback = {
  type: 'success' | 'error';
  message: string;
};

export interface DashboardFormData {
  pName: string;
  pClient: string;
  pRate: string;
  pDefaultH: string;
  wName: string;
  wEmail: string;
  wPay: string;
}

export interface ProjectEditData {
  pClient: string;
  pRate: string;
  pDefaultH: string;
}

export interface Totals {
  hours: number;
  factu: number;
  paie: number;
}

export interface DashboardState {
  projects: Project[];
  workers: Worker[];
  assignedIds: string[];
  entries: TimeEntry[];
  allEntries: TimeEntry[];
  openWorkers: boolean;
  globalTotals: Totals;
  projectId: string | null;
  setProjectId: (value: string | null) => void;
  yearMonth: string;
  setYearMonth: (value: string) => void;
  editRates: Record<string, string>;
  setEditRates: Dispatch<SetStateAction<Record<string, string>>>;
  editingRate: string | null;
  setEditingRate: (value: string | null) => void;
  editingCell: string | null;
  setEditingCell: (value: string | null) => void;
  editingValue: string;
  setEditingValue: (value: string) => void;
  exportOpen: boolean;
  setExportOpen: Dispatch<SetStateAction<boolean>>;
  exportBtnRef: React.RefObject<HTMLButtonElement>;
  exportMenuRef: React.RefObject<HTMLDivElement>;
  modals: {
    newProject: boolean;
    addWorker: boolean;
    projectSettings: boolean;
  };
  openModal: (key: keyof DashboardState['modals']) => void;
  closeModal: (key: keyof DashboardState['modals']) => void;
  isAnyModalOpen: boolean;
  formData: DashboardFormData;
  setFormData: Dispatch<SetStateAction<DashboardFormData>>;
  editData: ProjectEditData;
  setEditData: Dispatch<SetStateAction<ProjectEditData>>;
  timeHelpers: {
    decimalToHHMM: typeof decimalToHHMM;
    hhmmToDecimal: typeof hhmmToDecimal;
    validateTime: typeof validateTimeInput;
  };
  assignedWorkers: Worker[];
  byWorkerDate: Record<string, TimeEntry>;
  totalsByWorker: Record<string, number>;
  totals: Totals;
  toggleWorkersPanel: () => void;
  toggleAssign: (workerId: string, checked: boolean) => Promise<void>;
  createProject: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  updateProject: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  deleteProject: () => Promise<void>;
  createWorker: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  deleteWorker: (worker: Worker) => Promise<void>;
  startEditRate: (worker: Worker) => void;
  cancelEditRate: () => void;
  saveWorkerRate: (workerId: string) => Promise<void>;
  setHours: (workerId: string, day: number, value: string | number) => void;
  toggleStatus: (workerId: string, day: number) => void;
  loadEntries: () => Promise<void>;
  refreshData: () => Promise<void>;
  exportPayroll: () => Promise<void>;
  exportDetails: () => Promise<void>;
  logout: () => Promise<void>;
  shiftMonth: (delta: number) => void;
  setOpenWorkers: Dispatch<SetStateAction<boolean>>;
  feedback: Feedback | null;
  clearFeedback: () => void;
}

const mapProject = (project: ProjectRecord): Project => ({
  id: project.id,
  owner: 'local',
  name: project.name,
  client: project.client,
  bill_rate: project.billRate,
  default_daily_hours: project.defaultDailyHours,
  archived: project.archived,
  created_at: project.createdAt,
});

const mapWorker = (worker: WorkerRecord): Worker => ({
  id: worker.id,
  owner: 'local',
  full_name: `${worker.firstName} ${worker.lastName}`.trim() || worker.email || worker.id,
  email: worker.email || null,
  pay_rate: worker.hourlyRate,
  archived: false,
  created_at: worker.createdAt,
});

const mapEntry = (
  entry: TimeEntryRecord,
  projects: Project[],
  workers: Worker[],
): TimeEntry => ({
  id: entry.id,
  owner: 'local',
  project_id: entry.projectId,
  worker_id: entry.workerId,
  work_date: entry.workDate,
  hours: entry.hours,
  status: entry.status,
  note: entry.note,
  project: projects.find((project) => project.id === entry.projectId) ?? null,
  worker: workers.find((worker) => worker.id === entry.workerId) ?? null,
});

const computeGlobalTotals = (entries: TimeEntry[], projects: Project[], workers: Worker[]): Totals => {
  return entries.reduce<Totals>((acc, entry) => {
    const hours = toNum(entry.hours);
    const project = projects.find((item) => item.id === entry.project_id);
    const worker = workers.find((item) => item.id === entry.worker_id);
    const billRate = toNum(project?.bill_rate);
    const payRate = toNum(worker?.pay_rate);
    acc.hours += hours;
    acc.factu += hours * billRate;
    acc.paie += hours * payRate;
    return acc;
  }, { hours: 0, factu: 0, paie: 0 });
};

export const useDashboardData = (): DashboardState => {
  const {
    state: { projects: projectRecords, workers: workerRecords, projectWorkers, timeEntries },
    actions: {
      createProject: createProjectRecord,
      updateProject: updateProjectRecord,
      deleteProject: deleteProjectRecord,
      assignWorkerToProject,
      removeWorkerFromProject,
      saveTimesheet,
      deleteTimesheet,
      createWorker: createWorkerRecord,
      updateWorker: updateWorkerRecord,
      deleteWorker: deleteWorkerRecord,
      getTimesheetsInRange,
    },
  } = useAppStore();

  const timeHelpers = useMemo(
    () => ({
      decimalToHHMM,
      hhmmToDecimal,
      validateTime: validateTimeInput,
    }),
    [],
  );

  const [projectId, setProjectIdState] = useState<string | null>(() => projectRecords[0]?.id ?? null);
  const [yearMonth, setYearMonthState] = useState<string>(() => yearMonthFromDate());
  const [openWorkers, setOpenWorkers] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [editRates, setEditRates] = useState<Record<string, string>>({});
  const [editingRate, setEditingRate] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [modals, setModals] = useState({
    newProject: false,
    addWorker: false,
    projectSettings: false,
  });
  const [formData, setFormData] = useState<DashboardFormData>({
    pName: '',
    pClient: '',
    pRate: '',
    pDefaultH: '8',
    wName: '',
    wEmail: '',
    wPay: '',
  });
  const [editData, setEditData] = useState<ProjectEditData>({
    pClient: '',
    pRate: '',
    pDefaultH: '8',
  });
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const projects = useMemo(() => projectRecords.map(mapProject), [projectRecords]);
 const workers = useMemo(() => workerRecords.map((worker) => mapWorker(worker)), [workerRecords]);

  useEffect(() => {
    const rates: Record<string, string> = {};
    workers.forEach((worker) => {
      rates[worker.id] = worker.pay_rate !== null && worker.pay_rate !== undefined ? String(worker.pay_rate) : '';
    });
    setEditRates(rates);
  }, [workers]);

  const assignmentsForProject = useMemo(
    () => (projectId ? projectWorkers.filter((assignment) => assignment.projectId === projectId) : []),
    [projectId, projectWorkers],
  );

  const assignedIds = useMemo(() => assignmentsForProject.map((assignment) => assignment.workerId), [assignmentsForProject]);

  const { from, to } = useMemo(() => monthBounds(yearMonth), [yearMonth]);

  const entriesForMonth = useMemo(() => {
    const rangeEntries = getTimesheetsInRange({ from, to });
    return rangeEntries.map((entry) => mapEntry(entry, projects, workers));
  }, [from, to, getTimesheetsInRange, projects, workers]);

  const entries = useMemo(
    () =>
      entriesForMonth.filter((entry) => (projectId ? entry.project_id === projectId : true)),
    [entriesForMonth, projectId],
  );

  const assignedWorkers = useMemo(
    () => workers.filter((worker) => assignedIds.includes(worker.id)),
    [workers, assignedIds],
  );

  const byWorkerDate = useMemo(() => entriesByKey(entries), [entries]);

  const totalsByWorker = useMemo(() => {
    return entries.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.worker_id] = (acc[entry.worker_id] || 0) + toNum(entry.hours);
      return acc;
    }, {});
  }, [entries]);

  const totals = useMemo(() => computeGlobalTotals(entries, projects, workers), [entries, projects, workers]);

  const globalTotals = useMemo(() => computeGlobalTotals(entriesForMonth, projects, workers), [entriesForMonth, projects, workers]);

  const openModal = useCallback((key: keyof DashboardState['modals']) => {
    setModals((prev) => ({ ...prev, [key]: true }));
    if (key === 'projectSettings' && projectId) {
      const project = projects.find((item) => item.id === projectId);
      setEditData({
        pClient: project?.client || '',
        pRate: String(project?.bill_rate ?? ''),
        pDefaultH: String(project?.default_daily_hours ?? 8),
      });
    }
  }, [projectId, projects]);

  const closeModal = useCallback((key: keyof DashboardState['modals']) => {
    setModals((prev) => ({ ...prev, [key]: false }));
  }, []);

  const setProjectId = useCallback((value: string | null) => {
    setProjectIdState(value);
  }, []);

  const setYearMonth = useCallback((value: string) => {
    setYearMonthState(value);
  }, []);

  const toggleWorkersPanel = useCallback(() => {
    setOpenWorkers((prev) => !prev);
  }, []);

  const toggleAssign = useCallback(
    async (workerId: string, checked: boolean) => {
      if (!projectId) {
        return;
      }
      if (checked) {
        await assignWorkerToProject(projectId, workerId);
      } else {
        await removeWorkerFromProject(projectId, workerId);
      }
    },
    [assignWorkerToProject, removeWorkerFromProject, projectId],
  );

  const createProject = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const now = new Date().toISOString();
      const record: ProjectRecord = {
        id: `project-${Date.now()}`,
        name: formData.pName || 'Projet sans nom',
        client: formData.pClient || null,
        billRate: formData.pRate ? Number(formData.pRate) : null,
        defaultDailyHours: formData.pDefaultH ? Number(formData.pDefaultH) : 8,
        archived: false,
        createdAt: now,
      };
      await createProjectRecord(record);
      setFormData((prev) => ({ ...prev, pName: '', pClient: '', pRate: '', pDefaultH: '8' }));
      closeModal('newProject');
      setFeedback({ type: 'success', message: 'Projet créé.' });
    },
    [formData, createProjectRecord, closeModal],
  );

  const updateProject = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!projectId) {
        return;
      }
      await updateProjectRecord(projectId, {
        client: editData.pClient || null,
        billRate: editData.pRate ? Number(editData.pRate) : null,
        defaultDailyHours: editData.pDefaultH ? Number(editData.pDefaultH) : 8,
      });
      closeModal('projectSettings');
      setFeedback({ type: 'success', message: 'Projet mis à jour.' });
    },
    [projectId, editData, updateProjectRecord, closeModal],
  );

  const deleteProject = useCallback(async () => {
    if (!projectId) {
      return;
    }
    await deleteProjectRecord(projectId);
    setProjectIdState(null);
    closeModal('projectSettings');
    setFeedback({ type: 'success', message: 'Projet supprimé.' });
  }, [projectId, deleteProjectRecord, closeModal]);

  const createWorker = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const now = new Date().toISOString();
      const record: WorkerRecord = {
        id: `worker-${Date.now()}`,
        firstName: formData.wName || '',
        lastName: '',
        email: formData.wEmail || '',
        nationalId: '',
        status: null,
        vatNumber: '',
        hourlyRate: formData.wPay ? Number(formData.wPay) : null,
        chargesType: 'amount',
        chargesValue: null,
        includeInExport: true,
        teamAssignments: [],
        hoursByMonth: {},
        createdAt: now,
        updatedAt: now,
      };
      await createWorkerRecord(record);
      setFormData((prev) => ({ ...prev, wName: '', wEmail: '', wPay: '' }));
      closeModal('addWorker');
      setFeedback({ type: 'success', message: 'Ouvrier ajouté.' });
    },
    [formData, createWorkerRecord, closeModal],
  );

  const deleteWorker = useCallback(
    async (worker: Worker) => {
      await deleteWorkerRecord(worker.id);
      setFeedback({ type: 'success', message: 'Ouvrier supprimé.' });
    },
    [deleteWorkerRecord],
  );

  const startEditRate = useCallback((worker: Worker) => {
    setEditRates((prev) => ({ ...prev, [worker.id]: String(worker.pay_rate ?? '') }));
    setEditingRate(worker.id);
  }, []);

  const cancelEditRate = useCallback(() => {
    setEditingRate(null);
    setEditRates({});
  }, []);

  const saveWorkerRate = useCallback(
    async (workerId: string) => {
      const value = toNum(editRates[workerId]);
      await updateWorkerRecord(workerId, { hourlyRate: value });
      setEditingRate(null);
      setFeedback({ type: 'success', message: 'Taux horaire mis à jour.' });
    },
    [editRates, updateWorkerRecord],
  );

  const upsertEntry = useCallback(
    async (workerId: string, day: number, patch: Partial<TimeEntryRecord>) => {
      if (!projectId) {
        return;
      }
      const [year, month] = yearMonth.split('-').map(Number);
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const entriesForDay = timeEntries.filter((entry) => entry.workerId === workerId && entry.workDate === iso);
      const existing = entriesForDay[0];
      const record: TimeEntryRecord = {
        id: existing?.id ?? `entry-${Date.now()}`,
        projectId,
        workerId,
        workDate: iso,
        hours: existing?.hours ?? 0,
        status: existing?.status ?? 'worked',
        note: existing?.note ?? null,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...patch,
      };
      await saveTimesheet(record);
    },
    [projectId, yearMonth, timeEntries, saveTimesheet],
  );

  const setHours = useCallback(
    (workerId: string, day: number, value: string | number) => {
      let hours =
        typeof value === 'string' && value.includes(':') ? hhmmToDecimal(value) : toNum(value);
      hours = Math.max(0, Math.min(24, hours));
      void upsertEntry(workerId, day, { hours, status: hours > 0 ? 'worked' : 'absent' });
    },
    [upsertEntry],
  );

  const toggleStatus = useCallback(
    (workerId: string, day: number) => {
      const [year, month] = yearMonth.split('-').map(Number);
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const map = entriesByKey(entries);
      const current = map[`${workerId}|${iso}`];
      const nextStatus = current?.status === 'worked' ? 'absent' : 'worked';
      const defaultHours = projects.find((project) => project.id === projectId)?.default_daily_hours || 8;
      void upsertEntry(workerId, day, {
        status: nextStatus,
        hours: nextStatus === 'worked' ? defaultHours : 0,
      });
    },
    [yearMonth, entries, projects, projectId, upsertEntry],
  );

  const loadEntries = useCallback(async () => Promise.resolve(), []);

  const refreshData = useCallback(async () => Promise.resolve(), []);

  const exportPayroll = useCallback(async () => {
    await exportPayrollXlsx(projectId ? entries : entriesForMonth, yearMonth);
    setFeedback({ type: 'success', message: 'Export paie généré.' });
  }, [entries, entriesForMonth, projectId, yearMonth]);

  const exportDetails = useCallback(async () => {
    await exportDetailXlsx({
      yearMonth,
      projectId,
      projects,
      workers,
      entries,
      allEntries: entriesForMonth,
    });
    setFeedback({ type: 'success', message: 'Export détaillé généré.' });
  }, [yearMonth, projectId, projects, workers, entries, entriesForMonth]);

  const logout = useCallback(async () => {
    return Promise.resolve();
  }, []);

  const shiftMonth = useCallback(
    (delta: number) => {
      setYearMonthState((prev) => shiftYearMonth(prev, delta));
    },
    [],
  );

  const isAnyModalOpen = useMemo(() => Object.values(modals).some(Boolean), [modals]);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  return {
    projects,
    workers,
    assignedIds,
    entries,
    allEntries: entriesForMonth,
    openWorkers,
    globalTotals,
    projectId,
    setProjectId,
    yearMonth,
    setYearMonth,
    editRates,
    setEditRates,
    editingRate,
    setEditingRate,
    editingCell,
    setEditingCell,
    editingValue,
    setEditingValue,
    exportOpen,
    setExportOpen,
    exportBtnRef,
    exportMenuRef,
    modals,
    openModal,
    closeModal,
    isAnyModalOpen,
    formData,
    setFormData,
    editData,
    setEditData,
    timeHelpers,
    assignedWorkers,
    byWorkerDate,
    totalsByWorker,
    totals,
    toggleWorkersPanel,
    toggleAssign,
    createProject,
    updateProject,
    deleteProject,
    createWorker,
    deleteWorker,
    startEditRate,
    cancelEditRate,
    saveWorkerRate,
    setHours,
    toggleStatus,
    loadEntries,
    refreshData,
    exportPayroll,
    exportDetails,
    logout,
    shiftMonth,
    setOpenWorkers,
    feedback,
    clearFeedback,
  };
};
