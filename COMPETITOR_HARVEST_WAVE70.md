# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T16:16:35.332Z | Repos inspected: 3

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [medusajs/medusa](https://github.com/medusajs/medusa) | 37701 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |
| [appwrite/appwrite](https://github.com/appwrite/appwrite) | 58947 | TypeScript | `BSD-3-CLAUSE` (PERMISSIVE_OK) | 2026-12-08 |
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | 62027 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |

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

## appwrite/appwrite
- **URL:** https://github.com/appwrite/appwrite
- **Description:** The open-source cloud for agents & devs. Including Auth, Databases, Storage, Functions, Messaging, Hosting, Realtime, WAF and more
- **License:** `BSD-3-CLAUSE` — PERMISSIVE_OK
- **Topics:** android, appwrite, backend, backend-as-a-service, docker, firebase, firewall, flutter, hosting, ios, javascript, nextjs, react, react-native, reactnative, self-hosted, selfhosted, supabase, swift, web
- **Top Files:** `.cargo/`, `.coderabbit.yaml`, `.dockerignore`, `.env`, `.gitattributes`, `.github/`, `.gitignore`, `.gitpod.yml`, `.semgrep/`, `AGENTS.md`, `CHANGES.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `Cargo.lock`, `Cargo.toml`, `Dockerfile`, `Dockerfile.rust`, `Dockerfile.rust.dockerignore`, `LICENSE`, `README-CN.md`, `README.md`, `SECURITY.md`, `app/`, `apps/`, `bin/`, `bun.lock`, `clickhouse-config.xml`, `clickhouse-init.sh`, `composer.json`, `composer.lock`, `crates/`, `dev/`, `docker-compose.override.yml`, `docker-compose.separate.yml`, `docker-compose.yml`

<details><summary>README Excerpt</summary>

```markdown
<img width="1920" height="1080" alt="Appwrite Console" src="public/images/console.png" />

<br />
<p align="center">
    <h1>Appwrite</h1>
    <b>The open-source cloud for agents and developers. Appwrite is an MCP and agent-first platform for building and scaling apps. Give your agents Auth, Databases, Storage, Functions, Messaging, Realtime, and Hosting, all in one place.</b>
    <br />
    <br />
</p>

[![Discord](https://img.shields.io/badge/chat-5865F2?style=flat-square&logo=discord&logoColor=white)](https://appwrite.io/discord)
[![X](https://img.shields.io/badge/follow-000000?style=flat-square&logo=x&logoColor=white)](https://x.com/appwrite)
[![Appwrite Cloud](https://img.shields.io/badge/Cloud-F02E65?style=flat-square&logo=icloud&logoColor=white)](https://cloud.appwrite.io)

English | [简体中文](README-CN.md)

Appwrite is an MCP and agent-first, open-source platform for building and scaling apps. MCP is included, so coding agents can operate on a live Appwrite project. Appwrite is available as a managed cloud platform and can also be self-hosted on infrastructure you control.

It is designed for the AI agents in your workflow as well as for developers. Connect Cursor, Claude Code, Codex, and other agents through the hosted MCP server, or integrate an SDK into your app. Modular products stay unified from the first prototype to production scale.

Find out more at [https://appwrite.io](https://appwrite.io).

Table of Contents:

- [Products](#products)
- [Installation \& Setup](#installation--setup)
- [Self-Hosting](#self-hosting)
  - [Unix](#unix)
  - [Windows](#windows)
    - [CMD](#cmd)
    - [PowerShell](#powershell)
  - [Docker API version mismatch](#docker-api-version-mismatch)
  - [Upgrade from an Older Version](#upgrade-from-an-older-version)
- [One-Click Setups](#one-click-setups)
- [Getting Started](#getting-started)
  - [Agents](#agents)
  - [SDKs](#sdks)
    - [Client](#client)
    - [Server](#server)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [Security](#security)
- [Follow Us](#follow-us)
- [License](#license)

```
</details>

## twentyhq/twenty
- **URL:** https://github.com/twentyhq/twenty
- **Description:** The open alternative to Salesforce, designed for AI.
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** crm, crm-system, customer, good-first-issue, graphql, hacktoberfest, javascript, marketing, monorepo, nestjs, open-source, postgresql, react, reactjs, sales, typescript, web
- **Top Files:** `.claude/`, `.dockerignore`, `.gitattributes`, `.github/`, `.gitignore`, `.mcp.json`, `.nvmrc`, `.oxfmtrc.jsonc`, `.vscode/`, `.yarn/`, `.yarnrc.yml`, `AGENTS.md`, `CLAUDE.md`, `DESIGN.md`, `LICENSE`, `README.md`, `SKILLS.md`, `jest.preset.js`, `knip.json`, `nx.json`, `package.json`, `packages/`, `tsconfig.base.json`, `yarn.config.cjs`, `yarn.lock`
- **Scripts:** `docs:generate, docs:generate-navigation-template, docs:generate-paths, docs:prune-orphans, docs:fix-links, docs:restore-attributes, start`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
  <a href="https://www.twenty.com">
    <img src="./packages/twenty-website/public/images/core/logo.svg" width="100px" alt="Twenty logo" />
  </a>
</p>

<h2 align="center">The #1 Open-Source CRM</h2>

<p align="center"><a href="https://twenty.com"><img src="./packages/twenty-website/public/images/readme/globe-icon.svg" width="12" height="12"/> Website</a> · <a href="https://docs.twenty.com"><img src="./packages/twenty-website/public/images/readme/book-icon.svg" width="12" height="12"/> Documentation</a> · <a href="https://github.com/orgs/twentyhq/projects/1"><img src="./packages/twenty-website/public/images/readme/map-icon.svg" width="12" height="12"/> Roadmap </a> · <a href="https://discord.gg/cx5n4Jzs57"><img src="./packages/twenty-website/public/images/readme/discord-icon.svg" width="12" height="12"/> Discord</a> · <a href="https://www.figma.com/file/xt8O9mFeLl46C5InWwoMrN/Twenty"><img src="./packages/twenty-website/public/images/readme/figma-icon.webp"  width="12" height="12"/>  Figma</a></p>

<p align="center">
  <a href="https://www.twenty.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./packages/twenty-website/public/images/readme/github-cover-dark.webp" />
      <source media="(prefers-color-scheme: light)" srcset="./packages/twenty-website/public/images/readme/github-cover-light.webp" />
      <img src="./packages/twenty-website/public/images/readme/github-cover-light.webp" alt="Twenty banner" />
    </picture>
  </a>
</p>

<br />

# Why Twenty

Twenty gives technical teams the building blocks for a custom CRM that meets complex business needs and quickly adapts as the business evolves. Twenty is the CRM you build, ship, and version like the rest of your stack.

<a href="https://twenty.com/resources/why-twenty"><img src="./packages/twenty-website/public/images/readme/star-icon.svg" width="14" height="14"/> Learn more about why we built Twenty</a>

<br />

# Installation

### <img src="./packages/twenty-website/public/images/readme/globe-icon.svg" width="14" height="14"/> Cloud

The fastest way to get started. Sign up at [twenty.com](https://twenty.com) and spin up a workspace in under a minute, with no infrastructure to manage and always up to date.

### <img src="./packages/twenty-website/public/images/readme/book-icon.svg" width="14" height="14"/> Build an app

Scaffold a new app with the Twenty CLI:

```bash
npm install -g twenty
twenty app init my-app
cd my-app
yarn install
```
</details>
