import { ChangeEvent, useMemo, useState } from 'react';
import { useAppStore } from '../../state/appStore';
import { fileToDataUrl, formatDate, getBceStatus, inferDateFromFilename } from '../workers/utils';

interface CompanySettingsProps {
  onBackToWorkers: () => void;
}

const CompanySettings = ({ onBackToWorkers }: CompanySettingsProps) => {
  const {
    state: { company },
    actions: { saveCompanySettings, showToast },
  } = useAppStore();
  const [expiryDraft, setExpiryDraft] = useState(company.bceGlobal?.validUntil ?? '');

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const base64 = await fileToDataUrl(file);
    const inferredDate = inferDateFromFilename(file.name);
    await saveCompanySettings({
      bceGlobal: {
        fileName: file.name,
        fileSize: file.size,
        uploadedAt: new Date().toISOString(),
        validUntil: inferredDate,
        verifiedAt: null,
        base64,
      },
    });
    setExpiryDraft(inferredDate ?? '');
    event.target.value = '';
    showToast('success', 'Extrait BCE importé.');
  };

  const handleSetExpiry = async (value: string) => {
    setExpiryDraft(value);
    if (!company.bceGlobal) {
      return;
    }
    await saveCompanySettings({
      bceGlobal: {
        ...company.bceGlobal,
        validUntil: value || null,
        verifiedAt: value ? company.bceGlobal.verifiedAt : null,
      },
    });
  };

  const handleVerify = async () => {
    if (!company.bceGlobal) {
      showToast('warning', 'Ajoutez un extrait BCE avant de le marquer vérifié.');
      return;
    }
    if (!company.bceGlobal.validUntil) {
      showToast('warning', 'Renseignez la date de validité avant de vérifier.');
      return;
    }
    await saveCompanySettings({
      bceGlobal: {
        ...company.bceGlobal,
        verifiedAt: new Date().toISOString(),
      },
    });
    showToast('success', 'Extrait BCE marqué comme vérifié.');
  };

  const handleDelete = async () => {
    await saveCompanySettings({ bceGlobal: null });
    setExpiryDraft('');
    showToast('warning', 'Extrait BCE supprimé.');
  };

  const statusInfo = useMemo(() => {
    const status = getBceStatus(company);
    const label =
      status === 'valid'
        ? 'BCE vérifiée'
        : status === 'expired'
        ? 'Extrait expiré'
        : status === 'unverified'
        ? 'À vérifier'
        : 'Manquant';
    const tone =
      status === 'valid'
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : status === 'expired'
        ? 'bg-rose-100 text-rose-800 border-rose-200'
        : 'bg-amber-100 text-amber-800 border-amber-200';
    return { label, tone };
  }, [company]);

  return (
    <section className="space-y-6">
      <header className="bg-white border rounded-2xl shadow-sm p-6 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[240px]">
          <h1 className="text-2xl font-semibold text-gray-900">Paramètres → Entreprise</h1>
          <p className="text-sm text-gray-500">
            Gérez l’extrait BCE global et son statut de vérification.
          </p>
        </div>
        <button type="button" className="btn" onClick={onBackToWorkers}>
          Retour aux ouvriers
        </button>
      </header>

      <section className="bg-white border rounded-2xl shadow-sm p-6 space-y-4">
        <header className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <h2 className="text-lg font-semibold text-gray-900">Extrait BCE global</h2>
            <p className="text-sm text-gray-500">
              Importez l’extrait officiel pour que tous les profils puissent être vérifiés.
            </p>
          </div>
          <span className={`badge ${statusInfo.tone}`}>{statusInfo.label}</span>
        </header>

        <div className="flex flex-wrap gap-3 items-center">
          <label className="btn">
            Importer un extrait BCE
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleUpload} className="sr-only" />
          </label>
          {company.bceGlobal ? (
            <span className="text-sm text-gray-600">
              {company.bceGlobal.fileName} · Uploadé le {formatDate(company.bceGlobal.uploadedAt)}
            </span>
          ) : (
            <span className="text-sm text-gray-400">Aucun fichier enregistré.</span>
          )}
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-sm text-gray-700">
            Valide jusqu’au
            <input
              type="date"
              value={expiryDraft}
              onChange={(event) => handleSetExpiry(event.target.value)}
              className="mt-1 px-3 py-2 border rounded-xl"
            />
          </label>
          <button type="button" className="btn" onClick={handleVerify}>
            Marquer comme vérifié
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={!company.bceGlobal}>
            Supprimer
          </button>
        </div>
      </section>
    </section>
  );
};

export default CompanySettings;
