# MASTER_PLAN — realstackCMS (Parité Strapi v5 × Puissance Visuelle Drupal CMS & Canvas)

> **Objectif :** Faire de `realstackCMS` le CMS le plus flexible et complet : parité Strapi v5 complète (livrée ✓) + moteur modulaire & visuel inspiré de **Drupal CMS & Drupal Canvas** (données structurées, *Visual Query / Views* contextuel, *Components à Props & Slots récursifs*, *Data Binding* par boutons, *Régions Globales*, *Patterns* et *Labo Code Components* sandboxé), tout en préservant l'ADN RealStack (`≤ 100` lignes/fichier, UX TDAH-friendly 100 % visuelle par boutons & listes de boutons, zéro bloat, zéro `ON DELETE CASCADE`).
> **Paradigme (.env) :** Développement autonome continu piloté par achèvement d'objectifs (`neon-wait-jobs`, zéro timer aveugle) · `gpt-6-luna` (`medium`, `max_commands: 500`, `timeout_sec: 1800`).
> **URL QA live :** `http://localhost:8081/studio/sitegu/entities` (et `/studio/sitegu/canvas`, `/views`, `/pages`, `/s/:site`)

## Phase 1 — Parité Strapi v5 `[LIVRÉ ✓]`
- [x] Migration `0017`, 24 types, Document Engine complet, Workflows configurables, Media DAM dossiers/replace, Audit Logs CSV, Rôles/Tokens/Sessions/End-Users, Email GET/PUT/test, Data Transfer CLI+UI, Studio 11 écrans + QA navigateur `0` erreur + PG integration `2/2` + E2E live.

## Phase 2 — Puissance Visuelle Drupal CMS & Drupal Canvas (Contrats Verrouillés)
### Contrats REST & Modèles (`0018_drupal_canvas_engine.sql`)
- `CanvasNode` AST : `{ uuid, componentId, label?, props: Record<string, PropBinding>, slots: Record<string, CanvasNode[]> }`
- `PropBinding` : `{ source: 'static', value } | { source: 'route_entity', path } | { source: 'loop_item', path } | { source: 'route_param', param }`
- `GET/POST /api/v1/admin/sites/:siteSlug/canvas-components`, `PATCH/DELETE .../canvas-components/:uid` (catalogue builtin + custom/code)
- `POST /api/v1/admin/sites/:siteSlug/canvas/validate` & `POST .../canvas/preview`
- `GET/POST /api/v1/admin/sites/:siteSlug/regions`, `PATCH/DELETE .../regions/:regionId` (`header`, `footer`, `announcement`, `sidebar` + règles de visibilité)
- `GET/POST /api/v1/admin/sites/:siteSlug/patterns`, `DELETE .../patterns/:patternId`
- `GET/POST /api/v1/admin/sites/:siteSlug/taxonomies`, `DELETE .../taxonomies/:taxId`, `POST .../taxonomies/:taxId/terms`, `DELETE .../taxonomies/terms/:termId` (Taxonomies hiérarchiques + type champ `taxonomy` + `pathPattern` Pathauto sur `entity_types`)
- Extension `/pages` (`tree: CanvasNode[]`, `PATCH .../pages/:pageId`) et `/views` (`filterLogic: 'AND'|'OR'`, `contextualFilters`, `viewMode`, `paginationConfig`) + `/render/:siteSlug/resolve` (`resolvedTree`, `globalRegions`) + `ssr-html.ts`

### Jalons Phase 2 (3 Lanes Disjointes)
- [x] **[api-backend]** Migration `0018_drupal_canvas_engine.sql` + schémas Drizzle (`cms_canvas_components`, `cms_global_regions`, `cms_canvas_patterns`, `cms_taxonomies`, `cms_taxonomy_terms`, colonnes `cms_pages.tree`, `cms_entity_types.path_pattern`, `cms_views.filter_logic/contextual_filters/view_mode/pagination_config`), type `taxonomy` dans `FIELD_TYPES`, registre builtin (`ui.horizontal_carousel`, `core.visual_query`, `ui.content_card`, `ui.hero_banner`, `ui.grid_container`, `ui.stack_container`, `ui.heading_text`, `ui.cta_button`, `ui.rich_text`, `ui.media_banner`, `ui.badge_chip`), validateur & évaluateur récursif (`static`/`route_entity`/`loop_item`/`route_param`, `core.visual_query`, cas Carrousel Imbriqué 3 articles), Views v2 (`AND`/`OR`, filtres contextuels `excludeCurrent`/`matchRouteField`/taxonomy), régions globales, patterns, taxonomies hiérarchiques, `pathPattern` Pathauto, SSR HTML sécurisé (sans `eval`), wiring `bootstrap-deps`/`openapi-paths`/outils MCP IA Canvas + suite tests `node:test`.
- [x] **[ui-frontend]** Refonte visuelle sans-code 100 % par **boutons et listes de boutons** intégrée au style `theme.ts`/`GlassSurface`/`StudioBtn` : ateliers `/studio/[siteSlug]/canvas`, `/taxonomies`, `/code-components`, mise à niveau `views.tsx`/`view-builder.tsx`/`pages.tsx`/`plus.tsx`/`PageRenderer` + Vitest & `expo lint`.
- [x] **[core-engine]** Support `resolvedTree` & `globalRegions` + widgets Drupal Canvas (`HorizontalCarousel`, `VisualQueryList`, `ContentCard`) dans `packages/expo-sdui` + export/import CLI Canvas dans `packages/cli` + tests.

## Phase 3 — Drupal Recipes 1-Clic, Cohérence Inter-Couches, Hygiène `<= 100L` & E2E (`Concepteur #2 — Vague 1`)
- [ ] **[api-backend]** Moteur **Drupal Recipes 1-Clic** (`GET /api/v1/admin/recipes`, `POST /api/v1/admin/sites/:siteSlug/recipes/:recipeId/apply` pour `blog-carousel`, `directory-geo`, `catalog-vitrine`) idempotent (taxonomies + termes + entités `taxonomy`/`pathPattern` + vues + cartes + documents publiés + régions globales + page `/` `CanvasNode[]` liée à `loop_item` + invalidation `tagCache`) + outil MCP `cms_apply_recipe` + OpenAPI + tests `node:test`.
- [ ] **[ui-frontend]** Alignement `CanvasRenderer` (résolution `loop_item`/`route_entity`/`static`, pagination carrousel sur `resolvedItems`, filtres exposés sur `VisualQueryList`, `ContentCard` bound props) + `carouselPreset()` lié + sélecteur 3 Recettes 1-clic dans `canvas.tsx` & `template-picker.tsx` + **Hygiène `<= 100` lignes/fichier** (`animated-icon*.tsx`, `site-templates.ts`, `theme.ts`) + tests Vitest.
- [ ] **[core-engine]** CLI `realstack recipe list|apply` (`packages/cli/src/commands/recipes.mjs`) + découpe `cli.test.mjs` `<= 100`L + fix `packages/expo-sdui` `normalizeRegions` (aplatissement `ResolvedCanvasNode[][]`) et alias `ui.*`/`core.visual_query` + tests.
- [ ] **[tests-e2e]** Suite Playwright `e2e/specs/08-drupal-canvas.spec.ts` + `e2e/helpers-canvas.ts` (`<= 100`L) : parcours complet Recette `blog-carousel`, Studio `/entities`, `/taxonomies`, `/views`, `/canvas`, `/code-components`, rendu public Carrousel/VisualQuery/Régions + SSR HTML sécurisé.
- [ ] **Validation Finale Zero-to-Production Drupal × Strapi (Vague 1)** : `npm run ci:local`, `integration-pg.test.ts`, recompile & `neon-prod-verify`, sync `docs/07_avancement_tests.md` & commit atomique.
