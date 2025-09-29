# Chronnix — feuille de temps locale

Chronnix est une application React/TypeScript propulsée par Vite qui centralise les feuilles de temps et la conformité des ouvriers. L’ensemble des données est désormais stocké en local (localStorage) via un fournisseur générique prêt à être remplacé par une API distante.

## Architecture rapide

```
├── index.html                # Entrée Vite
├── src
│   ├── App.tsx               # Navigation principale (Timesheets, Ouvriers, Paramètres)
│   ├── state/appStore.tsx    # Store unique (hydrate/persist, actions)
│   ├── data
│   │   ├── providers
│   │   │   ├── LocalProvider.ts # CRUD localStorage
│   │   │   └── HttpProvider.ts  # Squelette HTTP (TODO)
│   │   ├── seeds.ts          # Données de démarrage (ouvriers, équipes, projets…)
│   │   └── types.ts          # Types persistés
│   ├── hooks/useDashboardData.ts # Logique Timesheets basée sur le store
│   ├── modules
│   │   ├── workers           # Liste, profils, exports monthly
│   │   └── company           # Paramètres → Entreprise (BCE globale)
│   └── components/dashboard  # Écrans historiques (Timesheets, exports XLSX)
```

## Points clés

- **Store unique** : `AppStoreProvider` hydrate depuis `LocalProvider`, expose toutes les actions (ouvriers, équipes, projets, timesheets, BCE). Les préférences (filtres, mois d’export) sont persistées avec un debounce de 300 ms.
- **Données unifiées** : le tableau de bord et le module Ouvriers lisent la même source. Modifier un profil (email, documents, coûts…) met à jour instantanément les feuilles de temps.
- **BCE globale** : un seul extrait géré dans « Paramètres → Entreprise ». Les profils affichent `BCE vérifiée (global)` ou un avertissement avec lien direct.
- **Exports** : génération CSV/XLSX locale via `modules/workers/exporters.ts` et `src/services/xlsxService.ts`.

## Démarrage

```bash
npm install
npm run dev
```

## Tests & build

- `npm run build` — vérifie la compilation TypeScript + bundling Vite.
- `npm test` — (Vitest) pour les suites existantes.

## Remplacement futur par une API

Toutes les opérations passent par l’interface `DataProvider`. Il suffit d’implémenter `HttpProvider` (ou une variante) et d’injecter ce fournisseur dans `AppStoreProvider` pour basculer vers un backend VPS.
