export type WorkerStatus = 'employee' | 'contractor' | 'associate';

export type DocumentKind = 'identity' | 'vca';

export interface WorkerDocument {
  id: string;
  kind: DocumentKind;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  validUntil: string | null;
  base64: string | null;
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

export type ChargesType = 'amount' | 'percentage';

export interface WorkerProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  nationalId: string;
  status: WorkerStatus | null;
  vatNumber: string;
  hourlyRate: number | null;
  chargesType: ChargesType;
  chargesValue: number | null;
  includeInExport: boolean;
  documents: Record<DocumentKind, WorkerDocument | null>;
  teamAssignments: TeamAssignment[];
  hoursByMonth: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyBceDocument {
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  validUntil: string | null;
  verifiedAt: string | null;
  base64: string | null;
}

export interface CompanySettings {
  bceGlobal: CompanyBceDocument | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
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
  bceStatus: 'valid' | 'missing' | 'expired' | 'unverified';
}
