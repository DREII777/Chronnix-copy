import { CompanySettings, WorkerProfile } from '../types';
import WorkerCard from './WorkerCard';

interface WorkerListProps {
  workers: WorkerProfile[];
  company: CompanySettings;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenCompanySettings: () => void;
}

const WorkerList = ({ workers, company, selectedId, onSelect, onOpenCompanySettings }: WorkerListProps) => {
  if (!workers.length) {
    return (
      <div className="bg-white border rounded-2xl shadow-sm p-6 text-sm text-gray-500">
        Aucun ouvrier ne correspond à ces filtres. Ajoutez un profil ou ajustez la recherche.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {workers.map((worker) => (
        <WorkerCard
          key={worker.id}
          worker={worker}
          company={company}
          selected={worker.id === selectedId}
          onSelect={() => onSelect(worker.id)}
          onOpenCompanySettings={onOpenCompanySettings}
        />
      ))}
    </div>
  );
};

export default WorkerList;
