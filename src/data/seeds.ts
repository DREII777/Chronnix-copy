import {
  CompanySettingsRecord,
  ProjectRecord,
  ProjectWorkerRecord,
  TeamRecord,
  TimeEntryRecord,
  WorkerDocumentRecord,
  WorkerRecord,
  WorkerStatus,
} from './types';

const randomId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(16).slice(2, 10);

const todayIso = () => new Date().toISOString();

const buildWorker = (overrides: Partial<WorkerRecord> & { firstName: string; lastName: string; status: WorkerStatus }): WorkerRecord => {
  const now = todayIso();
  return {
    id: overrides.id ?? `worker-${randomId()}`,
    firstName: overrides.firstName,
    lastName: overrides.lastName,
    email: overrides.email ?? '',
    nationalId: overrides.nationalId ?? '',
    status: overrides.status,
    vatNumber: overrides.vatNumber ?? '',
    hourlyRate: overrides.hourlyRate ?? null,
    chargesType: overrides.chargesType ?? 'amount',
    chargesValue: overrides.chargesValue ?? null,
    includeInExport: overrides.includeInExport ?? true,
    teamAssignments: overrides.teamAssignments ?? [],
    hoursByMonth: overrides.hoursByMonth ?? {},
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  };
};

const buildTeam = (name: string, color: string): TeamRecord => ({
  id: `team-${randomId()}`,
  name,
  color,
  createdAt: todayIso(),
});

const buildProject = (name: string, client: string | null, billRate: number | null): ProjectRecord => ({
  id: `project-${randomId()}`,
  name,
  client,
  billRate,
  defaultDailyHours: 8,
  archived: false,
  createdAt: todayIso(),
});

export const seedWorkers = (): WorkerRecord[] => [
  (() => {
    const monthKey = new Date().toISOString().slice(0, 7);
    return buildWorker({
      id: 'worker-claire-martin',
      firstName: 'Claire',
      lastName: 'Martin',
      email: 'claire.martin@example.com',
      nationalId: '89.12.45-789.32',
      status: 'employee',
      hourlyRate: 32,
      chargesType: 'percentage',
      chargesValue: 22,
      teamAssignments: [{ teamId: 'team-chantier', role: "Cheffe d'équipe" }],
      hoursByMonth: {
        [monthKey]: 168,
      },
    });
  })(),
  (() => {
    const monthKey = new Date().toISOString().slice(0, 7);
    return buildWorker({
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
      teamAssignments: [{ teamId: 'team-atelier', role: 'Ouvrier' }],
      hoursByMonth: {
        [monthKey]: 140,
      },
    });
  })(),
  (() => {
    const monthKey = new Date().toISOString().slice(0, 7);
    return buildWorker({
      id: 'worker-sofia-almeida',
      firstName: 'Sofia',
      lastName: 'Almeida',
      email: '',
      nationalId: '',
      status: 'associate',
      hourlyRate: 28,
      chargesType: 'amount',
      chargesValue: 6,
      includeInExport: false,
      hoursByMonth: {
        [monthKey]: 110,
      },
    });
  })(),
];

export const seedTeams = (): TeamRecord[] => [
  { id: 'team-atelier', name: 'Atelier', color: '#2563EB', createdAt: todayIso() },
  { id: 'team-chantier', name: 'Chantier Bruxelles', color: '#F97316', createdAt: todayIso() },
  buildTeam('Maintenance', '#22C55E'),
];

export const seedProjects = (): ProjectRecord[] => [
  { id: 'project-halle', name: 'Chantier Halle', client: 'Ville de Halle', billRate: 58, defaultDailyHours: 8, archived: false, createdAt: todayIso() },
  { id: 'project-nivelles', name: 'Rénovation Nivelles', client: 'Nivelles Habitat', billRate: 62, defaultDailyHours: 7, archived: false, createdAt: todayIso() },
];

export const seedProjectWorkers = (): ProjectWorkerRecord[] => [
  { projectId: 'project-halle', workerId: 'worker-claire-martin' },
  { projectId: 'project-halle', workerId: 'worker-lucas-dupont' },
  { projectId: 'project-nivelles', workerId: 'worker-claire-martin' },
];

export const seedTimeEntries = (): TimeEntryRecord[] => {
  const entries: TimeEntryRecord[] = [];
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = today.getFullYear();
  const days = Math.min(5, new Date(year, today.getMonth() + 1, 0).getDate());
  for (let day = 1; day <= days; day += 1) {
    const date = `${year}-${month}-${String(day).padStart(2, '0')}`;
    entries.push({
      id: `entry-${randomId()}`,
      projectId: 'project-halle',
      workerId: 'worker-claire-martin',
      workDate: date,
      hours: 8,
      status: 'worked',
      note: null,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    });
    entries.push({
      id: `entry-${randomId()}`,
      projectId: 'project-halle',
      workerId: 'worker-lucas-dupont',
      workDate: date,
      hours: 7.5,
      status: 'worked',
      note: null,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    });
  }
  return entries;
};

export const seedDocuments = (): WorkerDocumentRecord[] => [];

export const seedCompanySettings = (): CompanySettingsRecord => ({
  bceGlobal: null,
});
