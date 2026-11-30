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

## 2. Suites de tests & Commandes de validation

| Suite | Commande | Couverture actuelle |
| :--- | :--- | :--- |
| Scripts Bash | `bash -n start.sh scripts/*.sh` | Syntaxe + contrainte < 100 lignes |
| Backend | `cd backend && npm run typecheck && npm test` | Socle + suites CMS : `cms-schema`, `cms-documents` (filtres/populate/anti-cycle/rollback), `cms-cards-render` (ETag/304/301/sitemap), `cms-ai-blueprint` (401/403, blueprint E2E idempotent, rollback, MCP), `cms-media` (MIME/taille/path-traversal) — 26 tests, stores mémoire sans DB/Redis |
| Harvester | `cd harvester && npm run typecheck && npm test` | Socle + `cms-workers` : `cms-sink` (upsert/liens), `media-processor`, `scheduled-publish`, `image-size` — 8 tests |
| Frontend | `cd frontend && npm run typecheck && npm run lint` | Typage TS + lint Expo (routes `/s/...`, `/studio`, renderer, hooks CMS) |
| Infra | `podman-compose -f compose.yaml config` | Validité Compose |

## 3. Chantiers prioritaires (`[SPEC]` → `[IMPL]`)

> **Livré (2026-11-30) :** CMS multi-sites complet (phases 0–7 de la spécification) — schémas vivants, documents, cartes/vues/pages, médias + workers, RBAC + AI Control Plane, frontend `/s/:site` + Studio. Détails : `docs/09..11`.

1. **Adaptateurs réels :** implémenter SIRENE, Open Data SNCF ou OSM Overpass ; garder `HARVESTER_ENABLE_EXAMPLE=0`.
2. **Hydratation enfants & optimisations API :** `entity_relations`, `provider_sync_state`, ETag/`304`, indicateurs `complete`/`partial`/`stale`.
3. **Authentification frictionless :** PIN / Magic Links, Argon2/Bcrypt, cookies `HttpOnly` + IP, rate-limiting API.
4. **Frontend SPA complet & Offline :** groupe `(tabs)`, `entity/[type]/[slug]`, cache persistant `AsyncStorage`, file de mutations hors-ligne, SEO (OG, JSON-LD, `/api/sitemap.xml`).
5. **Tests bout-en-bout & UX :** intégration réelle API → Redis → Harvester → PostGIS, vérif rootless `/etc/subuid`, tests rendu/a11y à 200 % de zoom.

## 4. Points d'attention opérationnels

- **iOS sous Linux :** simulateur macOS requis → utiliser `eas build --platform ios`.
- **SELinux :** toujours ajouter `:z` (ou `:ro,z`) sur tout nouveau bind mount.
- **Podman rootless :** `data/postgres` et `data/redis` appartiennent à l'UID mappé → manipuler avec `podman unshare`, jamais `sudo chown`.
- **Schéma partagé :** modifier uniquement `backend/src/db/schema.ts` + migration SQL (harvester monte `:ro,z`).
