# HANDOFF — Concepteur #1 -> Concepteur #2 (realstackCMS)

- **Date :** 2026-12-06T22:10:15.150Z · **Raison :** `pc_lag_and_context_relief` · **Session précédente :** `fa721f3b-b509-453a-8016-78d182584231`
- **Budget `.env` :** 1h restantes / 1h total (`waves_completed: 0`)
- **Git :** branche `main` · HEAD `22ae541 feat(cms): integrate Drupal CMS & Drupal Canvas modular no-code engine` · fichiers modifiés non commités : 1
- **Services / Accès live :** Backend API http://localhost:3000 · Studio Web http://localhost:8081/studio/sitegu/entities · Site cible: sitegu (identifiants utilisateur fournis hors Git)

## 1. État Vérifié & Verrouillé (NE PAS ré-auditer)
- Commit 22ae541 vert : Parité Strapi v5 + Moteur Drupal CMS x Drupal Canvas (taxonomies hiérarchiques, Canvas visuel par boutons, PropBinding, Régions Globales, Patterns, Vues v2 ET/OU/contextuelles, Lab Code Components, Pathauto).
- Migration PG 0018_drupal_canvas_engine.sql appliquée sur universal_db ; backend conteneurisé recompilé sur :3000 ; 31 routes statiques web exportées sur :8081.
- Tous tests verts : ci:local, test:cli (12/12), test:sdui (9/9), PG integration (2/2) et neon-prod-verify (14/14, ready_for_production: true).

## 2. Contrats Figés Inter-Couches (Respect Impératif)
- Conserver la limite <= 100 lignes/fichier dans realstackCMS.
- Conserver les alias PascalCase + uid (HorizontalCarousel/ui.horizontal_carousel, VisualQueryList/core.visual_query, ContentCard/ui.content_card), strip ^loop_item. dans canvas-binding.ts et pickRegions() compatible objet/tableau dans page-renderer.tsx.
- Rester strictement sur <= 3 types d'agents (>= 3 workers par ordre Concepteur, attente groupée neon-wait-jobs sans --any).

## 3. Lanes Codex Cache Chaudes (Réutiliser via `codex_resume` / `codex_batch_exec`)
| Lane | `thread_id` | Cache Hit | Contexte | Statut |
| :--- | :--- | ---: | ---: | :--- |
| `api-backend` | `01a24ce7-2244-76b1-a048-c93002d14e45` | 99.5% | 105501 tok | completed |
| `core-engine` | `01a24ce7-2244-7d92-98d5-eab55180d75e` | 99.3% | 80276 tok | completed |
| `ui-frontend` | `01a24ce7-2244-7000-ad71-b20368b287df` | 99.6% | 140000 tok | completed |
| `tests-e2e` | `01a24d47-76a6-7392-a33f-32005d5bd415` | 97.2% | 16590 tok | completed |

## 4. Prochain Objectif du Concepteur #2
- Ouvrir le navigateur (BrowserOS neo ou subagent browser) sur /studio/sitegu/entities, /canvas, /taxonomies, /views, /code-components et lancer la prochaine vague >= 3 workers (ex. E2E Playwright 08-drupal-canvas + Drupal Recipes en 1 clic + Vague Hygiène & Sync docs).

## 5. Prompt d’Amorçage Concepteur #2
```text
Lis @HANDOFF.md, @MASTER_PLAN.md et exécute neon-loop-checkpoint /home/gamo/neon-codex-portable/workspace/realstackCMS --json. Ne ré-audite pas ce qui est marqué VERROUILLÉ/VERT. Reprends en tant que Concepteur-Analyste #2 dans la boucle tri-agent (max 3 types, >= 3 Développeurs-Workers sur gros objectifs, attente groupée neon-wait-jobs sans --any, audit Testeur-Contrôleur).
```
