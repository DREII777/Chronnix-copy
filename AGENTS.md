# Repository Guidelines

## Project Structure & Module Organization
Chronnix est une application React/Vite. Le store central se trouve dans `src/state/appStore.tsx`, alimenté par le `LocalProvider` (`src/data/providers/LocalProvider.ts`) qui persiste ouvriers, équipes, temps et paramètres. Les écrans historiques de timesheet résident toujours sous `src/components/dashboard`, tandis que le module Ouvriers étendu est dans `src/modules/workers/`. Les paramètres d’entreprise (BCE globale) vivent dans `src/modules/company/`.

## Build, Test, and Development
Exécuter `npm install` puis `npm run dev`. `npm run build` lance `tsc` puis `vite build`. `npm test` exécute Vitest en mode run. Aucun service externe n’est requis (données locales).

## Coding Style & Naming Conventions
TypeScript strict, indentation deux espaces. Les composants et hooks suivent `PascalCase`/`camelCase`. Les modules workers utilisent des types partagés (`src/data/types.ts`) ; gardez les conversions entre `WorkerRecord` et les vues (ex. `WorkerProfile`) explicites dans les helpers.

## Testing Guidelines
Vitest peut couvrir les logiques de calcul (conformité, exports). Les données sont locales : mockez le `DataProvider` dans les tests si besoin. Ciblez les calculs de conformité, l’état BCE et la sérialisation des timesheets avant ajout de nouvelles fonctionnalités.

## Commit & Pull Request Guidelines
Commits impératifs et concis (`Refactor data store`). PR : description claire, checklist (build/test), capture si UI changée. Mentionner l’impact sur l’API (ex. modification du `DataProvider`).

## Environment & Configuration Tips
L’application n’utilise plus Supabase. Les seeds (`src/data/seeds.ts`) initialisent ouvriers, équipes, projets, entrées. `LocalProvider` stocke les clés `chronnix.*` dans localStorage. L’interface HTTP (`HttpProvider.ts`) est un squelette à compléter quand le backend VPS sera prêt.
