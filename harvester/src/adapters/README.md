# Adaptateurs

Chaque fichier de ce dossier correspond à **un fournisseur externe** et implémente le contrat `BaseAdapter` défini dans `../core/base-adapter.ts`.

## Règles

- Un adaptateur = un fichier, une responsabilité, moins de 100 lignes.
- Le nom de l'adaptateur sert de nom de file BullMQ (`harvest-<name>`) : il doit être stable.
- Le payload d'un job ne contient que des identifiants (`externalId`, `parentId?`).
- La réponse brute est validée par Zod avant toute écriture.
- Le brut est conservé dans `external_api_cache`, puis l'entité est upsertée sur `(source, external_id)`.
- Les sous-ressources sont reprogrammées via `dispatchNextJob`, jamais traitées en boucle synchrone.
- Un `429` doit lever `HttpError` (via `fetchJson`) pour que la file soit gelée.

## Modèle

`example.adapter.ts` et `example-photo.adapter.ts` montrent le cycle complet. Ils sont désactivés par défaut et activés avec `HARVESTER_ENABLE_EXAMPLE=1`.

## OpenStreetMap / Overpass

L'adaptateur OSM est désactivé par défaut. Pour le démarrer explicitement, configurer
`HARVESTER_ENABLE_OSM=1` et fournir `HARVESTER_OSM_ENDPOINT` avec l'URL de l'interpréteur
(`https://.../api/interpreter`). Aucun endpoint public n'est utilisé par défaut; l'absence
de configuration fait échouer le démarrage si l'adaptateur est activé. Les identifiants
acceptés sont `node/<id>`, `way/<id>` et `relation/<id>`.

La file BullMQ limite les appels à une requête par 60 secondes, partagée entre les workers
connectés au même Redis. Les requêtes HTTP n'ont qu'une tentative interne; BullMQ applique
au plus cinq tentatives par job. Pour le dimensionnement, retenez la borne conservatrice de
7 200 requêtes/jour par file (cinq tentatives par minute). Des Redis ou déploiements séparés,
même derrière la même adresse IP, s'additionnent au quota global. Le `User-Agent` identifie
RealStackCMS. Les réponses `429` respectent `Retry-After` et suspendent la file. Overpass
public est partagé et indique dans sa [documentation Commons un fair use indicatif d'environ
10 000 requêtes/jour et 1 Go/jour](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html),
tous consommateurs confondus. Gardez une cadence basse, surveillez vos usages et choisissez
un proxy ou une instance auto-hébergée pour une charge supérieure. N'envoyez pas de requêtes
de masse.

Si des lieux OSM sont rendus publics, affichez l'attribution **© OpenStreetMap contributors**
avec un lien vers [la notice copyright et la licence ODbL](https://www.openstreetmap.org/copyright).
La route optionnelle Locations ajoute ces métadonnées à ses réponses lorsqu'elles contiennent
des données OSM.

## Checklist d'ajout

- [ ] Schéma Zod du format brut.
- [ ] URL et en-têtes d'authentification via variables d'environnement serveur.
- [ ] `rateLimit` conforme à la documentation du fournisseur.
- [ ] Upsert idempotent du cache et de l'entité.
- [ ] Dispatch des enfants.
- [ ] Test d'idempotence et test de rate-limit.
- [ ] Enregistrement dans `../index.ts`.
