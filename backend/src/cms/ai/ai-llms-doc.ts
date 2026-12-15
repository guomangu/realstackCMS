/** Compact operator guide intended for llms.txt consumers. */
export function generateLlmsDoc(): string {
  return `# Realstack CMS — AI control guide

## Operating rules
Use HTTPS JSON and least-privilege bearer tokens. Keep credentials out of blueprints. Read capabilities, dry-run, then apply with a unique idempotency key. Repeated keys replay results. Fix validation errors before retrying. Writes are site-scoped.

## Control API
- \`GET /api/v1/ai/capabilities?siteSlug=SLUG\`: field types, widgets, operators, limits and active sites.
- \`POST /api/v1/ai/blueprint\`: canonical request: \`{dryRun, idempotencyKey, strategy, blueprint}\`; requires \`blueprint:apply\`.
- \`POST /api/v1/ai/blueprint/macro\`: accepts canonical or compact specs, expands defaults/aliases and recipes, then applies the validated blueprint; requires \`blueprint:apply\`.
- \`GET /api/v1/ai/schema-pack\`: field types, supported recipes, canvas blocks and macro contract.
- \`GET /api/v1/ai/llms.txt\`: this guide.

## API-only provisioning and scopes
Register the first admin with the production bootstrap token at \`POST /api/v1/auth/register\`, authenticate, then create a \`tokens:manage\` token at \`POST /api/v1/admin/tokens\`. Create the site with \`site:write\` at \`POST /api/v1/admin/sites\`. Scope the automation token using \`allowedSiteIds: [canonicalSiteId]\`. Allowlist IDs differ from request slugs; restricted tokens cannot create sites.
Use \`ai:read\` for \`GET /api/v1/ai/capabilities?siteSlug=SLUG\` and \`/api/v1/ai/snapshots?siteSlug=SLUG\`, \`blueprint:apply\` for macros, \`schema:write\` for entity types, \`media:write/read\` for media, and \`content:write/publish\` for documents. Routes: POST \`/api/v1/admin/sites/:siteSlug/entity-types\`, \`/api/v1/cms/:siteSlug/media\`, \`/api/v1/cms/:siteSlug/:entityUid\`, \`/api/v1/cms/:siteSlug/:entityUid/:id/publish\`. End-user admin list/create: GET/POST \`/api/v1/admin/sites/:siteSlug/end-users\` with \`site:read/write\`.

## Social community recipe
Apply \`POST /api/v1/ai/blueprint/macro\` with \`recipes: ["social-community"]\` and an idempotency key. It creates post/comment and story entities, forms, cards, views, a photo-first home timeline and detail tree with reactions/comments. Its \`VisualQueryList\` sorts posts by publishedAt descending. Story fields include \`media\`, \`owner-id\`, \`author\`, \`expires-at\`; it does not seed forum text or orphan comments. Stories are photo-only. \`siteVariables.recipeId\` selects the social shell. The home has an integrated publication composer using a CMS form. Publish photos and posts through site-scoped media/content APIs.

Public feeds: \`GET /api/v1/render/:siteSlug/social/feed\` and \`/authors/:handle\`. Register/login with POST to \`/api/v1/public/:siteSlug/auth/register\` or \`/auth/login\` for a site-bound JWT. Post state: GET \`/api/v1/public/:siteSlug/social/posts/:entityUid/:documentId\`; POST/DELETE its \`/like\`, GET/POST its \`/comments\`. Profiles: GET \`/api/v1/public/:siteSlug/social/profiles/:handle\`, POST/DELETE its \`/follow\`. GET \`/api/v1/public/:siteSlug/social/following/post\` requires visitor JWT and returns published posts ordered by publishedAt or createdAt.

### Photo Stories (visitor API)
Use \`Authorization: Bearer <jwt>\` for the same site. POST multipart \`file\` and optional \`caption\` (500 chars) to \`/api/v1/public/:siteSlug/social/stories\`. Verified JPEG, PNG, WebP and GIF are limited to 10 MiB. Legacy JSON \`{ "mediaId": "<same-site-media-uuid>", "caption": "optional" }\` clones the source.
The API sets owner from JWT and expires at 24 hours. Response: \`{story:{id,author,authorId,media,altText,caption?,createdAt,expiresAt,seenByMe,isOwn}}\`. Media is a signed URL; responses use \`Cache-Control: no-store\`. Shared CMS media may retain its public URL. A worker purges expired/deleted Story-only media and orphan uploads after 24-hour grace, subject to scan cadence and retries. Previously cached or copied data cannot be revoked.
GET the stories endpoint for active photos from self and followed accounts. POST /stories/:storyId/seen is idempotent and persisted per viewer; DELETE \`/:storyId\` removes only one's own Story. Unavailable, expired, unfollowed or non-owned stories return \`404 STORY_NOT_FOUND\`; invalid auth returns \`401 AUTH_REQUIRED\`.
Moderate via GET \`/api/v1/admin/sites/:siteSlug/social/comments\` and PATCH its \`/:id\` with \`site:write\`. This recipe does not implement video stories/highlights, Reels, direct messages or algorithmic ranking.

## Scoped MCP tools
Discovery: \`ai:read\`. \`cms_apply_blueprint\`: \`blueprint:apply\`; \`cms_query_documents\`: \`content:read\`; \`cms_mutate_document\`: \`content:write\` or \`content:publish\`. \`cms_patch_compact\` needs \`site:read\` for dryRun and \`blueprint:apply\` to apply. \`cms_preset_compile\` and \`cms_macro_blueprint\` compile with \`ai:read\`. Scoped tools require an allowed site slug.

## Compact macro format
Canonical keys are also accepted. Short keys: \`s\` site, \`e\` entities, \`f\` fields, \`p\` pages, \`ca\` cards, \`v\` views, \`nav\` navigation, \`tax\` taxonomies, \`regions\` canvas/global regions, \`d\` seed documents, \`r\` recipes/forms. Entity \`u\` is uid, \`n\` display name; field \`n\` name, \`t\` type, \`l\` label, \`r\` required. Defaults create a collection, string fields, localized site defaults, and published content. Use explicit canonical keys for advanced options. Pages need slug, path and title. Relations need targetEntityUid and cardinality. Seed relation references use \`$ref\` values.

## Field types
string, text, richtext, number, integer, boolean, date, datetime, email, url, slug, enum, media, geo_point, relation, json, computed, component, blocks, decimal, biginteger, time, password, color, taxonomy, matrix. Recipe IDs: social-community, wiki-knowledge, blog-carousel, directory-geo, catalog-vitrine. Use relationConfig for relations; unknown types fail validation.

## Canvas
Card templates require uid, entityUid, slots and layoutVariant. Slots: header, media, body, tags, metrics, children, actions. Bindings: field, computed, nested_card, action. Views require uid, entityUid, cardTemplateUid and displayMode (grid/list/map/table/kanban/carousel). Pages may be static, collection or entity_detail with blocks/tree. Limit nested cards to depth three. Widgets include title, subtitle, paragraph, richtext, tags, metrics, dates, image, avatar, gallery, mini_map, relation_chips, count_badge and action_link.

## One-shot example
\`\`\`json
{
  "dryRun": true,
  "blueprint": {
    "site": {"slug":"atelier","name":"Atelier","locales":["fr"]},
    "entityTypes": [{"uid":"article","displayName":"Article","singularName":"Article","pluralName":"Articles","fields":[{"name":"title","label":"Titre","fieldType":"string","required":true},{"name":"body","label":"Texte","fieldType":"richtext"}]}, {"uid":"topic","displayName":"Sujet","singularName":"Sujet","pluralName":"Sujets","fields":[{"name":"name","label":"Nom","fieldType":"string"}]}],
    "taxonomies": [{"uid":"topic","name":"Sujet"}],
    "pages": [{"slug":"home","path":"/","title":"Accueil","blocks":[{"type":"hero"}]}],
    "navigation": [{"label":"Accueil","path":"/"}],
    "cardTemplates": [{"uid":"article-card","name":"Article","entityUid":"article","slots":{"header":[{"id":"title","kind":"field","path":"title","widget":"title"}]}}],
    "views": [{"uid":"latest","name":"Derniers articles","entityUid":"article","cardTemplateUid":"article-card"}],
    "seedDocuments": [{"entityUid":"article","data":{"title":"Bonjour","body":"Bienvenue"}}]
  }
}
\`\`\`
Dry-run first. On success, send the same blueprint with dryRun false and a fresh idempotencyKey. Keep the payload minimal; omit defaults. Never claim an unsupported recipe, widget or endpoint. The schema-pack response is authoritative for the running deployment.
`
}
