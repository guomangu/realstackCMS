# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T17:21:48.214Z | Repos inspected: 4

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma) | 95303 | JavaScript | `MIT` (PERMISSIVE_OK) | 2026-12-07 |
| [growthbook/growthbook](https://github.com/growthbook/growthbook) | 8697 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |
| [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app) | 43252 | TypeScript | `AGPL-3.0` (RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)) | 2026-12-07 |
| [makeplane/plane](https://github.com/makeplane/plane) | 63859 | TypeScript | `AGPL-3.0` (RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)) | 2026-12-07 |

## louislam/uptime-kuma
- **URL:** https://github.com/louislam/uptime-kuma
- **Description:** A fancy self-hosted monitoring tool
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** docker, monitor, monitoring, responsive, self-hosted, selfhosted, single-page-app, socket-io, uptime, uptime-monitoring, webapp, websocket
- **Top Files:** `.dockerignore`, `.editorconfig`, `.eslintrc.js`, `.github/`, `.gitignore`, `.npmrc`, `.prettierignore`, `.prettierrc.js`, `.stylelintrc`, `.ws-context`, `AGENTS.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `SECURITY.md`, `compose.yaml`, `db/`, `docker/`, `ecosystem.config.js`, `extra/`, `index.html`, `package-lock.json`, `package.json`, `playwright.config.js`, `public/`, `server/`, `src/`, `test/`, `tsconfig.json`, `vite.config.mjs`
- **Scripts:** `lint:js, lint:js-prod, lint-fix:js, lint:style, lint-fix:style, lint, fmt, lint:prod, dev, start-frontend-dev, start, start-server, start-server-dev, start-server-dev:watch, build`
- **Dependencies (20):** `@better-auth/api-key, @grpc/grpc-js, @inquirer/core, @inquirer/prompts, @modelcontextprotocol/node, @modelcontextprotocol/server, @scalar/express-api-reference, @vvo/tzdb, args-parser, axios, badge-maker, bcryptjs, better-auth, better-sqlite3, chardet, cheerio, chroma-js, command-exists, compare-versions, country-flag-emoji-polyfill`

<details><summary>README Excerpt</summary>

```markdown
<div align="center" width="100%">
    <img src="./public/icon.svg" width="128" alt="Uptime Kuma Logo" />
</div>

# Uptime Kuma

Uptime Kuma is an easy-to-use self-hosted monitoring tool.

<a target="_blank" href="https://github.com/louislam/uptime-kuma"><img src="https://img.shields.io/github/stars/louislam/uptime-kuma?style=flat" /></a> <a target="_blank" href="https://hub.docker.com/r/louislam/uptime-kuma"><img src="https://img.shields.io/docker/pulls/louislam/uptime-kuma" /></a> <a target="_blank" href="https://hub.docker.com/r/louislam/uptime-kuma"><img src="https://img.shields.io/docker/v/louislam/uptime-kuma/2?label=docker%20image%20ver." /></a> <a target="_blank" href="https://github.com/louislam/uptime-kuma"><img src="https://img.shields.io/github/last-commit/louislam/uptime-kuma" /></a> <a target="_blank" href="https://opencollective.com/uptime-kuma"><img src="https://opencollective.com/uptime-kuma/total/badge.svg?label=Open%20Collective%20Backers&color=brightgreen" /></a>
[![GitHub Sponsors](https://img.shields.io/github/sponsors/louislam?label=GitHub%20Sponsors)](https://github.com/sponsors/louislam)

<img src="https://user-images.githubusercontent.com/1336778/212262296-e6205815-ad62-488c-83ec-a5b0d0689f7c.jpg" width="700" alt="Uptime Kuma Dashboard Screenshot" />

## 🥔 Live Demo

Try it!

Demo Server (Location: Frankfurt - Germany): <https://demo.kuma.pet/start-demo>

It is a temporary live demo, all data will be deleted after 10 minutes. Sponsored by [Uptime Kuma Sponsors](https://github.com/louislam/uptime-kuma#%EF%B8%8F-sponsors).

> [!WARNING]
> Be careful - the top result in Google, uptimekuma.co, is not our official website, we don't control the website. I recommend following the installation guide in this GitHub repo.

## ⭐ Features

- Monitoring uptime for HTTP(s) / TCP / HTTP(s) Keyword / HTTP(s) Json Query / Websocket / Ping / DNS Record / Push / Steam Game Server / Docker Containers
- Fancy, Reactive, Fast UI/UX
- Notifications via Telegram, Discord, Gotify, Slack, Pushover, Email (SMTP), and [90+ notification services, click here for the full list](https://github.com/louislam/uptime-kuma/tree/master/src/components/notifications)
- 20-second intervals
- [Multi Languages](https://github.com/louislam/uptime-kuma/tree/master/src/lang)
- Multiple status pages
- Map status pages to specific domains
- Ping chart
- Certificate info
- Proxy support
- 2FA support

## 🔧 How to Install

### 🐳 Docker Compose

```bash
mkdir uptime-kuma
cd uptime-kuma
```
</details>

## growthbook/growthbook
- **URL:** https://github.com/growthbook/growthbook
- **Description:** Open Source Feature Flags, Experimentation, and Product Analytics
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** ab-testing, abtest, abtesting, analytics, bigquery, clickhouse, continuous-delivery, data-analysis, data-engineering, data-science, databricks, experimentation, feature-flagging, feature-flags, redshift, remote-config, snowflake, split-testing, statistics, warehouse-native
- **Top Files:** `.agents/`, `.claude/`, `.cursor/`, `.dockerignore`, `.git-blame-ignore-revs`, `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `.npmrc`, `.prettierignore`, `.vscode/`, `AGENTS.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `Dockerfile`, `LICENSE`, `README.md`, `SECURITY.md`, `bin/`, `charts/`, `config/`, `docker-compose.proxy.yml`, `docker-compose.yml`, `docs/`, `ecosystem.config.js`, `eslint-rules/`, `eslint-suppressions.json`, `eslint.config.mjs`, `features-screenshot.png`, `growthbook-screenshot.png`, `package.json`, `packages/`, `patches/`
- **Scripts:** `lint, lint:ci, pretty, pretty:check, type-check, check-licenses, check-doclink-registry, clean, doc-gen, unused-export-check, test, dev:apps, dev, dev:back-end, build:sdks`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<p align="center"><a href="https://www.growthbook.io"><img src="https://cdn.growthbook.io/growthbook-logo@2x.png" width="400px" alt="GrowthBook" /></a></p>
<p align="center"><b>Open Source Feature Flags, Experimentation, and Product Analytics</b></p>
<p align="center">
    <a href="https://github.com/growthbook/growthbook/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/growthbook/growthbook/ci.yml?branch=main" alt="Build Status" height="22"/></a>
    <a href="https://github.com/growthbook/growthbook/releases"><img src="https://img.shields.io/github/v/release/growthbook/growthbook?color=blue&sort=semver" alt="Release" height="22"/></a>
    <a href="https://slack.growthbook.io?ref=readme-badge"><img src="https://img.shields.io/badge/slack-join-E01E5A?logo=slack" alt="Join us on Slack" height="22"/></a>
</p>

Create a free [GrowthBook Cloud](https://app.growthbook.io) account to get started quickly.

Or run it yourself with:

```sh
git clone https://github.com/growthbook/growthbook.git
cd growthbook
docker compose up -d
```

Then visit http://localhost:3000. View the full [Self-Hosting Instructions](https://docs.growthbook.io/self-host) for more details.

This pulls our prebuilt public Docker image and needs no registry credentials. If you instead build the image from the `Dockerfile` in this repo, its hardened base images come from Docker's `dhi.io` registry, which requires a one-time `docker login dhi.io` with any free Docker account — see [Building from source](https://docs.growthbook.io/self-host#building-from-source).

[![GrowthBook Screenshot](/features-screenshot.png)](https://www.growthbook.io)

## Our Philosophy

The top 1% of companies spend thousands of hours building their own in-house experimentation, feature flagging, and analytics platforms.
The other 99% are left paying for expensive 3rd party SaaS tools or hacking together unmaintained open source libraries.

We want to give all companies the flexibility and power of a fully-featured in-house platform without needing to build it themselves.

## Major Features

- 🏁 Feature flags with advanced targeting, gradual rollouts, and experiments
- 💻 24 SDKs including [React](https://docs.growthbook.io/lib/react), [Python](https://docs.growthbook.io/lib/python), [Android](https://docs.growthbook.io/lib/kotlin), and [iOS](https://docs.growthbook.io/lib/swift). [View all](https://docs.growthbook.io/lib)
- 🆎 World class experiment stats engine (CUPED, Sequential, Bayesian, Post-Strat, Bandits, SRM checks).
- ❄️ Warehouse Native. Query 11 data sources including BigQuery, Snowflake, and Databricks. [View all](https://docs.growthbook.io/app/datasources).
- 🎯 Flexible SQL-backed metric definitions. Simple conversion rates, ratios, quantiles, and more.
- 📊 Built-in Product Analytics suite to build dashboards and share with your team.
- 📝 Document everything with screenshots, custom meta fields, and Markdown throughout.
- 🔔 Webhooks and a full REST API for building integrations and custom workflows.
- 🤖 MCP server to create features, start experiments, clean up stale flags, and more.

## Documentation and Support

```
</details>

## gitroomhq/postiz-app
- **URL:** https://github.com/gitroomhq/postiz-app
- **Description:** 📨 The ultimate agentic social media scheduling tool 🤖
- **License:** `AGPL-3.0` — RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)
- **Topics:** agents, ai-agents, cli, mcp, nextjs, open-source, open-source-social-media-scheduling-tool, oss, postiz-cloud, postiz-hosted, redis, scheduling-tool, social-media-scheduling-tool, typescript
- **Top Files:** `.claude/`, `.coderabbit.yaml`, `.devcontainer/`, `.dockerignore`, `.env.example`, `.eslintignore`, `.github/`, `.gitignore`, `.gitmodules`, `.npmrc`, `.prettierignore`, `.prettierrc`, `CCLA.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `Dockerfile.dev`, `ICLA.md`, `Jenkins/`, `LICENSE`, `README.md`, `SECURITY.md`, `apps/`, `chatgpt-app-submission.json`, `docker-compose.dev.yaml`, `docker-compose.yaml`, `dynamicconfig/`, `eslint.config.mjs`, `i18n.json`, `i18n.lock`, `jest.config.ts`, `jest.preset.js`, `libraries/`, `package.json`, `pnpm-lock.yaml`
- **Scripts:** `dev, dev-backend, pm2, publish-sdk, pm2-run, dev:stripe, build, build:backend, build:frontend, build:orchestrator, build:extension, dev:backend, dev:frontend, dev:orchestrator, start:prod:orchestrator`
- **Dependencies (20):** `@ag-ui/mastra, @ai-sdk/openai, @atproto/api, @aws-sdk/client-kms, @aws-sdk/client-s3, @aws-sdk/client-sesv2, @aws-sdk/lib-storage, @aws-sdk/s3-request-presigner, @casl/ability, @copilotkit/react-core, @copilotkit/react-textarea, @copilotkit/react-ui, @copilotkit/runtime, @copilotkit/runtime-client-gql, @dub/analytics, @hookform/resolvers, @langchain/community, @langchain/core, @langchain/langgraph, @langchain/openai`

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
  <a href="https://postiz.com/" target="_blank">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/user-attachments/assets/765e9d72-3ee7-4a56-9d59-a2c9befe2311">
    <img alt="Postiz Logo" src="https://github.com/user-attachments/assets/f0d30d70-dddb-4142-8876-e9aa6ed1cb99" width="280"/>
  </picture>
  </a>
</p>

<p align="center">
<a href="https://opensource.org/license/agpl-v3">
  <img src="https://img.shields.io/badge/License-AGPL%203.0-blue.svg" alt="License">
</a>
</p>

<div align="center">
  <strong>
    <a href="https://postiz.com">Postiz</a> is a social media management platform for scheduling, automating, and analyzing your content.
    
  Use Postiz Cloud for a fully managed experience, or deploy the open-source edition on your own infrastructure.
  </strong>
</div>

<p align="center">
  <br />
  <a href="https://docs.postiz.com" rel="dofollow"><strong>Explore the docs »</strong></a>
  <br />

  <br />
  <a href="https://youtube.com/@postizofficial" rel="dofollow"><strong>Watch the YouTube Tutorials»</strong></a>
  <br />
</p>

<p align="center">
  <a href="https://platform.postiz.com">Register</a>
  ·
  <a href="https://discord.postiz.com">Join Our Discord (devs only)</a>
  ·
  <a href="https://docs.postiz.com/public-api">Public API</a><br />
</p>
<p align="center">
  <a href="https://www.npmjs.com/package/@postiz/node">NodeJS SDK</a>
  ·
  <a href="https://www.npmjs.com/package/n8n-nodes-postiz">N8N custom node</a>
  ·
```
</details>

## makeplane/plane
- **URL:** https://github.com/makeplane/plane
- **Description:** 🔥🔥🔥 Open-source Jira, Linear, Monday, and ClickUp alternative. Plane is a modern project management platform to manage tasks, sprints, docs, and triage.
- **License:** `AGPL-3.0` — RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)
- **Topics:** boards, bug-tracker, django, docker, gantt, issue-tracker, jira, jira-alternative, kanban, linear, postgresql, product-management, project-management, project-planning, python, react, redis, typescipt, vite, work-management
- **Top Files:** `.claude/`, `.dockerignore`, `.env.example`, `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `.mise.toml`, `.node-version`, `.npmrc`, `.oxfmtrc.json`, `.oxlintrc.json`, `.prettierignore`, `.trivyignore`, `AGENTS.md`, `CODEOWNERS`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `COPYRIGHT.txt`, `COPYRIGHT_CHECK.md`, `LICENSE.txt`, `README.md`, `SECURITY.md`, `apps/`, `deployments/`, `docker-compose-local.yml`, `docker-compose-test.yml`, `docker-compose.yml`, `docs/`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `setup.sh`, `turbo.json`
- **Scripts:** `build, dev, start, clean, fix, fix:format, fix:lint, check, check:lint, check:format, check:types, prepare, doctor`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<br /><br />

<p align="center">
<a href="https://plane.so">
  <img src="https://media.docs.plane.so/logo/plane_github_readme.png" alt="Plane Logo" width="400">
</a>
</p>
<p align="center"><b>Modern project management for all teams</b></p>

<p align="center">
    <a href="https://plane.so/"><b>Website</b></a> •
    <a href="https://forum.plane.so"><b>Forum</b></a> •
    <a href="https://x.com/planepowers"><b>X</b></a> •
    <a href="https://docs.plane.so/"><b>Documentation</b></a>
</p>

<p>
    <a href="https://app.plane.so/#gh-light-mode-only" target="_blank">
      <img
        src="https://media.docs.plane.so/GitHub-readme/github-top.webp"
        alt="Plane Screens"
        width="100%"
      />
    </a>
</p>

Meet [Plane](https://plane.so/), an open-source project management tool to track issues, run ~sprints~ cycles, and manage product roadmaps without the chaos of managing the tool itself. 🧘‍♀️

> Plane is evolving every day. Your suggestions, ideas, and reported bugs help us immensely. Do not hesitate to join in the conversation on [Forum](https://forum.plane.so) or raise a GitHub issue. We read everything and respond to most.

## 🚀 Installation

Getting started with Plane is simple. Choose the setup that works best for you:

- **Plane Cloud**
  Sign up for a free account on [Plane Cloud](https://app.plane.so)—it's the fastest way to get up and running without worrying about infrastructure.

- **Self-host Plane**
  Prefer full control over your data and infrastructure? Install and run Plane on your own servers. Follow our detailed [deployment guides](https://developers.plane.so/self-hosting/overview) to get started.

| Installation methods | Docs link                                                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker               | [![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)](https://developers.plane.so/self-hosting/methods/docker-compose)         |
| Kubernetes           | [![Kubernetes](https://img.shields.io/badge/kubernetes-%23326ce5.svg?style=for-the-badge&logo=kubernetes&logoColor=white)](https://developers.plane.so/self-hosting/methods/kubernetes) |
| All-in-one Docker    | [deployments/aio/community](./deployments/aio/community/README.md) · [docs](https://developers.plane.so/self-hosting/methods/docker-aio)                                                |
```
</details>
