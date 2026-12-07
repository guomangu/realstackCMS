# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T14:21:40.938Z | Repos inspected: 3

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [umami-software/umami](https://github.com/umami-software/umami) | 40644 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-07 |
| [medusajs/medusa](https://github.com/medusajs/medusa) | 37677 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |
| [novuhq/novu](https://github.com/novuhq/novu) | 40471 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |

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

## medusajs/medusa
- **URL:** https://github.com/medusajs/medusa
- **Description:** The world's most flexible commerce platform for agents and developers
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** ai-coding, ai-tools, commerce, e-commerce, ecommerce, framework, javascript, medusa, nodejs, react, typescript
- **Top Files:** `.changeset/`, `.claude/`, `.git-blame-ignore-revs`, `.gitattributes`, `.github/`, `.gitignore`, `.nvmrc`, `.oss-scanner/`, `.prettierignore`, `.prettierrc`, `.syncpackrc.json`, `.vale.ini`, `.yarn/`, `.yarnrc.yml`, `AGENTS.md`, `CHANGELOG.md`, `CLAUDE.md`, `CODEOWNERS`, `CONTRIBUTING.md`, `ENTERPRISE-LICENSE.md`, `LICENSE`, `README.md`, `SECURITY.md`, `_tsconfig.base.json`, `define_jest_config.js`, `eslint.config.mjs`, `eslint.medusa.mjs`, `http-types.config.json`, `integration-tests/`, `jest.config.js`, `memory/`, `package.json`, `packages/`, `script.sh`, `scripts/`
- **Scripts:** `build, lint, lint:medusa, lint:path, prettier, jest, test, test:chunk, test:integration:packages:fast, test:integration:packages:slow, test:integration:packages, test:integration:http, test:integration:modules, generate:http-types, validate:http-types`
- **Dependencies (2):** `@changesets/changelog-github, @changesets/cli`

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
  <a href="https://www.medusajs.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://user-images.githubusercontent.com/59018053/229103275-b5e482bb-4601-46e6-8142-244f531cebdb.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://user-images.githubusercontent.com/59018053/229103726-e5b529a3-9b3f-4970-8a1f-c6af37f087bf.svg">
    <img alt="Medusa logo" src="https://user-images.githubusercontent.com/59018053/229103726-e5b529a3-9b3f-4970-8a1f-c6af37f087bf.svg">
    </picture>
  </a>
</p>
<h1 align="center">
  Medusa
</h1>

<h4 align="center">
  <a href="https://docs.medusajs.com">Documentation</a> |
  <a href="https://www.medusajs.com">Website</a>
</h4>

<p align="center">
  Building blocks for digital commerce
</p>
<p align="center">
  <a href="https://github.com/medusajs/medusa/blob/develop/LICENSE">
    <img src="https://img.shields.io/badge/license-open--core-blue.svg" alt="Medusa uses an open-core licensing model." />
  </a>
  <a href="https://github.com/medusajs/medusa/blob/develop/CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat" alt="PRs welcome!" />
  </a>
  <a href="https://discord.gg/medusajs">
    <img src="https://img.shields.io/badge/chat-on%20discord-7289DA.svg" alt="Discord Chat" />
  </a>
  <a href="https://twitter.com/intent/follow?screen_name=medusajs">
    <img src="https://img.shields.io/twitter/follow/medusajs.svg?label=Follow%20@medusajs" alt="Follow @medusajs" />
  </a>
</p>

Medusa is an open-source commerce platform with a built-in framework for customization. Use it to build B2B or DTC stores, marketplaces, distributor platforms, PoS systems, and other applications that need commerce primitives such as products, carts, orders, and payments, without reinventing core commerce logic.

## Getting Started

The fastest way to get started is with [Medusa Cloud](https://medusajs.com/cloud/), a managed environment for Medusa applications with automated deployments, scaling, and maintenance. [Get started on Medusa Cloud](https://cloud.medusajs.com).

To create a Medusa application locally, you need Node.js v22.22.0 or later and a running PostgreSQL database. Then run:

```bash
```
</details>

## novuhq/novu
- **URL:** https://github.com/novuhq/novu
- **Description:** The open-source communication infrastructure for agents and products
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** agents, communication, email, inbox, infrastructure, nodejs, notification-center, notifications, novu, push-notifications, react, reactjs, sms, transactional, typescript
- **Top Files:** `.agents/`, `.claude/`, `.copilotignore`, `.cursor/`, `.cursorignore`, `.deepsec/`, `.deepsource.toml`, `.devcontainer/`, `.editorconfig`, `.github/`, `.gitignore`, `.gitmodules`, `.husky/`, `.idea/`, `.lintstagedrc.js`, `.markdownlint.jsonc`, `.nvmrc`, `.nxignore`, `.source`, `.vscode/`, `AGENTS.md`, `CITATION.cff`, `CODE_OF_CONDUCT.md`, `CONTEXT-MAP.md`, `CONTRIBUTING.md`, `EE-PACKAGES-LICENSE`, `LICENSE-ENTERPRISE`, `LICENSE-MIT`, `README.md`, `SECURITY.md`, `_templates/`, `agent-inbox-docs/`, `apps/`, `biome-plugins/`, `biome.json`

<details><summary>README Excerpt</summary>

```markdown
<a href="https://go.novu.co/github?utm_campaign=readme-logo" target="_blank" rel="noopener noreferrer">
  <img alt="Novu Logo" src=".github/assets/novu-logo.svg" width="100%"/>
</a>

<br/>
<br/>
<p align="center">
  <a href="https://www.producthunt.com/products/novu" target="_blank" rel="noopener noreferrer"
>
    <img src="https://img.shields.io/badge/Product%20Hunt-Golden%20Kitty%20Award%202023-yellow" alt="Product Hunt">
  </a>
  <a href="https://news.ycombinator.com/item?id=38419513" target="_blank" rel="noopener noreferrer"
><img src="https://img.shields.io/badge/Hacker%20News-%231-%23FF6600" alt="Hacker News"></a>
  <a href="https://www.npmjs.com/package/@novu/react" target="_blank" rel="noopener noreferrer"
>
    <img src="https://img.shields.io/npm/v/@novu/react" alt="NPM">
  </a>
  <a href="https://www.npmjs.com/package/@novu/js" target="_blank" rel="noopener noreferrer"
>
    <img src="https://img.shields.io/npm/dm/@novu/js" alt="npm downloads">
  </a>
</p>

<h1 align="center">
 The open-source communication infrastructure for agents and products
</h1>

<div align="center">
  One API and one unified conversation model to connect your <strong>products</strong> and your <strong>agents</strong> to every channel your users live on — Inbox, Email, SMS, Push, Chat, Slack, Microsoft Teams, Telegram, and more.
</div>

<p align="center">
  <br />
  <a href="https://go.novu.co/github?utm_source=github&utm_medium=readme&utm_campaign=learn-more-link" rel="dofollow"><strong>Learn More »</strong></a>
  <br />

<br/>
  <a href="https://github.com/novuhq/novu/issues/new?assignees=&labels=type%3A+bug&template=bug_report.yml&title=%F0%9F%90%9B+Bug+Report%3A+" target="_blank" rel="noopener noreferrer"
>Report a bug</a>
  ·
  <a href="https://docs.novu.co" target="_blank" rel="noopener noreferrer"
>Docs</a>
  ·
  <a href="https://go.novu.co/github?utm_campaign=readme_website" target="_blank" rel="noopener noreferrer"
>Website</a>
```
</details>
