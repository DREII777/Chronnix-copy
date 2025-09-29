export type WorkerStatus = 'employee' | 'contractor' | 'associate';

export type DocumentKind = 'identity' | 'vca' | 'bce';

export type DocumentState = 'missing' | 'valid' | 'expired' | 'expiring';

export interface WorkerDocumentData {
  id: string;
  kind: DocumentKind;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  expiresAt: string | null;
  verified?: boolean;
  url?: string | null;
  base64?: string | null;
  notes?: string | null;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface TeamAssignment {
  teamId: string;
  role: string;
}

export interface ChargesSettings {
  type: 'amount' | 'percentage';
  value: number | null;
}

export interface WorkerProfileData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  nationalId: string;
  status: WorkerStatus | null;
  vatNumber: string;
  hourlyRate: number | null;
  charges: ChargesSettings;
  includeInExport: boolean;
  documents: Record<DocumentKind, WorkerDocumentData | null>;
  teamAssignments: TeamAssignment[];
  hoursByMonth: Record<string, number>;
  createdAt: string;
  updatedAt: string;
  notes?: string | null;
}

export interface ExportSettings {
  month: string;
  hoursByWorker: Record<string, number>;
}

export interface ComplianceBreakdownItem {
  label: string;
  weight: number;
  earned: boolean;
}

export interface ComplianceResult {
  score: number;
  color: 'green' | 'orange' | 'red';
  breakdown: ComplianceBreakdownItem[];
}

export interface WorkerCardSummary {
  id: string;
  fullName: string;
  email: string;
  statusLabel: string;
  compliance: ComplianceResult;
  documentStates: Record<DocumentKind, DocumentState>;
  badge: {
    label: string;
    tone: 'green' | 'orange' | 'red' | 'gray';
  };
  missingFields: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

export type WorkerView = 'list' | 'profile' | 'export';
