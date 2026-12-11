# Roadmap Autonome — realstackCMS

_Dernière mise à jour : 2026-12-11T18:32:03+01:00_

- [ ] **P1 — Contrat et cohérence des six presets IA** (`IN_PROGRESS` — 2026-12-11T18:32:03+01:00)
  - Implémentation intégrée (frontend, backend, tests) : test mock réaligné sur `compiled/request.blueprint`, matrice API des six presets et taxonomies/termes auto-déclarés avec seeds utilisant leurs slugs. Validation sans dépendances : Node 22 a exécuté directement `expandSitePreset` sur les six presets et vérifié pages/cards/views, taxonomies référencées et seeds (pass). `git diff --check` passe et fichiers touchés restent sous 100 lignes. Blocage avant DONE : tests API Hono et Vitest non exécutables; `tsx`/`vitest` manquants et registre npm inaccessible (EAI_AGAIN). Worktrees propres; commits intégrés. Reprendre les suites d’intégration dès qu’un runtime de dépendances est disponible.
- [ ] **P2 — Actualiser le référentiel de validation** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=28 (I=7, A=8, E=2). docs/07_avancement_tests.md date du 7 décembre, tandis que le dépôt a continué jusqu’à la phase 288; réconcilier état des suites et date après validation.
- [ ] **P3 — Vérifier la parité des contrats publics IA** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=21 (I=7, A=9, E=3). Audit ciblé des réponses llms.txt et ai-manifest.json pour les sites publiés, locales et données brouillon; ajouter des assertions uniquement là où le contrat réel est insuffisamment couvert.
- [ ] **P4 — Refaire l’audit de modularité et de friction DX** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=18 (I=6, A=9, E=3). Vérifier que les fichiers de code restent sous le plafond documenté de 100 lignes et repérer une vraie duplication dans le chemin de compilation IA avant d’envisager toute refactorisation.
