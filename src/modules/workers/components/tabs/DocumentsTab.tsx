import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { WorkerProfile } from '../../types';
import { useAppStore } from '../../../../state/appStore';
import { inferDateFromFilename, formatDate, getDocumentState, fileToDataUrl, getBceStatus } from '../../utils';

interface DocumentsTabProps {
  worker: WorkerProfile;
  onOpenCompanySettings: () => void;
}

const statusTone = (state: ReturnType<typeof getDocumentState>) => {
  switch (state) {
    case 'valid':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'expiring':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'expired':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

const DocumentsTab = ({ worker, onOpenCompanySettings }: DocumentsTabProps) => {
  const {
    state: { company },
    actions: { saveDocument, deleteDocument, showToast },
  } = useAppStore();

  const identityState = getDocumentState(worker.documents.identity);
  const vcaState = getDocumentState(worker.documents.vca);

  const [identityExpiry, setIdentityExpiry] = useState(worker.documents.identity?.validUntil ?? '');
  const [vcaExpiry, setVcaExpiry] = useState(worker.documents.vca?.validUntil ?? '');

  useEffect(() => {
    setIdentityExpiry(worker.documents.identity?.validUntil ?? '');
    setVcaExpiry(worker.documents.vca?.validUntil ?? '');
  }, [worker.documents.identity, worker.documents.vca]);

  const handleUpload = async (kind: keyof WorkerProfile['documents'], event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const base64 = await fileToDataUrl(file);
    const inferred = inferDateFromFilename(file.name);
    await saveDocument(worker.id, {
      workerId: worker.id,
      id: `doc-${worker.id}-${kind}`,
      kind,
      fileName: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      validUntil: inferred,
      base64,
    });
    if (kind === 'identity') {
      setIdentityExpiry(inferred ?? '');
    } else {
      setVcaExpiry(inferred ?? '');
    }
    event.target.value = '';
    showToast('success', 'Document importé.');
  };

  const handleSetExpiry = async (kind: keyof WorkerProfile['documents'], value: string) => {
    const document = worker.documents[kind];
    if (!document) {
      return;
    }
    await saveDocument(worker.id, { ...document, workerId: worker.id, validUntil: value || null });
    if (kind === 'identity') {
      setIdentityExpiry(value);
    } else {
      setVcaExpiry(value);
    }
  };

  const handleForceValid = async (kind: keyof WorkerProfile['documents']) => {
    const document = worker.documents[kind];
    if (!document) {
      return;
    }
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const next = future.toISOString().slice(0, 10);
    await saveDocument(worker.id, { ...document, workerId: worker.id, validUntil: next });
    if (kind === 'identity') {
      setIdentityExpiry(next);
    } else {
      setVcaExpiry(next);
    }
    showToast('info', 'Document marqué comme valide pour 1 an.');
  };

  const handleDeleteDocument = async (kind: keyof WorkerProfile['documents']) => {
    const document = worker.documents[kind];
    if (!document) {
      return;
    }
    await deleteDocument(worker.id, document.id);
    if (kind === 'identity') {
      setIdentityExpiry('');
    } else {
      setVcaExpiry('');
    }
    showToast('warning', 'Document supprimé.');
  };

  const companyStatus = useMemo(() => {
    const status = getBceStatus(company);
    switch (status) {
      case 'valid':
        return { label: 'BCE vérifiée (global)', state: 'valid' as const };
      case 'expired':
        return { label: 'Expiré', state: 'expired' as const };
      case 'missing':
        return { label: 'Manquant', state: 'missing' as const };
      default:
        return { label: 'À vérifier', state: 'expiring' as const };
    }
  }, [company]);

  const renderDocumentRow = (
    label: string,
    kind: keyof WorkerProfile['documents'],
    state: ReturnType<typeof getDocumentState>,
    expiry: string,
    setExpiry: (value: string) => void,
  ) => {
    const document = worker.documents[kind];
    return (
      <section className="border rounded-2xl p-4 space-y-3">
        <header className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <h3 className="font-semibold text-gray-900">{label}</h3>
            <p className="text-sm text-gray-500">Uploadez une copie lisible et mettez à jour la date de validité.</p>
          </div>
          <span className={`badge ${statusTone(state)}`}>
            {state === 'missing' ? 'Manquant' : state === 'expired' ? 'Expiré' : state === 'expiring' ? 'Expire bientôt' : 'Valide'}
          </span>
        </header>

        <div className="flex flex-wrap gap-3 items-center">
          <label className="btn">
            Télécharger un fichier
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => handleUpload(kind, event)} className="sr-only" />
          </label>
          {document ? (
            <span className="text-sm text-gray-500">
              {document.fileName} · Uploadé le {formatDate(document.uploadedAt)}
            </span>
          ) : (
            <span className="text-sm text-gray-400">Aucun fichier enregistré.</span>
          )}
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-sm text-gray-700">
            Expiration
            <input
              type="date"
              value={expiry}
              onChange={(event) => {
                const value = event.target.value;
                setExpiry(value);
                void handleSetExpiry(kind, value);
              }}
              className="mt-1 px-3 py-2 border rounded-xl"
            />
          </label>
          <button type="button" className="btn" onClick={() => void handleForceValid(kind)} disabled={!document}>
            Forcer comme valide (1 an)
          </button>
          <button type="button" className="btn btn-danger" onClick={() => void handleDeleteDocument(kind)} disabled={!document}>
            Supprimer
          </button>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {renderDocumentRow("Carte d'identité", 'identity', identityState, identityExpiry, setIdentityExpiry)}
      {renderDocumentRow('Certificat VCA', 'vca', vcaState, vcaExpiry, setVcaExpiry)}

      <section className="border rounded-2xl p-4 space-y-3">
        <header className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <h3 className="font-semibold text-gray-900">Extrait BCE (global)</h3>
            <p className="text-sm text-gray-500">
              L’extrait BCE est géré au niveau entreprise. Mettez-le à jour pour l’ensemble des ouvriers.
            </p>
          </div>
          <span className={`badge ${statusTone(companyStatus.state)}`}>{companyStatus.label}</span>
        </header>
        <div className="text-sm text-gray-600">
          {company.bceGlobal ? (
            <>
              <p>Document : {company.bceGlobal.fileName}</p>
              <p>
                Valide jusqu’au : {company.bceGlobal.validUntil ? formatDate(company.bceGlobal.validUntil) : 'À renseigner'}
              </p>
            </>
          ) : (
            <p>Aucun extrait BCE enregistré.</p>
          )}
        </div>
        <button type="button" className="btn" onClick={onOpenCompanySettings}>
          Gérer dans Paramètres → Entreprise
        </button>
      </section>
    </div>
  );
};

export default DocumentsTab;
