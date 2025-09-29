import { DataProvider } from './DataProvider';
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

/**
 * Placeholder HTTP provider – to be implemented when the VPS backend is ready.
 */
export class HttpProvider implements DataProvider {
  private notImplemented(method: string): never {
    throw new Error(`HttpProvider#${method} not implemented. TODO: connect to remote API.`);
  }

  async getWorkers(): Promise<WorkerRecord[]> {
    this.notImplemented('getWorkers');
  }

  async createWorker(): Promise<WorkerRecord> {
    this.notImplemented('createWorker');
  }

  async updateWorker(): Promise<WorkerRecord> {
    this.notImplemented('updateWorker');
  }

  async deleteWorker(): Promise<void> {
    this.notImplemented('deleteWorker');
  }

  async getTeams(): Promise<TeamRecord[]> {
    this.notImplemented('getTeams');
  }

  async createTeam(): Promise<TeamRecord> {
    this.notImplemented('createTeam');
  }

  async assignWorkerToTeam(): Promise<void> {
    this.notImplemented('assignWorkerToTeam');
  }

  async removeWorkerFromTeam(): Promise<void> {
    this.notImplemented('removeWorkerFromTeam');
  }

  async getProjects(): Promise<ProjectRecord[]> {
    this.notImplemented('getProjects');
  }

  async createProject(): Promise<ProjectRecord> {
    this.notImplemented('createProject');
  }

  async updateProject(): Promise<ProjectRecord> {
    this.notImplemented('updateProject');
  }

  async deleteProject(): Promise<void> {
    this.notImplemented('deleteProject');
  }

  async assignWorkerToProject(): Promise<void> {
    this.notImplemented('assignWorkerToProject');
  }

  async removeWorkerFromProject(): Promise<void> {
    this.notImplemented('removeWorkerFromProject');
  }

  async getProjectAssignments(): Promise<ProjectWorkerRecord[]> {
    this.notImplemented('getProjectAssignments');
  }

  async getTimesheets(): Promise<TimeEntryRecord[]> {
    this.notImplemented('getTimesheets');
  }

  async saveTimesheet(): Promise<TimeEntryRecord> {
    this.notImplemented('saveTimesheet');
  }

  async deleteTimesheet(): Promise<void> {
    this.notImplemented('deleteTimesheet');
  }

  async getCompanySettings(): Promise<CompanySettingsRecord> {
    this.notImplemented('getCompanySettings');
  }

  async saveCompanySettings(): Promise<CompanySettingsRecord> {
    this.notImplemented('saveCompanySettings');
  }

  async getDocuments(): Promise<WorkerDocumentRecord[]> {
    this.notImplemented('getDocuments');
  }

  async saveDocument(): Promise<WorkerDocumentRecord> {
    this.notImplemented('saveDocument');
  }

  async deleteDocument(): Promise<void> {
    this.notImplemented('deleteDocument');
  }
}
