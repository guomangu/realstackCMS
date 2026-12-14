# Backend (Hono + TypeScript + Drizzle)

L'API backend est développée avec [Hono](https://hono.dev/) et **Drizzle ORM** sur PostgreSQL 16 + PostGIS.

## Lancement

Le backend est orchestré par `compose.yaml`, compatible **Podman** (Fedora 44) et **Docker**.
Les images backend et harvester sont basées sur Node.js 24.

```bash
# Depuis la racine : lance tout le stack (aucune option)
./start.sh
```

## Préflight de production

`npm run preflight:prod` vérifie uniquement la configuration du processus; il ne contacte ni PostgreSQL, ni Redis, ni le webhook et ne modifie aucun fichier. Les diagnostics citent les noms de variables et n'en affichent jamais les valeurs. `npm run start` exécute ce contrôle avant l'API.

Le backend en production requiert `NODE_ENV=production`, `DATABASE_URL` avec un hôte distant, des identifiants et un mot de passe non triviaux, `REDIS_URL` avec un hôte non local, `AUTH_SECRET` d'au moins 32 caractères, `API_BASE_URL` et `EXPO_PUBLIC_API_URL` HTTPS publiques, `CORS_ORIGINS` explicite avec des origines HTTPS non locales, `ACME_EMAIL` valide, ainsi que `EMAIL_PROVIDER=webhook`, `EMAIL_WEBHOOK_URL` HTTPS non locale et `EMAIL_FROM` configuré. Compose dérive `DATABASE_URL` sans encoder le secret, donc son mot de passe doit utiliser uniquement l'alphabet URL-safe `[A-Za-z0-9._~-]`. Le provider `console` journalise le contenu des messages et `smtp` n'est pas implémenté; tous deux sont refusés par le préflight. Le webhook doit être un endpoint de confiance. Les URLs S3 HTTPS et leurs identifiants sont vérifiés si `CMS_STORAGE_DRIVER=s3`; tout paramètre OIDC déclenche la validation du bloc complet (issuer, client ID/secret et redirect URI HTTPS publique). `CMS_BOOTSTRAP_ADMIN_TOKEN` est optionnel, mais doit être fort s'il est fourni. Le contrôle ne lit pas `.env` et ne prouve pas la disponibilité réseau ni la force cryptographique réelle des secrets.

Variables réellement requises par ce contrôle : `NODE_ENV`, `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, `API_BASE_URL`, `EXPO_PUBLIC_API_URL`, `CORS_ORIGINS`, `ACME_EMAIL`, `EMAIL_PROVIDER`, `EMAIL_WEBHOOK_URL` et `EMAIL_FROM`. `EXPO_PUBLIC_API_URL` est aussi un argument de build du frontend; le préflight reçoit la même URL pour la valider. `ACME_EMAIL` est transmis à Caddy pour les certificats; le backend la valide depuis l'environnement du déploiement. Le profil de production doit construire `DATABASE_URL` depuis le même `POSTGRES_USER`, `POSTGRES_PASSWORD` et `POSTGRES_DB` que le service PostgreSQL. Le service backend de `compose.yaml` transmet actuellement `DATABASE_URL`, `REDIS_URL`, `NODE_ENV`, `API_PORT`, `AUTH_SECRET`, `CORS_ORIGINS`, `CMS_MEDIA_DIR`, `CMS_BOOTSTRAP_ADMIN_TOKEN`, `CMS_INTERNAL_SECRET` et `CMS_PUBLIC_CNAME_TARGET`. Le profil production doit aussi transmettre `API_BASE_URL`, `EXPO_PUBLIC_API_URL`, `ACME_EMAIL`, `EMAIL_PROVIDER`, `EMAIL_WEBHOOK_URL` et `EMAIL_FROM` au conteneur backend pour que le contrôle passe.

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
