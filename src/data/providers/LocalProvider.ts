import {
  CompanySettingsRecord,
  DateRange,
  ProjectRecord,
  ProjectWorkerRecord,
  TeamRecord,
  TimeEntryRecord,
  WorkerDocumentRecord,
  WorkerRecord,
} from '../types';
import { DataProvider } from './DataProvider';
import {
  seedCompanySettings,
  seedProjectWorkers,
  seedProjects,
  seedTeams,
  seedTimeEntries,
  seedWorkers,
} from '../seeds';

const WORKERS_KEY = 'chronnix.workers';
const TEAMS_KEY = 'chronnix.teams';
const TIMESHEETS_KEY = 'chronnix.timesheets';
const COMPANY_KEY = 'chronnix.company';
const DOCUMENTS_PREFIX = 'chronnix.documents.';

interface TimesheetBundle {
  projects: ProjectRecord[];
  projectWorkers: ProjectWorkerRecord[];
  entries: TimeEntryRecord[];
}

const safeParse = <T>(value: string | null): T | null => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.error('LocalProvider parse error', error);
    return null;
  }
};

const randomId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2, 10);

const ensureTimesheetBundle = (): TimesheetBundle => {
  const existing = safeParse<TimesheetBundle>(localStorage.getItem(TIMESHEETS_KEY));
  if (existing) {
    return existing;
  }
  const seeded: TimesheetBundle = {
    projects: seedProjects(),
    projectWorkers: seedProjectWorkers(),
    entries: seedTimeEntries(),
  };
  localStorage.setItem(TIMESHEETS_KEY, JSON.stringify(seeded));
  return seeded;
};

const persistTimesheets = (bundle: TimesheetBundle) => {
  localStorage.setItem(TIMESHEETS_KEY, JSON.stringify(bundle));
};

export class LocalProvider implements DataProvider {
  async getWorkers(): Promise<WorkerRecord[]> {
    const existing = safeParse<WorkerRecord[]>(localStorage.getItem(WORKERS_KEY));
    if (existing && existing.length) {
      return existing;
    }
    const seeded = seedWorkers();
    localStorage.setItem(WORKERS_KEY, JSON.stringify(seeded));
    return seeded;
  }

  async createWorker(worker: WorkerRecord): Promise<WorkerRecord> {
    const workers = await this.getWorkers();
    const timestamp = new Date().toISOString();
    const record: WorkerRecord = {
      ...worker,
      id: worker.id || `worker-${randomId()}`,
      createdAt: worker.createdAt || timestamp,
      updatedAt: worker.updatedAt || timestamp,
      email: worker.email ?? '',
      nationalId: worker.nationalId ?? '',
      vatNumber: worker.vatNumber ?? '',
      status: worker.status ?? null,
      includeInExport: worker.includeInExport ?? true,
      chargesType: worker.chargesType ?? 'amount',
      chargesValue: worker.chargesValue ?? null,
      hourlyRate: worker.hourlyRate ?? null,
      teamAssignments: worker.teamAssignments ?? [],
      hoursByMonth: worker.hoursByMonth ?? {},
    };
    const next = [record, ...workers];
    localStorage.setItem(WORKERS_KEY, JSON.stringify(next));
    return record;
  }

  async updateWorker(id: string, patch: Partial<WorkerRecord>): Promise<WorkerRecord> {
    const workers = await this.getWorkers();
    const next = workers.map((worker) => (worker.id === id ? { ...worker, ...patch, updatedAt: new Date().toISOString() } : worker));
    localStorage.setItem(WORKERS_KEY, JSON.stringify(next));
    const updated = next.find((worker) => worker.id === id);
    if (!updated) {
      throw new Error(`Worker ${id} not found`);
    }
    return updated;
  }

  async deleteWorker(id: string): Promise<void> {
    const workers = await this.getWorkers();
    const next = workers.filter((worker) => worker.id !== id);
    localStorage.setItem(WORKERS_KEY, JSON.stringify(next));
    localStorage.removeItem(`${DOCUMENTS_PREFIX}${id}`);

    const bundle = ensureTimesheetBundle();
    bundle.projectWorkers = bundle.projectWorkers.filter((assignment) => assignment.workerId !== id);
    bundle.entries = bundle.entries.filter((entry) => entry.workerId !== id);
    persistTimesheets(bundle);
  }

  async getTeams(): Promise<TeamRecord[]> {
    const existing = safeParse<TeamRecord[]>(localStorage.getItem(TEAMS_KEY));
    if (existing && existing.length) {
      return existing;
    }
    const seeded = seedTeams();
    localStorage.setItem(TEAMS_KEY, JSON.stringify(seeded));
    return seeded;
  }

  async createTeam(team: TeamRecord): Promise<TeamRecord> {
    const teams = await this.getTeams();
    const record = { ...team, id: team.id || `team-${randomId()}`, createdAt: team.createdAt || new Date().toISOString() };
    localStorage.setItem(TEAMS_KEY, JSON.stringify([record, ...teams]));
    return record;
  }

  async assignWorkerToTeam(workerId: string, teamId: string, role = ''): Promise<void> {
    const workers = await this.getWorkers();
    const next = workers.map((worker) => {
      if (worker.id !== workerId) {
        return worker;
      }
      const existing = worker.teamAssignments.find((assignment) => assignment.teamId === teamId);
      const assignments = existing
        ? worker.teamAssignments.map((assignment) =>
            assignment.teamId === teamId ? { ...assignment, role } : assignment,
          )
        : [...worker.teamAssignments, { teamId, role }];
      return { ...worker, teamAssignments: assignments, updatedAt: new Date().toISOString() };
    });
    localStorage.setItem(WORKERS_KEY, JSON.stringify(next));
  }

  async removeWorkerFromTeam(workerId: string, teamId: string): Promise<void> {
    const workers = await this.getWorkers();
    const next = workers.map((worker) =>
      worker.id === workerId
        ? {
            ...worker,
            teamAssignments: worker.teamAssignments.filter((assignment) => assignment.teamId !== teamId),
            updatedAt: new Date().toISOString(),
          }
        : worker,
    );
    localStorage.setItem(WORKERS_KEY, JSON.stringify(next));
  }

  async getProjects(): Promise<ProjectRecord[]> {
    return ensureTimesheetBundle().projects;
  }

  async createProject(project: ProjectRecord): Promise<ProjectRecord> {
    const bundle = ensureTimesheetBundle();
    const record = {
      ...project,
      id: project.id || `project-${randomId()}`,
      createdAt: project.createdAt || new Date().toISOString(),
    };
    bundle.projects = [record, ...bundle.projects];
    persistTimesheets(bundle);
    return record;
  }

  async updateProject(id: string, patch: Partial<ProjectRecord>): Promise<ProjectRecord> {
    const bundle = ensureTimesheetBundle();
    bundle.projects = bundle.projects.map((project) =>
      project.id === id ? { ...project, ...patch } : project,
    );
    persistTimesheets(bundle);
    const updated = bundle.projects.find((project) => project.id === id);
    if (!updated) {
      throw new Error(`Project ${id} not found`);
    }
    return updated;
  }

  async deleteProject(id: string): Promise<void> {
    const bundle = ensureTimesheetBundle();
    bundle.projects = bundle.projects.filter((project) => project.id !== id);
    bundle.projectWorkers = bundle.projectWorkers.filter((assignment) => assignment.projectId !== id);
    bundle.entries = bundle.entries.filter((entry) => entry.projectId !== id);
    persistTimesheets(bundle);
  }

  async assignWorkerToProject(projectId: string, workerId: string): Promise<void> {
    const bundle = ensureTimesheetBundle();
    const exists = bundle.projectWorkers.some((assignment) => assignment.projectId === projectId && assignment.workerId === workerId);
    if (!exists) {
      bundle.projectWorkers.push({ projectId, workerId });
      persistTimesheets(bundle);
    }
  }

  async removeWorkerFromProject(projectId: string, workerId: string): Promise<void> {
    const bundle = ensureTimesheetBundle();
    bundle.projectWorkers = bundle.projectWorkers.filter((assignment) =>
      !(assignment.projectId === projectId && assignment.workerId === workerId),
    );
    persistTimesheets(bundle);
  }

  async getProjectAssignments(): Promise<ProjectWorkerRecord[]> {
    return ensureTimesheetBundle().projectWorkers;
  }

  async getTimesheets(range: DateRange): Promise<TimeEntryRecord[]> {
    const bundle = ensureTimesheetBundle();
    return bundle.entries.filter((entry) => entry.workDate >= range.from && entry.workDate <= range.to);
  }

  async saveTimesheet(entry: TimeEntryRecord): Promise<TimeEntryRecord> {
    const bundle = ensureTimesheetBundle();
    const foundIndex = bundle.entries.findIndex((item) => item.id === entry.id);
    const record = {
      ...entry,
      id: entry.id || `entry-${randomId()}`,
      createdAt: entry.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (foundIndex >= 0) {
      bundle.entries[foundIndex] = record;
    } else {
      bundle.entries.push(record);
    }
    persistTimesheets(bundle);
    return record;
  }

  async deleteTimesheet(entryId: string): Promise<void> {
    const bundle = ensureTimesheetBundle();
    bundle.entries = bundle.entries.filter((entry) => entry.id !== entryId);
    persistTimesheets(bundle);
  }

  async getCompanySettings(): Promise<CompanySettingsRecord> {
    const existing = safeParse<CompanySettingsRecord>(localStorage.getItem(COMPANY_KEY));
    if (existing) {
      return existing;
    }
    const seeded = seedCompanySettings();
    localStorage.setItem(COMPANY_KEY, JSON.stringify(seeded));
    return seeded;
  }

  async saveCompanySettings(patch: Partial<CompanySettingsRecord>): Promise<CompanySettingsRecord> {
    const current = await this.getCompanySettings();
    const next: CompanySettingsRecord = {
      ...current,
      ...patch,
    };
    localStorage.setItem(COMPANY_KEY, JSON.stringify(next));
    return next;
  }

  async getDocuments(workerId: string): Promise<WorkerDocumentRecord[]> {
    const existing = safeParse<WorkerDocumentRecord[]>(localStorage.getItem(`${DOCUMENTS_PREFIX}${workerId}`));
    return existing ?? [];
  }

  async saveDocument(workerId: string, document: WorkerDocumentRecord): Promise<WorkerDocumentRecord> {
    const documents = await this.getDocuments(workerId);
    const timestamp = new Date().toISOString();
    const record: WorkerDocumentRecord = {
      ...document,
      workerId,
      id: document.id || `doc-${randomId()}`,
      uploadedAt: document.uploadedAt || timestamp,
      validUntil: document.validUntil ?? null,
      base64: document.base64 ?? null,
    };
    const next = documents.some((item) => item.id === record.id)
      ? documents.map((item) => (item.id === record.id ? record : item))
      : [...documents, record];
    localStorage.setItem(`${DOCUMENTS_PREFIX}${workerId}`, JSON.stringify(next));
    return record;
  }

  async deleteDocument(workerId: string, documentId: string): Promise<void> {
    const documents = await this.getDocuments(workerId);
    const next = documents.filter((document) => document.id !== documentId);
    localStorage.setItem(`${DOCUMENTS_PREFIX}${workerId}`, JSON.stringify(next));
  }
}
