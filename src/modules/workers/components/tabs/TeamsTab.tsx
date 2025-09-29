import { useMemo, useState } from 'react';
import { WorkerProfile } from '../../types';
import { useAppStore } from '../../../../state/appStore';
import { TeamRecord, WorkerRecord } from '../../../../data/types';

interface TeamsTabProps {
  worker: WorkerProfile;
}

const TeamsTab = ({ worker }: TeamsTabProps) => {
  const {
    state: { teams, workers },
    actions: { assignWorkerToTeam, removeWorkerFromTeam, createTeam, setSelectedWorkerId, showToast },
  } = useAppStore();
  const [assignValue, setAssignValue] = useState('');

  const assignedTeams = useMemo(
    () =>
      worker.teamAssignments
        .map((assignment) => ({ assignment, team: teams.find((team: TeamRecord) => team.id === assignment.teamId) }))
        .filter((item): item is { assignment: WorkerProfile['teamAssignments'][number]; team: TeamRecord } => Boolean(item.team)),
    [worker.teamAssignments, teams],
  );

  const availableTeams = useMemo(
    () => teams.filter((team: TeamRecord) => !worker.teamAssignments.some((assignment) => assignment.teamId === team.id)),
    [teams, worker.teamAssignments],
  );

  const handleAssign = async () => {
    if (!assignValue) {
      return;
    }
    await assignWorkerToTeam(worker.id, assignValue);
    setAssignValue('');
    showToast('success', 'Équipe attribuée.');
  };

  const handleCreateTeam = () => {
    const name = window.prompt('Nom de la nouvelle équipe ?');
    if (!name) {
      return;
    }
    const palette = ['#2563EB', '#F97316', '#22C55E', '#9333EA', '#14B8A6', '#E11D48'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    void createTeam({ id: '', name: name.trim(), color, createdAt: new Date().toISOString() }).then((team) => {
      void assignWorkerToTeam(worker.id, team.id);
      showToast('success', `Équipe « ${team.name} » créée.`);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={assignValue}
          onChange={(event) => setAssignValue(event.target.value)}
          className="px-3 py-2 border rounded-xl text-sm"
        >
          <option value="">Assigner à une équipe…</option>
          {availableTeams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary" onClick={handleAssign} disabled={!assignValue}>
          Assigner
        </button>
        <button type="button" className="btn" onClick={handleCreateTeam}>
          Créer une équipe
        </button>
      </div>

      {!assignedTeams.length ? (
        <div className="text-sm text-gray-500 border rounded-2xl p-4">
          Aucune équipe associée. Assignez ce profil pour le retrouver rapidement et définir ses rôles.
        </div>
      ) : (
        <div className="space-y-4">
          {assignedTeams.map(({ assignment, team }) => {
            const members = workers.filter((member: WorkerRecord) => member.teamAssignments.some((item) => item.teamId === team.id));
            return (
              <article key={team.id} className="border rounded-2xl p-4 space-y-3">
                <header className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: team.color }} aria-hidden="true" />
                  <h3 className="font-semibold text-gray-900 flex-1">{team.name}</h3>
                  <button type="button" className="btn btn-danger" onClick={() => void removeWorkerFromTeam(worker.id, team.id)}>
                    Retirer
                  </button>
                </header>

                <label className="text-sm text-gray-700">
                  Rôle dans l’équipe
                  <input
                    value={assignment.role}
                    onChange={(event) => void assignWorkerToTeam(worker.id, team.id, event.target.value)}
                    placeholder="Chef d'équipe, Ouvrier, Apprenti…"
                    className="mt-1 w-full px-3 py-2 border rounded-xl"
                  />
                </label>

                <div className="space-y-2">
                  <p className="text-xs text-gray-500">Membres ({members.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {members.map((member: WorkerRecord) => {
                      const name = `${member.firstName} ${member.lastName}`.trim() || member.email || 'Ouvrier';
                      const isCurrent = member.id === worker.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          className={`px-3 py-1.5 rounded-full text-xs border transition ${
                            isCurrent ? 'bg-sky-100 border-sky-200 text-sky-700 cursor-default' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                          onClick={() => {
                            if (!isCurrent) {
                              setSelectedWorkerId(member.id);
                            }
                          }}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TeamsTab;
