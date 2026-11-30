# 07 — État d'Avancement, Tests & Roadmap

> **Chapitre 7** | **Statut :** Vivant (à mettre à jour en fin de session) | **Maj :** 2026-11-30
> **Env. de référence :** Fedora 44 (Ultramarine) — Podman 5.8+, podman-compose 1.6+, Node 22+

## 1. Étapes achevées `[IMPL]`

- **Infra & Bootstrap :** `./start.sh` sans option, `scripts/ensure-dependencies.sh` (auto-install + 5 niveaux d'élévation), `scripts/prepare-environment.sh` (`.env`, `AUTH_SECRET`, `frontend/.env` public filtré, `npm ci` idempotent), `compose.yaml` (Podman/Docker, SELinux `:z`, volumes nommés `node_modules`, montages sélectifs `harvester` + `/app/shared-db:ro,z`, healthchecks sur les 4 services, `trap` cleanup).
- **Base & ORM :** PostgreSQL 16 + PostGIS 3.4, Redis 7 AOF (`./data/redis`), Drizzle ORM (`backend/src/db/schema.ts`), `migrate.ts` avec verrou consultatif, `0001_initial.sql` (`external_api_cache`, `locations` + GIST). Prisma supprimé.
- **Backend Hono :** `createApp()` avec DI, `secureHeaders()`, CORS (`CORS_ORIGINS`), `ApiError`/`ZodError`, `/`, `/health` (DB+Redis réels), `/api/locations` (texte/source/rayon PostGIS, `limit <= 200`), `/api/locations/:source/:externalId` (fraîcheur cache), `POST /api/harvest/:adapter` (`202 Accepted`).
- **Harvester :** `BaseAdapter`, BullMQ queues `harvest-<name>`, `jobId` SHA1 60 s, 5 retries exponentiels, `fetchJson` (timeout, UA rotatif, 429 `Retry-After` → gel file sans brûler de tentative), `ZodError` → `UnrecoverableError`, adaptateurs démo `example` + `example-photos` (off par défaut), `/health` `:3001`, arrêt propre.
- **Frontend Expo :** Expo 57 / RN 0.86 / Expo Router (`index`, `explore`), thème bleu nuageux (`theme.ts`), `GlassSurface`, `AsyncSection`, `LocationCard`, `HarvestBubble`, `useStackOverview`, `resolveApiBaseUrl` (`10.0.2.2` Android), `ClientApiError`, ESLint Expo.
- **Documentation :** refactorisée en chapitres numérotés `docs/00..08` économes en tokens et synchronisés avec le code réel.
- **CMS multi-sites `[IMPL]` (phases 0–7, 2026-11-30) :** schéma Drizzle modulaire + migrations `0002`–`0004` (verrou `748_291_01`) ; Document Service Engine Strapi-like (filtres AST, populate BFS, cache tags Redis) ; cartes/vues/pages + rendu public ETag/`304`/sitemap ; médias (MIME whitelist, 10 Mo, anti path-traversal) + workers harvester `cms-media-process` / `cms-scheduled-publish` ; RBAC tokens `rsk_ai_*` + AI Control Plane (capabilities, blueprint idempotent, snapshots/rollback, export, MCP, OpenAPI 3.1) ; frontend renderer récursif L1–L3 → `RelationChip`, routes `/s/[siteSlug]/[[...path]]` et `/studio`, Studio 5 ateliers, cache local + file offline. Voir `docs/09..11`.
- **Phase 1 lot 1.1 du plan d'audit `[IMPL]` (2026-12-01) — couche API Studio complète :** intercepteur `requestJsonAuth` (401 → refresh cookie HttpOnly → rejoue 1×, `SESSION_EXPIRED`, anti-boucle sur `/api/v1/auth/*`), `idempotencyKey()`, 7 nouveaux clients typés (`cms-auth`, `cms-media`, `cms-domains`, `cms-webhooks`, `cms-collaboration`, `cms-expo`, `cms-i18n`), hook SSE `useCmsRealtime()` (EventSource + reconnexion native), écran `/login` (email/mot de passe + OIDC). Nouveaux endpoints backend : `GET /api/v1/cms/:site/media` (liste DAM) et `POST /api/v1/cms/:site/:entity/:docId/translate` (équivalent REST du MCP). 12 nouveaux tests frontend (26 au total).
- **Phase 0 du plan d'audit `[IMPL]` (2026-12-01) :** purge du code legacy hors du noyau (`examples/locations-harvester/` : plugin Hono, tests, composants/hooks/API frontend démo), assets boilerplate Expo supprimés (`react-logo*`, `tutorial-web.png`, `reset-project.js`), écran d'accueil Studio, gouvernance open-source (`LICENSE` MIT, `CONTRIBUTING.md`, `SECURITY.md` racine), scaffold monorepo racine (`package.json` workspaces + scripts `test`/`typecheck`/`lint`/`build` unifiés), suite de tests frontend **Vitest + Testing Library** (14 tests : `lib/api`, `client-base`, `local-cache`, `use-offline-queue`, `recursive-card`) + job CI `frontend-test`. Deux bugs réels corrigés par ces tests : `cacheInvalidate` ne purgeait pas le localStorage, `labelOf` plantait sur les marqueurs `_circularRef`. Déviation documentée (lot 0.1) : le schéma Drizzle reste dans `backend/src/db` (invariant `docs/02`, montage `:ro,z` du harvester) et les lockfiles restent par package en attendant la migration workspace complète.
- **Plateforme avancée `[IMPL]` (chantiers 2–9 + transverse, 2026-12-01) :** domaines personnalisés + TLS on-demand Caddy + middleware Host→site (migration `0005`) ; bus d'événements + webhooks signés HMAC anti-rejeu + SSRF bloqué + publication programmée (`0006`) ; SDK TS + Live Preview SSE + ETag ; hub Expo (SDUI, config runtime, OTA auto-hébergé + rollback 1 clic, `0007`) ; auth utilisateurs Argon2id + sessions rotatives + invitations + OIDC + RBAC row/field-level (`0004`/`0008`) ; DAM (StorageDriver local/S3 SigV4, transforms sharp à la volée + presets + point focal + cache immutable) ; i18n (fallback de locales, préfixe `/fr/`, MCP `cms_translate_document_blueprint`, `0009`) ; collaboration (soft locks TTL 30 s + présence SSE, diff/restauration de révisions, workflow `draft→in_review→approved→published→archived`, `0010`) ; CI GitHub Actions + tests d'intégration PostgreSQL réels (`compose.test.yaml`, `test:integration`). Voir `docs/12`.

## 2. Suites de tests & Commandes de validation

| Suite | Commande | Couverture actuelle |
| :--- | :--- | :--- |
| Scripts Bash | `bash -n start.sh scripts/*.sh` | Syntaxe + contrainte < 100 lignes |
| Backend (unitaires) | `cd backend && npm run typecheck && npm test` (ou `npm run typecheck` / `npm test` à la racine) | 82 tests mémoire : socle + `cms-schema`, `cms-documents`, `cms-cards-render`, `cms-ai-blueprint` (MCP), `cms-media`, `cms-media-dam` (SigV4/S3 fake fetch, sharp réel, cache variantes, routes transform+focal), `cms-domains`, `cms-expo`, `cms-auth-users` (Argon2 test-hasher, sessions rotatives, RBAC row/field), `cms-i18n` (fallback, préfixe locale, traduction MCP), `cms-collaboration` (locks/présence, workflow, diff révisions) |
| Backend (intégration PG) | `DATABASE_URL=... npm run test:integration` (ou `compose.test.yaml`) | Migrations `0001..0010` idempotentes, `filter-sql` compilé, `relation-sync`, résolution domaine par `Host` — skippé sans `DATABASE_URL` |
| Harvester | `cd harvester && npm run typecheck && npm test` | 11 tests : socle + `cms-workers` (`cms-sink`, `media-processor`, `scheduled-publish`, `image-size`) |
| Frontend | `cd frontend && npm run typecheck && npm run lint && npm test` | 26 tests Vitest (jsdom, `react-native` → `react-native-web`) : `lib/api`, `client-base` + intercepteur 401/refresh, 7 clients CMS (chemins/méthodes), `local-cache`, `use-offline-queue`, `use-cms-realtime` (EventSource factice), `recursive-card` |
| CI | `.github/workflows/ci.yml` | `backend-unit`, `harvester-unit`, `frontend-test`, `backend-integration` (services PostGIS 16 + Redis 7) |
| Frontend | `cd frontend && npm run typecheck && npm run lint` | Typage TS + lint Expo (routes `/s/...`, `/studio`, renderer, hooks CMS) |
| Infra | `podman-compose -f compose.yaml config` | Validité Compose |

## 3. Chantiers prioritaires (`[SPEC]` → `[IMPL]`)

> **Livré (2026-11-30) :** CMS multi-sites complet (phases 0–7) — voir `docs/09..11`.
> **Livré (2026-12-01) :** chantiers 2–9 + transverse de la spécification d'amélioration — domaines/TLS, webhooks signés, SDK+preview SSE, hub Expo, auth utilisateurs/RBAC fin, DAM, i18n, collaboration, CI intégration PG. Voir `docs/12`.

1. **Adaptateurs réels :** implémenter SIRENE, Open Data SNCF ou OSM Overpass ; garder `HARVESTER_ENABLE_EXAMPLE=0`.
2. **Hydratation enfants & optimisations API :** `entity_relations`, `provider_sync_state`, indicateurs `complete`/`partial`/`stale`.
3. **Frontend SPA complet & Offline :** groupe `(tabs)`, `entity/[type]/[slug]`, cache persistant `AsyncStorage`, file de mutations hors-ligne, SEO (OG, JSON-LD).
4. **Studio éditeur visuel :** blocs cliquables sur le rendu (Sanity-like), multi-viewports.
5. **Tests bout-en-bout & UX :** intégration réelle API → Redis → Harvester → PostGIS, vérif rootless `/etc/subuid`, tests rendu/a11y à 200 % de zoom.

## 4. Points d'attention opérationnels

- **iOS sous Linux :** simulateur macOS requis → utiliser `eas build --platform ios`.
- **SELinux :** toujours ajouter `:z` (ou `:ro,z`) sur tout nouveau bind mount.
- **Podman rootless :** `data/postgres` et `data/redis` appartiennent à l'UID mappé → manipuler avec `podman unshare`, jamais `sudo chown`.
- **Schéma partagé :** modifier uniquement `backend/src/db/schema.ts` + migration SQL (harvester monte `:ro,z`).
