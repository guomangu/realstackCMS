# AI MCP tools

Endpoint: `POST /api/v1/ai/mcp` (JSON-RPC 2.0). Send `Content-Type: application/json`.

| Method | Purpose |
|---|---|
| `tools/list` | Discover available tools and schemas. |
| `tools/call` | Invoke a named tool with `params.arguments`. |

## Available AI tools

`tools/list` requires `ai:read`. A tool call requires the scope shown below; site-scoped
tools must use the canonical site ID allowlist (`allowedSiteIds`) and reject another
site. These scopes and site-boundary checks have API tests.

| Tool | Scope | Effect |
|---|---|---|
| `cms_llms_txt`, `cms_capabilities` | `ai:read` | Read discovery/capabilities. |
| `cms_macro_blueprint` | `ai:read` | Compile and validate only; does not apply changes. |
| `cms_preset_compile` | `ai:read` | Compile only; does not create or update a site. |
| `cms_schema_pack`, `cms_site_verify`, `cms_blueprint_diff` | `site:read` | Read site schema or compare a blueprint. |
| `cms_query_documents`, `cms_semantic_search` | `content:read` | Read site content. |
| `cms_apply_blueprint`, `cms_apply_recipe` | `blueprint:apply` | Apply a blueprint or recipe. |
| `cms_mutate_document` create/update/delete | `content:write` | Change a document. |
| `cms_mutate_document` publish | `content:publish` | Publish a document. |
| `cms_patch_compact` with `dryRun: true` | `site:read` | Validate a patch without applying it. |
| `cms_patch_compact` apply | `blueprint:apply` | Apply a compact patch. |
| `cms_list_canvas_components`, `cms_validate_canvas_tree` | `pages:read` | Read page/canvas configuration. |
| `cms_save_page_tree` | `pages:write` | Save a page tree. |
| `cms_upsert_card_template` | `cards:write` | Write a card template. |

The MCP compiler `cms_macro_blueprint` is distinct from direct HTTP
`POST /api/v1/ai/blueprint/macro`, which applies the macro and requires `blueprint:apply`.
Likewise, `cms_patch_compact` and direct HTTP
`POST /api/v1/ai/blueprint/patch-compact` have separate request contracts but both
enforce site-scoped access: dry run uses `site:read`, apply uses `blueprint:apply`.
The Instagram Quickstart uses only the tested direct macro apply path.

## Public social feed

`GET /api/v1/public/:siteSlug/social/following/:entityUid` is an HTTP public API,
not an MCP tool. It requires a visitor JWT issued for that same site. It returns published
documents whose recipe `data.author` matches a confirmed followed account, ordered by
`publishedAt` descending (`createdAt` is a fallback only for legacy documents without a
publication time). Missing or expired sessions receive `401 AUTH_REQUIRED`; the
public UI asks the visitor to sign in again. The general “Pour vous” feed remains
available alongside “Abonnements”. The verified behavior follows Meta’s narrow
[chronological Following description](https://about.fb.com/news/2022/03/two-new-ways-to-control-your-instagram-feed/);
it does not claim Stories, Reels, DMs, or algorithmic ranking.

## Social-community photo site

Apply the `social-community` macro through the site-scoped API with
`blueprint:apply`. Its Canvas home is a photo-first community feed with “Pour vous”
and “Abonnements”; the site shell provides social navigation and a “Créer une
publication” CTA that opens the real `publier-post` CMS form. The recipe does not
seed unrelated forum posts or orphan comments. Upload images to the site's media API,
then create and publish `post` documents that reference the returned media ID. The
post detail and author profile render the same published photo, with real like, comment,
follow, and unfollow APIs; comments remain pending until an administrator moderates
them in Studio. The public Following feed requires that site's visitor JWT.

The verified Instagram-like surface is limited to a photo feed, post detail, author
profile, likes, follows, chronological Following, and comment moderation. Stories,
Reels, direct messages, and algorithmic ranking are not implemented or claimed.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/list"}
```

Use the returned tool schemas as the source of truth. AI Studio: `/studio/sitegu/ai`.

## Compile-only presets & public discovery

`POST /api/v1/ai/site-presets/compile` compiles a named preset into a validated blueprint; it does not create or update a site. In MCP, `cms_preset_compile` also returns a compiled blueprint only. Public `GET /llms.txt` exposes the agent entrypoint without authentication; `/api/v1/ai/llms.txt` remains available for API clients.
