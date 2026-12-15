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

`npm run preflight:prod` vérifie la configuration du processus. Il ne contacte ni PostgreSQL, ni Redis, ni le webhook et ne modifie aucun fichier. Les diagnostics citent les noms de variables sans afficher leurs valeurs. `npm run start` exécute ce contrôle avant l'API. Pour déployer, utilisez le lanceur décrit dans le [README racine](../README.md).

Le backend en production requiert `NODE_ENV=production`, `DATABASE_URL` avec un hôte distant, des identifiants et un mot de passe non triviaux, `REDIS_URL` avec un hôte non local, `AUTH_SECRET` d'au moins 32 caractères, `API_BASE_URL` et `EXPO_PUBLIC_API_URL` HTTPS publiques, `CORS_ORIGINS` explicite avec des origines HTTPS non locales, `ACME_EMAIL` valide, ainsi que `EMAIL_PROVIDER=webhook`, `EMAIL_WEBHOOK_URL` HTTPS non locale et `EMAIL_FROM` configuré. Le provider `console` journalise le contenu des messages et `smtp` n'est pas implémenté. Le webhook doit être un endpoint de confiance.

Compose construit `DATABASE_URL` sans encoder les valeurs de `POSTGRES_USER`, `POSTGRES_PASSWORD` et `POSTGRES_DB`. Ces trois valeurs doivent utiliser uniquement les caractères URL-safe `[A-Za-z0-9._~-]`. Le préflight refuse les caractères réservés, les valeurs déjà encodées et les paramètres ou fragments d'URL. Choisissez un mot de passe fort.

Les URL S3 HTTPS et leurs identifiants sont vérifiés si `CMS_STORAGE_DRIVER=s3`. OIDC est désactivé en production et sa configuration y est refusée. `CMS_BOOTSTRAP_ADMIN_TOKEN` doit être fort s'il est fourni. Le contrôle ne lit pas `.env` et ne prouve pas la disponibilité réseau ni la force cryptographique réelle des secrets.

Pour créer le premier administrateur en production, configurez un `CMS_BOOTSTRAP_ADMIN_TOKEN` aléatoire fort et saisissez-le dans le formulaire d’inscription. Retirez-le de la configuration après amorçage. Sans jeton fort, la création du premier compte est refusée. Les inscriptions suivantes exigent une invitation liée à l’adresse e-mail. Les liens d’invitation et de récupération transmettent leur jeton dans le fragment de l’URL. Les jetons de récupération expirent après une heure, sont utilisables une fois et leur consommation révoque les sessions.

Avant la migration qui rend les adresses uniques sans tenir compte de la casse, sauvegardez la base et comptez les groupes en conflit avec cette requête en lecture seule.

```sql
SELECT count(*) AS duplicate_groups
FROM (SELECT lower(email) FROM cms_users GROUP BY lower(email) HAVING count(*) > 1) AS duplicates;
```

Si le résultat est non nul, la migration s’arrête. Faites vérifier les comptes concernés par un administrateur habilité, résolvez les doublons en préservant les droits et les données de chaque propriétaire, puis relancez le contrôle avant la migration. Aucune fusion automatique de comptes n’est effectuée.

`EMAIL_WEBHOOK_SECRET` est obligatoire en production et doit être distinct des secrets d’authentification. Le relais reçoit le JSON `{to, subject, text, from}` avec `X-RealStack-Timestamp` en secondes Unix et `X-RealStack-Signature` sous la forme `sha256=<hex>`. Vérifiez le HMAC-SHA256 de `timestamp + "." + corps HTTP brut` en temps constant et rejetez les horodatages trop anciens côté destinataire. Le transport vérifie les adresses DNS publiques, épingle l’adresse de connexion et refuse les redirections. Le relais doit rester sous votre contrôle.

Le préflight exige `NODE_ENV`, `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, `CMS_ADMIN_HOST`, `API_BASE_URL`, `EXPO_PUBLIC_API_URL`, `CORS_ORIGINS`, `ACME_EMAIL`, `EMAIL_PROVIDER`, `EMAIL_WEBHOOK_URL` et `EMAIL_FROM`. Les deux URL de l'API doivent correspondre à l'origine HTTPS de `CMS_ADMIN_HOST`. `CORS_ORIGINS` doit inclure cette origine et contenir uniquement des origines HTTPS canoniques sur des noms DNS publics. Le contrôle vérifie leur syntaxe sans résoudre les noms. `CMS_INTERNAL_SECRET` doit rester vide en production.

Le lanceur transmet les valeurs nécessaires au profil de production. Il dérive `DATABASE_URL` du tuple PostgreSQL et les deux URL publiques de `CMS_ADMIN_HOST`. `EXPO_PUBLIC_API_URL` est aussi un argument de construction du frontend. `ACME_EMAIL` est transmis à Caddy pour les certificats.

Le lanceur exige `CMS_PROD_DATA_DIR`, un chemin absolu dédié hors du checkout, sans `..` ni deux-points. Préparez ses sous-répertoires `postgres`, `redis` et `media` avec les droits d’écriture et les labels SELinux adaptés aux conteneurs. Le lanceur ne crée pas ces répertoires pendant le contrôle et utilise le projet Compose `realstackcms-prod` pour les volumes nommés.

Sur un hôte SELinux, les volumes nommés adossés à des répertoires peuvent nécessiter un étiquetage préalable. Préparez un répertoire réservé à cette application. Pour un emplacement d’exemple `/srv/realstackcms-prod`, un administrateur peut exécuter les commandes suivantes après avoir adapté le chemin à son installation.

```bash
sudo install -d -m 0750 -o "$(id -u)" -g "$(id -g)" /srv/realstackcms-prod
mkdir -p /srv/realstackcms-prod/{postgres,redis,media}
sudo semanage fcontext -a -t container_file_t '/srv/realstackcms-prod(/.*)?'
sudo restorecon -Rv /srv/realstackcms-prod
ls -Zd /srv/realstackcms-prod /srv/realstackcms-prod/{postgres,redis,media}
sudo restorecon -nRv /srv/realstackcms-prod
```

Si une règle existe déjà, vérifiez-la avant de la modifier avec `semanage fcontext -m`. Vérifiez les UID/GID utilisés par les images et attribuez à chaque sous-répertoire les droits d’écriture correspondants. Avec Podman rootless, `podman unshare chown UID:GID CHEMIN` permet de régler la propriété dans l’espace de noms du conteneur. Les UID/GID dépendent des images et de leur configuration. Évitez les permissions ouvertes à tous. Vérifiez ensuite l’accès depuis les conteneurs et leurs journaux en cas de refus.

Les options d’un volume nommé existant peuvent conserver son ancien chemin source après un changement de `CMS_PROD_DATA_DIR`. Pour migrer, arrêtez les services, sauvegardez et vérifiez les données et les options des volumes, puis préparez et restaurez les données dans les nouveaux répertoires avant de recréer les volumes concernés. Vérifiez leur source et l’intégrité des données avant de redémarrer. Ne supprimez aucun volume ou répertoire contenant des données sans sauvegarde vérifiée.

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
