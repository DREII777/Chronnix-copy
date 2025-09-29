import { Totals } from '../../hooks/useDashboardData';

interface HeaderProps {
  totals: Totals;
  onOpenWorkers: () => void;
  onOpenSettings: () => void;
}

const Header = ({ totals, onOpenWorkers, onOpenSettings }: HeaderProps) => (
  <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
    <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <img src="./logo.png" alt="Chronix logo" className="h-10 w-auto rounded-xl" />
        <div>
          <div className="text-lg font-semibold">Chronix — Timesheet</div>
          <div className="text-xs text-gray-500">
            Heures: {totals.hours.toFixed(2)} · Factu: {totals.factu.toFixed(2)} € · Paie: {totals.paie.toFixed(2)} €
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 hidden sm:inline">Données locales</span>
        <button type="button" className="btn" onClick={onOpenWorkers}>
          Ouvriers
        </button>
        <button type="button" className="btn" onClick={onOpenSettings}>
          Paramètres
        </button>
      </div>
    </div>
  </header>
);

export default Header;
