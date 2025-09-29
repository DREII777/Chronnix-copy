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

export interface DataProvider {
  getWorkers(): Promise<WorkerRecord[]>;
  createWorker(worker: WorkerRecord): Promise<WorkerRecord>;
  updateWorker(id: string, patch: Partial<WorkerRecord>): Promise<WorkerRecord>;
  deleteWorker(id: string): Promise<void>;

  getTeams(): Promise<TeamRecord[]>;
  createTeam(team: TeamRecord): Promise<TeamRecord>;
  assignWorkerToTeam(workerId: string, teamId: string, role?: string): Promise<void>;
  removeWorkerFromTeam(workerId: string, teamId: string): Promise<void>;

  getProjects(): Promise<ProjectRecord[]>;
  createProject(project: ProjectRecord): Promise<ProjectRecord>;
  updateProject(id: string, patch: Partial<ProjectRecord>): Promise<ProjectRecord>;
  deleteProject(id: string): Promise<void>;
  assignWorkerToProject(projectId: string, workerId: string): Promise<void>;
  removeWorkerFromProject(projectId: string, workerId: string): Promise<void>;
  getProjectAssignments(): Promise<ProjectWorkerRecord[]>;

  getTimesheets(range: DateRange): Promise<TimeEntryRecord[]>;
  saveTimesheet(entry: TimeEntryRecord): Promise<TimeEntryRecord>;
  deleteTimesheet(entryId: string): Promise<void>;

  getCompanySettings(): Promise<CompanySettingsRecord>;
  saveCompanySettings(patch: Partial<CompanySettingsRecord>): Promise<CompanySettingsRecord>;

  getDocuments(workerId: string): Promise<WorkerDocumentRecord[]>;
  saveDocument(workerId: string, document: WorkerDocumentRecord): Promise<WorkerDocumentRecord>;
  deleteDocument(workerId: string, documentId: string): Promise<void>;
}
