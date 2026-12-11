# Roadmap Autonome — realstackCMS

_Dernière mise à jour : 2026-12-11T18:26:14+01:00_

- [ ] **P1 — Contrat et cohérence des six presets IA** (`IN_PROGRESS` — 2026-12-11T18:26:14+01:00)
  - Priorité S=45 (I=9, A=10, E=2). L’audit relève un test frontend obsolète (preset wiki-knowledge et réponse expanded non conformes à l’API), une seule variante couverte côté backend et des champs taxonomy sans taxonomie déclarée. Aligner le test sur le contrat réel, couvrir les six presets et corriger toute incohérence de blueprint. Inspiration conceptuelle : configuration structurée observée dans Payload (MIT) et Sanity (MIT), sans copie de code. Le démon de durée configurée reste actif; ne pas lancer de second runner.
- [ ] **P2 — Actualiser le référentiel de validation** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=28 (I=7, A=8, E=2). docs/07_avancement_tests.md date du 7 décembre, tandis que le dépôt a continué jusqu’à la phase 288; réconcilier état des suites et date après validation.
- [ ] **P3 — Vérifier la parité des contrats publics IA** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=21 (I=7, A=9, E=3). Audit ciblé des réponses llms.txt et ai-manifest.json pour les sites publiés, locales et données brouillon; ajouter des assertions uniquement là où le contrat réel est insuffisamment couvert.
- [ ] **P4 — Refaire l’audit de modularité et de friction DX** (`PENDING` — 2026-12-11T18:25:53+01:00)
  - Priorité S=18 (I=6, A=9, E=3). Vérifier que les fichiers de code restent sous le plafond documenté de 100 lignes et repérer une vraie duplication dans le chemin de compilation IA avant d’envisager toute refactorisation.
