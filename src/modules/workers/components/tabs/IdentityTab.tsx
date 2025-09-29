import { useEffect, useMemo, useState } from 'react';
import { WorkerProfile, WorkerStatus } from '../../types';
import { useAppStore } from '../../../../state/appStore';

interface IdentityTabProps {
  worker: WorkerProfile;
}

const statusOptions: { value: WorkerStatus; label: string }[] = [
  { value: 'employee', label: 'Salarié' },
  { value: 'contractor', label: 'Indépendant' },
  { value: 'associate', label: 'Associé' },
];

const IdentityTab = ({ worker }: IdentityTabProps) => {
  const {
    actions: { updateWorker, showToast },
  } = useAppStore();
  const [form, setForm] = useState({
    firstName: worker.firstName,
    lastName: worker.lastName,
    email: worker.email,
    nationalId: worker.nationalId,
    status: worker.status as WorkerStatus | null,
    vatNumber: worker.vatNumber,
  });

  useEffect(() => {
    setForm({
      firstName: worker.firstName,
      lastName: worker.lastName,
      email: worker.email,
      nationalId: worker.nationalId,
      status: worker.status as WorkerStatus | null,
      vatNumber: worker.vatNumber,
    });
  }, [worker]);

  const isDirty = useMemo(
    () =>
      form.firstName !== worker.firstName ||
      form.lastName !== worker.lastName ||
      form.email !== worker.email ||
      form.nationalId !== worker.nationalId ||
      form.status !== worker.status ||
      form.vatNumber !== worker.vatNumber,
    [form, worker],
  );

  const vatRequired = form.status === 'contractor';
  const vatMissing = vatRequired && !form.vatNumber;

  const handleChange = (key: keyof typeof form, value: string | WorkerStatus | null) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    if (vatMissing) {
      return;
    }
    void updateWorker(worker.id, {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      nationalId: form.nationalId,
      status: form.status,
      vatNumber: form.status === 'contractor' ? form.vatNumber : '',
    }).then(() => showToast('success', 'Identité mise à jour.'));
  };

  const handleReset = () => {
    setForm({
      firstName: worker.firstName,
      lastName: worker.lastName,
      email: worker.email,
      nationalId: worker.nationalId,
      status: worker.status as WorkerStatus | null,
      vatNumber: worker.vatNumber,
    });
  };

  return (
    <form className="space-y-6" onSubmit={(event) => event.preventDefault()}>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-sm text-gray-700 gap-1">
          Prénom
          <input
            value={form.firstName}
            onChange={(event) => handleChange('firstName', event.target.value)}
            className="px-3 py-2 border rounded-xl"
            placeholder="Prénom"
          />
        </label>
        <label className="flex flex-col text-sm text-gray-700 gap-1">
          Nom
          <input
            value={form.lastName}
            onChange={(event) => handleChange('lastName', event.target.value)}
            className="px-3 py-2 border rounded-xl"
            placeholder="Nom"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-sm text-gray-700 gap-1">
          Email
          <input
            type="email"
            value={form.email}
            onChange={(event) => handleChange('email', event.target.value)}
            className="px-3 py-2 border rounded-xl"
            placeholder="email@exemple.com"
          />
        </label>
        <label className="flex flex-col text-sm text-gray-700 gap-1">
          Numéro national
          <input
            value={form.nationalId}
            onChange={(event) => handleChange('nationalId', event.target.value)}
            className="px-3 py-2 border rounded-xl"
            placeholder="00.00.00-000.00"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-sm text-gray-700 gap-1">
          Statut
          <select
            value={form.status ?? ''}
            onChange={(event) => handleChange('status', (event.target.value || null) as WorkerStatus | null)}
            className="px-3 py-2 border rounded-xl"
          >
            <option value="">Choisir un statut</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {vatRequired ? (
          <label className="flex flex-col text-sm text-gray-700 gap-1">
            Numéro de TVA (obligatoire pour indépendants)
            <input
              value={form.vatNumber}
              onChange={(event) => handleChange('vatNumber', event.target.value)}
              className={`px-3 py-2 border rounded-xl ${vatMissing ? 'border-rose-400' : ''}`}
              placeholder="BE0123456789"
            />
            {vatMissing ? <span className="text-xs text-rose-600">Renseignez la TVA pour valider le profil indépendant.</span> : null}
          </label>
        ) : (
          <div className="text-sm text-gray-500 self-end">TVA non requise pour ce statut.</div>
        )}
      </div>

      <div className="flex gap-2">
        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={!isDirty || vatMissing}>
          Enregistrer
        </button>
        <button type="button" className="btn" onClick={handleReset} disabled={!isDirty}>
          Annuler
        </button>
      </div>
    </form>
  );
};

export default IdentityTab;
