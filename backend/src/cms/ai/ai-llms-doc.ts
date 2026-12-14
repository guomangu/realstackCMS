/** Compact operator guide intended for llms.txt consumers. */
export function generateLlmsDoc(): string {
  return `# Realstack CMS — AI control guide

## Operating rules
Use JSON over HTTPS. Authenticate with a bearer access token; never put credentials in a blueprint. Use a least-privilege CMS account and keep tokens private. Read capabilities before writing, validate with dryRun, then apply once with a unique idempotencyKey. A successful response contains applied, siteSlug, previewPath, summary and warnings. Repeating an idempotency key replays the prior result. Validation errors are actionable; fix them and retry with a new key. Writes are site-scoped: select the site slug and never assume identifiers from another site.

## Control API
- \`GET /api/v1/ai/capabilities?siteSlug=SLUG\`: field types, widgets, operators, limits and active sites.
- \`POST /api/v1/ai/blueprint\`: canonical request: \`{dryRun, idempotencyKey, strategy, blueprint}\`; requires \`blueprint:apply\`.
- \`POST /api/v1/ai/blueprint/macro\`: accepts canonical or compact specs, expands defaults/aliases and recipes, then applies the validated blueprint; requires \`blueprint:apply\`.
- \`GET /api/v1/ai/schema-pack\`: field types, supported recipes, canvas blocks and macro contract.
- \`GET /api/v1/ai/llms.txt\`: this guide.

## API-only provisioning and scopes
Register the first Studio administrator at \`POST /api/v1/auth/register\`, then authenticate and mint an initial token at \`POST /api/v1/admin/tokens\` with \`tokens:manage\`. Use that unrestricted setup token to create the first site with \`POST /api/v1/admin/sites\` (\`site:write\`). Create the automation token afterward with \`allowedSiteIds: [canonicalSiteId]\`; allowlists contain site IDs, while requests use site slugs. A restricted token must name its site on scoped MCP calls and cannot use global site creation.

For the scoped token, use \`GET /api/v1/ai/capabilities?siteSlug=SLUG\` and \`GET /api/v1/ai/snapshots?siteSlug=SLUG\` with \`ai:read\`. Apply a blueprint or macro with \`blueprint:apply\`; schema writes use \`schema:write\`, media upload uses \`media:write\`, media reads use \`media:read\`, document create/update/delete uses \`content:write\`, and publish uses \`content:publish\`. The canonical routes are \`POST /api/v1/admin/sites/:siteSlug/entity-types\`, \`POST /api/v1/cms/:siteSlug/media\`, \`POST /api/v1/cms/:siteSlug/:entityUid\`, and \`POST /api/v1/cms/:siteSlug/:entityUid/:id/publish\`. Studio end-user list/create use \`GET/POST /api/v1/admin/sites/:siteSlug/end-users\` with \`site:read/site:write\`.

## Social community recipe
Apply \`POST /api/v1/ai/blueprint/macro\` with \`recipes: ["social-community"]\` and an idempotency key. It creates post/comment entities and a story collection with required \`media\`, \`owner-id\`, \`author\` and \`expires-at\` fields (no story samples), plus forms, a post card and view, a photo-first home timeline backed by a VisualQueryList of ContentCards, and a detail tree with reactions/comments; it does not seed forum text or orphan comments. The persisted \`siteVariables.recipeId\` selects the social public shell. The home keeps a real CMS form as an integrated “Créer une publication” composer, and published posts display their photo, caption, reactions and comments. Add media and publish posts through the site-scoped media/content APIs. A site-scoped token can apply the recipe only to its canonical site ID.

Public feed and author routes are \`GET /api/v1/render/:siteSlug/social/feed\` and \`GET /api/v1/render/:siteSlug/authors/:handle\`. End-user registration/login use \`POST /api/v1/public/:siteSlug/auth/register\` and \`POST /api/v1/public/:siteSlug/auth/login\`; both return a site-bound \`jwt\`. Post interaction state is \`GET /api/v1/public/:siteSlug/social/posts/:entityUid/:documentId\`; like/unlike use POST/DELETE on its \`/like\` child, and comment list/submit use GET/POST on \`/comments\`. Profiles use \`GET /api/v1/public/:siteSlug/social/profiles/:handle\`; follow/unfollow use POST/DELETE on its \`/follow\` child. The \`social-community\` recipe also exposes \`GET /api/v1/public/:siteSlug/social/following/post\`, which requires a valid visitor JWT and returns only followed authors' published posts ordered by \`publishedAt\` descending (falling back to \`createdAt\` when absent).

### Photo Stories (visitor API)
Use the visitor \`jwt\` as \`Authorization: Bearer <jwt>\` on Stories list/create/seen/delete requests. It is bound to the site slug in the URL; register/login again for another site. Publish a local photo directly with multipart \`POST /api/v1/public/:siteSlug/social/stories\`, fields \`file\` and optional \`caption\` (max 500 characters). Raster JPEG, PNG, WebP or GIF files are verified and limited to 10 MiB. The legacy JSON body \`{ "mediaId": "<same-site-media-uuid>", "caption": "optional" }\` remains supported and clones the CMS media into Story-scoped storage without changing the source.
The API publishes immediately, sets the owner from the JWT and expiration 24 hours ahead, then returns \`{story:{id,author,authorId,media,altText,caption?,createdAt,expiresAt,seenByMe,isOwn}}\`. \`media\` is a signed image URL that expires with the Story; responses are \`Cache-Control: no-store\`. An original legacy media object still used by other CMS content may keep its public URL for that use. A background worker purges Story-only media after expiry or deletion and orphaned Story-scoped uploads after a 24-hour grace period; purge timing also depends on scan cadence and storage/cache retries. No-store prevents caching of new Story responses, but cannot revoke a copy already cached by a browser or CDN. No Studio document write is needed for this visitor flow. \`GET /api/v1/public/:siteSlug/social/stories\` returns active photos by the viewer and accounts they follow; each item includes \`seenByMe\` and \`isOwn\`. Expired items are excluded by the server.
Mark a visible Story seen with \`POST /api/v1/public/:siteSlug/social/stories/:storyId/seen\`; retries are safe and the seen state is persisted per viewer. Delete only your own Story with \`DELETE /api/v1/public/:siteSlug/social/stories/:storyId\`. Unavailable, expired, unfollowed, or non-owned Stories return \`404 STORY_NOT_FOUND\`; missing/invalid visitor auth returns \`401 AUTH_REQUIRED\`. Only image media owned by the same site can be published.

Studio moderation uses \`GET /api/v1/admin/sites/:siteSlug/social/comments\` and \`PATCH /api/v1/admin/sites/:siteSlug/social/comments/:id\` with \`site:write\`. This starter covers photo stories and posts, profiles, likes, follows, comments and moderation; it does not implement video stories/highlights, Reels, direct messages or algorithmic ranking.

## Scoped MCP tools
MCP discovery requires \`ai:read\`. \`cms_apply_blueprint\` requires \`blueprint:apply\`; \`cms_query_documents\` requires \`content:read\`; \`cms_mutate_document\` requires \`content:write\` for create/update/delete and \`content:publish\` for publish. \`cms_patch_compact\` requires \`site:read\` for dryRun and \`blueprint:apply\` to apply. \`cms_preset_compile\` and \`cms_macro_blueprint\` only compile and require \`ai:read\`. Site-scoped tools require a site slug and reject IDs outside the token allowlist.

## Compact macro format
Canonical keys are also accepted. Short keys: \`s\` site, \`e\` entities, \`f\` fields, \`p\` pages, \`ca\` cards, \`v\` views, \`nav\` navigation, \`tax\` taxonomies, \`regions\` canvas/global regions, \`d\` seed documents, \`r\` recipes/forms. Entity \`u\` is uid, \`n\` display name; field \`n\` name, \`t\` type, \`l\` label, \`r\` required. Defaults create a collection, string fields, localized site defaults, and published content. Use explicit canonical keys for advanced options. Pages need slug, path and title. Relations need targetEntityUid and cardinality. Seed relation references use \`$ref\` values.

## Field types
string, text, richtext, number, integer, boolean, date, datetime, email, url, slug, enum, media, geo_point, relation, json, computed, component, blocks, decimal, biginteger, time, password, color, taxonomy, matrix. Recipe IDs: social-community, wiki-knowledge, blog-carousel, directory-geo, catalog-vitrine. Use relationConfig for relations; unknown types fail validation.

## Canvas
Cards are cardTemplates: uid, entityUid, slots and layoutVariant. Slots: header, media, body, tags, metrics, children, actions. Bindings may be field, computed, nested_card or action. Views require uid, entityUid, cardTemplateUid and displayMode (grid/list/map/table/kanban/carousel). Pages can be static, collection or entity_detail with blocks/tree. Keep nested card depth at three or less. Widgets include title, subtitle, paragraph, richtext, tag_status, tag_context, tag_location, tag_list, metric, metric_tag, date_relative, date_formatted, image, avatar, gallery, mini_map, relation_chips, count_badge, action_link and key_value_tags.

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
