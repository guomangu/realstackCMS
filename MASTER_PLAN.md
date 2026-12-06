# MASTER_PLAN — realstackCMS (Parité Complète Strapi v5)

> **Objectif :** Atteindre une parité fonctionnelle complète et cohérente avec Strapi v5 (`strapi/strapi/develop/docs`) tout en préservant l'ADN RealStack (`≤ 100` lignes/fichier, Full-TypeScript, PostgreSQL/PostGIS/pgvector + Hono + Expo Web/RN, UX TDAH-friendly zéro friction, zéro bloat GraphQL/multi-SGBD).
> **Budget & Paradigme (.env) :** Développement autonome continu piloté par achèvement d'objectifs (`neon-wait-jobs`, zéro timer aveugle), borné par `NEON_DEV_HOURS` (`1h`, extensible multi-jours) · `gpt-6-luna` (`medium`, `max_commands: 500`, `timeout_sec: 1800`)
> **URL QA live :** `http://localhost:8081/studio/sitegu/entities` (et `/studio`, `/s/:site`, `/login`)
> **Dernier point de contrôle :** 2026-12-06 22:38 (Vague 4 validée — parité Strapi v5 complète, PG E2E & Studio QA verts)

## Architecture, Contrats & Conventions Obligatoires
1. **Règle absolue `≤ 100` lignes/fichier** sur tout fichier créé ou modifié (`docs/02_regles_ia_pieges.md`).
2. **Base de données :** Source unique dans `backend/src/db/schema/` + migration SQL idempotente numérotée (`0017_cms_strapi_parity.sql`). **Zéro `ON DELETE CASCADE`** sur tables métier.
3. **UX TDAH & Accessibilité (`docs/14`) :** Chaque écran Studio utilise `<Head><title>…</title></Head>`, `ScreenShell` (`<h1>`, `role="main"`), `<FormField>` (labels permanents), `StudioBtn` (`role="button"`, `minHeight: 44`), icônes SVG, zéro `<Pressable>` imbriqué, `0` erreur console/hydratation/réseau.

## Jalons & Tâches
### Jalon 1 — Audit Strapi v5 & Verrouillage Contrats (Neon)
- [x] Auditer le projet live (`http://localhost:8081/studio/sitegu/entities`) et `strapi/strapi/develop/docs`
- [x] Rédiger `COMPETITOR_AUDIT.md` et `MASTER_PLAN.md` + baseline `npm run ci:local` verte

### Jalon 2 — Noyau CMS, Builder, Document Engine, Studio & CLI (`api-backend`, `ui-frontend`, `core-engine`)
- [x] **[api-backend]** Migration `0017_cms_strapi_parity.sql` + schémas Drizzle (`entity_groups`, `workflows`, `workflow_stages`, `media_folders`, `end_users`, `end_user_roles`), Builder complet (`24` types, `enumValues`, `private`/`configurable`, `layouts`, `generate-slug`, composants catégorisés), Document Engine (`unpublish`, `discard-draft`, `clone`, `bulk/*`, Single Type, `fields`, `connect`/`disconnect`/`set`, `$between`/`$notContains*`, middlewares, `locale=*`), Workflows configurables + garde `requiredStageId`, Media Folders/DAM/Replace, Audit Logs query/CSV, Rôles admin/Tokens `PATCH`/`regenerate`/Sessions/Reset/End-Users + auth publique HMAC, Email GET/PUT/Test, Transfer Export/Import & wiring live (`bootstrap-deps-parity.ts`) + fix PG `errors.ts` (`23505` -> `409`, `22P02` -> `400`).
- [x] **[ui-frontend]** Guard session `_layout.tsx` (0 erreur 401), `<Head>`/`ScreenShell`/`FormField`/`StudioBtn`/icônes SVG/`useUnsavedGuard`, Content-Type Builder complet + Dossiers + Component Builder, Content Manager Tableau filtrable/triable/bulk + Éditeur multi-champs, Media DAM dossiers/détails/`MediaPickerModal`, ateliers `workflows`, `audit-logs`, `transfer`, `end-users`, `settings` (Email/Profil/MDP/Sessions), fix `releases.tsx` & `team.tsx` + tests Vitest (`74/74`) & `expo lint` (`0` erreur).
- [x] **[core-engine]** Cron scheduler + worker rétention (`harvester` `34/34`), Release `unpublish` & déduplication webhooks, CLI `export`/`import`/`transfer`/`audit`/`types` (`12/12`), widgets Strapi & `getSingle`/`queryCollection` (`expo-sdui` `8/8`).

### Jalon 3 — Tests E2E, Intégration PG, Build Web & QA Navigateur Live (`tests-e2e`, Neon)
- [x] **[tests-e2e]** Specs Playwright E2E `06-strapi-parity-api.spec.ts` (vérifié live contre `:3000` PG/Redis/SSR) et `07-studio-zero-to-prod.spec.ts` (`<= 100` lignes).
- [x] Contrôles réactifs (`neon-wait-jobs`), tests intégration PostgreSQL réels (`integration-pg.test.ts` `2/2`), export statique `28` routes sur `:8081`, QA navigateur authentifiée complète sur [localhost:8081/studio/sitegu/entities](http://localhost:8081/studio/sitegu/entities) et tous onglets Studio (`0` erreur console/hydratation/HTTP `>= 400`), validation `neon-prod-verify`.

## Journal des Vagues
- **2026-12-06 21:34 (Init)** — Audit `strapi/strapi/develop/docs` & `sitegu` live, plan massif 3 lanes, `ci:local` vert.
- **2026-12-06 21:48 (Vague 1)** — Migration `0017` appliquée en PG, schémas Drizzle, `FIELD_TYPES` (24 types), guard session `_layout.tsx`, `ScreenShell`, clients API & squelettes écrans Studio, `cron-scheduler`, CLI transfer/types/audit.
- **2026-12-06 22:04 (Vague 2)** — `core-engine` bouclé (`harvester` 34/34, `cli` 12/12, `sdui` 8/8), `api-backend` `152/152` tests (projection, unique, password, unpublish, single, layouts, audit, tokens).
- **2026-12-06 22:32 (Vague 3–4)** — `api-backend` 68 fichiers (`165`->`166` tests), `ui-frontend` `52+8` fichiers (`StudioBtn`, `useUnsavedGuard`, Vitest `74/74`, `expo lint` 0, build `28` routes). Correctifs live repérés via QA navigateur & E2E PG : `cms-admin-audit.ts` (`c.req.query.bind(c.req)`), `cms-admin-email.ts` (`PUT /email/config`), `errors.ts` (`23505 -> 409`), `document-extra.ts` (`clone` révision `version + 1`).
- **2026-12-06 22:38 (Clôture Vague 4)** — QA navigateur live sur les 11 écrans Studio (`0` console/`0` #418/`0` `>=400`, CRUD dossier `"Guides"` + save email OK), `integration-pg.test.ts` `2/2` vert, Playwright `01/03/06` API+SSR live verts.
