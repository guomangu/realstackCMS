# 07 — État d'Avancement, Tests & Roadmap
> **Chapitre 7** | **Statut :** Vivant (à mettre à jour en fin de session) | **Maj :** 2026-12-14
> **Env. de référence :** Fedora 44 (Ultramarine) — Podman 5.8+, podman-compose 1.6+, Node 22+
> **Dernier `npm run ci:local` complet (P22, 2026-12-12) :** réussi sur Node `v22.23.4` / npm `10.9.9` : `npm ci` ajoute 993 paquets; Bash, garde des 2 179 fichiers et typechecks backend/Harvester/frontend OK; static shell `2/2`; Backend `381/381` (76 suites); Harvester `39` réussis + `2` ignorés / `41` (14 suites); Frontend Vitest `343/343` (127 fichiers), lint `0` erreur / `56` avertissements; CLI `138/138` (25 suites); Expo SDUI `139/139` (26 suites). L’intégration PostgreSQL, les E2E Playwright navigateur et l’export/build Expo Web ne sont pas inclus dans `ci:local`.
> **Validation locale racine (2026-12-12, antérieure à P13) :** `npm test` racine termine avec exit `0`; Backend `373/373`, Harvester `39` réussis / `41` découverts (2 intégrations ignorées sans variables d’environnement) et Frontend Vitest `327/327` sur `125` fichiers. Typechecks backend/harvester/frontend et build/export frontend passent. Ce run n’inclut pas les suites PostgreSQL ni Playwright.
> **Validation ciblée P4 après refactor (2026-12-11) :** Backend `367/367` (74 suites), Harvester `34/34` (13 suites), typechecks backend/harvester, `bash -n start.sh stop.sh scripts/*.sh` et `git diff --check` réussis. Ce n’est pas un nouveau run complet de `ci:local`; l’intégration PG et les E2E restent non exécutés.
> **Validation ciblée P6 (2026-12-11) :**
> - **Intégration :** `podman compose -f compose.test.yaml up -d --wait` a fourni
>   PostgreSQL/PostGIS/pgvector healthy sur `5433` et Redis healthy sur `6380`.
>   `DATABASE_URL=postgres://postgres:postgres_password@127.0.0.1:5433/universal_test`
>   `REDIS_URL=redis://127.0.0.1:6380 npm run test:integration --workspace harvester`
>   a terminé avec **1/1 réussi, 0 échec, 0 ignoré**.
> - Le test appelle `createApp.request` sur le plugin Hono optionnel
>   `legacyHarvesterPlugin` (`POST /api/harvest/example` → `202`), consomme le vrai job
>   BullMQ/Redis `harvest-example` avec un worker Harvester en processus, puis vérifie
>   `external_api_cache` et `locations.geom` (PostGIS SRID 4326, coordonnées attendues).
>   Le fournisseur HTTP est une fixture locale. Cela ne prouve ni un appelant API dans
>   le cœur/production, ni le fonctionnement du conteneur Harvester du profil dev.
>   L’adaptateur d’exemple est désactivé dans ce conteneur, qui reste `unhealthy`.
>   Le job est dans CI `backend-integration`; `ci:local` ne lance pas cette suite.
> - **Branche intégrée après `npm ci` :** typecheck Frontend réussi; Vitest complet réussi,
>   **122 fichiers / 320 tests**. Le doublon de propriété `getAllKeys` qui causait
>   `TS1117` a été supprimé. Aucun nouveau lint n’est revendiqué; le dernier résultat
>   documenté reste celui de P5 (0 erreur, 56 avertissements).
> - **Rootless et services locaux :** `podman info` indique `Rootless=true`; `/` sur
>   `127.0.0.1:8080` répond `200`, l’API annonce DB+Redis OK, et PostgreSQL, Redis,
>   backend et Caddy sont healthy/up. Le Harvester dev reste `unhealthy` comme décrit
>   ci-dessus : le stack complet n’est donc pas déclaré healthy.
> - **BrowserOS Neo :** l’accueil local répond `200`; le lien Studio mène à `/login`.
>   À 316 px de viewport (équivalent visuel à 200 % sur 632 px), aucun débordement
>   horizontal n’est apparu; le libellé du bouton s’enroule sur deux lignes. Aucun défaut
>   reproductible n’a justifié de changement d’interface.
> **Validation ciblée P7 (2026-12-11) :** le harvester passe **39 tests unitaires**, dont 5
> nouveaux tests OSM (IDs stricts, parsing node/way/relation et coordonnées, erreurs,
> configuration endpoint, ID rejeté avant configuration); le script en dénombre 41,
> dont 2 tests d’intégration ignorés en l’absence de variables d’environnement dans ce run.
> Avec les services dédiés PostGIS/Redis (`5433`/`6380`), cette commande passe **2/2** :
> `DATABASE_URL=postgres://postgres:postgres_password@127.0.0.1:5433/universal_test REDIS_URL=redis://127.0.0.1:6380 npm run test:integration --workspace harvester`.
> le parcours existant example et le nouveau `POST /api/harvest/openstreetmap` → BullMQ →
> worker OSM → serveur HTTP de fixture local → cache + `locations.geom` SRID 4326. La fixture
> vérifie aussi le `User-Agent` identifié et la requête centrée `out center tags`; aucun appel
> à Overpass public n’est effectué. Le test de route legacy passe **3/3**, avec l’attribution
> OSM/ODbL/copyright sur liste et détail OSM, absente pour `example`. Typechecks backend et
> harvester, build harvester et `git diff --check` réussis. La suite HTTP existante couvre
> `Retry-After` en secondes/date, le `429` (7 s) et maintenant le timeout interne `AbortSignal`;
> ces assertions sont incluses dans les comptes ci-dessus. L’activation réelle reste
> conditionnée à `HARVESTER_ENABLE_OSM=1` et `HARVESTER_OSM_ENDPOINT`; sans opt-in, le worker
> ne consomme pas cette file et aucune requête OSM n’est envoyée.
> **Validation finale P8 — Expo SDK 58 (2026-12-12, main `a3a5aaa`) :** Expo `58.1.2`,
> Router `58.0.35`, React Native `0.88.2`. Après `npm ci` workspace (993 paquets), Vitest
> passe **124 fichiers / 325 tests**, typecheck OK, lint 0 erreur/56 avertissements
> préexistants; `expo install --check` passe avec les deux manifests. React/DOM directs du
> frontend restent en `19.3.0`, recommandés par Expo; Vitest alias seulement React, DOM et
> sous-chemins vers les copies racine `19.3.1`. `npm ci` standalone (885 paquets) laisse un
> arbre React/DOM uniquement `19.3.0`. Expo Doctor passe **19/20**; l’écart signale les
> doublons React/DOM racine/frontend et des peers natifs. Les exports Web workspace et
> standalone produisent chacun **94 routes**. Les deux audits `--omit=dev` donnent 0 avis
> high/critical et **3 moderate** via Expo → `@expo/fingerprint` → `minimatch`;
> `npm audit fix --force` propose Expo `52.0.49`, rétrogradation refusée. Le build du
> Dockerfile frontend passe sous Podman rootless (`realstackcms-frontend-sdk58-check`).
> BrowserOS Neo sur `http://127.0.0.1:8080/` (page 19) : accueil 200, titre/description,
> clic « Ouvrir le Studio » vers `/studio`, puis redirection `/login` (création admin), sans
> soumission de formulaire ni création de compte; le deep link
> malformé `?next=%E0%A4%A` ne bloque pas la page. Mesure dans iframe même origine à 316 CSS
> px : viewport/clientWidth/scrollWidth `316`, sans débordement; l’API BrowserOS ne pouvait
> pas redimensionner son viewport à 316 px, ce contrôle ne valide donc pas le zoom navigateur.
>
> **Limite native/OTA P8 :** aucun dossier `ios/` ou `android/`, build appareil/simulateur,
> dépendance `expo-updates` ou `runtimeVersion`; rien n’a été publié. Un bundle SDK 58 ne
> doit pas cibler des binaires SDK 57.

**Parcours P9 — création d’un site photo depuis l’admin (2026-12-12) :** revue BrowserOS
Neo PASSÉE sur `http://localhost:8080`, dans un seul onglet. Le premier administrateur a
été créé par le formulaire `/login`, puis connecté. `127.0.0.1:8080` renvoyait à `/login`
sans cette session, car l’authentification observée était sur l’origine `localhost`.
Depuis Studio, la recette « Réseau Social » a créé et publié « Réseau Social
Communautaire », `social-community-1` (`http://localhost:8080/s/social-community-1`).
L’accueil et les routes `/posts/:slug` sont visibles; la recette fournit trois posts
textuels et deux commentaires. La page `/posts/bienvenue` affiche « J’aime » (12); un clic
montre 1, puis retour/rechargement rétablit 12 : aucune persistance d’une réaction
utilisateur n’est démontrée. `/membre/nora` liste des contenus mais n’a ni bouton « Suivre »,
ni avatar ou bio; `/comments/merci-camille` n’a pas de formulaire de commentaire.

Le site créé est un journal texte publié, pas un réseau photo complet : le modèle `post`
n’avait pas de champ média. Au moment de P9, les routes Studio « Entrées » (`/content/post`)
et « Réseaux sociaux » ramenaient vers `/entities`; le fix de route a été vérifié ensuite
par la spec UI de navigation P10. `e2e/specs/125-sitegu-instagram-gui-e2e.spec.ts` écrit
via API et utilise un compte externe par défaut; il ne valide pas le parcours humain UI.

**P10 — édition de photos depuis Studio (2026-12-12) :** BrowserOS Neo a terminé le
parcours humain sur `localhost:8080` : accès Studio, import depuis la Médiathèque, ajout
du champ média au modèle `post`, création en brouillon, publication et édition du topic.
Le média importé durant cette revue manuelle est `frontend/assets/images/expo-logo.png` :
c’est un logo de test, pas une vraie photo. Le Playwright importe lui aussi un PNG de test,
mais lui donne un nom QA unique `qa-photo-<suffix>.png` à chaque run pour vérifier le
pipeline Studio sans toucher aux assets préexistants. Ses octets proviennent du même PNG
local. Une vraie photo pourra ensuite être importée dans la Médiathèque et sélectionnée
sur le champ média du post.
La photo est visible sur le détail et le profil. Sur le post manuel de la recette déjà
publiée, le flux affiche le titre mais pas l’image; cette limite de l’ancien arbre Canvas
est reportée à P12, où une recette neuve avec binding sera vérifiée. La console BrowserOS
a aussi signalé `#418`. La spec Playwright UI-only utilise l’input fichier du Studio et
le nom unique `qa-photo-<suffix>.png`. Le dernier run ciblé a passé (`1/1`, 9,3 s) :
connexion par formulaire, upload UI, liaison du média, création et publication depuis
Studio, titre dans le flux, photo du détail et du profil. La vérification image cible le
fichier par nom accessible, confirme son URL `/api/v1/media/` et `naturalWidth > 0`;
l’identifiant DAM n’est pas le storage key d’URL. Le cleanup a supprimé le post dans
Studio puis confirmé sa disparition avant de supprimer l’asset exact; le test n’a laissé
aucun résidu. Les itérations précédentes ont confirmé publication `published` version 2,
puis permis de corriger les locators et de stabiliser le cleanup. Le pré-nettoyage a
supprimé deux anciens posts QA dans Studio, puis uniquement leurs médias nommés
`qa-photo-mxjsfsb3.png` et `qa-photo-mxjsgmm4.png`, après vérification de chaque post absent.
Un essai antérieur avait retiré un `expo-logo.png` homonyme sans identification certaine.
Le post manuel `v-rification-media-studio` reste intact et un média `expo-logo.png`
préexistant reste.

Les likes, commentaires publics et le suivi ne sont pas persistants/validés par P10 :
ces interactions restent dans le périmètre P11.

**P11 — interactions sociales persistantes (validé, 2026-12-12) :** les réactions
« J’aime » et les suivis sont propres à chaque utilisateur et site; les mutations exigent
un JWT visiteur valide et le compte est rechargé pour vérifier qu’il n’est ni bloqué ni
non confirmé. L’auteur d’un commentaire est dérivé du compte côté serveur (l’e-mail n’est
jamais exposé), son texte est limité à 1–2 000 caractères et il reste `pending` jusqu’à
approbation par un administrateur ayant `site:write`. La lecture publique ne retourne que
les commentaires approuvés; l’auteur connecté peut aussi voir ses propres commentaires
en attente. La migration additive `0088_social_interactions.sql` et les stores ont été
validés en base PostgreSQL isolée, avec une seconde migration sans changement; aucune
donnée de développement n’a été modifiée. La commande backend ciblée
`node ../scripts/with-test-lock.mjs -- node --import tsx --test tests/social-interaction-store.test.ts tests/social-interactions-api.test.ts`
(depuis `backend/`) passe **7/7**. Elle vérifie notamment que le rendu public d’une page
existante (`/api/v1/render/social-community-1/navigation`) et l’état social d’un document
publié répondent `200` même si le site local est `draft`, tandis qu’un site absent et un
document non publié répondent `404`. Les autres cas couvrent l’idempotence like/follow, le
scoping site/utilisateur, l’authentification, l’identité non falsifiable, la visibilité des
commentaires pending puis approuvés et les permissions de modération. Le frontend social
ciblé passe **23/23 tests sur 5 fichiers**; les correctifs finaux de route et d’état de suivi
passent aussi les vérifications ciblées **5/5** (contrat de routes) et **3/3** (profil auteur).
Le build Expo Web passe et produit **99 bundles, 94 routes statiques**.

La spec Playwright UI-only `e2e/specs/p11-social-interactions-ui.spec.ts` passe **1/1 en
12,0 s** avec `E2E_BASE_URL=http://localhost:8080 npm run test:e2e -- --grep 'visitors like,
comment with moderation, and follow from the public site'`. Elle vérifie création d’un compte
visiteur, like/unlike avec rechargement, commentaire en attente puis approbation Studio,
visibilité publique et follow/unfollow avec rechargement; son cleanup passe par l’UI Studio.
BrowserOS Neo a également passé le parcours sur `localhost:8080`, dans l’onglet local déjà
ouvert : visite anonyme, like puis retrait avec compteurs persistants, commentaire en attente
et approbation par l’admin, commentaire approuvé visible publiquement, suivi puis retrait avec
compteur d’abonnés `0 → 1 → 0` persistant après rechargement. Les deux comptes QA et le post
temporaire `p11-browseros-qa-neo-20261212a` ont ensuite été supprimés dans Studio; la liste
des comptes est vide, la file de modération est à `0`, et le post préexistant
`v-rification-media-studio` ainsi que ses médias sont restés intacts.

**P12 — parcours Instagram depuis Studio (E2E automatisé ciblé, 2026-12-12) :** le
spec `e2e/specs/p12-studio-instagram-site.spec.ts` crée un site neuf depuis Studio,
applique la recette sociale, importe `e2e/assets/p12-neutral-photo.png` via la
Médiathèque, puis publie une fiche photo depuis les formulaires Studio. Il vérifie la
photo dans le flux après rechargement (source `/api/v1/media/`, visible et
`naturalWidth > 0`), le détail et le profil; les comptes visiteurs sont créés par UI.
Le spec vérifie like/unlike, commentaire en attente invisible publiquement puis approuvé,
et follow/unfollow persistants après rechargement. Résultat final : la commande
`E2E_BASE_URL=http://localhost:8080 npm run test:e2e -- e2e/specs/p12-studio-instagram-site.spec.ts`
passe **1/1 en 15,7 s**. Son cleanup UI des comptes, de la fiche, des contenus d’exemple,
du média et du site P12 a réussi. Le test n’écrit aucun contenu par API/SQL/fixture; ses
observateurs réseau vérifient seulement les réponses aux actions UI. La suite E2E
complète n’a pas été relancée.

**P12 — revue manuelle BrowserOS Neo (2026-12-12, distincte de l’E2E) :** dans le même
onglet `localhost:8080`, l’image a été importée et associée depuis Studio; le post photo
est visible dans le flux, le détail et le profil après rechargement. Like/unlike et
follow/unfollow persistent; le commentaire en attente reste invisible publiquement,
le CTA Studio ouvre la modération sociale, l’approbation le rend public et le rejet le
maintient privé après rechargement. Le cleanup UI a supprimé les données QA et
`social-community-1` est resté intact.

Les validations ciblées backend média, recette média et Canvas frontend passent
respectivement **3/3**, **2/2** et **3/3**; typechecks et export Expo Web passent (**99
bundles, 94 routes**). Le site local et le proxy répondent `200`. Une exécution générale
backend lancée accidentellement a terminé à **379/381**, avec deux échecs non attribués;
le filtre demandé n’a pas été transmis par le script npm. Les tests P12 isolés passent
et restent le résultat attribuable à ce jalon.

**P52 — parcours agent Instagram (2026-12-13) :** la spec Playwright cible `1/1` via
`--list`; le parcours complet avec provisionnement HTTP et vérification publique/Studio
passe **1/1 en 16,6 s**. Le seed utilise le macro `social-community` et le slug synthétique
`p52-instagram-mxma0cca-14p3x`. Entre le premier POST de création du site et le feed avec
la photo chargés, `duration_ms=3696`. Le run a créé **2 comptes**, **1 média** et **1 post**;
il a vérifié la photo dans le feed, le détail et le profil, like/unlike, follow/unfollow,
les deux comptes dans Studio, puis un commentaire approuvé et un rejeté dans la modération;
après rechargement, l’approuvé est visible et le rejeté absent.

Le run a révélé que la contrainte DB attend l’acteur `system` : le helper émet un jeton
`actorKind=service`, converti en acteur `system` par le backend avant l’audit DB; un test
de mapping vérifie cette conversion. Le run a aussi révélé un détail dupliqué (titre
affiché trois fois et deux images); le rendu a été corrigé puis la
régression de heading et photo uniques passe **4/4**. Les tests ciblés backend passent
**19/19**, authorizer **4/4**, frontend `canvas-widgets` **4/4**. TypeScript backend et
frontend passent; backend build et export Expo Web passent (**99 bundles**). Lint : **0
erreur**, **56 avertissements préexistants**. La garde 100 lignes passe (**2 229 fichiers**)
et `git diff --check` passe.

BrowserOS Neo : `ensure-running` a trouvé le processus actif, mais aucun MCP BrowserOS
n’était exposé; revue manuelle **BLOQUÉE / NON EXÉCUTÉE**, sans navigateur de remplacement.
À la clôture de P52, la similarité vérifiée couvrait photo feed→détail→profil, likes,
état follow, commentaires et modération. P53 ajoute la vérification du flux Following
chronologique; Stories, Reels, DM et classement algorithmique ne sont pas revendiqués.

Après le run normal, l’API confirme **0 site actif**; Redis test passe de **15 clés à 0**
après vidage. Compose `down --volumes` a retiré stack, conteneurs, réseau et volumes;
artefacts, fichiers temporaires, média et export ont été supprimés. Les ports
**3000/3002/8080/8081/5433/6380** étaient libres après ce run P52 normal; la démonstration
finale P53 décrite ci-dessous a ensuite été conservée sur `localhost:8080`.

**P53 — flux Following chronologique et démonstration retenue (2026-12-13) :** le parcours
Playwright complet passe **1/1**. Le seed HTTP CMS seulement crée **3 comptes**, **3 posts
explicites** (photo + deux textes) pour deux auteurs, et **1 média**; l’API confirme **6
posts publiés** au total, les trois autres venant des exemples de la recette. Le scénario
vérifie « Pour vous », le JWT de visiteur limité au site, puis « Abonnements » : posts d’un
auteur suivi uniquement, ordre `publishedAt DESC` (repli `createdAt` pour les documents
legacy), persistance après reload et disparition après unfollow. Les états anonyme et JWT
expiré vérifient le message de connexion, le `401` et le lien de reconnexion. Likes,
commentaire pending, modération Studio, approbation/rejet et relecture publique de P52
passent aussi. **`pageerror=0`**, **0 console.error inattendue**, et **1 console HTTP 401
attendue** corrélée au statut 401 et au chemin exact du flux Following expiré.

La génération depuis la première requête API de création du site jusqu’à la photo visible
dans le feed prend **3 728 ms**. Slug conservé : `p52-instagram-mxmdbco6-zz3vz`.
`P52_RETAIN_DEMO=1` laisse le site, ses comptes, ses posts et son média pour revue manuelle
sur **http://localhost:8080**; l’API **3002**, PostgreSQL **5433** et Redis **6380** restent
actifs. Ne pas nettoyer cette instance avant le retour utilisateur.

BrowserOS Neo : `python3 tools/browseros_neo.py ensure-running` a lancé ou réutilisé Neo,
mais aucun outil MCP BrowserOS n’est exposé dans la session. Revue **BLOQUÉE / NON
EXÉCUTÉE**; connexion BrowserOS puis redémarrage du client Codex requis, sans fallback.
Le comportement comparé est uniquement le feed chronologique des comptes suivis décrit
par [Meta](https://about.fb.com/news/2022/03/two-new-ways-to-control-your-instagram-feed/). Stories, Reels, messages directs et classement algorithmique ne sont pas revendiqués.

**P54 — présentation photo-first de `social-community` (2026-12-14, main `e73fb62`) :** les changements intégrés couvrent le payload Canvas et les seeds de recette (`ba0f3ca`), le shell public et ses interactions (`ed181d3`), les assertions E2E/docs (`ad98139`), puis le réglage de la pile de cartes photo (`6a3760d`, merge `e73fb62`). Une nouvelle génération par macro/API ne sème plus les anciens posts de forum ni les deux commentaires orphelins; les exemples existants de la démo retenue ont été retirés par API CMS. Les trois posts photo de la démo sont conservés. Aucun SQL n'a été utilisé.

Le rendu social garde une colonne de fil centrée, navigation latérale desktop/compacte mobile, cartes photo, détails sans titre recette ni breadcrumbs CMS dupliqués. Recherche, hashtag, filtres par type et tri restent accessibles dans un drawer; le test vérifie la recherche d'un hashtag synthétique et le lien exact du résultat. Le CTA « Créer une publication » ouvre le formulaire CMS réel `publier-post`; le test soumet une publication et vérifie l'acceptation API puis la fermeture accessible du drawer et du composer. Following, likes, profils, commentaires et modération Studio avec relecture après reload restent couverts. Les posts fixture P53 utilisent maintenant un média CMS afin que les cartes For You et Following restent photo-first.

Validations après intégration : backend ciblé **7/7**, typecheck et build PASS; frontend après ajustement visuel ciblé **10/10**, typecheck et export (**99 bundles / 94 routes**) PASS. Le Playwright complet passe **1/1 en 17,4 s**. Son provisioning API-only crée **3 comptes, 1 média et 3 posts**; la mesure, de la première requête de création au feed/photo prêt, est **4 249 ms**. Les interactions UI vérifient le POST composer, la recherche, Following chronologique, likes, profils, commentaires et modération Studio avec reload. Une réponse HTTP `401` est attendue uniquement pour la session Following expirée; **0 pageerror** et **0 erreur console inattendue**.

BrowserOS Neo **PASS** dans l'onglet dédié réutilisé (groupe `3B7BE…`, page 5) : revue du home photo-first à **824×871**, du drawer de recherche et du composer à l'ouverture/fermeture, de l'état Following, de la demande de connexion anonyme et du détail sans breadcrumb/titre recette répété; la page est revenue sur l'accueil. Aucun rapport console BrowserOS dédié n'a été collecté; l'absence d'erreurs de page/console provient du Playwright automatisé. La démo `p52-instagram-mxmdbco6-zz3vz` et les services restent actifs sur **http://localhost:8080**, API **3002**, DB et Redis; ne pas nettoyer cette instance avant le retour utilisateur. Aucun claim Stories, Reels, DM ou classement algorithmique.

**P55 — Stories photo éphémères (2026-12-14, validation API isolée) :** le contrat API
permet au visiteur authentifié du même site de publier une image, lister ses Stories et
celles des comptes suivis, marquer une Story comme vue et supprimer uniquement ses propres
Stories. L'expiration est calculée côté serveur à 24 h; la liste écarte les documents
expirés et les comptes non suivis. L'E2E `e2e/specs/p55-social-stories-api.spec.ts`
provisionne le site, ses visiteurs, le média et les Stories uniquement par l'API CMS,
puis nettoie dans `finally`. Les tests Hono ciblés passent **2/2**, le Playwright API-only
**1/1 en 0,92 s**, et le viewer frontend ciblé **3/3** avec typecheck/export web passés.

Sur PostgreSQL jetable, les **90 migrations** ont été appliquées, dont
`0089_cms_social_story_views.sql`; un second démarrage du migrateur n'en a appliqué aucune.
Le store Drizzle réel confirme l'idempotence de `markSeen` et l'isolation par visiteur.
Après l'E2E, aucun site `p55-*` ne restait et Redis comptait zéro clé. La démo P52 et sa
base n'ont pas été modifiées.

BrowserOS Neo : les outils MCP sont exposés; l'onglet P55 existant (page 4, chemin
`/s/p55-stories-review-mxmkvmvx/compte`) a été réutilisé. Il affiche « Ce site est
inaccessible » car la preview `localhost:8080` est arrêtée. Revue complète
**BLOQUÉE / NON EXÉCUTÉE**; aucune fixture n'a été recréée. Podman 5.8.11 échoue avant
Compose (`newuidmap`, écriture de `uid_map` refusée par EPERM), `sudo` est empêché par
`no new privileges`, et Docker/PostgreSQL/Redis locaux sont absents. Aucun service ni
fixture P55 ne reste actif. Condition de reprise : fournir un moteur conteneur rootless
fonctionnel ou PostgreSQL/PostGIS et Redis de test isolés, puis relancer API/preview et
la revue dans l'onglet existant. Aucun identifiant synthétique ni secret n'est consigné.

**P56 — création de Stories photo depuis le shell social (2026-12-14) :** les tests
Hono upload/service passent **8/8** avec stores mémoire et `CMS_MEDIA_DIR` temporaire.
Ils couvrent l’identité/site issus du JWT, l’expiration 24 h, le rejet des uploads
anonymes, le MIME raster et la signature réelle, le plafond de 10 MiB, le rollback
après échec de publication, la conservation des médias JSON existants et l’absence de
rollback si l’enqueue de traitement échoue après publication. Hono `bodyLimit` renvoie
413 pour un fichier `10 MiB + 1` avant tout appel au service média, et pour une requête
multipart sans `Content-Length` dépassant l’enveloppe `10 MiB + 64 KiB`. Cette limite
porte sur le corps reçu par Hono; le buffering d'un proxy ou transport amont n'est pas
couvert. Aucun PostgreSQL/Redis réel n'est utilisé par ces tests unitaires; aucune
migration n'est requise.

Vitest ciblé client/composer/tray : **9/9**; assertions sur le multipart, le sélecteur
photo, l'annulation, la légende, la progression, la prévention du double envoi, le
message d'erreur/retry, le succès et le rafraîchissement du tray. La sélection native
iOS/Android et un appareil réel ne sont pas validés. `scripts/check-line-count.mjs`
confirme **2 274 fichiers** source/test sous la limite de 100 lignes; `git diff --check`
est PASS. Le spec Playwright `e2e/specs/p56-social-story-composer.spec.ts` est compilé
et découvert (**1 test / 1 fichier**, listing seulement). Exécution Playwright UI et
revue BrowserOS restent en attente de la preview locale; aucun passage navigateur n'est
revendiqué dans ce rapport intermédiaire.

**P57 — accès média Story signé et expiration immédiate (2026-12-14, QA ciblée) :**
les tests API couvrent la signature HMAC et la réponse `no-store`, les signatures
altérées, le mauvais site, l'expiration, le retrait/dépublication, le média d'un autre
site et la conservation d'un média legacy partagé; les refus ne lisent pas le storage.
Les tests de rendu vérifient que les Stories expirées et leurs URL média sont absentes
des réponses auteurs, page/entity, vues exécutées, Canvas et hydration générique. Les
routes média brutes et les deux routes de transformation bloquent un média marqué Story
avant lecture/cache, tandis qu'un média CMS ordinaire reste public. Following refuse
l'entité interne `story`; le store mémoire garde le marqueur `storyScoped` après les
mises à jour de traitement.

La fixture PostgreSQL applique deux fois la migration 0090 et vérifie le marquage
idempotent des références Story publiées (ID texte ou objet), sans marquer les brouillons,
les Stories supprimées ou un média partagé; elle vérifie aussi le merge du marqueur dans
les opérations Drizzle/DAM. Résultats : suite backend ciblée **36/36**, fixture migration
PostgreSQL dédiée **1/1**, typecheck backend et typecheck ciblé E2E PASS. Playwright
`--list` découvre les specs P56/P57 (**2 tests / 2 fichiers**), sans exécuter de scénario;
garde des 100 lignes **2 280 fichiers**, `git diff --check` PASS.

La spec `e2e/specs/p57-story-media-expiration.spec.ts` est prête : elle crée ses données
Story avec des utilisateurs et médias dédiés, expire une Story par PATCH CMS sans
attendre 24 h, vérifie la réponse signée puis le refus `404` après expiration et nettoie
uniquement le site/données du scénario. Elle est découverte mais **pas exécutée**. API
et preview ne sont pas lancées; la revue exploratoire BrowserOS est donc en attente de
coordination et n'est pas revendiquée. Le moteur rootless et la stack PostgreSQL/Redis
isolée ont été fournis pour la fixture DB; cela ne constitue pas un run navigateur.

> **Cycle de validation Concepteur #2 — Vague 7 (2026-12-07) :** Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxci5mab_8b4e53`, 6 auto-corrections directes sur place) + contrôles hôte 100 % verts, `0` fichier code `> 100` lignes (`backend/src`, `frontend/src`, `harvester/src`, `packages`, `e2e`) : Backend `182/182` (`cms-canvas-v7.test.ts`, `/audit/links`, `visibilityRules`) + PG `2/2`, Harvester `34/34`, Frontend (`expo lint` `0` erreur/warning, Vitest `26` fichiers / `98` tests dont `canvas-v7.test.tsx`), CLI `20/20` (`audit links`), Expo SDUI `16/16` (`matchesRegionVisibility`), Playwright `21` tests listés dans `14` specs (`14-canvas-audit-visibility.spec.ts` inclus). QA live `:3000` (`GET /audit/links` `200`, `PATCH /regions/:id` `visibilityRules` excluant `/articles` sans perdre `tree` -> `home=1`, `article=0`) et QA navigateur DOM-only `:8081` (`Visibilité de · Header`, `Appliquer visibilité` `200`, `Tablette`, `Annuler` / `Rétablir`, `Auditer les liens du site` `200`, `0` erreur console / `0` HTTP `>= 400`).
> **Cycle de validation Concepteur #2 — Vague 6 (2026-12-07) :** Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxchqf2t_e8dff8`, 2 auto-corrections directes) + contrôles hôte 100 % verts : Backend `181/181` + PG `2/2`, Harvester `34/34`, Frontend `25` fichiers / `95` tests, CLI `19/19`, Expo SDUI `15/15`, Playwright `19` tests / `13` specs.
> **Cycle de validation Concepteur #2 — Vague 5 (2026-12-07) :** Passes **Testeur-Contrôleur Codex `gpt-6-luna`** (`cx_mxcgv4u0_f428d1` + `cx_mxch220u_089fed`) + contrôles hôte 100 % verts : Backend `180/180` + PG `2/2`, Harvester `34/34`, Frontend `24` fichiers / `92` tests, CLI `18/18`, Expo SDUI `14/14`, Playwright `17` tests / `12` specs.
> **Cycle de validation Concepteur #2 — Vague 4 (2026-12-07) :** Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxcgkesn_263bd0`) + contrôles hôte 100 % verts : Backend `179/179` + PG `2/2`, Harvester `34/34`, Frontend `23` fichiers / `91` tests, CLI `18/18`, Expo SDUI `13/13`, Playwright `16` tests / `11` specs.
> **Cycle de validation Concepteur #2 — Vague 3 (2026-12-07) :** Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxcg84b3_3c7f18`) + contrôles hôte 100 % verts : Backend `178/178` + PG `2/2`, Harvester `34/34`, Frontend `22` fichiers / `88` tests, CLI `16/16`, Expo SDUI `12/12`, Playwright `14` tests / `10` specs.
> **Cycle de validation Concepteur #2 — Vague 2 (2026-12-06) :** Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxcftkxd_d2262e`) + contrôles hôte PG/HTTP/navigateur 100 % verts, `0` fichier code `> 100` lignes (`backend/src`, `frontend/src`, `harvester/src`, `packages`, `e2e`) : Backend `177/177` tests mémoire + `2/2` PG, Harvester `34/34`, Frontend `22` fichiers / `84` tests, CLI `15/15`, Expo SDUI `11/11`, Playwright `12` tests / `9` specs.
## 1. Étapes achevées `[IMPL]`
- **Règles de Visibilité Régions, Redo/Tablette Canvas & Audit Liens Morts (Vague 7) `[IMPL]` (2026-12-07) :**
  - **Backend (`link-auditor.ts`, `cms-audit-links.ts`, `mcp-canvas-tools.ts`, `cms-admin-canvas.ts`, `canvas-store*.ts`) :** endpoint `GET /api/v1/admin/sites/:siteSlug/audit/links` + outil MCP `cms_audit_links`, validation Zod & fusion partielle de `visibilityRules` (`includePaths`/`excludePaths`) sur `PATCH /regions/:regionId`.
  - **Frontend, CLI & SDUI (`canvas-editor.tsx`, `region-visibility.tsx`, `canvas.tsx`, `ai.tsx`, `packages/cli`, `packages/expo-sdui`) :** bouton `Rétablir` (Redo), aperçu `Tablette` (`768px`), éditeur no-code `RegionVisibility`, bouton `Auditer les liens du site`, CLI `realstack audit links`, `matchesRegionVisibility` SDUI et spec Playwright `14-canvas-audit-visibility.spec.ts`.
- **Générateur Canvas IA, Clone Récursif, Presets Sections, Undo & Flux RSS/JSON Feed (Vague 6) `[IMPL]` (2026-12-07) :**
  - **Backend (`canvas-generator.ts`, `cms-admin-canvas.ts`, `mcp-canvas-tools.ts`, `feeds.ts`, `cms-render-feeds.ts`, `ssr-html.ts`) :** générateur `POST /api/v1/admin/sites/:siteSlug/canvas/generate` + outil MCP `cms_generate_canvas_tree`, flux publics `/api/v1/render/:siteSlug/feed.xml` (RSS 2.0) & `feed.json` (JSON Feed 1.1) et `<link rel="alternate">` dans `ssr-html.ts`.
  - **Frontend, CLI & SDUI (`tree-ops.ts`, `node-tree.tsx`, `palette.tsx`, `canvas-editor.tsx`, `packages/cli`, `packages/expo-sdui`) :** clone récursif `cloneCanvasNode`, presets 1-clic (`+ Section Hero + CTA`, `+ Grille Articles`), historique `Annuler`, assistant `Générer une section IA`, CLI `realstack canvas generate`, `cloneCanvasSubtree` SDUI et spec Playwright `13-canvas-ai-feeds.spec.ts`.
- **Fil d'Ariane SSR/SPA, Régions Sémantiques & Cartes Détail Recettes (Vague 5) `[IMPL]` (2026-12-07) :**
  - **Backend (`page-canvas-render.ts`, `ssr-html.ts`, `ssr-canvas-html.ts`, `recipes.ts`) :** racine `Accueil` dans `breadcrumbs`, `<nav aria-label="Fil d'Ariane">` et régions globales ordonnées sémantiquement (`header`/`announcement` avant `<main>`, `sidebar`/`footer` après `</main>`), génération automatique des slots `header`/`body`/`tags` sur les cartes créées par les recettes Drupal.
  - **Frontend & SDK (`page-breadcrumbs.tsx`, `page-renderer.tsx`, `recursive-card.tsx`, `packages/expo-sdui`) :** composant `PageBreadcrumbs` conforme Piège #28, rendu `RecursiveCard` automatique sur routes `entity_detail` Canvas + fallback scalaire sur `CardTemplate` sans slots, `normalizeBreadcrumbs` Expo SDUI et spec Playwright `12-canvas-breadcrumbs-ssr.spec.ts`.
- **Contrôles Layout Canvas, Code Components Live & CLI `canvas validate` (Vague 4) `[IMPL]` (2026-12-07) :**
  - **Backend (`cms-admin-canvas.ts`, `ssr-canvas-html.ts`, `openapi-paths.ts`) :** prévisualisation `POST /api/v1/admin/sites/:siteSlug/canvas-components/:uid/preview` (`renderCodeTemplate` + `sanitizeScopedCss`), styles SSR conteneurs bornés (`padding`, `gap`, `align-items`) et CSS scopé assaini.
  - **Frontend, CLI & SDUI (`props-inspector.tsx`, `canvas-renderer.tsx`, `code-components.tsx`, `cms-canvas-client.ts`, `packages/cli`, `packages/expo-sdui`) :** boutons no-code `Espacement (px)` & `Alignement`, gestion complète des Code Components publiés (liste, aperçu serveur, suppression), CLI `realstack canvas validate`, `resolveContainerStyle` SDUI et spec Playwright `11-canvas-layout-code-lab.spec.ts`.
- **Visual Query Filters UI, DAM Picker Canvas, Aperçu Mobile & Sitemap Entités (Vague 3) `[IMPL]` (2026-12-07) :**
  - **Backend (`page-canvas-render.ts`, `cms-admin-canvas.ts`, `sitemap-entities.ts`, `cms-render.ts`, `ssr-canvas-html.ts`) :** endpoint `POST /api/v1/admin/sites/:siteSlug/canvas/query-preview`, propagation `exposedFilters` & `sort`, inclusion automatique des documents à `pathPattern` dans `/render/:siteSlug/sitemap.xml`, balises `<img loading="lazy">` filtrées contre `javascript:` en SSR.
  - **Frontend, CLI & SDUI (`visual-query-controls.tsx`, `props-inspector.tsx`, `canvas-editor.tsx`, `canvas-renderer.tsx`, `canvas-widgets.tsx`, `packages/cli`, `packages/expo-sdui`) :** configurateur no-code `Filtres exposés au visiteur`, sélecteur DAM `Choisir une image (DAM)` sur `MediaBanner`/`ContentCard`, bascule aperçu `Bureau`/`Mobile` (390 px), filtre dynamique côté renderer/SDUI, commande CLI `realstack recipe check` et spec Playwright `10-canvas-filters-media.spec.ts`.
- **Pathauto Links, Widgets Canvas Complets, Régions Studio & Parité Blueprint (Vague 2) `[IMPL]` (2026-12-06) :**
  - **Backend (`page-canvas-render.ts`, `ssr-canvas-html.ts`, `blueprint-export*.ts`, `recipes.ts`, `recipe-catalog.ts`) :** injection Pathauto `url` sur les `loopItems`, navigation de site auto + champs kebab-case conformes `UID_REGEX` (`published-on`, `in-stock`), liens `<a href>` sécurisés dans le SSR Canvas, export/import Blueprint étendu à `pathPattern`, `pages[].tree`, `globalRegions` et `taxonomies`.
  - **Frontend & SDK (`canvas-widgets.tsx`, `canvas-renderer.tsx`, `page-renderer.tsx`, `canvas.tsx`, `pages.tsx`, `doc-field-input.tsx`, `packages/cli`, `packages/expo-sdui`) :** 11 widgets Canvas via `renderCanvasWidget`, `ContentCard`/`CtaButton` cliquables (`/s/:site/...`) avec `StyleSheet.flatten` (Piège #28 corrigé y compris sur `navItems` de `PageRenderer`), création 1-clic des Régions Globales + suppression des Patterns, `TaxonomyInput` filtré sur `taxonomyUid`, `diffBlueprints` étendu aux taxonomies/régions, `canvas-widgets.ts` SDK Expo SDUI et spec Playwright `09-canvas-navigation-blueprint.spec.ts`.
- **Drupal CMS × Drupal Canvas + Recettes 1-Clic (`0018`–`0019`) `[IMPL]` (2026-12-06) :**
  - **Base & Schémas :** `0018_drupal_canvas_engine.sql` (`cms_canvas_components`, `cms_global_regions`, `cms_canvas_patterns`, `cms_taxonomies`, `cms_taxonomy_terms`, `cms_pages.tree`, `cms_entity_types.path_pattern`, `cms_views` v2 `AND`/`OR`/contextuels) + `0019_field_types_check.sql` (contrainte `cms_fields_field_type_check` synchronisée avec les 25 types de `FIELD_TYPES`).
  - **Moteur Canvas & Recettes (`backend/src/cms/canvas/`) :** catalogue builtin (`ui.horizontal_carousel`, `core.visual_query`, `ui.content_card`, etc.), validateur/évaluateur récursif (`static`/`route_entity`/`loop_item`/`route_param`), SSR HTML échappé, **3 Recettes 1-Clic** idempotentes (`blog-carousel`, `directory-geo`, `catalog-vitrine` via `GET /api/v1/admin/recipes`, `POST /api/v1/admin/sites/:slug/recipes/:id/apply` et outil MCP `cms_apply_recipe`), OpenAPI & CLI `realstack recipe list|apply`.
  - **Studio Canvas & Rendu Public (`frontend/src/`, `packages/expo-sdui`) :** ateliers `/studio/[siteSlug]/canvas`, `/taxonomies`, `/code-components` + `TemplatePicker` 3 recettes 1-clic + `CanvasRenderer` (pagination `HorizontalCarousel` sur `slots.items`, filtres exposés sur `VisualQueryList`, `ContentCard` liée à `loop_item`, fix `layoutVariant: 'stack'`) + aplatissement `globalRegions` 2D côté `packages/expo-sdui` + hygiène `<= 100` lignes/fichier respectée partout.
- **Parité Complète Strapi v5 (`0017_cms_strapi_parity.sql`) `[IMPL]` (2026-12-06) :**
  - **Base & Schémas :** migration `0017` (`cms_entity_groups`, `cms_workflows`, `cms_workflow_stages`, `cms_media_folders`, `cms_end_users`, `cms_end_user_roles`, colonnes `first_published_at`, `workflow_stage_id`, `assignee_id`, `private`, `configurable`, `group_id`, `main_field`, `list_config`, `edit_config`, `category`, `icon`, `folder_id`, `caption`, `token.kind`), aucun `ON DELETE CASCADE`.
  - **Content-Type Builder & Document Service :** groupes/dossiers d'entités, 24 types de champs (`enumValues`, `password` scrypt, `uniqueValue`), `layouts`, `generate-slug`, `unpublish`, `discard-draft`, `clone` (`version + 1`), `bulk/publish|unpublish|delete`, Single Types `/single/:uid`, relations `connect`/`disconnect`/`set`, filtres `$between`/`$notContains*`, `fields` projection, `locale=*`, middlewares documents, protection `requiredStageId` avant publication.
  - **DAM, Workflows, Collaboration, Admin & Transfert :** dossiers médias + `replace` + actions groupées, Review Workflows multi-étapes + permissions, Audit Logs requêtables + export CSV anti-injection, Rôles admin (`isSystem` protégé), Tokens PATCH/regenerate, Profil/MDP/Sessions `/auth/me*`, Users-Permissions end-users + JWT HMAC public, Config Email GET/PUT + test, Export/Import Data Transfer & CLI `transfer`/`types`/`audit`, widgets Expo SDUI.
  - **Studio Web Refondu (`<= 100` lignes/fichier) :** guard session `_layout.tsx`, `ScreenShell`, `StudioBtn` tactile, icônes SVG, `EntityFoldersPanel`, `FieldConfigPanel`, `ComponentBuilder`, `ContentTableView` + `DocEditForm`, `MediaLibraryToolbar` + `MediaPickerModal`, écrans `workflows`, `audit-logs`, `transfer`, `end-users`, `settings`.
- **Harmonisation Anti-Akira, Agent-First & Modularisation Studio `[IMPL]` (2026-12-04) :**
  - **Socle Agent-First :** [`frontend/src/lib/agent-props.ts`](../frontend/src/lib/agent-props.ts) (`agentProps` `data-agent-action`/`data-agent-context`/`aria-busy` + `emitAgentEvent` `CustomEvent('factory:action-status')`) branché sur `/`, `/login` (`first-admin-form.tsx`, `login-form.tsx`), `/studio` et les ateliers (`domains.tsx`, `media.tsx`, `view-builder.tsx`, `pages.tsx`, `content/[entityUid].tsx`, `card-preview-section.tsx`, `entity-card-editor.tsx`).
  - **UX TDAH-Friendly & Séparation DAM/Contenus :** [`confirm-action.ts`](../frontend/src/cms/studio/confirm-action.ts) unifié Web/Mobile, [`form-field.tsx`](../frontend/src/cms/studio/form-field.tsx) (labels permanents + micro-aide), [`media.tsx`](../frontend/src/app/studio/[siteSlug]/media.tsx) recentré sur le DAM avec passerelle vers [`content/[entityUid].tsx`](../frontend/src/app/studio/[siteSlug]/content/[entityUid].tsx) (`+ Nouvelle fiche` via `DocCreateBubble` + fiches sans template désormais cliquables dans `content-doc-grid.tsx`), `ViewBuilder` Type-Safe (`Oui`/`Non` sur booléens), rôles de domaines vulgarisés en français et cibles `>= 44 px`.
  - **Modularisation `<= 100` lignes & OpenAPI 3.1 complet :** extraction de [`redirects-panel.tsx`](../frontend/src/cms/studio/redirects-panel.tsx) (depuis `domains.tsx`), [`bootstrap-app-routes.ts`](../backend/src/bootstrap-app-routes.ts) (depuis `app.ts`) et [`openapi-paths.ts`](../backend/src/cms/ai/openapi-paths.ts) (routes auth, admin, DAM, sémantique, plugins, santé).
  - **Tests ajoutés :** `backend/tests/cms-openapi.test.ts`, `frontend/tests/agent-props.test.ts`, `frontend/tests/studio-helpers-v2.test.tsx`. Vérifié : Backend 140/140, Harvester 21/21, Frontend 63/63 (18 fichiers Vitest + `expo lint` 0 erreur), CLI 8/8, Expo SDUI 5/5.
- **Modèles de départ « clé en main » `[IMPL]` (2026-12-01) :** Blog / Vitrine / Annuaire créés en 1 clic depuis le hub `/studio` (site + entités + champs + carte + vue + pages + 2 exemples publiés) — `site-templates.ts`, `apply-template.ts`, `template-picker.tsx`. typecheck OK, lint 0 erreur/0 warning, 52 tests frontend verts.
- **Studio façon Strapi vulgarisé `[IMPL]` (2026-12-01) :** catalogue de types de champ avec libellés + micro-aides (`cms/studio/field-types.ts`), choix collection/fiche unique à la création d’entité, cardinalités de relation vulgarisées (« Un vers plusieurs »…), tags de type sur chaque champ, étapes guidées de l’atelier Cartes, micro-label ADRESSE WEB + statut en clair sur les Pages. typecheck OK, lint 0 warning, 52 tests frontend verts.
- **Refonte UX TDAH-friendly du Studio `[IMPL]` (2026-12-01) :** nouveau référentiel [14_ux_tdah_zero_friction.md](./14_ux_tdah_zero_friction.md) (groupement fractal, navigation temporelle, vulgarisation, constructeur de briques zéro code, 5 états, checklist 10 tests) ; menu du bas réordonné **Entités → Vues → Cartes → Pages → Médias → Plus** (≤ 6 onglets, ateliers avancés groupés sur l'écran `plus.tsx`) ; page **Vues** reconstruite en briques visuelles sans code (`view-builder.tsx` : champs en liste, opérateurs vulgarisés, tri croissant/décroissant, limites prédéfinies) ; hub `/studio` doté d'un guide « Par où commencer ? » en 5 étapes chronologiques (`start-guide.tsx`). `npm run typecheck`, `npm run lint` (0 erreur) et 52 tests frontend verts.
- **CI 100 % verte + outillage dev (2026-12-01, maj 2) `[IMPL]` :** images Dockerfile 100 % qualifiées (`docker.io/library/postgres:16-bookworm` — le nom court bloquait `start.sh` via le prompt podman, piège #26) + `python3 make g++` dans `backend/Dockerfile` (build natif argon2 sur alpine). run main `46540549544` — `backend-unit`, `harvester-unit`, `frontend-test`, `backend-integration`, `e2e` (6/6, spec 05 « login Studio UI » validé par le layout racine web en `Slot` dans `app-tabs.web.tsx`) tous ✅. Nettoyage des `console.log('[debug]…')` du spec 05. CI : `node-version: 24` (fin du warning « Node 20 déprécié ») + upload d'artifacts **`e2e-artifacts`** (`if: always()` : `test-results/` avec `error-context.md` + capture + trace, `playwright-report/`, `e2e-logs/`) ; Playwright : `screenshot: only-on-failure`, `trace: retain-on-failure`, reporter HTML. **`npm run ci:local`** (`scripts/ci-local.sh`) rejoue hors conteneur tous les jobs CI sans Docker/Podman (bash -n, `npm ci`, typecheck, tests unitaires backend/harvester/frontend, lint, CLI, SDK) — remplaçant local à `act`. **`start.sh` v2** : `git pull --ff-only` auto (`scripts/git-update.sh`), **ports dynamiques** (`scripts/select-ports.sh` : port des services actifs lu via `compose port`, sinon itération depuis le port du `.env` jusqu'au premier port libre ; `.env` réécrit + resync `CORS_ORIGINS`/`EXPO_PUBLIC_API_URL` si changement), services `restart: always` lancés détaché (`build` explicite puis `up -d`, `depends_on: service_started` — piège #27, attentes `wait-up.sh` (ports DB/Redis + `/health` + site) avec timeout et logs en cas d'échec, trap Ctrl-C explicite, terminal libéré), puis **le site web uniquement** : export statique `frontend/dist` servi par `scripts/serve-static.mjs` en arrière-plan (`.logs/web.log`, PID `.logs/web.pid`) — pas de build Android/iOS depuis `start.sh` ; **`./stop.sh`** pour arrêter. Pas de Chromium local sans droits root : l'e2e reste du ressort de la CI (artifacts) ou de `compose.test.yaml` avec un moteur de conteneurs.
- **Studio : routes dynamiques fiables + serveur statique rafraîchi `[FIX]` (2026-12-01) :** `/studio/:slug/...` ne requête plus `/sites/undefined|//...` (paramètre transitoirement vide en navigation SPA) — `useStudioSiteSlug()` résout le slug via le **contexte du layout** (`StudioSiteSlugProvider`, params ou URL en secours), le layout diffère le montage des onglets et redirige vers `/studio` si l'URL est invalide (piège #37) ; page publique `/s/:slug` idem (`useSitePage` sans requête si slug vide). `scripts/serve-static.mjs` ne cache plus la coquille SPA (hash du bundle périmé → `Unexpected token '<'`) et renvoie 404 sur les assets manquants (piège #36). Routeur backend Média monté avant Documents (`/api/v1/cms/:siteSlug/media` était capturé par `:entityUid`, 404 atelier Médias — piège #38). Vérifié navigateur réel : hub → site → onglets Cartes/Pages/Médias/Équipe = 0 erreur console, 0 requête `undefined` ; `/s/guuv` 0 erreur. 136 tests backend, 52 frontend, typecheck/lint OK.
- **Amorçage du premier administrateur + console propre sur /login `[IMPL]` (2026-12-01) :** endpoints publics `GET /api/v1/auth/status` (`hasUsers`, `registrationOpen`, `oidcConfigured`) et `GET /api/v1/auth/session` (toujours 200, `{authenticated:false}` sans cookie — plus de 401 en console) ; `/login` affiche **« Créer le compte administrateur »** quand `registrationOpen` (backend : 1er compte = admin) via `first-admin-form.tsx`, et le bouton OIDC uniquement si configuré (plus de 501) ; `/studio` vérifie la session avant `/api/v1/admin/sites` (`use-studio-sites.ts`) → plus de 401 `admin/sites` + `auth/refresh` en étant déconnecté. `login-styles.ts` déplacé hors de `app/` (ne crée plus de route parasite). Tests : 1 backend (`cms-auth-users`, 136 au total) + 2 frontend (`client-auth`, 52 au total) ; parcours réel validé sur https://guuv.fr/login (création → /studio, 0 erreur console), compte de test supprimé ensuite.
- **Fix cookies de session cross-origin (401 fantômes /studio) `[FIX]` :** `requestJson` envoie désormais `credentials: 'include'` et le CORS backend `credentials: true` (piège #33) — sans ça, les cookies `rsk_*` HttpOnly n'étaient jamais transmis quand Studio et API sont sur des ports/domaines différents (guuv.fr → api.guuv.fr, 8081 → 3000), donc `/api/v1/admin/sites` 401 même après login UI et le redirect `/studio` → `/login` bouclait. Tests : assertion `credentials` (frontend `lib-api.test.ts`) + `access-control-allow-credentials` (backend `api.test.ts`).
- **Fix hydratation #418 sur /login en prod + garde e2e pageerror `[FIX]` :** cause racine = `frontend/Caddyfile` avec `try_files {path} /index.html` sans `{path}.html` → `/login` recevait `index.html` et le routeur hydratait la route `/login` sur le HTML prerendu de `/` → React #418 (reproduit localement en jsdom via `hydrateRoot` sur le HTML servi : #418 si mauvais fichier, 0 erreur avec `login.html`) — corrigé en `try_files {path} {path}.html {path}/index.html /index.html` (piège #32). Côté frontend : `useCmsQuery` expose `errorCode` et `/studio` redirige vers `/login` sur `SESSION_EXPIRED` (les 401 `admin/sites` + `auth/refresh` vus non connecté sont normaux) ; injection `window.__RS_ENV__` placée **dans `<head>`** par `scripts/serve-static.mjs` (jamais avant `<!DOCTYPE html>`) ; spec e2e 05 dotée d'une garde `pageerror` (`trackPageErrors` dans `e2e/helpers.ts` : le test échoue si #418) ; prod : build-arg `EXPO_PUBLIC_API_URL` (`frontend/Dockerfile` + `compose.prod.yaml`) car pas d'injection runtime hors `start.sh` ; nouveau test `frontend/tests/use-cms-query.test.tsx` (50 tests frontend au total).
- **Transverse CI réparée `[IMPL]` (2026-12-01) :** install racine `npm ci` (workspaces) dans tous les jobs unitaires (corrige `drizzle-orm` introuvable via `harvester/shared-db → backend/src/db` et les erreurs de types frontend en install standalone) ; image Postgres `infra/postgres` (PostGIS + pgvector, base `postgres:16-bookworm` + paquets PGDG) pour `backend-integration`/`e2e`/compose (corrige `extension "vector" is not available` migration 0015 et le mismatch ABI postgis Debian) ; fix `author_id` uuid (22P02) dans `document-repo-writes` ; e2e : wrapper `apiFetch` façon Playwright, cookie nettoyé, seed publish idempotent, serveur statique `scripts/serve-static.mjs` (clean URLs → .html), layout racine web en `Slot` pour rendre `/login`. Résultat : les 5 jobs **verts** (e2e 6/6 — spec 05 login UI validé au run `46540549544`).
- **Phase 4 lot 4.3 (D15 + D12) du plan d'audit `[IMPL]` (2026-12-01) :** API plugin full-stack — `CmsPlugin` étendu (slots Studio `tab`/`fieldWidget`/`cardSlot`/`pageBlock`, workers BullMQ déclarés, outils MCP), `loadEnabledPlugins` (builtin `forms` + `path:<fichier>`), `GET /api/v1/plugins` (manifest slots/MCP/workers), MCP `tools/list|call` fusionne les outils plugins, workers lancés in-process (`startPluginWorkers`). **Plugin Formulaires officiel** (`ENABLED_PLUGINS=forms`) : migration `0016_cms_forms` (définitions + soumissions), anti-spam (honeypot + rate-limit IP 5/60 s), validation des champs, événement `form.submitted` (webhooks), routes publiques/admin, outils MCP `cms_forms_submit` / `cms_forms_list_submissions`, onglet Studio **Extensions** + `FormsTab` + widget `plugin:FormEmbedWidget`. Exemple `examples/locations-harvester` finalisé sur l'API plugin. **CI réparée** : install racine `npm ci` (workspaces) dans tous les jobs unitaires + image Postgres `infra/postgres` (PostGIS + pgvector) pour `backend-integration` / `e2e` / compose. 4 tests backend (`cms-plugins`, 133 au total).
- **Phase 4 lot 4.1 (D10 + D13) du plan d'audit `[IMPL]` (2026-12-01) :** Visual Editing — marqueurs `data-rs-source="entityUid:docId:field:locale"` dans le SDUI (`toSdui(..., { sourceMap: true })`, gate `assertPreviewAllowed` : `x-preview-token` OU session `content:read`, 401 sinon), `data-rs-source` rendus sur le web via `FieldWidget`/`CardSlotRenderer`, hook `use-visual-editing` (clic capturé → postMessage `rs:edit` vers le parent + surlignage hover), Studio : panneau **Aperçu live** split-screen (iframe `/s/:site` + toggle Desktop/Tablet/Mobile, handshake `rs:preview-init`, relai `rs:edit` → `DocEditorOverlay` via `usePreviewEdit`) ; SDK **`@realstack/expo-sdui`** (`packages/expo-sdui` : client `target=expo`, registre de composants, view-model filtrage plateformes + sources, renderer React, protocole visual-edit). 4 tests backend (`cms-sdui-sourcemap`, 129 au total) + 4 frontend (`visual-edit`, 44 au total) + 5 SDK (`test:sdui`).
- **Phase 4 lot 4.2 (D14 + D03) du plan d'audit `[IMPL]` (2026-12-01) :** RAG natif pgvector — migration `0015_cms_pgvector` (`CREATE EXTENSION vector`, table `cms_document_embeddings`, index HNSW `vector_cosine_ops`, dim 1536), embedders `mock` (déterministe, dev/test) / `ollama` / `openai` (`EMBEDDING_PROVIDER`, `off` désactive), `EmbeddingStore` (port mémoire/Drizzle, cosinus `<=>`), recherche **hybride RRF** (k=60, fusion plein texte + vectorielle, hydratation des hits sémantiques via `findOne`), route `POST /api/v1/cms/:site/:entity/semantic` (scope `content:read` + filtrage RBAC des champs), outils MCP `cms_semantic_search` + `cms_blueprint_diff` (diff local vs export, alertes destructives), worker harvester `cms-embedding-index` (chunking + index/deindex sur `document.published/updated/deleted`), **CLI `realstack`** (`packages/cli` : `init`, `blueprint diff|plan|apply`, `sdk generate`, `mcp configure` ; script racine `test:cli`). 8 tests backend (`cms-rag`, 125 au total) + 6 harvester (`embedding-indexer`, 21 au total) + 8 CLI.
- **Phase 3 lot 3.3 (D11) du plan d'audit `[IMPL]` (2026-12-01) :** Content Releases atomiques — migration `0014_cms_releases` + `cms_release_items` (snapshot cible + `previous_snapshot` pour rollback), `ReleaseStore` (mémoire/Drizzle), `release-service` (publish/rollback **atomiques** via transaction SQL injectable, invalidation `tag-cache` groupée, événements `release.published/rolled_back`), routes admin `/api/v1/admin/sites/:site/releases` (CRUD + items + publish/rollback/schedule), **preview de release** `?releaseId=` protégé par `x-preview-token` dans le rendu public (override `findOne`), worker harvester `release.publish` (transaction SQL unique). Studio : onglet **Releases** (création, ajout de documents, publier/rollback/planifier). 2 tests backend (`cms-releases`, 117 au total) + 2 harvester (15 au total).
- **Phase 3 lot 3.2 (D09) du plan d'audit `[IMPL]` (2026-12-01) :** AST Rich-Text normalisé (`{type:'doc',version:1,nodes}` : paragraph/heading/liste/citation/code/callout, liens internes `docRef` vérifiés anti-liens-morts, images embarquées `mediaId`), validation Zod du champ `richtext`, extraction des refs (`richtext-extract`), sérialisation SDUI `RichTextBlock`, Studio : `RichtextEditor` (barre d'outils + aperçu live) dans l'éditeur de contenus + `RichtextRenderer` natif Web/Mobile sans WebView, widget carte `richtext`. 4 tests backend (`cms-richtext`, 115 au total) + 3 tests frontend `richtext-model` (40 au total).
- **Phase 3 lot 3.1 (D08) du plan d'audit `[IMPL]` (2026-12-01) :** nouveaux types de champs `component` et `blocks` (union Zod sur `_type`, récursion bornée), migration `0013_cms_components` + `ComponentStore` (mémoire/Drizzle) + CRUD admin `/api/v1/admin/sites/:site/components`, validation des documents câblée au registre de composants, indexation plein texte récursive des blocs, export/import Blueprint (`components`), sérialisation SDUI `ComponentBlock`, Studio : onglet **Composants**, éditeur de blocs (ajouter/réordonner/dupliquer/plier) dans l'éditeur de contenus, `BlockRenderer` web. 5 tests backend (`cms-components`, 111 au total) + 4 tests frontend `blocks-model` (37 au total).
- **Phase 2 lot 2.3 (D16/D17) du plan d'audit `[IMPL]` (2026-12-01) :** DLQ inspectable (migration `0012_cms_dlq`, `DlqStore` mémoire/Drizzle, enregistrement en échec définitif des webhooks côté harvester, routes admin liste/**rejeu**/purge `/api/v1/admin/sites/:site/dlq`), middleware `x-request-id` + logs JSON structurés (`lib/request-id.ts`, corrélation backend ↔ harvester), suite **Playwright E2E** (`e2e/`, 5 parcours : SSR/SEO, 301 slug, sitemap/robots, API auth+CRUD, login Studio UI) + job CI `e2e` bloquant. 4 nouveaux tests backend (`cms-dlq`, 106 au total) + 2 harvester (13 au total).
- **Phase 2 lot 2.1 (D06 SSR/ISR) du plan d'audit `[IMPL]` (2026-12-01) :** moteur de rendu HTML serveur `ssr-html.ts` (head SEO complet : title, description, canonical, OG, Twitter, hreflang, JSON-LD + body sémantique + payload `__rs-data` d'hydratation), routeur `cms-ssr.ts` sur `GET /s/:siteSlug/*` (redirections 301/410, ETag/304, 404 HTML, préfixe de locale), **cache ISR par tags** dans `tag-cache` (`site:{id}`/`page:{id}`/`doc:{id}`, TTL `SSR_CACHE_TTL_SEC`, invalidation instantanée à la publication), hydratation SPA via `window.__RS_DATA__` dans `use-site-page.ts`, Caddy prod route `/s/*` vers le backend. 5 nouveaux tests backend (`cms-ssr`, 102 au total).
- **Phase 2 lot 2.2 (D07 + durcissement partiel) du plan d'audit `[IMPL]` (2026-12-01) :** migration `0011_cms_seo_redirects`, `RedirectStore` (mémoire + Drizzle) et `redirect-service` (exact > wildcard/regex, capture `*`, chaînes max 10 sauts, boucle → `508`, `410 Gone`), CRUD admin `/api/v1/admin/sites/:site/redirects` + `robots.txt` public + `/api/v1/seo/:site/redirect`, **redirection 301 auto sur changement de slug publié**, sitemap hreflang (`xmlns:xhtml` + `xhtml:link`), `buildSeoMeta` (title/canonical/OG/Twitter/JSON-LD/hreflang), `buildRobots` (preview bloqué), rate-limit v2 (mémoire fenêtre glissante + Redis Lua ZSET, profils `auth/public/admin/ai`, `retryAfterSec`), métriques Prometheus `/metrics` + sondes `/health/live|ready`, `compose.prod.yaml` + `frontend/Dockerfile` multi-stage (export web statique) + Caddyfiles durcis (headers sécurité, `encode zstd gzip`, on-demand TLS conservé). 15 nouveaux tests backend (`cms-seo`, 97 au total).
- **Infra & Bootstrap :** `./start.sh` sans option, `scripts/ensure-dependencies.sh` (auto-install + 5 niveaux d'élévation), `scripts/prepare-environment.sh` (`.env`, `AUTH_SECRET`, `frontend/.env` public filtré, `npm ci` idempotent), `compose.yaml` (Podman/Docker, SELinux `:z`, volumes nommés `node_modules`, montages sélectifs `harvester` + `/app/shared-db:ro,z`, healthchecks sur les 4 services, `trap` cleanup).
- **Base & ORM :** PostgreSQL 16 + PostGIS 3.4, Redis 7 AOF (`./data/redis`), Drizzle ORM (`backend/src/db/schema.ts`), `migrate.ts` avec verrou consultatif, `0001_initial.sql` (`external_api_cache`, `locations` + GIST). Prisma supprimé.
- **Backend Hono :** `createApp()` avec DI, `secureHeaders()`, CORS (`CORS_ORIGINS`), `ApiError`/`ZodError`, `/`, `/health` (DB+Redis réels), `/api/locations` (texte/source/rayon PostGIS, `limit <= 200`), `/api/locations/:source/:externalId` (fraîcheur cache), `POST /api/harvest/:adapter` (`202 Accepted`).
- **Harvester :** `BaseAdapter`, BullMQ queues `harvest-<name>`, `jobId` SHA1 60 s, 5 retries exponentiels, `fetchJson` (timeout, UA rotatif, 429 `Retry-After` → gel file sans brûler de tentative), `ZodError` → `UnrecoverableError`, adaptateurs démo `example` + `example-photos` (off par défaut), `/health` `:3001`, arrêt propre.
- **Frontend Expo :** Expo 57 / RN 0.86 / Expo Router (`index`, `explore`), thème bleu nuageux (`theme.ts`), `GlassSurface`, `AsyncSection`, `LocationCard`, `HarvestBubble`, `useStackOverview`, `resolveApiBaseUrl` (`10.0.2.2` Android), `ClientApiError`, ESLint Expo.
- **Documentation :** refactorisée en chapitres numérotés `docs/00..08` économes en tokens et synchronisés avec le code réel.
- **CMS multi-sites `[IMPL]` (phases 0–7, 2026-11-30) :** schéma Drizzle modulaire + migrations `0002`–`0004` (verrou `748_291_01`) ; Document Service Engine Strapi-like (filtres AST, populate BFS, cache tags Redis) ; cartes/vues/pages + rendu public ETag/`304`/sitemap ; médias (MIME whitelist, 10 Mo, anti path-traversal) + workers harvester `cms-media-process` / `cms-scheduled-publish` ; RBAC tokens `rsk_ai_*` + AI Control Plane (capabilities, blueprint idempotent, snapshots/rollback, export, MCP, OpenAPI 3.1) ; frontend renderer récursif L1–L3 → `RelationChip`, routes `/s/[siteSlug]/[[...path]]` et `/studio`, Studio 5 ateliers, cache local + file offline. Voir `docs/09..11`.
- **Phase 1 lots 1.1–1.5 du plan d'audit `[IMPL]` (2026-12-01) — parité Studio (D04/D05) :** 6 nouveaux ateliers dans `studio/[siteSlug]/` (`team` membres/RBAC row+field/invitations/tokens, `media` DAM upload+point focal, `views` constructeur de filtres+aperçu, `domains` DNS/TLS, `webhooks` test+livraisons, `mobile` console Expo OTA/rollback), surcouches collaboration dans l'éditeur de contenus (`doc-editor-overlay` : verrou souple + heartbeat, barre de workflow, modale diff/restauration de révisions, panneau traduction), helpers testables (`member-rules`, `focal-math`, `view-query-builder`, `workflow`), 7 nouveaux tests frontend (33 au total).
- **Phase 1 lot 1.1 du plan d'audit `[IMPL]` (2026-12-01) — couche API Studio complète :** intercepteur `requestJsonAuth` (401 → refresh cookie HttpOnly → rejoue 1×, `SESSION_EXPIRED`, anti-boucle sur `/api/v1/auth/*`), `idempotencyKey()`, 7 nouveaux clients typés (`cms-auth`, `cms-media`, `cms-domains`, `cms-webhooks`, `cms-collaboration`, `cms-expo`, `cms-i18n`), hook SSE `useCmsRealtime()` (EventSource + reconnexion native), écran `/login` (email/mot de passe + OIDC). Nouveaux endpoints backend : `GET /api/v1/cms/:site/media` (liste DAM) et `POST /api/v1/cms/:site/:entity/:docId/translate` (équivalent REST du MCP). 12 nouveaux tests frontend (26 au total).
- **Phase 0 du plan d'audit `[IMPL]` (2026-12-01) :** purge du code legacy hors du noyau (`examples/locations-harvester/` : plugin Hono, tests, composants/hooks/API frontend démo), assets boilerplate Expo supprimés (`react-logo*`, `tutorial-web.png`, `reset-project.js`), écran d'accueil Studio, gouvernance open-source (`LICENSE` MIT, `CONTRIBUTING.md`, `SECURITY.md` racine), scaffold monorepo racine (`package.json` workspaces + scripts `test`/`typecheck`/`lint`/`build` unifiés), suite de tests frontend **Vitest + Testing Library** (14 tests : `lib/api`, `client-base`, `local-cache`, `use-offline-queue`, `recursive-card`) + job CI `frontend-test`. Deux bugs réels corrigés par ces tests : `cacheInvalidate` ne purgeait pas le localStorage, `labelOf` plantait sur les marqueurs `_circularRef`. Déviation documentée (lot 0.1) : le schéma Drizzle reste dans `backend/src/db` (invariant `docs/02`, montage `:ro,z` du harvester) et un lockfile racine `package-lock.json` est désormais commité (workspaces npm : requis par `npm ci` depuis chaque sous-dossier en CI), les lockfiles par package restant pour usage autonome.
- **Plateforme avancée `[IMPL]` (chantiers 2–9 + transverse, 2026-12-01) :** domaines personnalisés + TLS on-demand Caddy + middleware Host→site (migration `0005`) ; bus d'événements + webhooks signés HMAC anti-rejeu + SSRF bloqué + publication programmée (`0006`) ; SDK TS + Live Preview SSE + ETag ; hub Expo (SDUI, config runtime, OTA auto-hébergé + rollback 1 clic, `0007`) ; auth utilisateurs Argon2id + sessions rotatives + invitations + OIDC + RBAC row/field-level (`0004`/`0008`) ; DAM (StorageDriver local/S3 SigV4, transforms sharp à la volée + presets + point focal + cache immutable) ; i18n (fallback de locales, préfixe `/fr/`, MCP `cms_translate_document_blueprint`, `0009`) ; collaboration (soft locks TTL 30 s + présence SSE, diff/restauration de révisions, workflow `draft→in_review→approved→published→archived`, `0010`) ; CI GitHub Actions + tests d'intégration PostgreSQL réels (`compose.test.yaml`, `test:integration`). Voir `docs/12`.
- **E2E Phases 82–274 :** specs `82–143` couvrent admin/public, Craft CMS 5.x et AppSec. Phases `253–266` : audit SEO/responsive, contraste et UI states ; EntityCreateBubble passe, FieldLayoutDesigner source manque et Chromium est bloqué par le sandbox. **267–274 :** `docs/AI_CMS_QUICKSTART.md`, `frontend/tests/ai-token-minimal.test.tsx` et `e2e/specs/143-ai-token-minimal-api.spec.ts` couvrent `llms.txt` → `schema-pack` → `blueprint/macro` et Studio `/ai`.
## 2. Suites de tests & Commandes de validation
### Vérifications locales (comptes au 2026-12-12)

| Suite | Commande | Résultat actuel |
| :--- | :--- | :--- |
| Scripts Bash | `bash -n start.sh stop.sh scripts/*.sh` | Réussi |
| Typechecks | `npm run typecheck` | Backend, Harvester et Frontend réussis |
| Backend (unitaires, mémoire) | `npm test --workspace backend` | Dernier run `ci:local` P22 : **381/381 tests**, 76 suites, 0 échec/skip au résumé du runner. L’intégration PostgreSQL nécessite `DATABASE_URL` et n’est pas couverte par `ci:local`. |
| Harvester | `npm test --workspace harvester` | Dernier run P22 : **39 réussis / 41 découverts**, 14 suites; « API harvest route → Redis → Harvester → PostGIS » et « API → Redis → worker OSM → fixture locale → PostGIS + cache » portent `SKIP DATABASE_URL et REDIS_URL requis (compose.test.yaml / CI)`. |
| Frontend | `npm test --workspace frontend` | Dernier run P22 : Vitest **343/343 tests**, 127 fichiers. `expo lint` : 0 erreur et 56 avertissements. |
| Stockage hors ligne P5 (ciblé) | Vitest sur adaptateur, file, cache, déconnexion et politique `useCmsQuery` | **26/26 tests**, 7 fichiers : CRUD natif simulé, round-trip après recréation, localStorage Web, reprise de file, erreurs d’écriture, cache public persistant, réponses Studio mémoire seule et purge du cache à la déconnexion (y compris AsyncStorage natif simulé). |
| Export Web Expo | `npm run build --workspace frontend` | Réussi après P11 : **99 bundles, 94 routes statiques** exportées |
| CLI | `npm run test:cli` | **138/138 tests**, 25 suites |
| SDK Expo | `npm run test:sdui` | **139/139 tests**, 26 suites |
| Agrégateur npm des workspaces | `npm test` | **Exit 0** le 2026-12-12; lance les tests backend, frontend et harvester. Les comptes détaillés sont dans les lignes ci-dessus. |
| Verrou partagé des tests | `npm test` racine, `npm test --workspace <workspace>`, `npm run test:integration`, `npm run ci:local`, `npm run test:e2e` | `scripts/with-test-lock.mjs` verrouille le répertoire Git commun (`.git/codex-test.lock`) pour tous les worktrees. Les sous-commandes héritent un jeton et réutilisent le verrou du parent; les lancements concurrents attendent. Un probe de deux processus indépendants a journalisé `A enter → A leave → B enter → B leave` (deux exit `0`, aucune section critique chevauchée). Vitest garde `maxWorkers=1`. |
| CI locale complète (P22, 2026-12-12) | `npm run ci:local` (`scripts/ci-local.sh`) | Réussie sur Node **v22.23.4** / npm **10.9.9** : `npm ci` ajoute 993 paquets; `bash -n` et garde **2 179 fichiers** OK; test static shell **2/2**; typechecks backend/Harvester/frontend OK; backend **381/381**, 76 suites (0 échec/skip au résumé); Harvester **39/41** : « API harvest route → Redis → Harvester → PostGIS » et « API → Redis → worker OSM → fixture locale → PostGIS + cache » ignorés car `DATABASE_URL` et `REDIS_URL` requis (`compose.test.yaml` / CI); lint frontend **0 erreur / 56 avertissements**, Vitest **343/343**, 127 fichiers; CLI **138/138**, 25 suites; SDUI **139/139**, 26 suites. L’intégration PostgreSQL, les E2E Playwright navigateur et l’export/build Expo Web ne font pas partie de `ci:local`. Le run complet n’additionne pas les couvertures spécialisées déjà présentes dans ces suites. |

**P13 (2026-12-12) :** la suite backend sans argument découvre **381/381 tests sur 74 suites**. La syntaxe ciblée par nom et fichier est documentée dans [`backend/README.md`](../backend/README.md).

**Garde des 100 lignes (2026-12-12) :** `npm run check:line-count` contrôle les fichiers source/test prévus. `npm run ci:local` l'exécute au début, après `bash -n` et avant `npm ci`. La CI GitHub l'exécute dans le job `backend-unit` sur push et pull request; aucune exécution GitHub Actions n'est revendiquée pour cette mise à jour documentaire.

### Vérifications nécessitant des services ou un navigateur

| Suite | Commande / environnement | État au 2026-12-12 |
| :--- | :--- | :--- |
| Backend (intégration PostgreSQL) | `podman compose -f compose.test.yaml up -d`, puis `DATABASE_URL=postgres://postgres:postgres_password@localhost:5433/universal_test REDIS_URL=redis://localhost:6380 npm run test:integration` | Le fichier définit 2 tests d’intégration (migrations, filtres, relations et domaine); **ignorés lors du run local** faute de `DATABASE_URL`. Requiert PostgreSQL avec PostGIS/pgvector et Redis. |
| E2E Playwright | CI `.github/workflows/ci.yml` : smoke CI explicite de 5 specs / 6 cas; suite locale complète avec `npm run test:e2e` sans filtre, après démarrage des services et Chromium | Le job CI exécute uniquement `e2e/specs/01-ssr-seo.spec.ts`, `e2e/specs/02-redirect-slug.spec.ts`, `e2e/specs/03-sitemap-robots.spec.ts`, `e2e/specs/04-api-auth-crud.spec.ts` et `e2e/specs/05-studio-login.spec.ts` (6 cas au total), pas la suite Playwright entière. P10 : **1/1 passé en 9,3 s** (import, publication, photo détail/profil, cleanup UI). P11 : **1/1 passé en 12,0 s** sur `localhost:8080` (interactions persistantes, modération et cleanup UI). P12 : `E2E_BASE_URL=http://localhost:8080 npm run test:e2e -- e2e/specs/p12-studio-instagram-site.spec.ts` **1/1 en 15,7 s** (création, photo, modération, profil, interactions et cleanup UI). P19 : `e2e/specs/p19-studio-autosave-status.spec.ts` **1/1 en 3,2 s**. P20 : `e2e/specs/p20-studio-dynamic-deep-link.spec.ts` **1/1 en 3,3 s** (lien direct et reload, aucune `pageerror`). La suite locale complète a été exécutée à nouveau en P25 (résultat ci-dessous); ce compte n’est pas celui du smoke CI P23. |
| Configuration E2E locale (P24) | Après démarrage d'une API et d'une base exclusivement dédiées aux tests : `E2E_API_URL=http://127.0.0.1:3002 E2E_BASE_URL=http://127.0.0.1:8081 E2E_BOOTSTRAP_TOKEN=remplacer-par-un-jeton-de-test npm run test:e2e` | `E2E_API_URL`, `E2E_BASE_URL` et `E2E_BOOTSTRAP_TOKEN` sont obligatoires, sans valeur par défaut. Ne pas utiliser la base de développement ou de production; voir `.env.example` pour les clés vides et la configuration locale. |
| Suite E2E locale complète (P25) | `npm run test:e2e` séquentiel dans `worker_tests`; frontend exporté, API 3002 et statique 8081; PostgreSQL dédié `worker_tests_database_1` (`p25_e2e`, port 5433) et Redis `worker_tests_redis_1` (DB12, port 6380) | **Run corrigé : exit 1 après 18,9 min : 159 cas dans 151 fichiers, 35 réussis et 124 échoués.** Catégories du rapport : 67 assertions booléennes `toBeTruthy` (plusieurs `ok=false`, sans statut HTTP associé dans l’assertion), 32 échecs de visibilité de locator, 8 timeouts Playwright, 3 attentes d’URL de connexion/navigation, 5 différences objet/tableau, 5 écarts contenu/contrat et 4 différences scalaires. Le premier run, avec CORS invalide, avait donné 26/159 réussis et 133 échecs en 18,5 min; il n’est pas considéré comme diagnostic produit concluant. Le smoke post-corrections avait donné 10/11 cas sur 9 specs; le ciblage final de P33 a passé 1/1 en 3,3 s, mais P33 a encore échoué dans le run complet sur l’URL attendue après connexion. P12, P19 et P20 passent dans le run complet; P11 échoue pendant le cleanup (le compte rendu note « DELETE attendu 200, reçu 404 » sans route); son finally effectue deux DELETE pour les visiteurs puis un POST bulk/delete pour le post, donc la requête concernée n’est pas attribuable. Constats représentatifs, sans généraliser à tous les `ok=false` : 78 réponses console 404 sur les routes codées en dur `/studio/sitegu/...` des specs 131/133/136/143, qui ne créent pas de fixture `sitegu` commune; un 401 sur l’aperçu temps réel de la spec126; le cas noté initialement « upload média 500 » de la spec119 était un 500 sur le GET de transformation après upload 201 : le PNG de fixture (68 octets) ne passait qu’une validation de signature, puis Sharp échouait (`vipspng: libpng read error`). La spec appelait aussi l’endpoint binaire CMS alors qu’elle attendait un JSON `srcset`; P27 corrige la fixture et aligne l’assertion sur les deux contrats existants. Le 404 historique P11 reste non attribué faute de trace réseau; le ciblage P33 ci-dessous passe dans une base jetable. Les tests de carte cadeau 103 utilisent un ancien chemin/payload par rapport au contrat actif `/loyalty/gift-cards` + `balanceCents`; la création webhook de 100 emploie un hôte `.test` face au contrôle SSRF. Les autres observations demandent une analyse ciblée et ne prouvent pas à elles seules la cause de chaque échec. La cible isolée avait CORS exact, l’admin synthétique a été créé par la spec04, et la suite a utilisé un seul run séquentiel. Après le run, API/statique 3002/8081 arrêtés, `p25_e2e` réinitialisée avec 89 migrations et un seul admin synthétique (aucun site), Redis DB12 vidé (DBSIZE 0); les conteneurs de test dédiés restent actifs. Aucun secret ni valeur du `.env` n’est consigné. |
| Fixture Studio siteGu (P26, 2026-12-13) | `npm run test:e2e -- e2e/specs/131-sitegu-authenticated-routes.spec.ts e2e/specs/133-sitegu-task-runner-routes.spec.ts e2e/specs/136-analytics-funnels-collections.spec.ts e2e/specs/143-ai-token-minimal-api.spec.ts`, exécution Playwright séquentielle | **4 specs / 4 tests réussis en 16,9 s** : 131 5,8 s; 133 4,4 s; 136 3,4 s; 143 1,6 s. Cible isolée `p26_e2e` sur PostgreSQL de test (5433), Redis DB13, API 3002 et preview statique 8081; 88 migrations, CORS configuré pour l’origine exacte. Aucun port de développement 3000/8080 utilisé. Les trois fixtures siteGu temporaires ont été supprimées par le helper, et le site macro quickstart de la spec 143 également (soft-delete). Après le run, les processus API/statique P26 ont été arrêtés, `p26_e2e` supprimée et Redis DB13 vidé; les conteneurs dédiés de test restent actifs. BrowserOS Neo est documenté séparément : **PASSÉE** dans un onglet dédié unique, page 9 du groupe `codex/p26-studio-qa`, à `127.0.0.1:8081`; site QA créé via Studio, `/studio/<slug>/entities` vérifiée, puis suppression par l’API E2E dédiée (HTTP 200) et absence confirmée après reload de `/studio`. L’onglet `localhost:8080` n’a pas été touché. Aucun secret n’est consigné. |
| Focal srcset média (P27, 2026-12-13) | `npm run test:e2e -- e2e/specs/119-focal-srcset.spec.ts`, cible jetable `p27_e2e` : PostgreSQL 5433 / 88 migrations, Redis DB14, API 3002 et preview 8081 | La spec utilise le PNG valide `e2e/assets/p12-neutral-photo.png`, vérifie séparément le transformateur CMS binaire (HTTP 200, `image/webp`) et le JSON de `/api/v1/render/:slug/media/:id/transform` (`srcset`, URL, point focal), puis ouvre la médiathèque après connexion synthétique. Résultat final : **1/1 réussi en 2,3 s**. Le site de test a été supprimé par l’API (DELETE 200); processus API/statique arrêtés, `p27_e2e` supprimé et dossier média temporaire nettoyé. Les ports 3000/8080 étaient libres avant et après. Aucun changement backend, DB ou frontend; aucun secret consigné. |
| Stockage natif Expo | Build de l’app SDK 58 sur Android/iOS, fermer puis rouvrir l’app et rejouer la file hors ligne | **Non exécuté sur appareil réel**; les tests utilisent une simulation AsyncStorage. La persistance après arrêt du processus doit encore être confirmée sur un binaire natif. |
| Revue exploratoire BrowserOS | BrowserOS Neo, un onglet dédié réutilisé | P10 : import via UI, brouillon/publication, édition du topic; image visible sur détail/profil, mais pas sur le flux avec l’ancien arbre Canvas. P11 : parcours social complet réussi dans le même onglet local; interactions et modération persistantes, puis cleanup Studio. P12 : **PASSÉE** dans le même onglet local; import/association photo et affichage flux/détail/profil après reload, like/unlike, follow/unfollow, pending invisible, CTA vers modération, approbation publique/rejet privé après reload, cleanup QA et `social-community-1` intact. P19 : statut autosave `pending` puis succès, échec réseau simulé annoncé et sauvegarde manuelle vérifiée. P20 : deep link `/studio/blog-1/content/article` puis reload dans le même onglet; le shell Studio courant est confirmé. P25 : **PASSÉE** sur `127.0.0.1:8081` dans l’unique onglet dédié; login et création UI du site QA, `/studio/p25-browseros-qa/forms` reste sur Forms après reload, éditeur de formulaire brouillon et contrôles repeater visibles. Le site/form QA a été supprimé par la réinitialisation de la base isolée avant le run complet. P27 : **BLOQUÉE / NON EXÉCUTÉE** dans un onglet `127.0.0.1:8081` réutilisé; `/login` répond HTTP 200, les identifiants synthétiques E2E ont été soumis mais la page est restée sur `/login` sans erreur console; la médiathèque n’a pas été inspectée. Ce blocage BrowserOS est distinct du Playwright P27, réussi 1/1 avec connexion et navigation vers Médias. |

**Smoke ciblé P25 après export avec CORS configuré pour l’origine E2E (2026-12-12) :** 9 specs, 11 cas, **10 réussis / 1 échoué**; P19/P20 et les cas ciblés de 08/09/16/17/33/48/121 sont couverts par ce passage, puis P33 ciblé seul a passé **1/1 en 3,3 s**. Le résultat ne prédit pas le full-run : celui-ci a ensuite terminé avec 35/159 réussis. Dans le full-run, la spec 33 échoue encore sur l’URL attendue après connexion; P11 échoue sur une requête de cleanup consignée 404 sans route identifiée (le finally contient deux DELETE visiteurs et un POST bulk/delete du post), et les échecs transverses incluent les locators et routes `sitegu` codées en dur recensés dans la ligne P25 ci-dessus. P19/P20 passent dans le full-run. Le premier smoke pré-corrections (4/11) et le premier full-run avec CORS invalide (26/159) restent des constats historiques non concluants sur le produit.

**P28 — Contrats E2E webhook et loyalty (2026-12-13) :** les specs 100/103 sont alignées sur les routes et payloads actuels; chacune crée son compte/site, se connecte à Studio, puis navigue vers son écran. Pour le webhook, `example.test` était non résoluble et `example.com` se résout sur cet hôte vers l’IP réservée `198.18.0.233`, rejetée par le garde SSRF; la spec utilise donc l’IP publique `1.1.1.1` pour la seule création (aucun événement ni endpoint `/test` n’est déclenché). La carte cadeau utilise `/loyalty/gift-cards`, `balanceCents`, `/loyalty/redeem` et un code unique lié au slug. Playwright ciblé, séquentiel sur `p28_e2e` : **2/2 réussis en 2,9 s**; backend build OK; Expo Web **99 bundles / 94 routes**; garde des 100 lignes **2 182 fichiers** et `git diff --check` OK. Aucun changement backend/frontend/schéma. BrowserOS : **BLOQUÉE / NON EXÉCUTÉE** dans l’onglet existant `127.0.0.1:8081`; `/login` répond 200, mais le compte synthétique soumis ne quitte pas cette page, sans message accessible. Après revue, le site `p28-browseros-qa-20261213` a été supprimé (DELETE 200; GET de confirmation 404); API/statique arrêtés, `p28_e2e_database_1`, `p28_e2e_redis_1`, réseau et dossier média temporaire supprimés; ports 3000/8080 intacts. Aucun secret consigné.

**Suivis hors périmètre révélés par les audits P28 — aucun correctif dans ce jalon :**
- Sécurité SSRF : `backend/src/cms/webhooks/ssrf-guard.ts:50-59` ne résout AAAA que lorsque `resolve4` échoue; si A et AAAA existent, l’AAAA privé n’est pas évalué. Créer un jalon sécurité distinct avec régression ciblée; ne pas relâcher la garde.
- Persistance loyalty : `backend/src/cms/loyalty/loyalty-pg-store.ts:1-2` étend le store mémoire sans utiliser son paramètre `db`, alors que `cms-context.defaults.ts:93` l’instancie en présence d’une DB. Les gift cards ne sont donc pas persistées par ce store PostgreSQL; traiter ce défaut dans un jalon DB dédié.

**P29 — Validation DNS A/AAAA du garde SSRF (2026-12-13) :** `ssrf-guard.ts` vérifie maintenant toutes les réponses IPv4 et IPv6; chaque adresse passe par le classificateur partagé avec la garde de livraison, qui bloque aussi IPv6 multicast/documentation et les plages hors unicast global. `ENODATA` / `EAI_NODATA` indiquent une famille absente; `ENOTFOUND` et les erreurs DNS inattendues échouent de façon fermée (`SSRF_UNRESOLVABLE`). Le nouveau test `backend/tests/ssrf-dual-stack.test.ts` couvre réponses A+AAAA mixtes, adresses publiques/réservées, hôtes mono-stack, absence/erreurs DNS, et POST/PATCH. `npm test --workspace backend -- tests/ssrf-dual-stack.test.ts` : **4/4 réussis** (dernier passage 1,5 s); `npm test --workspace backend -- tests/cms-events-webhooks.test.ts` : **7/7 réussis** en 1,2 s. Après fusion sur main : `npm run typecheck --workspace backend` PASS, `npm run build --workspace backend` PASS, `npm run check:line-count` PASS (**2 183 fichiers**), `git diff --check` PASS. Aucun DNS externe, webhook d’essai, dispatch ou changement DB/UI. Le flux de livraison revalide toutes les adresses mais appelle ensuite `fetch(url)` sans épingler l’IP validée; la fenêtre DNS rebinding/TOCTOU reste à évaluer dans un jalon distinct. BrowserOS non requis (aucun changement UI).

**P30 — Pinning DNS au transport webhook (2026-12-13) :** `resolvePublicHttpTarget` retourne les adresses A/AAAA validées au même passage; le transport `node:http`/`node:https` les réutilise via `lookup` piné et `agent: false` (pas de réutilisation d’un socket antérieur). L’URL conserve son hostname pour l’en-tête `Host` et le SNI HTTPS. Les redirections sont refusées sans suivi; signature, statut et timeout restent gérés par `deliverToWebhook`. Tests déterministes `webhook-pinned-delivery.test.ts` + `webhook-pinned-transport.test.ts` : **4/4**; suite existante `cms-events-webhooks.test.ts` : **7/7**, soit **11/11** combinés. La validation teste la chaîne resolver→transport, les options Host/SNI/lookup, le signal timeout et un 302 sans follow. Le test bas niveau démarre un serveur HTTP contrôlé sur loopback et utilise un target synthétique privé uniquement comme fixture transport pour vérifier `remoteAddress`; aucune résolution DNS ni requête Internet n’a lieu. `npm run typecheck --workspace backend` PASS; `npm run build --workspace backend` PASS; `npm run check:line-count` PASS (**2 186 fichiers**); `git diff --check` PASS. Aucun changement UI/DB/API et BrowserOS non requis.

**P31 — Persistance loyalty PostgreSQL et isolation des cartes (2026-12-13) :** `LoyaltyPgStore` utilise maintenant PostgreSQL pour les cartes et points, les mouvements cartes réutilisent `cms_gift_card_ledger`, et le ledger points s’appuie sur `cms_loyalty_ledger` (schéma Drizzle ajouté à la migration existante 0073, aucune migration nouvelle). La route publique passe le site au store pour GET et redeem; ni code hash ni code brut ne sont renvoyés dans la liste admin. Le rachat vérifie `site_id`, état et solde dans un `UPDATE ... WHERE balance_cents >= amount` transactionnel, évitant le dépassement concurrent. Tests mémoire `npm test --workspace backend -- tests/loyalty.test.ts` : **3/3** en 0,51 s. Le mock `frontend/tests/forms-carts-giftcards.test.tsx` a aussi été aligné sur les routes/payloads courants; Vitest ciblé **3/3**. Intégration réelle dans `compose.test.yaml` (PostgreSQL 5433 / Redis 6380, environnement jetable) : `DATABASE_URL=postgres://postgres:postgres_password@127.0.0.1:5433/universal_test npm run test:integration --workspace backend` : **3/3** tests de la suite, dont le nouveau parcours loyalty PG **1/1** en 0,14 s (nouvelle instance store, persistance cartes/points/ledger, site A/B, GET 404/redeem 409 sans débit, rachat partiel/exact, concurrence). `podman compose -f compose.test.yaml down` a supprimé les seuls conteneurs/réseau du test; ports 5433/6380 libérés et services dev intacts. `npm run typecheck --workspace backend`, `npm run build --workspace backend`, `npm run check:line-count` (**2 187 fichiers**) et `git diff --check` : PASS. Fichiers de test nouveaux/modifiés : 73, 85 et 94 lignes; aucun BrowserOS requis (aucun écran produit modifié).

**P32 — Session cookie du flux SSE Live Preview (2026-12-13, E2E ciblé) :** `e2e/specs/126-craft-cp-visual-parity.spec.ts` passe **1/1 en 10,9 s** sur le Studio `127.0.0.1:8081` et l’API E2E `127.0.0.1:3002`. Le run utilise la base PostgreSQL et Redis de test isolés (`compose.test.yaml`, ports 5433/6380, volumes temporaires); `CMS_PREVIEW_TOKEN` est vide et CORS autorise uniquement l’origine du Studio. Après connexion, la spec ouvre `/studio/<slug>/content/article` et collecte les erreurs réseau HTTP ≥400, requêtes échouées, erreurs console et pageerrors : **aucune erreur**, notamment aucun 401 sur `/api/v1/realtime/preview`. Le nettoyage final supprime le site QA; une vérification API après le run confirme qu’aucun site `craft-parity-*` ne reste. Les identifiants sont lus depuis le `.env` ignoré et ne sont pas consignés. Seule cette spec Playwright a été exécutée dans ce volet; la revue exploratoire BrowserOS est rapportée séparément.

**P33 — Diagnostic du cleanup E2E social P11 (2026-12-13) :** la trace Playwright P25 n’est plus disponible (`test-results/` et `playwright-report/` absents), donc le 404 historique ne peut pas être attribué à l’un des deux DELETE visiteurs ou au POST bulk/delete du post. Le rapport disait « DELETE attendu 200, reçu 404 »; ce verbe est compatible avec les suppressions de visiteurs et ne prouve pas qu’il s’agissait du post. Le backend retourne intentionnellement 404 pour un document absent, déjà supprimé ou hors site/type.

Le helper P11 améliore le diagnostic en cas d’échec : pour chaque DELETE visiteur, il rapporte méthode, route, e-mail P11 synthétique, ID, statut et corps; pour le POST bulk/delete, il vérifie que l’ID transmis est celui du document unique trouvé par slug, rapporte statut/corps en erreur, puis vérifie l’ID et le slug absents de la réponse `status=all` après suppression. Il ne journalise pas les identifiants en cas de succès.

Reproduction sur l’environnement jetable `p33_e2e` : PostgreSQL 5433 / 88 migrations, Redis DB15, API 3002 et preview 8081; spec `e2e/specs/p11-social-interactions-ui.spec.ts` **1/1 en 16,0 s** après ajout de ces assertions. Au premier passage instrumenté, le POST envoyait l’ID créé `3124266e-ac22-4b48-9e3e-ac305bbc111b`, répondait **200** avec `{"items":[{"id":"3124266e-ac22-4b48-9e3e-ac305bbc111b","deletedAt":"2026-12-13T02:48:56.363Z"}],"total":1}`; le corps du POST contenait seulement cet ID. Après le rerun final, la liste `status=all` répondait 200, les trois posts de référence (`mieux-entraider`, `nouvelles-quartier`, `bienvenue`) conservaient les mêmes IDs/slugs, et aucun post ou compte P11 ne restait. L’ancien 404 P25 n’a donc pas été reproduit; sa cause d’exécution reste inconnue faute d’artefact historique. Aucun changement backend, DB ou UI produit. Build backend et export Expo web réussis; line guard et diff-check validés après intégration. BrowserOS **NON EXÉCUTÉE** car aucun écran produit n’a changé. Benchmark conceptuel : [fixtures et teardown test-scoped Playwright](https://playwright.dev/docs/test-fixtures), documentation/licence MIT vérifiée; aucune implémentation reprise.


**P34 — Diagnostic de la connexion Studio E2E et du quota d’auth (2026-12-13) :** le spec `e2e/specs/33-studio-routes-repeater-reorder.spec.ts` a passé **1/1 en 3,4 s** sur DB fraîche (premier admin créé par `registerFirstUser`) puis **1/1 en 3,4 s** sur la même DB avec cet admin existant (`403 INVITATION_REQUIRED` attendu à l’inscription, puis login `200`). Le helper retourne seulement statut/code/message sur erreur, ne lit pas le corps succès avec tokens, et mémorise le résultat par défaut `201` ou `403 INVITATION_REQUIRED` dans le worker courant; les autres réponses, dont `429`, ne sont pas cachées. Ses trois tests Node passent **3/3** : succès sans garder de token, admin déjà créé, 429 retentable. Tous les usages actuels de `registerFirstUser()` sont sans argument. Après chaque Playwright, `GET /api/v1/admin/sites` répondait 200 avec **0 site**; le cleanup du slug `reorder-*` a réussi.

Sur la seule stack isolée `p34_e2e`, le quota Redis auth partagé de 20 tentatives/60 s a aussi été reproduit de façon contrôlée : après 4 hits authentiques des runs ciblés, 16 inscriptions synthétiques sans invitation ont répondu 403 et atteint le plafond; l’appel d’inscription de la spec a ensuite répondu **429 `RATE_LIMITED`**, puis le POST `/api/v1/auth/login` **429 `RATE_LIMITED`**, l’URL restant `/login`. Le site créé par ce run a été supprimé (`GET /api/v1/admin/sites` → 200, aucun site). Cela prouve que le quota peut produire exactement la forme de l’échec du full-run P25, mais ne prouve pas qu’il était atteint lors de P25 : son artifact/trace n’existe plus et le status/body de ce login historique n’ont pas été conservés. Le détail observé `retryAfterSec: 0` est enregistré pour un diagnostic backend distinct; aucun code backend n’a changé dans P34. Pas de full E2E relancé.

BrowserOS Neo est documenté séparément, dans l’onglet preview dédié `http://127.0.0.1:8081` : login `/login` → `/studio` **PASSÉ**; le site `p34-browseros-qa` a été créé via l’UI. La navigation `/studio/p34-browseros-qa/plugins` a répondu HTTP 200 puis s’est stabilisée sur `/studio/p34-browseros-qa/entities`; l’écran Extensions n’a donc pas été validé. La base jetable a ensuite été recréée pour les scénarios automatisés et supprimée à la fin, sans écriture sur `localhost:8080`. Référence conceptuelle : [authentification et isolation Playwright](https://playwright.dev/docs/auth), runtime sous [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE); aucune implémentation reprise. `npm run check:line-count` : **2 189 fichiers conformes**; `git diff --check` : PASS.

**P35 — Valeur de retryAfterSec du rate limiter Redis (2026-12-13) :** le script Lua de fenêtre glissante renvoyait la paire bloquée dans l’ordre `{allowed, retrySeconds, 0}`, alors que le consumer attend `{allowed, remaining, retryAfterSec}`; les réponses 429 Redis indiquaient donc `retryAfterSec: 0`. Correction limitée à `{0, 0, retrySeconds}`, sans changement du profil ni de la fenêtre mémoire. Démarrer uniquement le service Redis jetable avec `podman compose -p p35_e2e -f compose.test.yaml up -d --wait redis`, puis `REDIS_URL=redis://127.0.0.1:6380 npm run test:integration:redis`; arrêter ce projet isolé avec `podman compose -p p35_e2e -f compose.test.yaml down`. Le test exécute le Lua réel avec une clé aléatoire et `max=1` : première demande admise, seconde bloquée avec `remaining=0` et `retryAfterSec>=1`, puis admission après expiration de la fenêtre; la clé de test est supprimée en `finally`. Résultat réel Redis **1/1**; rate limiter mémoire/fake ciblé **3/3**; backend typecheck et build **PASS**; line guard **2 190 fichiers** et `git diff --check` **PASS**. Le test Redis est séparé du runner unitaire afin de ne jamais se connecter implicitement à Redis de développement. Références de protocole : [RFC 6585 §4](https://www.rfc-editor.org/rfc/rfc6585#section-4) précise que `Retry-After` peut accompagner une 429; [RFC 9110 §10.2.3](https://www.rfc-editor.org/rfc/rfc9110#section-10.2.3) définit sa forme delay-seconds. Aucun code externe repris.

**P36 — Route Studio Extensions (2026-12-13) :** la spec `e2e/specs/33-studio-routes-repeater-reorder.spec.ts` vérifie maintenant le parcours Plus → Extensions, l’URL exacte `/studio/<slug>/plugins` et le titre `Extensions (plugins)`, puis l’ouverture directe de la même route; elle échoue si Expo Router retombe sur `/entities`. Cause observée sur l’export frais : `Tabs.Screen name="plugins"` utilisait `href: null`, ce qui faisait retomber la navigation personnalisée sur l’onglet Entités. Le bouton d’onglet reste masqué avec `tabBarButton: () => null`, tout en gardant la route navigable. La commande ciblée `E2E_API_URL=http://127.0.0.1:3002 E2E_BASE_URL=http://127.0.0.1:8081 npm run test:e2e -- e2e/specs/33-studio-routes-repeater-reorder.spec.ts` passe **1/1 en 4,7 s** (test : 4,1 s) sur API/preview isolées P36. Les assertions confirment les deux chemins, le manifeste plugin public renvoie HTTP 200, le test métier existant de formulaire/réordonnancement/thème passe et ne relève aucune pageerror, erreur console ou réponse HTTP ≥400; son site `reorder-*` est supprimé au cleanup. Typecheck et export frontend (**99 bundles / 94 routes**) passent; lint **0 erreur / 56 avertissements préexistants**; line guard **2 190 fichiers** et `git diff --check` passent.

BrowserOS Neo, dans l’unique onglet preview dédié `http://127.0.0.1:8081`, confirme login puis accès par Plus et URL directe à `/studio/p36-browseros-qa-20261213/plugins`, titre `Extensions (plugins)` et état vide attendu « Aucun plugin actif » avec l’indication `ENABLED_PLUGINS`. Le site temporaire a été créé via l’UI puis supprimé via le bouton Studio « Supprimer »; son absence est confirmée dans le hub. La suite E2E complète n’a pas été exécutée. Benchmark conceptuel : [documentation Expo Router sur les onglets JavaScript et `href: null`](https://docs.expo.dev/router/advanced/tabs/); aucune implémentation externe reprise.

**P37 — Smoke Playwright ciblé après P26–P36 (2026-12-13) :** ce contrôle est distinct du full-run P25 (159 cas, 35 réussis / 124 échoués) et ne relance pas les 151 fichiers. La cible isolée `p37_e2e` utilise PostgreSQL 16.16, PostGIS/pgvector et Redis 7.4.11 sur des volumes temporaires; le backend a appliqué **89 migrations**, l’API E2E écoutait `http://127.0.0.1:3002` et l’export Expo statique `http://127.0.0.1:8081` avec CORS limité à cette origine. Environnement : Node 22.23.4 / npm 10.9.9; build backend et export frontend (**99 bundles / 94 routes**) PASS. Playwright était séquentiel (`workers: 1`, `fullyParallel: false`, `retries: 0`) et a rejoué uniquement les 9 specs suivantes, soit **11 cas** : `08-drupal-canvas` **2/2** (0,3 s + 4,4 s), `09-canvas-navigation-blueprint` **2/2** (0,2 s + 3,2 s), `16-webform-crud-mapping` **1/1** (1,6 s), `17-webform-wizard-moderation` **1/1** (1,5 s), `p19-studio-autosave-status` **1/1** (2,6 s), `p20-studio-dynamic-deep-link` **1/1** (3,0 s), `33-studio-routes-repeater-reorder` **1/1** (3,9 s), `48-reading-stats-password` **1/1** (1,3 s), `121-audit-security-stability` **1/1** (1,2 s). Résultat final : **11/11 passés en 25,3 s**.

Le premier passage isolé a donné **9/11 en 30,7 s** : P19/P20 restaient sur `/login`. Les traces relues sans divulguer le payload confirment `POST /api/v1/auth/login` **401** pour les deux cas, sans 429 ni `retryAfterSec`. Cause du setup prouvée : ces deux specs utilisaient `P10_ADMIN_*` du `.env`, tandis que les autres specs créaient le compte générique défini dans `e2e/helpers-auth.ts`; les identifiants ne correspondaient pas. Pour mesurer les corrections avec un setup cohérent, le rerun P37 a surchargé `P10_ADMIN_*` dans le seul processus Playwright avec cette fixture synthétique. Le `.env` n’a pas été modifié, aucune valeur d’identifiant n’est enregistrée ici et aucun code produit n’a changé. Le décalage de fixture a été corrigé et revalidé en P38, consigné ci-dessous.

Après le run, les sites QA gérés par les specs ont été supprimés; les 4 sites de recette restés par les specs 08/09 ont aussi été supprimés explicitement, puis `GET /api/v1/admin/sites` a confirmé **0 site restant**. Redis DB0 a été vidé et `DBSIZE` a confirmé **0 clé**. L’API, le serveur statique, le stockage média temporaire et les traces contenant la tentative de login initiale ont été arrêtés/supprimés; `podman compose -p p37_e2e -f compose.test.yaml down` a retiré toute la stack. Ports 3002/8081/5433/6380 libres après nettoyage; les services de développement 3000/8080 n’ont pas été utilisés. BrowserOS **NON EXÉCUTÉE** : aucun écran produit n’a été modifié; les parcours UI étaient couverts par Playwright. La suite E2E complète demeure non exécutée dans P37.

**P38 — Unifier le compte de fixture des specs P19/P20 (2026-12-13) :** `e2e/helpers-auth.ts` exporte la fixture synthétique `FIRST_E2E_USER`; P19/P20 appellent maintenant `registerFirstUser()` puis se connectent avec ces mêmes identifiants, sans lire `P10_ADMIN_*` ni changer `.env`. Ils acceptent `201` pour une base vide ou `403 INVITATION_REQUIRED` puis vérifient réellement le compte par le login. Tests helper **3/3**; build backend PASS; export Expo Web **99 bundles / 94 routes**; garde **2 190 fichiers** et `git diff --check` PASS. Playwright séquentiel sur `p38_e2e` (PostgreSQL/PostGIS/pgvector et Redis temporaires, API `127.0.0.1:3002`, preview statique `127.0.0.1:8081`, cibles `E2E_*` fournies explicitement) : P19+P20 **2/2 en 6,9 s** sur base fraîche, puis **2/2 en 6,5 s** dans un nouveau processus avec le même compte synthétique déjà créé (`403` attendu à l’inscription, login réussi). Après chaque run, `GET /api/v1/admin/sites` répond **200 avec 0 site**. Aucun secret de `.env` n’a été lu ni copié; aucun service `3000/8080` utilisé. API, preview, conteneurs et volume temporaire ont été supprimés après validation. BrowserOS **NON EXÉCUTÉE** (aucun changement produit UI); suite E2E complète non relancée.

Limite explicite : dans une base peuplée par un **autre** premier administrateur, l’endpoint d’inscription renvoie `403 INVITATION_REQUIRED` avant de vérifier l’e-mail; la connexion avec `FIRST_E2E_USER` échoue alors. P38 couvre la base fraîche et la base contenant déjà ce même compte; il ne provisionne pas silencieusement un admin dans une base étrangère et n’effectue aucune boucle après un échec/429.

**P39 — Nettoyage des fixtures Canvas des specs 08/09 (2026-12-13) :** les quatre parcours enregistrent leur slug temporaire avant `seedDrupalCanvasSite`; leur hook Playwright `afterEach` tente donc la suppression même si une étape du seed échoue après création. La suppression tolère `404` uniquement si la création n’a pas eu lieu et échoue sur les autres erreurs. Sur une stack isolée `p39_e2e` (PostgreSQL/PostGIS/pgvector après 88 migrations, Redis, API `127.0.0.1:3002`, preview statique `127.0.0.1:8081`, CORS limité au preview), les specs 08/09 passent **4/4 en 9,1 s**. Immédiatement après le run, `GET /api/v1/admin/sites` répond **200 avec 0 site**, sans purge manuelle. Build backend et export Expo Web (**99 bundles / 94 routes**) PASS; typecheck ciblé E2E PASS; garde **2 190 fichiers** et `git diff --check` PASS. La stack temporaire a été arrêtée et supprimée; ports 3000/8080/3002/8081/5433/6380 libres. Aucun secret ni `.env` utilisé ou consigné. Aucun changement backend, DB ou UI; BrowserOS **NON EXÉCUTÉE** (parcours E2E sans changement de produit). La suite E2E complète n’a pas été relancée.

**P40 — Smoke Playwright sans override d’identifiants (2026-12-13) :** le smoke de 9 specs / **11 cas** a été rejoué séquentiellement sur la base temporaire `p40_e2e` avec les seules cibles `E2E_*` explicites et sans `P10_ADMIN_EMAIL` / `P10_ADMIN_PASSWORD`; les variables P10 ont été retirées du processus. Le runner Playwright a été lancé directement, sans le script npm qui chargerait `.env`; l’export Expo utilisait `EXPO_NO_DOTENV=1`. Résultat : **11/11 passés en 23,9 s** (08 2/2, 09 2/2, 16 1/1, 17 1/1, P19 1/1, P20 1/1, 33 1/1, 48 1/1, 121 1/1). Les builds backend et Expo Web (**99 bundles / 94 routes**) et les typechecks backend/frontend passent. Playwright `--list` compile les **11 tests / 9 fichiers**; garde **2 190 fichiers** et `git diff --check` PASS. Après les specs, `GET /api/v1/admin/sites` répond **200 avec 0 site**; les 34 clés Redis restantes étaient des queues BullMQ et le rate limit d’auth. Après arrêt de l’API/preview, seul Redis du projet temporaire a été vidé et `DBSIZE` a confirmé **0**; `podman compose -p p40_e2e -f compose.test.yaml down --volumes` a supprimé stack, réseau et conteneurs. Les ports 3000/8080/3002/8081/5433/6380 sont libres après run; aucune cible de développement n’a été utilisée. Aucun `.env` n’a été chargé, consulté ou modifié. BrowserOS **NON EXÉCUTÉE** : aucun écran produit modifié; les parcours UI étaient couverts par Playwright. La suite E2E complète reste distincte et non relancée.

**P41 — Réévaluation Playwright complète après P26–P40 (2026-12-13) :** `podman compose -p p41_e2e -f compose.test.yaml up -d --wait`, puis API dédiée `127.0.0.1:3002` et preview Expo statique `127.0.0.1:8081` avec CORS limité à cette origine; PostgreSQL 16.16, PostGIS 3.7.0, pgvector 0.8.7, Redis 7.4.11, **88 migrations**. Environnement Node 22.23.4 / npm 10.9.9. Commande Playwright `E2E_API_URL=http://127.0.0.1:3002 E2E_BASE_URL=http://127.0.0.1:8081 E2E_BOOTSTRAP_TOKEN=<jeton de test> npm run test:e2e -- --workers=1`; configuration effective : `workers:1`, `fullyParallel:false`, `retries:0`. Le script npm charge automatiquement `.env` avec `node --env-file-if-exists=.env`; aucun contenu/valeur n’a été lu manuellement, affiché ou consigné, et le fichier n’a pas été modifié. Résultat complet : **159 cas, 32 réussis, 7 ignorés, 120 échoués en 10,4 min** (exit 1). Les specs 08/09 (4 cas), 100, 103, 119, P19 et P20 passent; P39 confirme aussi leur cleanup isolé, mais le full-run a laissé **11 sites actifs** et **205 clés Redis** à son terme.

La lecture agrégée du premier message d’erreur par échec donne des signatures, pas 120 causes racines : **65** `toBeTruthy`, **24** visibilité de locator, **6** timeouts, **6** comparaisons scalaires, **2** assertions d’URL, **1** erreur de quota `429`, **6** préconditions `NEON_TESTER_ADMIN_EMAIL` absentes et **10** autres échecs non classés. La spec 33 échoue à l’inscription puis au login avec `429 RATE_LIMITED` et `retryAfterSec:17` après la charge du full-run; son ciblage P40 restait 1/1 vert. Les specs 131/133/135/136/137/139 échouent avant leur parcours avec le prérequis `NEON_TESTER_ADMIN_EMAIL`; cela signale une configuration manquante, pas un défaut d’écran. La spec 143 échoue sur `toBeTruthy`; les 10 autres cas hétérogènes ne sont pas attribués. Aucun correctif produit n’a été appliqué dans ce diagnostic.

Cleanup uniquement sur la cible jetable : les 11 sites ont été supprimés par API (11 réponses 200), `GET /api/v1/admin/sites` a confirmé **0 site**, Redis dédié vidé et `DBSIZE=0`; API/preview arrêtés, `podman compose -p p41_e2e -f compose.test.yaml down --volumes`, artifacts, traces et log du run supprimés. Ports E2E libérés; les services de développement 3000/8080 n’ont pas été utilisés. BrowserOS **NON EXÉCUTÉE** : aucun écran produit modifié; pas d’attribution individuelle des 11 sites résiduels avant leur suppression. Build backend et export Expo Web (**99 bundles / 94 routes**) passent; typechecks, garde <=100 lignes et `git diff --check` revalidés après mise à jour documentaire.

**P42 — Fixtures synthétiques et routes Studio siteGu (2026-12-13) :** les specs 131/133/135/136/137/139 n’exigent plus `NEON_TESTER_ADMIN_*`; elles partagent `FIRST_E2E_USER` et valident l’inscription `201` ou `403 INVITATION_REQUIRED` avant le vrai login UI. Chaque spec crée un slug temporaire unique et le supprime en `finally`, y compris si un scénario échoue; URLs et mock newsletter utilisent ce slug. Leur run séquentiel sur une nouvelle stack `p42_e2e` a explicitement retiré `NEON_TESTER_ADMIN_*` et `P10_ADMIN_*`, n’a pas chargé `.env`, et passe **6/6 en 1,7 min** : 131 5,5 s; 133 4,3 s; 135 6,0 s; 136 3,3 s; 137 2,1 s; 139 1,4 min. Le run a d’abord révélé deux défauts de navigation : `/studio/<slug>/emails` et `/studio/<slug>/crm` changeaient l’URL mais affichaient le fallback Entités, car leurs `Tabs.Screen` masqués utilisaient `href:null`. Les entrées restent masquées avec `tabBarButton:()=>null` et les specs vérifient URL exacte + titres `Campagnes e-mail` et `CRM et newsletters` avant les contrôles métier. Correctifs frontend `e5d7f80` (E-mails) et `3253922` (CRM); aucun autre changement produit.

L’export frontend avec `EXPO_NO_DOTENV=1` passe (**99 bundles / 94 routes**), ainsi que les typechecks backend/frontend, build backend, Playwright compile, garde des 100 lignes (**2 190 fichiers**) et `git diff --check`. Après les six tests, `GET /api/v1/admin/sites` répond **200 avec 0 site**, Redis `DBSIZE=0`; aucune purge manuelle n’a été nécessaire. BrowserOS Neo est **PASSÉE** dans l’onglet dédié `http://127.0.0.1:8081` (page 11 réutilisée) : connexion synthétique, création du site QA via l’UI, route directe E-mails avec URL et titre exacts, lien latéral CRM avec URL et titre exacts; contrôles des deux écrans visibles. Le site `p42-browseros-review` a été supprimé par l’UI Studio; le hub confirme « Aucun site ». Les valeurs `.env` n’ont pas été consultées ni modifiées; services dev `3000/8080` intacts. La stack/API/preview P42 est arrêtée après revue.

**P43 — Quota d’authentification isolé pour E2E (2026-12-13) :** `RATE_PROFILES.auth` reste à **20 tentatives / 60 s**. `selectAuthRateLimitOptions` renvoie un profil fixe **100 / 60 s** uniquement pour le processus explicitement lancé avec `NODE_ENV=test`; production, développement et environnement absent conservent 20. Aucun paramètre public ni changement CORS/XFF n’est ajouté. Le test Node `e2e/helpers-auth.test.ts` passe **5/5** : sélection des profils, 20e/21e requête production, et 100e/101e requête de test.

Validation runtime sur `p43_e2e` : API dédiée `127.0.0.1:3002` sous `NODE_ENV=test`, preview `127.0.0.1:8081`, E2E targets explicites et sans `.env`. Une charge de **25** POST login erronés depuis la même clé anonyme répond **25×401**; immédiatement après, `33-studio-routes-repeater-reorder.spec.ts` passe **1/1 en 5,1 s**, montrant que register + login ne sont pas bloqués par le seuil production après cette charge. Une vérification bornée séparée, après vidage du seul Redis P43, donne **100×401 puis 1×429** sur une IP synthétique, donc le profil de test est plafonné plutôt que désactivé. La première tentative de 101 POST pendant qu’une fenêtre du limiteur public était déjà chargée a produit des 429 sous ce quota public et ne prouve pas le seuil auth; après vidage du Redis P43 et nouvelle IP synthétique, le run borné a donné les **100×401 puis 1×429** documentés ci-dessus.

Build/typecheck backend, typecheck/export Expo Web (**99 bundles / 94 routes**), tests helper, garde <=100 lignes (**2 190 fichiers**) et `git diff --check` passent. La spec33 supprime son site QA; GET `/api/v1/admin/sites` confirme **0 site**. Redis P43 vidé (**DBSIZE=0**), API/preview arrêtés, `compose down --volumes`; ports `3002/8081/5433/6380` libérés, services dev `3000/8080` intacts. Aucun secret ni valeur `.env` n’a été consulté ou consigné; aucun changement frontend/DB, BrowserOS inutile.

**P44 — Full E2E après P42/P43 (2026-12-13) :** run séquentiel sur la stack temporaire `p44_e2e` : PostgreSQL/PostGIS/pgvector de `compose.test.yaml`, Redis, API `127.0.0.1:3002` sous `NODE_ENV=test` (profil auth 100/min uniquement test), preview `127.0.0.1:8081` et CORS limité à cette origine. Base fraîche avant tests : **0 site actif**, Redis **0 clé**. Environnement Node 22.23.4 / npm 10.9.9. Build backend et export Expo avec `EXPO_NO_DOTENV=1` PASS (**99 bundles / 94 routes**). Commande : `env -u P10_ADMIN_EMAIL -u P10_ADMIN_PASSWORD -u NEON_TESTER_ADMIN_EMAIL -u NEON_TESTER_ADMIN_PASSWORD E2E_API_URL=http://127.0.0.1:3002 E2E_BASE_URL=http://127.0.0.1:8081 E2E_BOOTSTRAP_TOKEN=<jeton synthétique de test> ./node_modules/.bin/playwright test --config=e2e/playwright.config.ts --workers=1`; aucun wrapper npm, `.env`, P10 ni NEON utilisé; config `fullyParallel:false`, `retries:0`.

Résultat complet : **159 cas / 151 specs, 39 passés, 7 ignorés, 113 échoués en 13,0 min**, exit 1. Par rapport à P41 : +7 réussites, -7 échecs, 7 ignorés. Les 7 skips sont les smoke tests locaux optionnels exigeant explicitement des comptes NEON/P10. Les groupes corrigés P42 (131/133/135/136/137/139) passent dans le full-run; 08/09, 100, 119 et 121 passent aussi. Agrégation mécanique et exclusive des `error-context.md` des 113 échecs, sans en afficher le contenu : **77** signatures d’assertion booléenne (`toBeTruthy`/`Expected true`), **32** timeouts, **3** erreurs de locator, **1** `RATE_LIMITED`. Ces signatures ne représentent pas 113 causes racines. L’unique quota est dans l’artifact `82-secure-vault`; son URL est de classe `/api/v1/render/` (public), pas une route auth. Les autres causes restent non attribuées ici.

Après run, la cible P44 contenait **11 sites actifs** et **206 clés Redis**; leur attribution aux specs n’est pas établie. Nettoyage uniquement de cette cible : API DELETE a répondu 200 pour les 11 sites, puis GET admin/sites a confirmé **0**; seul le Redis P44 a été vidé et `DBSIZE=0`. API/preview arrêtés, `compose down --volumes`, conteneurs/volumes p44 absents, artefacts `test-results` et `playwright-report` supprimés. Les ports 3000/3002/8080/8081/5433/6380 sont libres avant/après; aucun service de développement n’a été touché. Revalidation : typechecks backend/frontend, line guard (**2 190 fichiers**) et `git diff --check` PASS. BrowserOS **NON EXÉCUTÉE** : aucun changement UI dans P44; les revues BrowserOS récentes P42 restent documentées séparément.

**P45 — Isoler la limite API publique en E2E (2026-12-13) :** `createPublicRateLimiter` conserve **120 requêtes/minute** par défaut, développement et production; seul `NODE_ENV=test` choisit le profil fixe borné **600/minute**. Aucun paramètre public n’est ajouté. Le test pur du sélecteur passe **1/1**. Le test E2E a été lancé directement avec `./node_modules/.bin/playwright`, sans wrapper npm ni `.env`, contre l’API dédiée `127.0.0.1:3002` sous `NODE_ENV=test` et le preview `127.0.0.1:8081`, avec les variables `E2E_*` explicites. `82-secure-vault.spec.ts` passe **1/1 en 3,4 s** : **121 POST** successifs depuis la même IP et le même bucket `render/<slug>/vault` retournent chacun `403 VAULT_ACCESS_DENIED`, puis création du lien `201`, premier accès `200`, second accès `403` au plafond et `downloads=1`. Aucun `429` public; le site API est supprimé dans le `finally`, puis l’API confirme **0 site**.

Le run a exposé deux écarts de validation corrigés : le spec utilisait une ancienne route `/vault/shares` et d’anciens champs, remplacés par le contrat courant `/admin/sites/:slug/vault`; après le changement de route, l’écran restait sur Entités car l’onglet Vault utilisait `href:null`. L’entrée demeure masquée et devient navigable via `tabBarButton:()=>null`. BrowserOS Neo **PASSÉE** dans l’onglet preview existant : l’URL exacte `/studio/p45-browseros-review/vault` affiche le titre **« Coffre sécurisé »**; une capture est disponible pour cette revue. Le site BrowserOS de vérification est supprimé par API (200) et l’API confirme **0 site**. Aucun secret ni contenu de `.env` n’a été lu, utilisé ou consigné.

Revalidation après fusion : typechecks et build backend; typecheck et export Expo Web (**99 bundles / 94 routes**); test du sélecteur **1/1**; tests de structure des routes frontend **9/9**; garde des 100 lignes (**2 191 fichiers**) et `git diff --check` PASS. Audit DB sans changement de schéma, migration ou seed. Redis de la stack P45 vidé (`DBSIZE=0`); `compose down --volumes` retire conteneurs, volume et réseau. Les ports **3000/3002/8080/8081/5433/6380** sont libres; les services de développement n’ont pas été touchés. La suite E2E complète n’a pas été relancée.

**P46 — Cartographier les échecs E2E après les correctifs de quota et Vault (2026-12-13) :** exécution séquentielle du full Playwright sur la stack jetable `realstackcms-p46` issue de `compose.test.yaml` (PostgreSQL/PostGIS/pgvector en tmpfs et Redis), API `NODE_ENV=test` sur `127.0.0.1:3002`, preview Expo statique sur `127.0.0.1:8081`, CORS limité au preview. API `/health/ready`=200 et preview HTTP=200; compteurs au départ : **0 site actif, Redis 0 clé**. Backend build et export Expo Web sous `EXPO_NO_DOTENV=1` réussis (**99 bundles / 94 routes**). Node v22.23.4 / npm 10.9.9.

Playwright a été lancé directement avec `./node_modules/.bin/playwright`, config explicite, `--workers=1`, sans wrapper npm, sans chargement de `.env`; les variables `E2E_API_URL`, `E2E_BASE_URL` et `E2E_BOOTSTRAP_TOKEN` étaient synthétiques et explicites. Toutes les variables `P10_*` et `NEON_*` étaient retirées. `--list` confirme **159 tests / 151 fichiers**. Reporter JSON et artifacts de ce run uniquement placés sous un répertoire temporaire privé p46; aucun message brut, corps, jeton, credential, trace ni capture n’est conservé. Résultat : **159 tests / 151 fichiers, 40 réussis, 7 ignorés, 112 échoués en 12 min 10,6 s**, code de sortie 1. Les specs `33-studio-routes-repeater-reorder.spec.ts` et `82-secure-vault.spec.ts` passent dans ce full-run. Le premier échec de chaque test a été classé sans recopier son message : **111 fichiers en échec** (un fichier comporte deux cas), 65 assertions booléennes, 32 timeouts, 5 erreurs de locator, 3 assertions d’URL et 7 autres assertions; **aucun statut HTTP attribuable** n’a été extrait. Ces classes décrivent les signatures d’échec, pas des causes racines. Aucun correctif produit n’a été justifié par ce run.

| Classe | Cas échoués | Fichiers concernés |
|---|---:|---:|
| Timeout | 32 | 32 |
| Locator | 5 | 5 |
| Assertion booléenne | 65 | 65 |
| Assertion URL | 3 | 3 |
| Assertion | 7 | 7 |

Après run, la liste admin comptait **11 sites actifs** et Redis **205 clés**. Cleanup limité à p46 : 11 DELETE ont répondu 200, puis GET admin/sites=200/**0 site**; FLUSHDB du seul Redis p46 : **205→0**. API/preview arrêtés; `podman compose -p realstackcms-p46 -f compose.test.yaml down --volumes` exit 0; conteneurs, réseau et volumes p46 absents. Ports **3000/3002/8080/8081/5433/6380** libres au contrôle final. Le dossier `frontend/dist`, absent avant l’export, a été supprimé; le JSON, stdout/stderr et artifacts temporaires ont été supprimés après extraction. Aucun service de développement n’a été arrêté. BrowserOS **NON EXÉCUTÉE** : aucun changement d’interface pendant P46; revue Vault BrowserOS P45 déjà consignée.

Table exhaustive des cas en échec (titres statiques, statut Playwright et classe uniquement) :

#### Timeout — 32 cas

| Fichier | Titre du test | Statut | Classe |
|---|---|---|---|
| `e2e/specs/10-canvas-filters-media.spec.ts` | Studio Canvas Bureau/Mobile preview toggle & DAM Media button | unexpected | Timeout |
| `e2e/specs/108-visual-flows.spec.ts` | Visual flow builder saves and runs a Drupal to Directus integration flow | unexpected | Timeout |
| `e2e/specs/11-canvas-layout-code-lab.spec.ts` | Studio /studio/:site/code-components displays saved custom/e2e-banner | unexpected | Timeout |
| `e2e/specs/110-craft-sidebar-vocab.spec.ts` | Craft sidebar preserves navigation vocabulary and command launcher | unexpected | Timeout |
| `e2e/specs/111-craft-live-preview.spec.ts` | Craft split-screen preview supports devices, targets, and live drafts | unexpected | Timeout |
| `e2e/specs/112-craft-matrix-slideout.spec.ts` | Craft Matrix blocks support editing actions and nested slide-out editing | unexpected | Timeout |
| `e2e/specs/113-craft-field-layout.spec.ts` | Craft field layout designer configures tabs, widths, rules, and reusable fields | unexpected | Timeout |
| `e2e/specs/114-craft-assets-drafts-index.spec.ts` | Craft index, drafts, relations, and asset controls work together | unexpected | Timeout |
| `e2e/specs/115-craft-full-harmonization.spec.ts` | Craft harmonization persists views, drafts, layouts, and dynamic navigation | unexpected | Timeout |
| `e2e/specs/116-graphql-playground.spec.ts` | GraphQL playground executes and persists site queries | unexpected | Timeout |
| `e2e/specs/117-content-staging.spec.ts` | Content staging captures, compares, and promotes snapshots | unexpected | Timeout |
| `e2e/specs/12-canvas-breadcrumbs-ssr.spec.ts` | SSR and browser render article breadcrumbs and full content | unexpected | Timeout |
| `e2e/specs/120-craft-v5-two-col-matrix-cards.spec.ts` | Craft 5 editor, Matrix modes, sidebar, and Element Index views | unexpected | Timeout |
| `e2e/specs/122-craft-cp-menus-navigation.spec.ts` | Craft Control Panel navigation, dashboard, and hubs stay accessible | unexpected | Timeout |
| `e2e/specs/123-craft-live-preview-bulk-notifications.spec.ts` | Craft entry conditions, bulk actions, live preview, sharing, and notifications | unexpected | Timeout |
| `e2e/specs/124-craft-sources-field-layout-assets-editor.spec.ts` | Craft Sources, field layout, asset editor, and dark mode render cleanly | unexpected | Timeout |
| `e2e/specs/13-canvas-ai-feeds.spec.ts` | Studio Canvas preset, clone and undo | unexpected | Timeout |
| `e2e/specs/14-canvas-audit-visibility.spec.ts` | Studio Canvas Rétablir, Tablette viewport & /ai audit links | unexpected | Timeout |
| `e2e/specs/15-dlq-snapshot-diff.spec.ts` | Studio renders DLQ controls and interactive blueprint diff preview | unexpected | Timeout |
| `e2e/specs/18-site-theme-variables.spec.ts` | Site theme variables resolve in Canvas, SSR and Studio | unexpected | Timeout |
| `e2e/specs/22-forms-export-detail-reactions.spec.ts` | Social form CSV export sanitization, detail reactions and comment embed | unexpected | Timeout |
| `e2e/specs/23-comments-transfer-presets.spec.ts` | Social comments transfer bundle and curated theme presets | unexpected | Timeout |
| `e2e/specs/24-wiki-history-comments-sort.spec.ts` | Wiki history and comments sort controls render without browser errors | unexpected | Timeout |
| `e2e/specs/35-community-stats-manifest-link.spec.ts` | Community counters, optional theme URLs and stats manifest/widget | unexpected | Timeout |
| `e2e/specs/36-trending-feed-hygiene.spec.ts` | Trending API ranks published posts and Canvas widget stays clean | unexpected | Timeout |
| `e2e/specs/43-theme-contrast-summary-breadcrumbs.spec.ts` | Published site summary, contrast badge and Canvas breadcrumb hierarchy | unexpected | Timeout |
| `e2e/specs/46-share-bar-parity.spec.ts` | Canvas share bar metadata, copy feedback and feed links | unexpected | Timeout |
| `e2e/specs/71-glossary-faq.spec.ts` | Glossary terms and FAQs are public and FAQs accept helpful votes | unexpected | Timeout |
| `e2e/specs/87-redirects-manager.spec.ts` | Redirect manager creates and applies redirects | unexpected | Timeout |
| `e2e/specs/90-status-page.spec.ts` | Status components and incidents appear publicly and in Studio | unexpected | Timeout |
| `e2e/specs/96-consent-cmp.spec.ts` | Consent management exposes a banner and stores public preferences | unexpected | Timeout |
| `e2e/specs/97-feedback-board.spec.ts` | Feedback board accepts ideas and public votes | unexpected | Timeout |


#### Locator — 5 cas

| Fichier | Titre du test | Statut | Classe |
|---|---|---|---|
| `e2e/specs/102-task-runner.spec.ts` | Task runner executes a task and exposes its result | unexpected | Locator |
| `e2e/specs/105-api-mapper.spec.ts` | API mapper defines a field mapping and previews mapped data | unexpected | Locator |
| `e2e/specs/26-mentions-notifications-rbac-enforce.spec.ts` | Mention notifications, role-restricted forms and Canvas theme mode pills | unexpected | Locator |
| `e2e/specs/47-theme-presets-site-nav.spec.ts` | Theme preset export/import and published site navigation | unexpected | Locator |
| `e2e/specs/95-geo-locator.spec.ts` | Geo locator publishes locations and supports public nearby search | unexpected | Locator |


#### Assertion booléenne — 65 cas

| Fichier | Titre du test | Statut | Classe |
|---|---|---|---|
| `e2e/specs/101-onboarding-tours.spec.ts` | Onboarding tour progress can be saved and resumed | unexpected | Assertion booléenne |
| `e2e/specs/104-data-importers.spec.ts` | Data importers validate and process an uploaded CSV payload | unexpected | Assertion booléenne |
| `e2e/specs/106-entity-resolution.spec.ts` | Entity resolution identifies and merges duplicate records | unexpected | Assertion booléenne |
| `e2e/specs/107-external-entities.spec.ts` | External entities can be linked and rendered publicly | unexpected | Assertion booléenne |
| `e2e/specs/109-webform-wizard.spec.ts` | Webform wizard creates a form and publishes it for visitors | unexpected | Assertion booléenne |
| `e2e/specs/118-field-comments.spec.ts` | Field comments can be added, resolved, and queried as mentions | unexpected | Assertion booléenne |
| `e2e/specs/128-releases-presentation-config-diff.spec.ts` | Releases Pro, visual edit overlay and project configuration diff/sync | unexpected | Assertion booléenne |
| `e2e/specs/129-commerce-checkout-hooks-apikeys.spec.ts` | Commerce checkout, edge hooks and API-key scopes work end to end | unexpected | Assertion booléenne |
| `e2e/specs/130-notifications-knowledge-bookings.spec.ts` | notification workflows, hierarchical knowledge and booking slots | unexpected | Assertion booléenne |
| `e2e/specs/132-pipelines-realtime-backups.spec.ts` | task pipeline, realtime SSE and recoverable backup snapshot | unexpected | Assertion booléenne |
| `e2e/specs/134-flows-quotas-dlq.spec.ts` | flow dry-run, API-key quota usage and webhook DLQ replay | unexpected | Assertion booléenne |
| `e2e/specs/140-smart-tables-command-palette.spec.ts` | Smart Tables and the Craft command palette work without browser errors | unexpected | Assertion booléenne |
| `e2e/specs/141-studio-ui-cards-forms-contrast.spec.ts` | Studio buttons, forms, cards, search and notification inbox stay accessible | unexpected | Assertion booléenne |
| `e2e/specs/144-ai-mcp-patch-compact.spec.ts` | AI MCP lists compact patch, validates it and exposes the Studio control | unexpected | Assertion booléenne |
| `e2e/specs/145-ai-preset-public-llms.spec.ts` | preset expansion, published llms and Studio preset buttons work | unexpected | Assertion booléenne |
| `e2e/specs/27-wiki-diff-restore-hashtags.spec.ts` | Wiki published diff, revision rollback and hashtag search | unexpected | Assertion booléenne |
| `e2e/specs/28-visitor-theme-switcher-wizard.spec.ts` | Public theme switcher persistence and embedded multi-step repeater wizard | unexpected | Assertion booléenne |
| `e2e/specs/29-bookmarks-form-schema-io.spec.ts` | Visitor bookmarks and form schema export/import clone | unexpected | Assertion booléenne |
| `e2e/specs/31-wiki-backlinks-form-stats.spec.ts` | Wiki backlinks and numeric Webform analytics appear in API and UI | unexpected | Assertion booléenne |
| `e2e/specs/32-live-vars-global-moderation.spec.ts` | Live Canvas variables and global moderation queue approval | unexpected | Assertion booléenne |
| `e2e/specs/39-doc-neighbors-form-preview.spec.ts` | Wiki document neighbors and interactive Studio form preview | unexpected | Assertion booléenne |
| `e2e/specs/40-activity-feed.spec.ts` | Published cross-entity activity feed and Wiki filter | unexpected | Assertion booléenne |
| `e2e/specs/41-threaded-comments-hygiene.spec.ts` | Threaded published comments and embedded repeater counter update | unexpected | Assertion booléenne |
| `e2e/specs/42-global-moderation-bulk-search.spec.ts` | Global moderation searches and bulk-approves matching form submissions | unexpected | Assertion booléenne |
| `e2e/specs/44-visitor-profile-bookmark-widget.spec.ts` | Visitor profile update and Canvas bookmark button | unexpected | Assertion booléenne |
| `e2e/specs/50-forms-directory.spec.ts` | Public forms directory lists published forms only | unexpected | Assertion booléenne |
| `e2e/specs/51-full-cms-smoke.spec.ts` | Full CMS journey: Wiki recipe, theme transfer, forms and public widgets | unexpected | Assertion booléenne |
| `e2e/specs/53-public-form-stats.spec.ts` | Public Webform statistics expose published submissions only | unexpected | Assertion booléenne |
| `e2e/specs/55-headless-commerce.spec.ts` | Headless commerce supports products, coupons, checkout, and admin orders | unexpected | Assertion booléenne |
| `e2e/specs/56-crm-newsletters.spec.ts` | CRM newsletter subscriptions, campaigns, and unsubscribe flow | unexpected | Assertion booléenne |
| `e2e/specs/57-saas-booking.spec.ts` | Booking services support availability, reservations, conflicts, and cancellation | unexpected | Assertion booléenne |
| `e2e/specs/58-federation-connectors.spec.ts` | Federation connectors reject private URLs and expose runs and feed | unexpected | Assertion booléenne |
| `e2e/specs/59-event-automations.spec.ts` | Event automations run rules, log executions, and render in studio | unexpected | Assertion booléenne |
| `e2e/specs/60-subscriptions-billing.spec.ts` | Subscriptions create invoices, cancel, and render in studio | unexpected | Assertion booléenne |
| `e2e/specs/61-lms-courses.spec.ts` | LMS courses enroll learners and track completed lesson and quiz progress | unexpected | Assertion booléenne |
| `e2e/specs/62-support-tickets.spec.ts` | Support tickets can be opened publicly and resolved by an admin | unexpected | Assertion booléenne |
| `e2e/specs/63-polls-events.spec.ts` | Polls reject repeat votes and events accept public RSVPs | unexpected | Assertion booléenne |
| `e2e/specs/64-flags-gdpr.spec.ts` | Feature flags evaluate publicly and GDPR export requests are accepted | unexpected | Assertion booléenne |
| `e2e/specs/65-affiliates-referrals.spec.ts` | Affiliate referrals track conversions and calculate commission | unexpected | Assertion booléenne |
| `e2e/specs/66-roadmap-changelog.spec.ts` | Roadmap items and changelog entries support public voting | unexpected | Assertion booléenne |
| `e2e/specs/67-job-board.spec.ts` | Job board accepts applications and admins update application status | unexpected | Assertion booléenne |
| `e2e/specs/68-media-galleries.spec.ts` | Media galleries expose their items publicly | unexpected | Assertion booléenne |
| `e2e/specs/69-api-keys-usage.spec.ts` | API keys return a secret once, report usage, and can be revoked | unexpected | Assertion booléenne |
| `e2e/specs/70-b2b-quotes.spec.ts` | B2B quote requests can be priced and accepted publicly | unexpected | Assertion booléenne |
| `e2e/specs/72-directory-reviews.spec.ts` | Directory entries accept reviews and approved ratings are summarized | unexpected | Assertion booléenne |
| `e2e/specs/73-shortlinks-qr.spec.ts` | Shortlinks resolve to destinations and increment click counts | unexpected | Assertion booléenne |
| `e2e/specs/74-alerts-monitoring.spec.ts` | Monitoring alert rules generate and acknowledge events | unexpected | Assertion booléenne |
| `e2e/specs/75-seo-a11y-audit.spec.ts` | SEO and accessibility audit reports scores and issues | unexpected | Assertion booléenne |
| `e2e/specs/76-gamification-badges.spec.ts` | Gamification awards badges and displays leaderboard points | unexpected | Assertion booléenne |
| `e2e/specs/78-fundraisers-pledges.spec.ts` | Fundraisers record public pledges and update raised totals | unexpected | Assertion booléenne |
| `e2e/specs/79-live-chat.spec.ts` | Live chat rooms accept messages until closed | unexpected | Assertion booléenne |
| `e2e/specs/80-editorial-scheduler.spec.ts` | Editorial scheduler publishes immediately and cancels queued posts | unexpected | Assertion booléenne |
| `e2e/specs/81-nps-surveys.spec.ts` | NPS surveys collect public responses and calculate a score | unexpected | Assertion booléenne |
| `e2e/specs/83-classifieds-board.spec.ts` | Classified listings accept and expose public inquiries to admins | unexpected | Assertion booléenne |
| `e2e/specs/84-verifiable-certificates.spec.ts` | Verifiable certificates can be checked and revoked | unexpected | Assertion booléenne |
| `e2e/specs/85-email-templates.spec.ts` | Email templates can be created, previewed, and rendered in studio | unexpected | Assertion booléenne |
| `e2e/specs/86-esignatures.spec.ts` | E-signature requests can be signed publicly | unexpected | Assertion booléenne |
| `e2e/specs/88-digital-licenses.spec.ts` | Digital licenses can be issued and validated publicly | unexpected | Assertion booléenne |
| `e2e/specs/89-podcasts-rss.spec.ts` | Podcast episodes publish through a public RSS feed | unexpected | Assertion booléenne |
| `e2e/specs/91-ab-experiments.spec.ts` | A/B experiments assign variants, record conversions, and report results | unexpected | Assertion booléenne |
| `e2e/specs/92-social-syndication.spec.ts` | Social syndication schedules and publishes posts to a public feed | unexpected | Assertion booléenne |
| `e2e/specs/93-client-portal.spec.ts` | Client portal projects expose milestones for client approval | unexpected | Assertion booléenne |
| `e2e/specs/94-invoices.spec.ts` | Invoices render as HTML, can be paid, and have a public view | unexpected | Assertion booléenne |
| `e2e/specs/98-smart-tables.spec.ts` | Smart tables expose configured columns and sortable public data | unexpected | Assertion booléenne |
| `e2e/specs/99-brand-kit.spec.ts` | Brand kit assets and tokens are available publicly and in Studio | unexpected | Assertion booléenne |


#### Assertion URL — 3 cas

| Fichier | Titre du test | Statut | Classe |
|---|---|---|---|
| `e2e/specs/138-forms-carts-giftcards.spec.ts` | form branching, cart checkout and gift-card redemption work end to end | unexpected | Assertion URL |
| `e2e/specs/142-holistic-audit-v2.spec.ts` | public and Studio audit SEO/noindex, 404, responsive layout and browser health | unexpected | Assertion URL |
| `e2e/specs/143-ai-token-minimal-api.spec.ts` | AI llms/schema/macro APIs and siteGu AI Studio route work without errors | unexpected | Assertion URL |


#### Assertion — 7 cas

| Fichier | Titre du test | Statut | Classe |
|---|---|---|---|
| `e2e/specs/15-dlq-snapshot-diff.spec.ts` | AI capabilities, blueprint snapshot diff and DLQ replay-all API | unexpected | Assertion |
| `e2e/specs/19-social-wiki-recipes.spec.ts` | Social and Wiki recipes seed functional content and render in Studio/public site | unexpected | Assertion |
| `e2e/specs/25-site-clone-sse-rbac.spec.ts` | Site clone, visitor RBAC and SSE streams in Studio/public UI | unexpected | Assertion |
| `e2e/specs/30-author-profile-hygiene.spec.ts` | Author profile aggregates published content and comment author links | unexpected | Assertion |
| `e2e/specs/34-theme-preview-manifest.spec.ts` | Public manifest filters drafts and Studio theme live preview saves | unexpected | Assertion |
| `e2e/specs/54-privacy-analytics.spec.ts` | Privacy-first analytics collect anonymous events and render admin analytics | unexpected | Assertion |
| `e2e/specs/77-qa-forum.spec.ts` | Q&A forum questions receive answers, votes, and acceptance | unexpected | Assertion |


**P47 — Diagnostic final des timeouts Canvas (2026-12-13) :** export Expo Web reconstruit après intégration frontend (**99 bundles / 94 routes**). Stack isolée `realstackcms-p47` (`compose.test.yaml`), API `NODE_ENV=test` sur `127.0.0.1:3002`, preview sur `127.0.0.1:8081`. Playwright direct, séquentiel (`--workers=1`), specs 10–15 uniquement, `--trace=off`, captures désactivées et reporter limité aux métadonnées de test. L’environnement du runner ne contenait que des cibles et identifiants `E2E_*` synthétiques; aucun `.env`, P10 ou NEON. Avant le replay final, `/admin/sites=0` et Redis `DBSIZE=0`.

| Spec | Résultat final | Durée des cas |
|---|---|---:|
| 10 Canvas filtres/médias | PASS — API et Studio (2/2). | 1,8 s |
| 11 Canvas layout/code lab | PASS — API, URL `/code-components`, titre `Lab des composants code` (2/2). | 1,5 s |
| 12 Breadcrumbs/SSR | PASS — SSR et navigation navigateur (1/1). | 1,1 s |
| 13 Canvas IA/feeds | PASS — API et Studio (2/2), duplication ciblée et retour arrière vérifiés. | 1,5 s |
| 14 Audit/visibilité | PASS — API et Studio; URL `/ai`, titre `Console IA — /<slug>` strict (2/2). | 2,4 s |
| 15 DLQ/snapshot diff | PASS — API et Studio (2/2); blueprint `201`, ID du snapshot présent, DLQ et aperçu du diff visibles. | 2,8 s |

Les six specs couvrent **11 cas passés** sur les versions finales des tests. La première passe groupée a révélé un échec UI en spec15 : le test consultait « Prévisualiser le diff » sans disposer d’un snapshot sur son site neuf. Le setup UI crée désormais un snapshot synthétique via l’API (vérifie `201` et la présence de l’ID en mémoire) avant d’ouvrir l’écran; le replay ciblé de spec15 passe 2/2. Le contrat des presets conserve les IDs exacts `thumbnail`, `hero`, `webp`, et le titre DLQ reste vérifié exactement.

Pour la spec12, la résolution SSR directe et la résolution navigateur retournent toutes deux HTTP 200 avec `path=/articles/article-1` et trois breadcrumbs; le navigateur n’a signalé aucune erreur JavaScript ou console. Le locator global `Accueil` trouvait deux liens ayant chacun `href=/s/<slug>`, ce qui causait une violation de mode strict. Le correctif intégré ajoute le landmark accessible `Fil d’Ariane`; le test cible maintenant le lien `Accueil` dans ce landmark et exige le href site-scoped exact. Les autres corrections frontend intégrées rétablissent la navigation Canvas/code-components; les specs 10–14 passent sur l’export reconstruit. Aucun corps de réponse, jeton ou identifiant de snapshot n’est conservé dans ce rapport.

La revue exploratoire BrowserOS est **PASS** dans l’onglet preview unique : Canvas, Code Components, AI, Webhooks et fil d’Ariane public ont été vérifiés. Après la revue, le site synthétique `p47-browseros-review` a été supprimé (`DELETE 200`, puis `/admin/sites=0`); Redis P47 a confirmé `DBSIZE=0`. Les processus API/preview P47 ont été arrêtés par leurs PID vérifiés, puis `podman compose -p realstackcms-p47 -f compose.test.yaml down --volumes` a supprimé la stack et ses volumes. Vérification finale : aucun conteneur P47, ports E2E `3002`, `8081`, `5433`, `6380` libres. Les fichiers temporaires de runtime (jeton et PID), reporteurs/artifacts et l’export généré `frontend/dist` ont été supprimés. Le cleanup a ciblé uniquement la stack et les processus P47; les ports de développement `3000`/`8080` étaient déjà inactifs au contrôle et aucun service de développement n’a été arrêté.

**P48 — validation E2E Craft et revue BrowserOS (2026-12-14) :** les six specs Playwright
110–115 couvrent la navigation de la barre latérale et du lanceur, l’aperçu fractionné,
les blocs Matrix, la disposition des champs, les index/relations/brouillons/révisions et
les vues enregistrées. `withCraftSite` supprime les documents et médias du site isolé
avant son soft-delete; les assertions de cleanup sont vérifiées par la fixture.

Les premiers replays runtime avaient échoué sur des comportements frontend successivement
corrigés : routes Craft non navigables, sélecteur média, contrôle de fermeture hors viewport,
nom de vue requis puis entrée de vue rendue comme texte. Un replay complet intermédiaire
était à **5/6**; il n’est pas le résultat final. Les commits `78620a2`, `40c1df0` et
`d919f29` corrigent ces derniers points. Le typecheck ciblé et la garde de 100 lignes
passaient déjà; le runtime rootless et les services isolés sont maintenant disponibles.

Validation finale sur API `127.0.0.1:3002`, preview `127.0.0.1:8081`, PostgreSQL `5433`
et Redis `6380`, sans charger `.env`, avec le binaire Playwright direct, un seul worker
et le verrou de tests partagé : la spec 114 ciblée passe **1/1 en 11,3 s**, puis le replay
séquentiel complet 110–115 passe **6/6 en 27,1 s**. Dans l’unique onglet BrowserOS Neo
réutilisé, l’API a confirmé le remplacement média après sélection du fichier via la
référence du contrôle; aucun file chooser natif en attente n’a été observé au clic du
bouton. À **569×871**, la revue a aussi vérifié le défilement du contenu et de l’aperçu
dans le dialogue média, son footer « Fermer » fixe et la fermeture réussie. La vue
enregistrée apparaît comme bouton portant son nom et son clic ouvre
`/views?craftView=...`. Les fixtures de test ont été supprimées par API; aucun média
actif ni document actif ne reste. Le blocage runtime/MCP consigné lors de la reprise
statique du 2026-12-13 est résolu; P48 n’est plus bloqué.

**P49 — invalidation des variantes média (2026-12-13) :** `deleteMediaVariants(storageKey)` supprime uniquement les fichiers réguliers exactement associés à la clé UUID et aux empreintes de cache, y compris les extensions `.webp`, `.avif`, `.jpeg`, `.jpg` et `.png`; les clés unsafe sont ignorées, le dossier absent est idempotent et les erreurs I/O inattendues remontent. Les nouveaux tests utilisent un `CMS_MEDIA_DIR` temporaire et couvrent plusieurs empreintes/formats, la conservation des variantes d’un autre média, les noms malformés, répertoires/symlinks, clés traversantes, suppression unique/bulk/partielle et les erreurs storage/cache. Ils vérifient aussi `put → invalidation → patch` pour les deux services de remplacement; un appel HTTP transform après remplacement manque le cache stale, génère les octets du nouveau média, puis les sert du cache régénéré. Suite ciblée directe : **17/17**; régressions `cms-media.test.ts` + `cms-media-dam.test.ts` : **10/10**; `npm run typecheck --workspace backend`, garde 100 lignes (**2 207 fichiers**) et `git diff --check` : PASS. Les tests emploient le filesystem temporaire, Sharp et des stores/drivers mémoire; aucune base PostgreSQL, Redis ou storage distant n’est revendiquée. Aucun écran produit n’a changé en P49; BrowserOS n’était pas requis. Au moment du run P49, P48 était **BLOCKED** selon le blocage documenté ci-dessus; le blocage a été levé par la validation E2E et BrowserOS du 2026-12-14.

**P50 — isolation des routes de transformation média par site (2026-12-13) :** les routes `GET /api/v1/cms/:siteSlug/media/:mediaId/transform` et `PATCH .../focal` sont couvertes par `backend/tests/media-site-ownership.test.ts`. Pour chaque route, le test compare la réponse d’un média A demandé sous le slug B à celle d’un média absent (**404 / `MEDIA_NOT_FOUND`**), puis vérifie un slug inconnu (**404 / `SITE_NOT_FOUND`**) et le parcours autorisé du site A. Sur le mismatch, compteurs vérifient zéro `storage.get`, transformation Sharp, fichier cache créé et `updateFocal`; la voie autorisée transforme et écrit une variante, ou met à jour le point focal avec le scope `media:write`. Run direct : **2/2**; régressions `cms-media-dam.test.ts` **7/7** après réalignement du fixture `cms-media-dam.part4.ts` sur le `site.id` créé (au lieu de `s1`), et `cms-media.test.ts` **3/3** depuis main. Typecheck backend, garde (**2 209 fichiers**) et `git diff --check` : PASS. Le test utilise `createApp.request`, deux sites et un média en mémoire, un PNG synthétique et un `CMS_MEDIA_DIR` temporaire; il ne couvre pas PostgreSQL, stockage distant, sessions d’authentification réelles ni un navigateur. Aucun changement UI; BrowserOS non requis.

**P51 — cache revalidable après changement de point focal (2026-12-13) :** `media-focal-cache-routes.test.ts` préchauffe les variantes du média cible et d’un média frère, met à jour le point focal par `PATCH /api/v1/cms/:siteSlug/media/:mediaId/focal` puis par `PATCH /api/v1/admin/sites/:slug/craft/media/:id`, et vérifie chaque fois un cache miss cible avec octets et ETag transformés différents; le frère conserve ses octets et son ETag. Les GET transformés répondent avec strong ETag SHA-256 et `Cache-Control: public, max-age=0, must-revalidate`; un `If-None-Match` correspondant reçoit **304**, ETag/cache headers et corps vide. Le changement focal suivi de l’ancien ETag reçoit un **200** avec la nouvelle variante; la variante régénérée revalide ensuite en 304. `media-focal-cache-failure.test.ts` simule l’échec de `updateFocal` sur les deux routes : statut 500, anciennes variantes cible/frère présentes et servies en cache hit. `cms-clients.test.ts` vérifie que `fv` diffère selon les coordonnées focales et que les paramètres preset/dimension restent dans l’URL. Les appels vérifient le scope `media:write`; P51 **3/3**, frontend client **6/6**. Régressions regroupées P49–P51 et médias : **32/32**; typecheck backend, garde (**2 213 fichiers**) et `git diff --check` : PASS. Les tests utilisent `createApp.request`, stores en mémoire, Sharp et un répertoire `CMS_MEDIA_DIR` temporaire; ils ne simulent pas PostgreSQL ni une session d’authentification réelle. La revue manuelle BrowserOS est **BLOQUÉE / NON EXÉCUTÉE** : après `ensure-running`, aucun MCP BrowserOS n’est exposé à la session; aucun navigateur de remplacement n’a été utilisé.

**Décision P5 (2026-12-11) :** le natif utilise `@react-native-async-storage/async-storage` `~2.2.0` (licence MIT, compatible avec React Native ≥0.65); le Web garde `localStorage`. Expo SQLite SDK 57 confirme la persistance après redémarrage, mais sa base relationnelle ajouterait une couche inutile à ces clés/valeurs. AsyncStorage n’est pas chiffré : le cache public des pages reste durable, les réponses privées de `useCmsQuery` restent en mémoire, et le cache est purgé à la déconnexion. La file générique hors ligne n’a pas encore de consommateur dans l’app; ne jamais y placer jetons, mots de passe ou données dont la conservation locale n’est pas prévue. Sources : [documentation Expo SQLite SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/) et [licence AsyncStorage](https://github.com/react-native-async-storage/async-storage/blob/main/LICENSE). `npx expo install --check` ne signale pas AsyncStorage, mais retourne 1 à cause de l’écart préexistant React Native `0.86.2` / `0.86.3`.

Sur l’hôte de validation, Podman rootless `5.8.11`, `podman-compose` `1.6.0` et Chromium Playwright sont disponibles; `docker`, `pg_isready` et `psql` ne sont pas installés. Les anciens comptes des cycles datés du 6–7 décembre restent un historique, pas l’état courant.

**P58 — rétention des médias Story (2026-12-14, QA PostgreSQL/Redis réelle) :** les tests
unitaires couvrent la suppression ordonnée storage → variantes → finalisation, la clé
invalide, les échecs storage/cache/finalisation et leurs reprises depuis le snapshot,
ainsi que `deleteMediaStrict` (ENOENT ignoré; EACCES/EIO propagés). La fixture
PostgreSQL exécute deux fois les migrations et teste les Stories expirées/supprimées,
une Story active, les médias partagés par des contenus actifs (ID scalaire/objet/tableau,
URL objet et premier objet du tableau), la protection cross-site, les orphelins marqués
avec et sans délai de grâce, les claims concurrents, le retry/backoff et l'idempotence.
Le test BullMQ utilise un vrai worker et Redis DB 15; il vérifie le purge complet d'un
candidat PostgreSQL. Tous les scénarios ciblés passent : **unitaires 8/8, PostgreSQL
1/1, BullMQ/Redis 1/1**. La stack isolée `p58-story-retention` reste disponible sur
PostgreSQL `127.0.0.1:5433` et Redis `127.0.0.1:6380`; la fixture a nettoyé ses sites,
documents, médias, jobs et scheduler. Aucun Playwright ni BrowserOS n'a été exécuté dans
ce lot QA; ces résultats valident le worker et le store, pas une revue navigateur.
Commandes sous verrou partagé : `env -u DATABASE_URL -u REDIS_URL node scripts/with-test-lock.mjs -- npx tsx --test backend/tests/story-media-retention.test.ts`; `env -u REDIS_URL DATABASE_URL=postgres://postgres:postgres_password@127.0.0.1:5433/universal_test node scripts/with-test-lock.mjs -- npx tsx --test backend/tests/integration-story-media-retention.test.ts`; `DATABASE_URL=postgres://postgres:postgres_password@127.0.0.1:5433/universal_test REDIS_URL=redis://127.0.0.1:6380 node scripts/with-test-lock.mjs -- npx tsx --test backend/tests/story-media-retention-queue.test.ts`.

**P59 — E2E Craft 120/122/123/124 et revue BrowserOS (2026-12-14) :** la première
exécution après ajout de l'authentification a passé **0/4**. Les traces ont révélé un
sélecteur de source avant l'index réel, l'absence de plusieurs `data-testid` supposés,
un locator de notification ambigu, une route Dashboard qui renvoyait vers `/entries` et
des contrôles de thème/modal différents des attentes initiales. Les specs et fixtures
QA ont été réalignées sur le parcours observé : création depuis « + Nouvelle fiche »,
ouverture d'une fiche Matrix existante, états visibles de Structure/Inline, dialogue
notifications ciblé, détails média et fermetures explicites des modales.

Après intégration des correctifs frontend (`093a4ac`, `8df0e56`) et reconstruction de la
preview depuis le worktree réellement servi, le replay Playwright direct passe **4/4**,
un worker, séquentiellement et sous verrou partagé, sans `.env`, sur l'API
`127.0.0.1:3002` et la preview `127.0.0.1:8081` (PostgreSQL `5433`, Redis `6380`).

| Spec | Résultat | Durée |
|---|---:|---:|
| 120 — Matrix, sidebar et index d'éléments | PASS | 2,8 s |
| 122 — navigation, dashboard et hubs | PASS | 9,8 s |
| 123 — édition, aperçu, partage et notifications | PASS | 2,4 s |
| 124 — sources, disposition, média et thème sombre | PASS | 5,4 s |

Durée totale observée : **21,4 s**. L'assertion thème sombre compare la couleur calculée
du titre visible avant et après le choix de « Dark » dans le menu utilisateur; aucun
attribut `data-theme` n'est revendiqué. La revue exploratoire BrowserOS est consignée
séparément de cette validation automatisée.

Dans l'unique onglet BrowserOS Neo réutilisé (page 4), à
`http://127.0.0.1:8081/studio/p59-browseros-qa-20261214-01`, la revue manuelle a vérifié
la mise en évidence du dashboard actif, la route Utilitaires, la sélection d'une ligne
Article avec compteur d'action groupée `1` puis retour à zéro, les modes Matrix Cartes
et Index, l'inbox vide, les détails média et le texte alternatif, ainsi que l'option Dark
sélectionnée. La première capture de l'éditeur image en mode sombre montrait un panneau
blanc à texte blanc. Après `8df0e56` et la reconstruction réelle de la preview, le panneau
et les contrôles sont lisibles sur fond sombre; le bouton « Annuler » ferme l'éditeur.
Cette revue BrowserOS est **PASS** pour les contrôles listés; elle ne remplace pas les
assertions Playwright.

Le cleanup API ciblé a confirmé que le site BrowserOS et ses endpoints retournent `404`;
sa vérification PostgreSQL montre **0 document, 0 type et 0 média actifs**. Avant teardown,
les contrôles de la DB P59 trouvaient aussi **0 site actif, 0 média actif et 0 token API**.
Des résidus des exécutions antérieures restaient dans 38 sites déjà supprimés : 1 document
actif et 3 types, sans média. Le teardown isolé a purgé ces résidus avec le volume jetable.
`podman compose -f compose.test.yaml -p p59-craft-120-124 down -v` est terminé; API
arrêtée proprement par SIGINT, PID preview arrêté, conteneurs/volumes retirés et dossier
temporaire `CMS_MEDIA_DIR` vide supprimé. Les ports `3002`, `8081`, `5433`, `6380` sont
libres. Aucun nettoyage SQL global ou de données hors stack P59 n'a été effectué.

**P60 — GraphQL Playground et Content Staging (2026-12-14) :** les baselines 116/117
ont d'abord échoué sur `/login` : les fixtures enregistraient l'administrateur sans ouvrir
de session navigateur. Après ajout du login réel, les API GraphQL et snapshot/diff/promote
fonctionnaient, mais les deux écrans restaient sur `/entries`. La navigation directe
GraphQL retombait sur Entrées, le lien GraphQL de la barre latérale n'aboutissait pas et
le résultat `Préproduction · Studio` du lanceur pour Staging revenait aussi à Entrées.
Le défaut venait des options Expo Tabs `href: null` sur ces écrans cachés. Le commit FE
`eefb714` les conserve hors des onglets avec `tabBarButton: () => null`, tout en gardant
les routes accessibles; les tests passent par les contrôles UI après authentification.

La spec 116 crée le type `articles` et un document publié connu, exécute `{ articles
{ id data } }`, puis vérifie la même réponse par hash de requête persistée et dans le
champ de résultat du Playground. La spec 117 crée un document brouillon, capture le
snapshot `draft`, modifie son contenu avec l'API CMS, capture `staging`, exige un diff
non vide avec l'ancienne et la nouvelle valeur, puis promeut le snapshot staging en
production et vérifie le contenu du snapshot promu. L'interface couvre la gestion des
snapshots et leur diff; aucun parcours de prévisualisation live n'est revendiqué.

Après le correctif des routes, les deux specs Playwright passent **2/2**, séquentiellement,
un worker et verrou commun : 116 en **2,7 s**, puis 117 en **2,8 s**. Les commandes
utilisent le binaire Playwright direct, les variables E2E explicites pour API
`127.0.0.1:3002`, preview `127.0.0.1:8081` et PostgreSQL `127.0.0.1:5433`, sans `.env`.
Le typecheck ciblé de `helpers-content-platform.ts` et des specs 116/117 passe; le
Playwright `--list` trouve **2 tests**, la garde signale **2 294 fichiers** conformes à
100 lignes et `git diff --check` passe.

La build frontend exécutée après intégration du correctif avec
`EXPO_NO_DOTENV=1 npm run build --workspace frontend` produit **99 bundles et 94 routes
statiques**, dont GraphQL et Staging; API, PostgreSQL, Redis et preview isolés étaient
healthy pendant les tests. La revue BrowserOS Neo est distincte des assertions E2E et
a réutilisé la page 4 à `http://127.0.0.1:8081`. Elle a vérifié le Playground avec la
requête affichant l'article publié, puis le parcours Staging draft → capture staging →
promotion production. Elle a aussi révélé un défaut de contraste sur une carte sombre.
Après le correctif FE `73777f4` et une nouvelle build servie par la preview, le contraste
et les contrôles ont été vérifiés lisibles. Revue manuelle BrowserOS : **PASS** pour ces
parcours et le contrôle de contraste.

Le nettoyage API du site créé pour BrowserOS a vérifié **0 site, document, type ou média
actif**, **0 requête persistée** et **0 snapshot** pour cette fixture. Les fixtures des
specs finales `graphql-mxnkfl8c` et `staging-mxnkfwhg` sont supprimées; PostgreSQL confirme
pour chaque slug un site soft-deleted et **0 document, type, média, requête persistée et
snapshot**. Les résidus exacts des baselines `graphql-mxnjnbfj` (une requête persistée)
et `staging-mxnjpeg2` (trois snapshots staging) ont ensuite été supprimés par des DELETE
SQL bornés au `site_id` et aux IDs de ces lignes; aucun slug voisin n'a été nettoyé.

La stack `p60-graphql-staging` a ensuite été arrêtée avec
`podman compose -p p60-graphql-staging -f compose.test.yaml down -v` (**exit 0**).
Le Redis isolé contenait 34 clés; `FLUSHALL` appliqué à cette instance dédiée a été suivi
de `DBSIZE=0`. Les conteneurs et volumes PostgreSQL/Redis ont été retirés. Aucun service
de développement ou de production n'a été touché; aucun `.env` n'a été chargé.

**P61 — Commentaires de champ (2026-12-14) :** la baseline AS-IS de la spec 118 échoue
0/1 en environ **345 ms** sur `POST /api/v1/admin/sites/:slug/documents/:id/comments`
avec `400 INVALID_ID`. La fixture utilisait `doc-${Date.now()}`, qui n'est pas un UUID,
alors que `cms_field_comments.document_id` est de type UUID. L'audit backend confirme
que l'API accepte un UUID valide sans exiger qu'il corresponde à un document existant;
la cause est donc la fixture, sans défaut backend. La spec crée désormais un type
`article` et un document brouillon CMS avec un vrai UUID.

Après le commit frontend d'accessibilité `1703e22` et la reconstruction servie par la
preview (Expo : **99 bundles, 94 routes**), la spec 118 passe **1/1** en **3,4 s**
(4,0 s au total), un worker et sous le verrou commun. Elle ouvre le document dans
Studio, ajoute `Please clarify this title @editor` depuis le champ Title, vérifie le
POST, la mention via GET, puis résout le commentaire. Après rechargement et réouverture
du document, elle vérifie `Resolved`, le compteur `Comments · 0`, la persistance du
commentaire résolu et zéro mention. Les actions `Comments · 0`, `Add comment` et
`Resolve` sont ciblées par leur rôle bouton accessible. La première reprise avait
atteint le cleanup mais échoué faute de `E2E_DATABASE_URL`; le helper a ensuite accepté
les deux préfixes `postgres://` et `postgresql://` et supprimé le document via son
identifiant de ligne obtenu par la liste CMS, séparé de l'UUID utilisé par l'API de
commentaires.

La commande Playwright utilise le binaire direct, `--workers=1`, le verrou partagé et
les variables E2E explicites pour API `127.0.0.1:3002`, preview `127.0.0.1:8081` et
PostgreSQL `127.0.0.1:5433`; aucun `.env` n'a été chargé. Le typecheck ciblé du helper
et de la spec passe, `--list` trouve **1 test**, la garde signale **2 296 fichiers**
source/test conformes à 100 lignes et `git diff --check` passe.

La revue exploratoire BrowserOS Neo est distincte du test automatisé et a réutilisé la
page 4 à `http://127.0.0.1:8081`. Elle a vérifié l'éditeur, l'ouverture du tiroir
Comments, le champ et le bouton Add comment, le compteur de 0 à 1, l'action Resolve,
puis `Resolved` et le retour à 0. Après rechargement dans la même page et réouverture
de l'entrée, le commentaire restait résolu; l'API confirmait `resolved=true` et zéro
mention. Après reload, la cible de clic a nécessité un clic natif sur la ligne visible;
cette particularité de ciblage BrowserOS n'a pas bloqué le parcours produit. Revue
manuelle : **PASS** pour les contrôles décrits.

La fixture BrowserOS exacte `field-comments-manual-mxnlyjy1` a été nettoyée : son
commentaire, document brouillon et type ont été supprimés par API/ID ciblés, puis le
site a été soft-deleted. Avant teardown, les contrôles ont confirmé **0 document,
0 type, 0 média et 0 commentaire actifs**, et zéro session utilisateur active. La
stack `p61-field-comments` a ensuite été arrêtée avec `podman compose -f
compose.test.yaml -p p61-field-comments down -v`; volumes PostgreSQL/Redis supprimés,
processus API/preview arrêtés et ports `3002`, `8081`, `5433`, `6380` libres. Aucun
service de développement ou de production n'a été touché.

**P62 — Routes Studio Status, Consent et Feedback (2026-12-14) :** les baselines AS-IS
des specs 90, 96 et 97 ont été lancées séparément, chacune sous `with-test-lock.mjs`,
un worker, binaire Playwright direct, variables E2E explicites et sans `.env`. Toutes
échouent **0/1** après navigation directe vers une route Studio; snapshots et traces
montrent l'écran `Connexion Studio` (`/login`) parce que la fixture appelait
`registerFirstUser()` sans créer de session navigateur.

| Spec | Baseline | Preuve API et premier échec |
|---|---:|---|
| 90 Status Page | 0/1, 5,8 s | GET public `/api/v1/render/status-mxnmnni3/status` 200; locator status/incident/component introuvable sur `/login`. |
| 96 Consent CMP | 0/1, 5,7 s | POST public consent répond 400 `VALIDATION_ERROR`; le body omet `subject` et `choice`. GET public répond 200; locator consent/privacy/cookie introuvable sur `/login`. |
| 97 Feedback board | 0/1, 5,6 s | POST idée 201, POST vote 200, GET liste 200; locator feedback/idea/vote introuvable sur `/login`. |

Les traces de 96 montrent le body exact `{"necessary":true,"analytics":false,"marketing":false}`
et l'erreur qui exige `subject` string et `choice` record. La spec testait `saved.ok`,
`current.ok`, `vote.ok` et `listing.ok` sur l'objet `APIResponse` de Playwright : `ok` est
une méthode, donc la référence de fonction reste truthy sans vérifier le status. Les
assertions corrigées utilisent `status()`. `ConsentPgStore` et `FeedbackPgStore` sont
actuellement en mémoire : leurs tables PostgreSQL de consentement et feedback avaient
0 ligne malgré les réponses API; le test valide les valeurs pendant le processus actif
et ne revendique pas leur persistance après redémarrage. Les traces/error-context sont
conservés sous `test-results/p62-baseline-90/`, `p62-baseline-96/` et `p62-baseline-97/`.

Après le correctif des routes Studio FE `9f1c88e`, la preview a été reconstruite depuis
le worktree QA avec `EXPO_NO_DOTENV=1 npm run build --workspace frontend` (**99 bundles,
94 routes**). Les trois specs utilisent `loginFirstE2EUser(page)`, ouvrent le dashboard
puis passent par le bouton visible `Search Studio features` et les résultats
`Page de statut`, `Consentement` et `Avis`.

Le replay final passe **3/3**, séquentiellement, un worker et verrou commun :

| Spec | Résultat | Durée du test |
|---|---:|---:|
| 90 Status Page | PASS | 3,1 s |
| 96 Consent CMP | PASS | 3,0 s |
| 97 Feedback board | PASS | 2,8 s |

La spec 90 vérifie le GET public 200, l'état dégradé, le composant opérationnel et
l'incident `investigating` dans Studio. La spec 96 envoie un choix valide `{subject,
choice}` (201), retrouve le choix par `GET /consent/records`, vérifie les catégories
affichées puis enregistre le message du formulaire UI (PUT 200). La spec 97 crée une
idée publique (201), vote (200), vérifie `votes=1` dans la liste, affiche l'idée dans
Studio, la planifie depuis son bouton puis confirme `status=planned` via l'API.

La revue exploratoire BrowserOS Neo a réutilisé la page 4 à `http://127.0.0.1:8081`.
Depuis Entrées, la commande `Page de statut · Studio` a navigué à `/status-page`; le
heading et `API P62 · operational`, `Incident P62 test · investigating`, ainsi que les
actions Ajouter un composant/Déclarer un incident étaient visibles. Sur `/consent`, le
heading Gestion du consentement, la saisie `Consentement QA P62` et le bouton
Enregistrer ont été vérifiés; l'état activé restait visible. `Avis · Studio` a navigué
à `/feedback`; l'écran Commentaires et votes a affiché `Idée de test P62` et le bouton
`0 votes · open`. Le groupe de navigation a été développé avec Entrée après focus.
Revue BrowserOS : **PASS** pour les trois écrans et leurs commandes visibles.

Le cleanup a couvert précisément les trois sites de baseline (`status-mxnmnni3`,
`consent-mxnmoawf`, `feedback-mxnmorlo`), les trois sites du replay (`status-mxnnbj8i`,
`consent-mxnnbunx`, `feedback-mxnnc6pj`) et la fixture BrowserOS `p62-studio-routes`
(`site_id=81e6b300-8059-4c41-8650-2082b35d23e5`). Les baselines avaient soft-deleted
leurs sites sans supprimer les enfants; le premier site Status conservait 1 composant
et 1 incident. Les suppressions SQL limitées à ces sept `site_id` ont suivi l'ordre
updates → incidents → composants, records → config et votes → posts; tous les sites ont
ensuite `deleted_at` renseigné. Avant teardown, les sept sites avaient **0 composant,
0 incident, 0 update, 0 config/record CMP, 0 post/vote feedback, 0 document, 0 type,
0 page et 0 média**. Les cinq sessions du compte synthétique E2E ont été révoquées
(**0 active**).

L'API a reçu un SIGTERM et s'est arrêtée proprement avant le cleanup SQL final; la
session ne révèle pas l'émetteur. PostgreSQL/Redis sont restés joignables pendant le
cleanup. La preview a été arrêtée et `podman compose -f compose.test.yaml -p
p62-status-consent-feedback down -v` a terminé avec **exit 0**. Aucun processus ni port
`3002`, `8081`, `5433`, `6380` ne restait actif. Aucun service de développement ou de
production n'a été touché; aucun `.env` n'a été chargé.

**P63 — Navigation depuis le launcher Studio (2026-12-14) :** la revue BrowserOS
pré-correction a établi trois retours incorrects vers `/studio/p63-launcher-route/entries`
avec H1 `Entrées` : clic launcher `Statistiques`, URL racine du site alors que `index.tsx`
redirige vers `dashboard`, et deep link `/plugin/p63-test-slot`. Le correctif FE intégré
a été contrôlé par une spec Playwright dédiée; elle garde la couverture runtime
représentative pour analytics/commerce. La boucle `allRoutes` couvre 82 destinations,
dont les 54 précédemment déclarées `href: null`; la garde structurelle vérifie aussi
explicitement l'entrée Tabs `index` et sa redirection vers `dashboard`, ainsi que
`plugin/[name]`. La spec Playwright vérifie les chemins directs racine et plugin.

La spec `e2e/specs/p63-studio-launcher-href-null.spec.ts` authentifie un utilisateur
E2E, utilise un site isolé, puis vérifie la redirection racine vers `/dashboard` et le
H1 `Tableau de bord`; pour chaque résultat exact `Statistiques · Studio` et
`Commerce · Studio`, elle vérifie l'URL de destination, le H1 attendu et l'absence du
H1 accessible `Entrées`. Le deep link plugin vérifie l'URL, le shell `Extension` et
l'état visible `Slot introuvable`.

Le replay final passe **2/2** en **8,5 s**, un worker et sous le verrou commun : le test
launcher (racine + analytics + commerce) en **5,0 s**, et le test plugin en **2,2 s**.
Avec le compte E2E valide, le premier parcours a révélé un locator h1 non unique : Expo
Router gardait le dashboard monté avec l'écran analytics. Le locator est maintenant
scopé au H1 exact attendu, l'URL restant vérifiée; aucune attente d'interaction n'a été
retirée. Les tentatives précédentes avaient été bloquées d'abord par l'absence de
`CMS_BOOTSTRAP_ADMIN_TOKEN` sur l'API, puis par un compte BrowserOS différent du compte
synthétique E2E. L'API isolée a été configurée et le compte BrowserOS nettoyé avant le
replay vert; ces échecs d'amorçage ne signalaient pas de défaut de navigation produit.

La commande utilise le binaire Playwright direct, `--workers=1`, le verrou partagé et
les variables E2E explicites pour API `127.0.0.1:3002`, preview `127.0.0.1:8081` et
PostgreSQL `127.0.0.1:5433`, sans `.env`. Après les tests, les **6 sites** `sitegu-e2e-*`
créés par les tentatives sont soft-deleted; chacun a **0 document, 0 type et 0 média**.
Le site manuel `p63-browseros-review` n'avait aucun enfant lié à son `site_id`;
DELETE API a répondu 200, puis GET a confirmé 404. Le compte E2E avait 6 sessions et
aucun membre; ses sessions et le compte ont été supprimés par UUID exact. Avant
teardown, sites actifs=0, utilisateurs actifs=0, sessions actives=0, membres actifs=0.

La revue exploratoire BrowserOS finale a réutilisé la page 4 à
`http://127.0.0.1:8081`, connectée avec le compte E2E. `/studio/<slug>` a redirigé vers
`/dashboard` avec le H1 `Tableau de bord`. Les résultats launcher exacts `Statistiques ·
Studio` et `Commerce · Studio` ont ouvert respectivement `/analytics` et `/commerce`;
les indicateurs analytics et les onglets Produits, Commandes, Paniers abandonnés et
Cartes cadeaux avec leurs formulaires étaient visibles. Le shell ne montrait pas de
barre d'onglets en bas.

Sur `/plugins`, l'interface affichait `Aucun plugin actif`; aucun CTA de slot dynamique
n'était disponible. Le deep link `/plugin/p63-test-slot` a montré l'écran explicite
`Extension` / `Slot introuvable` sans retomber sur Entrées; ce cas est aussi couvert par
Playwright. Revue BrowserOS manuelle : **PASS** pour les routes et états observés; la
navigation vers un slot actif reste non vérifiée faute de plugin installé. Les volumes
PostgreSQL/Redis de la stack P63 seront retirés par l'orchestrateur au teardown isolé.

**P64 — Gestion et isolation des redirections (2026-12-14) :** la baseline AS-IS de la
spec 87 passe ses mutations API puis échoue **0/1 en 6,2 s** au rendu UI : la route
`/studio/redirects-mxnpqn5w/redirects` redirige vers `/login`, `GET /api/v1/auth/session`
répond 200 `{authenticated:false,user:null}`, et le H1 observé est `Connexion Studio`.
Le helper appelait `registerFirstUser()` côté Node, sans ouvrir de session dans le
contexte navigateur. Le locator `/redirect/i` expire après 5 s; aucune console error ni
pageerror n'est visible. Le site exact a été soft-deleted et sa ligne SEO supprimée par
paire `(id,site_id)` avant teardown.

La baseline confondait deux produits : l'API SEO `/api/v1/admin/sites/:slug/redirects`
stocke `targetPath` dans `cms_redirects`; l'écran Studio `/studio/:slug/redirects`
utilise le gestionnaire CMS `/api/v1/admin/sites/:slug/cms-redirects`, avec
`targetUrl` dans `cms_redirect_rules`. Le resolver public CMS distinct est
`/api/v1/render/:slug/resolve-redirect`. Le parcours automatisé authentifie le
navigateur, ouvre le launcher par son bouton accessible `Search Studio features`,
sélectionne `Redirections · Studio`, crée une règle CMS, relit son état `active` par GET
API, puis vérifie le 301 et l'en-tête Location du resolver public. Le replay Playwright
a envoyé `Control+k`, mais le dialog ne s'est pas ouvert; le snapshot prouvait que
Dashboard et le bouton launcher étaient visibles. Le test utilise donc le clic accessible.
BrowserOS a bien ouvert le launcher au raccourci `Ctrl+K`.

Le test de sécurité reproduit le défaut SEO avant le correctif : avec un token
`site:write` explicitement limité à `siteA.id`, deux redirections sont créées sur B.
PATCH de l'ID B via l'URL A répond **200** et change sa cible de `/p64-original` à
`/p64-stolen`; DELETE de l'autre ID B via A répond **200** et enlève la ligne de la
liste B. Les réponses et l'état B sont attachés à la trace sans inclure le token. Le
cleanup a révoqué ce token, supprimé les deux lignes, vérifié la liste SEO B vide, puis
soft-deleted les deux sites. La DB confirme 0 règle SEO/CMS résiduelle et 0 token scoped
actif. Le backend a intégré le garde d'appartenance tenant (`5617183`, merge `613929c`).
Le replay final exige **404** pour PATCH et DELETE via le tenant A; les deux lignes du
tenant B conservent leurs cibles et leur présence.

BrowserOS a réutilisé la page 4 à `http://127.0.0.1:8081` : login, dashboard,
`Ctrl+K`, résultat accessible `Redirections · Studio`, formulaire source/destination et
ligne `/p64-old → https://example.test/p64-new · 301` visibles. La sidebar ne liste pas
la page, mais la palette la rend accessible. Le clic de référence BrowserOS sur
`Créer une redirection` n'a pas déclenché la mutation; `click_at` natif a créé la ligne.
La revue n'a pas appelé le resolver HTTP; le replay automatisé l'a vérifié. Au nettoyage,
la règle CMS exacte a été supprimée, la liste CMS était vide, DELETE site a répondu 200
et GET site 404.

Le replay Playwright final de `e2e/specs/87-redirects-manager.spec.ts` passe **2/2** en
**7,1 s**, un worker, sous le verrou commun : isolation SEO **0,422 s**, création CMS et
resolver **3,7 s**. Les tests utilisent le binaire direct, les variables E2E explicites
et aucun `.env`. Le resolver répond 301 avec `Location: https://example.test/p64-new`.
Après exécution, les 11 sites E2E P64 sont soft-deleted; tous ont 0 règle SEO et 0 règle
CMS. Le site BrowserOS est aussi soft-deleted avec ses règles nettoyées. La DB confirme
0 token P64 actif; les comptes révoqués historiques restent révoqués. Au contrôle final
de la DB isolée : **13 sites**, **0 actif**, **0 `cms_redirects`**, **0 `cms_redirect_rules`**;
4 tokens, tous révoqués. Le seul utilisateur synthétique `e2e@realstack.test` est marqué
`DELETED`; ses 5 sessions sont inactives.

**P70 — Préflight et isolation de production (2026-12-15) :** les tests ciblés du
préflight, du wrapper Compose, des bindings, des volumes, des exclusions Docker et des
routes Caddy passent **72/72**, 0 échec, 0 skip, en 43,98 s. Le premier passage
était à 68/72 : le moteur fictif utilisait CommonJS dans un contexte ESM et le test
supposait que Podman Compose affichait le nom du projet dans `config`. Le moteur de
test utilise désormais ESM; le nom fixe est vérifié dans les arguments du wrapper.

Le préflight est testé avec des valeurs synthétiques : hôte DNS, origines HTTPS,
configuration e-mail, secrets, URL PostgreSQL et rejet des valeurs invalides. Le
wrapper utilise un fichier explicite et un faux moteur pour `check`, `up`, `build`,
`down` et `ps` : refus avant appel en cas d’erreur, absence de secrets dans les sorties,
projet `realstackcms-prod` et fichiers Compose explicites. Aucun `up` réel n’est lancé
par cette suite. La configuration effective Podman Compose 1.6 est analysée en mémoire
sans afficher son contenu : ports de développement en boucle locale, données de
production sans port hôte, images et volumes de production séparés, montages des
données sous `CMS_PROD_DATA_DIR`. Les tags `!reset` et `!override` demandent Docker
Compose 2.24.4 ou plus récent. La vérification Caddy de cette suite est statique :
hôte administrateur configuré, demande TLS interne et absence de proxy public des
routes internes et métriques. Les tests frontend ciblés ont aussi passé **19/19**.
Le build du snapshot Compose isolé a terminé avec le code **0**. Les quatre images
frontend, backend, harvester et PostgreSQL ont été construites après un préflight
synthétique réussi. Les quatre tags QA uniques et le snapshot ont été retirés après
validation. Aucun `up` n’a été exécuté et aucun déploiement n’a été validé.

**P71 — Sécurité du cycle de vie des comptes (2026-12-15) :** les tests Hono couvrent
le jeton d’amorçage obligatoire en production, son absence ou sa faiblesse, la course
entre deux inscriptions, l’invitation liée à son destinataire et son usage unique.
Le reset répond de façon identique pour une adresse connue ou inconnue, refuse les
jetons expirés et révoque les sessions après une consommation concurrente. La limite
par compte est vérifiée avec trois adresses IP distinctes et une casse d’e-mail variable.
OIDC est refusé en production. Le transport e-mail vérifie la signature HMAC du corps
et de l’horodatage, l’adresse épinglée, le refus des redirections, des cibles privées
et de HTTP en production. Les requêtes HTTPS sont simulées, sans envoi externe.

La fixture PostgreSQL isolée a vérifié les courses sur l’amorçage, l’invitation et
le reset, ainsi que le DTO de profil sans hash et la révocation des sessions. Le run
sous verrou avec les régressions auth et préflight a donné **92/92 PASS**, 0 skip,
43,26 s. Un replay ciblé après ajout des cas d’amorçage faible et de lien d’invitation
a donné **10/10 PASS**. Typecheck strict et garde de 100 lignes réussis sur 2 348
fichiers. Les compteurs PostgreSQL utilisateurs, sessions, invitations et membres
étaient tous à zéro après nettoyage. La stack `p71-auth-security` a été arrêtée avec
`down -v` et les ports 5433 et 6380 étaient libres.

La revue BrowserOS a réutilisé la page 4 sur `http://127.0.0.1:8081`. La création de
l’admin avec jeton a ouvert Studio, puis la demande de reset a affiché la confirmation
générique. Un relais QA a capturé le lien HTTPS avec fragment et adapté son origine
locale pour la revue. Le fragment a été effacé, le nouveau mot de passe a permis la
connexion à Studio et la déconnexion a abouti. Un clic de référence BrowserOS est
resté sans effet et le clic natif sur la coordonnée visible a fonctionné. Avant
destruction du tmpfs de revue, la base contenait 1 utilisateur, 2 sessions dont 0 active
et 0 jeton de reset. Les services de revue et leur répertoire ont été arrêtés et retirés.

Le test webhook vérifie aussi le callback DNS avec `all: true`, qui retourne la liste
des adresses validées attendue par Node lors de la sélection de famille d’adresses.
Le callback sans `all` conserve le résultat scalaire. Après la correction du transport
partagé, le replay ciblé a donné **80/80 PASS**, 0 skip, en 21,32 s, sans service lancé.
La commande exécutée sous le verrou commun était

```sh
env EXPO_NO_DOTENV=1 node scripts/with-test-lock.mjs -- ./node_modules/.bin/tsx --test --test-concurrency=1 backend/tests/auth-security-p71-webhook.test.ts backend/tests/auth-public-routes.test.ts backend/tests/cms-auth-users.test.ts backend/tests/prod-preflight*.test.ts backend/tests/email-studio.test.ts
```

**P72 — Contrôles de publication et essai de reprise (2026-12-15) :** les tests
Hono vérifient le refus des sites brouillon ou archivés, du rendu de release sans
jeton, des releases d’un autre site et des documents brouillons dans une vue publique.
Ils vérifient aussi le refus des lectures et mutations sociales pour un site brouillon
et le refus du secret de développement pour les liens Expo en production. Les
fixtures SSR et release explicitent désormais le statut publié du site.

Sous le verrou commun, les suites render/SSR/releases/social ont donné **19/19 PASS**,
0 skip, en 21,88 s. La suite Expo a donné **7/7 PASS**, 0 skip, en 5,75 s.
Les commandes utilisent `tsx --test --test-concurrency=1` via
`node scripts/with-test-lock.mjs --` sur les fichiers concernés.

Le guide AI a été condensé de 10 042 à 7 606 octets en conservant ses sections
et contrats. Les fixtures SVG et sourceMap ont été adaptées aux nouveaux contrôles.
Le test du modèle Compose utilise `podman-compose config` ou `docker compose config`
avec un délai maximal de 15 secondes, sans démarrer de service. Le replay ciblé
AI, SVG, sourceMap, guide social et Compose donne **13/13 PASS**, 0 skip.
Une régression du guide OpenAPI et un délai trop court du moteur factice sous charge
ont été corrigés. Les tests OpenAPI et du guide passent ensuite **5/5**.

Le build complet backend, export Expo et harvester a réussi. Les intégrations sur
PostgreSQL, Redis et BullMQ isolés donnent **3/3** pour PostgreSQL, **1/1** pour Redis,
**5/5** pour QA, rétention et BullMQ, puis **2/2** pour harvester et PostGIS.
Le shell local ne peut pas créer un espace de noms Podman rootless
(`NoNewPrivs=1`, `newuidmap` en `EPERM`). Le smoke Compose a été exécuté avec le
socket Podman utilisateur existant et des noms, données et ports QA distincts.
Les six services étaient sains. HTTPS local via Caddy, frontend, amorçage,
connexion, publication, upload média, refus des accès privés et brouillons,
puis déconnexion ont été vérifiés.

La sauvegarde réelle a arrêté puis redémarré les écrivains. Le premier essai de
restauration sur une cible neuve a révélé l’absence du volume média avant le
démarrage des services applicatifs. Le correctif autorise ce seul volume absent
en restauration, vérifie le répertoire canonique et sa vacuité avant copie, et
contrôle strictement les volumes présents. Les trois tests ciblés passent.
La restauration Compose sur PostgreSQL neuf avec Redis vide a réussi. La cible
restaurée a validé readiness, connexion, page publiée, SHA-256 du média, 93
migrations et les extensions PostGIS et vector. Les comptes, sites et médias
correspondaient à la source. S3 reste hors périmètre des scripts de sauvegarde
locale, comme indiqué dans la procédure d’exploitation.

BrowserOS a réutilisé la page 4 à
`http://127.0.0.1:8081/studio/p72-review/tickets`. Après correction du thème,
la capture en mode sombre montrait des champs lisibles. L’envoi a affiché
« Réponse envoyée », le changement de statut a affiché « Statut mis à jour : resolved »
et la déconnexion a ramené à la connexion Studio. La fixture et les services de
revue étaient synthétiques et isolés. Aucun déploiement de production n’a été réalisé.

La CI locale complète a réussi avec `EXPO_NO_DOTENV=1 npm run ci:local` (code 0).
Le backend compte 562 tests réussis sur 570, dont 8 intégrations ignorées dans ce
run. Harvester compte 40 réussites sur 42, dont 2 intégrations ignorées. Les
intégrations PostgreSQL, Redis et harvester ont été exécutées séparément comme
indiqué ci-dessus. Le frontend a réussi 150 fichiers sur 150 et 443 tests sur 443.
Les suites CLI et SDK ont chacune réussi 139 tests sur 139. Le lint compte
0 erreur et 55 avertissements existants. La garde de 100 lignes a réussi.

## 3. Roadmap du projet

Les jalons, priorités et statuts du projet sont maintenus dans la [roadmap canonique](../ROADMAP.md). Ce document conserve les résultats et l’historique des validations; il ne duplique pas la liste des chantiers.

## 4. Points d'attention opérationnels
- **iOS sous Linux :** simulateur macOS requis → utiliser `eas build --platform ios`.
- **SELinux :** toujours ajouter `:z` (ou `:ro,z`) sur tout nouveau bind mount.
- **Podman rootless :** `data/postgres` et `data/redis` appartiennent à l'UID mappé → manipuler avec `podman unshare`, jamais `sudo chown`.
- **Schéma partagé :** modifier uniquement `backend/src/db/schema.ts` + migration SQL (harvester monte `:ro,z`).
