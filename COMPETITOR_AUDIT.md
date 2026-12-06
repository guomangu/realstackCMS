# Audit Concurrentiel — realstackCMS × Strapi v5 (`develop/docs`)

> **Source :** `https://github.com/strapi/strapi/tree/develop/docs` + `strapi/documentation` (`docusaurus/docs/cms/features/`) + inspection live `http://localhost:8081/studio/sitegu/entities` | **Date :** 2026-12-06
> **Licence Strapi :** `NOASSERTION` (`REVIEW_REQUIRED` / EE) — **concepts architecturaux et contrats fonctionnels uniquement, 100 % réécrits de zéro en TypeScript strict dans l'ADN RealStack (`≤ 100` lignes/fichier, Hono + Drizzle + PostGIS/pgvector + Expo Web/RN).**

### 1. Diagnostic de Notre Projet Actuel (`realstackCMS`)
* **Identité & Forces à préserver (ADN) :**
  * Monorepo Full-TypeScript léger et rapide (`backend/` Hono + Drizzle/PostGIS/pgvector + BullMQ, `harvester/` BullMQ/Zod, `frontend/` Expo 57 / RN 0.86 / Expo Router Web + iOS + Android, `packages/cli`, `packages/expo-sdui`).
  * Règle stricte **`≤ 100` lignes par fichier** (`docs/02`), UX TDAH-friendly zéro friction (`docs/14`), zéro bloat (pas de GraphQL, pas de multi-SGBD), sans `ON DELETE CASCADE` (soft-delete + révisions immuables), AI Control Plane + MCP natif + RAG `pgvector`.
  * Socle déjà en place : 145 tests backend, 29 harvester, 68 Vitest frontend, 8 CLI, 5 Expo SDUI.
* **Défauts & Manques critiques identifiés face à Strapi v5 & QA live (`/studio/sitegu/entities`) :**
  1. **QA Live `/studio/sitegu/entities` & Auth Guard :**
     * Accès direct à `/studio/sitegu/entities` déconnecté déclenche `401` (`admin/sites/sitegu/entity-types` + `auth/refresh`) avant redirection vers `/login` (contrairement à `/studio` qui sonde `/auth/session`).
     * `/studio/sitegu/entities` (ainsi que `views`, `cards`, `pages`, `content/[entityUid]`, `ai`, `plugins`) n'utilise pas `ScreenShell`/`<Head>` : aucun `<h1>`, aucun `<title>` spécifique, aucun landmark `<main>`.
     * `EntityCreateBubble`, `FieldAddBubble`, `components.tsx`, `releases.tsx`, `webhooks.tsx`, `team.tsx` utilisent des `<TextInput>` avec placeholder seul sans `<FormField>` (violation `UX-TDAH-03`).
     * Icônes d'onglets web affichent un glyphe générique `▼`.
  2. **Content-Type Builder & Composants (vs `packages/core/content-type-builder`) :**
     * 7 types backend (`integer`, `datetime`, `richtext`, `component`, `blocks`, `json`, `computed`) sont cachés du catalogue Studio (`field-types.ts`), et il manque `decimal`, `biginteger`, `time`, `password` (auto-haché et masqué), `color`, `private` (caché de l'API publique), `configurable`.
     * **Bug de validation `enum` :** `field-validators.ts` lit `validationRules.options` alors que `doc-create-helpers.ts` et `sdk-generator.ts` lisent `validationRules.enumValues`.
     * `uniqueValue: true` est stocké en schéma mais **non vérifié** à l'écriture des documents (`createDocument`/`updateDocument`).
     * Pas de **dossiers/groupes de Content-Types** (`cms_entity_groups`), pas d'édition de champ ni de réordonnancement ni de réglages `draftAndPublish`/`i18nEnabled`/`slugField`/`mainField` dans le Studio, et `components.tsx` impose du JSON brut au lieu d'un constructeur visuel + catégories de composants.
  3. **Document Service Engine & Content Manager (vs `packages/core/content-manager`, `database`, `api/rest`) :**
     * Manquent `unpublish`, `discardDraft`, `clone`, `firstPublishedAt`, actions groupées (`bulk/publish`, `bulk/unpublish`, `bulk/delete`), routes directes Single Type (`/api/v1/cms/:site/single/:uid`), projection `fields` réellement appliquée en lecture, opérateurs `$between`, `$notContains`, `$notContainsi`, `$startsWithi`, `$endsWithi`, syntaxe `connect`/`disconnect`/`set` sur relations, `locale=*` + suppression d'une locale, et `DocumentMiddlewares` (`useDocumentMiddleware`).
     * **Content Manager Studio :** `InlineDocBubble` n'édite qu'un seul champ en texte brut ; il manque l'éditeur multi-champs complet (tous types + sélecteur média + sélecteur/tri de relations + composants/blocs + onglets Brouillon/Publié + actions Publish/Unpublish/Discard/Clone/Workflow/Releases) et une vraie vue Tableau avec recherche, filtres combinés, tri de colonnes, pagination et sélection groupée + configurateur de layout (`listConfig`/`editConfig`).
  4. **Media Library (`upload`), Review Workflows (`review-workflows`), Audit Logs (`audit-logs`), RBAC/Tokens/End-Users (`admin`, `users-permissions`), Email (`email`), Data Transfer (`data-transfer`), Cron (`cron`) :**
     * Media Library sans dossiers (`cms_media_folders`), sans recherche/tri/filtre, sans tiroir de métadonnées/remplacement de fichier/sélection groupée ni modale `MediaPickerModal`.
     * `workflow.ts` est figé en dur : pas de workflows configurables par site/entité ni d'étapes ordonnées/couleurs/permissions/stage requis pour publier/assigné.
     * `releases.tsx` code en dur l'entité `'article'` et ne supporte pas `unpublish` ni le mode `require_all_ready` / `publish_ready_only`.
     * `cms_audit_logs` existe en base sans endpoint de requête/filtrage/export CSV ni écran Studio ; `TeamScreen` n'affiche ni la liste/révocation/régénération des tokens (API vs Admin vs Transfer) ni l'édition de rôles personnalisés ni la gestion des sessions actives / profil / mot de passe oublié / end-users publics (`users-permissions`).
     * Pas de service Email centralisé avec test d'envoi, pas de moteur Data Transfer portable (export/import complet + CLI `realstack export/import/transfer/types:generate`), ni de scheduler Cron + rétention automatique côté `harvester`.

### 2. Synthèse des Meilleures Qualités Concurrentes (`strapi/strapi/develop/docs`)
* **Content-Type Builder + Folders (`content-type-builder`) :** Dossiers 3 niveaux, catégories de composants, validations complètes, types scalaires riches (`decimal`, `biginteger`, `time`, `password`, `color`), `private`, génération de slug -> *Élimine le JSON brut et la limite à 12 types*.
* **Document Service + REST API (`document-service`, `content-manager`) :** `unpublish`, `discardDraft`, `clone`, `firstPublishedAt`, `bulk/*`, Single Type routes, `connect`/`disconnect`/`set`, middlewares document, projection `fields`, `$between`/`$notContains*`, vue Tableau + Éditeur multi-champs -> *Comble l'écart fonctionnel Content Manager*.
* **Review Workflows & Releases (`review-workflows`, `content-releases`) :** Workflows multi-étapes configurables par rôle + assigné + `requiredStageForPublishing` + releases multi-entités `publish`/`unpublish` + déduplication webhooks -> *Remplace le workflow figé et le bug `'article'`*.
* **Media Library DAM (`upload`) :** Dossiers hiérarchiques, recherche/tri/filtre, remplacement d'asset, actions groupées, picker réutilisable -> *Transforme `media.tsx` en vrai DAM*.
* **Admin, RBAC, Users-Permissions, Audit Logs, Email, Data Transfer, Cron & MCP (`admin`, `users-permissions`, `email`, `data-transfer`, `cron`, `mcp-server`) :** Séparation tokens `api`/`admin`/`transfer`, régénération, rôles custom, sessions actives (`keepCurrent`), end-users publics, Audit Logs filtrables + export CSV, Email test, Data Transfer CLI + UI, Cron/rétention -> *Atteint 100 % de parité Strapi v5*.
* **Rejets volontaires ($A < 5$, règle d'or ADN) :** GraphQL et multi-SGBD SQLite/MySQL rejetés (REST + MCP + Postgres/PostGIS/pgvector restent le cœur rapide).

### 3. Plan d'Amélioration Priorisé (« Faire Mieux »)
| Priorité | Domaine / Amélioration | Source Strapi | Approche « Faire Mieux » (ADN RealStack) | $I$ | $A$ | $E$ | Score ($S$) |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | Correctifs QA live (`/studio/sitegu/entities`, auth guard, `ScreenShell`, `FormField`, icônes onglets) + Builder complet (tous types, validation `enum`, `uniqueValue`, dossiers, composants visuels) | `content-type-builder` + `admin` | Divulgation progressive TDAH-friendly en 3 strates (sans mur de champs), zéro code/JSON brut | 10 | 10 | 3 | **33.3** |
| 2 | Document Service & Content Manager complet (`unpublish`, `discardDraft`, `clone`, `bulk/*`, Single Type, `connect`/`disconnect`, middlewares, Table View + Multi-Field Editor + Layouts) | `document-service` + `content-manager` | Bulles & tiroirs non bloquants + typesafe widgets + Preview SSE conservé | 10 | 10 | 4 | **25.0** |
| 3 | Review Workflows configurables + Releases multi-entités (`publish`/`unpublish`, dédup webhooks) + Cron/rétention Harvester | `review-workflows` + `content-releases` + `cron` | Assignation claire + garde-fou publication + déduplication BullMQ | 9 | 9 | 3 | **27.0** |
| 4 | Media Library (dossiers, recherche, filtres, replace, bulk, `MediaPickerModal`) | `upload` | Intégré au `StorageDriver` S3/local + focal point + presets Sharp existants | 9 | 9 | 3 | **27.0** |
| 5 | RBAC/Tokens (`api`/`admin`/`transfer`, régénération, rôles custom), Profil/Sessions/Reset MDP, End-Users & Permissions, Audit Logs UI/CSV, Email | `admin` + `users-permissions` + `audit-logs` + `email` | 100 % Drizzle/Hono léger sans dépendance lourde, garde SSRF/Argon2id/timing-safe | 9 | 9 | 4 | **20.3** |
| 6 | Data Transfer Engine (Export/Import UI + CLI `export/import/transfer/types:generate`) + MCP étendu + Expo SDUI | `data-transfer` + `mcp-server` | Bundle portable JSON + dry-run transactionnel + typage TS généré | 8 | 9 | 3 | **24.0** |

### 4. Prochaine Action Immédiate
Réinitialiser la boucle à 6 cycles × 10 min (`1h`, `.env`), verrouiller `MASTER_PLAN.md`, puis lancer en parallèle les **3 lanes Codex `gpt-6-luna` asynchrones** (`api-backend`, `ui-frontend`, `core-engine`) avec périmètres strictement disjoints et `max_commands: 500`, `timeout_sec: 1800`, contrôlées toutes les 10 minutes via `neon-loop-checkpoint --tick`, `npm run ci:local`, migration/build et inspection navigateur live de `http://localhost:8081/studio/sitegu/entities`.
