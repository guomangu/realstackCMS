# Backend (Hono + TypeScript + Drizzle)

L'API backend est développée avec [Hono](https://hono.dev/) et **Drizzle ORM** sur PostgreSQL 16 + PostGIS.

## Lancement

Le backend est orchestré par `compose.yaml`, compatible **Podman** (Fedora 44) et **Docker**.

```bash
# Depuis la racine : lance tout le stack (aucune option)
./start.sh
```

L'API est publiée sur `http://localhost:${API_PORT}` (par défaut `3000`) et liée à `127.0.0.1` côté hôte. Caddy atteint `backend:${API_PORT}` sur le réseau Compose, sans dépendre de ce binding. `API_HOST_BIND_ADDRESS=0.0.0.0` ouvre volontairement le port API à toutes les interfaces. Le vote Q&A utilise la valeur reçue dans `X-Forwarded-For` et ne configure pas de chaîne de proxies de confiance : un client qui atteint directement ce port peut choisir cette valeur. Réservez cet override à une architecture derrière un proxy d'entrée fiable qui réécrit `X-Forwarded-For`, ou limitez explicitement l'accès réseau et traitez l'identité de vote comme falsifiable. Le port reste dynamique : `./start.sh` itère depuis `API_PORT` jusqu'au premier port libre et réécrit le `.env`.

## Endpoints actuels

| Méthode | Route | Description |
| :---- | :---- | :---- |
| `GET` | `/` | Métadonnées minimales de l'API |
| `GET` | `/health` | Sonde réelle PostgreSQL + Redis (`200 ok` / `503 degraded`) |
| `GET` | `/api/locations` | Recherche locale (`q`, `source`, `lat`/`lng`/`radiusKm` PostGIS, `limit <= 200`) |
| `GET` | `/api/locations/:source/:externalId` | Détail normalisé et fraîcheur `external_api_cache` |
| `POST` | `/api/harvest/:adapter` | Enfile un job idempotent `{ externalId, parentId? }` dans Redis (`202 Accepted`) |

## Base de données & tests

- Au démarrage, `src/db/migrate.ts` applique les migrations SQL (`src/db/migrations/`) sous verrou consultatif PostgreSQL et active `postgis`.
- Le montage `./backend:/app:z` est complété par le volume nommé `backend_node_modules`.
- CORS est configuré via `CORS_ORIGINS` ; `secureHeaders()` protège les réponses HTTP.

```bash
npm run typecheck
# Depuis la racine du dépôt : suite complète (par défaut)
npm test --workspace backend
# Depuis la racine : fichier et noms de tests ciblés
npm test --workspace backend -- --test-name-pattern='safeResolve bloque' tests/cms-media.test.ts
podman-compose logs -f backend
```

Sans fichier ciblé, le script transmet au runner les fichiers réguliers
`tests/*.test.ts` du premier niveau. Les options du test runner
(`--test-name-pattern`, par exemple) doivent précéder les fichiers ciblés.

## Rétention des photos Story

Un worker BullMQ périodique purge les médias utilisés uniquement par des Stories expirées ou supprimées; il purge aussi les uploads Story-scoped orphelins après une grâce de 24 heures. Tout média partagé avec un autre document est conservé. Par défaut, le scan tourne toutes les 15 minutes et traite au plus 25 médias par passage (CMS_STORY_MEDIA_RETENTION_INTERVAL_MS, CMS_STORY_MEDIA_RETENTION_BATCH_SIZE). Le délai dépend de cette cadence, du backlog et des reprises stockage/cache; l’accès brut est bloqué avant la suppression des octets. Les copies déjà téléchargées ou conservées par un CDN ne peuvent pas être révoquées.
