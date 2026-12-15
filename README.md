# **The Universal Stack**

**AI-Native. File-Based. Spatial by Design.**

L'architecture de référence pour les applications modernes. Déployez une plateforme sans compromis sur le Web, iOS et Android à partir d'une seule base de code. Propulsée par un moteur géospatial avancé et une modélisation de données d'une flexibilité absolue.

## **🌍 Compatibilité Universelle**

**Tout le développement est nativement compatible avec la génération en application Android et iOS et single pages app Web.**

| Cible | Mode de rendu | Lancement |
| :---- | :---- | :---- |
| **Web (SPA)** | React Native Web + Expo Router, rendu statique/SPA | `./start.sh` puis ouvrir `http://localhost:8081` |
| **Android** | Application native via Expo / EAS Build | `eas build --platform android` (hors `start.sh`, qui ne sert que le site web) |
| **iOS** | Application native via Expo / EAS Build | macOS : `eas build --platform ios --profile preview-simulator`. Linux : `eas build --platform ios` |

Cette unicité de code source garantit des parcours, des composants et des styles identiques sur les trois cibles, sans duplication de développement.

## **⚡️ La Promesse : Zéro Frictions, Performance Maximale**

Nous avons éliminé la complexité pour ne garder que l'essentiel : une stack Full-TypeScript, de la base de données jusqu'à l'interface utilisateur, orchestrée par un routage unifié.

### **1\. Interface Universelle**

Une expérience native sur chaque écran, construite sur **React Native** et **Expo**.

* **Routage File-Based :** Géré par Expo Router. Une architecture d'URL unifiée pour le Web (SEO-ready avec SSR) et des Deep Links transparents sur mobile.  
* **Write Once, Run Anywhere :** Lancez votre environnement Web, simulateurs iOS ou Android d'une seule commande.

### **2\. Typage Absolu de Bout en Bout**

Oubliez les ruptures de contrat entre le client et le serveur.

* **Backend Véloce :** API motorisée par **Hono (TypeScript)**, conçue pour la rapidité et la modularité.  
* **ORM Déclaratif :** **Drizzle ORM** assure une modélisation pure en TypeScript et une synchronisation parfaite des types jusqu'au frontend, sans génération de code intermédiaire.

### **3\. Intelligence Géospatiale & Flexibilité Métier**

Une fondation de données prête pour la complexité du monde réel, propulsée par **PostgreSQL 16** et **PostGIS**.

* **Spatial by Default :** Typage spatial natif et indexation (GIST) pour des calculs de proximité instantanés.  
* **Modélisation Polymorphique (EAV) :** Rattachez dynamiquement des attributs à n'importe quelle entité.  
* **Machine à États Intégrée :** Historique immuable et audit trail natif pour chaque objet.  
* **Structures Récursives :** Hiérarchies infinies modélisées nativement en SQL.

### **4\. Sécurité Invisible**

Une approche qui protège vos utilisateurs sans les ralentir.

* **Frictionless Auth :** Authentification par Magic Links ou codes PIN. Pas de mots de passe complexes à retenir.  
* **Sécurité Renforcée :** Hachage cryptographique (Argon2/Bcrypt), sessions par cookies HttpOnly, protection anti-DDoS et Rate-limiting strict couplé à l'empreinte IP.

## **🛠 L'Écosystème Technologique**

| Couche | Technologie | Rôle |
| :---- | :---- | :---- |
| **Frontend** | Expo / React Native | Rendu natif universel (Web, iOS, Android) |
| **Routage** | Expo Router | File-based routing, SSR, Deep Linking |
| **Backend API** | Hono (TypeScript) | Logique métier performante et typée |
| **Harvester** | Node.js + BullMQ + Zod | Ingestion asynchrone, rate-limiting, normalisation et upsert PostGIS |
| **Files d'attente** | Redis 7 | Quotas par fournisseur, reprises et idempotence |
| **ORM** | Drizzle ORM | Mapping relationnel, types partagés |
| **Base de données** | PostgreSQL 16 | Persistance relationnelle robuste |
| **Moteur Spatial** | PostGIS | Calculs géographiques et indexation |
| **Orchestration** | Podman (Fedora 44) / Docker Compose | Conteneurs compatibles, détection automatique |

## **🚀 Déploiement : L'Infrastructure as Code**

L'ensemble du cycle de vie de l'application est automatisé, du développement au déploiement en production.

### **Installation depuis GitHub**

```bash
git clone https://github.com/guomangu/realstackCMS.git
cd realstackCMS
./doctor.sh
./start.sh
```

`./doctor.sh` contrôle les prérequis locaux sans modifier les fichiers du projet ni démarrer de conteneurs. Les sondes locales `podman info` ou `docker info` peuvent toutefois initialiser l’état du moteur ou activer son socket. Si vous souhaitez éviter ces sondes, inspectez la configuration du script avant de le lancer. Le code de sortie 0 indique que les prérequis sont disponibles et 1 signale un problème bloquant. Les avertissements concernant `.env` ou les dépendances JavaScript sont normaux au premier démarrage. Le script de démarrage les prépare. Installez manuellement les prérequis bloquants, puis relancez le diagnostic.

Utilisez un moteur Podman rootless ou Docker avec Compose. Préférez un moteur accessible à votre compte sans `sudo`. Pour Podman, vérifiez `podman info` et la configuration des plages `/etc/subuid` et `/etc/subgid`. Pour Docker, vérifiez l’accès au moteur avec `docker info` et la disponibilité de `docker compose version`. Le diagnostic attend un moteur local et signale les configurations distantes. Installez Node.js compatible avec Expo SDK 58 (22.13+, 24.3+, 26.x ou 27+) et npm depuis une source que vous contrôlez. Les versions des conteneurs sont indépendantes de Node.js sur le poste.

### **Démarrer et exploiter**

`./start.sh` prépare la configuration locale et les dépendances nécessaires, construit les services puis sert le site Web en arrière-plan. Le script affiche les ports effectivement retenus, l’adresse de Studio sous `/studio` et celle de l’API. Il peut ajuster les ports dans `.env` en cas de collision. Conservez ce fichier localement et ne le versionnez pas. Les secrets serveur restent dans l’environnement serveur. Au premier lancement, `CMS_BOOTSTRAP_ADMIN_TOKEN` est généré dans `.env` s’il manque. Saisissez sa valeur dans Studio pour créer le premier administrateur, puis retirez ce jeton de la configuration. Ne le partagez pas et ne le versionnez pas.

```bash
./stop.sh       # Arrêter les services locaux et le serveur Web
```

Les journaux Web sont dans `.logs/web.log`. En cas d’échec, vérifiez le diagnostic, l’état du moteur et les journaux Compose indiqués au lancement. Corrigez la cause manuellement avant de relancer. Le démarrage peut installer des paquets système avec des droits administrateur si des prérequis manquent. Pour éviter cette élévation, installez-les au préalable et vérifiez que le moteur rootless fonctionne sans `sudo`. Le démarrage local peut mettre à jour un checkout Git propre avec `git pull --ff-only`. Les modifications locales sont conservées.

Pour servir un site à la racine de son domaine et ouvrir son administration sur `/studio`, consultez le [guide des domaines](./docs/root-domain.md). Pour créer un projet avec un agent, suivez le [démarrage rapide](./docs/agent-project-quickstart.md). Pour les exports Web, iOS et Android, consultez le [guide multiplateforme](./docs/multiplatform-site-build.md). Les builds natifs signés nécessitent des comptes et des identifiants de signature adaptés.

### **Mise en production (profil `compose.prod.yaml`)**

Utilisez le lanceur de production pour chaque construction et démarrage. Il contrôle la configuration avant de contacter Compose. Node.js 22.13+ et 24 sont pris en charge.

```bash
node scripts/compose-prod.mjs --env-file /chemin/production.env check
node scripts/compose-prod.mjs --env-file /chemin/production.env build
node scripts/compose-prod.mjs --env-file /chemin/production.env up
node scripts/compose-prod.mjs --env-file /chemin/production.env ps
node scripts/compose-prod.mjs --env-file /chemin/production.env down
```

Le moteur par défaut est Podman. Ajoutez `--engine docker` avant l'action pour utiliser Docker. `check` valide la configuration sans appeler le moteur. Le fichier explicite contient une affectation `NOM=valeur` par ligne. Les commentaires occupent une ligne entière et les valeurs ne peuvent pas contenir d'interpolation. Les clés inconnues ou répétées sont refusées. Ne réutilisez pas `.env.example`, qui contient des réglages de développement. Les sorties de Compose sont masquées pour protéger les secrets. `ps` affiche uniquement les services et leur état. Pour `down` ou `ps`, un fichier vide suffit si la configuration de production est indisponible.

Renseignez `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `CMS_ADMIN_HOST`, `AUTH_SECRET`, `CORS_ORIGINS`, `ACME_EMAIL`, `EMAIL_PROVIDER=webhook`, `EMAIL_FROM`, `EMAIL_WEBHOOK_URL` et `EMAIL_WEBHOOK_SECRET`. Le secret du relais doit être fort et distinct des secrets d’authentification. Les trois valeurs PostgreSQL doivent utiliser uniquement `[A-Za-z0-9._~-]`. `CMS_ADMIN_HOST` est un nom DNS public canonique, sans protocole, port ou joker. `CORS_ORIGINS` doit inclure son origine HTTPS canonique. Les autres origines doivent aussi être des origines HTTPS publiques. Le contrôle vérifie la syntaxe des noms DNS sans les résoudre. `CMS_INTERNAL_SECRET` doit rester vide en production. Les URL de base et de connexion sont dérivées par le lanceur. Les options supplémentaires acceptées figurent dans [le module de configuration](./scripts/compose-prod-env.mjs).

Pour amorcer le premier administrateur, configurez un `CMS_BOOTSTRAP_ADMIN_TOKEN` fort, saisissez-le dans le formulaire, puis retirez-le après création du compte. Les inscriptions suivantes exigent une invitation liée à l’adresse e-mail. La récupération utilise un lien à usage unique et révoque les sessions. OIDC est désactivé en production. Le [README backend](./backend/README.md) décrit la signature du relais et la vérification des doublons d’adresses avant migration.

Renseignez aussi `CMS_PROD_DATA_DIR` avec un chemin absolu dédié, hors du checkout et de ses ancêtres. Les segments `..` et les deux-points sont refusés. Préparez les répertoires `postgres`, `redis` et `media` sous ce chemin avec les droits d’écriture des utilisateurs des conteneurs et les labels SELinux requis par votre installation. Le lanceur utilise le projet Compose `realstackcms-prod` pour isoler les volumes nommés. Le contrôle ne crée aucun répertoire.

Les procédures de sauvegarde et restauration sont décrites dans `database/README.md`. Exécutez également `npm run ci:local` ou la CI GitHub avant le déploiement.
Le [guide d’exploitation en production](./docs/production-operations.md) couvre la préparation, les contrôles de santé, les sauvegardes et le retour arrière.

Pour préparer un dossier de projet destiné à un agent IA après installation, consultez le [démarrage rapide](./docs/agent-project-quickstart.md).

Pour exporter un site sur le Web, iOS et Android, consultez le [guide multiplateforme](./docs/multiplatform-site-build.md).

## **🚀 Plateforme CMS Avancée**

Au-delà du moteur CMS (chapitres 09–11), la plateforme embarque en production : **multi-domaines avec TLS automatique** (Caddy on-demand), **webhooks signés HMAC** + publication programmée, **SDK TypeScript + Live Preview SSE**, **hub Expo** (SDUI, feature flags, mises à jour OTA auto-hébergées avec rollback 1 clic), **authentification utilisateurs** (Argon2id, sessions rotatives, invitations et récupération par e-mail) avec **RBAC row-level/field-level**, **DAM médias** (stockage local ou S3/R2/MinIO signé SigV4, transformations d'images à la volée par presets avec point focal et cache immutable), **i18n natif** (fallback de locales, préfixes `/fr/...`, traduction par agent IA via MCP) et **collaboration éditoriale** (verrous souples TTL 30 s avec présence SSE, diff/restauration de révisions, workflow `draft → in_review → approved → published → archived`). CI GitHub Actions avec tests d'intégration sur vrai PostgreSQL (`compose.test.yaml`). Détails : [**`docs/12_plateforme_avancee.md`**](./docs/12_plateforme_avancee.md).
| 13 | [`docs/13_plan_audit_phases.md`](./docs/13_plan_audit_phases.md) | Plan directeur d’audit : 18 défauts, score S=(I×A)/E, phases 0–4, jalons, pyramide de tests | Gouvernance & avancement |
| 14 | [`docs/14_ux_tdah_zero_friction.md`](./docs/14_ux_tdah_zero_friction.md) | Référentiel UX TDAH-friendly & zéro friction : groupement fractal, navigation temporelle, vulgarisation, briques zéro code, 5 états, checklist 10 tests | Toute page `/studio/*`, refonte UX |

## **🧩 Dépôt & Gouvernance**

Projet open-source sous licence **MIT** ([`LICENSE`](./LICENSE)) avec [`CONTRIBUTING.md`](./CONTRIBUTING.md) (règles de code, flux PR, commandes de test) et [`SECURITY.md`](./SECURITY.md) (signalement privé des vulnérabilités). Le noyau CMS reste 100 % agnostique du domaine métier : la démo historique « locations » vit dans [`examples/locations-harvester/`](./examples/locations-harvester/). Scripts unifiés à la racine du monorepo : `npm run typecheck`, `npm test`, `npm run build`.

## **📚 Documentation (Chapitres 00 → 14)**

Documentation structurée par chapitres, économe en tokens et optimisée pour les agents IA — point d'entrée : [**`docs/00_sommaire.md`**](./docs/00_sommaire.md).

| Ch. | Document | Contenu |
| :-: | :---- | :---- |
| 00 | [`docs/00_sommaire.md`](./docs/00_sommaire.md) | Sommaire, routage IA, arborescence, commandes & matrice `[IMPL]`/`[SPEC]` |
| 01 | [`docs/01_architecture_infra.md`](./docs/01_architecture_infra.md) | Stack + versions, invariants, Compose/Podman, `start.sh`, `.env`, EAS |
| 02 | [`docs/02_regles_ia_pieges.md`](./docs/02_regles_ia_pieges.md) | Règles obligatoires (≤ 100 lignes, sécurité) & 23 anti-patterns |
| 03 | [`docs/03_backend_db_modele.md`](./docs/03_backend_db_modele.md) | API Hono, Drizzle/PostGIS, migrations + modèle cible EAV/États/Auth |
| 04 | [`docs/04_api_cache_harvester.md`](./docs/04_api_cache_harvester.md) | Souveraineté, cache/SWR/ETag/Bloom, Harvester BullMQ/Zod & adaptateurs |
| 05 | [`docs/05_frontend_spa_offline.md`](./docs/05_frontend_spa_offline.md) | Expo Router (Web/Android/iOS), SPA ancrée/ScrollSpy, Zero CLS, offline & SEO |
| 06 | [`docs/06_charte_ux_ui.md`](./docs/06_charte_ux_ui.md) | Jakob/Hick/Fitts, tokens `theme.ts`, verre empilé (≤ 3 cartes), tags & accessibilité AA/senior |
| 07 | [`docs/07_avancement_tests.md`](./docs/07_avancement_tests.md) | État réel, suites de tests et validations; jalons dans [`ROADMAP.md`](./ROADMAP.md) |
| 08 | [`docs/08_protocoles_templates.md`](./docs/08_protocoles_templates.md) | Protocole « Copier et Faire Mieux » & modèle de document de fonctionnalité |
| 09 | [`docs/09_cms_modele_api.md`](./docs/09_cms_modele_api.md) | CMS : schéma modulaire, Document Engine, API REST, workers médias |
| 10 | [`docs/10_cms_cartes_studio.md`](./docs/10_cms_cartes_studio.md) | Cartes récursives L1–L3 → RelationChip, vues, pages, Studio 5 ateliers |
| 11 | [`docs/11_cms_ai_control_plane.md`](./docs/11_cms_ai_control_plane.md) | Tokens `rsk_ai_*` RBAC, blueprints idempotents, snapshots/rollback, MCP |
| 12 | [`docs/12_plateforme_avancee.md`](./docs/12_plateforme_avancee.md) | Chantiers 2–9 : domaines/TLS auto, webhooks signés, SDK + Live Preview SSE, hub Expo (SDUI/OTA), auth utilisateurs + RBAC row/field, DAM (S3 SigV4 + sharp + point focal), i18n (fallback + MCP translate), collaboration (locks/présence, diff révisions, workflow), CI avec tests PG réels |

*Conçu pour l'échelle. Bâti pour la vitesse.*
