import { CompanySettings, Team, WorkerDocument, WorkerProfile, WorkerStatus } from './types';

const randomId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(16).slice(2, 10));

const buildDocument = (partial: Partial<WorkerDocument> & { kind: WorkerDocument['kind'] }): WorkerDocument => ({
  id: partial.id ?? `doc-${randomId()}`,
  kind: partial.kind,
  fileName: partial.fileName ?? 'document.pdf',
  fileSize: partial.fileSize ?? 0,
  uploadedAt: partial.uploadedAt ?? new Date().toISOString(),
  expiresAt: partial.expiresAt ?? null,
  base64: partial.base64 ?? null,
});

const currentMonth = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const previousMonth = () => {
  const today = new Date();
  today.setMonth(today.getMonth() - 1);
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const buildWorker = (
  partial: Partial<WorkerProfile> & {
    firstName: string;
    lastName: string;
    status: WorkerStatus | null;
    email?: string;
  },
): WorkerProfile => {
  const now = new Date().toISOString();
  const month = currentMonth();
  const prev = previousMonth();
  return {
    id: partial.id ?? `worker-${randomId()}`,
    firstName: partial.firstName,
    lastName: partial.lastName,
    email: partial.email ?? '',
    nationalId: partial.nationalId ?? '',
    status: partial.status,
    vatNumber: partial.vatNumber ?? '',
    hourlyRate: partial.hourlyRate ?? null,
    chargesType: partial.chargesType ?? 'amount',
    chargesValue: partial.chargesValue ?? null,
    includeInExport: partial.includeInExport ?? true,
    documents: {
      identity: partial.documents?.identity ?? null,
      vca: partial.documents?.vca ?? null,
    },
    teamAssignments: partial.teamAssignments ?? [],
    hoursByMonth: {
      [month]: partial.hoursByMonth?.[month] ?? 0,
      [prev]: partial.hoursByMonth?.[prev] ?? 0,
    },
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
};

export const seedTeams = (): Team[] => [
  { id: 'team-atelier', name: 'Atelier', color: '#2563EB', createdAt: new Date().toISOString() },
  { id: 'team-chantier', name: 'Chantier Bruxelles', color: '#F97316', createdAt: new Date().toISOString() },
  { id: 'team-maintenance', name: 'Maintenance', color: '#22C55E', createdAt: new Date().toISOString() },
];

export const seedWorkers = (): WorkerProfile[] => {
  const now = new Date().toISOString();
  return [
    buildWorker({
      id: 'worker-claire-martin',
      firstName: 'Claire',
      lastName: 'Martin',
      email: 'claire.martin@example.com',
      nationalId: '89.12.45-789.32',
      status: 'employee',
      hourlyRate: 32,
      chargesType: 'percentage',
      chargesValue: 22,
      documents: {
        identity: buildDocument({ kind: 'identity', fileName: 'CI_Claire_2026-04-30.pdf', expiresAt: '2026-04-30', uploadedAt: now }),
        vca: buildDocument({ kind: 'vca', fileName: 'VCA_Claire_2025-11-15.pdf', expiresAt: '2025-11-15', uploadedAt: now }),
      },
      teamAssignments: [{ teamId: 'team-chantier', role: "Cheffe d'équipe" }],
      hoursByMonth: { [currentMonth()]: 168, [previousMonth()]: 152 },
    }),
    buildWorker({
      id: 'worker-lucas-dupont',
      firstName: 'Lucas',
      lastName: 'Dupont',
      email: 'lucas.dupont@example.com',
      nationalId: '91.06.12-456.11',
      status: 'contractor',
      vatNumber: '',
      hourlyRate: 40,
      chargesType: 'percentage',
      chargesValue: 15,
      documents: {
        identity: buildDocument({ kind: 'identity', fileName: 'CI_Lucas_2024-02-10.pdf', expiresAt: '2024-02-10', uploadedAt: now }),
        vca: null,
      },
      teamAssignments: [{ teamId: 'team-atelier', role: 'Ouvrier' }],
      hoursByMonth: { [currentMonth()]: 140, [previousMonth()]: 162 },
    }),
    buildWorker({
      id: 'worker-sofia-almeida',
      firstName: 'Sofia',
      lastName: 'Almeida',
      email: '',
      nationalId: '',
      status: 'associate',
      hourlyRate: 28,
      chargesType: 'amount',
      chargesValue: 6,
      documents: {
        identity: null,
        vca: buildDocument({ kind: 'vca', fileName: 'VCA_Sofia_2024-09-01.pdf', expiresAt: '2024-09-01', uploadedAt: now }),
      },
      teamAssignments: [],
      hoursByMonth: { [currentMonth()]: 110, [previousMonth()]: 124 },
      includeInExport: false,
    }),
    buildWorker({
      id: 'worker-niels-vermeulen',
      firstName: 'Niels',
      lastName: 'Vermeulen',
      email: 'niels.v@example.com',
      nationalId: '94.03.22-234.88',
      status: 'contractor',
      vatNumber: 'BE0123456789',
      hourlyRate: null,
      chargesType: 'amount',
      chargesValue: null,
      documents: {
        identity: buildDocument({ kind: 'identity', fileName: 'CI_Niels_2024-12-31.pdf', expiresAt: '2024-12-31', uploadedAt: now }),
        vca: null,
      },
      teamAssignments: [{ teamId: 'team-chantier', role: 'Apprenti' }],
      hoursByMonth: { [currentMonth()]: 90, [previousMonth()]: 86 },
    }),
  ];
};

export const seedCompanySettings = (): CompanySettings => ({
  bceDocument: null,
  verifiedAt: null,
});
