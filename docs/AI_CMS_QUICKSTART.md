# AI CMS Quickstart — Instagram par API

Ce parcours crée un site social, publie trois posts pour deux auteurs et vérifie le flux public.
Le token agent reste limité au site créé et n’est jamais envoyé au navigateur.

## 1. Créer le site et un token limité

Le credential bootstrap/session (`tokens:manage`) crée un token `site:write` à durée
courte. Il sert uniquement à créer le site, puis est révoqué. Il ne valide pas les appels
de l’agent. Le compte Studio `P10_ADMIN_EMAIL` / `P10_ADMIN_PASSWORD` est une session
distincte utilisée uniquement pour se connecter à Studio après le seed HTTP.

```http
POST /api/v1/admin/tokens
Authorization: Bearer <TOKEN_MANAGER>
Content-Type: application/json

{"name":"site bootstrap","actorKind":"service","scopes":["site:write"],"expiresAt":"<UTC now plus five minutes, ISO-8601>"}
```

```http
POST /api/v1/admin/sites
Authorization: Bearer <SITE_WRITE_TOKEN>
Content-Type: application/json

{"slug":"community-photo","name":"Community photo","defaultLocale":"fr","locales":["fr"],"status":"published"}
```

Créer le site avec la valeur `token` renvoyée une seule fois, puis révoquer son ID avec
`DELETE /api/v1/admin/tokens/<tokenId>` à l’aide du credential de gestion. Créer ensuite
un token agent avec `allowedSiteIds: [<siteId>]` et uniquement les scopes utilisés ici :
`blueprint:apply`, `schema:read`, `media:read`, `media:write`, `content:read`,
`content:write`, `content:publish`. `site:read` et `ai:read` ne sont pas requis par ce
parcours. Le token de bootstrap sert à créer/révoquer des tokens et au cleanup, jamais à
prouver une autorisation agent.

Le smoke `p52-token-bootstrap-smoke.spec.ts` est une vérification distincte des scopes
minimaux du parcours complet : son agent temporaire utilise `ai:read` et
`blueprint:apply` pour tester capabilities, snapshots et refus intersite; il n’est pas le
token utilisé pour publier la démo Instagram.

```http
DELETE /api/v1/admin/tokens/<tokenId>
Authorization: Bearer <TOKEN_MANAGER>
```

Après révocation, une tentative `POST /api/v1/admin/sites` avec l’ancien token doit
retourner `401`. Cela prouve uniquement sa révocation; utiliser le token agent limité au
site pour les opérations de seed qui suivent.

```http
POST /api/v1/admin/tokens
Authorization: Bearer <TOKEN_MANAGER>
Content-Type: application/json

{"name":"community-photo agent","actorKind":"service","scopes":["blueprint:apply","schema:read","media:read","media:write","content:read","content:write","content:publish"],"allowedSiteIds":["<siteId>"],"expiresAt":"<UTC expiry, ISO-8601>"}
```

## 2. Appliquer le macro social une fois

```http
POST /api/v1/ai/blueprint/macro
Authorization: Bearer <SITE_SCOPED_AGENT_TOKEN>
Content-Type: application/json
Idempotency-Key: community-photo-<run-id>

{"site":{"slug":"community-photo","name":"Community photo"},"recipes":["social-community"]}
```

Le macro applique le schéma `post`/`comment`, la taxonomie `topics`, les formulaires,
la vue et les pages d’accueil/détail de la recette. Ne réapplique pas la recette depuis
Studio. Rejouer le même `Idempotency-Key` après un timeout évite une seconde application.
Vérifier le schéma par `GET /api/v1/admin/sites/community-photo/entity-types`.

## 3. Importer une image et publier un post

Envoyer le fichier en multipart à `POST /api/v1/cms/community-photo/media` avec les
champs `file` et `alt`. Ce modèle de commande garde le token hors de la ligne affichée :

```sh
curl --fail-with-body --request POST "${API_BASE}/api/v1/cms/${SITE_SLUG}/media" \
  --header "Authorization: Bearer ${P52_AGENT_TOKEN}" \
  --form "file=@./photo.png" --form "alt=Photo du quartier"
```

Conserver l’`id` renvoyé comme `mediaId`, puis vérifier l’asset avec
`GET /api/v1/cms/community-photo/media/<mediaId>`.

```http
POST /api/v1/cms/community-photo/post
Authorization: Bearer <SITE_SCOPED_AGENT_TOKEN>
Content-Type: application/json

{"slug":"photo-intro","status":"draft","data":{"title":"Photo du quartier","body":"Notre atelier de samedi.","author":"auteur-photo","media":"<mediaId>"}}
```

Publier avec `POST /api/v1/cms/community-photo/post/<postId>/publish` et `{}`. Vérifier
le document par `GET /api/v1/cms/community-photo/post?status=published`.
Pour éprouver le flux personnalisé, créer les trois posts comme brouillons avant de les
publier : le post photo, un texte avec `data.author="auteur-photo"`, puis un texte avec
`data.author="auteur-non-suivi"`. Les `createdAt` doivent différer. Publier ensuite le
texte suivi, le texte non suivi, puis la photo, en espaçant les appels. Cela rend l’ordre
de création différent de l’ordre de publication et éprouve le tri `publishedAt`.

## 4. Inscrire des membres et tester les interactions

Créer les deux auteurs (`auteur-photo` et `auteur-non-suivi`) et le visiteur par
`POST /api/v1/public/community-photo/auth/register` avec `email`, `username` et
`password`. Le parcours Playwright connecte le visiteur dans
l’interface `/s/community-photo/compte`; pour un client HTTP, `POST
/api/v1/public/community-photo/auth/login` fournit le JWT à envoyer comme bearer pour :

- `POST` puis `DELETE /api/v1/public/community-photo/social/posts/post/<postId>/like`;
- `POST /api/v1/public/community-photo/social/posts/post/<postId>/comments` avec
  `{"body":"..."}`. Le commentaire est en attente jusqu’à modération;
- `POST` puis `DELETE /api/v1/public/community-photo/social/profiles/<handle>/follow`.

Après le login et le `POST .../profiles/<handle>/follow`, appeler
`GET /api/v1/public/community-photo/social/following/post` avec
`Authorization: Bearer <VISITOR_JWT>`. Le JWT doit appartenir à ce site; sans JWT ou avec
une session expirée, l’API répond `401 AUTH_REQUIRED`. La réponse `items` contient les
posts publiés dont `data.author` correspond à un compte confirmé suivi, triés par
`publishedAt` décroissant; `createdAt` ne sert de repli qu’aux anciens documents sans
date de publication. Après unfollow, les posts de cet auteur disparaissent du résultat.

## 5. Vérifier le site public et modérer dans Studio

Dans le navigateur, ouvrir `/s/community-photo`, suivre la carte vers
`/s/community-photo/posts/photo-intro`, puis vérifier l’image dans le détail et le profil
`/s/community-photo/membre/<handle>`. « Pour vous » garde le flux général; « Abonnements »
requiert le login et montre seulement les posts des auteurs suivis, du plus récent au plus
ancien. Le parcours vérifie ce contenu après reload et son retrait après unfollow. Les
likes et le suivi doivent survivre à un rechargement. `/studio/community-photo/end-users`
doit montrer exactement les trois comptes de cette exécution;
`/studio/community-photo/social` permet d’approuver un commentaire et d’en rejeter un
autre. Après rechargement du détail, le commentaire approuvé
est visible et celui rejeté ne l’est pas.

Pour nettoyer la démo, créer un autre token temporaire lié au seul `siteId` créé, avec les
scopes exacts : `site:write`, `content:write`, `media:write`. `site:write` est requis pour
supprimer les comptes et n’est pas inclus dans le token agent. Le token manager/bootstrap
reste séparé et ne sert qu’à créer et révoquer ce token cleanup.

```http
POST /api/v1/admin/tokens
Authorization: Bearer <TOKEN_MANAGER>
Content-Type: application/json

{"name":"community-photo cleanup","actorKind":"service","scopes":["site:write","content:write","media:write"],"allowedSiteIds":["<siteId>"],"expiresAt":"<UTC expiry, ISO-8601>"}
```

Avec ce token, supprimer les trois seuls comptes créés par
`DELETE /api/v1/admin/sites/community-photo/end-users/<userId>`, le post par
`DELETE /api/v1/cms/community-photo/post/<postId>` (répéter pour chacun des trois posts), le média par
`DELETE /api/v1/cms/community-photo/media/<mediaId>`, puis le site par
`DELETE /api/v1/admin/sites/community-photo`. Chaque suppression doit répondre `200`.
Révoquer enfin le token cleanup puis vérifier qu’une nouvelle requête authentifiée avec
lui reçoit `401`. En cas d’échec, exécuter ce cleanup dans `finally`; en démonstration
réussie, `P52_RETAIN_DEMO=1` conserve le site et ses données. Utiliser un slug synthétique
unique et ne supprimer que les IDs créés par ce parcours. Ne jamais inscrire tokens,
credentials ou bodies de réponse dans les logs.

Le choix vérifié « Abonnements » reprend uniquement le principe du fil chronologique des
comptes suivis décrit par [Meta](https://about.fb.com/news/2022/03/two-new-ways-to-control-your-instagram-feed/).
Ce parcours ne revendique pas Stories, Reels, messages directs ni classement algorithmique.
