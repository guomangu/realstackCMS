# Roadmap Autonome — realstackCMS

_Dernière mise à jour : 2026-12-11T20:24:11+01:00_

- [x] **P1 — Contrat et cohérence des six presets IA** (`DONE` — 2026-12-11T19:08:37+01:00)
  - Correctif frontend : le site de démarrage envoie le preset blog pris en charge; test UI ciblé 1/1 et suite frontend 118 fichiers / 307 tests passés, typecheck OK, lint sans erreur (56 avertissements préexistants). Correctif backend : expansion invalide rejetée en PRESET_INVALID avant compilation; test API ciblé 2/2 et typecheck OK après extraction, suite backend complète 366/366 avant extraction. git diff --check OK, fichiers touchés sous 100 lignes, cinq fichiers intégrés dans quatre dossiers, quatre worktrees propres. Audit DB des taxonomies/seeds/migrations cohérent; pas de test PostgreSQL réel (pg_isready indisponible).
- [ ] **P2 — Actualiser le référentiel de validation** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=28 (I=7, A=8, E=2). docs/07_avancement_tests.md date du 7 décembre, tandis que le dépôt a continué jusqu’à la phase 288; réconcilier état des suites et date après validation.
- [ ] **P3 — Vérifier la parité des contrats publics IA** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=21 (I=7, A=9, E=3). Audit ciblé des réponses llms.txt et ai-manifest.json pour les sites publiés, locales et données brouillon; ajouter des assertions uniquement là où le contrat réel est insuffisamment couvert.
- [ ] **P4 — Refaire l’audit de modularité et de friction DX** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=18 (I=6, A=9, E=3). Vérifier que les fichiers de code restent sous le plafond documenté de 100 lignes et repérer une vraie duplication dans le chemin de compilation IA avant d’envisager toute refactorisation.
- [x] **P2 — Réduire les vulnérabilités des dépendances de production** (`DONE` — 2026-12-11T20:24:11+01:00)
  - Mises à jour compatibles intégrées : Hono 4.13.24, @hono/node-server 2.1.11, overrides cross-spawn 7.1.1+ et shell-quote 1.11.0+; deux avis critiques éliminés. Root TypeScript 6.0.3 isole le lint Expo des TypeScript 7 workspace, parser/résolveur ESLint déclarés directement; script SDUI utilise le binaire backend via npm workspace. npm ci + ci:local passent : typechecks, backend 366/366, harvester 34/34, frontend 307/307, CLI 138/138, SDUI 139/139; lint 0 erreur, 56 warnings. Audit --omit=dev : 6 avis restent (3 high decode-uri-component/query-string/Expo Router 57 deep links; 3 moderate via Expo fingerprint/minimatch), fixes proposés par npm = changements majeurs SDK; aucun correctif CJS compatible SDK57 établi. git diff --check OK, dépôt/worktrees propres. Hors PG/E2E navigateur.
