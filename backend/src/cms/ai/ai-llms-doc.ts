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
