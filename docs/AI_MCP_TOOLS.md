# AI MCP tools

Endpoint: `POST /api/v1/ai/mcp` (JSON-RPC 2.0). Send `Content-Type: application/json`.

| Method | Purpose |
|---|---|
| `tools/list` | Discover available tools and schemas. |
| `tools/call` | Invoke a named tool with `params.arguments`. |

## Available AI tools

`cms_macro_blueprint` compiles a compact macro. `cms_patch_compact` accepts a site slug, an `operations` list and optional `dryRun`. Each operation uses `kind`, `op`, a target UID, and `value`. Supported targets include entities, fields, pages, Canvas regions and page blocks. Dry-run validates without writing; applying requires `sites:write`.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/list"}
```

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"cms_patch_compact","arguments":{"siteSlug":"help-center","dryRun":true,"operations":[{"kind":"entity","op":"upsert","value":{"uid":"faq","displayName":"FAQ","singularName":"FAQ","pluralName":"FAQs"}}]}}}
```

The direct HTTP endpoint `POST /api/v1/ai/blueprint/patch-compact` accepts the same `siteSlug` and `patch.operations`, plus an optional `Idempotency-Key`. Responses retain the JSON-RPC envelope for MCP (`result` on success, `error` on failure). Use returned tool schemas as the source of truth. AI Studio: `/studio/sitegu/ai`.

## Preset & public discovery

`POST /api/v1/ai/blueprint/preset` accepts a named starter instead of a full blueprint (under 100 tokens): `{"slug":"help-center","preset":"wiki-knowledge"}`. Include `Idempotency-Key` for safe retries. Public `GET /llms.txt` exposes the agent entrypoint without authentication; `/api/v1/ai/llms.txt` remains available for API clients.
