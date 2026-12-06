# Audit Concurrentiel — realstackCMS (« Copier et Faire Mieux »)

> **Source récolte GitHub :** [COMPETITOR_HARVEST.md](./COMPETITOR_HARVEST.md) | **Date :** 2026-12-06
> **Concurrents analysés :** `payloadcms/payload` (`MIT`), `sanity-io/sanity` (`MIT`), `keystonejs/keystone` (`MIT`), `tinacms/tinacms` (`APACHE-2.0`), `strapi/strapi` (`NOASSERTION` — concepts uniquement), `directus/directus` (`NOASSERTION` — concepts uniquement).

### 1. Diagnostic de Notre Projet Actuel
* **Identité & Forces à préserver :**
  * Monorepo Full-TypeScript léger et rapide (`backend/` Hono + Drizzle/PostGIS + BullMQ, `harvester/` BullMQ/Zod, `frontend/` Expo 57 / RN 0.86 / Expo Router Web + iOS + Android, `packages/cli`, `packages/expo-sdui`).
  * Règle architecturale stricte **≤ 100 lignes par fichier** (`docs/02`), UX TDAH-friendly zéro friction (`docs/14`), AI Control Plane + MCP natif + RAG `pgvector`, zéro bloat (pas de GraphQL, pas de multi-SGBD).
* **Défauts & Manques critiques identifiés :**
  1. **Défauts QA navigateur ouverts (`logs/qa_defects_latest.json`) :**
     * `UX-TDAH-01` (P1/P2) sur `/`, `/login`, `/studio` : `export function Head()` dans `index.tsx`, `login.tsx` et `_layout.tsx` est ignoré par Expo Router (`import Head from 'expo-router/head'` doit être rendu en JSX), `studio.tsx` n'a aucun `<Head>`, et aucun titre `<h1>` sémantique (`accessibilityRole="header"` + `aria-level={1}`) n'est présent sur `/`, `/login`, `/studio` ou `ScreenShell`.
     * `UX-TDAH-03` (P1) sur `/login` : `LoginForm` et `FirstAdminForm` affichent `<ThemedText>` sans liaison `<label>`/`accessibilityLabelledBy`, et `FirstAdminForm` n'a pas d'`accessibilityLabel`.
     * `studio.tsx` imbrique des `<Pressable>` (`open-public-site`, `delete-site`) à l'intérieur d'un `<Pressable>` parent (`open-site-studio`).
  2. **Couverture des types dans la création rapide Studio & règles ≤ 100 lignes :**
     * `frontend/src/cms/studio/doc-create-bubble.tsx` (126 lignes > 100) ignore les types `integer`, `email`, `url`, `datetime`, affiche un `TextInput` libre pour `enum` au lieu de puces (`ChoiceRow`), et manque d'`accessibilityLabel`.
     * `frontend/src/cms/studio/menu-editor.tsx` (105 lignes > 100) repose sur des placeholders sans labels permanents.
  3. **SDK TypeScript généré (`backend/src/cms/ai/sdk-generator.ts`) :**
     * `TS_TYPE` omet `component` et `blocks` (retombent en `unknown`) et n'émet pas d'union littérale TypeScript pour les champs `enum` ayant `validationRules.enumValues`.
  4. **Observabilité & modularité Harvester (`harvester/src/core/webhook-delivery.ts`) :**
     * `handleNetworkError` réinitialise `const started = Date.now()` *après* l'échec du `fetchImpl` (enregistre toujours `latencyMs: 0`), duplique la construction du payload JSON et dépasse 100 lignes (137 lignes).

### 2. Synthèse des Meilleures Qualités Concurrentes (Harvesting)
* **`payloadcms/payload` (`MIT`, 46k★) :** Typage TypeScript strict bout-en-bout des schémas vers le client généré (`blocks`, `component`, unions `enum`) -> *Corrige `sdk-generator.ts`*.
* **`sanity-io/sanity` (`MIT`, 6.4k★) :** Structure sémantique Studio (titres, balises `<title>`, boutons d'action non imbriqués, accessibilité clavier) -> *Corrige `UX-TDAH-01`, `UX-TDAH-03` et `studio.tsx`*.
* **`keystonejs/keystone` (`MIT`, 10k★) :** Parité stricte entre types de champs du schéma et contrôles de création (`integer`, `email`, `url`, `datetime`, `enum` en sélection directe) -> *Corrige `doc-create-bubble.tsx`*.
* **`tinacms/tinacms` (`APACHE-2.0`, 13.9k★) :** Ergonomie d'édition et formulaires à labels explicites permanents -> *Corrige `login-form.tsx`, `first-admin-form.tsx`, `menu-editor.tsx`*.
* **`directus/directus` & `strapi/strapi` (`NOASSERTION` — concepts uniquement) :** Télémétrie fiable sur livraisons webhook en échec -> *Corrige `webhook-delivery.ts` (`latencyMs` réel)*.
* **Rejets volontaires ($A < 5$, règle d'or ADN) :** GraphQL (`keystone`/`strapi`) et multi-SGBD (`directus`) rejetés pour préserver la légèreté REST/MCP + PostGIS.

### 3. Plan d'Amélioration Priorisé (« Faire Mieux »)
| Priorité | Amélioration / Correction | Source | Comment faire mieux | $I$ | $A$ | $E$ | Score ($S$) |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | Corriger `<Head><title>`, `<h1>` sémantiques, `<label>` `/login`, imbrication `<Pressable>` (`UX-TDAH-01`/`03`) | `sanity` + `tinacms` | Composant partagé `<ScreenHead>` / `ScreenHeading` (h1 web + natif) + `FormField` partout sans dépendance externe | 9 | 10 | 2 | **45.0** |
| 2 | Parité `DocCreateBubble` (`integer`, `email`, `url`, `datetime`, `enum` en `ChoiceRow`) & découpage ≤ 100L | `keystone` + `tinacms` | Réutiliser `ChoiceRow`/`FormField` et extraire helper pur sous 100 lignes | 8 | 10 | 3 | **26.7** |
| 3 | Typage complet `generateSdk` (`component`, `blocks`, unions littérales `enum`) | `payload` | Unions TypeScript sûres si `enumValues` présent + tests `cms-sdk-realtime` | 8 | 9 | 3 | **24.0** |
| 4 | Mesure réelle `latencyMs` sur erreur réseau webhook + déduplication/split ≤ 100L | `directus` (concept) | Helper `buildWebhookPayload` partagé + passage de `started` + test unitaire vérifiant `latencyMs > 0` | 7 | 9 | 3 | **21.0** |

### 4. Prochaine Action Immédiate
Lancer le batch parallèle Codex `gpt-6-luna` sur 3 lanes disjointes (`ui-frontend`, `api-backend`, `core-engine`), puis valider par `npm run ci:local` et une inspection visuelle navigateur (`a2a-gateway` / `browser`) de l'export web.
