# MASTER_PLAN — realstackCMS (Parité Strapi v5 × Puissance Visuelle Drupal CMS & Canvas)

> **Objectif :** Faire de `realstackCMS` le CMS le plus flexible et complet : parité Strapi v5 complète (livrée ✓) + moteur modulaire & visuel inspiré de **Drupal CMS & Drupal Canvas** (données structurées, *Visual Query / Views* contextuel, *Components à Props & Slots récursifs*, *Data Binding* par boutons, *Régions Globales*, *Patterns* et *Labo Code Components* sandboxé), tout en préservant l'ADN RealStack (`≤ 100` lignes/fichier, UX TDAH-friendly 100 % visuelle par boutons & listes de boutons, zéro bloat, zéro `ON DELETE CASCADE`).
> **Paradigme (.env) :** Développement autonome continu piloté par achèvement d'objectifs (`neon-wait-jobs`, zéro timer aveugle · `NEON_CHECK_INTERVAL_MINUTES` supprimé) · `NEON_DEV_HOURS=12`, `gpt-6-luna` (`medium`, `max_commands: 500`, `timeout_sec: 1800`) pour **Développeurs-Workers (`>= 3`)** et **Testeur-Contrôleur** (`lane: "testeur-controleur"`, auto-correction directe sur place pour l'économie de tokens).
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

## Phase 3 — Drupal Recipes 1-Clic, Cohérence Inter-Couches, Hygiène `<= 100L` & E2E (`Concepteur #2 — Vague 1`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Moteur **Drupal Recipes 1-Clic** (`GET /api/v1/admin/recipes`, `POST /api/v1/admin/sites/:siteSlug/recipes/:recipeId/apply` pour `blog-carousel`, `directory-geo`, `catalog-vitrine`) idempotent (taxonomies + termes + entités `taxonomy`/`pathPattern` + vues + cartes + documents publiés + régions globales + page `/` `CanvasNode[]` liée à `loop_item` + invalidation `tagCache`) + outil MCP `cms_apply_recipe` + OpenAPI + migration PG `0019_field_types_check.sql` (25 `FIELD_TYPES` alignés) + tests `node:test` & PG.
- [x] **[ui-frontend]** Alignement `CanvasRenderer` (résolution `loop_item`/`route_entity`/`static`, pagination carrousel sur `resolvedItems`, filtres exposés sur `VisualQueryList`, `ContentCard` bound props) + `carouselPreset()` lié + sélecteur 3 Recettes 1-clic dans `canvas.tsx` & `template-picker.tsx` + fix `layoutVariant: 'stack'` dans `apply-template.ts` + **Hygiène `<= 100` lignes/fichier** (`animated-icon*.tsx`, `site-templates.ts`, `theme.ts`) + tests Vitest (`81/81`).
- [x] **[core-engine]** CLI `realstack recipe list|apply` (`packages/cli/src/commands/recipes.mjs`) + découpe `cli.test.mjs` `<= 100`L (`14/14`) + fix `packages/expo-sdui` `normalizeRegions` (aplatissement `ResolvedCanvasNode[][]`) et alias `ui.*`/`core.visual_query` (`10/10`).
- [x] **[tests-e2e]** Suite Playwright `e2e/specs/08-drupal-canvas.spec.ts` + `e2e/helpers-canvas.ts` (`<= 100`L, 10 tests / 8 specs listés) : parcours complet Recette `blog-carousel`, Studio `/entities`, `/taxonomies`, `/views`, `/canvas`, `/code-components`, rendu public Carrousel/VisualQuery/Régions + SSR HTML sécurisé.
- [x] **Validation Finale Zero-to-Production Drupal × Strapi (Vague 1)** : `npm run ci:local`, `integration-pg.test.ts` (`2/2`), tests live 3 recettes sur PG `:3000`, rebuild web `:8081`, QA navigateur live & `neon-prod-verify`, sync `docs/07_avancement_tests.md` & commit atomique.

## Phase 4 — Pathauto Links, Canvas Widgets Complets, Studio Régions & Blueprint Parity (`Concepteur #2 — Vague 2`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Pathauto `url` sur `page-canvas-render.ts` & `recipes.ts` (`href` -> `/articles/:slug`), navigation site auto dans `recipes.ts`, liens `<a href>` dans `ssr-canvas-html.ts`, parité Config-as-Code Blueprint (`pathPattern`, `page.tree`, `globalRegions`, `taxonomies`), normalisation des champs recettes `UID_REGEX` (`published-on`, `in-stock` sans collision `SYSTEM_FIELDS`) + tests `node:test`.
- [x] **[ui-frontend]** Navigation cliquable `ContentCard` / `CtaButton` (`siteSlug` -> `/s/:site/...`) + 11 widgets Canvas (`canvas-widgets.tsx` `renderCanvasWidget`, `BadgeChip` `label|text`, Piège #28 `StyleSheet.flatten` sur `CtaButton`/`ContentCard`/`PageRenderer` navItems) + création 1-clic Régions Globales & suppression Patterns dans `canvas.tsx` + lien public dans `pages.tsx` + `TaxonomyInput` ciblant `taxonomyUid` & `term.slug` + noms champs templates conformes `UID_REGEX` + tests Vitest (`84/84`).
- [x] **[core-engine]** Support `taxonomies` & `globalRegions` dans `packages/cli` `diffBlueprints` (`15/15`) + helpers & tests `packages/expo-sdui` (`canvas-widgets.ts`: `HeadingText`, `CtaButton`, `BadgeChip`, `MediaBanner`, `resolveCanvasHref`, `11/11`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Suite `e2e/specs/09-canvas-navigation-blueprint.spec.ts` (`<= 100L`, sélecteur `+ Pied de page`, `12` tests dans `9` specs) : clic `ContentCard` -> `/s/:site/articles/:slug`, export/dryRun Blueprint Canvas, création Région Globale `footer` au Studio.
- [x] **Validation Finale Vague 2** : Testeur-Contrôleur Codex `gpt-6-luna` (`cx_mxcftkxd_d2262e`), `ci:local` vert (`177` backend, `34` harvester, `84` frontend, `15` CLI, `11` SDUI), PG `2/2`, QA HTTP live 3 recettes (`200` export -> `blueprint dryRun` + SSR), QA navigateur live `:8081` (`0` erreur console/HTTP, clic `ContentCard` & création région 1-clic validés) & `neon-prod-verify`.

## Phase 5 — Éditeur Canvas Avancé, Visual Query Builder UI & Sélecteur Média DAM (`Concepteur #2 — Vague 3`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Filtres exposés & tri sur `VisualQueryList` (`page-canvas-render.ts` / `canvas-evaluator.ts`), endpoint `POST /api/v1/admin/sites/:siteSlug/canvas/query-preview` (`cms-admin-canvas.ts` + OpenAPI), entités Pathauto dans `sitemap.xml` (`sitemap-entities.ts` + `cms-render.ts`), médias `<img loading="lazy">` sécurisés dans `ssr-canvas-html.ts` + tests `cms-canvas-v3.test.ts`.
- [x] **[ui-frontend]** Configurateur no-code `Filtres exposés au visiteur` dans `visual-query-controls.tsx`, bouton DAM `Choisir une image (DAM)` (`props-inspector.tsx` + `canvas-editor.tsx`), bascule aperçu `Bureau`/`Mobile` (`maxWidth: 390`), `MediaBanner` image + filtre dynamique `CanvasRenderer` + tests Vitest (`88/88`).
- [x] **[core-engine]** Commande CLI `realstack recipe check` (`recipes.mjs`, `bin/realstack.mjs`, `usage.mjs`, `16/16`) & helpers `extractExposedFilterValues`/`filterLoopItems` dans `packages/expo-sdui/src/canvas-widgets.ts` (`12/12`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Suite `e2e/specs/10-canvas-filters-media.spec.ts` (`28L`, `14` tests / `10` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcg84b3_3c7f18`), `ci:local` vert (`178` backend, `34` harvester, `88` frontend, `16` CLI, `12` SDUI), PG `2/2`, QA HTTP `:3000` & QA navigateur DOM/accessibilité (zéro image) `:8081` sans erreur.

## Phase 6 — Hygiène, Code Components Live & Contrôles Layout Canvas (`Concepteur #2 — Vague 4`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Endpoint `POST /api/v1/admin/sites/:siteSlug/canvas-components/:uid/preview` (`cms-admin-canvas.ts` + OpenAPI) rendant `renderCodeTemplate` + `sanitizeScopedCss`, styles SSR sécurisés (`padding`, `gap`, `align-items`) + `<style>` scoped assaini dans `ssr-canvas-html.ts` + tests `cms-canvas-v4.test.ts` (Hono `%2F`).
- [x] **[ui-frontend]** Contrôles no-code `Espacement (px)` (`8/16/24`) & `Alignement` (`Début/Centré/Étiré`) dans `props-inspector.tsx` / `canvas-renderer.tsx`, liste/sélection/prévisualisation serveur/suppression des Code Components publiés dans `/studio/[siteSlug]/code-components` + `cms-canvas-client.ts` + tests `canvas-v4.test.tsx` (`91/91`).
- [x] **[core-engine]** CLI `realstack canvas validate` (`packages/cli/src/commands/canvas.mjs`, `bin/realstack.mjs`, `usage.mjs`, `18/18`) & `resolveContainerStyle` dans `packages/expo-sdui/src/canvas-widgets.ts` (`13/13`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Spec `e2e/specs/11-canvas-layout-code-lab.spec.ts` (`26L`, `16` tests / `11` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcgkesn_263bd0`, 4 auto-corrections directes sur place), `ci:local` vert (`179` backend, `34` harvester, `91` frontend, `18` CLI, `13` SDUI), PG `2/2`, QA HTTP `:3000` & QA navigateur DOM-only `:8081` sans erreur.

## Phase 7 — Hygiène Anti-Entropie, Fil d'Ariane SSR/SPA & Fallback Détail Recettes (`Concepteur #2 — Vague 5`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Fil d'Ariane racine `Accueil` dans `page-canvas-render.ts`, ordre sémantique `header`/`announcement` avant `<main>` et `sidebar`/`footer` après `</main>` + `<nav aria-label="Fil d'Ariane">` dans `ssr-html.ts`/`ssr-canvas-html.ts`, slots auto (`header`/`body`/`tags`) sur les cartes recettes dans `recipes.ts` + tests `cms-canvas-v5.test.ts` & `cms-recipes.test.ts`.
- [x] **[ui-frontend]** Composant `page-breadcrumbs.tsx` (Piège #28 clean), rendu `RecursiveCard` sur routes `entity_detail` dans `page-renderer.tsx` + fallback automatique des champs scalaires dans `recursive-card.tsx` quand `template.slots` est vide + tests `canvas-v5.test.tsx` (`92/92`).
- [x] **[core-engine]** `normalizeBreadcrumbs` dans `packages/expo-sdui/src/canvas-widgets.ts` (`14/14`) & audit hygiène `<= 100L` (`18/18` CLI).
- [x] **[tests-e2e]** Spec `e2e/specs/12-canvas-breadcrumbs-ssr.spec.ts` (`17` tests / `12` specs) + 2 passes Testeur-Contrôleur `gpt-6-luna` (`cx_mxcgv4u0_f428d1` & `cx_mxch220u_089fed` auto-correctif cartes détail/recettes), `ci:local` vert (`180` backend, `34` harvester, `92` frontend, `18` CLI, `14` SDUI), PG `2/2`, QA navigateur DOM-only & `neon-prod-verify`.

## Phase 8 — Canvas AI Section Generator, Duplication Blocs & Flux RSS/JSON Feed (`Concepteur #2 — Vague 6`, Payload × Puck Parity) `[LIVRÉ ✓]`
- [x] **[api-backend]** Générateur `POST /api/v1/admin/sites/:siteSlug/canvas/generate` (`canvas-generator.ts` lié aux entités/taxonomies réelles, validé par `validateCanvasTree`), outil MCP `cms_generate_canvas_tree`, flux publics `/api/v1/render/:siteSlug/feed.xml` (RSS 2.0) & `feed.json` (JSON Feed 1.1) via `feeds.ts`/`cms-render-feeds.ts`, balises `<link rel="alternate">` dans `ssr-html.ts` + tests `cms-canvas-v6.test.ts`.
- [x] **[ui-frontend]** Clone récursif `cloneCanvasNode` & presets 1-clic de sections (`Hero + CTA`, `Grille Articles`) dans `tree-ops.ts`/`node-tree.tsx`/`palette.tsx`, historique `Annuler` & assistant `Décrire la section IA` / `Générer une section IA` dans `canvas-editor.tsx` (`cms-canvas-client.ts`) + tests `canvas-v6.test.tsx` (`95/95`).
- [x] **[core-engine]** CLI `realstack canvas generate` (`packages/cli/src/commands/canvas.mjs`, `19/19`) & helper `cloneCanvasSubtree` dans `packages/expo-sdui/src/canvas-widgets.ts` (`15/15`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Spec `e2e/specs/13-canvas-ai-feeds.spec.ts` (`19` tests / `13` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxchqf2t_e8dff8`, 2 auto-corrections directes), `ci:local` vert (`181` backend, `34` harvester, `95` frontend, `19` CLI, `15` SDUI), PG `2/2`, QA navigateur DOM-only & `neon-prod-verify`.

## Phase 9 — Règles de Visibilité Régions, Redo/Tablette Canvas & Audit Liens Morts (`Concepteur #2 — Vague 7`, Payload × Puck) `[LIVRÉ ✓]`
- [x] **[api-backend]** Endpoint d'audit d'intégrité des liens `GET /api/v1/admin/sites/:siteSlug/audit/links` (`link-auditor.ts` + `cms-audit-links.ts` : CTA `href`, RichText `docRef`, alias 301 & `pathPattern`) + outil MCP `cms_audit_links` + fusion partielle et validation Zod `visibilityRules` sur `PATCH /regions/:regionId` (`canvas-store*.ts`) + tests `cms-canvas-v7.test.ts`.
- [x] **[ui-frontend]** Bascule `Rétablir` (**Redo**) + aperçu `Tablette` (`768px`) dans `canvas-editor.tsx`, éditeur no-code `RegionVisibility` (`Toutes les pages`, `Accueil uniquement`, `Hors articles`, `Appliquer visibilité`) sur `Régions Globales` dans `canvas.tsx` (`cms-canvas-client.ts`), bouton `Auditer les liens du site` dans `ai.tsx` (`cms-ai-client.ts`) + tests `canvas-v7.test.tsx` (`98/98`).
- [x] **[core-engine]** CLI `realstack audit links` (`packages/cli/src/commands/audit.mjs`, `20/20`) & helper `matchesRegionVisibility` dans `packages/expo-sdui/src/canvas-widgets.ts` (`16/16`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Spec `e2e/specs/14-canvas-audit-visibility.spec.ts` (`21` tests / `14` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxci5mab_8b4e53`, 6 auto-corrections directes), `ci:local` vert (`182` backend, `34` harvester, `98` frontend, `20` CLI, `16` SDUI), PG `2/2`, QA navigateur DOM-only & `neon-prod-verify`.

## Phase 10 — Opérations DLQ Webhooks, Diff Snapshots Visuel & Présets Media Transform (`Concepteur #2 — Vague 8`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Endpoint `POST /api/v1/admin/sites/:siteSlug/dlq/replay-all` & `GET /api/v1/ai/snapshots/:snapshotId/diff` (comparaison snapshot avant rollback vs état live via `diffBlueprints`), exposition des `transformPresets` (`thumbnail`/`hero`/`webp`) dans `/ai/capabilities` + support `?preset=` media + OpenAPI & tests `cms-canvas-v8.test.ts`.
- [x] **[ui-frontend]** Panneau DLQ Webhooks (`dlq-panel.tsx` dans `webhooks.tsx`: rejeu individuel/`Tout rejouer`/suppression), bouton `Prévisualiser le diff` (`snapshot-diff-preview.tsx` dans `snapshot-list.tsx`) avant rollback, et présets taille/format DAM (`mediaPreset`: `thumbnail`/`hero`/`webp`) dans `props-inspector.tsx`/`canvas-widgets.tsx` + tests `canvas-v8.test.tsx` (`100/100`).
- [x] **[core-engine]** CLI `realstack audit dlq [--site slug] [--replay-all]` / `realstack snapshot diff <id>` (`packages/cli`, `22/22`) & helper `buildMediaTransformUrl(baseUrl, opts)` dans `packages/expo-sdui` (`17/17`), tous fichiers `<= 100L`.
- [x] **[tests-e2e]** Spec `e2e/specs/15-dlq-snapshot-diff.spec.ts` (`23` tests / `15` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcimrua_ce23e6`, auto-corrections directes & découpe test files `<= 100L`), `ci:local` vert (`183` backend, `34` harvester, `100` frontend, `22` CLI, `17` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` sans erreur.

## Phase 11 — Webform Engine v2 : CRUD No-Code, Logique Conditionnelle, Répétiteurs, Calculs & Content Creator (`Concepteur #2 — Vague 9`, Drupal Webform × Payload Parity) `[LIVRÉ ✓]`
- [x] **[api-backend]** Migration `0020_cms_webforms_v2.sql` + `schema/forms.ts` (`steps`, `contentMapping`, `accessPolicy`, `moderationEnabled`, `ownerUserId`, `editTokenHash`, `moderationStatus`, `targetDocumentId`, `computed`), moteur logique pur sans `eval` (`forms-logic.ts` : `evalFormula`, `evalCondition`, validation stricte conditionnelle + répétiteurs + recalcul serveur), moteur **Webform Content Creator** (`forms-content-creator.ts` : mapping champ→champ vers `cms_documents` create/update), montage inconditionnel hors plugin optionnel, CRUD admin `PATCH /forms/:uid`, `POST /forms/:uid/duplicate`, schéma public `GET /api/v1/forms/:siteSlug/:formUid`, outils MCP `cms_list_forms`/`cms_upsert_form` + `cms-forms-v2.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Route `/studio/[siteSlug]/forms` (`forms.tsx` + `plus-menu.ts` + `forms-tab.tsx` relié) + constructeur CRUD 100 % par boutons (`form-builder.tsx`, `form-field-editor.tsx`, `form-mapping-editor.tsx`, `<= 100L`) : champs typés dont `repeater` & `computed`, règles `showIf`/`requiredIf`, mapping Content Creator (`Champ formulaire -> Champ fiche cible`), + `FormEmbedWidget` enrichi (champs répétables, visibilité live, calcul temps réel) + `forms-v2.test.tsx`.
- [x] **[core-engine]** CLI `realstack forms list|export|apply` (`packages/cli/src/commands/forms.mjs`, `24/24`) & moteur pur `packages/expo-sdui/src/form-logic.ts` (`evaluateFormCondition`, `computeFormFormula` alignés backend, `19/19`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/16-webform-crud-mapping.spec.ts` (`<= 100L`, `16` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcjpfvh_954a56`, `ci:local` vert : `186` backend, `34` harvester, `103` frontend / `28` fichiers, `24` CLI, `19` SDUI), PG `2/2`, QA `:3000` (Content Creator live `devis`) & DOM-only `:8081` sans erreur.

## Phase 12 — Webform Wizards Multi-Étapes, Édition Propriétaire & Workflow Modération (`Concepteur #2 — Vague 10`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Route `PATCH /api/v1/forms/:siteSlug/:formUid/submissions/:id` (édition a posteriori par propriétaire authentifié ou `x-edit-token` `timingSafeEqual` selon `accessPolicy.editOwn`), modération `POST /api/v1/admin/sites/:siteSlug/submissions/:id/moderate` (`draft` → `pending` → `published`/`rejected` déclenchant création/publication Content Creator), garde `accessPolicy` à la soumission + parité Blueprint `forms[]` (`export`/`apply`) + `cms_moderate_form_submission` + `cms-forms-moderation.test.ts` (`189/189`).
- [x] **[ui-frontend]** Renderer multi-étapes `<FormWizardRenderer>` (barre d'étapes, validation par étape, répétiteurs infinis, brouillon/édition via jeton), boîte de réception & modération Studio (`form-submissions-panel.tsx` : filtres statut, `Approuver & publier`, `Rejeter`, lien document créé) + contrôles sécurité/modération dans le builder + fix affichage champs `row.data` dans `content-table-view.tsx` + `forms-moderation.test.tsx` (`29` fichiers / `107/107`).
- [x] **[core-engine]** CLI `realstack forms submissions|moderate` (`25/25`) & normalisation SDUI `normalizeFormSteps` (`packages/expo-sdui`, `20/20`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/17-webform-wizard-moderation.spec.ts` (`17` specs) + passes Testeur-Contrôleur `gpt-6-luna` (`cx_mxckntk3_b99349` & `cx_mxcl8nfo_2f9e6e`), `ci:local` vert (`189` backend, `34` harvester, `107` frontend, `25` CLI, `20` SDUI), PG `2/2`, QA `:3000` (cycle `draft` -> `x-edit-token` `pending` -> `moderate published`) & DOM-only `:8081` sans erreur.

## Phase 13 — Moteur Graphique Multi-Modes & Variables Globales du Site (`Concepteur #2 — Vague 11`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Migration `0021_site_theme_variables.sql` + extension `cms_sites` (`themeMode` `'dark' | 'dim' | 'light'`, palette personnalisée `background`, `surface`, `text`, `border`, `accent`, `siteVariables` `{ backgroundImageUrl, backgroundVideoUrl, logoUrl, customVars }`), routes `GET/PATCH /api/v1/admin/sites/:siteSlug/theme`, injection CSS custom properties (`--rs-bg`, `--rs-surface`, `--rs-text`, `--rs-border`, `--rs-accent`) + média/vidéo de fond dans `ssr-html.ts` + substitution `{{var.*}}` dans Canvas & `render/resolve` + Blueprint parity + `cms_update_site_theme` + `cms-theme-vars.test.ts` (`191/191`).
- [x] **[ui-frontend]** Nouvel atelier `/studio/[siteSlug]/theme` (`theme.tsx` + `plus-menu.ts`) 100 % par boutons : sélecteur de mode graphique (**Sombre**, **Mi-sombre**, **Clair**), personnalisation visuelle des couleurs (fond, surface, texte, bordures, accent) + éditeur de **Variables du Site** (sélection image ou vidéo DAM de fond du site, logo, variables clé/valeur réutilisables) + application dynamique du thème & fond vidéo/image (`<SiteBackdrop>`) sur `/s/:siteSlug/*` + `site-theme-vars.test.tsx` (`30` fichiers / `111/111`).
- [x] **[core-engine]** CLI `realstack theme get|set` (`26/26`) & helper SDUI `resolveSiteThemeTokens` / `interpolateSiteVariables` (`packages/expo-sdui`, `22/22`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/18-site-theme-variables.spec.ts` (`18` specs) + passes Testeur-Contrôleur `gpt-6-luna` (`cx_mxclr6me_213e78` & `cx_mxcm558g_4f4ccd`), `ci:local` vert (`191` backend, `34` harvester, `111` frontend, `26` CLI, `22` SDUI), PG `2/2`, QA `:3000` (mode `dim`, CSS vars, `<video>`, `{{var.*}}`) & DOM-only `:8081` validé.

## Phase 14 — Puissance Applicative : Recettes & Moteurs Réseau Social & Wiki Collaboratif (`Concepteur #2 — Vague 12`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Endpoints de compteurs/réactions atomiques & contributions communautaires (`POST /api/v1/cms/:site/:entity/:docId/react`, `GET /api/v1/render/:siteSlug/wiki-toc`, MCP `cms_react_document`), Recettes 1-clic **`social-community`** (posts, `topics`, likes, Webform `publier-post` modéré) et **`wiki-knowledge`** (wiki-pages, `wiki-sections`, Webform `proposer-edition` avec `edit-own` + modération) dans `recipe-catalog.ts`/`recipes.ts` + `cms-community-wiki.test.ts` (`192/192`).
- [x] **[ui-frontend]** Boutons 1-clic Recettes `Recette : Réseau Social` & `Recette : Wiki Collaboratif` dans Studio (`canvas.tsx` / `template-picker.tsx`), widgets Canvas `ReactionBarWidget` (`ui.reaction_bar`) & `WikiTocWidget` (`ui.wiki_toc`) dans `community-widgets.tsx` / `canvas-widgets.tsx` + fix `CSSStyleDeclaration` flatten + `community-wiki.test.tsx` (`31` fichiers / `115/115`).
- [x] **[core-engine]** CLI `realstack recipe apply social-community|wiki-knowledge` & `realstack content react` (`28/28`) & helpers SDUI `buildWikiTree` / `applyOptimisticReaction` (`packages/expo-sdui`, `25/25`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/19-social-wiki-recipes.spec.ts` (`19` specs) + passes Testeur-Contrôleur `gpt-6-luna` (`cx_mxcmpbqf_1cfb0a` & `cx_mxcn22pz_2eeb36`), `ci:local` vert (`192` backend, `34` harvester, `115` frontend, `28` CLI, `25` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` (`Publications` & `Articles Wiki` publics à `0` erreur).

## Phase 15 — Embarquement Canvas Webforms, Commentaires Sociaux, Recherche Wiki Live & Hygiène (`Concepteur #2 — Vague 13`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Widget Canvas natif `ui.form_embed`, `ui.reaction_bar`, `ui.wiki_toc` validé & enrichi dans `canvas` + SSR HTML (`ssr-canvas-html.ts`), liaison `publier-post` & `proposer-edition` directement injectés dans les arbres Canvas `social-community` / `wiki-knowledge` (incluant `findFormByUid` scopé `siteId` & passage `forms` store dans `cms-admin-recipes`), recherche live publique `GET /api/v1/render/:siteSlug/search?q=` (filtrée `published` multi-entités + scoring + rédaction) + MCP `cms_public_search` + `cms-community-v2.test.ts` (`193/193`).
- [x] **[ui-frontend]** Blocs Canvas `Formulaire (Webform)`, `Réactions` & `Sommaire Wiki` sélectionnables dans Palette Canvas + inspecteur `props-inspector.tsx` relié à `<FormEmbedWidget>`/`<FormWizardRenderer>` live, barre de recherche publique `<SiteSearchBar>` sur `/s/:siteSlug/*` + `form-embed-search.test.tsx` (`32` fichiers / `119/119`).
- [x] **[core-engine]** CLI `realstack search <query> [--site slug]` (`29/29`) & normalisation SDUI `normalizePublicSearchResults` / widgets `ui.form_embed`/`ui.reaction_bar`/`ui.wiki_toc` (`packages/expo-sdui`, `26/26`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/20-form-embed-search.spec.ts` (`20` specs) + passes Testeur-Contrôleur `gpt-6-luna` (`cx_mxcni894_c88b91` & `cx_mxcnyn7m_5060bd`), `ci:local` vert (`193` backend, `34` harvester, `119` frontend, `29` CLI, `26` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` (`proposer-edition` + recherche live à `0` erreur).

## Phase 16 — Portail Membre Public End-Users, Fils de Commentaires & Liste Archive (`/posts`, `/wiki`) (`Concepteur #2 — Vague 14`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Authentification visiteur publique par site (`end-user-jwt.ts`, `cms-end-users.ts` sans fuite `passwordHash`, `GET /api/v1/public/:siteSlug/submissions`, résolution `ownerUserId` & `PATCH` par JWT dans `forms-routes`), entité `comment` liée + Webform `ajouter-commentaire` dans `social-community`, modération groupée `POST /api/v1/admin/sites/:siteSlug/submissions/bulk-moderate` + `cms_bulk_moderate_submissions` + `cms-enduser-portal.test.ts` (`194/194`).
- [x] **[ui-frontend]** Écran visiteur `/s/[siteSlug]/compte` (`compte.tsx` + `enduser-portal-screen.tsx` + `cms-enduser-portal-client.ts`, lien `Mon compte` dans `page-renderer.tsx`) avec inscription/connexion visiteur & édition propriétaire en 1 clic, cases à cocher & boutons `Approuver la sélection` / `Rejeter la sélection` dans `form-submissions-panel.tsx` + `enduser-portal.test.tsx` (`33` fichiers / `122/122`).
- [x] **[core-engine]** CLI `realstack forms bulk-moderate` (`30/30`) & normalisation SDUI `normalizeCommentThread` (`packages/expo-sdui`, `27/27`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/21-enduser-portal-comments.spec.ts` (`21` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcoltaf_2d7a4d`), `ci:local` vert (`194` backend, `34` harvester, `122` frontend, `30` CLI, `27` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` 4/4 (`0` erreur).

## Phase 17 — Export CSV Soumissions Webforms, Détails Social/Wiki Interactifs & Hygiène (`Concepteur #2 — Vague 15`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Endpoint `GET /api/v1/admin/sites/:siteSlug/forms/:uid/submissions/export?format=csv|json` (CSV RFC-4180 + neutralisation formules `csv-escape`), arbres `entity_detail` interactifs dans `recipes.ts` (`ui.reaction_bar` lié à `route_entity.id`/`likes` + `ui.form_embed` sur `/posts/:slug` et `/wiki/:slug`), + audit modularité `wc -l <= 100` & `cms-forms-export.test.ts` (`196/196`).
- [x] **[ui-frontend]** Bouton `Exporter CSV` dans `form-submissions-panel.tsx` (`cmsForms.exportSubmissions`), liaison `route_entity` sur `ReactionBarWidget` (`docId` + `likes` dynamiques sur pages détail `/s/:site/posts/*` & `/wiki/*`) + `forms-export-detail.test.tsx` (`34` fichiers / `124/124`).
- [x] **[core-engine]** CLI `realstack forms export-submissions <uid> [--format csv|json]` (`31/31`) & helper SDUI `serializeSubmissionSummary` (`packages/expo-sdui`, `28/28`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/22-forms-export-detail-reactions.spec.ts` (`22` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcp6ehf_cf7077`), `ci:local` vert (`196` backend, `34` harvester, `124` frontend, `31` CLI, `28` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` 3/3 (`0` erreur).

## Phase 18 — Fils de Commentaires Live, Transfert Complet (`forms` + `siteVariables`) & Presets Palette (`Concepteur #2 — Vague 16`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Builtin Canvas `ui.comment_list` (rendu SSR + validation Canvas, arbre `social-community` `/posts/:slug` incluant `ui.comment_list` + `wiki-knowledge` `/wiki/:slug` incluant `ui.wiki_toc`), parité complète **Data Transfer** (`exportBundle`/`importBundle` incluant `forms[]`, `siteVariables` & `themeTokens`), + `cms-transfer-comments.test.ts` (`199/199`).
- [x] **[ui-frontend]** Widget live `<CommentThreadWidget>` (`ui.comment_list` interrogeant les commentaires publiés par `postSlug` sur `/s/:site/posts/:slug` + Palette Canvas), présets palettes thématiques rapides 1-clic (`Océan Sombre`, `Ardoise Mi-sombre`, `Papier Clair`, `Néon Créatif`) dans `site-theme-editor.tsx` + `transfer-comments-presets.test.tsx` (`35` fichiers / `126/126`).
- [x] **[core-engine]** CLI `realstack transfer` / `export` validation bundle `forms` + `siteVariables` (`32/32`) & normalisation SDUI `CommentList` (`packages/expo-sdui`, `28/28`, `<= 100L`).
- [x] **[tests-e2e]** Spec `e2e/specs/23-comments-transfer-presets.spec.ts` (`23` specs) + passe Testeur-Contrôleur `gpt-6-luna` (`cx_mxcpmsvx_0da150`), `ci:local` vert (`199` backend, `34` harvester, `126` frontend, `32` CLI, `28` SDUI), PG `2/2`, QA `:3000` & DOM-only `:8081` 3/3 (`0` erreur).

## Phase 19 — Historique Wiki Public, Tri Commentaires & Audit Hygiène Global (`Concepteur #2 — Vague 17`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public sécurisé `GET /api/v1/render/:siteSlug/wiki-history/:slug` (`cms-wiki-history.ts`, historique révisions Wiki publié sans fuite secrète), builtin Canvas `ui.wiki_history` relié à `wiki-knowledge` `/wiki/:slug`, paramètre `?sort=asc|desc` sur listes commentaires + `wc -l <= 100` & `cms-wiki-history.test.ts` (**201/201**).
- [x] **[ui-frontend]** Widget Canvas `<WikiHistoryWidget>` (`ui.wiki_history` sur `/s/:site/wiki/:slug` affichant versions/dates + Palette Canvas) & tri/pagination (`Plus récents`/`Plus anciens`, `Afficher plus`) dans `<CommentThreadWidget>` + `wiki-history-comments.test.tsx` (**129/129**, 36 fichiers).
- [x] **[core-engine]** CLI `realstack audit hygiene` / `audit wiki-history` (`packages/cli`, **34/34**, `0` violations sur `635` fichiers) & normalisation SDUI `WikiHistory` (`packages/expo-sdui`, **28/28**).
- [x] **[tests-e2e]** Spec `e2e/specs/24-wiki-history-comments-sort.spec.ts` (`<= 100L`) + passe Testeur-Contrôleur `gpt-6-luna` + `ci:local` + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 20 — Clonage de Site 1-Clic, Flux Temps Réel SSE & RBAC Visiteurs (`Concepteur #2 — Vague 18`) [LIVRÉ ✓]
- [x] **[api-backend]** Clonage atomique `POST /api/v1/admin/sites/:siteSlug/clone` (`site-clone.ts` + `site-clone-canvas.ts` + fix `importSite` suppression `id` champs & copie `cards`/`views`/`navigation`), bus SSE temps réel `cms-realtime-feeds.ts` (`GET /api/v1/render/:siteSlug/events` & `/admin/sites/:siteSlug/forms/events` monté avant `forms/:uid`), gestion rôles visiteurs `PATCH .../end-users/:id/role` + `site-clone-sse-rbac.test.ts` (**204/204**).
- [x] **[ui-frontend]** `<SiteCloneCard>` (`Dupliquer ce site` dans Réglages Studio), attribution rapide rôles visiteurs (`end-users.tsx`), toggle `Flux temps réel` SSE dans `<FormSubmissionsPanel>` & `<CommentThreadWidget>`, correctif crash `RecursiveCard` (`activeTemplate?.slots`) + `site-clone-sse-rbac.test.tsx` (**132/132**, 37 fichiers).
- [x] **[core-engine]** CLI `realstack sites clone` & `realstack users role` (`packages/cli`, **35/35** tests) + helpers SDUI `parseSiteEventEnvelope` & `resolveEndUserCapabilities` (`packages/expo-sdui`, **30/30** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/25-site-clone-sse-rbac.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**837** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 21 — Mentions @, Notifications Temps Réel, RBAC Public Effectif & Aperçu Multi-Écrans (`Concepteur #2 — Vague 19`) [LIVRÉ ✓]
- [x] **[api-backend]** Migration additive `0022_cms_notifications.sql` (`ON DELETE RESTRICT`) + store/routes `cms-notifications.ts` (`@mentions` auto-détectés sur posts/commentaires/soumissions, `GET /api/v1/public/:siteSlug/notifications`, `POST .../notifications/read`, événement SSE `notification.created`) + enforcement `submitRole: 'roles'` vérifié (`403` vs `201`) + `notifications-mentions-rbac.test.ts` (**208/208**).
- [x] **[ui-frontend]** Builtin `ui.notification_bell` + `<NotificationFeedWidget>` dans `/s/[siteSlug]/compte` (`Non lues`, `Tout marquer lu`), `<StudioModePreviewBar>` & `<StudioPreviewSurface>` (`ThemeOverrideContext` : `Site actif / Sombre / Mi-sombre / Clair`) dans Canvas Studio + `notifications-mode-preview.test.tsx` (**134/134**, 38 fichiers).
- [x] **[core-engine]** Builtin SSR/registry `ui.notification_bell`, CLI `realstack notifications list|read` (`packages/cli`, **36/36** tests) & helpers SDUI `extractMentions` / `normalizeNotificationBellNode` (`packages/expo-sdui`, **32/32** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/26-mentions-notifications-rbac-enforce.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**851+** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 22 — Diffs & Restauration Wiki + Hashtags `#tag` Communautaires (`Concepteur #2 — Vague 20`) [LIVRÉ ✓]
- [x] **[api-backend]** Diffs de révisions sûrs dans `GET /api/v1/render/:siteSlug/wiki-history/:slug?includeDiff=1` (redaction champs secrets), extraction automatique `#hashtags` (`tag-extractor.ts` sur create/update `cms-documents.ts`) & filtrage `?tag=` dans `GET /api/v1/render/:siteSlug/search` + `wiki-diff-hashtags.test.ts` (**211/211**).
- [x] **[ui-frontend]** Bouton `Voir les changements` / `Masquer les changements` + aperçu diff `Avant`/`Après` dans `<WikiHistoryWidget>`, champ `Filtrer par #hashtag` & badges `#tag` cliquables dans `<SiteSearchBar>` + `wiki-diff-hashtags.test.tsx` (**137/137**, 39 fichiers).
- [x] **[core-engine]** CLI `realstack docs rollback <site> <entity> <docId> <rev>` & `realstack search --tag <tag>` (`packages/cli`, **38/38** tests) + helpers SDUI `extractHashtags` & `summarizeRevisionDiff` (`packages/expo-sdui`, **34/34** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/27-wiki-diff-restore-hashtags.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**856** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 23 — Sélecteur Mode Public Visiteur & Barre d'Avancement Multi-Étapes Webforms (`Concepteur #2 — Vague 21`) [LIVRÉ ✓]
- [x] **[api-backend]** Option `allowUserModeSwitch` sur `SiteTheme` (`site-theme.ts` & `cms-admin-site-theme.ts`) et validation stricte des bornes `minItems`/`maxItems` & sous-champs `repeater` dans `forms-logic.ts` + `theme-switcher-wizard.test.ts` (**213/213**).
- [x] **[ui-frontend]** Builtin `ui.theme_switcher` & `<ThemeModeSwitcher>` public (`Apparence` : `Sombre`/`Mi-sombre`/`Clair`, persistance `localStorage`, propagation `ThemeOverrideContext` sur `/s/:siteSlug/*`), barre de progression `[data-testid="wizard-progress"]` + étapes cliquables & bornes repeater dans `<FormEmbedWidget>` + `theme-switcher-wizard.test.tsx` (**139/139**, 40 fichiers).
- [x] **[core-engine]** Builtin `ui.theme_switcher` SSR/registry (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack theme mode <siteSlug> <dark|dim|light>` (`packages/cli`, **40/40** tests) & helpers SDUI `resolveVisitorThemeMode`/`normalizeThemeSwitcherNode` (`packages/expo-sdui`, **36/36** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/28-visitor-theme-switcher-wizard.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**863** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 24 — Favoris/Bookmarks Visiteurs & Import/Export Schémas Webform (`Concepteur #2 — Vague 22`) [LIVRÉ ✓]
- [x] **[api-backend]** Migration additive `0023_cms_bookmarks.sql` (`ON DELETE RESTRICT`) + store/routes `/api/v1/public/:siteSlug/bookmarks` (JWT visiteur `GET`/`POST`/`DELETE`), et endpoints portables `POST .../forms/import` (enregistré avant `forms/:uid`) & `GET .../forms/:uid/export` (`forms-schema-io.ts`) + `bookmarks-form-schema-io.test.ts` (**215/215**).
- [x] **[ui-frontend]** Section `Mes favoris` & `Retirer` dans `/s/[siteSlug]/compte`, bouton `🔖 Sauvegarder` dans `<ReactionBarWidget>`, et boutons `Exporter JSON` / `Importer formulaire JSON` dans Studio Webforms (`form-builder.tsx`) + `bookmarks-form-schema-io.test.tsx` (**142/142**, 41 fichiers).
- [x] **[core-engine]** CLI `realstack forms export-schema` / `import-schema` (`packages/cli`, **42/42** tests) & helper SDUI `normalizeBookmarkList` (`packages/expo-sdui`, **38/38** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/29-bookmarks-form-schema-io.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**875** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 25 — Vague d'Hygiène, Factorisation & Profils Contributeurs `@handle` (`Concepteur #2 — Vague 23`) [LIVRÉ ✓]
- [x] **[api-backend]** Factorisation commune `extractSocialTokens` (`social-tokens.ts` partagé entre `notification-store.ts` et `tag-extractor.ts`), endpoint public `GET /api/v1/render/:siteSlug/authors/:handle` (`cms-authors.ts`, documents publiés + agrégation likes sans fuite brouillon/email) + `author-profile-hygiene.test.ts` (**217/217**).
- [x] **[ui-frontend]** Route `/s/[siteSlug]/membre/[handle]` + `<AuthorProfileWidget>` (`ui.author_profile`) & liens cliquables sur noms d'auteurs dans `<CommentThreadWidget>` + `author-profile-hygiene.test.tsx` (**144/144**, 42 fichiers).
- [x] **[core-engine]** Builtin `ui.author_profile` (`builtin-components.ts` & `ssr-canvas-html.ts`), CLI `realstack authors show <siteSlug> <handle>` (`packages/cli`, **43/43** tests) & helper SDUI `normalizeAuthorProfile` (`packages/expo-sdui`, **40/40** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/30-author-profile-hygiene.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**886** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 26 — Rétroliens Wiki (`[[slug]]`) & Statistiques Webforms en Temps Réel (`Concepteur #2 — Vague 24`) [LIVRÉ ✓]
- [x] **[api-backend]** Rétroliens Wiki publics `GET /api/v1/render/:siteSlug/wiki-backlinks/:slug` (`cms-wiki-backlinks.ts` avec `redactPublicDocument`, `[[slug]]` & `/wiki/:slug` sans fuite brouillon), statistiques formulaires `GET /api/v1/admin/sites/:siteSlug/forms/:uid/stats` (`forms-stats-routes.ts` par statut & moyennes/sommes numériques) + `wiki-backlinks-form-stats.test.ts` (**220/220**).
- [x] **[ui-frontend]** Builtin `ui.wiki_backlinks` & `<WikiBacklinksWidget>` (`Liens entrants`), cartes statistiques dans `<FormSubmissionsPanel>` (`Total`, `Publiés`, `En attente`, `Moyenne ...`) & liens cliquables `@handle`/`#tag` dans `<CommentThreadWidget>` + `wiki-backlinks-form-stats.test.tsx` (**147/147**, 43 fichiers).
- [x] **[core-engine]** Builtin `ui.wiki_backlinks` (`builtin-components.ts`, `ssr-canvas-html.ts` & recette `wiki-knowledge`), CLI `realstack forms stats <siteSlug> <uid>` (`packages/cli`, **44/44** tests) & helpers SDUI `extractWikiLinks`/`normalizeFormStats` (`packages/expo-sdui`, **42/42** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/31-wiki-backlinks-form-stats.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**895** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 27 — Interpolation `{{var.*}}` Live SPA & File Globale de Modération Webforms (`Concepteur #2 — Vague 25`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint global `GET /api/v1/admin/sites/:siteSlug/submissions?moderationStatus=` (`forms-global-submissions.ts`, enrichi `formUid`/`formName`), résolution `siteVariables` live SPA (`cms-render.ts`), montage inconditionnel `/api/v1/plugins` (`bootstrap-app-routes.ts`, fin du 404 Studio quand `ENABLED_PLUGINS=""`) + `live-vars-global-moderation.test.ts` (**222/222**).
- [x] **[ui-frontend]** Contexte `SiteVarsContext` & interpolation `{{var.*}}` client (`site-vars-context.ts`, `page-renderer.tsx`, `canvas-widgets.tsx`) + panneau `<ModerationQueuePanel>` (`File de modération globale` multi-formulaires 1-clic dans `/studio/[siteSlug]/forms`) + `live-vars-global-moderation.test.tsx` (**149/149**, 44 fichiers).
- [x] **[core-engine]** CLI `realstack forms pending <siteSlug>` (`packages/cli`, **46/46** tests) & helper SDUI `interpolateCanvasTreeVars` (`packages/expo-sdui`, **44/44** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/32-live-vars-global-moderation.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**904** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 28 — Réordonnancement Repeater Webform & Audit Complet Routes Studio (`Concepteur #2 — Vague 26`) [LIVRÉ ✓]
- [x] **[api-backend]** Réordonnancement champs/étapes `PATCH /api/v1/admin/sites/:siteSlug/forms/:uid/reorder` (`forms-reorder-routes.ts`) & suite de parité montage app avec `ENABLED_PLUGINS=""` (`routes-mount-parity.test.ts`) (**224/224**).
- [x] **[ui-frontend]** Boutons `↑`/`↓` (`Monter la ligne`/`Descendre la ligne`) dans `<Repeater>` (`form-embed-widget.tsx`), réordonnancement étapes dans `<FormBuilder>`, respect fidèle des couleurs personnalisées & synchronisation `--rs-bg`/`--rs-surface`/`--rs-text`/`--rs-border`/`--rs-accent` sur `<html>` (`theme-mode-switcher.tsx` & `page-renderer.tsx`) + `repeater-reorder-routes.test.tsx` (**152/152**, 45 fichiers).
- [x] **[core-engine]** CLI `realstack audit routes` (`packages/cli`, **47/47** tests) & helpers SDUI `reorderItems`/`resolveThemePaletteWithCustom` (`packages/expo-sdui`, **46/46** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/33-studio-routes-repeater-reorder.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**912** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 29 — Manifeste Public App `manifest.json` & Aperçu Live Thème/Variables Studio (`Concepteur #2 — Vague 27`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/manifest.json` (`cms-manifest.ts`, `ETag`/304, thème, `customVars`, pages publiées sans fuite brouillon/secret) + normalisation URLs vides `""` dans `cms-admin-site-theme.ts` (`PATCH .../theme` 200 sans erreur 400) + `theme-preview-manifest.test.ts` (**225/225**).
- [x] **[ui-frontend]** Carte `<ThemeLivePreviewCard>` (`[data-testid="theme-live-preview"]`), toggle `Autoriser les visiteurs à changer de mode` & gestion d'erreur save dans `site-theme-editor.tsx` (`theme.tsx`, clés uniques `preview-*`) + `theme-preview-manifest.test.tsx` (**154/154**, 46 fichiers).
- [x] **[core-engine]** CLI `realstack manifest <siteSlug>` (`packages/cli`, **48/48** tests) & helper SDUI `normalizePublicManifest` (`packages/expo-sdui`, **48/48** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/34-theme-preview-manifest.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**921** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 30 — Télémétrie Communauté Public `ui.community_stats` & Durcissement Final (`Concepteur #2 — Vague 28`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/community-stats` (`cms-community-stats.ts` : compteurs `publishedPosts`, `publishedWikiPages`, `publishedComments`, `totalLikes`, `contributorsCount` sur documents publiés uniquement, zéro fuite brouillon/secret) + test régression HTTP 200 `PATCH .../theme` URLs vides (`community-stats-theme-fix.test.ts`, **227/227**).
- [x] **[ui-frontend]** Builtin `ui.community_stats` & widget `<CommunityStatsWidget>` (`Palette`/`PropsInspector`/`CanvasWidgets`), capture d'erreur save dans `site-variables-editor.tsx`, lien `theme-manifest-link` dans `theme-live-preview-card.tsx`, notice persistante `theme-save-notice` sans démontage dans `theme.tsx` + `community-stats.test.tsx` (**157/157**, 47 fichiers).
- [x] **[core-engine]** Builtin `ui.community_stats` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community stats <siteSlug>` (`packages/cli`, **49/49** tests) & helper SDUI `normalizeCommunityStats` (`packages/expo-sdui`, **50/50** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/35-community-stats-manifest-link.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction test PATCH 200 & spec `/stats-live`) + `audit hygiene` (**929** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 31 — Vague d'Hygiène, Factorisation Résumés Publics & Fil Tendance `ui.trending_feed` (`Concepteur #2 — Vague 29`) [LIVRÉ ✓]
- [x] **[api-backend]** Factorisation du résumé public de documents (`backend/src/cms/documents/public-doc-summary.ts` partagé entre `cms-authors.ts`, `cms-wiki-backlinks.ts`, `cms-trending.ts`, avec conservation booléenne stricte `pinned === true` post-rédaction) + endpoint public `GET /api/v1/render/:siteSlug/trending?entity=&limit=` (`cms-trending.ts`, classement publié épinglés + `likes * 2`, zéro brouillon) + `trending-feed-hygiene.test.ts` (**229/229**).
- [x] **[ui-frontend]** Builtin `ui.trending_feed` & widget `<TrendingFeedWidget>` (Canvas `Palette`/`PropsInspector`/`CanvasWidgets` + client `cmsCommunity.trendingFeed` + badge `Épinglé` & liens publiés `/s/:siteSlug/...`) + `trending-feed.test.tsx` (**159/159**, 48 fichiers).
- [x] **[core-engine]** Builtin `ui.trending_feed` (`builtin-components.ts`, `ssr-canvas-html.ts`), dispatch `realstack community stats|trending <siteSlug>` (`bin/realstack.mjs`, **50/50** tests CLI) & helper SDUI `normalizeTrendingFeed` (`packages/expo-sdui`, **51/51** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/36-trending-feed-hygiene.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**935** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 32 — Annuaire Contributeurs `ui.contributors_grid` & Récapitulatif de Soumission Webform (`Concepteur #2 — Vague 30`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/contributors?limit=24` (`cms-contributors.ts` réutilisant `public-doc-summary.ts` & `collectAuthorHandles` : classement agrégé `{ handle, displayName, postCount, wikiCount, totalLikes }` sur documents publiés uniquement, zéro brouillon) + `contributors-directory.test.ts` (**230/230**).
- [x] **[ui-frontend]** Builtin `ui.contributors_grid` & widget `<ContributorsGridWidget>` (`CanvasWidgets`/`Palette`/`PropsInspector`, liens `/s/[siteSlug]/membre/[handle]`) + carte récapitulative `[data-testid="form-submission-summary"]` post-envoi (`Référence #id`, statut modération & valeurs soumises) dans `form-embed-widget.tsx` (`<= 100L`) + `contributors-form-summary.test.tsx` (**161/161**, 49 fichiers).
- [x] **[core-engine]** Builtin `ui.contributors_grid` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community contributors <siteSlug> [--limit <n>]` (`packages/cli`, **51/51** tests) & helper SDUI `normalizeContributorsGrid` (`packages/expo-sdui`, **52/52** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/37-contributors-form-summary.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**940** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 33 — Nuage de Tags `#hashtags` `ui.tag_cloud` & Normalisation Handles Auteurs (`Concepteur #2 — Vague 31`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/tags?limit=30` (`cms-tags.ts` réutilisant `mergeHashtags` & `redactPublicDocument` sans fuite brouillon) + `slugifyHandle` (`public-doc-summary.ts`) partagé entre `cms-contributors.ts` et `cms-authors.ts` (résolution `/authors/equipe-technique` 200) + `tag-cloud-handles.test.ts` (**232/232**).
- [x] **[ui-frontend]** Builtin `ui.tag_cloud` & widget `<TagCloudWidget>` (`[data-testid="tag-cloud-widget"]`, badges `#tag (count)` interactifs déclenchant `searchPublic` inline) + garde handle valide dans `<ContributorsGridWidget>` + `tag-cloud.test.tsx` (**163/163**, 50 fichiers).
- [x] **[core-engine]** Builtin `ui.tag_cloud` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community tags <siteSlug> [--limit <n>]` (`packages/cli`, **52/52** tests) & helper SDUI `normalizeTagCloud` (`packages/expo-sdui`, **53/53** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/38-tag-cloud-handles.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction suite Vitest complète) + `audit hygiene` (**945** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 34 — Navigation Précédent/Suivant `ui.doc_neighbors` & Aperçu Interactif Studio Webforms (`Concepteur #2 — Vague 32`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/neighbors/:entityUid/:slug` (`cms-neighbors.ts` réutilisant `summarizePublicDoc` : retourne `{ siteSlug, entityUid, slug, prev, next }` trié sur documents publiés par `order`/`createdAt` sans fuite brouillon) + `doc-neighbors.test.ts` (**234/234**).
- [x] **[ui-frontend]** Builtin `ui.doc_neighbors` & widget `<DocNeighborsWidget>` (`[data-testid="doc-neighbors-widget"]`, liens `← Précédent` / `Suivant →` dans `CanvasWidgets`/`Palette`/`PropsInspector`) + prop `previewForm` sur `<FormEmbedWidget>` & bouton `Aperçu interactif` (`[data-testid="form-studio-preview"]`, calcul live & simulation locale) dans `form-builder.tsx` (`<= 100L`) + `doc-neighbors-form-preview.test.tsx` (**165/165**, 51 fichiers).
- [x] **[core-engine]** Builtin `ui.doc_neighbors` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community neighbors <siteSlug> <entityUid> <slug>` (`packages/cli`, **53/53** tests) & helper SDUI `normalizeDocNeighbors` (`packages/expo-sdui`, **54/54** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/39-doc-neighbors-form-preview.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**950** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 35 — Fil Chronologique Public `ui.activity_feed` (`Concepteur #2 — Vague 33`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/activity?kind=&limit=20` (`cms-activity.ts` réutilisant `summarizePublicDoc` : flux chronologique publié multi-entités `post`/`wiki`/`comment` trié par date décroissante sans fuite brouillon) + `activity-feed.test.ts` (**235/235**).
- [x] **[ui-frontend]** Builtin `ui.activity_feed` & widget `<ActivityFeedWidget>` (`[data-testid="activity-feed-widget"]`, filtres `Tout`/`Posts`/`Wiki`/`Commentaires` + liens cliquables dans `CanvasWidgets`/`Palette`/`PropsInspector`) + `activity-feed.test.tsx` (**166/166**, 52 fichiers).
- [x] **[core-engine]** Builtin `ui.activity_feed` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community activity <siteSlug> [--kind <k>] [--limit <n>]` (`packages/cli`, **54/54** tests) & helper SDUI `normalizeActivityFeed` (`packages/expo-sdui`, **55/55** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/40-activity-feed.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**955** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 36 — Hygiène Catalogue Canvas, Commentaires Imbriqués & Compteur Répétiteur (`Concepteur #2 — Vague 34`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/comments?postSlug=&entity=comment` (`cms-comments-thread.ts` réutilisant `summarizePublicDoc`, `slugifyHandle` & `redactPublicDocument` pour `parentId` hors schéma : arbre imbriqué profondeur `<= 3`, garde anti-cycles, documents publiés uniquement) + `threaded-comments.test.ts` (**237/237**).
- [x] **[ui-frontend]** Factorisation catalogue communautaire (`frontend/src/cms/studio/canvas/community-catalog.ts` partagé entre `palette.tsx` et `props-inspector.tsx`), affichage hiérarchique des réponses (`[data-testid="comment-reply-list"]` & compatibilité tests legacy) dans `comment-thread-widget.tsx`, et compteur live `[data-testid="repeater-count"]` dans `form-embed-widget.tsx` + `threaded-comments-hygiene.test.tsx` (**169/169**, 53 fichiers).
- [x] **[core-engine]** CLI `realstack community comments <siteSlug> [--post <slug>]` (`packages/cli`, **55/55** tests) & helper SDUI `normalizeCommentTree` (`packages/expo-sdui/src/comments-tree.mjs`, profondeur bornée `<= 3`, **56/56** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/41-threaded-comments-hygiene.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 3 fichiers Vitest sur place) + `audit hygiene` (**961** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 37 — Recherche & Modération Groupée Globale Webforms (`Concepteur #2 — Vague 35`) [LIVRÉ ✓]
- [x] **[api-backend]** Recherche `?q=` / `?formUid=` sur `GET /api/v1/admin/sites/:siteSlug/submissions` (`forms-global-submissions.ts`) & validation atomique multi-formulaires `POST /api/v1/admin/sites/:siteSlug/submissions/bulk-moderate` + `global-moderation-search.test.ts` (**239/239**).
- [x] **[ui-frontend]** Recherche live `?q=`, sélection multiple (`Tout sélectionner` / `Sélectionner`) & boutons groupés `Approuver la sélection` / `Rejeter la sélection` dans `<ModerationQueuePanel>` (`moderation-queue-panel.tsx` + `cms-forms-client.ts`) + `global-moderation-bulk-search.test.tsx` (**170/170**, 54 fichiers).
- [x] **[core-engine]** CLI `realstack forms pending <siteSlug> [--q <text>] [--form <uid>]` & `bulk-moderate` (`packages/cli`, **57/57** tests) + helper SDUI `filterModerationItems` (`packages/expo-sdui/src/moderation-filter.mjs`, **58/58** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/42-global-moderation-bulk-search.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 1 fichier) + `audit hygiene` (**967** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 38 — Contraste WCAG Thème Studio, Résumé Site `/summary` & Fil d'Ariane `ui.breadcrumbs_bar` (`Concepteur #2 — Vague 36`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint agrégé `GET /api/v1/render/:siteSlug/summary` (`cms-summary.ts` : site, thème + ratio contraste WCAG `contrastRatio`, compteurs publiés, top tags & top contributeurs en 1 appel sans fuite brouillon) + helper `contrastRatio(hexA, hexB)` (`site-theme.ts`) + `summary-wcag-contrast.test.ts` (**241/241**).
- [x] **[ui-frontend]** Badge ratio contraste WCAG live `[data-testid="theme-contrast-badge"]` (`Contraste texte/fond : X.X:1 ✓ AA` / `⚠ Faible`) dans `<ThemeLivePreviewCard>` + builtin `ui.breadcrumbs_bar` `<BreadcrumbsWidget>` (`[data-testid="breadcrumbs-bar"]`) dans `community-catalog.ts`/`CanvasWidgets` + `theme-contrast-breadcrumbs.test.tsx` (**172/172**, 55 fichiers).
- [x] **[core-engine]** Builtin `ui.breadcrumbs_bar` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community summary <siteSlug>` (`packages/cli`, **58/58** tests) + helpers SDUI `normalizeSiteSummary`/`contrastRatio` (`packages/expo-sdui/src/summary.mjs`, **60/60** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/43-theme-contrast-summary-breadcrumbs.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**974** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 39 — Profil Visiteur Éditable `PATCH /auth/me` & Bouton Favori Canvas `ui.bookmark_button` (`Concepteur #2 — Vague 37`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint visiteur `PATCH /api/v1/public/:siteSlug/auth/me` (`cms-end-users.ts`, JWT visiteur requis : mise à jour sûre `username` uniquement, rejet strict `roleSlug`/`blocked`/`email` et zéro fuite `passwordHash`) + `visitor-profile-update.test.ts` (**243/243**).
- [x] **[ui-frontend]** Édition pseudo visiteur (`Pseudo public` + `Mettre à jour le profil`) dans `/s/[siteSlug]/compte` (`enduser-portal-screen.tsx`, `cms-enduser-portal-client.ts`) + builtin `ui.bookmark_button` `<BookmarkButtonWidget>` (`[data-testid="bookmark-button-widget"]` dans `community-catalog.ts`/`CanvasWidgets`) + `visitor-profile-bookmark-widget.test.tsx` (**174/174**, 56 fichiers).
- [x] **[core-engine]** Builtin `ui.bookmark_button` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack users me <siteSlug> --token <jwt> [--username <u>]` (`packages/cli`, **60/60** tests) + helper SDUI `normalizeBookmarkButtonNode` (`packages/expo-sdui/src/bookmarks.mjs`, **61/61** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/44-visitor-profile-bookmark-widget.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 1 fichier) + `audit hygiene` (**978** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 40 — Export Markdown Public Wiki/Article & Widget `ui.markdown_export` (`Concepteur #2 — Vague 38`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/markdown/:entityUid/:slug` (`cms-markdown.ts` réutilisant `summarizePublicDoc` & `mergeHashtags` : rend `text/markdown; charset=utf-8` avec frontmatter YAML sûr, titre, auteur, tags & contenu string/RichText AST sur document publié uniquement sans fuite brouillon) + `markdown-export.test.ts` (**245/245**).
- [x] **[ui-frontend]** Builtin `ui.markdown_export` & widget `<MarkdownExportWidget>` (`[data-testid="markdown-export-widget"]`, lien/téléchargement `.md` dans `community-catalog.ts`/`CanvasWidgets` + `cmsCommunity.markdownUrl`) + `markdown-export.test.tsx` (**175/175**, 57 fichiers).
- [x] **[core-engine]** Builtin `ui.markdown_export` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack docs markdown <siteSlug> <entityUid> <slug>` (`packages/cli`, **62/62** tests) + helper SDUI `buildMarkdownDocument` (`packages/expo-sdui/src/markdown.mjs`, **62/62** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/45-wiki-markdown-export.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**986** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 41 — Partage Social/Wiki `ui.share_bar` & Audit Parité Builtins (`Concepteur #2 — Vague 39`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/share-meta?path=&title=` (`cms-share.ts` : URL canonique, `sharePath`, `/feed.xml`, `/feed.json`, `/manifest.json`, `/summary`) & audit automatisé de parité `BUILTIN_COMPONENTS` ↔ `renderCanvasNodes` (`share-bar-parity.test.ts`, **247/247**).
- [x] **[ui-frontend]** Builtin `ui.share_bar` & widget `<ShareBarWidget>` (`[data-testid="share-bar-widget"]`, bouton `Copier le lien` + retour `Lien copié !`, liens RSS/JSON Feed dans `community-catalog.ts`/`CanvasWidgets`) + `share-bar.test.tsx` (**177/177**, 58 fichiers).
- [x] **[core-engine]** Builtin `ui.share_bar` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community share <siteSlug> [--path <p>] [--title <t>]` (`packages/cli`, **63/63** tests) + helper SDUI `normalizeShareBarNode` (`packages/expo-sdui/src/share-bar.mjs`, **64/64** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/46-share-bar-parity.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 1 fichier) + `audit hygiene` (**993** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 42 — Navigation Dynamique `ui.site_nav` & Presets Thème Exportables (`Concepteur #2 — Vague 40`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoints `GET /api/v1/render/:siteSlug/navigation` (`cms-navigation.ts`, pages publiées sans fuite brouillon) & `GET .../theme/export` + `POST .../theme/import` (`cms-admin-site-theme.ts`, validation stricte sans `javascript:`/`eval`) + `theme-presets-site-nav.test.ts` (**249/249**).
- [x] **[ui-frontend]** Builtin `ui.site_nav` `<SiteNavWidget>` (`[data-testid="site-nav-widget"]` dans `community-catalog.ts`/`CanvasWidgets`), presets 1-clic (`Social Dark`, `Wiki Light`, `Studio Dim`) & `Exporter preset JSON` (`[data-testid="theme-export-json-btn"]`) dans `studio/[siteSlug]/theme.tsx` + `theme-presets-site-nav.test.tsx` (**179/179**, 59 fichiers).
- [x] **[core-engine]** Builtin `ui.site_nav` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community nav` & `realstack theme export|import` (`packages/cli`, **64/64** tests) + helper SDUI `normalizeSiteNavNode` (`packages/expo-sdui/src/site-nav.mjs`, **66/66** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/47-theme-presets-site-nav.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**1 000** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 43 — Statistiques de Lecture `ui.reading_stats` & Mot de Passe Visiteur (`Concepteur #2 — Vague 41`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/doc-stats/:entityUid/:slug` (`cms-doc-stats.ts` : `wordCount`, `readingMinutes`, `likes`, `commentsCount`, document publié uniquement sans fuite brouillon) & `POST /api/v1/public/:siteSlug/auth/password` (`cms-end-users.ts`, vérification `currentPassword` + Argon2id, zéro `passwordHash`) + `reading-stats-password.test.ts` (**251/251**).
- [x] **[ui-frontend]** Builtin `ui.reading_stats` `<ReadingStatsWidget>` (`[data-testid="reading-stats-widget"]` dans `community-catalog.ts`/`CanvasWidgets` + `cmsCommunity.docStats`) & carte `Changer mon mot de passe` (`[data-testid="visitor-password-form"]`) dans `enduser-portal-screen.tsx` + `reading-stats-password.test.tsx` (**181/181**, 60 fichiers).
- [x] **[core-engine]** Builtin `ui.reading_stats` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community doc-stats` + `realstack users password` (`packages/cli`, **65/65** tests) + helper SDUI `normalizeReadingStatsNode` (`packages/expo-sdui/src/reading-stats.mjs`, **68/68** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/48-reading-stats-password.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 2 fichiers) + `audit hygiene` (**1 008** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 44 — Encadré Wiki/Alerte `ui.callout_box` & Bilan Santé Site Studio (`Concepteur #2 — Vague 42`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint admin `GET /api/v1/admin/sites/:siteSlug/health` (`cms-site-health.ts` + `bootstrap-app-routes.ts` : entités, formulaires Webform, pages publiées, documents publiés, thème + ratio contraste WCAG `contrastRatio` & `wcagAA`, `webhooksCount`) + `callout-site-health.test.ts` (**253/253**).
- [x] **[ui-frontend]** Builtin `ui.callout_box` `<CalloutBoxWidget>` (`[data-testid="callout-box-widget"]`, variantes `info`/`tip`/`warning`/`success` par table uniforme dans `community-catalog.ts`/`CanvasWidgets`) + encart santé site (`[data-testid="site-health-card"]`) dans `studio/[siteSlug]/theme.tsx` + `callout-site-health.test.tsx` (**183/183**, 61 fichiers).
- [x] **[core-engine]** Builtin `ui.callout_box` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack audit site <siteSlug>` (`packages/cli`, **67/67** tests) + helper SDUI `normalizeCalloutBoxNode` (`packages/expo-sdui/src/callout-box.mjs`, **70/70** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/49-callout-site-health.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 2 fichiers) + `audit hygiene` (**1 016** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 45 — Annuaire Public Webforms `ui.forms_directory` & Vérification Finale Production (`Concepteur #2 — Vague 43`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/forms` (`cms-forms-directory.ts` monté dans `forms-public-routes.ts` : Webforms publiés uniquement sans fuite `contentMapping` ni brouillons) + `forms-directory.test.ts` (**254/254**).
- [x] **[ui-frontend]** Builtin `ui.forms_directory` `<FormsDirectoryWidget>` (`[data-testid="forms-directory-widget"]` dans `community-catalog.ts`/`CanvasWidgets` + `cmsCommunity.formsDirectory`) + `forms-directory.test.tsx` (**185/185**, 62 fichiers).
- [x] **[core-engine]** Builtin `ui.forms_directory` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community forms <siteSlug>` (`packages/cli`, **69/69** tests) + helper SDUI `normalizeFormsDirectoryNode` (`packages/expo-sdui/src/forms-directory.mjs`, **72/72** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/50-forms-directory.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**1 024** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 46 — Vague d'Hygiène, Factorisation Routeurs/Widgets & Audit Final (`Concepteur #2 — Vague 44`) [LIVRÉ ✓]
- [x] **[api-backend]** Découpage modulaire de `cms-render.ts` (`100L -> 57L` via `cms-render-community.ts` `25L`) & `bootstrap-app-routes.ts` (`98L -> 61L` via `bootstrap-admin-routes.ts` `29L`) par tables uniformes de montage + `render-hygiene-parity.test.ts` (**256/256**).
- [x] **[ui-frontend]** Refactorisation de `canvas-widgets.tsx` (`100L -> 41L`) via table uniforme `COMMUNITY_WIDGET_RENDERERS` dans `community-widgets.tsx` (`79L`) + `community-widgets-hygiene.test.tsx` (**186/186**, 63 fichiers).
- [x] **[core-engine]** Dispatch uniforme par tables `COMMUNITY_HANDLERS`/`FORMS_HANDLERS` dans `packages/cli/src/commands/community.mjs` (`75L`) et `forms.mjs` (`85L`) + `cli-dispatch-hygiene.test.mjs` (**71/71** tests CLI).
- [x] **[tests-e2e]** Spec `e2e/specs/51-full-cms-smoke.spec.ts` (`<= 100L`, parcours transverse Webform + Thème + Wiki/Social) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction `community-widgets-hygiene.test.tsx`) + `audit hygiene` (**1 030** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 47 — Recherche Facettée (`?sort=`) & Types Publics `/types` (`Concepteur #2 — Vague 45`) [LIVRÉ ✓]
- [x] **[api-backend]** Tri `?sort=relevance|recent|likes` sur `GET /api/v1/render/:siteSlug/search` (`cms-render-search.ts`, garde anti-brouillon + `likes`/`updatedAt`) & endpoint `GET /api/v1/render/:siteSlug/types` (`cms-public-types.ts` monté dans `cms-render-community.ts`) + `search-sort-types.test.ts` (**257/257**).
- [x] **[ui-frontend]** Client `publicTypes`/`searchPublic(..., sort)` (`cms-community-client.ts`) & puces tri/entité (`Pertinence`/`Récents`/`Populaires`, `[data-testid="search-sort-chips"]`, `[data-testid="search-entity-chips"]`) dans `<SiteSearchBar>` + `search-sort-types.test.tsx` (**187/187**, 64 fichiers).
- [x] **[core-engine]** Options `--sort`/`--entity` sur `realstack search` (`packages/cli`, **73/73** tests) + helpers SDUI `normalizeSearchResults`/`normalizePublicTypes` (`packages/expo-sdui/src/search-results.mjs`, **74/74** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/52-search-sort-types.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`, auto-correction 4 fichiers) + `audit hygiene` (**1 037** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).

## Phase 48 — Compteur Public Webforms `ui.form_stats` & Clôture 12h (`Concepteur #2 — Vague 46`) [LIVRÉ ✓]
- [x] **[api-backend]** Endpoint public `GET /api/v1/render/:siteSlug/forms/:uid/stats` (`cms-forms-directory.ts` : compteurs agrégés anonymes `{ siteSlug, uid, name, publishedSubmissions }` sans fuite PII/valeurs/brouillons, `404` sur brouillon/inconnu) + `forms-directory.test.ts` (**258/258**).
- [x] **[ui-frontend]** Builtin `ui.form_stats` `<FormStatsWidget>` (`[data-testid="form-stats-widget"]` dans `community-catalog.ts`/`community-widgets.tsx` + `cmsCommunity.publicFormStats`) + `form-stats-widget.test.tsx` (**188/188**, 65 fichiers).
- [x] **[core-engine]** Builtin `ui.form_stats` (`builtin-components.ts`, `ssr-canvas-html.ts`), CLI `realstack community form-stats <siteSlug> <uid>` (`packages/cli`, **74/74** tests) + helper SDUI `normalizePublicFormStatsNode` (`packages/expo-sdui/src/form-stats.mjs`, **76/76** tests).
- [x] **[tests-e2e]** Spec `e2e/specs/53-public-form-stats.spec.ts` (`<= 100L`) + `Testeur-Contrôleur` (`gpt-6-luna`) + `audit hygiene` (**1 042** fichiers `<= 100L`, `0` violation) + PG (`2/2`) + QA DOM-only `:8081` (`0` erreurs) & `neon-prod-verify` (`6/6`).


## Phase 49 — Analytics Privacy-First, Campagnes UTM & Télémétrie Conversions (Umami MIT) (`Concepteur #3 — Vague 47`) [LIVRÉ ✓]
- [x] **[core-engine]** Migration SQL `0024_cms_analytics.sql` + schéma Drizzle `schema-analytics.ts` + `AnalyticsStore` (`InMemoryAnalyticsStore` & `PgAnalyticsStore`) + builtin `ui.popular_pages` (`builtin-components.ts`, `ssr-canvas-html.ts`) + CLI `realstack analytics` (`packages/cli`) + helper SDUI `packages/expo-sdui/src/analytics.mjs` & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques `POST /api/v1/render/:siteSlug/collect` & `GET /api/v1/render/:siteSlug/popular-pages` (`cms-analytics-public.ts`) + routes admin `GET /api/v1/admin/sites/:siteSlug/analytics/summary` & `/export` (`cms-analytics-admin.ts`), câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests `analytics-telemetry.test.ts` + `analytics-pg.test.ts`.
- [x] **[ui-frontend]** Client `cms-analytics-client.ts`, écran Studio `/studio/[siteSlug]/analytics` (`analytics.tsx`, `analytics-panel.tsx`, `analytics-charts.tsx`, lien dans `plus-menu.ts` & `_layout.tsx`), widget `<PopularPagesWidget>` (`ui.popular_pages`), auto-pageview sans cookie sur `/s/[siteSlug]/[...path].tsx` & tests `analytics-studio-widget.test.tsx`.
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/54-privacy-analytics.spec.ts` (`<= 100L`, collecte pageview/event/UTM, `/popular-pages`, `/analytics/summary`, Studio `/studio/:siteSlug/analytics` & widget `ui.popular_pages`).


## Phase 50 — Commerce Headless, Panier, Coupons, Commandes & Webhooks Paiement (`Concepteur #3 — Vague 48`) [LIVRÉ ✓]
- [x] **[core-engine]** Migration SQL `0025_cms_commerce.sql` + schéma Drizzle `schema-commerce.ts` + `CommerceStore` (`InMemoryCommerceStore` & `PgCommerceStore`) + builtin `ui.product_catalog` (`builtin-components.ts`, `ssr-canvas-html.ts`) + CLI `realstack commerce` (`packages/cli`) + helper SDUI `packages/expo-sdui/src/commerce.mjs` & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques `GET /render/:siteSlug/products`, `POST /render/:siteSlug/cart`, `POST /render/:siteSlug/checkout`, `POST /render/:siteSlug/webhooks/payment` (`cms-commerce-public.ts`) + routes admin `/admin/sites/:siteSlug/commerce/*` (`cms-commerce-admin.ts`), câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests `commerce-checkout.test.ts`.
- [x] **[ui-frontend]** Client `cms-commerce-client.ts`, écran Studio `/studio/[siteSlug]/commerce` (`commerce.tsx`, `commerce-panel.tsx`, `plus-menu.ts`, `_layout.tsx`), widget `<ProductCatalogWidget>` (`ui.product_catalog` dans `community-catalog.ts` & `community-widgets.tsx`) & tests `commerce-studio-widget.test.tsx`.
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/55-headless-commerce.spec.ts` (`<= 100L`, produit, coupon, panier, checkout, commandes admin & Studio `/studio/:siteSlug/commerce`).


## Phase 51 — Newsletters, Segments CRM & Campagnes Automatisées (`Concepteur #3 — Vague 49`) [LIVRÉ ✓]
- [x] **[core-engine]** Migration SQL `0026_cms_crm_newsletters.sql` + schéma Drizzle `schema-crm.ts` + `CrmStore` (`InMemoryCrmStore` & `PgCrmStore`) + builtin `ui.newsletter_signup` (`builtin-components.ts`, `ssr-canvas-html.ts`) + CLI `realstack crm` (`packages/cli`) + helper SDUI `packages/expo-sdui/src/crm.mjs` & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques `POST /render/:siteSlug/newsletter/subscribe` & `GET /render/:siteSlug/newsletter/unsubscribe` (`cms-crm-public.ts`) + routes admin `/admin/sites/:siteSlug/crm/*` (`cms-crm-admin.ts`), câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests `crm-newsletters.test.ts`.
- [x] **[ui-frontend]** Client `cms-crm-client.ts`, écran Studio `/studio/[siteSlug]/crm` (`crm.tsx`, `crm-panel.tsx`, `plus-menu.ts`, `_layout.tsx`), widget `<NewsletterSignupWidget>` (`ui.newsletter_signup` dans `community-catalog.ts` & `community-widgets.tsx`) & tests `crm-studio-widget.test.tsx`.
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/56-crm-newsletters.spec.ts` (`<= 100L`, inscription, contacts admin, campagne segmentée, désinscription & Studio `/studio/:siteSlug/crm`).


## Phases 52–54 — Méga-Lot Multi-Familles : Booking SaaS · Fédération/Connecteurs · Automatisations (`Concepteur #3 — Vague 50`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0027_cms_bookings.sql`, `0028_cms_connectors.sql`, `0029_cms_automations.sql` + schémas Drizzle (`schema-bookings.ts`, `schema-connectors.ts`, `schema-automations.ts`) + Stores (`InMemory` & `Pg`) + builtins `ui.booking_calendar` & `ui.federated_feed` + CLI (`bookings`, `connectors`, `automations`) + SDUI (`bookings.mjs`, `connectors.mjs`, `automations.mjs`) & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour Booking (`/render/:site/bookings*`, `/admin/sites/:site/bookings*`), Connecteurs (`/admin/sites/:site/connectors*`, `/render/:site/federated-feed`), Automatisations (`/admin/sites/:site/automations*`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests (`bookings.test.ts`, `connectors.test.ts`, `automations.test.ts`).
- [x] **[ui-frontend]** Clients API (`cms-bookings-client.ts`, `cms-connectors-client.ts`, `cms-automations-client.ts`), écrans Studio (`/studio/[siteSlug]/bookings`, `/connectors`, `/automations` + `_layout.tsx` & `plus-menu.ts`), widgets Canvas (`<BookingCalendarWidget>`, `<FederatedFeedWidget>`) & tests (`bookings-studio.test.tsx`, `connectors-automations.test.tsx`).
- [x] **[tests-e2e]** Specs Playwright `e2e/specs/57-saas-booking.spec.ts`, `58-federation-connectors.spec.ts`, `59-event-automations.spec.ts` (`<= 100L` chacun).


## Phases 55–59 — Méga-Vague 5 Familles : Abonnements · LMS · Tickets · Sondages/Événements · Flags/RGPD (`Concepteur #3 — Vague 51`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0030_cms_subscriptions.sql`..`0034_cms_flags_gdpr.sql` + schémas Drizzle (`schema-subscriptions.ts`, `schema-courses.ts`, `schema-tickets.ts`, `schema-events.ts`, `schema-flags.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.pricing_table`, `ui.course_catalog`, `ui.support_portal`, `ui.live_poll`, `ui.event_rsvp`) + 5 CLI (`subscriptions`, `courses`, `tickets`, `events`, `flags`) + 5 SDUI & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/render/:site/plans|subscribe|courses|tickets|polls|events|flags|gdpr*` et `/admin/sites/:site/subscriptions|courses|tickets|events|flags*`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests (`subscriptions.test.ts`, `courses.test.ts`, `tickets.test.ts`, `events.test.ts`, `flags-gdpr.test.ts`).
- [x] **[ui-frontend]** 5 clients API (`cms-{subscriptions,courses,tickets,events,flags}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{subscriptions,courses,tickets,events,flags}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas + tests (`subscriptions-courses.test.tsx`, `tickets-events-flags.test.tsx`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{60-subscriptions-billing,61-lms-courses,62-support-tickets,63-polls-events,64-flags-gdpr}.spec.ts` (`<= 100L` chacun).


## Phases 60–64 — Méga-Vague 5 Familles : Affiliés · Roadmap/Changelog · Job Board · Galeries · Clés API & Usage (`Concepteur #3 — Vague 52`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0035_cms_affiliates.sql`..`0039_cms_api_keys.sql` + schémas Drizzle (`schema-affiliates.ts`, `schema-roadmap.ts`, `schema-jobs.ts`, `schema-galleries.ts`, `schema-apikeys.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.affiliate_portal`, `ui.public_roadmap`, `ui.changelog_feed`, `ui.job_board`, `ui.media_gallery`) + 5 CLI (`affiliates`, `roadmap`, `jobs`, `galleries`, `apikeys`) + 5 SDUI & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/render/:site/affiliates|roadmap|changelog|jobs|galleries*` et `/admin/sites/:site/affiliates|roadmap|jobs|galleries|api-keys*`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & tests (`affiliates.test.ts`, `roadmap.test.ts`, `jobs.test.ts`, `galleries.test.ts`, `apikeys.test.ts`).
- [x] **[ui-frontend]** 5 clients API (`cms-{affiliates,roadmap,jobs,galleries,apikeys}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{affiliates,roadmap,jobs,galleries,api-keys}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas + tests (`affiliates-roadmap.test.tsx`, `jobs-galleries-apikeys.test.tsx`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{65-affiliates-referrals,66-roadmap-changelog,67-job-board,68-media-galleries,69-api-keys-usage}.spec.ts` (`<= 100L` chacun).


## Phases 65–70 — Méga-Vague 6 Familles : Devis B2B · Glossaire/FAQ · Annuaire/Avis · Shortlinks/QR · Alertes · Audit SEO/a11y (`Concepteur #3 — Vague 53`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0040_cms_quotes.sql`..`0045_cms_seo_audits.sql` + schémas Drizzle (`schema-quotes.ts`, `schema-knowledge.ts`, `schema-directory.ts`, `schema-shortlinks.ts`, `schema-alerts.ts`, `schema-seoaudit.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.quote_request`, `ui.glossary_index`, `ui.faq_accordion`, `ui.directory_grid`, `ui.shortlink_qr`) + 6 CLI + 6 SDUI & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour les 6 familles (`/render/:site/quotes|knowledge|directory|r/:code|seo-audit*` et `/admin/sites/:site/quotes|knowledge|directory|shortlinks|alerts|seo-audit*`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & 6 tests backend.
- [x] **[ui-frontend]** 6 clients API, 6 écrans Studio (`/studio/[siteSlug]/{quotes,knowledge,directory,shortlinks,alerts,seo-audit}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas + tests (`quotes-knowledge-directory.test.tsx`, `shortlinks-alerts-seo.test.tsx`).
- [x] **[tests-e2e]** 6 specs Playwright `e2e/specs/{70-b2b-quotes,71-glossary-faq,72-directory-reviews,73-shortlinks-qr,74-alerts-monitoring,75-seo-a11y-audit}.spec.ts` (`<= 100L` chacun).


## Phases 71–76 — Méga-Vague 6 Familles : Gamification · Forum Q&A · Crowdfunding · Chat Live · Planificateur · OpenAPI/MCP (`Concepteur #3 — Vague 54`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0046_cms_gamification.sql`..`0050_cms_scheduler.sql` + schémas Drizzle + Stores (`InMemory` & `Pg`) + 4 builtins Canvas (`ui.leaderboard`, `ui.qa_forum`, `ui.fundraiser_card`, `ui.live_chat`) + 5 CLI + 5 SDUI & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/render/:site/badges|qa|fundraisers|chat|scheduler*` et `/admin/sites/:site/...`) + OpenAPI/MCP sync (`openapi-paths-extra.ts`, outils MCP) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & 5 tests backend.
- [x] **[ui-frontend]** 5 clients API, 5 écrans Studio (`/studio/[siteSlug]/{gamification,qa,fundraisers,chat,scheduler}` + `_layout.tsx` & `plus-menu.ts`), 4 widgets Canvas + tests (`gamification-qa-fundraisers.test.tsx`, `chat-scheduler.test.tsx`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{76-gamification-badges,77-qa-forum,78-fundraisers-pledges,79-live-chat,80-editorial-scheduler}.spec.ts` (`<= 100L` chacun).


## Phases 77–81 — Méga-Vague 5 Familles : Enquêtes NPS · Coffre Partage · Petites Annonces · Certificats · Hygiène & Docs (`Concepteur #3 — Vague 55`) [LIVRÉ ✓]
- [x] **[core-engine]** Migrations `0051_cms_surveys.sql`..`0054_cms_certificates.sql` + schémas Drizzle + Stores (`InMemory` & `Pg`) + 4 builtins Canvas (`ui.nps_survey`, `ui.secure_vault`, `ui.classifieds_board`, `ui.certificate_verify`) + 4 CLI + 4 SDUI & tests CLI/SDUI.
- [x] **[api-backend]** Routes publiques & admin pour les 4 familles (`/render/:site/surveys|vault|classifieds|verify*` et `/admin/sites/:site/...`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` & 4 tests backend.
- [x] **[ui-frontend]** 4 clients API, 4 écrans Studio (`/studio/[siteSlug]/{surveys,vault,classifieds,certificates}` + `_layout.tsx` & `plus-menu.ts`), 4 widgets Canvas + tests (`surveys-vault.test.tsx`, `classifieds-certificates.test.tsx`).
- [x] **[tests-e2e]** 4 specs Playwright `e2e/specs/{81-nps-surveys,82-secure-vault,83-classifieds-board,84-verifiable-certificates}.spec.ts` (`<= 100L` chacun).


## Phases 82–87 — Méga-Vague 6 Familles : Email Studio · E-Signatures · Redirections 301/410 · Licences & Digital · Podcasts RSS · OpenAPI/MCP & QA Live (`Concepteur #3 — Vague 56`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migrations SQL `0055_cms_email_templates.sql`..`0059_cms_podcasts.sql` (`ON DELETE RESTRICT`, `0057` `cms_redirect_rules`) + schémas Drizzle (`schema-emails.ts`, `schema-esign.ts`, `schema-redirects.ts`, `schema-licenses.ts`, `schema-podcasts.ts`) + Stores (`InMemory` & `Pg`) + builtins Canvas (`ui.esign_portal`, `ui.license_checker`, `ui.podcast_player`) + 5 CLI (`emails`, `esign`, `redirects`, `licenses`, `podcasts`) + 5 SDUI (`packages/expo-sdui/src/{emails,esign,redirects,licenses,podcasts}.mjs`) & tests CLI/SDUI (`<= 100L`).
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/admin/sites/:siteSlug/{email-templates,email-logs,esign,redirects,licenses,podcasts}*` et `/render/:siteSlug/{esign,resolve-redirect,licenses,podcasts}*`) + OpenAPI/MCP sync + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` (`<= 80L`) & 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** 5 clients API (`cms-{emails,esign,redirects,licenses,podcasts}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{emails,esign,redirects,licenses,podcasts}` + `_layout.tsx` & `plus-menu.ts`), 3 widgets Canvas (`ui.esign_portal`, `ui.license_checker`, `ui.podcast_player`) & tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{85-email-templates,86-esignatures,87-redirects-manager,88-digital-licenses,89-podcasts-rss}.spec.ts` (`<= 100L` chacun) + QA live `:3000` & BrowserOS neo DOM-only `:8082` (`0` erreur) + `ci:local` vert & `neon-prod-verify` (`12/12`).


## Phases 88–93 — Méga-Vague 6 Familles : Status Page · A/B Experiments · Syndication Sociale · Portail Client/Jalons · Facturation HTML · OpenAPI/MCP & QA (`Concepteur #3 — Vague 57`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migrations SQL `0060_cms_status_pages.sql`..`0064_cms_invoices.sql` (`ON DELETE RESTRICT`) + schémas Drizzle (`schema-status-page.ts`, `schema-experiments.ts`, `schema-social.ts`, `schema-portal.ts`, `schema-invoices.ts`, ré-exportés dans `schema.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.status_board`, `ui.ab_variant`, `ui.social_feed`, `ui.client_portal`, `ui.invoice_viewer`) + 5 CLI (`status-page`, `experiments`, `social`, `portal`, `invoices`) + 5 SDUI (`packages/expo-sdui/src/{status-page,experiments,social,portal,invoices}.mjs`) & tests CLI/SDUI (`<= 100L`).
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/admin/sites/:siteSlug/{status,experiments,social,projects,invoices}*` et `/render/:siteSlug/{status,experiments,social,portal,invoices}*`) + OpenAPI/MCP sync (`cms-mcp-feature-tools-v2.ts`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` (`<= 100L`) & 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** 5 clients API (`cms-{status-page,experiments,social,portal,invoices}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{status-page,experiments,social,portal,invoices}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas (`status-board-widget.tsx`, `ab-variant-widget.tsx`, `social-feed-widget.tsx`, `client-portal-widget.tsx`, `invoice-viewer-widget.tsx`) & tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{90-status-page,91-ab-experiments,92-social-syndication,93-client-portal,94-invoices}.spec.ts` (`<= 100L` chacun) + `ci:local` 100 % vert + `0` fichier code `> 100L`.


## Phases 94–99 — Méga-Vague 6 Familles : Geo Store Locator · Consent CMP · Feedback Voting · Smart Tables · Brand Kit · OpenAPI/MCP & QA (`Concepteur #3 — Vague 58`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migrations SQL `0065_cms_geo_locations.sql`..`0069_cms_brand_kit.sql` (`ON DELETE RESTRICT`) + schémas Drizzle (`schema-geo-locator.ts`, `schema-consent.ts`, `schema-feedback.ts`, `schema-smart-tables.ts`, `schema-brand-kit.ts`, ré-exportés dans `schema.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.map_locator`, `ui.consent_banner`, `ui.feedback_board`, `ui.smart_table`, `ui.brand_kit`) + 5 CLI (`geo-locator`, `consent`, `feedback`, `tables`, `brand-kit`) + 5 SDUI (`packages/expo-sdui/src/{geo-locator,consent,feedback,smart-tables,brand-kit}.mjs`) & tests CLI/SDUI (`<= 100L`).
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/admin/sites/:siteSlug/{geo-locations,consent,feedback,tables,brand-kit}*` et `/render/:siteSlug/{geo-locations,consent,feedback,tables,brand-kit.css}*`) + OpenAPI/MCP sync (`cms-mcp-feature-tools-v3.ts`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` (`<= 100L`) & 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** 5 clients API (`cms-{geo-locator,consent,feedback,smart-tables,brand-kit}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{geo-locator,consent,feedback,smart-tables,brand-kit}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas (`map-locator-widget.tsx`, `consent-banner-widget.tsx`, `feedback-board-widget.tsx`, `smart-table-widget.tsx`, `brand-kit-widget.tsx`) & tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{95-geo-locator,96-consent-cmp,97-feedback-board,98-smart-tables,99-brand-kit}.spec.ts` (`<= 100L` chacun) + `ci:local` 100 % vert + `0` fichier code `> 100L`.


## Phases 100–105 — Méga-Vague 6 Familles : Webhook Portal & Replay · Onboarding Tours · Task Runner · Loyalty & Gift Cards · Data Importers · OpenAPI/MCP & QA (`Concepteur #3 — Vague 59`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migrations SQL `0070_cms_webhook_portal.sql`..`0074_cms_data_importers.sql` (`ON DELETE RESTRICT`) + schémas Drizzle (`schema-webhook-portal.ts`, `schema-onboarding.ts`, `schema-task-runner.ts`, `schema-loyalty.ts`, `schema-importers.ts`, ré-exportés dans `schema.ts`) + Stores (`InMemory` & `Pg`) + 5 builtins Canvas (`ui.webhook_status`, `ui.onboarding_tour`, `ui.task_status`, `ui.loyalty_wallet`, `ui.import_status`) + 5 CLI (`webhook-portal`, `onboarding`, `tasks-runner`, `loyalty`, `importers`) + 5 SDUI (`packages/expo-sdui/src/{webhook-portal,onboarding,task-runner,loyalty,importers}.mjs`) & tests CLI/SDUI (`<= 100L`).
- [x] **[api-backend]** Routes publiques & admin pour les 5 familles (`/admin/sites/:siteSlug/{webhook-portal,onboarding,tasks,loyalty,importers}*` et `/render/:siteSlug/{webhook-portal,onboarding,tasks,loyalty,importers}*`) + OpenAPI/MCP sync (`openapi-feature-paths-v3.ts`, `cms-mcp-feature-tools-v4.ts`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` (`<= 100L`) & 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** 5 clients API (`cms-{webhook-portal,onboarding,task-runner,loyalty,importers}-client.ts`), 5 écrans Studio (`/studio/[siteSlug]/{webhook-portal,onboarding,task-runner,loyalty,importers}` + `_layout.tsx` & `plus-menu.ts`), 5 widgets Canvas (`webhook-status-widget.tsx`, `onboarding-tour-widget.tsx`, `task-status-widget.tsx`, `loyalty-wallet-widget.tsx`, `import-status-widget.tsx`) & tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{100-webhook-portal,101-onboarding-tours,102-task-runner,103-loyalty-giftcards,104-data-importers}.spec.ts` (`<= 100L` chacun) + `ci:local` 100 % vert + `0` fichier code `> 100L`.


## Phases 106–111 — Fusion Conceptuelle Drupal & Directus : API Mapper · Smart Entity Resolution · External Entities · Visual Flows & Boutons Contextuels · ECA & Webform Wizards · OpenAPI/MCP & Live QA (`Concepteur #3 — Vague 60`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migrations SQL `0075_cms_api_entity_mappings.sql` & `0076_cms_visual_flows.sql` (`ON DELETE RESTRICT`) + schémas Drizzle (`schema-api-mappings.ts`, `schema-visual-flows.ts`, ré-exportés dans `schema.ts`) + Stores & Moteurs (`ApiMappingStore`, `inspectJsonTree`, `entity-sync-resolver.ts` avec `autoCreate` & `nonDestructiveUpsert`, `VisualFlowStore`, `flow-runner.ts`, `eca-hooks.ts`, `webform-wizard.ts`) + builtins Canvas (`ui.external_entity_list`, `ui.flow_trigger_button`, `ui.webform_wizard`) + CLI (`api-mapper`, `flows`) & SDUI (`api-mapper.mjs`, `flows.mjs`, `webform-wizard.mjs`) + tests CLI/SDUI (`<= 100L`).
- [x] **[api-backend]** Routes admin & publiques (`/admin/sites/:siteSlug/api-mappings*`, `/admin/sites/:siteSlug/flows*`, `/admin/sites/:siteSlug/eca/*`, `/render/:siteSlug/external-entities/:mappingId`, `/render/:siteSlug/flows/:id/trigger`, `/render/:siteSlug/forms/:uid/wizard-submit`) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` + OpenAPI (`openapi-feature-paths-v4.ts`) & MCP (`cms-mcp-feature-tools-v5.ts`) + 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** Clients API (`cms-api-mapper-client.ts`, `cms-visual-flows-client.ts`), écrans Studio (`/studio/[siteSlug]/api-mapper`, `/studio/[siteSlug]/flows` + `_layout.tsx` & `plus-menu.ts`), intégration boutons contextuels dans `DocEditForm` & `ContentTableView`, widgets Canvas (`external-entity-list-widget.tsx`, `flow-trigger-widget.tsx`, `webform-wizard-widget.tsx`), tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{105-api-mapper,106-entity-resolution,107-external-entities,108-visual-flows,109-webform-wizard}.spec.ts` (`<= 100L` chacun) + `docs/07_avancement_tests.md` + `ci:local` 100 % vert.


---

## Phases 112–118 — Refonte Interface d'Administration « Craft CMS Edition » (`Concepteur #4 — Vague 61`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migration SQL `0077_cms_craft_field_layouts_and_drafts.sql` (`cms_fields` étendu avec `'matrix'`, `tab_name`, `width_pct` `CHECK (25,50,75,100)`, `condition_json`, `help_text`, `reusable_field_id` + tables `cms_reusable_fields`, `cms_named_drafts`, `cms_saved_index_views`, `ON DELETE RESTRICT` + colonnes focal/crop sur `cms_media` si absentes) + schémas Drizzle (`schema-craft-studio.ts` ré-exporté dans `schema.ts`) + validation `matrix` blocks (`heading_text`, `image_gallery`, `quote`, `kpi_grid`, `cta_banner`, `rich_embed`) + helpers CLI/SDUI (`craft-drafts`, `field-layout`) & tests (`<= 100L`).
- [x] **[api-backend]** Endpoints admin & live-draft (`/admin/sites/:siteSlug/entities/:uid/field-layout`, `/reusable-fields`, `/documents/:id/named-drafts` & autosave/restore, `/documents/:id/presence`, `/index-views`, `/media/:id/replace` & `PATCH /media/:id` focal/crop/rotate) + câblage `AppDeps`/`bootstrap-deps.ts`/`bootstrap-app-routes.ts` + sync OpenAPI (`openapi-feature-paths-v5.ts`) & MCP (`cms-mcp-feature-tools-v6.ts`) + 5 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** Refonte complète du Studio inspirée de Craft CMS :
  - Palette éditoriale neutre & `CraftSidebar` gauche invariante (*Entrées* avec sous-types métier sans jargon & vues sauvegardées, *Catégories*, *Ressources/Assets*, *Utilisateurs*, *Modélisation*, *Outils `Cmd+K`*, *Paramètres*) dans `_layout.tsx` & `screen-shell.tsx`.
  - `DocEditForm` & `LivePreviewPane` : vrai *Split-Screen Live Preview* (`Cmd+P`), mise à jour temps réel sans rechargement (`rs:live-draft-patch`), défilement synchronisé (`rs:scroll-to-field`), switch *Desktop/Tablette/Mobile* + cibles (*Page*, *Carte*, *Social OG*).
  - `MatrixFieldEditor` (blocs typés, drag-and-drop, replier/déplier tout, dupliquer/désactiver/insérer) + `SlideOutDrawer` contextuel superposé.
  - `FieldLayoutDesigner` visuel (onglets, largeurs `25/50/75/100%`, champs conditionnels visuels, bibliothèque de champs réutilisables).
  - `RelationPickerModal` avec *Create on the fly* en *Slide-out* + cartes compactes réorganisables & `MediaReplacePanel` / `MediaImageEditor` (recadrage, rotation, point focal interactif).
  - `ContentTableView` (*Element Indexes* colonnes configurables, tri, vues sauvegardées, pastilles *Publié*/*Programmé*/*Désactivé*/*Expiré*) + barre *Auto-save / Brouillons nommés / Révisions diff & restore / Présence* + tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 5 specs Playwright `e2e/specs/{110-craft-sidebar-vocab,111-craft-live-preview,112-craft-matrix-slideout,113-craft-field-layout,114-craft-assets-drafts-index}.spec.ts` (`<= 100L` chacun) + `docs/07_avancement_tests.md` + QA live BrowserOS Neo DOM-only sur `:8083` + `ci:local` 100 % vert & `0` fichier `> 100L`.

## Phase 119 — Correction VETO Persistence/Routes Craft & Harmonisation Totale du CMS (`Concepteur #4 — Vague 62`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Implémentation PostgreSQL Drizzle réelle dans `PgCraftStore` (`craft-store-pg.ts` + `craft-stores.ts` `<= 100L`) + routeur `craft-routes.ts` monté dans `bootstrap-app-routes.ts` (`/api/v1/admin/sites/:siteSlug/craft/{views,documents/:id/draft,documents/:id/revisions,documents/:id/revisions/:revisionId/restore,documents/:id/presence,media/:id,media/:id/replace,entities/:uid/layout,reusable-fields}`) + sync OpenAPI/MCP + tests d'intégration `craft-routes.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Harmonisation totale & zéro dissonance :
  - `CraftSidebar` dynamique (chargement des `entityTypes` du site avec libellés métier + vues sauvegardées sous *Entrées*, regroupement unifié de tous les ateliers de `plus-menu.ts` dans le lanceur `Cmd/Ctrl+K` et la sidebar, masquage de la barre `<Tabs>` redondante sur web desktop dans `_layout.tsx`, zéro chevauchement mobile).
  - Unification de tous les écrans existants (`plus.tsx`, `flows.tsx`, `api-mapper.tsx`, `entities.tsx`, `media.tsx`, `views.tsx`, `pages.tsx`, etc.) sous le design system éditorial Craft (`craft-tokens.ts`, `ScreenShell`, cartes `#FFFFFF` + bordures `1px #E2E5EB`, pastilles d'état cohérentes, vocabulaire métier).
  - Re-formatage propre (`<= 100L/fichier`) et tests Vitest de cohérence (`craft-harmonization.test.tsx`).
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/115-craft-full-harmonization.spec.ts` (`<= 100L`) vérifiant la navigation sidebar dynamique, le lanceur `Cmd+K` sur tous les ateliers CMS, la persistance réelle des vues/brouillons/layouts via `/craft/*` et la cohérence visuelle, + `docs/07_avancement_tests.md` + `npm run ci:local` 100 % vert.


---

## Phases 120–124 — Headless GraphQL, Content Staging, Inline Comments & Focal-Point CDN (`Concepteur #4 — Vague 63`) `[LIVRÉ ✓]`
- [x] **[core-engine]** Migration SQL `0078_cms_graphql_staging_comments.sql` (`cms_persisted_queries`, `cms_staging_releases`, `cms_field_comments` avec `ON DELETE RESTRICT`) + schémas Drizzle (`schema-headless-collab.ts` ré-exporté dans `schema.ts`) + CLI `packages/cli/src/commands/graphql.mjs` & `staging.mjs` (`<= 100L`) + SDUI `packages/expo-sdui/src/focal-image.mjs` (`<= 100L`) + tests CLI/SDUI.
- [x] **[api-backend]** Routes & moteurs (`<= 100L/fichier`) :
  - `POST /api/v1/graphql/:siteSlug` (requêtes dynamiques sur entités/documents/matrix + persisted queries) & `/admin/sites/:siteSlug/persisted-queries`.
  - `/admin/sites/:siteSlug/staging/{environments,diff,promote}` (promotion sélective `staging -> production`).
  - `/admin/sites/:siteSlug/documents/:id/comments` (commentaires par champ + `@mentions` + résolution).
  - `/render/:siteSlug/media/:id/transform` (paramètres `w`, `h`, `fit`, `focalX`, `focalY`, `rotateDeg` + génération `srcset`).
  - Sync OpenAPI (`openapi-feature-paths-v6.ts`) & MCP (`cms-mcp-feature-tools-v7.ts`) + 4 suites de tests backend (`<= 100L`).
- [x] **[ui-frontend]** Écrans & intégrations Craft Studio (`<= 100L/fichier`, `craftTokens` + `CraftSidebar` + `Cmd+K` dans `plus-menu.ts`) :
  - `/studio/[siteSlug]/graphql` (Playground GraphQL + Persisted Queries).
  - `/studio/[siteSlug]/staging` (Environnements, diff & promotion 1-clic).
  - `FieldCommentsDrawer` intégré dans `DocEditForm` (commentaires par champ + `@mentions`) + badge notifications dans `CraftSidebar`.
  - `FocalSrcsetPreview` dans `MediaDetailModal` + client `cms-headless-collab-client.ts` + tests Vitest (`<= 100L`).
- [x] **[tests-e2e]** 4 specs Playwright `e2e/specs/{116-graphql-playground,117-content-staging,118-field-comments,119-focal-srcset}.spec.ts` (`<= 100L` chacun) + `docs/07_avancement_tests.md` + `npm run ci:local` 100 % vert & `0` fichier `> 100L`.

---

## Phases 125–129 — Craft CMS 5 Control Panel Deep-Polish, Harmonisation Totale & Clôture Documentation (`Concepteur #4 — Vague Finale`) `[LIVRÉ ✓]`
- [x] **[api-backend]** Correction VETO middleware `document-comments-routes.ts` (scoper `r.use('/api/v1/admin/sites/:siteSlug/documents/:id/comments*', ...)` au lieu de `r.use('*')` qui bloquait `/api/v1/auth/*`) + test de non-régression `auth-public-routes.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Craft CMS 5 Control Panel Deep-Polish & Harmonisation 100 % Studio (`<= 100L/fichier`, code formaté proprement) :
  - Éditeur d'entrée à **2 colonnes** (`DocEditForm` + `EntryDetailsPane` à droite `320px` : Statut, Auteur, Date publication, Date expiration, Slug, Locale + barre d'actions sticky en haut).
  - Modes d'affichage **Matrix** (*Blocs* / *Cartes* / *Index*) + **SlideOutDrawer** imbriqué avec fil d'Ariane.
  - **CraftSidebar repliable** (`240px` ↔ `64px`) & **Element Index** avec bascule *Tableau* / *Cartes*.
  - Harmonisation visuelle complète de tous les écrans Studio (`graphql.tsx`, `staging.tsx`, `flows.tsx`, `api-mapper.tsx`, `plus.tsx`, `entities.tsx`, `views.tsx`, `cards.tsx`, `pages.tsx`, `media.tsx`, `taxonomies.tsx`, `settings.tsx`, `team.tsx`, `theme.tsx`, `plugins.tsx`) sous `craftTokens` & `ScreenShell` + tests Vitest `craft-v5-polish.test.tsx`.
- [x] **[core-engine]** Audit final migrations `0077`–`0078`, schémas Drizzle, CLI & expo-sdui (`0` fichier `> 100L`).
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/120-craft-v5-two-col-matrix-cards.spec.ts` (`<= 100L`) + mise à jour complète des docs (`docs/00_sommaire.md`, `docs/06_charte_ux_ui.md`, `docs/07_avancement_tests.md`) + `npm run ci:local` + `neon-prod-verify` 12/12 verts & QA live BrowserOS Neo DOM-only.


---

## Phases 130–136 — Audit Sécurité AppSec, Intégrité DB, Stabilité Async, Perf/a11y/SEO & Hygiène DevOps (`Concepteur #5 — Méga-Vague Audit`) `[LIVRÉ ✓]`
Inspiré de `documentation_d_audit_et_de_correction_web.md` et de l'audit vérifié du code source (`backend/`, `frontend/`, `packages/`, `database/`). Contrainte stricte : `<= 100` lignes par fichier, formatage propre sans packing mono-ligne.

- [x] **[core-engine]** Durcissement AppSec, DB & Dépendances (`backend/src/db/`, `bootstrap-deps.ts`, `app.ts`, `cms/{auth,commerce,media,email,webhooks,pages,end-users}/`) :
  - `bootstrap-deps.ts` : supprimer le secret de repli `'development-end-user-secret'` (fail-fast en production si secret absent/`<32` car., `randomBytes(32)` éphémère hors prod).
  - `rbac-middleware.ts` : corriger le contournement multi-tenant via `X-Site-Slug` (prioriser `param('siteSlug')` et rejeter en `403` toute discordance).
  - `app.ts` : interdire CORS `'*'` avec `credentials: true` et ajouter les en-têtes de sécurité (`nosniff`, `DENY`, `Referrer-Policy`, `HSTS` en prod).
  - `media-service.ts` : valider les magic bytes à l'upload, assainir/filtrer les SVG (`<script>`, `on*=`, `javascript:`), borner la taille.
  - `email-service.ts` & `webhook-deliver.ts` : appliquer `assertPublicHttpUrl` (anti-SSRF / DNS rebinding) avant chaque `fetch`.
  - `ssr-html.ts` : échapper `<` en `\u003c` dans `JSON.stringify(meta.jsonLd)` et assainir `</style` dans `buildSiteThemeCss`.
  - `commerce-store.ts` & `commerce-pg-store.ts` : transaction `db.transaction` dans `createOrder` avec décrément atomique de `stock` (`stock >= qty`), filtrage coupon par `siteId`, et isolation `recordPaymentWebhook(siteId, orderId, status)`.
  - `end-users` store + migration `0079_audit_fk_indexes_constraints.sql` (`findById(siteId, userId)` + index hot-path) + `npm audit fix` backend (`hono` / `@hono/node-server`).
- [x] **[api-backend]** Durcissement Routes, IDOR, Rate-Limiting & Tests (`backend/src/routes/`, `backend/tests/`) :
  - `cms-commerce-public.ts` : exiger `COMMERCE_WEBHOOK_SECRET` (aucun secret codé en dur), passer `s.id` à `recordPaymentWebhook`, décompacter proprement (`<= 100L`).
  - `cms-media.ts` : `auth.authorize(c, 'media:read')` sur `GET .../media/:mediaId`, contrôle `found.siteId === sid` sur `GET`/`DELETE`, en-têtes `Content-Security-Policy: sandbox; default-src 'none'` + `X-Content-Type-Options: nosniff` (et `attachment` pour SVG).
  - `cms-admin-webhooks.ts`, `cms-esign-routes.ts`, `cms-webhook-portal-routes.ts` : isolation `siteId` stricte et suppression de l'exposition publique des URLs/payloads webhook.
  - `cms-admin-email.ts` : validation `assertPublicHttpUrl` sur `webhookUrl`.
  - `cms-auth.ts` & `cms-end-users.ts` : flag `Secure` dynamique sur les cookies de session, rate limiting sur `/auth/{register,login,password}`, utilisation de `findById`.
  - `cms-documents.ts` : parité `applyActorRules(..., actor)` sur `POST .../query`.
  - Suite de tests de non-régression `backend/tests/audit-security-regression*.test.ts` (`<= 100L/fichier`).
- [x] **[ui-frontend]** Résilience, SEO, XSS Iframe & Stabilité (`frontend/src/`, `frontend/tests/`) :
  - `ErrorBoundary` Expo Router dans `_layout.tsx` (+ composant `ErrorBoundaryView.tsx` `<= 100L` avec bouton « Réessayer »).
  - `+html.tsx` (`<html lang="fr">`, meta description, viewport).
  - `code-preview.tsx` : échapper `</script` dans `srcDoc`.
  - `live-chat-widget.tsx` & `api-mapper.tsx` : supprimer les `catch(() => {})` silencieux, ajouter état `sending`/désactivation anti double-clic, `AbortController` et retour d'erreur explicite.
  - `enduser-portal-screen.tsx` & widgets associés : durcissement session (`credentials: 'include'`) + formatage propre `<= 100L`.
  - `npm audit fix` non-cassant frontend + tests Vitest `frontend/tests/audit-ui-hardening.test.tsx`.
- [x] **[tests-e2e]** E2E Playwright & Docs (`e2e/specs/121-audit-security-stability.spec.ts`, `docs/07_avancement_tests.md`) :
  - Vérification bout-en-bout des en-têtes de sécurité, blocage `X-Site-Slug` (`403`), échappement SSR JSON-LD, isolation média, et rendu `/studio` + `/login` (`lang="fr"`, 0 erreur console).


---

## Phases 137–144 — Refonte Complète Control Panel Craft CMS 5/6 & Intégration Harmonieuse de 100 % des Fonctionnalités (`Concepteur #5 — Méga-Vague UX/UI`) `[LIVRÉ ✓]`
Alignement fidèle sur l'anatomie du Control Panel Craft CMS (esthétique « Invisible UI », gris perle `#f3f5f8`, blanc `#ffffff`, corail `#e5422b`, Mode Sombre natif) en intégrant harmonieusement 100 % des fonctionnalités de `realstackCMS` sans menus cassés ni orphelins (`<= 100` lignes/fichier).

- [x] **[ui-frontend]** Shell Craft CMS Global, Sidebar Rétractable & Header Unifié (`frontend/src/cms/studio/`, `frontend/src/constants/craft-tokens.ts`) :
  - `CraftSidebar` : sélecteur de site en tête, état actif via `usePathname()`, icônes nettes + infobulles en mode replié `64px`, groupes dépliables (*Entrées*, *Catégories*, *Ressources*, *Pages & Canvas*, *Commerce & Business*, *Audience & Marketing*, *Communauté & Portail*, *Utilisateurs*, *GraphQL*, *Extensions & Flux*, *Utilitaires*, *Réglages*), **Queue Monitor** + **Menu Utilisateur** (thème Clair/Sombre/Système, profil, déconnexion) en pied de sidebar, raccourcis `⌘K` (Lanceur) & `⌘I` (Ask AI).
  - `CraftHeader` / `ScreenShell` : fil d'Ariane dynamique (*Breadcrumbs*) cliquable, sélecteur de site rapide, bouton d'action primaire `#e5422b` à droite, liens d'évitement a11y.
  - `CraftChip` & `CraftStatusBadge` (avec formes géométriques daltonisme) + `SlideOutDrawer` empilable avec bouton *Pop-out* et fermeture `Échap`.
  - Réparation `plus-menu.ts` (zéro doublon `Automatisations`) & `_layout.tsx` (enregistrement `index`, `dashboard`, `utilities`).
- [x] **[ui-frontend]** Nouveaux Écrans Craft (`dashboard.tsx`, `index.tsx`, `utilities.tsx`, refonte `settings.tsx`) :
  - `/studio/[siteSlug]/dashboard` (+ `index.tsx` -> `dashboard`) : grille modulaire de widgets (*Entrées récentes* en `CraftChip`, *Publication rapide / Quick Post*, *Santé & File d'attente*, *Mentions*, *Accès rapides*) + bouton `+ Ajouter un widget`.
  - `/studio/[siteSlug]/utilities` : hub Utilitaires avec navigation latérale (*Santé & Diagnostics*, *File d'attente & Tâches*, *Journaux système*, *Staging & Redirections*).
  - `/studio/[siteSlug]/settings` : hub Réglages en 3 blocs visuels d'icônes (*Système*, *Contenu & Modélisation*, *Outils, IA & Canaux*) + panneau/slideout Paramètres généraux & Email conservé.
- [x] **[api-backend]** Support Backend Dashboard & Santé Control Panel (`backend/src/routes/`, `backend/tests/`) :
  - Endpoint léger `GET /api/v1/admin/sites/:siteSlug/cp-summary` (récentes entrées, compteurs file d'attente/tâches, santé rapide, mentions) + tests unitaires (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest, Playwright E2E & Docs (`frontend/tests/`, `e2e/specs/122-craft-cp-menus-navigation.spec.ts`, `docs/`) :
  - Tests Vitest couvrant `CraftSidebar` (état actif, mode replié, groupes dépliables), `Dashboard`, `Utilities`, `Settings` hub, `SlideOutDrawer` & `plus-menu` sans doublons.
  - Spec Playwright `122-craft-cp-menus-navigation.spec.ts` (`<= 100L`) testant la navigation complète des menus Craft CMS, 0 erreur console, 0 menu cassé/404.
  - Mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 145–152 — Craft CMS 5/6 Deep Authoring (Live Preview Split-Screen, Condition Builder, Bulk Actions, Share Links) & Unified Notification Inbox (`Concepteur #5 — Vague 65`) `[LIVRÉ ✓]`
Contraintes strictes : `<= 100` lignes/fichier, zéro régression AppSec, réutilisation d'un unique groupe d'onglets BrowserOS Neo (DOM-only).

- [x] **[core-engine]** Services backend Share Preview Token, Bulk Actions & Unified Notifications (`backend/src/cms/` `<= 100L/fichier`) :
  - `preview-token-service.ts` : génération/vérification HMAC de jetons de partage temporaires (`share-token`) pour prévisualiser un brouillon sans compte CMS.
  - `bulk-documents-service.ts` : actions groupées atomiques (`publish`, `unpublish`, `archive`, `exportCsv`, `exportJson`) sur une sélection d'IDs d'un même `siteId`.
  - Extension `notifications` : `markAllRead(siteId, userId)` + agrégation mentions/workflows/queue.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/tests/` `<= 100L/fichier`) :
  - `POST /api/v1/cms/:siteSlug/documents/:id/share-token` & `GET /api/v1/render/:siteSlug/preview/:token` (avec `X-Robots-Tag: noindex`).
  - `POST /api/v1/cms/:siteSlug/:entityUid/bulk` (RBAC `documents:write` / `documents:delete`).
  - `POST /api/v1/admin/sites/:siteSlug/notifications/read-all` & `GET /api/v1/admin/sites/:siteSlug/notifications`.
  - Tests unitaires/API `backend/tests/craft-authoring-bulk.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Craft Authoring Pro & Notification Inbox (`frontend/src/`, `frontend/tests/` `<= 100L/fichier`) :
  - `LivePreviewSplitPane` dans `DocEditForm` / `content/[entityUid]` : écran scindé formulaire + aperçu temps réel, **Preview Targets**, **Viewport Presets** (Desktop/Tablette/Mobile), `SplitSaveButton` (*Enregistrer*, *Enregistrer & continuer*, *Nouveau brouillon*), `CompareRevisionsModal`, et bouton *Partager* (lien temporaire).
  - `ConditionBuilder` (`Tout` / `N'importe lequel`), `FooterActionBar` (*Activer / Désactiver / Exporter / Supprimer*) dans l'index d'entrées, et `ElementSelectorModal` réutilisable.
  - `NotificationInboxDrawer` dans `CraftSidebar` / `CraftHeader` avec badge temps réel et « Marquer tout comme lu ».
  - Tests Vitest `frontend/tests/craft-authoring-pro.test.tsx` (`<= 100L`).
- [x] **[tests-e2e]** E2E Playwright & Docs (`e2e/specs/123-craft-live-preview-bulk-notifications.spec.ts`, `docs/07_avancement_tests.md`) :
  - Vérification E2E du Live Preview split-screen, Condition Builder, Footer Bulk Bar, et Notification Inbox sans erreur console.


---

## Phases 153–160 — Finition Craft CMS 5/6 Quasi-Parfaite (Sources, Bulk Inline Edit, Field Layout Designer, Assets Image Editor & Dark Mode) (`Concepteur #5 — Vague 66`) `[LIVRÉ ✓]`
Préparation complète de l'interface Craft CMS 5/6 avant le test navigateur final de création de `siteGu` (`<= 100` lignes/fichier, zéro régression AppSec).

- [x] **[core-engine]** Support Backend Sources, Structure Order & Image Edit (`backend/src/cms/` `<= 100L/fichier`) :
  - `structure-reorder-service.ts` : réordonnancement hiérarchique (`sortOrder`, `parentId`) et édition inline rapide des champs de base d'un document.
  - Extension `media-service.ts` / `media-transform-meta.ts` : stockage des métadonnées d'édition d'image (`crop`, `rotateDeg`, `flipH`, `flipV`, `altText`) et remplacement de fichier en conservant l'ID.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/tests/` `<= 100L/fichier`) :
  - `PATCH /api/v1/cms/:siteSlug/:entityUid/documents/:id/inline` & `POST /api/v1/cms/:siteSlug/:entityUid/reorder`.
  - `POST /api/v1/cms/:siteSlug/media/:mediaId/edit-meta` & `PUT /api/v1/cms/:siteSlug/media/:mediaId/replace`.
  - Tests `backend/tests/craft-sources-media-edit.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Craft 5/6 UI Finition (`frontend/src/`, `frontend/tests/` `<= 100L/fichier`) :
  - **Index d'éléments Pro** : colonne *Sources* (*Toutes les entrées*, *Singles*, *Channels*, *Structures*, *Sources personnalisées*), *Vue Structure* (arborescence réordonnable), *Bulk Inline Editing* dans le tableau, et roue crantée de personnalisation des colonnes.
  - **Field Layout Designer Pro** (`entities.tsx` / `field-layout-designer`) : ajout d'éléments UI (*Titre de section*, *Filet*, *Conseil/Avertissement*), badges d'état sur champs (`*`, conditionnel, carte), et *Card Designer* aperçu.
  - **Assets & Image Editor** (`media.tsx`) : arborescence Dossiers/Volumes, zone Drag & Drop multi-upload, modale *Image Editor* (recadrage/rotation/retournement), et bouton *Remplacer le fichier*.
  - **Craft 6 Dark Mode, Skip Link, ARIA Live & Raccourcis** : bascule thème Clair/Sombre/Système dans le menu utilisateur, lien d'évitement a11y, pastilles de statut avec formes daltonisme, et raccourci `⌘I` (*Ask AI*).
  - Tests Vitest `frontend/tests/craft-v6-finish.test.tsx` (`<= 100L`).
- [x] **[tests-e2e]** E2E Playwright & Docs (`e2e/specs/124-craft-sources-field-layout-assets-editor.spec.ts`, `docs/06_charte_ux_ui.md`, `docs/07_avancement_tests.md`).


---

## Phases 161–165 — Phase Finale BrowserOS Neo : Création Complète du Réseau Social Type Instagram sur `siteGu` via l'Interface Graphique & Corrections UI/UX (`Concepteur #5 — Vague Finale`) `[LIVRÉ ✓]`
Test grandeur nature piloté par le `testeur-controleur` (`<= 100` lignes/fichier, E2E & CI verts).

- [x] **[ui-frontend]** Corrections UI/UX remontées lors de la création complète de `siteGu` via l'interface graphique (modales, formulaires, navigation Craft, Canvas/Feed Instagram, widgets sociaux, 0 erreur console/CSSStyleDeclaration, `<= 100L/fichier`).
- [x] **[api-backend]** Ajustements éventuels de routes/contrats découverts pendant le parcours GUI `siteGu` (`<= 100L/fichier`, tests verts).
- [x] **[core-engine]** Ajustements éventuels de services/modèles découverts pendant le parcours GUI `siteGu` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Spec Playwright `e2e/specs/125-sitegu-instagram-gui-e2e.spec.ts` (`<= 100L`) + mise à jour finale `docs/07_avancement_tests.md`.


---

## Phases 166–170 — Audit Visuel & Structurel Comparatif Craft CMS 5.x Control Panel vs Studio RealStackCMS & Correction des Incohérences (`Concepteur #6 — Vague 67`) `[LIVRÉ ✓]`
Analyse visuelle et DOM sur BrowserOS Neo de `https://craftcms.com/docs/5.x/system/control-panel.html` comparée à notre Studio (`http://localhost:8084/studio`), et correction des 5 incohérences majeures (Skip link, Global Sidebar `flex:1`, Global Header + Breadcrumbs, Dashboard cards 2-colonnes, libellés normalisés).

- [x] **[ui-frontend]** Harmonisation visuelle et structurelle complète du Studio RealStackCMS avec les standards Craft CMS 5.x Control Panel (Global Sidebar, Header & Breadcrumbs, Index d'éléments & Sources, Action Bars, Slide-out Drawers, Field Layout & Asset/Entry editors, contrastes, alignements, espacements, états actifs/repliés, 0 erreur console, `<= 100L/fichier`).
- [x] **[api-backend]** Ajustements éventuels des endpoints admin/summary/navigation/preferences si des données manquent pour aligner le Control Panel (`<= 100L/fichier`, tests verts).
- [x] **[core-engine]** Ajustements éventuels des services/modèles de configuration CP/préférences/navigation (`<= 100L/fichier`, tests verts).
- [x] **[tests-e2e]** Tests Vitest & Playwright couvrant les corrections d'incohérences Craft CMS 5.x Control Panel (`e2e/specs/126-craft-cp-visual-parity.spec.ts` `<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 171–175 — Audit Visuel Direct Testeur-Contrôleur (BrowserOS Neo) & Intégration Complète des Fonctionnalités dans la Nouvelle Architecture Admin (`Concepteur #6 — Vague 68`) `[LIVRÉ ✓]`
Audit visuel direct par `testeur-controleur` sur BrowserOS Neo (`screenshot` + DOM) comparant `https://craftcms.com/docs/5.x/system/control-panel.html` à `sitegu` (Dashboard, Entries, Entry Editor, Assets, Taxonomies, Commerce, CRM, Flows, Social, GraphQL, Utilities, Settings, Portal, Canvas, site public), 0 erreur 4xx/5xx/console, `npm run ci:local` (276 frontend + 139 CLI) et E2E 125–127 verts.

- [x] **[ui-frontend]** Intégration unifiée de toutes les vues métiers du Studio dans le nouveau `ScreenShell` + `CraftSidebar` + Global Header/Breadcrumbs Craft 5.x et correction des dernières incohérences visuelles remontées par le testeur (`<= 100L/fichier`).
- [x] **[api-backend]** Vérification et alignement des routes admin/summary/navigation pour toutes les fonctionnalités intégrées (`<= 100L/fichier`, tests verts).
- [x] **[core-engine]** Vérification et alignement des services/modèles associés (`<= 100L/fichier`).
- [x] **[tests-e2e]** Couverture E2E étendue des vues intégrées + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md` + audit visuel BrowserOS Neo par `testeur-controleur`.




---

## Phases 176–182 — Studio DX Pro (Visual Click-to-Edit Overlays, Content Releases Atomiques, Project Config Diff/Sync & Vague d'Hygiène) (`Concepteur #6 — Vague 69`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE69.md` (`sanity-io/sanity`, `strapi/strapi`, `payloadcms/payload`, réécriture originale `<= 100L/fichier`, `ci:local` + E2E `128` verts, `GET /project-config` 200 live) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `project-config-diff.ts` : génération de snapshot déclaratif Project Config (`entityTypes`, `taxonomies`, `routes`, `fieldLayouts`) + calcul de diff (`added`, `changed`, `removed`) + application idempotente.
  - Extension `releases` (`release-publish-service.ts`) : validation de conflits et publication atomique de tous les éléments d'une Release.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `GET /api/v1/admin/sites/:siteSlug/project-config` & `POST /api/v1/admin/sites/:siteSlug/project-config/diff` & `/apply`.
  - `POST /api/v1/admin/sites/:siteSlug/releases/:id/publish` (publication atomique multi-documents) + tests unitaires/API.
- [x] **[ui-frontend]** Visual Click-to-Edit, Releases Pro & Project Config Diff UI (`frontend/src/`, `<= 100L/fichier`) :
  - Mode *Visual Edit Overlays* dans `LivePreviewSplitPane` (`data-craft-field`, surbrillance & saut direct vers le champ dans `DocEditForm`).
  - Écran `releases.tsx` enrichi (création/sélection de lots, aperçu conflits, bouton *Publier la Release*).
  - Onglet *Project Config Diff & Sync* dans `utilities.tsx` / `project-config-sync.tsx` (aperçu diff `added`/`changed`/`removed` + bouton *Appliquer*).
  - Passe d'hygiène & factorisation sur les composants/écrans Studio modifiés (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/128-releases-presentation-config-diff.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 183–189 — Commerce Checkout Pro, Edge Hooks & API Keys Scope Matrix (`Concepteur #6 — Vague 70`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE70.md` (`medusajs/medusa` `MIT`, `appwrite/appwrite` `BSD-3-Clause`, réécriture originale `<= 100L/fichier`, `ci:local` + build + E2E `129` 1/1 verts) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `commerce-checkout-service.ts` : calcul panier, application de codes promo (`percent` / `fixed`), calcul total + création de commande idempotente (`idempotencyKey`).
  - `edge-hooks-service.ts` : registre de hooks événementiels (`entry.published`, `order.created`, `form.submitted`) avec exécution bornée et journalisation dans `audit-logs`.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/render/:siteSlug/commerce/checkout` & `POST /api/v1/admin/sites/:siteSlug/commerce/coupons`.
  - `GET/POST /api/v1/admin/sites/:siteSlug/edge-hooks` & `POST /api/v1/admin/sites/:siteSlug/audit-logs/:id/replay`.
  - Extension `api-keys` avec matrice de scopes granulaires (`scopes: string[]`) + tests unitaires/API `backend/tests/commerce-checkout-hooks.test.ts`.
- [x] **[ui-frontend]** Commerce Checkout Pro, Edge Hooks & API Keys Scopes UI (`frontend/src/`, `<= 100L/fichier`) :
  - Onglet *Coupons & Checkout* dans `commerce.tsx` + widget panier/checkout dans `canvas-widgets` / `commerce-community-renderers.tsx`.
  - Panneau *Edge Hooks & Replay* dans `automations.tsx` / `audit-logs.tsx`.
  - Matrice de scopes granulaires dans `api-keys.tsx` (tous intégrés dans `ScreenShell` + `CraftSidebar`, `<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/129-commerce-checkout-hooks-apikeys.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 190–196 — Multi-Channel Notification Workflows, Knowledge Tree & Booking Availability Pro (`Concepteur #6 — Vague 71`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE71.md` (`novuhq/novu` `MIT`, réécriture originale `<= 100L/fichier`, `ci:local` + build + E2E `130` & `131` verts) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `notification-workflow-service.ts` : templates multi-canaux (`in-app`, `email`, `webhook`), règles de digest et préférences utilisateur.
  - Extension `knowledge` & `bookings` (`booking-availability-service.ts`) : arborescence hiérarchique + calcul de créneaux libres sans chevauchement.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `GET/POST /api/v1/admin/sites/:siteSlug/notification-workflows` & `POST .../trigger`.
  - `GET /api/v1/admin/sites/:siteSlug/bookings/slots` & création de réservation avec vérification anti-conflit (`409`).
  - `GET /api/v1/admin/sites/:siteSlug/knowledge/tree` + tests `backend/tests/notifications-knowledge-bookings.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Notification Workflows, Knowledge Tree & Booking Slots UI (`frontend/src/`, `<= 100L/fichier`) :
  - Onglet *Workflows & Digest* dans `emails.tsx` / `alerts.tsx` (`ScreenShell` + `CraftSidebar`, `<= 100L/fichier`).
  - Vue arborescente + recherche instantanée dans `knowledge.tsx` (`<= 100L/fichier`).
  - Sélecteur de créneaux disponibles dans `bookings.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/130-notifications-knowledge-bookings.spec.ts` (`<= 100L`) + `131-studio-auth-routes.spec.ts` + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 197–203 — Task Pipelines, Real-Time SSE Subscriptions & Site Backup/Restore Studio (`Concepteur #6 — Vague 72`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE72.md` (`pocketbase/pocketbase` `MIT`, `triggerdotdev/trigger.dev` `Apache-2.0`, réécriture originale `<= 100L/fichier`, `ci:local` 286/286 Vitest + build + E2E `132` verts) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `task-pipeline-runs.ts` : suivi multi-étapes des tâches (`stepLogs`, `attempt`, `retryRun`) dans `task-runner`.
  - `realtime-sse-hub.ts` : bus d'événements SSE filtré par `(siteId, entityUid)` avec nettoyage automatique des abonnés.
  - `site-backup-service.ts` : export/restauration vérifiée de snapshots complets d'un site (`entities`, `pages`, `taxonomies`, `settings`).
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/admin/sites/:siteSlug/task-runner/runs/:runId/retry`.
  - `GET /api/v1/render/:siteSlug/realtime` (SSE filtré par `entityUid`).
  - `POST /api/v1/admin/sites/:siteSlug/backups` & `POST .../backups/:id/restore` + tests `backend/tests/pipelines-realtime-backups.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Task Pipelines, Realtime SSE & Backup Studio UI (`frontend/src/`, `<= 100L/fichier`) :
  - Journal d'étapes + bouton *Relancer* dans `task-runner.tsx` (`<= 100L/fichier`).
  - Indicateur temps réel SSE dans `content/[entityUid].tsx` / `entries.tsx`.
  - Panneau *Sauvegardes & Restauration* dans `utilities.tsx` / `transfer.tsx` (`<= 100L/fichier`).
  - Compatibilité DOM `login.tsx` pour remplissage automatisé.
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/132-pipelines-realtime-backups.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 204–210 — Automation Flow Dry-Run Branching, API Key Quotas & Webhook DLQ Replay (`Concepteur #6 — Vague 73`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE73.md` (`activepieces/activepieces` `MIT`, réécriture originale `<= 100L/fichier`, `ci:local` + build + E2E `134` & `135` verts) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `flow-dry-run-service.ts` : simulation pas-à-pas d'un flow (`if/else` conditions, trace par nœud) sans effet de bord.
  - `api-key-quota-service.ts` : suivi de quota/rate-limit par clé (`limitPerMin`, `used`, `remaining`) + compteurs analytiques persistants.
  - Extension `webhooks` (`webhook-dlq-replay.ts`) : relance ciblée d'événements DLQ avec journalisation de tentative.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/admin/sites/:siteSlug/flows/:id/dry-run`.
  - `GET /api/v1/admin/sites/:siteSlug/api-keys/:id/usage` & `PATCH .../quota`.
  - `POST /api/v1/admin/sites/:siteSlug/webhooks/dlq/:id/replay` + tests `backend/tests/flows-quotas-dlq.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Flow Dry-Run, API Key Quotas & Webhook DLQ Replay UI (`frontend/src/`, `<= 100L/fichier`) :
  - Bouton *Tester à blanc (Dry-Run)* + trace des nœuds dans `flows.tsx` (`<= 100L/fichier`).
  - Barres de quota & usage dans `api-keys.tsx` (`<= 100L/fichier`).
  - Onglet *DLQ & Replay* dans `webhooks.tsx` / `webhook-portal.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/134-flows-quotas-dlq.spec.ts` (`<= 100L`) + `135-sitegu-flows-quotas-dlq-routes.spec.ts` + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 211–217 — Analytics Conversion Funnels, UTM Attribution & Saved GraphQL/API Collections (`Concepteur #6 — Vague 74`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE74.md` (`umami-software/umami` `MIT`, `hoppscotch/hoppscotch` `MIT`, réécriture originale `<= 100L/fichier`, `ci:local` 352 backend + 109 suites frontend + 139 CLI verts, E2E `136` vert) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `analytics-funnel-service.ts` : définition et calcul d'entonnoirs de conversion multi-étapes + ventilation UTM (`utm_source`, `utm_campaign`) sans cookies tiers.
  - `api-collection-service.ts` : gestion de collections de requêtes GraphQL/REST nommées avec variables (`0084_api_collections.sql`, `0085_analytics_funnels.sql`).
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `GET/POST /api/v1/admin/sites/:siteSlug/analytics/funnels` & `GET .../analytics/utm`.
  - `GET/POST/DELETE /api/v1/admin/sites/:siteSlug/api-collections` + tests `backend/tests/analytics-funnels-collections.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Funnels, UTM & Saved Collections UI (`frontend/src/`, `<= 100L/fichier`) :
  - Panneau *Entonnoirs & UTM* dans `analytics.tsx` (`<= 100L/fichier`).
  - Panneau *Collections sauvegardées* dans `graphql.tsx` / `api-mapper.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/136-analytics-funnels-collections.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 218–224 — Newsletter Campaigns, Audience Segmentation & Visual Email Block Builder (`Concepteur #6 — Vague 75`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE75.md` (`TryGhost/Ghost` `MIT`, `resend/react-email` `MIT`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `email-block-compiler.ts` : compilation déterministe de blocs email typés (`hero`, `text`, `cta`, `divider`) en HTML inline sûr (zéro XSS).
  - `audience-segment-service.ts` : filtrage dynamique de contacts/abonnés par segment (`status`, `tags`, `tier`) avec exclusion automatique des désabonnés.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/admin/sites/:siteSlug/emails/compile-blocks` (aperçu HTML sûr).
  - `POST /api/v1/admin/sites/:siteSlug/crm/segments/preview` & `POST .../crm/campaigns/:id/dispatch` (envoi idempotent).
  - Tests `backend/tests/newsletter-segments-blocks.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Visual Email Block Builder & Audience Segments UI (`frontend/src/`, `<= 100L/fichier`) :
  - Constructeur de blocs email + aperçu HTML dans `emails.tsx` (`<= 100L/fichier`).
  - Sélecteur de segments & bouton *Expédier la campagne* dans `crm.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/137-newsletter-segments-blocks.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 225–231 — Conditional Form Branching, Abandoned Cart Recovery & Gift Cards Ledger (`Concepteur #6 — Vague 76`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE76.md` (`vendure-ecommerce/vendure` `MIT`, `formkit/formkit` `MIT`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `form-branching-eval.ts` : évaluation déterministe des règles `showIf` / `skipTo` sur les étapes/champs de formulaires.
  - `abandoned-cart-service.ts` : détection des paniers abandonnés et déclenchement de relance idempotente.
  - `gift-card-service.ts` + `gift-card-pg-store.ts` (`0087_gift_card_ledger.sql`) : création, consultation de solde et débit atomique de cartes cadeaux dans le checkout.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/render/:siteSlug/forms/:id/evaluate-branching`.
  - `GET /api/v1/admin/sites/:siteSlug/commerce/abandoned-carts` & `POST .../recover`.
  - `GET/POST /api/v1/admin/sites/:siteSlug/commerce/gift-cards` + tests `backend/tests/forms-carts-giftcards.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Conditional Branching, Abandoned Carts & Gift Cards UI (`frontend/src/`, `<= 100L/fichier`) :
  - Règles conditionnelles dans `forms.tsx` / `form-branching-editor.tsx` (`<= 100L/fichier`).
  - Onglets *Paniers abandonnés* & *Cartes cadeaux* dans `commerce-panel.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/138-forms-carts-giftcards.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 232–238 — Audit Exhaustif Page-par-Page du Studio (84 Routes) vs Craft CMS 5.x Control Panel & Intégration Zéro-Défaut (`Concepteur #6 — Vague 77`) `[LIVRÉ ✓]`
Contrôle systématique de **toutes les 84 routes** `/studio/:siteSlug/*` par rapport à `https://craftcms.com/docs/5.x/system/control-panel.html` (`ScreenShell`, `CraftSidebar`, Global Header, Breadcrumbs, Cards & Tables, Dark Mode, libellés français, 0 erreur console/hydratation, 0 erreur API 4xx/5xx) :

- [x] **[ui-frontend]** Audit & correction page-par-page de toutes les 84 routes `frontend/src/app/studio/[siteSlug]/*.tsx` (`consent.tsx`, `plugin/[name].tsx`, `dashboard.tsx`, `transfer.tsx`, `flows.tsx`, `releases.tsx`, `api-mapper.tsx`, `domains.tsx`, `graphql.tsx`, `media.tsx`, `mobile.tsx`, `plus.tsx`, `social.tsx`, `team.tsx`, `views.tsx`, `webhooks.tsx`, `workflows.tsx`, `seoaudit-panel.tsx`, `<= 100L/fichier`).
- [x] **[api-backend]** Ajout et alignement des endpoints admin manquants découverts lors du sweep des 84 pages (`courses`, `onboarding`, `qa`, `seoaudit`, `connectors`, `alerts`, `flags`, `<= 100L/fichier`, tests verts).
- [x] **[core-engine]** Alignement des stores & services (`course-pg-store.ts`, `course-store.ts`, `<= 100L/fichier`).
- [x] **[tests-e2e]** Sweep Playwright exhaustif des 84 écrans Studio (`e2e/specs/139-studio-all-pages-craft-audit.spec.ts` `<= 100L`, 0 erreur console/pageerror/4xx-5xx) + mise à jour unifiée de `docs/06_charte_ux_ui.md`, `docs/07_avancement_tests.md` & `docs/10_cms_cartes_studio.md`.


---

## Phases 239–245 — Smart Data Tables Pro, Command Palette ⌘K Pro & Vague d'Hygiène Finale (`Concepteur #6 — Vague 78`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE77.md` (`shadcn-ui/ui` `MIT`, `tanstack/table` `MIT`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`, `ci:local` 297 frontend tests + E2E 139 & 140 verts) :

- [x] **[core-engine]** Services `backend/src/cms/` (`<= 100L/fichier`) :
  - `smart-table-query-service.ts` : tri multi-colonnes, filtrage typé et export CSV formula-safe des vues Smart Tables.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/admin/sites/:siteSlug/smart-tables/:id/query` & `GET .../export.csv` + tests `backend/tests/smart-tables-pro.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Smart Tables Pro, Command Palette ⌘K Pro & Hygiène (`frontend/src/`, `<= 100L/fichier`) :
  - Tri multi-colonnes, épinglage de colonnes et export CSV filtré dans `smart-tables.tsx` (`<= 100L/fichier`).
  - Command Palette `⌘K` Pro dans `craft-launcher.tsx` (index complet des 84 routes Studio + actions rapides).
  - Passe d'hygiène/déduplication sur les composants Studio (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/140-smart-tables-command-palette.spec.ts` (`<= 100L`) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 246–252 — Refonte Visuelle Globale du Studio (Boutons/Termes Cliquables, Formulaires, Cartes Imbriquées, Contrastes AA, Recherche ⌘K & Boîte de Réception) (`Concepteur #6 — Vague 79`) `[LIVRÉ ✓]`
Amélioration esthétique et ergonomique globale de toutes les pages du Studio selon les directives utilisateur (`COMPLETE` par `testeur-controleur`, `ci:local` + E2E `139` & `141` verts, `<= 100L/fichier`) :

- [x] **[ui-frontend]** Refonte UI/UX globale sur les 84 écrans Studio & composants partagés (`frontend/src/`, `<= 100L/fichier`) :
  - **Contrastes boutons AA** : éliminer tout texte sombre sur fond sombre dans les boutons (light & dark mode) via des tokens/variantes de boutons unifiées (`primary`, `secondary`, `ghost`, `danger`).
  - **Formulaires soignés** : uniformiser labels, inputs, focus rings, espacements, états d'erreur/validation et alignement des boutons de soumission.
  - **Cartes & sous-cartes imbriquées** (max 3 niveaux selon `docs/06_charte_ux_ui.md`) : structurer chaque page du Studio dans des cartes lisibles avec sous-cartes dédiées.
  - **Barre de recherche (`CraftLauncher` `⌘K`) & Boîte de réception (`NotificationInboxDrawer`)** : refonte visuelle complète (cartes, contrastes, filtres, états vides/chargement, raccourcis).
  - **Boutons & termes cliquables** : vérifier que chaque bouton, lien et terme interactif dispose d'un `onPress`/`href`, `cursor: pointer`, état hover/focus et réponse réelle.
- [x] **[api-backend]** Ajustements éventuels des endpoints de recherche/notifications/formulaires si nécessaire (`<= 100L/fichier`, tests verts).
- [x] **[core-engine]** Ajustements éventuels des services associés (`<= 100L/fichier`).
- [x] **[tests-e2e]** Tests Vitest & Playwright `e2e/specs/141-studio-ui-cards-forms-contrast.spec.ts` (`<= 100L`, vérification contrastes/cartes/formulaires/recherche/inbox/boutons cliquables sur toutes les vues Studio) + mise à jour `docs/06_charte_ux_ui.md` & `docs/07_avancement_tests.md`.


---

## Phases 253–262 — Audit Holistique `documentation_d_audit_et_de_correction_webV2.md` (Studio & Site Public) & Corrections Priorité 1→7 (`Concepteur #6 — Vague 80`) `[LIVRÉ ✓]`
Audit systématique complet du projet selon les 11 sections de `documentation_d_audit_et_de_correction_webV2.md`, consigné dans `docs/AUDIT_REPORT.md` et corrigé par priorité stricte (AppSec/Multi-Tenant/CSV/XSS/SSRF/RBAC/Rate-Limit, Stabilité/Async, Intégrité Métier E-commerce/CMS, Perf BDD/Cache, UI/a11y/SEO, `<= 100L/fichier`) :

- [x] **[core-engine]** Audit & durcissement AppSec/Intégrité/DB (`bulk-documents-service.ts`, `commerce-checkout-service.ts`, `flow-runner.ts`, `variant-cache.ts`, `structure-reorder-service.ts`, `<= 100L/fichier`).
- [x] **[api-backend]** Audit & durcissement routes/DTO/Rate-limit/Headers/Pagination (`cms-public-rate-limit.ts`, `cms-auth-admin.ts`, `cms-documents.ts`, `cms-media-dam.ts`, `<= 100L/fichier`).
- [x] **[ui-frontend]** Audit & correction Stabilité/SEO/a11y (`_layout.tsx`, `page-renderer.tsx`, `<= 100L/fichier`).
- [x] **[tests-e2e]** Tests de non-régression holistiques `backend/tests/holistic-audit-v2.test.ts`, `frontend/tests/holistic-audit-v2.test.tsx`, `e2e/specs/142-holistic-audit-v2.spec.ts` (`<= 100L`) + `docs/AUDIT_REPORT.md` + `docs/07_avancement_tests.md`.


---

## Phases 263–266 — Polish Visuel `FieldLayoutDesigner` (`/studio/:siteSlug/entities`) & Élimination Finale des Textes/Formulaires Bruts (`Concepteur #6 — Vague 81`) `[LIVRÉ ✓]`
Correction directe du défaut signalé par l'utilisateur sur `/studio/:siteSlug/entities` (`FieldLayoutDesigner` : onglets `Contenu / SEO & Partage / Relations & API`, boutons `25%/50%/75%/100%`, `+ Titre de section / + Filet horizontal / + Conseil / + Avertissement Markdown`, cases `□ * obligatoire / □ Conditionnel / □ Vignette / □ Visible sur carte`) et vérification visuelle BrowserOS Neo (`COMPLETE` par `testeur-controleur`, `ci:local` + E2E `139`, `141`, `142` verts, `<= 100L/fichier`).

- [x] **[ui-frontend]** Habillage Craft 5.x complet de `entities.tsx`, `field-layout-designer*`, `entity-create-bubble.tsx` et de tout formulaire/bouton/case à cocher encore brut dans `frontend/src/` (`<= 100L/fichier`).
- [x] **[core-engine]** Vérification finale des contrats backend associés (`<= 100L/fichier`).
- [x] **[api-backend]** Vérification finale `cd backend && npm run typecheck && npm test` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Vérification E2E (`139`, `141`, `142`), `npm run ci:local` et contrôle visuel BrowserOS Neo sur `/studio/sitegu/entities` et le Studio complet.




---

## Phases 267–274 — Optimisation IA Token-Minimale de l'API de Contrôle CMS & Documentation IA (`llms.txt`, Macro-Blueprints) (`Concepteur #6 — Vague 82`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE78.md` (`vercel/ai` `Apache-2.0`, `modelcontextprotocol/servers` `MIT`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`, `ci:local` + E2E `143` verts) permettant à toute IA de créer des sites complets et complexes avec un minimum de tokens :

- [x] **[core-engine]** Services `backend/src/cms/ai/` (`<= 100L/fichier`) :
  - `ai-llms-doc.ts` : générateur de documentation ultra-compacte `llms.txt` (< 2 000 tokens) couvrant l'API de contrôle CMS, les types de champs, les presets de recettes, les widgets Canvas et un exemple complet 1-shot.
  - `ai-macro-blueprint.ts` : extension/optimisation du compilateur de blueprint & patch compact (défauts intelligents, création multi-entités/pages/taxonomies/navigation/brand-kit/recettes en 1 appel, messages d'erreur courts ciblés par chemin).
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/src/bootstrap-deps*.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `GET /api/v1/ai/llms.txt` (public/auth `text/markdown; charset=utf-8` ultra-compact) & `GET /api/v1/ai/schema-pack` (catalogue JSON minimal pour IA).
  - `POST /api/v1/ai/blueprint/macro` (ou extension compacte `/api/v1/ai/blueprint` + `/patch` avec retour `summary` ultra-léger en tokens).
  - Tests `backend/tests/ai-token-minimal-api.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Studio AI Control & Token-Budget UI (`frontend/src/`, `<= 100L/fichier`) :
  - Enrichissement de `frontend/src/app/studio/[siteSlug]/ai.tsx` (onglets *Doc IA `llms.txt`*, *Testeur Macro-Blueprint Dry-Run*, *Export Compact*, intégrés dans `ScreenShell` + cartes Craft 5.x, `<= 100L/fichier`).
- [x] **[tests-e2e]** Documentation IA & Tests (`docs/AI_CMS_QUICKSTART.md`, `frontend/tests/ai-token-minimal.test.tsx`, `e2e/specs/143-ai-token-minimal-api.spec.ts` `<= 100L`, mise à jour `docs/07_avancement_tests.md`).


---

## Phases 275–281 — Native AI MCP Server Bridge (`/api/v1/ai/mcp`) & Incremental Compact Patch DSL (`Concepteur #6 — Vague 83`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE79.md` (`modelcontextprotocol/typescript-sdk` `MIT`, `supabase/supabase` `Apache-2.0`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`, `ci:local` + E2E `144` verts) :

- [x] **[core-engine]** Services `backend/src/cms/ai/` (`<= 100L/fichier`) :
  - `ai-patch-compact.ts` : DSL de patch incrémental ultra-compact (upsert/remove entités, champs, pages, blocs Canvas, navigation) avec retour `summary` minimal.
  - `ai-mcp-bridge.ts` : dispatch JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`) pour `cms_llms_txt`, `cms_schema_pack`, `cms_macro_blueprint`, `cms_patch_compact`, `cms_site_verify`.
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/ai/mcp` (RBAC `sites:read` / `sites:write`) & `POST /api/v1/ai/blueprint/patch-compact`.
  - Tests `backend/tests/ai-mcp-patch-compact.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Studio AI MCP & Patch Compact UI (`frontend/src/`, `<= 100L/fichier`) :
  - Carte *MCP Endpoint & Incremental Patch* dans `frontend/src/app/studio/[siteSlug]/ai.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Doc IA MCP (`docs/AI_MCP_TOOLS.md` `<= 100L`), Vitest `frontend/tests/ai-mcp-patch.test.tsx`, Playwright `e2e/specs/144-ai-mcp-patch-compact.spec.ts` (`<= 100L`), mise à jour `docs/07_avancement_tests.md`.


---

## Phases 282–288 — Ultra-Compact AI Site Preset Compiler (< 100 Tokens) & Public `llms.txt` Discovery (`Concepteur #6 — Vague 84`) `[LIVRÉ ✓]`
Nouvelle famille d'objectifs issue de `COMPETITOR_HARVEST_WAVE80.md` (`assistant-ui/assistant-ui` `MIT`, `drizzle-team/drizzle-orm` `Apache-2.0`, réécriture originale `<= 100L/fichier`, `COMPLETE` par `testeur-controleur`, `ci:local` + E2E `145` verts) :

- [x] **[core-engine]** Services `backend/src/cms/ai/` (`<= 100L/fichier`) :
  - `ai-site-preset-compiler.ts` : expansion déterministe de presets ultra-compacts (`ecommerce`, `saas`, `community`, `blog`, `portfolio`, `directory`) en macro-blueprint complet + seed optionnel.
  - `ai-public-manifest.ts` : génération du `llms.txt` public & `ai-manifest.json` d'un site publié (`status === 'published'`, zéro fuite de brouillons).
- [x] **[api-backend]** Routes & Tests (`backend/src/routes/`, `backend/src/app.ts`, `backend/tests/`, `<= 100L/fichier`) :
  - `POST /api/v1/ai/site-presets/compile` (RBAC `sites:write`) & `GET /api/v1/render/:siteSlug/llms.txt` + `GET .../ai-manifest.json`.
  - Exposition dans `ai-mcp-bridge.ts` (`cms_preset_compile`) + tests `backend/tests/ai-preset-public-llms.test.ts` (`<= 100L`).
- [x] **[ui-frontend]** Studio AI Preset Compiler & Public `llms.txt` UI (`frontend/src/`, `<= 100L/fichier`) :
  - Carte *Générateur Preset < 100 tokens* & aperçu `/render/:siteSlug/llms.txt` dans `ai.tsx` (`<= 100L/fichier`).
- [x] **[tests-e2e]** Mise à jour `docs/AI_CMS_QUICKSTART.md`, `docs/AI_MCP_TOOLS.md`, `docs/07_avancement_tests.md`, Vitest `frontend/tests/ai-preset-llms.test.tsx`, Playwright `e2e/specs/145-ai-preset-public-llms.spec.ts` (`<= 100L`).
