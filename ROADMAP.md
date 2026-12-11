# Roadmap Autonome — realstackCMS

_Dernière mise à jour : 2026-12-11T19:15:37+01:00_

- [x] **P1 — Contrat et cohérence des six presets IA** (`DONE` — 2026-12-11T19:08:37+01:00)
  - Correctif frontend : le site de démarrage envoie le preset blog pris en charge; test UI ciblé 1/1 et suite frontend 118 fichiers / 307 tests passés, typecheck OK, lint sans erreur (56 avertissements préexistants). Correctif backend : expansion invalide rejetée en PRESET_INVALID avant compilation; test API ciblé 2/2 et typecheck OK après extraction, suite backend complète 366/366 avant extraction. git diff --check OK, fichiers touchés sous 100 lignes, cinq fichiers intégrés dans quatre dossiers, quatre worktrees propres. Audit DB des taxonomies/seeds/migrations cohérent; pas de test PostgreSQL réel (pg_isready indisponible).
- [ ] **P2 — Actualiser le référentiel de validation** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=28 (I=7, A=8, E=2). docs/07_avancement_tests.md date du 7 décembre, tandis que le dépôt a continué jusqu’à la phase 288; réconcilier état des suites et date après validation.
- [ ] **P3 — Vérifier la parité des contrats publics IA** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=21 (I=7, A=9, E=3). Audit ciblé des réponses llms.txt et ai-manifest.json pour les sites publiés, locales et données brouillon; ajouter des assertions uniquement là où le contrat réel est insuffisamment couvert.
- [ ] **P4 — Refaire l’audit de modularité et de friction DX** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=18 (I=6, A=9, E=3). Vérifier que les fichiers de code restent sous le plafond documenté de 100 lignes et repérer une vraie duplication dans le chemin de compilation IA avant d’envisager toute refactorisation.
- [ ] **P2 — Réduire les vulnérabilités des dépendances de production** (`IN_PROGRESS` — 2026-12-11T19:15:37+01:00)
  - Priorité S=40.5 (I=9, A=9, E=2). Audit npm du monorepo avec --omit=dev : 21 avis (10 modérés, 9 élevés, 2 critiques); frontend seul : 19 (8 modérés, 9 élevés, 2 critiques). Dépendances runtime directes : hono 4.13.4 vulnérable jusqu’à 4.13.15 (corriger >=4.13.16), @hono/node-server 2.1.1 jusqu’à 2.1.5 (corriger >=2.1.6). Critiques transitives : cross-spawn 7.0.6 via Expo (utiliser >=7.1.1, 7.1.1 corrige aussi l’avis découvert après 7.1.0), shell-quote 1.10.0 via react-devtools-core (corriger >=1.11.0); les deux figurent dans l’arbre npm prod mais leur usage réel reste à vérifier. `npm audit fix --dry-run` échoue ERESOLVE en proposant Expo 52.0.49, incompatible avec le projet Expo 57; ne pas forcer de migration majeure. Corriger les avis atteignables avec des versions compatibles, valider les suites et noter les avis restants. L’actualisation docs (S=28) attendra.
