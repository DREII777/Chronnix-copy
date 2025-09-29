export type WorkerStatus = 'employee' | 'contractor' | 'associate' | null;

export type DocumentKind = 'identity' | 'vca';
export type DocumentState = 'missing' | 'valid' | 'expiring' | 'expired';

export type ChargesType = 'amount' | 'percentage';

export interface TeamAssignmentRecord {
  teamId: string;
  role: string;
}

export interface WorkerRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  nationalId: string;
  status: WorkerStatus;
  vatNumber: string;
  hourlyRate: number | null;
  chargesType: ChargesType;
  chargesValue: number | null;
  includeInExport: boolean;
  teamAssignments: TeamAssignmentRecord[];
  hoursByMonth: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface WorkerDocumentRecord {
  id: string;
  workerId: string;
  kind: DocumentKind;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  validUntil: string | null;
  base64: string | null;
}

export interface CompanyBceRecord {
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  validUntil: string | null;
  verifiedAt: string | null;
  base64: string | null;
}

export interface CompanySettingsRecord {
  bceGlobal: CompanyBceRecord | null;
}

export interface ProjectRecord {
  id: string;
  name: string;
  client: string | null;
  billRate: number | null;
  defaultDailyHours: number;
  archived: boolean;
  createdAt: string;
}

export type EntryStatus = 'worked' | 'absent';

export interface TimeEntryRecord {
  id: string;
  projectId: string;
  workerId: string;
  workDate: string;
  hours: number;
  status: EntryStatus;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWorkerRecord {
  projectId: string;
  workerId: string;
}

export interface TimesheetStateRecord {
  projects: ProjectRecord[];
  projectWorkers: ProjectWorkerRecord[];
  entries: TimeEntryRecord[];
}

export interface DateRange {
  from: string;
  to: string;
}
