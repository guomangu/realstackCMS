# 07 — État d'Avancement, Tests & Roadmap
> **Chapitre 7** | **Statut :** Vivant (à mettre à jour en fin de session) | **Maj :** 2026-12-12
> **Env. de référence :** Fedora 44 (Ultramarine) — Podman 5.8+, podman-compose 1.6+, Node 22+
> **Dernier `npm run ci:local` complet (2026-12-11, avant l’assertion UID du jalon P4) :** réussi sur Node `v22.23.4` : scripts Bash et typechecks OK; Backend `366/366` (74 suites), Harvester `34/34` (13 suites), Frontend `307/307` (118 fichiers, lint 0 erreur et 56 avertissements), CLI `138/138` (25 suites), Expo SDUI `139/139` (26 suites). L’intégration PostgreSQL a été ignorée faute de `DATABASE_URL`; les E2E Playwright n’ont pas été exécutés.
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
| Backend (unitaires, mémoire) | `npm test --workspace backend` | **381/381 tests**, 74 suites; l’intégration PostgreSQL est ignorée sans `DATABASE_URL` |
| Harvester | `npm test --workspace harvester` | **39 réussis / 41 découverts**, 2 intégrations ignorées faute de `DATABASE_URL`/`REDIS_URL` |
| Frontend | `npm test --workspace frontend` | Dernier run complet documenté : Vitest **327/327 tests**, 125 fichiers (avant les changements finaux P11). Les ciblés P11 passent : interactions **23/23** sur 5 fichiers, routes **5/5**, profil auteur **3/3**. Le lint documenté reste à 0 erreur et 56 avertissements. |
| Stockage hors ligne P5 (ciblé) | Vitest sur adaptateur, file, cache, déconnexion et politique `useCmsQuery` | **26/26 tests**, 7 fichiers : CRUD natif simulé, round-trip après recréation, localStorage Web, reprise de file, erreurs d’écriture, cache public persistant, réponses Studio mémoire seule et purge du cache à la déconnexion (y compris AsyncStorage natif simulé). |
| Export Web Expo | `npm run build --workspace frontend` | Réussi après P11 : **99 bundles, 94 routes statiques** exportées |
| CLI | `npm run test:cli` | **138/138 tests**, 25 suites |
| SDK Expo | `npm run test:sdui` | **139/139 tests**, 26 suites |
| Agrégateur npm des workspaces | `npm test` | **Exit 0** le 2026-12-12; lance les tests backend, frontend et harvester. Les comptes détaillés sont dans les lignes ci-dessus. |
| Verrou partagé des tests | `npm test` racine, `npm test --workspace <workspace>`, `npm run test:integration`, `npm run ci:local`, `npm run test:e2e` | `scripts/with-test-lock.mjs` verrouille le répertoire Git commun (`.git/codex-test.lock`) pour tous les worktrees. Les sous-commandes héritent un jeton et réutilisent le verrou du parent; les lancements concurrents attendent. Un probe de deux processus indépendants a journalisé `A enter → A leave → B enter → B leave` (deux exit `0`, aucune section critique chevauchée). Vitest garde `maxWorkers=1`. |
| CI locale complète (dernier run avant P4) | `npm run ci:local` (`scripts/ci-local.sh`) | Réussie avec backend `366/366`; aucun rerun complet de `ci:local` après l’assertion UID P4. Exécute `npm ci`, bash -n, typechecks, suites unitaires, lint, CLI et SDUI. Les comptes ci-dessus ne s’additionnent pas avec les couvertures spécialisées (MCP, presets IA, Canvas) déjà incluses dans ces suites. |

**P13 (2026-12-12) :** la suite backend sans argument découvre **381/381 tests sur 74 suites**. La syntaxe ciblée par nom et fichier est documentée dans [`backend/README.md`](../backend/README.md).

**Garde des 100 lignes (2026-12-12) :** `npm run check:line-count` contrôle les fichiers source/test prévus. `npm run ci:local` l'exécute au début, après `bash -n` et avant `npm ci`. La CI GitHub l'exécute dans le job `backend-unit` sur push et pull request; aucune exécution GitHub Actions n'est revendiquée pour cette mise à jour documentaire.

### Vérifications nécessitant des services ou un navigateur

| Suite | Commande / environnement | État au 2026-12-12 |
| :--- | :--- | :--- |
| Backend (intégration PostgreSQL) | `podman compose -f compose.test.yaml up -d`, puis `DATABASE_URL=postgres://postgres:postgres_password@localhost:5433/universal_test REDIS_URL=redis://localhost:6380 npm run test:integration` | Le fichier définit 2 tests d’intégration (migrations, filtres, relations et domaine); **ignorés lors du run local** faute de `DATABASE_URL`. Requiert PostgreSQL avec PostGIS/pgvector et Redis. |
| E2E Playwright | CI `.github/workflows/ci.yml`, ou tests ciblés après démarrage de PostgreSQL/PostGIS, Redis, backend, frontend statique et Chromium | P10 : **1/1 passé en 9,3 s** (import, publication, photo détail/profil, cleanup UI). P11 : **1/1 passé en 12,0 s** sur `localhost:8080` (interactions persistantes, modération et cleanup UI). P12 : `E2E_BASE_URL=http://localhost:8080 npm run test:e2e -- e2e/specs/p12-studio-instagram-site.spec.ts` **1/1 en 15,7 s** (création, photo, modération, profil, interactions et cleanup UI). La suite E2E complète n’a pas été relancée. |
| Stockage natif Expo | Build de l’app SDK 57 sur Android/iOS, fermer puis rouvrir l’app et rejouer la file hors ligne | **Non exécuté sur appareil réel**; les tests utilisent une simulation AsyncStorage. La persistance après arrêt du processus doit encore être confirmée sur un binaire natif. |
| Revue exploratoire BrowserOS | BrowserOS Neo sur `localhost:8080` | P10 : import via UI, brouillon/publication, édition du topic; image visible sur détail/profil, mais pas sur le flux avec l’ancien arbre Canvas. P11 : parcours social complet réussi dans le même onglet local; interactions et modération persistantes, puis cleanup Studio. P12 : **PASSÉE** dans le même onglet local; import/association photo et affichage flux/détail/profil après reload, like/unlike, follow/unfollow, pending invisible, CTA vers modération, approbation publique/rejet privé après reload, cleanup QA et `social-community-1` intact. |

**Décision P5 (2026-12-11) :** le natif utilise `@react-native-async-storage/async-storage` `~2.2.0` (licence MIT, compatible avec React Native ≥0.65); le Web garde `localStorage`. Expo SQLite SDK 57 confirme la persistance après redémarrage, mais sa base relationnelle ajouterait une couche inutile à ces clés/valeurs. AsyncStorage n’est pas chiffré : le cache public des pages reste durable, les réponses privées de `useCmsQuery` restent en mémoire, et le cache est purgé à la déconnexion. La file générique hors ligne n’a pas encore de consommateur dans l’app; ne jamais y placer jetons, mots de passe ou données dont la conservation locale n’est pas prévue. Sources : [documentation Expo SQLite SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/) et [licence AsyncStorage](https://github.com/react-native-async-storage/async-storage/blob/main/LICENSE). `npx expo install --check` ne signale pas AsyncStorage, mais retourne 1 à cause de l’écart préexistant React Native `0.86.2` / `0.86.3`.

Sur l’hôte de validation, Podman rootless `5.8.11`, `podman-compose` `1.6.0` et Chromium Playwright sont disponibles; `docker`, `pg_isready` et `psql` ne sont pas installés. Les anciens comptes des cycles datés du 6–7 décembre restent un historique, pas l’état courant.
## 3. Chantiers prioritaires (`[SPEC]` → `[IMPL]`)
> **Livré (2026-11-30) :** CMS multi-sites complet (phases 0–7) — voir `docs/09..11`.
> **Livré (2026-12-01) :** chantiers 2–9 + transverse de la spécification d'amélioration — domaines/TLS, webhooks signés, SDK+preview SSE, hub Expo, auth utilisateurs/RBAC fin, DAM, i18n, collaboration, CI intégration PG. Voir `docs/12`.
> **Livré (2026-12-01) :** CI 100 % verte (e2e 6/6, run `46540549544`) + `start.sh` v2 (git pull auto, ports dynamiques, services détachés `restart: always`, `./stop.sh`) + `npm run ci:local` + artifacts e2e en CI (node 24).
> **Prêt pour la production (2026-12-01) :** `npm run ci:local` 100 % verte, lint 0 warning, typecheck OK, 52 tests frontend + 136 backend ; profil `compose.prod.yaml` documenté dans le README (Caddy durci `Caddyfile.prod` : HSTS + en-têtes + TLS à la demande, images construites sans montage du code, `NODE_ENV=production`) ; sauvegarde/restauration DB documentées (`database/README.md`) ; checklist de mise en production ajoutée au README.
1. **Adaptateurs réels :** implémenter SIRENE, Open Data SNCF ou OSM Overpass ; garder `HARVESTER_ENABLE_EXAMPLE=0`.
2. **Hydratation enfants & optimisations API :** `entity_relations`, `provider_sync_state`, indicateurs `complete`/`partial`/`stale`.
3. **Frontend SPA complet & Offline :** groupe `(tabs)`, `entity/[type]/[slug]`, cache persistant `AsyncStorage`, file de mutations hors-ligne, SEO (OG, JSON-LD).
4. **Studio visuel :** FAIT (lot 4.1, aperçu live + click-to-edit `data-rs-source`) ; l’exception historique `animated-icon*.tsx` >100 lignes est close (68 et 66 lignes). Les 3 warnings « unused vars » sont corrigés (`mobile.tsx`, `plugins.tsx`, `richtext-editor.tsx`).
5. **Tests bout-en-bout & UX :** intégration réelle API → Redis → Harvester → PostGIS, vérif rootless `/etc/subuid`, tests rendu/a11y à 200 % de zoom.
## 4. Points d'attention opérationnels
- **iOS sous Linux :** simulateur macOS requis → utiliser `eas build --platform ios`.
- **SELinux :** toujours ajouter `:z` (ou `:ro,z`) sur tout nouveau bind mount.
- **Podman rootless :** `data/postgres` et `data/redis` appartiennent à l'UID mappé → manipuler avec `podman unshare`, jamais `sudo chown`.
- **Schéma partagé :** modifier uniquement `backend/src/db/schema.ts` + migration SQL (harvester monte `:ro,z`).
