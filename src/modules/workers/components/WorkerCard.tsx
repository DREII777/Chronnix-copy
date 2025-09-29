import { CompanySettings, WorkerProfile } from '../types';
import { computeCompliance, formatPercent, getDocumentState } from '../utils';

interface WorkerCardProps {
  worker: WorkerProfile;
  company: CompanySettings;
  selected: boolean;
  onSelect: () => void;
  onOpenCompanySettings: () => void;
}

const statusLabel = (status: WorkerProfile['status']): string => {
  switch (status) {
    case 'employee':
      return 'Salarié';
    case 'contractor':
      return 'Indépendant';
    case 'associate':
      return 'Associé';
    default:
      return 'Statut à préciser';
  }
};

const badgeTone = (tone: 'green' | 'orange' | 'red' | 'gray') => {
  switch (tone) {
    case 'green':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'orange':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'red':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

const WorkerCard = ({ worker, company, selected, onSelect, onOpenCompanySettings }: WorkerCardProps) => {
  const compliance = computeCompliance(worker, company);
  const fullName = `${worker.firstName} ${worker.lastName}`.trim() || 'Ouvrier sans nom';
  const email = worker.email || 'Email manquant';
  const identityState = getDocumentState(worker.documents.identity);
  const vcaState = getDocumentState(worker.documents.vca);

  const states = [identityState, vcaState];
  let badge: { label: string; tone: 'green' | 'orange' | 'red' | 'gray' } = { label: 'OK', tone: 'green' };
  if (states.includes('expired')) {
    badge = { label: 'Expiré', tone: 'red' };
  } else if (states.includes('missing')) {
    badge = { label: 'Manquant', tone: 'red' };
  } else if (states.includes('expiring')) {
    badge = { label: 'Expire bientôt', tone: 'orange' };
  }

  const progressColor =
    compliance.color === 'green' ? 'bg-emerald-500' : compliance.color === 'orange' ? 'bg-amber-500' : 'bg-rose-500';

  const bceBadge = () => {
    switch (compliance.bceStatus) {
      case 'valid':
        return <span className={`badge ${badgeTone('green')}`}>BCE vérifiée (global)</span>;
      case 'missing':
        return (
          <button type="button" className={`badge ${badgeTone('red')} underline`} onClick={onOpenCompanySettings}>
            BCE manquante
          </button>
        );
      case 'expired':
        return (
          <button type="button" className={`badge ${badgeTone('red')} underline`} onClick={onOpenCompanySettings}>
            BCE expirée
          </button>
        );
      default:
        return (
          <button type="button" className={`badge ${badgeTone('orange')} underline`} onClick={onOpenCompanySettings}>
            BCE à vérifier
          </button>
        );
    }
  };

  return (
    <article
      className={`border rounded-2xl shadow-sm p-4 space-y-4 transition ring-offset-2 ${
        selected ? 'ring-2 ring-sky-400 bg-sky-50/40 border-sky-200' : 'border-slate-200 bg-white'
      }`}
    >
      <header className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-lg text-gray-900 truncate">{fullName}</h2>
          <p className={`text-sm truncate ${worker.email ? 'text-gray-500' : 'text-rose-600'}`}>{email}</p>
        </div>
        <span className={`badge ${badgeTone(badge.tone)}`}>{badge.label}</span>
      </header>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span className="px-2 py-1 rounded-full border bg-slate-50">{statusLabel(worker.status)}</span>
        {worker.status === 'contractor' && !worker.vatNumber ? (
          <span className="px-2 py-1 rounded-full border bg-rose-50 text-rose-700">TVA manquante</span>
        ) : null}
        {bceBadge()}
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>Conformité</span>
          <span className="font-medium text-gray-700">{formatPercent(compliance.score)}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
          <div className={`${progressColor} h-full transition-all`} style={{ width: `${compliance.score}%` }} />
        </div>
      </div>

      <ul className="flex flex-wrap gap-2 text-xs">
        <li className={`badge ${badgeTone(identityState === 'valid' ? 'green' : identityState === 'expiring' ? 'orange' : 'red')}`}>
          CI
        </li>
        <li className={`badge ${badgeTone(vcaState === 'valid' ? 'green' : vcaState === 'expiring' ? 'orange' : 'red')}`}>
          VCA
        </li>
      </ul>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary flex-1" onClick={onSelect}>
          Voir le profil
        </button>
      </div>
    </article>
  );
};

export default WorkerCard;
