# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T18:24:30.783Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [umami-software/umami](https://github.com/umami-software/umami) | 40672 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-08 |
| [hoppscotch/hoppscotch](https://github.com/hoppscotch/hoppscotch) | 81067 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-11-30 |

## umami-software/umami
- **URL:** https://github.com/umami-software/umami
- **Description:** Umami is a privacy-first web and product analytics platform. Traffic, campaigns, behavior, conversions, and revenue in one place. No cookies, no surveillance, self-hosted or in the cloud.
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** analytics, audience-segmentation, charts, cohort-analysis, google-analytics, product-analytics, statistics, user-journey, web-analytics
- **Top Files:** `.dockerignore`, `.eloqnt/`, `.github/`, `.gitignore`, `CONTRIBUTING.md`, `Dockerfile`, `LICENSE`, `README.md`, `app.json`, `biome.json`, `db/`, `docker-compose.test.yml`, `docker-compose.yml`, `docker/`, `netlify.toml`, `next.config.ts`, `package.components.json`, `package.json`, `packages/`, `playwright.api.config.ts`, `playwright.config.ts`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `podman/`, `postcss.config.js`, `prisma.config.ts`, `prisma/`, `public/`, `rollup.recorder.config.js`, `rollup.tracker.config.js`, `scripts/`, `src/`, `tests/`, `tsconfig.json`, `tsconfig.prisma.json`
- **Scripts:** `dev, build, start, build:docker, start:docker, start-docker, start:env, start:server, build:app, build:icons, build:components, build:tracker, build:tracker:script, build:tracker:types, check:tracker`
- **Dependencies (20):** `@clickhouse/client, @dicebear/core, @dicebear/styles, @playwright/test, @prisma/adapter-pg, @prisma/client, @prisma/extension-read-replicas, @svgr/cli, @tanstack/react-query, @umami/api-client, @umami/mcp, @umami/react-zen, bcryptjs, chalk, chart.js, chartjs-adapter-date-fns, colord, date-fns, date-fns-tz, debug`

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
  <img src="https://content.umami.is/website/images/umami-logo.png" alt="Umami Logo" width="100">
</p>

<h1 align="center">Umami</h1>

<p align="center">
  <i>Umami is an open-source web and product analytics platform. Understand acquisition, behavior, conversion, and retention with privacy-first analytics — no cookies, self-hosted or in the cloud.</i>
</p>

<p align="center">
  <a href="https://github.com/umami-software/umami/releases"><img src="https://img.shields.io/github/release/umami-software/umami.svg" alt="GitHub Release" /></a>
  <a href="https://github.com/umami-software/umami/blob/master/LICENSE"><img src="https://img.shields.io/github/license/umami-software/umami.svg" alt="MIT License" /></a>
  <a href="https://github.com/umami-software/umami/actions"><img src="https://img.shields.io/github/actions/workflow/status/umami-software/umami/ci.yml" alt="Build Status" /></a>
  <a href="https://cloud.umami.is/share/LGazGOecbDtaIwDr/umami.is" style="text-decoration: none;"><img src="https://img.shields.io/badge/Try%20Demo%20Now-Click%20Here-brightgreen" alt="Umami Demo" /></a>
</p>

---

## 🚀 Getting Started

A detailed getting started guide can be found at [umami.is/docs](https://umami.is/docs/).

---

## 🛠 Installing from Source

### Requirements

- A server with Node.js version 20.19+ (22 LTS recommended).
- A PostgreSQL database version v12.14+.

### Get the source code and install packages

```bash
git clone https://github.com/umami-software/umami.git
cd umami
pnpm install
```

### Configure Umami

Create an `.env` file with the following:

```bash
```
</details>

## hoppscotch/hoppscotch
- **URL:** https://github.com/hoppscotch/hoppscotch
- **Description:** Open-Source API Development Ecosystem • https://hoppscotch.io • Offline, On-Prem & Cloud • Web, Desktop & CLI • Open-Source Alternative to Postman, Insomnia
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** api, api-client, api-rest, api-testing, developer-tools, graphql, http, http-client, pwa, rest, rest-api, spa, testing, testing-tools, tools, vue, vuejs, websocket
- **Top Files:** `.devcontainer/`, `.dockerignore`, `.editorconfig`, `.env.example`, `.envrc`, `.firebaserc`, `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `.npmrc`, `.prettierignore`, `.prettierrc.js`, `CHANGELOG.md`, `CODEOWNERS`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `SECURITY.md`, `TRANSLATIONS.md`, `aio-multiport-setup.Caddyfile`, `aio-subpath-access.Caddyfile`, `aio_run.mjs`, `commitlint.config.js`, `devenv.lock`, `devenv.nix`, `devenv.yaml`, `docker-compose.deploy.yml`, `docker-compose.yml`, `firebase.json`, `firestore.indexes.json`, `firestore.rules`, `healthcheck.sh`, `jsconfig.json`

<details><summary>README Excerpt</summary>

```markdown
<div align="center">
  <a href="https://hoppscotch.io">
    <img
      src="https://avatars.githubusercontent.com/u/56705483"
      alt="Hoppscotch"
      height="64"
    />
  </a>
  <h3>
    <b>
      Hoppscotch
    </b>
  </h3>
  <b>
    Open Source API Development Ecosystem
  </b>
  <p>

[![contributions welcome](https://img.shields.io/badge/contributions-welcome-brightgreen?logo=github)](CODE_OF_CONDUCT.md) [![Website](https://img.shields.io/website?url=https%3A%2F%2Fhoppscotch.io&logo=hoppscotch)](https://hoppscotch.io) [![Tests](https://github.com/hoppscotch/hoppscotch/actions/workflows/tests.yml/badge.svg)](https://github.com/hoppscotch/hoppscotch/actions) [![Tweet](https://img.shields.io/twitter/url?url=https%3A%2F%2Fhoppscotch.io%2F)](https://x.com/share?text=%F0%9F%91%BD%20Hoppscotch%20%E2%80%A2%20Open%20source%20API%20development%20ecosystem%20-%20Helps%20you%20create%20requests%20faster,%20saving%20precious%20time%20on%20development.&url=https://hoppscotch.io&hashtags=hoppscotch&via=hoppscotch_io)

  </p>
  <p>
    <sub>
      Built with ❤︎ by
      <a href="https://github.com/hoppscotch/hoppscotch/graphs/contributors">
        contributors
      </a>
    </sub>
  </p>
  <br />
  <p>
    <a href="https://hoppscotch.io">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./packages/hoppscotch-common/public/images/banner-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./packages/hoppscotch-common/public/images/banner-light.png">
        <img alt="Hoppscotch" src="./packages/hoppscotch-common/public/images/banner-dark.png">
      </picture>
    </a>
  </p>
</div>

_We highly recommend you take a look at the [**Hoppscotch Documentation**](https://docs.hoppscotch.io) to learn more about the app._

#### **Support**

```
</details>
