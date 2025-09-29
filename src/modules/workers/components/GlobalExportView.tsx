import { useEffect, useMemo, useState } from 'react';
import { downloadCsv } from '../download';
import { exportWorkerCostsXlsx } from '../exporters';
import { computeCompliance, formatCurrency } from '../utils';
import { useAppStore } from '../../../state/appStore';
import { WorkerDocumentRecord, WorkerRecord } from '../../../data/types';
import { WorkerProfile } from '../types';

const mapDocuments = (documents: WorkerDocumentRecord[] | undefined): WorkerProfile['documents'] => {
  const docByKind = (kind: 'identity' | 'vca') => documents?.find((doc) => doc.kind === kind) ?? null;
  return {
    identity: docByKind('identity'),
    vca: docByKind('vca'),
  };
};

const toProfile = (worker: WorkerRecord, docs: WorkerDocumentRecord[] | undefined): WorkerProfile => ({
  ...worker,
  documents: mapDocuments(docs),
});

const GlobalExportView = () => {
  const {
    state: { workers, company, exportMonth, documents },
    actions: { setExportMonth, setWorkerHours, setSelectedWorkerId, showToast },
  } = useAppStore();
  const [hoursDraft, setHoursDraft] = useState<Record<string, string>>({});

  const workerProfiles = useMemo(
    () => workers.map((worker) => toProfile(worker, documents[worker.id])),
    [workers, documents],
  );

  useEffect(() => {
    const map: Record<string, string> = {};
    workerProfiles.forEach((worker) => {
      const hours = worker.hoursByMonth[exportMonth];
      map[worker.id] = hours !== undefined && hours !== null ? String(hours) : '';
    });
    setHoursDraft(map);
  }, [workerProfiles, exportMonth]);

  const rows = useMemo(() => {
    return workerProfiles
      .filter((worker) => worker.includeInExport)
      .map((worker) => {
        const rawHours = worker.hoursByMonth[exportMonth];
        const hours = Number.isFinite(rawHours) ? Number(rawHours) : 0;
        const hourlyRate = worker.hourlyRate;
        const chargesValue = worker.chargesValue;
        const chargesAmount =
          hourlyRate !== null && worker.chargesType === 'percentage'
            ? Number.isFinite(chargesValue) && chargesValue !== null
              ? hourlyRate * (chargesValue / 100)
              : null
            : chargesValue;
        const totalCost =
          hourlyRate !== null && chargesAmount !== null
            ? (hourlyRate + chargesAmount) * hours
            : null;
        const compliance = computeCompliance(worker, company);
        const missingData = compliance.bceStatus !== 'valid' || hourlyRate === null || chargesAmount === null;
        return {
          worker,
          hours,
          hourlyRate,
          chargesAmount,
          totalCost,
          missingData,
        };
      });
  }, [workerProfiles, exportMonth, company]);

  const readyRows = rows.filter((row) => !row.missingData);

  const handleHoursBlur = (id: string) => {
    const value = Number(hoursDraft[id]);
    if (!Number.isFinite(value) || value < 0) {
      showToast('warning', 'Heures invalides, valeur ignorée.');
      return;
    }
    void setWorkerHours(id, exportMonth, value);
  };

  const handleExportCsv = () => {
    if (!readyRows.length) {
      showToast('warning', 'Complétez les informations coût + BCE avant l’export.');
      return;
    }
    const payload: string[][] = [
      ['Nom', 'Heures', 'Salaire horaire (€)', 'Charges / Taxes (€)', 'Coût total (€)'],
      ...readyRows.map((row) => [
        `${row.worker.firstName} ${row.worker.lastName}`.trim() || row.worker.email || 'Ouvrier',
        row.hours.toFixed(1),
        row.hourlyRate?.toFixed(2) ?? '',
        row.chargesAmount?.toFixed(2) ?? '',
        row.totalCost?.toFixed(2) ?? '',
      ]),
    ];
    downloadCsv(`export_${exportMonth}.csv`, payload);
    showToast('success', 'Export CSV généré.');
  };

  const handleExportXlsx = async () => {
    if (!readyRows.length) {
      showToast('warning', 'Complétez les informations coût + BCE avant l’export.');
      return;
    }
    await exportWorkerCostsXlsx(
      readyRows.map((row) => ({
        name: `${row.worker.firstName} ${row.worker.lastName}`.trim() || row.worker.email || 'Ouvrier',
        hours: row.hours,
        hourlyRate: row.hourlyRate,
        charges: row.chargesAmount,
        totalCost: row.totalCost,
      })),
      exportMonth,
    );
    showToast('success', 'Export XLSX généré.');
  };

  return (
    <section className="bg-white border rounded-2xl shadow-sm">
      <header className="px-6 py-4 border-b flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px]">
          <h2 className="text-xl font-semibold text-gray-900">Export mensuel</h2>
          <p className="text-sm text-gray-500">Vérifiez les coûts par ouvrier avant de générer les exports.</p>
        </div>
        <label className="text-sm text-gray-700">
          Mois / année
          <input
            type="month"
            value={exportMonth}
            onChange={(event) => setExportMonth(event.target.value)}
            className="ml-2 px-3 py-2 border rounded-xl"
          />
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={handleExportCsv}>
            Exporter CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportXlsx}>
            Exporter XLSX
          </button>
        </div>
      </header>

      {!rows.length ? (
        <div className="p-6 text-sm text-gray-500">
          Aucun ouvrier inclus. Activez l’option depuis l’onglet « Coûts & export » d’un profil.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Ouvrier</th>
                <th className="text-left px-6 py-3 font-medium">Heures</th>
                <th className="text-left px-6 py-3 font-medium">Salaire horaire (€)</th>
                <th className="text-left px-6 py-3 font-medium">Charges / Taxes (€)</th>
                <th className="text-left px-6 py-3 font-medium">Coût total (€)</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const fullName = `${row.worker.firstName} ${row.worker.lastName}`.trim() || row.worker.email || 'Ouvrier';
                return (
                  <tr key={row.worker.id} className={row.missingData ? 'bg-amber-50/40' : ''}>
                    <td className="px-6 py-3 whitespace-nowrap text-gray-900 font-medium">{fullName}</td>
                    <td className="px-6 py-3">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={hoursDraft[row.worker.id] ?? ''}
                        onChange={(event) => setHoursDraft((prev) => ({ ...prev, [row.worker.id]: event.target.value }))}
                        onBlur={() => handleHoursBlur(row.worker.id)}
                        className="w-24 px-3 py-1.5 border rounded-xl"
                      />
                    </td>
                    <td className="px-6 py-3 text-gray-700">{formatCurrency(row.hourlyRate)}</td>
                    <td className="px-6 py-3 text-gray-700">{formatCurrency(row.chargesAmount)}</td>
                    <td className="px-6 py-3 text-gray-900 font-semibold">
                      {row.totalCost !== null ? formatCurrency(row.totalCost) : '—'}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {row.missingData ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setSelectedWorkerId(row.worker.id)}
                        >
                          Compléter le profil
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600">Prêt pour export</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <footer className="px-6 py-4 border-t text-xs text-gray-500 flex flex-wrap gap-4">
        <span>{rows.length} ouvrier(s) sélectionné(s).</span>
        <span>{readyRows.length} prêt(s) pour export.</span>
      </footer>
    </section>
  );
};

export default GlobalExportView;
