import { useEffect, useMemo, useState } from 'react';
import { WorkerProfile } from '../../types';
import { useAppStore } from '../../../../state/appStore';
import { formatCurrency } from '../../utils';

interface CostsTabProps {
  worker: WorkerProfile;
}

const CostsTab = ({ worker }: CostsTabProps) => {
  const {
    actions: { updateWorker, toggleIncludeInExport, setWorkerHours, showToast },
    state: { exportMonth },
  } = useAppStore();
  const [hourlyRate, setHourlyRate] = useState<string>(worker.hourlyRate !== null ? String(worker.hourlyRate) : '');
  const [chargesType, setChargesType] = useState(worker.chargesType);
  const [chargesValue, setChargesValue] = useState<string>(worker.chargesValue !== null ? String(worker.chargesValue) : '');

  useEffect(() => {
    setHourlyRate(worker.hourlyRate !== null ? String(worker.hourlyRate) : '');
    setChargesType(worker.chargesType);
    setChargesValue(worker.chargesValue !== null ? String(worker.chargesValue) : '');
  }, [worker]);

  const parsedHourlyRate = Number(hourlyRate);
  const parsedCharges = Number(chargesValue);

  const chargesAmount = useMemo(() => {
    if (!Number.isFinite(parsedHourlyRate) || !Number.isFinite(parsedCharges)) {
      return null;
    }
    if (chargesType === 'amount') {
      return parsedCharges;
    }
    return parsedHourlyRate * (parsedCharges / 100);
  }, [parsedHourlyRate, parsedCharges, chargesType]);

  const totalCost = useMemo(() => {
    if (!Number.isFinite(parsedHourlyRate) || chargesAmount === null) {
      return null;
    }
    return parsedHourlyRate + chargesAmount;
  }, [parsedHourlyRate, chargesAmount]);

  const handleSave = async () => {
    await updateWorker(worker.id, {
      hourlyRate: Number.isFinite(parsedHourlyRate) ? parsedHourlyRate : null,
      chargesType,
      chargesValue: Number.isFinite(parsedCharges) ? parsedCharges : null,
    });
    showToast('success', 'Coûts mis à jour.');
  };

  const handleIncludeChange = async (include: boolean) => {
    await toggleIncludeInExport(worker.id, include);
  };

  const handleHoursChange = async (value: string) => {
    const hours = Number(value);
    if (!Number.isFinite(hours) || hours < 0) {
      return;
    }
    await setWorkerHours(worker.id, exportMonth, hours);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm text-gray-700">
          Salaire horaire (€)
          <input
            type="number"
            step="0.5"
            min="0"
            value={hourlyRate}
            onChange={(event) => setHourlyRate(event.target.value)}
            className="mt-1 w-full px-3 py-2 border rounded-xl"
            placeholder="0,00"
          />
        </label>
        <label className="text-sm text-gray-700">
          Charges / Taxes
          <div className="mt-1 flex gap-2">
            <select
              value={chargesType}
              onChange={(event) => setChargesType(event.target.value as typeof chargesType)}
              className="px-3 py-2 border rounded-xl"
            >
              <option value="amount">Montant (€)</option>
              <option value="percentage">Pourcentage (%)</option>
            </select>
            <input
              type="number"
              step="0.5"
              min="0"
              value={chargesValue}
              onChange={(event) => setChargesValue(event.target.value)}
              className="flex-1 px-3 py-2 border rounded-xl"
              placeholder="0"
            />
          </div>
        </label>
      </div>

      <div className="bg-slate-50 border rounded-2xl p-4 space-y-2 text-sm text-gray-600">
        <div className="flex justify-between">
          <span>Charges estimées</span>
          <strong>{chargesAmount !== null ? formatCurrency(chargesAmount) : '—'}</strong>
        </div>
        <div className="flex justify-between text-base text-gray-700">
          <span>Coût total estimé</span>
          <strong>{totalCost !== null ? formatCurrency(totalCost) : '—'}</strong>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <label className="text-sm text-gray-700">
          Heures déclarées ({exportMonth})
          <input
            type="number"
            step="0.5"
            min="0"
            value={worker.hoursByMonth[exportMonth] ?? ''}
            onChange={(event) => void handleHoursChange(event.target.value)}
            className="mt-1 w-40 px-3 py-2 border rounded-xl"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            id={`include-export-${worker.id}`}
            type="checkbox"
            checked={worker.includeInExport}
            onChange={(event) => void handleIncludeChange(event.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
          <span>Inclure cet ouvrier dans l’export mensuel</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          Enregistrer
        </button>
      </div>
    </div>
  );
};

export default CostsTab;
