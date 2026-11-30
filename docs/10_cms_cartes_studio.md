# 10 — Cartes Récursives, Vues, Pages & Studio Visuel

> **Chapitre 10** | **Statut :** `[IMPL]` | **Maj :** 2026-11-30
> **Voir aussi :** [09_cms_modele_api.md](./09_cms_modele_api.md) (API) · [06_charte_ux_ui.md](./06_charte_ux_ui.md) (verre empilé ≤ 3 niveaux) · [11_cms_ai_control_plane.md](./11_cms_ai_control_plane.md) (blueprints de présentation)

## 1. Contrat d'une CardTemplate `[IMPL]`

Table `cms_card_templates` → JSON : `{ uid, name, entityUid, defaultDepth: 1|2|3, layoutVariant, slots }`.

- **Slots :** `header`, `media`, `body`, `tags`, `metrics`, `children`, `actions`.
- **Bindings :** `{ kind: 'field', path, widget }` (17 types → widgets, ex. `geo_point` → `tag_location`) ou `{ kind: 'nested_card', relationField, cardTemplateUid, layout, maxItems }`.
- **Auto-populate** (`card-populate.ts`) : `extractPopulateFromCard` déduit le `populate` depuis les slots (relation → `relationField.*` ou carte liée), profondeur bornée.

## 2. Rendu récursif : L1 → L3 verre, L4+ → RelationChip `[IMPL]`

- `RecursiveCard` (frontend `cms/renderer/recursive-card.tsx`) : profondeur visuelle **max 3** (`GlassSurface depth 1|2|3`, ≤ 2 `backdrop-filter` actifs, repli opaque natif) ; au-delà, repli automatique en **`RelationChip` cliquable** (piège #21 : jamais de poupée russe visuelle).
- **Anti-cycle :** graphe cyclique → `_circularRef` sur l'ancêtre, pas de boucle infinie.
- Avertissement `DEPTH_FALLBACK_TO_CHIP` quand un slot `children` dépasse la profondeur visuelle.

## 3. Vues & Pages `[IMPL]`

- **Views** (`cms_views`) : `entityUid` + `displayMode` (`grid | list | map | table | kanban | carousel`) + filtres exposés + carte de rendu ; exécutées côté backend (`view-executor.ts`) avec populate déduit de la carte.
- **Pages** (`cms_pages`) : `path` (`/`, `/blog/:slug`), sections L1, SEO (title/description/OG), `status` ; alias `cms_url_aliases` → redirect `301`.
- **Rendu public** (`routes/cms-render.ts`) : `GET /api/v1/render/:siteSlug/resolve?path=…` renvoie `{ site, page, views + données, cardTemplates, seo, etag }` avec `ETag`/`304` ; `sitemap.xml` dynamique.

## 4. Frontend : routes & rendu `[IMPL]`

| Chemin (`frontend/src/`) | Rôle |
| :--- | :--- |
| `app/s/[siteSlug]/[[...path]].tsx` | Site public SPA (résolve → `PageRenderer`, ETag/`304` via `use-site-page`) |
| `app/studio.tsx` + `app/studio/[siteSlug]/_layout.tsx` | Hub Studio + onglets (Entités, Cartes, Contenus, Pages, IA) |
| `cms/renderer/*` | `RecursiveCard`, `CardSlotRenderer`, `FieldWidget`, `MediaGeoWidget`, `RelationChip`, `ViewRenderer`, `ViewFiltersBar`, `BreadcrumbScrollSpy` (`scroll-margin-top: 84px`) |
| `cms/api/*` + `cms/hooks/*` | Clients typés (`cmsAdmin`, `cmsContent`, `cmsRender`, `cmsAi`), `useCmsQuery` (cache SWR + `AbortController` + reset `loading` en `finally`), `useOfflineQueue` (mutations idempotentes `Idempotency-Key` + backoff) |
| `services/local-cache.ts`, `services/storage-adapter.ts` | Cache persistant (localStorage web / mémoire natif), sans secret |

## 5. Studio visuel ludique — 5 ateliers `[IMPL]`

Zéro formulaire monolithique : bulles progressives de **1–2 champs** (piège #9).

1. **Entités** (`entities.tsx`) : `EntityCardEditor` (L2) + `FieldAddBubble` (nom → type → micro-bulle relation cible/cardinalité/inverse) + `EntityCreateBubble`.
2. **Cartes** (`cards.tsx`) : `CardBuilderPalette` (tap champ → tap zone de slot) + `CardPreviewSection` (aperçu live `RecursiveCard` + sauvegarde).
3. **Contenus** (`content/[entityUid].tsx`) : `DisplayModePicker` (grid/list/map/kanban/table) + cartes cliquables + `InlineDocBubble` (édition 1 champ, PATCH optimiste).
4. **Pages** (`pages.tsx`) : liste des pages + `PageCreateBubble` + `ThemeTokenEditor` (garde-fou WCAG AA : `assertWcagAA`, ratio ≥ 4,5:1).
5. **IA** (`ai.tsx`) : capacités, `TokenCreatePanel` (scopes), `SnapshotList` (export JSON, rollback derrière **confirmation explicite** — action destructive masquée, piège #10).

## 6. Invariants UX appliqués

Texte ≥ 17 px, cibles tactiles ≥ 48 × 48 px, `borderRadius` ≥ 10 (`Radius.input 14 / tag 16 / card 20 / pill 9999`), aucune couleur pure `#FFFFFF`/`#000000`, zero CLS (données précédentes conservées pendant le refresh), `finally` reset loading, `AbortController` au démontage.
