import { CompanySettings, Team, WorkerProfile } from './types';

const WORKERS_KEY = 'chronnix.workers';
const TEAMS_KEY = 'chronnix.teams';
const COMPANY_KEY = 'chronnix.company';

const isBrowser = typeof window !== 'undefined';

const safeParse = <T>(value: string | null): T | null => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.error('storage: parse error', error);
    return null;
  }
};

export const loadWorkers = (): WorkerProfile[] => {
  if (!isBrowser) {
    return [];
  }
  return safeParse<WorkerProfile[]>(window.localStorage.getItem(WORKERS_KEY)) ?? [];
};

export const persistWorkers = (workers: WorkerProfile[]): void => {
  if (!isBrowser) {
    return;
  }
  window.localStorage.setItem(WORKERS_KEY, JSON.stringify(workers));
};

export const loadTeams = (): Team[] => {
  if (!isBrowser) {
    return [];
  }
  return safeParse<Team[]>(window.localStorage.getItem(TEAMS_KEY)) ?? [];
};

export const persistTeams = (teams: Team[]): void => {
  if (!isBrowser) {
    return;
  }
  window.localStorage.setItem(TEAMS_KEY, JSON.stringify(teams));
};

export const loadCompanySettings = (): CompanySettings | null => {
  if (!isBrowser) {
    return null;
  }
  return safeParse<CompanySettings>(window.localStorage.getItem(COMPANY_KEY));
};

export const persistCompanySettings = (settings: CompanySettings): void => {
  if (!isBrowser) {
    return;
  }
  window.localStorage.setItem(COMPANY_KEY, JSON.stringify(settings));
};
