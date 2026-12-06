# MASTER_PLAN — realstackCMS

> **Objectif :** Résorber les défauts QA ouverts (`UX-TDAH-01`, `UX-TDAH-03`), aligner le typage SDK et l'observabilité Harvester tout en préservant l'ADN (`≤ 100` lignes/fichier, Full-TypeScript, TDAH-friendly, zéro bloat).
> **Budget & Cadence (.env) :** 1h (60 min) · contrôle toutes les 5 min (`300s`) · 12 cycles max · modèle `gpt-6-luna` (`medium`)
> **Dernier point de contrôle :** 2026-12-06 21:03

## Répartition des Lanes Parallèles (Disjointes)
| Lane | `allowed_paths` | `forbidden_paths` | Rôle |
| :--- | :--- | :--- | :--- |
| `ui-frontend` | `frontend/src/app/`, `frontend/src/cms/studio/`, `frontend/src/components/`, `frontend/tests/` | `backend/`, `harvester/`, `.env` | Correctifs `<Head>`, `<h1>`, labels `/login`, `studio.tsx`, `DocCreateBubble`, `MenuEditor` + tests Vitest |
| `api-backend` | `backend/src/cms/ai/sdk-generator.ts`, `backend/tests/cms-sdk-realtime.test.ts` | `frontend/`, `harvester/`, `.env` | Typage `component`, `blocks`, unions `enum` dans `generateSdk` + tests `node:test` |
| `core-engine` | `harvester/src/core/`, `harvester/tests/webhook-delivery.test.ts` | `frontend/`, `backend/`, `.env` | Fix `latencyMs` erreur réseau, déduplication payload, modularisation ≤ 100L + tests |
| `tests-e2e` | `e2e/`, `logs/`, `docs/07_avancement_tests.md` | `backend/`, `frontend/`, `harvester/`, `.env` | Vérification E2E/navigateur + synchronisation `07_avancement_tests.md` |

## Jalons & Tâches
### Jalon 1 — Benchmarking & Architecture (Neon)
- [x] Initialiser le dépôt Git baseline (`realstackCMS`) et le dossier concurrentiel `COMPETITOR_HARVEST.md` (`neon-github-harvester`)
- [x] Rédiger `COMPETITOR_AUDIT.md` et `MASTER_PLAN.md` selon `copier-et-faire-mieux`
- [x] Capturer la ligne de base `npm run ci:local`

### Jalon 2 — Implémentation Parallèle (`codex_batch_exec` · `gpt-6-luna`)
- [x] **[ui-frontend]** Remplacer les `export function Head()` inertes par `<Head><title>...</title></Head>` (`expo-router/head`) dans `index.tsx`, `login.tsx`, `studio.tsx`, `_layout.tsx` ; ajouter `accessibilityRole="header"` + `aria-level={1}` sur les titres `<h1>` (`index.tsx`, `login.tsx`, `studio.tsx`, `ScreenShell`) ; utiliser `FormField`/liaison label accessible dans `LoginForm`, `FirstAdminForm`, `MenuEditor` ; supprimer l'imbrication `<Pressable>` dans `studio.tsx` ; ajouter `integer`/`email`/`url`/`datetime` + `ChoiceRow` `enum` + `accessibilityLabel` dans `DocCreateBubble` (≤ 100 lignes par fichier) + tests Vitest.
- [x] **[api-backend]** Compléter `TS_TYPE` (`component`, `blocks`) et générer les unions littérales TypeScript pour les champs `enum` ayant `validationRules.enumValues` dans `backend/src/cms/ai/sdk-generator.ts` (≤ 100 lignes) + tests dans `backend/tests/cms-sdk-realtime.test.ts`.
- [x] **[core-engine]** Corriger le calcul `latencyMs` sur erreur réseau dans `harvester/src/core/webhook-delivery.ts`, factoriser la construction de payload et respecter ≤ 100 lignes + test dans `harvester/tests/webhook-delivery.test.ts`.

### Jalon 3 — Vérification, QA Navigateur & Synchronisation Docs
- [x] Rejouer `npm run ci:local` (typecheck + lint + backend + harvester + frontend + CLI + SDK) et vérifier `wc -l <= 100` sur tous les fichiers modifiés.
- [x] Exporter le frontend web (`npm run build -w frontend`), servir localement (`scripts/serve-static.mjs`) et inspecter `/`, `/login`, `/studio` dans le navigateur (`a2a-gateway` / `browser`) : vérifier `<title>`, `<h1>`, `<label>`, 0 erreur console/hydratation.
- [x] **[tests-e2e]** Mettre à jour `docs/07_avancement_tests.md` et vérifier `neon-loop-checkpoint`.

## Journal des Contrôles (Cycle 5 min / Budget 1h)
- **2026-12-06 16:53 (Init)** — Phase 1 audit interne + récolte 6 concurrents GitHub + `MASTER_PLAN.md` prêts pour le lot parallèle `gpt-6-luna`.
- **2026-12-06 20:50 (Cycle 1/12)** — Lanes `api-backend` + `core-engine` terminées ; relance ciblée `codex_resume` (`tsx` EPERM contouré via `node --import tsx --test`, `webhook-delivery` refactorisé à 72L).
- **2026-12-06 20:56 (Cycle 2/12)** — `ui-frontend` terminé (`98.3%` cache hit, tous fichiers ≤ 92L) et `npm run ci:local` 100 % vert (Frontend 67/67 Vitest, Backend 145/145, Harvester 29/29, CLI 8/8, SDK 5/5). Lancement build web + QA navigateur.
- **2026-12-06 21:03 (Cycle 3/12 — Clôture)** — Polissage UI (`TemplatePicker` badges numérotés `1..3` sans glyphe emoji manquant, landmarks `<main>` sur `/`, `/login`, `/studio` et `ScreenShell`), ré-exécution `npm run ci:local` (Backend `145/145`, Harvester `29/29`, Frontend `expo lint` 0 erreur / Vitest `19` fichiers `68/68`, CLI `8/8`, SDK `5/5`), export web `23` routes, ré-inspection navigateur validée (`0` erreur JS/React #418) et synchronisation `docs/07_avancement_tests.md`.
