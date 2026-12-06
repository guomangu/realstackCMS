# MASTER_PLAN — realstackCMS (Parité Complète Strapi v5)

> **Objectif :** Atteindre une parité fonctionnelle complète et cohérente avec Strapi v5 (`strapi/strapi/develop/docs`) tout en préservant l'ADN RealStack (`≤ 100` lignes/fichier, Full-TypeScript, PostgreSQL/PostGIS/pgvector + Hono + Expo Web/RN, UX TDAH-friendly zéro friction, zéro bloat GraphQL/multi-SGBD).
> **Budget & Cadence (.env) :** 1h (60 min) · contrôle toutes les 10 min (`600s`) · 6 cycles max · modèle `gpt-6-luna` (`medium`, `max_commands: 500`, `timeout_sec: 1800`)
> **URL QA live :** `http://localhost:8081/studio/sitegu/entities` (et `/studio`, `/s/:site`, `/login`)
> **Dernier point de contrôle :** 2026-12-06 21:48 (Cycle 1/6)

## Architecture, Contrats & Conventions Obligatoires
1. **Règle absolue `≤ 100` lignes/fichier** sur tout fichier créé ou modifié (`docs/02_regles_ia_pieges.md`). Découper en modules SRP (`*-helpers.ts`, `*-routes.ts`, `*-styles.ts`, sous-composants).
2. **Base de données :** Source unique dans `backend/src/db/schema/` + migration SQL idempotente numérotée (`0017_cms_strapi_parity.sql`, etc.). **Zéro `ON DELETE CASCADE`** sur tables métier.
3. **UX TDAH & Accessibilité (`docs/14`) :** Chaque écran Studio utilise `<Head><title>…</title></Head>`, `ScreenShell` (`<h1>`, `role="main"`), `<FormField>` (labels permanents, zéro input placeholder-only), zéro `<Pressable>` imbriqué, 0 erreur console/hydratation/401 fantôme.
4. **Contrats REST verrouillés entre `api-backend` & `ui-frontend` :**
   - `GET/POST /api/v1/admin/sites/:siteSlug/entity-groups`, `PATCH/DELETE .../entity-groups/:groupId`
   - `PUT /api/v1/admin/sites/:siteSlug/entity-types/:uid/layouts`, `POST .../entity-types/:uid/generate-slug`
   - `PATCH /api/v1/admin/sites/:siteSlug/components/:uid` (support `category`, `icon`, `displayName`, `fields`)
   - `POST /api/v1/cms/:siteSlug/:entityUid/:id/unpublish|discard-draft|clone`
   - `POST /api/v1/cms/:siteSlug/:entityUid/bulk/publish|unpublish|delete`
   - `GET/PUT/DELETE /api/v1/cms/:siteSlug/single/:entityUid`
   - `GET/POST/PATCH/DELETE /api/v1/cms/:siteSlug/media-folders`, `PATCH /api/v1/cms/:siteSlug/media/:mediaId`, `POST /api/v1/cms/:siteSlug/media/:mediaId/replace`, `POST /api/v1/cms/:siteSlug/media/bulk-move|bulk-delete`
   - `GET/POST/PATCH/DELETE /api/v1/admin/sites/:siteSlug/workflows`, `POST /api/v1/cms/:siteSlug/:entityUid/:docId/stage`
   - `GET /api/v1/admin/sites/:siteSlug/audit-logs`, `GET .../audit-logs/export`
   - `GET/POST/PATCH/DELETE /api/v1/admin/roles`, `PATCH /api/v1/admin/tokens/:tokenId`, `POST .../tokens/:tokenId/regenerate` (`kind: 'api'|'admin'|'transfer'`)
   - `PATCH /api/v1/auth/me`, `POST /api/v1/auth/change-password|forgot-password|reset-password`, `GET/DELETE /api/v1/auth/me/sessions`
   - `GET/POST/PATCH/DELETE /api/v1/admin/sites/:siteSlug/end-user-roles`, `.../end-users`, `POST /api/v1/public/:siteSlug/auth/register|login`, `GET .../auth/me`
   - `GET /api/v1/admin/email/config`, `POST /api/v1/admin/email/test`
   - `POST /api/v1/admin/sites/:siteSlug/transfer/export|import`

## Répartition des Lanes Parallèles (Strictement Disjointes)
| Lane | `allowed_paths` | `forbidden_paths` | Objectif Immense |
| :--- | :--- | :--- | :--- |
| `api-backend` | `backend/src/`, `backend/tests/` | `frontend/`, `harvester/`, `packages/`, `e2e/`, `.env`, `docs/`, `MASTER_PLAN.md`, `COMPETITOR_AUDIT.md` | Parité complète Strapi v5 backend : schéma 0017, Content-Type Builder (groupes, 24 types, `private`, `uniqueValue`, layouts, composants/catégories), Document Service (`unpublish`, `discardDraft`, `clone`, `bulk/*`, Single Type, `connect`/`disconnect`, middlewares, `$between`/`$notContains*`, `fields`, `locale=*`), Workflows configurables, Media Folders/Replace, Audit Logs query/export, Rôles/Tokens/Sessions/Reset/End-Users, Email, Data Transfer & MCP + tests unitaires |
| `ui-frontend` | `frontend/src/`, `frontend/tests/` | `backend/`, `harvester/`, `packages/`, `e2e/`, `.env`, `docs/`, `MASTER_PLAN.md`, `COMPETITOR_AUDIT.md` | Refonte complète Studio Strapi v5 : guard session sans 401, `<Head>` + `ScreenShell` + `FormField` partout, icônes onglets corrigées, Unsaved Guard, Content-Type Builder complet (3 strates, tous types, validations, édition/tri champs, dossiers, réglages entité, Component Builder visuel), Content Manager complet (Tableau filtrable/triable/paginé/bulk + Éditeur multi-champs tous types + Draft/Published/Clone/Workflow), Media DAM (dossiers, recherche, détails, replace, `MediaPickerModal`), Workflows UI, Audit Logs UI/CSV, Équipe/Tokens/Rôles/Sessions/End-Users/Email/Transfer UI, fix `releases.tsx` + tests Vitest |
| `core-engine` | `harvester/src/`, `harvester/tests/`, `packages/cli/`, `packages/expo-sdui/` | `backend/`, `frontend/`, `e2e/`, `.env`, `docs/`, `MASTER_PLAN.md`, `COMPETITOR_AUDIT.md` | Scheduler Cron & worker de rétention Content History / Audit Logs, Release `publish`/`unpublish` + déduplication webhooks, métadonnées médias avancées, CLI Data Transfer (`export`, `import`, `transfer`, `audit`, `types:generate`), Expo SDUI nouveaux widgets + `getSingle` + tests unitaires |

## Jalons & Tâches
### Jalon 1 — Audit Strapi v5 & Verrouillage Contrats (Neon)
- [x] Auditer le projet live (`http://localhost:8081/studio/sitegu/entities`) et `strapi/strapi/develop/docs`
- [x] Rédiger `COMPETITOR_AUDIT.md` et `MASTER_PLAN.md` + baseline `npm run ci:local` verte

### Jalon 2 — Chantier Massif Parallèle 1 : Noyau CMS, Builder, Document Engine & Studio (`api-backend`, `ui-frontend`, `core-engine`)
- [ ] **[api-backend]** Migration `0017_cms_strapi_parity.sql` + schémas Drizzle (`entity_groups`, `workflows`, `workflow_stages`, `media_folders`, `end_users`, `end_user_roles`, colonnes `firstPublishedAt`, `private`, `configurable`, `category`, `workflowStageId`, `assigneeId`, `folderId`, `caption`, `token.kind`), Builder complet + validation `enum`/`uniqueValue`, Document Engine (`unpublish`, `discardDraft`, `clone`, `bulk/*`, Single Type, `fields`, `connect`/`disconnect`, `$between`/`$notContains*`, middlewares, `locale=*`), Workflows configurables, Media Folders/Replace, Audit Logs API/CSV, Rôles/Tokens/Sessions/Reset/End-Users, Email, Data Transfer & MCP + suite tests `node:test`.
- [ ] **[ui-frontend]** Guard session `[siteSlug]/_layout.tsx`, `<Head>`/`ScreenShell`/`FormField`/icônes/UnsavedGuard, Content-Type Builder complet + Dossiers + Component Builder visuel, Content Manager Tableau + Éditeur multi-champs tous types + Workflow/Draft/Publish/Discard/Clone/Bulk, Media DAM (dossiers + détails + `MediaPickerModal`), nouveaux ateliers (`workflows`, `audit-logs`, `transfer`, `end-users`, `settings`), fix `releases.tsx` & `team.tsx` + suite tests Vitest & `expo lint` 0 erreur.
- [ ] **[core-engine]** Cron scheduler + worker rétention (`harvester`), Release `unpublish` & déduplication webhooks, CLI `export`/`import`/`transfer`/`audit`/`types:generate` (`packages/cli`), widgets & `getSingle` (`packages/expo-sdui`) + suites tests harvester/CLI/SDUI.

### Jalon 3 — Contrôles 10 min, Intégration PG, Build Web & QA Navigateur Live (`http://localhost:8081/studio/sitegu/entities`)
- [ ] Contrôle Cycle 1/6 (+10 min) : `neon-loop-checkpoint --tick`, audit `codex_job_status`, tests locaux, rebuild frontend + test navigateur live
- [ ] Contrôle Cycle 2/6 (+20 min) : audit diffs/scope/tests, `codex_resume` si manques ou ajustements inter-lanes, rebuild + QA navigateur
- [ ] Contrôle Cycle 3/6 (+30 min) : test bout-en-bout complet sur `sitegu` (création dossier/entité/champs/composant/document/média/workflow/release/transfer via API + UI live `:8081`), correction défauts UI/API
- [ ] Contrôle Cycle 4–6 : durcissement E2E, `npm run ci:local`, tests intégration PG (si DB live test), synchronisation `docs/07_avancement_tests.md` & `docs/12`/`docs/14`, commit atomique final.

## Journal des Contrôles (Cycle 10 min / Budget 1h)
- **2026-12-06 21:34 (Init Strapi-Parity)** — Inspection live `http://localhost:8081/studio/sitegu/entities` (détection 401 déconnecté, absence `<h1>`/`<title>`/`FormField`, icônes `▼`), audit complet `strapi/strapi/develop/docs`, `ci:local` vert, plan massif 3 lanes prêt.
- **2026-12-06 21:48 (Cycle 1/6)** — `core-engine` quasi complet (`cron-scheduler`, `retention`, `webhook-dedup`, `release-publish` unpublish, CLI `export/import/transfer/audit/types`, `expo-sdui` widgets ; fix URL `queryCollection` à prévoir). `api-backend` a posé la migration `0017_cms_strapi_parity.sql`, schémas Drizzle, `FIELD_TYPES` (24 types), fix `enum`, filtres `$between`/`$notContains*` (sans encore câbler les routes/services). `ui-frontend` a posé le guard session `_layout.tsx` (0 erreur `401` déconnecté vérifié en navigateur), `ScreenShell` (`<Head>`/`<h1>`), 23 types en 3 strates (`field-types.ts`), clients API & squelettes `workflows`/`audit-logs`/`transfer`/`end-users`/`settings`. Tests 100 % verts (`backend` 30 suites, `harvester` 32, `frontend` 68 + lint 0, `cli` 11, `sdui` 6), export statique `28` routes, migration `0017` appliquée en PG. Relance `codex_resume` massive sur les 3 lanes pour livrer l'implémentation complète de bout en bout.
