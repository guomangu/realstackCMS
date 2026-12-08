# AI CMS Quickstart (token-minimal)

## 1-shot site
Use an admin/builder token with `blueprint:apply`; never send it to the browser. Generate a unique kebab-case slug.

```http
POST /api/v1/ai/blueprint/macro
Authorization: Bearer <AI_TOKEN>
Content-Type: application/json
Idempotency-Key: <stable-run-id>

{"site":{"slug":"help-center","name":"Help Center"},"recipes":["wiki-knowledge"]}
```

The macro returns an applied-site result; store its site slug/IDs. Replay the same idempotency key after timeout to avoid duplicates.

## Learn the platform
- `GET /api/v1/ai/schema-pack` — compact field, relation, card, page and form contracts; use kebab-case field UIDs.
- `GET /api/v1/ai/llms.txt` — agent entrypoint, routes and docs map.
- Public `GET /llms.txt` — discoverable, unauthenticated agent entrypoint.
- `POST /api/v1/ai/blueprint/preset` — apply a named starter preset with a compact request (<100 tokens); provide a unique `slug` and `preset` (for example `{"slug":"help-center","preset":"wiki-knowledge"}`) instead of sending a full blueprint. Use `Idempotency-Key` for retries.
- Before applying a hand-built full schema, `POST /api/v1/ai/blueprint` with `{"dryRun":true,"blueprint":{...}}`; fix errors, then apply with an idempotency key.
- Verify with `GET /api/v1/ai/export/<slug>` and public `GET /s/<slug>/`; use `/studio/<slug>/ai` for human review.

## Minimal loop
`llms.txt → schema-pack → macro create → export/verify → Studio review`.
Only create secondary/local CMS content; cite source provenance for imported facts. Never invent external data.
