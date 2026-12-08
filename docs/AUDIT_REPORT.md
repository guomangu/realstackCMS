# Holistic Web V2 Audit — Phases 253–262

Status: regression checks added in the allowed workspace; findings below map the audit’s 11 concern areas to current verification/fixes.

| Severity | Domain | File | Fix/Status |
|---|---|---|---|
| High | Public SEO metadata/indexing | `e2e/specs/01-ssr-seo.spec.ts`, `142-holistic-audit-v2.spec.ts` | SSR title/description and public indexability asserted; Studio `noindex` asserted. |
| High | Missing-page status | `e2e/specs/02-redirect-slug.spec.ts`, `142-holistic-audit-v2.spec.ts` | Missing public route must return HTTP 404; regression assertion added. |
| Medium | Redirect integrity | `e2e/specs/02-redirect-slug.spec.ts` | Preserve canonical 301 targets; covered by existing E2E. |
| Medium | Responsive layout | `e2e/specs/142-holistic-audit-v2.spec.ts` | Check horizontal overflow at mobile, tablet and desktop widths. |
| High | Keyboard/accessibility & contrast | `frontend/tests/studio-ui-cards-forms-contrast.test.tsx` | WCAG contrast, clickable breadcrumbs, keyboard form controls and notification inbox covered. |
| High | Forms and conditional states | `frontend/tests/holistic-audit-v2.test.tsx`, `138-forms-carts-giftcards.spec.ts` | Loading/success/empty/error states and branch conditions covered. |
| Medium | Nested content/card rendering | `frontend/tests/holistic-audit-v2.test.tsx`, `recursive-card.test.tsx` | Nested card content and cycle fallback verified. |
| Medium | Studio shell consistency | `e2e/specs/139-studio-all-pages-craft-audit.spec.ts` | Linked site-scoped Studio routes audited for shell, heading and breadcrumbs. |
| High | Runtime/console stability | `e2e/specs/142-holistic-audit-v2.spec.ts` | Runtime and console error arrays must remain empty. |
| High | API/network stability | `e2e/specs/142-holistic-audit-v2.spec.ts` | API 4xx/5xx and failed API requests fail the gate. |
| Medium | Regression documentation/verification | `docs/06_charte_ux_ui.md`, `docs/07_avancement_tests.md` | Craft CMS 5.x shell and phases 253–262 documented; Vitest verification required. |

Verification: `cd frontend && npm test` (see phase record in `docs/07_avancement_tests.md`).
