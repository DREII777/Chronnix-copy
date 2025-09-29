import { CompanySettings, ComplianceBreakdownItem, ComplianceResult, WorkerDocument, WorkerProfile } from './types';
import { WorkerDocumentRecord, WorkerRecord } from '../../data/types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const randomId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(16).slice(2, 10);

export const toWorkerDocuments = (documents: WorkerDocumentRecord[] | undefined): WorkerProfile['documents'] => {
  const byKind = (kind: WorkerDocument['kind']) => documents?.find((doc) => doc.kind === kind) ?? null;
  return {
    identity: byKind('identity'),
    vca: byKind('vca'),
  };
};

export const toWorkerProfile = (worker: WorkerRecord, documents: WorkerDocumentRecord[] | undefined): WorkerProfile => ({
  ...worker,
  documents: toWorkerDocuments(documents),
});

export const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

export const inferDateFromFilename = (fileName: string): string | null => {
  const match = fileName.match(/(20\d{2})[-_./]?(0[1-9]|1[0-2])[-_./]?(0[1-9]|[12][0-9]|3[01])/);
  if (!match) {
    return null;
  }
  const [, year, month, day] = match;
  return `${year}-${month}-${day}`;
};

export const getDocumentState = (document: WorkerDocument | null): 'missing' | 'valid' | 'expired' | 'expiring' => {
  if (!document) {
    return 'missing';
  }
  if (!document.validUntil) {
    return 'missing';
  }
  const expiry = new Date(document.validUntil);
  if (Number.isNaN(expiry.getTime())) {
    return 'missing';
  }
  const today = new Date();
  const diff = expiry.getTime() - today.setHours(0, 0, 0, 0);
  if (diff < 0) {
    return 'expired';
  }
  if (diff <= 30 * MS_PER_DAY) {
    return 'expiring';
  }
  return 'valid';
};

export const getBceStatus = (company: CompanySettings): 'valid' | 'missing' | 'expired' | 'unverified' => {
  const document = company.bceGlobal;
  if (!document) {
    return 'missing';
  }
  if (!document.validUntil) {
    return 'unverified';
  }
  const expiry = new Date(document.validUntil);
  if (Number.isNaN(expiry.getTime()) || expiry.getTime() < Date.now()) {
    return 'expired';
  }
  if (!document.verifiedAt) {
    return 'unverified';
  }
  return 'valid';
};

export const computeCompliance = (worker: WorkerProfile, company: CompanySettings): ComplianceResult => {
  const identityState = getDocumentState(worker.documents.identity);
  const vcaState = getDocumentState(worker.documents.vca);
  const bceStatus = getBceStatus(company);

  const hasEmail = Boolean(worker.email);
  const hasNationalId = Boolean(worker.nationalId);
  const hasStatus = Boolean(worker.status);
  const vatRequired = worker.status === 'contractor';
  const hasVat = vatRequired ? Boolean(worker.vatNumber) : true;
  const hasRates = worker.hourlyRate !== null && worker.chargesValue !== null;

  const docValid = (state: ReturnType<typeof getDocumentState>) => state === 'valid' || state === 'expiring';

  const breakdown: ComplianceBreakdownItem[] = [
    { label: 'Email renseigné', weight: 10, earned: hasEmail },
    { label: 'Numéro national présent', weight: 10, earned: hasNationalId },
    { label: 'Statut défini', weight: 10, earned: hasStatus },
    { label: 'TVA renseignée si indépendant', weight: 10, earned: hasVat },
    { label: "Carte d'identité valide", weight: 20, earned: docValid(identityState) },
    { label: 'Certificat VCA valide', weight: 20, earned: docValid(vcaState) },
    { label: 'Extrait BCE global vérifié', weight: 10, earned: bceStatus === 'valid' },
    { label: 'Coûts renseignés', weight: 10, earned: hasRates },
  ];

  const score = breakdown.reduce((sum, item) => (item.earned ? sum + item.weight : sum), 0);
  const color = score >= 90 ? 'green' : score >= 60 ? 'orange' : 'red';

  return { score, color, breakdown, bceStatus };
};

export const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(Number(value));
};

export const formatPercent = (value: number): string => `${Math.round(value)}%`;

export const formatDate = (value: string | null | undefined): string => {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-BE').format(date);
};

export const todayIso = (): string => new Date().toISOString().slice(0, 10);
