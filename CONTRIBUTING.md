# Contribuer à RealStackCMS

Merci de votre intérêt ! Ce dépôt suit le protocole « Copier et Faire Mieux » décrit dans [`docs/08_protocoles_templates.md`](docs/08_protocoles_templates.md).

## Prérequis

- Fedora 44 (Ultramarine) recommandé : Podman 5.8+ rootless, Node.js 20+, npm 10+ (ou Docker compatible).
- Démarrage local en une commande : `./start.sh` (installe les dépendances manquantes, prépare `.env`, monte PostGIS/Redis/backend/harvester/Caddy).

## Règles de code (obligatoires, voir `docs/02_regles_ia_pieges.md`)

- **≤ 100 lignes par fichier de code** (SRP strict : types / store / service / route séparés), modules < 250 lignes.
- Injection de dépendances partout (`AppDeps`, stores en interface + implémentations Drizzle et mémoire) : **jamais de DB/Redis dans les tests unitaires**.
- Validation Zod sur toutes les entrées (params/query/body), `limit = Math.min(raw, 200)`, `ApiError` typés côté backend.
- Schéma DB : uniquement `backend/src/db/schema.ts` + migration SQL numérotée dans `backend/src/db/migrations/` (le harvester monte ce dossier en lecture seule). Jamais de `ON DELETE CASCADE` sur les tables métier importantes.
- Pas de dépendance lourde injustifiée ; privilégier PostgreSQL (JSONB, Full-Text, `pgvector`), Redis/BullMQ, Drizzle, Zod, Hono, Caddy, Expo.
- Aucun secret dans `frontend/.env` ou les variables `EXPO_PUBLIC_*`.
- Sync docs : mettre à jour le chapitre `docs/` impacté et `docs/07_avancement_tests.md` en fin de session.

## Flux de travail

1. Branche `vibe/<sujet>-c6f2af` depuis `main`, un lot atomique = une PR (code + migration éventuelle + tests de non-régression + docs).
2. Vérifications locales avant push :
   - `npm run typecheck` à la racine (backend + harvester + frontend)
   - `cd backend && npm test` (unitaires) ; `npm run test:integration` avec `compose.test.yaml` pour l'intégration PostgreSQL
   - `cd harvester && npm test`
   - `cd frontend && npm run typecheck && npm run lint && npm test`
   - `bash -n start.sh scripts/*.sh`
3. CI verte requise (`.github/workflows/ci.yml` : unités + intégration PG + frontend).

## Signalement de sécurité

Voir [`SECURITY.md`](SECURITY.md) — ne rapportez jamais de vulnérabilité publiquement (pas d'issue GitHub publique).
