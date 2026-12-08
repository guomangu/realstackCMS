# Audit Concurrentiel — realstackCMS × Strapi v5 (`develop/docs`)

> **Source :** `https://github.com/strapi/strapi/tree/develop/docs` + `strapi/documentation` (`docusaurus/docs/cms/features/`) + inspection live `http://localhost:8081/studio/sitegu/entities` | **Date :** 2026-12-06
> **Licence Strapi :** `NOASSERTION` (`REVIEW_REQUIRED` / EE) — **concepts architecturaux et contrats fonctionnels uniquement, 100 % réécrits de zéro en TypeScript strict dans l'ADN RealStack (`≤ 100` lignes/fichier, Hono + Drizzle + PostGIS/pgvector + Expo Web/RN).**

### 1. Diagnostic de Notre Projet Actuel (`realstackCMS`)
* **Identité & Forces à préserver (ADN) :**
  * Monorepo Full-TypeScript léger et rapide (`backend/` Hono + Drizzle/PostGIS/pgvector + BullMQ, `harvester/` BullMQ/Zod, `frontend/` Expo 57 / RN 0.86 / Expo Router Web + iOS + Android, `packages/cli`, `packages/expo-sdui`).
  * Règle stricte **`≤ 100` lignes par fichier** (`docs/02`), UX TDAH-friendly zéro friction (`docs/14`), zéro bloat (pas de GraphQL, pas de multi-SGBD), sans `ON DELETE CASCADE` (soft-delete + révisions immuables), AI Control Plane + MCP natif + RAG `pgvector`.
  * Socle déjà en place : 145 tests backend, 29 harvester, 68 Vitest frontend, 8 CLI, 5 Expo SDUI.
* **Défauts & Manques critiques identifiés face à Strapi v5 & QA live (`/studio/sitegu/entities`) :**
  1. **QA Live `/studio/sitegu/entities` & Auth Guard :**
     * Accès direct à `/studio/sitegu/entities` déconnecté déclenche `401` (`admin/sites/sitegu/entity-types` + `auth/refresh`) avant redirection vers `/login` (contrairement à `/studio` qui sonde `/auth/session`).
     * `/studio/sitegu/entities` (ainsi que `views`, `cards`, `pages`, `content/[entityUid]`, `ai`, `plugins`) n'utilise pas `ScreenShell`/`<Head>` : aucun `<h1>`, aucun `<title>` spécifique, aucun landmark `<main>`.
     * `EntityCreateBubble`, `FieldAddBubble`, `components.tsx`, `releases.tsx`, `webhooks.tsx`, `team.tsx` utilisent des `<TextInput>` avec placeholder seul sans `<FormField>` (violation `UX-TDAH-03`).
     * Icônes d'onglets web affichent un glyphe générique `▼`.
  2. **Content-Type Builder & Composants (vs `packages/core/content-type-builder`) :**
     * 7 types backend (`integer`, `datetime`, `richtext`, `component`, `blocks`, `json`, `computed`) sont cachés du catalogue Studio (`field-types.ts`), et il manque `decimal`, `biginteger`, `time`, `password` (auto-haché et masqué), `color`, `private` (caché de l'API publique), `configurable`.
     * **Bug de validation `enum` :** `field-validators.ts` lit `validationRules.options` alors que `doc-create-helpers.ts` et `sdk-generator.ts` lisent `validationRules.enumValues`.
     * `uniqueValue: true` est stocké en schéma mais **non vérifié** à l'écriture des documents (`createDocument`/`updateDocument`).
     * Pas de **dossiers/groupes de Content-Types** (`cms_entity_groups`), pas d'édition de champ ni de réordonnancement ni de réglages `draftAndPublish`/`i18nEnabled`/`slugField`/`mainField` dans le Studio, et `components.tsx` impose du JSON brut au lieu d'un constructeur visuel + catégories de composants.
  3. **Document Service Engine & Content Manager (vs `packages/core/content-manager`, `database`, `api/rest`) :**
     * Manquent `unpublish`, `discardDraft`, `clone`, `firstPublishedAt`, actions groupées (`bulk/publish`, `bulk/unpublish`, `bulk/delete`), routes directes Single Type (`/api/v1/cms/:site/single/:uid`), projection `fields` réellement appliquée en lecture, opérateurs `$between`, `$notContains`, `$notContainsi`, `$startsWithi`, `$endsWithi`, syntaxe `connect`/`disconnect`/`set` sur relations, `locale=*` + suppression d'une locale, et `DocumentMiddlewares` (`useDocumentMiddleware`).
     * **Content Manager Studio :** `InlineDocBubble` n'édite qu'un seul champ en texte brut ; il manque l'éditeur multi-champs complet (tous types + sélecteur média + sélecteur/tri de relations + composants/blocs + onglets Brouillon/Publié + actions Publish/Unpublish/Discard/Clone/Workflow/Releases) et une vraie vue Tableau avec recherche, filtres combinés, tri de colonnes, pagination et sélection groupée + configurateur de layout (`listConfig`/`editConfig`).
  4. **Media Library (`upload`), Review Workflows (`review-workflows`), Audit Logs (`audit-logs`), RBAC/Tokens/End-Users (`admin`, `users-permissions`), Email (`email`), Data Transfer (`data-transfer`), Cron (`cron`) :**
     * Media Library sans dossiers (`cms_media_folders`), sans recherche/tri/filtre, sans tiroir de métadonnées/remplacement de fichier/sélection groupée ni modale `MediaPickerModal`.
     * `workflow.ts` est figé en dur : pas de workflows configurables par site/entité ni d'étapes ordonnées/couleurs/permissions/stage requis pour publier/assigné.
     * `releases.tsx` code en dur l'entité `'article'` et ne supporte pas `unpublish` ni le mode `require_all_ready` / `publish_ready_only`.
     * `cms_audit_logs` existe en base sans endpoint de requête/filtrage/export CSV ni écran Studio ; `TeamScreen` n'affiche ni la liste/révocation/régénération des tokens (API vs Admin vs Transfer) ni l'édition de rôles personnalisés ni la gestion des sessions actives / profil / mot de passe oublié / end-users publics (`users-permissions`).
     * Pas de service Email centralisé avec test d'envoi, pas de moteur Data Transfer portable (export/import complet + CLI `realstack export/import/transfer/types:generate`), ni de scheduler Cron + rétention automatique côté `harvester`.

### 2. Synthèse des Meilleures Qualités Concurrentes (`strapi/strapi/develop/docs`)
* **Content-Type Builder + Folders (`content-type-builder`) :** Dossiers 3 niveaux, catégories de composants, validations complètes, types scalaires riches (`decimal`, `biginteger`, `time`, `password`, `color`), `private`, génération de slug -> *Élimine le JSON brut et la limite à 12 types*.
* **Document Service + REST API (`document-service`, `content-manager`) :** `unpublish`, `discardDraft`, `clone`, `firstPublishedAt`, `bulk/*`, Single Type routes, `connect`/`disconnect`/`set`, middlewares document, projection `fields`, `$between`/`$notContains*`, vue Tableau + Éditeur multi-champs -> *Comble l'écart fonctionnel Content Manager*.
* **Review Workflows & Releases (`review-workflows`, `content-releases`) :** Workflows multi-étapes configurables par rôle + assigné + `requiredStageForPublishing` + releases multi-entités `publish`/`unpublish` + déduplication webhooks -> *Remplace le workflow figé et le bug `'article'`*.
* **Media Library DAM (`upload`) :** Dossiers hiérarchiques, recherche/tri/filtre, remplacement d'asset, actions groupées, picker réutilisable -> *Transforme `media.tsx` en vrai DAM*.
* **Admin, RBAC, Users-Permissions, Audit Logs, Email, Data Transfer, Cron & MCP (`admin`, `users-permissions`, `email`, `data-transfer`, `cron`, `mcp-server`) :** Séparation tokens `api`/`admin`/`transfer`, régénération, rôles custom, sessions actives (`keepCurrent`), end-users publics, Audit Logs filtrables + export CSV, Email test, Data Transfer CLI + UI, Cron/rétention -> *Atteint 100 % de parité Strapi v5*.
* **Rejets volontaires ($A < 5$, règle d'or ADN) :** GraphQL et multi-SGBD SQLite/MySQL rejetés (REST + MCP + Postgres/PostGIS/pgvector restent le cœur rapide).

### 3. Plan d'Amélioration Priorisé (« Faire Mieux »)
| Priorité | Domaine / Amélioration | Source Strapi | Approche « Faire Mieux » (ADN RealStack) | $I$ | $A$ | $E$ | Score ($S$) |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | Correctifs QA live (`/studio/sitegu/entities`, auth guard, `ScreenShell`, `FormField`, icônes onglets) + Builder complet (tous types, validation `enum`, `uniqueValue`, dossiers, composants visuels) | `content-type-builder` + `admin` | Divulgation progressive TDAH-friendly en 3 strates (sans mur de champs), zéro code/JSON brut | 10 | 10 | 3 | **33.3** |
| 2 | Document Service & Content Manager complet (`unpublish`, `discardDraft`, `clone`, `bulk/*`, Single Type, `connect`/`disconnect`, middlewares, Table View + Multi-Field Editor + Layouts) | `document-service` + `content-manager` | Bulles & tiroirs non bloquants + typesafe widgets + Preview SSE conservé | 10 | 10 | 4 | **25.0** |
| 3 | Review Workflows configurables + Releases multi-entités (`publish`/`unpublish`, dédup webhooks) + Cron/rétention Harvester | `review-workflows` + `content-releases` + `cron` | Assignation claire + garde-fou publication + déduplication BullMQ | 9 | 9 | 3 | **27.0** |
| 4 | Media Library (dossiers, recherche, filtres, replace, bulk, `MediaPickerModal`) | `upload` | Intégré au `StorageDriver` S3/local + focal point + presets Sharp existants | 9 | 9 | 3 | **27.0** |
| 5 | RBAC/Tokens (`api`/`admin`/`transfer`, régénération, rôles custom), Profil/Sessions/Reset MDP, End-Users & Permissions, Audit Logs UI/CSV, Email | `admin` + `users-permissions` + `audit-logs` + `email` | 100 % Drizzle/Hono léger sans dépendance lourde, garde SSRF/Argon2id/timing-safe | 9 | 9 | 4 | **20.3** |
| 6 | Data Transfer Engine (Export/Import UI + CLI `export/import/transfer/types:generate`) + MCP étendu + Expo SDUI | `data-transfer` + `mcp-server` | Bundle portable JSON + dry-run transactionnel + typage TS généré | 8 | 9 | 3 | **24.0** |

---

## Extension Architecturale Phase 2 — RealStack × Drupal CMS & Drupal Canvas (`drupal/cms` + `drupal/canvas`)

> **Licence Drupal :** `GPL-2.0-or-later` — **strictement aucune copie de code ; uniquement les concepts architecturaux réécrits 100 % de zéro en TypeScript MIT (`≤ 100` lignes/fichier, Hono + Drizzle/PG + Expo Web/RN).**
> **Objectif ADN :** Fusionner la rigueur métier Strapi v5 déjà acquise avec le découplage **3 couches** de Drupal (Données Structurées -> *Views / Visual Query Builder* -> *Canvas Composants à Props typées & Slots récursifs*) dans une interface **100 % visuelle par boutons et listes de boutons sans coder** (« style TDAH zéro friction »).

### 1. Écarts identifiés vs Drupal CMS & Drupal Canvas
1. **Pages linéaires vs Arbre de Composants à Slots Récursifs (`Canvas AST`) :**
   * `cms_pages.blocks` est actuellement limité à une liste plate de 4 types (`hero`, `view`, `entity_detail`, `richtext`). Impossible d'imbriquer visuellement un `HorizontalCarousel` -> `VisualQueryList` (slot `items`) -> `ContentCard` (slot `itemTemplate`) ni d'éditer l'arbre des calques ou des Patterns réutilisables.
2. **Data Binding Dynamique manquant :**
   * Les props de composants UI ne savent pas basculer visuellement entre valeur `static`, champ d'entité de route (`route_entity`) ou élément courant d'une boucle (`loop_item`).
3. **Views / Requêtes Visuelles sans filtres contextuels ni View Modes complets :**
   * `ViewBuilder` manque de logique `AND`/`OR`, de **filtres contextuels** (`excludeCurrent`, `matchRouteField`, paramètre d'URL), de **View Modes** sélectionnables visuellement (`card`, `teaser`, `mini_card`, `row`, `slot_template`) et de pagination avancée.
4. **Régions Globales & Labo Code Components absents :**
   * Pas de régions transverses (`header`, `footer`, `announcement`, `sidebar`) avec règles de visibilité ni de studio in-browser sandboxé pour créer un composant custom avec Props/Slots visuels et l'injecter dans la palette Canvas.
5. **Taxonomies Hiérarchiques, Pathauto & Filtres Exposés Interactifs absents :**
   * Manquent : vocabulaires de taxonomies arborescentes (`parent -> enfant`) réutilisables entre entités + type de champ `taxonomy`, motifs d'URL automatiques par entité (`pathPattern` ex. `/articles/:slug`), et filtres exposés cliquables sur `/s/:site`.

### 2. Tableau Priorisé « Copier et Faire Mieux » (Drupal CMS + Canvas)
| Priorité | Domaine Drupal / Canvas retenu | Pourquoi rejet ou adoption ($A \ge 5$) | Approche « Faire Mieux » (ADN RealStack, No-Code par Boutons) | $I$ | $A$ | $E$ | Score ($S$) |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | **Contrat SDC (`Props + Slots`) + AST Canvas Récursif + Validateur** | Adopter ($A=10$) : cœur réutilisable anti-duplication | Migration `0018_drupal_canvas_engine.sql`, catalogue natif (`HorizontalCarousel`, `VisualQueryList`, `ContentCard`, `Hero`, `Grid`, `RichText`, `CTA`, `Banner`) + évaluateur récursif backend/SSR/SDUI | 10 | 10 | 4 | **25.0** |
| 2 | **Data Binding Dynamique (`static` / `route_entity` / `loop_item` / `route_param`)** | Adopter ($A=10$) : supprime le copier-coller | Sélecteur visuel 100 % par boutons de champs (jamais de JSON/code brut) | 10 | 10 | 3 | **33.3** |
| 3 | **Visual Query Builder v2 (`Drupal Views`) + Filtres Exposés Visiteurs** | Adopter ($A=10$) : zéro SQL | Logique `AND`/`OR`, filtres contextuels (`excludeCurrent`, même catégorie/tag), pagination, filtres exposés cliquables en public & View Modes (`card`/`teaser`/`mini_card`/`row`/`slot_template`) | 10 | 10 | 3 | **33.3** |
| 4 | **Éditeur Visuel Canvas + Arbre des Calques + Patterns + Régions Globales** | Adopter ($A=10$) : composition totale | Éditeur TDAH par boutons (`+ Ajouter dans slot`, `↑`/`↓`, sauvegarder Pattern, régions `header`/`footer`/`sidebar`) + style sombre `GlassSurface` | 10 | 10 | 4 | **25.0** |
| 5 | **Taxonomies Hiérarchiques & Pathauto** | Adopter ($A=9$) : classement multi-entités & URLs propres | Vocabulaires + termes parent/enfant (`taxonomy` field + puces boutons) + `pathPattern` auto sur entités + fil d'Ariane | 9 | 9 | 3 | **27.0** |
| 6 | **In-Browser Code Components Lab (Sandboxé)** | Adopter ($A=9$) : extensibilité pro | Déclaration visuelle des Props/Slots par boutons, prévisualisation `<iframe sandbox>` live, publication 1-clic palette, rendu SSR HTML strictement échappé sans `eval` serveur | 8 | 9 | 3 | **24.0** |

### 3. Rejets Volontaires Anti-Bloat (« Pas de copie bête de Drupal », $A < 5$)
* **Rejetés :** système de hooks PHP/events legacy, Paragraphs redondants (remplacés par `Canvas AST` unifié + `blocks`), Render Arrays & Form API Drupal à 20 sous-tableaux de jointures, CKEditor monobloc, gestion multi-SGBD ou Drush. RealStack garde son noyau Hono + Drizzle/PG + Expo Web/RN `< 100` lignes/fichier et ses listes de boutons visuelles.

---

## Extension Concurrentielle Phase 8 — RealStack × Payload CMS & Puck Editor (`MIT`)

> **Sources récoltées (`neon-github-harvester`, `MIT`):** `payloadcms/payload` + `puckeditor/puck` (`2026-12-07`) — concepts réécrits 100 % en TypeScript strict (`<= 100L/fichier`), sans bloat Next.js/GraphQL.

| Priorité | Capacité Payload / Puck retenue | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Puck AI Canvas Generator + Section Presets + Clone bloc** | 10 | 10 | 3 | **33.3** | Générateur Canvas lié aux vraies entités/taxonomies du site (`POST .../canvas/generate` + MCP `cms_generate_canvas_tree`), bouton **Dupliquer** dans `NodeTree` et sections prêtes (`Hero CTA`, `Grille Articles`) |
| 2 | **Flux publics RSS 2.0 & JSON Feed v1.1 + auto-discovery SSR** | 9 | 9 | 3 | **27.0** | Routes publiques `/render/:siteSlug/feed.xml` & `feed.json` avec Pathauto `url` + `<link rel="alternate">` dans `ssr-html.ts` |
| 3 | **Undo/Redo Canvas + Règles visibilité Régions par boutons + Tablet 768px** | 9 | 9 | 3 | **27.0** | Historique Undo/Redo local en mémoire + boutons règles `includePaths`/`excludePaths` dans Studio Canvas |
| 4 | **Vérificateur de liens morts (`docRef` / CTA / Redirects) + Preview Split** | 8 | 9 | 3 | **24.0** | Audit statique & runtime des liens cassés avant publication |

---

## Extension Concurrentielle Phase 11 — RealStack × Drupal Webform + Webform Content Creator & Payload Form Builder

> **Références étudiées :** Drupal `webform` + `webform_content_creator` (`GPL-2.0-or-later`, **zéro code copié — architecture réécrite 100 % de zéro en TypeScript MIT**) & Payload CMS Form Builder (`MIT`).

| Priorité | Capacité Webform retenue | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, No-Code par Boutons, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Webform Content Creator (mapping champ→champ natif)** | 10 | 10 | 3 | **33.3** | Chaque soumission (ou validation modération) crée/met à jour automatiquement une fiche `cms_documents` sur n'importe quel `entityUid` via mapping visuel champ→champ |
| 2 | **Logique conditionnelle, Wizards & Répétiteurs infinis** | 10 | 10 | 4 | **25.0** | Étapes multi-vues (`steps`), règles `showIf`/`requiredIf` par boutons, groupes `repeater` illimités et validation Zod + conditionnelle stricte côté serveur |
| 3 | **Calculs mathématiques temps réel sécurisés (sans `eval`)** | 9 | 10 | 3 | **30.0** | Analyseur arithmétique pur TypeScript (`+ - * / () sum()`) partagé client/SDUI & recalculé impérativement côté serveur |
| 4 | **Droits granulaires (`edit-own`) & Workflow Modération** | 10 | 10 | 3 | **33.3** | ACL par formulaire (`public` / `authenticated` / rôles), édition a posteriori par propriétaire/jeton `timingSafeEqual`, et transitions `draft → pending → published / rejected` |

### Rejets Anti-Bloat ($A < 5$)
* **Rejetés :** YAML monolithiques Drupal à ~100 clés par handler, plugins PHP mail/token custom hérités, rendu HTML table-based legacy. RealStack unifie tout dans `cms_forms`/`cms_form_submissions` + `FormsBuilder` 100 % boutons + `DocumentService`.

---

## Extension Concurrentielle Phases 13–14 — Moteur Graphique Multi-Modes, Variables Site & Recettes Réseau Social / Wiki

| Priorité | Domaine retenu | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, No-Code par Boutons, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Thème Multi-Modes (`dark`/`dim`/`light`) + Couleurs & Variables Site** | 10 | 10 | 3 | **33.3** | Palette personnalisable (`background`/`surface`/`text`/`border`/`accent`) + variables site (`backgroundImageUrl`, `backgroundVideoUrl`, `logoUrl`, `customVars` `{{var.*}}`) via `/studio/:site/theme`, SSR CSS vars & SDUI |
| 2 | **Recette `social-community` + Compteurs/Réactions atomiques** | 9 | 9 | 3 | **27.0** | Posts, commentaires, profils end-users, réactions atomiques & Webform de publication modéré (zéro bloat) |
| 3 | **Recette `wiki-knowledge` + Révisions & Édition Propriétaire** | 9 | 9 | 3 | **27.0** | Hiérarchie par taxonomies, contribution par Webform (`edit-own` + workflow `pending -> published`), liens internes & recherche hybride |


---

## Extension Concurrentielle Phase 49 — RealStack × Umami (`MIT`) — Analytics Privacy-First & Télémétrie Conversions

> **Source récoltée (`neon-github-harvester`, `MIT`):** `umami-software/umami` (`40.6k★`, `2026-12-07`, `MIT` — PERMISSIVE_OK) — architecture réécrite 100 % en TypeScript strict (`<= 100L/fichier`) sur PostgreSQL/Drizzle.

| Priorité | Capacité Umami retenue | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, Zéro Cookie, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Collecte Privacy-First sans cookie (`POST /render/:site/collect`)** | 10 | 10 | 3 | **33.3** | `sessionHash` quotidien non-réversible (zéro IP brute, zéro cookie), pageviews + événements de conversion + UTM (`utmSource`, `utmMedium`, `utmCampaign`) + `deviceType` |
| 2 | **Tableau de Bord Analytics Studio (`/studio/:site/analytics`)** | 10 | 10 | 3 | **33.3** | KPIs (Vues, Visiteurs uniques, Événements), filtres `24h`/`7j`/`30j` par boutons, graphique barres SVG sans dépendance, Top Pages, Référents, Campagnes UTM & Export CSV |
| 3 | **Widget Canvas `ui.popular_pages` + CLI & SDUI** | 9 | 10 | 3 | **30.0** | Top pages publiques anonymisées (`GET /render/:site/popular-pages`), bloc Canvas `ui.popular_pages` (Web + SSR + SDUI) & CLI `realstack analytics` |

### Rejets Anti-Bloat ($A < 5$)
* **Rejetés :** cluster ClickHouse dédié, enregistrement vidéo de session (*session replay*), trackers tiers ou librairies lourdes (`chart.js`). RealStack unifie stockage PG (`0024_cms_analytics.sql`) + barres SVG natives légères.


---

## Extension Concurrentielle Phase 50 — RealStack × Commerce Headless (Catalogue, Panier, Coupons, Commandes & Webhooks Paiement)

> **Sources récoltées (`neon-github-harvester`):** `stripe/stripe-node` (`MIT`, `4.6k★`) & `medusajs/medusa` (`open-core`, `37.7k★`) — `vendurehq/vendure` (`GPLv3`, **zéro code copié**). Implémentation 100 % originale en TypeScript MIT (`<= 100L/fichier`).

| Priorité | Capacité Commerce retenue | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Catalogue Produits, Panier Serveur & Coupons (`cms_products`, `cms_carts`)** | 10 | 10 | 3 | **33.3** | Prix & remises recalculés impérativement côté serveur (zéro confiance client), gestion de stock atomique |
| 2 | **Checkout & Webhooks Paiement HMAC (`cms_orders`)** | 10 | 10 | 3 | **33.3** | Création de commande idempotente (`orderNumber`), webhook paiement signé `timingSafeEqual` & transitions d'état |
| 3 | **Studio Commerce (`/studio/:site/commerce`) + Widget `ui.product_catalog` + CLI/SDUI** | 9 | 10 | 3 | **30.0** | Gestion produits/coupons/commandes TDAH-friendly, widget catalogue + panier en 1 clic, CLI `realstack commerce` & SDUI |

### Rejets Anti-Bloat ($A < 5$)
* **Rejetés :** moteur GraphQL parallèle, taxes multi-juridictions complexes, multi-entrepôts distribués. RealStack garde un cœur REST/Drizzle/PG unifié.


---

## Extension Concurrentielle Phase 51 — RealStack × Newsletters, Segments CRM & Campagnes Automatisées

> **Sources récoltées (`neon-github-harvester`):** `resend/react-email` (`MIT`, `20.0k★`) & `useplunk/plunk` (`AGPL-3.0`, concepts uniquement — réécriture 100 % originale en TypeScript MIT `<= 100L/fichier`).

| Priorité | Capacité CRM / Newsletter retenue | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | **Contacts CRM, Tags & Désinscription 1-clic (`cms_crm_contacts`)** | 10 | 10 | 3 | **33.3** | Inscription publique sans friction, jeton `unsubscribeToken` unique + réabonnement idempotent |
| 2 | **Campagnes Newsletter Segmentées (`cms_newsletters`)** | 10 | 10 | 3 | **33.3** | Envoi ciblé par `segmentTag` via `EmailService` existant, suivi `sentCount` & `sentAt` |
| 3 | **Studio CRM (`/studio/:site/crm`) + Widget `ui.newsletter_signup` + CLI/SDUI** | 9 | 10 | 3 | **30.0** | Tableau contacts + éditeur campagne TDAH-friendly, widget capture email Canvas, CLI `realstack crm` & SDUI |

### Rejets Anti-Bloat ($A < 5$)
* **Rejetés :** moteur SMTP maison, éditeur drag-and-drop HTML tables legacy, séquences multi-branches complexes. RealStack réutilise `EmailService` + Markdown sûr.


---

## Extension Concurrentielle Phases 52–54 — Méga-Lot Multi-Familles (Booking SaaS · Fédération/Connecteurs · Automatisations Event-Driven)

> **Sources récoltées (`neon-github-harvester`):** `activepieces/activepieces` (`25.9k★`, `2026-12-07`), `calcom/cal.com` (concepts uniquement), `medusajs/medusa`. Implémentation 100 % originale en TypeScript MIT (`<= 100L/fichier`).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **52 · Portail SaaS & Booking** | Services réservables, disponibilités temps réel sans double-réservation, jeton d'annulation, widget `ui.booking_calendar`, Studio `/bookings` | 10 | 10 | 3 | **33.3** | Anti-conflit créneau atomique PG/mémoire, 0 bloat calendrier externe, CLI `realstack bookings` & SDUI |
| **53 · Fédération & Connecteurs** | Connecteurs `rss`/`json_feed`/`markdown_url`, garde SSRF stricte, déduplication `externalId`, runs d'import, widget `ui.federated_feed` | 10 | 9 | 3 | **30.0** | Zéro IP privée/loopback autorisée, historique `cms_import_runs`, Studio `/connectors`, CLI & SDUI |
| **54 · Automatisations Event-Driven** | Règles `Si événement → Alors action` (`webhook`, `email`, `crm_tag`, `analytics_event`), garde anti-boucle, logs d'exécution | 10 | 10 | 3 | **33.3** | Évaluation pure sans `eval`, `maxDepth: 3`, Studio `/automations`, CLI `realstack automations` & SDUI |


---

## Extension Concurrentielle Phases 55–59 — Méga-Vague 5 Familles (Abonnements · LMS · Support Tickets · Sondages/Événements · Feature Flags/RGPD)

> **Benchmarking continu (`MIT`/`Apache-2.0` concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `medusajs/medusa`, `calcom/cal.com` (concepts), `formbricks` (concepts), `unleash/unleash` (`Apache-2.0`), `chatwoot` (concepts).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **55 · Abonnements & Factures** | Plans `month`/`year`, souscriptions, factures numérotées, `ui.pricing_table`, Studio `/subscriptions` | 10 | 10 | 3 | **33.3** | Zéro verrouillage SaaS externe, facturation structurée & CLI/SDUI |
| **56 · LMS / Cours & Quiz** | Cours, leçons ordonnées, quiz corrigés serveur, progression & certificat, `ui.course_catalog` | 10 | 9 | 3 | **30.0** | Validation quiz côté serveur, zéro bloat SCORM, Studio `/courses` |
| **57 · Support Desk & Tickets** | Tickets numérotés, fils de messages, priorités/SLA, `ui.support_portal`, Studio `/tickets` | 9 | 10 | 3 | **30.0** | Suivi public par jeton/numéro + triage TDAH-friendly |
| **58 · Sondages Live & Événements RSVP** | Votes anti-doublon `voterHash`, événements à capacité bornée & RSVP, `ui.live_poll`, `ui.event_rsvp` | 9 | 10 | 3 | **30.0** | Comptage atomique & zéro cookie, Studio `/events` |
| **59 · Feature Flags & RGPD** | Flags déterministes par site (`rolloutPct`), demandes export/effacement RGPD, Studio `/flags` | 10 | 10 | 3 | **33.3** | Évaluation pure rapide sans SDK lourd, conformité RGPD native |


---

## Extension Concurrentielle Phases 60–64 — Méga-Vague 5 Familles (Affiliés · Roadmap/Changelog · Job Board · Galeries Média · Clés API & Usage)

> **Benchmarking continu (`MIT`/`Apache-2.0` concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `dubinc/dub` (concepts), `fider/fider` (`MIT`), `plane` (concepts), `immich` (concepts), `unkeyed/unkey` (`MIT`).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **60 · Affiliés & Parrainage** | Codes uniques, suivi clics/conversions, commissions BPS, `ui.affiliate_portal`, Studio `/affiliates` | 10 | 9 | 3 | **30.0** | Calcul entier en points de base (zéro flottant), CLI & SDUI |
| **61 · Roadmap & Changelog** | Votes anti-doublon `voterHash`, statuts roadmap, flux changelog, `ui.public_roadmap`, `ui.changelog_feed` | 10 | 10 | 3 | **33.3** | Zéro cookie, widgets Canvas natifs, Studio `/roadmap` |
| **62 · Job Board & Candidatures** | Offres filtrables (`remote`, `category`), candidatures visiteur, triage admin, `ui.job_board` | 9 | 9 | 3 | **27.0** | Workflow recrutement léger intégré au Studio `/jobs` |
| **63 · Galeries Média & Lightbox** | Galeries ordonnées, légendes/tags, `ui.media_gallery`, Studio `/galleries` | 9 | 10 | 3 | **30.0** | Rendu SSR + Expo Web/RN unifié, CLI & SDUI |
| **64 · Clés API & Usage Multi-Tenant** | Clés SHA-256 (secret affiché 1 fois), compteurs d'usage mensuels, révocation, Studio `/api-keys` | 10 | 10 | 3 | **33.3** | Zéro stockage en clair, audit & CLI `realstack apikeys` |


---

## Extension Concurrentielle Phases 65–70 — Méga-Vague 6 Familles (Devis B2B · Glossaire/FAQ · Annuaire/Avis · Shortlinks/QR · Alertes Santé · Audit SEO/a11y)

> **Benchmarking continu (`MIT`/`Apache-2.0` concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `dubinc/dub` (shortlinks/UTM), `unkeyed/unkey`, `directus` (directory/reviews), `lighthouse` (concepts SEO/a11y).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **65 · Devis B2B & Portail Client** | Demandes devis, lignes chiffrées, acceptation par jeton, `ui.quote_request`, Studio `/quotes` | 10 | 9 | 3 | **30.0** | Chiffrage entier en centimes, workflow `sent -> accepted` |
| **66 · Glossaire & FAQ** | Termes alphabétiques, FAQ votable (`helpfulCount`), `ui.glossary_index`, `ui.faq_accordion` | 9 | 10 | 3 | **30.0** | Recherche instantanée & rendu SSR/SDUI |
| **67 · Annuaire & Avis Modérés** | Fiches vérifiées, notes 1–5★ modérées, moyenne serveur, `ui.directory_grid` | 9 | 9 | 3 | **27.0** | Anti-spam par modération, Studio `/directory` |
| **68 · Shortlinks UTM & QR** | Liens `/r/:code`, compteur clics anonyme, SVG QR sans lib, Studio `/shortlinks` | 10 | 10 | 3 | **33.3** | Zéro dépendance externe, redirection sûre |
| **69 · Alertes & Monitoring** | Seuils (`error_rate`, `quota_80pct`), acquittement admin, Studio `/alerts` | 9 | 10 | 3 | **30.0** | Intégration native avec `Usage` & `Webhooks` |
| **70 · Audit SEO & a11y** | Score 0–100 (`title`, `h1`, `alt`, liens), historique audits, Studio `/seo-audit` | 10 | 10 | 3 | **33.3** | Audit pur TypeScript sans navigateur lourd |


---

## Extension Concurrentielle Phases 71–76 — Méga-Vague 6 Familles (Gamification · Forum Q&A · Crowdfunding · Chat Live · Planificateur Éditorial · OpenAPI/MCP Sync)

> **Benchmarking continu (`MIT`/`Apache-2.0` concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `discourse` (Q&A/badges), `chatwoot` (live chat), `postiz` (`Apache-2.0`, scheduler).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **71 · Gamification & Badges** | Badges, points, attribution & classement, `ui.leaderboard`, Studio `/gamification` | 9 | 9 | 3 | **27.0** | Zéro dépendance externe, CLI & SDUI |
| **72 · Forum Q&A & Votes** | Questions, réponses votables (`voterHash`), meilleure réponse `accepted`, `ui.qa_forum` | 10 | 10 | 3 | **33.3** | Anti-doublon atomique, Studio `/qa` |
| **73 · Crowdfunding & Paliers** | Objectifs `goalCents`, contributions `raisedCents`, `ui.fundraiser_card`, Studio `/fundraisers` | 9 | 9 | 3 | **27.0** | Calcul entier en centimes, CLI & SDUI |
| **74 · Chat Live & Salles** | Salles par site, messages persistés, modération, `ui.live_chat`, Studio `/chat` | 9 | 9 | 3 | **27.0** | Modération 1-clic, CLI & SDUI |
| **75 · Planificateur Éditorial** | Programmation datée multi-canaux (`web`/`newsletter`/`social`), Studio `/scheduler` | 10 | 10 | 3 | **33.3** | Vue calendrier/liste TDAH-friendly, CLI & SDUI |
| **76 · OpenAPI & MCP Sync** | Exposition `/api/v1/openapi.json` & outils MCP pour toutes les nouvelles familles | 10 | 10 | 2 | **50.0** | Zéro dette documentaire, AI Control Plane complet |


---

## Extension Concurrentielle Phases 77–81 — Méga-Vague 5 Familles (Enquêtes NPS · Coffre Partage · Petites Annonces · Certificats Vérifiables · Hygiène & Docs Sync)

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **77 · Enquêtes & NPS** | Enquêtes multi-questions, calcul NPS serveur, `ui.nps_survey`, Studio `/surveys` | 9 | 10 | 3 | **30.0** | Calcul NPS exact côté serveur, CLI & SDUI |
| **78 · Coffre Partage Sécurisé** | Liens expirables + quota téléchargements, `ui.secure_vault`, Studio `/vault` | 10 | 9 | 3 | **30.0** | Zéro fuite chemin disque, hash SHA-256 |
| **79 · Petites Annonces** | Annonces filtrables + demandes contact, `ui.classifieds_board`, Studio `/classifieds` | 9 | 9 | 3 | **27.0** | Modération & anti-spam intégrés |
| **80 · Certificats Vérifiables** | Vérification publique `/verify/:code`, révocation, `ui.certificate_verify`, Studio `/certificates` | 10 | 10 | 3 | **33.3** | Code unique infalsifiable, CLI & SDUI |
| **81 · Hygiène & Sync Docs** | Validation SQL `0024`–`0054`, sync `docs/07_avancement_tests.md`, `0` dette | 10 | 10 | 2 | **50.0** | Anti-entropie & cohérence totale |

---

## Extension Concurrentielle Phases 82–87 — Méga-Vague 6 Familles (Email Studio · E-Signatures · Redirections HTTP · Licences & Digital · Podcasts RSS · OpenAPI/MCP & QA Live)

> **Benchmarking continu (`MIT`/`Apache-2.0`/concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `resend/react-email` (`MIT`), `documenso/documenso` (`AGPL-3.0`, concepts uniquement — réécriture propre MIT), `calcom/cal.diy` (`MIT`), `directus/directus` (concepts redirections/workflows).

| Phase / Famille | Capacités retenues ($A \ge 8$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **82 · Studio Templates Email** | Templates transactionnels HTML/texte `{{var}}` échappés, preview, envoi test, logs, Studio `/emails` | 10 | 9 | 3 | **30.0** | Rendu pur sans `eval`, CLI & SDUI |
| **83 · E-Signatures & Contrats** | Demandes signature SHA-256, jetons signataires `/sign/:token`, piste d'audit, `ui.esign_portal`, Studio `/esign` | 10 | 9 | 3 | **30.0** | Réécriture MIT légère, zéro dépendance PDF lourde |
| **84 · Redirections 301/302/410** | Règles URL, compteur hits, import bulk, résolution publique, Studio `/redirects` | 10 | 10 | 2 | **50.0** | Validation anti open-redirect, CLI & SDUI |
| **85 · Licences & Livraisons Digitales** | Clés SHA-256, activations max, vérification/activation publique, `ui.license_checker`, Studio `/licenses` | 9 | 9 | 3 | **27.0** | Zéro stockage clé en clair, CLI & SDUI |
| **86 · Podcasts & Flux RSS iTunes** | Chaînes & épisodes audio, flux RSS 2.0 + tags iTunes, `ui.podcast_player`, Studio `/podcasts` | 9 | 9 | 3 | **27.0** | Génération XML échappée sans lib externe |
| **87 · OpenAPI/MCP Sync & QA Live** | Sync OpenAPI + outils MCP Phases 82–86, E2E `85`–`89`, QA DOM-only BrowserOS neo & hygiène `<= 100L` | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |


---

## Extension Concurrentielle Phases 88–93 — Méga-Vague 6 Familles (Status Page · A/B Experiments · Syndication Sociale · Portail Client/Jalons · Facturation HTML · OpenAPI/MCP & QA)

> **Benchmarking continu (`COMPETITOR_HARVEST_NEXT_WAVE.md`, `MIT`/`concepts uniquement`, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `louislam/uptime-kuma` (`MIT`, 95.3k⭐), `growthbook/growthbook` (concepts expérimentation A/B sans cookie), `gitroomhq/postiz-app` (`AGPL-3.0`, concepts uniquement — réécriture propre MIT), `makeplane/plane` (`AGPL-3.0`, concepts uniquement — réécriture propre MIT).

| Phase / Famille | Capacités retenues ($A \ge 7$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **88 · Status Page & Incidents** | Composants groupés, uptime %, incidents & timeline updates, maintenance, `ui.status_board`, Studio `/status-page` | 9 | 8 | 4 | **18.0** | Zéro dépendance Socket.IO, Store InMemory/PG unifié, CLI & SDUI |
| **89 · A/B Split Testing** | Expérimentations sans cookie (hash déterministe), variantes, impressions/conversions & lift, `ui.ab_variant`, Studio `/experiments` | 8 | 8 | 4 | **16.0** | Privacy-first sans tracking tiers ni SDK lourd, CLI & SDUI |
| **90 · Syndication Sociale** | Canaux (Mastodon/Bluesky/LinkedIn/X/Webhook), posts planifiés, publish-now, flux public, `ui.social_feed`, Studio `/social` | 8 | 8 | 4 | **16.0** | Réécriture MIT légère sans LangChain/Mastra, CLI & SDUI |
| **91 · Portail Client & Jalons** | Projets clients, jalons, livrables, approbation & feedback visiteur, `ui.client_portal`, Studio `/portal` | 9 | 7 | 4 | **15.75** | Intégré nativement au CMS/Canvas sans bloat Jira/Kanban |
| **92 · Facturation & Devis-to-Invoice** | Factures multi-lignes, taxes bps, statut `draft/sent/paid/void`, rendu HTML imprimable, `ui.invoice_viewer`, Studio `/invoices` | 9 | 8 | 4 | **18.0** | Génération HTML pure échappée, zéro lib PDF lourde, CLI & SDUI |
| **93 · OpenAPI/MCP & Hygiène** | Sync OpenAPI + outils MCP Phases 88–92, 5 specs E2E `90`–`94`, `ci:local` vert, `0` fichier `> 100L` | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |

### Rejets Anti-Bloat ($A < 5$)
- **Moteur complet de sondes réseau multi-régions Docker/Steam (`uptime-kuma`) :** rejeté ($A=3$), hors ADN CMS ; on garde la Status Page, les composants, incidents et maintenances.
- **Connecteurs Data Warehouse BigQuery/Snowflake/Databricks (`growthbook`) :** rejeté ($A=2$), inutilement lourd.
- **Orchestrateur LLM multi-agents social (`postiz-app`) & Gantt/Sprints complets (`plane`) :** rejeté ($A=3$, plus contrainte `AGPL-3.0`) ; réécriture MIT ciblée sur la syndication et les jalons clients.


---

## Extension Concurrentielle Phases 94–99 — Méga-Vague 6 Familles (Geo Store Locator · Consent CMP · Feedback Voting · Smart Tables · Brand Kit · OpenAPI/MCP & QA)

> **Benchmarking continu (`COMPETITOR_HARVEST_WAVE58.md`, `MIT`/`BSD-2-Clause`/concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `Leaflet/Leaflet` (`BSD-2-Clause`, 46k⭐), `orestbida/cookieconsent` (`MIT`, 5.8k⭐), `getfider/fider` (`AGPL-3.0`, concepts uniquement — réécriture propre MIT), `nocodb/nocodb` (concepts uniquement — grilles no-code & export CSV).

| Phase / Famille | Capacités retenues ($A \ge 7$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **94 · Geo Store Locator** | Points d'intérêt géolocalisés, calcul Haversine rayon km, catégories & horaires, `ui.map_locator`, Studio `/geo-locator` | 9 | 9 | 3 | **27.0** | Zéro dépendance Leaflet lourde côté serveur, CLI & SDUI |
| **95 · Consent CMP (RGPD)** | Bandeau consentement, catégories granulaires, journal d'audit anonymisé, `ui.consent_banner`, Studio `/consent` | 9 | 9 | 3 | **27.0** | Conformité RGPD native sans script tiers, CLI & SDUI |
| **96 · Feedback & Feature Voting** | Idées utilisateurs, statuts (`open/planned/in_progress/completed`), votes idempotents, `ui.feedback_board`, Studio `/feedback` | 8 | 8 | 3 | **21.3** | Réécriture MIT légère intégrée au CMS, CLI & SDUI |
| **97 · Smart Tables & CSV Sync** | Tables no-code typées, lignes éditables, export CSV anti-injection de formules, `ui.smart_table`, Studio `/smart-tables` | 9 | 8 | 4 | **18.0** | Zéro bloat spreadsheet complet, CLI & SDUI |
| **98 · Brand Kit & White-Label** | Palette, polices, logo, variables CSS assainies `/render/:site/brand-kit.css`, `ui.brand_kit`, Studio `/brand-kit` | 8 | 9 | 3 | **24.0** | Thème CSS pur sans injection dangereuse, CLI & SDUI |
| **99 · OpenAPI/MCP & Hygiène** | Sync OpenAPI + outils MCP Phases 94–98, 5 specs E2E `95`–`99`, `ci:local` vert, `0` fichier `> 100L` | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |

### Rejets Anti-Bloat ($A < 5$)
- **Moteur complet de tuiles WebGL / éditeur vectoriel (`Leaflet` plugins lourds) :** rejeté ($A=4$), on privilégie l'API géo + liste/carte légère.
- **Éditeur spreadsheet temps réel multi-curseur & formules Excel (`nocodb`) :** rejeté ($A=3$), hors périmètre CMS.


---

## Extension Concurrentielle Phases 100–105 — Méga-Vague 6 Familles (Webhook Portal · Onboarding Tours · Task Runner · Loyalty & Gift Cards · Data Importers · OpenAPI/MCP & QA)

> **Benchmarking continu (`COMPETITOR_HARVEST_WAVE59.md`, `MIT`/`Apache-2.0`/concepts uniquement, réécriture 100 % TypeScript MIT `<= 100L/fichier`):** `svix/svix-webhooks` (`MIT`, 3.5k⭐), `shipshapecode/shepherd` (13.8k⭐, concepts onboarding), `triggerdotdev/trigger.dev` (`Apache-2.0`, 16.9k⭐), `medusajs/medusa` (`MIT` core, 37.6k⭐).

| Phase / Famille | Capacités retenues ($A \ge 7$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **100 · Webhook Portal & Replay** | Catalogue topics, journal livraisons signées, replay 1-clic, `ui.webhook_status`, Studio `/webhook-portal` | 9 | 9 | 3 | **27.0** | Zéro dépendance Rust/Kafka, intégré au bus CMS, CLI & SDUI |
| **101 · Onboarding Tours** | Parcours guidés multi-étapes, suivi complétion visiteur, `ui.onboarding_tour`, Studio `/onboarding` | 8 | 9 | 3 | **24.0** | Déclaratif JSON/SDUI multi-plateformes sans DOM hack, CLI & SDUI |
| **102 · Background Task Runner** | Définitions cron/jobs, historique runs, retry/statut, `ui.task_status`, Studio `/task-runner` | 9 | 8 | 3 | **24.0** | Store unifié InMemory/PG sans runtime Docker externe, CLI & SDUI |
| **103 · Loyalty & Gift Cards** | Cartes cadeaux (hash), points fidélité & ledger atomique, `ui.loyalty_wallet`, Studio `/loyalty` | 9 | 8 | 4 | **18.0** | Zéro stockage code clair, solde atomique, CLI & SDUI |
| **104 · Data Importers (CSV/JSON)** | Pipelines mapping champs, dry-run validation, import batch, `ui.import_status`, Studio `/importers` | 9 | 9 | 3 | **27.0** | Réutilisation directe Document Engine, CLI & SDUI |
| **105 · OpenAPI/MCP & Hygiène** | Sync OpenAPI + outils MCP Phases 100–104, 5 specs E2E `100`–`104`, `ci:local` vert, `0` fichier `> 100L` | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |

### Rejets Anti-Bloat ($A < 5$)
- **Broker Kafka/RabbitMQ complet (`svix`) & runtime VM isolé (`trigger.dev`) :** rejetés ($A=2$), hors ADN CMS léger.


---

## Extension Concurrentielle Phases 106–111 — Fusion Conceptuelle Drupal & Directus (`Concepteur #3 — Vague 60`)

> **Architecture de Référence :** Fusion **Directus** (schéma SQL transparent, mapping visuel JSON, éditeur nodal de *Flows* & déclencheurs manuels contextuels sur les fiches) × **Drupal** (entités typées de premier ordre, résolution intelligente de relations *Feeds/Entity Reference* avec *Auto-create* et *Upsert* non destructif, *External Entities* unifiées dans les *Views*, moteur *ECA* `Event-Condition-Action`, et *Webforms* multi-étapes conditionnels avec enrichissement API + liaison multi-entités).

| Phase / Famille | Capacités retenues ($A \ge 9$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **106 · Visual JSON & API Mapper** | Exploration arborescence JSON, mapping visuel champs → colonnes/entités, dry-run preview, Studio `/api-mapper` | 10 | 10 | 3 | **33.3** | Intégré au schéma Drizzle & Document Engine sans boîte noire |
| **107 · Smart Entity Resolution & Upsert** | Résolution automatique relations, `autoCreate` à la volée, `upsert` non destructif `(external_source, external_id)` | 10 | 10 | 3 | **33.3** | Préserve commentaires/notes/liens locaux lors des resyncs |
| **108 · External Entities Unifiées** | Entités distantes/hydratées indexées & requêtables dans `cms_views`, `VisualQueryList`, `SiteSearchBar`, `ui.external_entity_list` | 9 | 9 | 3 | **27.0** | Même contrat SDUI/Views que les documents natifs |
| **109 · Visual Flows & Boutons Contextuels** | Graphe nodal (`trigger\|http_request\|transform\|condition\|write_entity`), exécution trace, boutons manuels dans `DocEditForm`/`ContentTableView`, Studio `/flows` | 10 | 10 | 4 | **25.0** | Retour immédiat + rafraîchissement fiche sans quitter l'écran |
| **110 · ECA Hooks & Webform Wizards** | Hooks cycle de vie (`before_form_save`, `on_publish`, `on_entity_update`) + Webforms multi-étapes conditionnels avec enrichissement API & création multi-entités | 10 | 9 | 4 | **22.5** | Unification native Webforms + Flows + Document Service |
| **111 · OpenAPI/MCP, E2E & Live QA** | Sync OpenAPI/MCP, specs E2E `105`–`109`, `ci:local` vert, `0` fichier `> 100L`, QA BrowserOS Neo DOM-only | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |


---

## Extension Concurrentielle Phases 112–118 — Refonte Interface d'Administration « Craft CMS Edition » (`Concepteur #4 — Vague 61`)

> **Référentiel UX :** *Anatomie d'une Interface sans Friction : L'Expérience Craft CMS* + `COMPETITOR_HARVEST_CRAFT_ADMIN.md` (`craftcms/cms`, `payloadcms/payload` MIT, `directus/directus`). Réécriture 100 % originale TypeScript/Expo/Drizzle (`<= 100L/fichier`, zéro copie de code non permissif).

| Phase / Famille | Capacités retenues ($A \ge 9$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **112 · Editorial Shell, Sidebar Invariante & Vocabulaire Métier** | Palette éditoriale neutre, barre latérale gauche fixe (*Entrées*, *Catégories*, *Assets*, *Utilisateurs*, *Modélisation*, *Paramètres*) + lanceur rapide `Cmd/Ctrl+K`, adaptation dynamique du vocabulaire métier sans jargon | 10 | 10 | 3 | **33.3** | Rétrocompatible avec les 50+ ateliers existants via lanceur unifié & tiroir mobile |
| **113 · Split-Screen Live Preview Temps Réel & Multi-Cibles** | Écran scindé gauche/droite (`Cmd/Ctrl+P`), push temps réel `rs:live-draft-patch` à chaque frappe, défilement synchronisé vers le champ édité, switch *Desktop/Tablette/Mobile* + cibles (*Page*, *Carte*, *Social OG*) | 10 | 10 | 3 | **33.3** | Réactivité milliseconde sans rechargement ni perte de focus |
| **114 · Champ Modulaire *Matrix* & Éditeurs *Slide-out*** | Type `matrix` typé (*Titre+Texte*, *Galerie*, *Citation*, *Chiffres clés*, *CTA*, *Embed*), drag-and-drop, replier/déplier tout, dupliquer/désactiver/insérer, panneaux latéraux *Slide-out* superposés | 10 | 10 | 4 | **25.0** | Liberté éditoriale structurée sans casser le design system |
| **115 · *Field Layout Designer* Visuel** | Grille glisser-déposer par onglets (*Contenu*, *SEO*, *API*), largeurs `25%`/`50%`/`75%`/`100%`, règles conditionnelles visuelles, bibliothèque de champs réutilisables avec surcharge libellé/aide | 10 | 10 | 4 | **25.0** | Formulaires compacts côte-à-côte + conditions évaluées live dans `DocEditForm` |
| **116 · Relations Contextuelles & Gestionnaire *Assets* Moderne** | Modale de recherche instantanée + cartes compactes réorganisables, *Create on the fly* (`+ Nouvel élément` en *Slide-out*), remplacement de fichier à la volée, éditeur d'image (recadrage, rotation, **point focal** visuel) | 10 | 9 | 3 | **30.0** | Zéro rupture de contexte lors de la création d'entités liées |
| **117 · *Element Indexes*, Pastilles d'État & Brouillons Nommés** | Colonnes personnalisables, tri, vues filtrées sauvegardées en sidebar, pastilles (*Publié* vert, *Programmé* orange, *Désactivé* gris, *Expiré* rouge), auto-save isolé, brouillons nommés, historique/diff 1-clic, présence live | 10 | 10 | 4 | **25.0** | Droit à l'erreur absolu sans écraser la production |
| **118 · Parité CLI/SDUI, E2E & QA Live BrowserOS Neo** | Sync OpenAPI/MCP, helpers CLI/SDUI, 5 specs E2E `110`–`114` (`<= 100L`), `ci:local` vert, `0` fichier `> 100L`, QA DOM-only BrowserOS Neo `:8083` | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |

### Rejets Anti-Bloat ($A < 5$)
- **Page-builders CSS libres multi-colonnes arbitraires :** rejetés ($A=2$), remplacés par les blocs *Matrix* typés et le *Field Layout Designer* `25/50/75/100%`.


---

## Extension Concurrentielle Phases 120–124 — Headless GraphQL, Content Staging, Editorial Mentions & Focal-Point CDN (`Concepteur #4 — Vague 63`)

> **Benchmarking (`COMPETITOR_HARVEST_WAVE63.md`):** `keystonejs/keystone` (`MIT`), `tinacms/tinacms` (`Apache-2.0`), `graphql/graphql-js` (`MIT`). Réécriture 100 % originale TypeScript (`<= 100L/fichier`).

| Phase / Famille | Capacités retenues ($A \ge 9$) | $I$ | $A$ | $E$ | Score ($S$) | Approche « Faire Mieux » (RealStack, `<= 100L`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **120 · Headless GraphQL & Persisted Queries** | Endpoint `/api/v1/graphql/:siteSlug` auto-dérivé des entités/champs/matrix + persisted queries cachées + Studio `/graphql` playground | 10 | 9 | 3 | **30.0** | Zéro serveur Apollo lourd, exécution directe sur `DocumentStore` & `EntityStore` |
| **121 · Multi-Environment Content Staging** | Snapshots d'environnements (`draft` / `staging` / `production`), diff visuel & promotion sélective 1-clic, Studio `/staging` | 9 | 9 | 3 | **27.0** | Intégré aux révisions & Craft Named Drafts sans base séparée |
| **122 · Inline Field Comments & @Mentions** | Commentaires ancrés par champ dans `DocEditForm` + `@mentions` + boîte de notifications dans `CraftSidebar`, résolution 1-clic | 9 | 10 | 3 | **30.0** | Collaboration éditoriale native sans outil externe |
| **123 · Focal-Point Asset Srcset & Transforms** | Générateur `srcset` / `<picture>` & URLs `/render/:siteSlug/media/:id/transform?w=...&h=...&fit=crop` utilisant `focal_x`/`focal_y`/`rotate_deg` | 9 | 10 | 2 | **45.0** | Exploite directement l'éditeur de point focal Craft (Phase 116) |
| **124 · OpenAPI/MCP, CLI/SDUI, E2E & QA Live** | Sync OpenAPI/MCP, CLI `graphql`/`staging`, SDUI `focal-image.mjs`, 4 specs E2E `116`–`119` (`<= 100L`), `ci:local` vert | 10 | 10 | 2 | **50.0** | Boucle fermée `Testeur-Contrôleur <-> Workers` |


---

## Wave 65 — Craft CMS 5/6 Deep Authoring + Unified Inbox (`twentyhq/twenty`, `novuhq/novu`, `outline/outline`)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (aucune copie de code ; inspiration purement architecturale).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Craft CMS 5/6 Live Preview Split-Screen + Preview Targets + Viewport Presets** ($A=10, I=9, E=4 \Rightarrow S=22.5$) : aperçu temps réel côte à côte avec brouillon provisoire et lien de partage temporaire.
  2. **Craft Element Index Condition Builder + Footer Bulk Actions + Element Selector Modal** ($A=10, I=9, E=4 \Rightarrow S=22.5$) : filtrage logique `Tout/N'importe lequel`, actions groupées (*Activer / Désactiver / Exporter CSV-JSON / Supprimer*) et modale de sélection unifiée.
  3. **Unified Notification & Activity Inbox (`Novu` pattern)** ($A=8, I=8, E=3 \Rightarrow S=21.3$) : centre de notifications in-app intégré à l'en-tête Craft (mentions, workflows, formulaires, alertes file d'attente) avec *Marquer tout comme lu*.


---

## Wave 69 — Studio DX Pro (Sanity Presentation/Visual Editing × Strapi Releases × Craft Project Config Diff/Sync) (`sanity-io/sanity`, `strapi/strapi`, `payloadcms/payload`)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (aucune copie de code ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Sanity Presentation / Visual Click-to-Edit Overlays** ($A=10, I=9, E=3 \Rightarrow S=30.0$) : attributs `data-craft-field` + surbrillance interactive dans `LivePreviewSplitPane` pour sauter en 1 clic au champ cible dans `DocEditForm`.
  2. **Strapi Content Releases (Publication Atomique Planifiée)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : regroupement de brouillons/pages dans une Release datée avec détection de conflits et publication atomique transactionnelle.
  3. **Project Config Declarative Diff & Sync** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : export, comparaison (`added`/`changed`/`removed`) et application dry-run/réelle des schémas (`sections`, `entityTypes`, `fieldLayouts`, `taxonomies`, `routes`) entre environnements.
  4. **Vague d'Hygiène & Déduplication** ($A=8, I=8, E=2 \Rightarrow S=32.0$) : factorisation de helpers dupliqués, contrôle strict `<= 100` lignes/fichier et couverture E2E étendue.


---

## Wave 70 — Commerce Checkout Pro & Multi-Tenant Edge Hooks (`medusajs/medusa` MIT, `appwrite/appwrite` BSD-3-Clause)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (aucun emprunt `AGPL`, `twentyhq/twenty` écarté ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Commerce Cart, Promo Codes & Checkout Flow (`medusajs/medusa` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : paniers persistants, codes promo/remises calculés serveur, calcul de taxes/livraison et finalisation idempotente de commande.
  2. **Event-Driven Edge Hooks & Audit Explorer (`appwrite/appwrite` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : déclencheurs événementiels sécurisés (`entry.published`, `order.created`, `user.invited`) avec filtrage des logs d'audit et replay 1-clic.
  3. **API Keys Scope Matrix & Usage Quotas** ($A=8, I=8, E=2 \Rightarrow S=32.0$) : matrice granulaire de permissions par clé API (`read`/`write`/`publish`) avec compteur d'appels et révocation instantanée.


---

## Wave 71 — Multi-Channel Notification Workflows & Knowledge/Booking Pro (`novuhq/novu` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (aucun emprunt `AGPL`/`BSL`, `calcom/cal.com` et `outline/outline` écartés ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Multi-Channel Notification Workflows & Digest (`novuhq/novu` MIT pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : templates de notification multi-canaux (`in-app`, `email`, `webhook`), règles de regroupement (*digest*) et préférences par utilisateur.
  2. **Knowledge Base Tree & Instant Full-Text Search** ($A=9, I=8, E=3 \Rightarrow S=24.0$) : arborescence hiérarchique de pages de documentation (`knowledge.tsx`), temps de lecture estimé, et recherche instantanée côté public & Studio.
  3. **Bookings Availability Windows & Conflict Guard** ($A=8, I=8, E=3 \Rightarrow S=21.3$) : plages horaires disponibles par ressource/jour et blocage automatique des doubles réservations.


---

## Wave 72 — Background Task Pipelines, Real-Time SSE Subscriptions & Backup/Restore Studio (`pocketbase/pocketbase` MIT, `triggerdotdev/trigger.dev` Apache-2.0)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences permissives MIT/Apache-2.0 ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Background Task Pipelines & Retry Runs (`triggerdotdev/trigger.dev` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : exécution multi-étapes dans `task-runner` avec journal d'étapes, statut granulaire et relance (*retry*) d'un run en échec.
  2. **Real-Time SSE Subscriptions (`pocketbase/pocketbase` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : flux SSE filtré par collection/entité (`/api/v1/render/:siteSlug/realtime?entity=...`) pour rafraîchir les listes/widgets Studio & Canvas sans polling lourd.
  3. **Site Backup Export & Restore Checkpoints (`utilities` / `transfer`)** ($A=8, I=8, E=3 \Rightarrow S=21.3$) : création, téléchargement et restauration vérifiée d'archives JSON horodatées depuis `utilities.tsx`.


---

## Wave 73 — Automation Step Branching, API Rate-Limit Analytics & Webhook Delivery Replay (`activepieces/activepieces` MIT, `unkeyed/unkey` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences 100 % MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Automation Flow Branching & Dry-Run Test (`activepieces/activepieces` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : exécution pas-à-pas à blanc (*dry-run*) des flux d'automatisation avec conditions de branchement (`if/else`) et trace d'entrée/sortie par nœud.
  2. **API Key Rate-Limit Quotas & Usage Analytics (`unkeyed/unkey` pattern)** ($A=9, I=8, E=3 \Rightarrow S=24.0$) : fenêtres de quota par clé API (`remaining`, `resetAt`, `blockedCount`) et graphiques/compteurs d'usage dans `api-keys.tsx`.
  3. **Webhook Dead-Letter Queue & 1-Click Replay (`webhooks` / `webhook-portal`)** ($A=8, I=8, E=2 \Rightarrow S=32.0$) : inspection des livraisons échouées (code HTTP, latence, payload) et relance unitaire ou groupée.


---

## Wave 74 — Privacy-First Analytics Funnels & Interactive API/GraphQL Collections (`umami-software/umami` MIT, `hoppscotch/hoppscotch` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences 100 % MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Analytics Conversion Funnels & Retention Cohorts (`umami-software/umami` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : définition d'entonnoirs multi-étapes (ex. `/ -> /pricing -> /checkout`) et calcul des taux de conversion/abandon par étape dans `analytics.tsx`.
  2. **Saved API & GraphQL Collections (`hoppscotch/hoppscotch` pattern)** ($A=9, I=8, E=3 \Rightarrow S=24.0$) : sauvegarde, partage et exécution en 1 clic de requêtes GraphQL/REST nommées avec variables d'environnement dans `graphql.tsx` / `api-mapper.tsx`.
  3. **Custom Goals & UTM Attribution Breakdown** ($A=8, I=8, E=2 \Rightarrow S=32.0$) : suivi des sources UTM (`utm_source`, `utm_campaign`) et objectifs personnalisés sans cookies tiers.


---

## Wave 75 — Newsletter Campaigns, Audience Segmentation & Visual Email Block Builder (`TryGhost/Ghost` MIT, `resend/react-email` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences 100 % MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Audience Segmentation & Newsletter Campaign Dispatch (`TryGhost/Ghost` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : segments dynamiques d'abonnés (`status`, `tags`, `tier`), prévisualisation d'audience et envoi batch idempotent de campagnes newsletter dans `crm.tsx` / `emails.tsx`.
  2. **Visual Email Block Compiler & Preview (`resend/react-email` pattern)** ($A=9, I=8, E=3 \Rightarrow S=24.0$) : compilation de blocs email typés (`hero`, `text`, `cta`, `divider`) en HTML inline responsive + aperçu temps réel dans `emails.tsx`.
  3. **Bounce/Unsubscribe Guard & Campaign Metrics** ($A=8, I=8, E=2 \Rightarrow S=32.0$) : exclusion automatique des désabonnés/rebonds et suivi `sent`/`opened`/`clicked` par campagne.


---

## Wave 76 — Conditional Form Branching, Abandoned Cart Recovery & Gift Vouchers (`vendure-ecommerce/vendure` MIT, `formkit/formkit` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences 100 % MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Conditional Form Step Branching (`formkit/formkit` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : règles conditionnelles d'affichage/saut d'étapes (`showIf`, `skipTo`) dans `forms` / `webform-wizard` évaluées côté client et validées côté serveur.
  2. **Abandoned Cart Recovery & Reminder Trigger (`vendure-ecommerce/vendure` pattern)** ($A=9, I=8, E=3 \Rightarrow S=24.0$) : détection de paniers abandonnés > X minutes et génération idempotente de rappels avec lien de reprise.
  3. **Gift Cards / Store Credit Balance Ledger** ($A=8, I=8, E=3 \Rightarrow S=21.3$) : émission de cartes cadeaux (`code`, `initialBalanceCents`, `remainingCents`) et déduction atomique lors du checkout.


---

## Wave 77 — Craft Data Tables Pro, Command Palette ⌘K Pro & Hygiène Finale (`shadcn-ui/ui` MIT, `tanstack/table` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences 100 % MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Smart Data Tables Pro (`tanstack/table` pattern)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : épinglage de colonnes, tri multi-colonnes, sélection par plage (`Shift+clic`), export CSV filtré et vues enregistrées dans `smart-tables.tsx` & `entries.tsx`.
  2. **Command Palette `⌘K` Pro & Raccourcis Clavier (`shadcn-ui/ui` pattern)** ($A=9, I=8, E=2 \Rightarrow S=36.0$) : navigation instantanée vers toutes les 84 pages Studio, création rapide d'entrée/site et bascule thème clair/sombre depuis `CraftLauncher`.
  3. **Vague d'Hygiène & Déduplication Finale** ($A=9, I=8, E=2 \Rightarrow S=36.0$) : factorisation des patterns Studio répétés, contrôle `<= 100` lignes/fichier et vérification visuelle BrowserOS Neo finale vs Craft CMS 5.x.


---

## Wave 78 — AI-Native Token-Minimal CMS Control API, Macro-Blueprints & `llms.txt` (`vercel/ai` Apache-2.0, `modelcontextprotocol/servers` MIT)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences permissives Apache-2.0 / MIT ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Token-Minimal Macro-Blueprint & Patch API (`POST /api/v1/ai/blueprint` & `/patch`)** ($A=10, I=10, E=3 \Rightarrow S=33.3$) : création/mise à jour complète d'un site complexe (entités, field layouts, taxonomies, pages, blocs Canvas, navigation, brand-kit, recettes commerce/CRM/social/workflows) en **1 seul appel JSON compact** avec alias courts, valeurs par défaut intelligentes, `dryRun` diff et erreurs Zod ultra-concises.
  2. **AI-Optimized `llms.txt` & Compact Schema Pack (`GET /api/v1/ai/llms.txt` & `/schema-pack`)** ($A=10, I=10, E=2 \Rightarrow S=50.0$) : documentation ultra-dense (< 2 000 tokens) servie en `text/markdown` et JSON compressé pour qu'une IA maîtrise l'intégralité de l'API de contrôle CMS dès le premier appel.
  3. **Studio AI Control & Token-Budget Preview (`ai.tsx`)** ($A=9, I=9, E=2 \Rightarrow S=40.5$) : panneau dans le Studio affichant le `llms.txt` live, un testeur de Macro-Blueprint (`dryRun` + estimation de tokens) et l'export compact d'un site existant.


---

## Wave 79 — Native AI MCP Server Bridge & Ultra-Compact Incremental Patch DSL (`modelcontextprotocol/typescript-sdk` MIT, `supabase/supabase` Apache-2.0)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences permissives MIT / Apache-2.0 ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **Native CMS MCP Endpoint (`POST /api/v1/ai/mcp`)** ($A=10, I=10, E=3 \Rightarrow S=33.3$) : pont JSON-RPC 2.0 (`tools/list`, `tools/call`) exposant `cms_llms_txt`, `cms_schema_pack`, `cms_macro_blueprint`, `cms_patch_compact` et `cms_site_verify` pour piloter le CMS depuis n'importe quel client MCP.
  2. **Incremental Compact Patch DSL (`POST /api/v1/ai/blueprint/patch-compact`)** ($A=9, I=9, E=3 \Rightarrow S=27.0$) : mutations ciblées atomiques (ajout/édition d'entité, champ, page ou bloc Canvas) sans ré-émettre le blueprint complet.
  3. **AI-Optimized MCP Reference (`docs/AI_MCP_TOOLS.md`) & Studio Tester (`ai.tsx`)** ($A=9, I=8, E=2 \Rightarrow S=36.0$).


---

## Wave 80 — Ultra-Compact AI Site Preset Compiler (< 100 Tokens) & Public `llms.txt` Discovery (`assistant-ui/assistant-ui` MIT, `drizzle-team/drizzle-orm` Apache-2.0)
- **Licence / DNA** : `realstackCMS` reste 100 % MIT (licences permissives MIT / Apache-2.0 ; réécriture originale TypeScript `<= 100L/fichier`).
- **Candidats retenus ($S = (I \times A)/E$, $A \ge 5$)** :
  1. **100-Token AI Site Preset Compiler (`POST /api/v1/ai/site-presets/compile`)** ($A=10, I=10, E=2 \Rightarrow S=50.0$) : génère un site complet (entités, pages, Canvas, navigation, brand-kit, données d'exemple) depuis un JSON minimal (`{ preset, slug, name, brandColor, locales }`) en **< 100 tokens**.
  2. **Public Site AI Discovery (`GET /s/:siteSlug/llms.txt` & `/api/v1/render/:siteSlug/ai-manifest.json`)** ($A=9, I=9, E=2 \Rightarrow S=40.5$) : expose automatiquement le plan lisible par IA de tout site publié.
  3. **Studio 1-Click Preset Builder & Doc IA Finale (`ai.tsx`, `docs/AI_CMS_QUICKSTART.md`)** ($A=9, I=8, E=2 \Rightarrow S=36.0$).
