# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T00:32:18.688Z | Repos inspected: 3

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | 61994 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |
| [novuhq/novu](https://github.com/novuhq/novu) | 40474 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |
| [outline/outline](https://github.com/outline/outline) | 41503 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |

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

## outline/outline
- **URL:** https://github.com/outline/outline
- **Description:** The fastest knowledge base for growing teams. Beautiful, realtime collaborative, feature packed, and markdown compatible.
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** docker, javascript, mobx, nodejs, react, slack, wiki
- **Top Files:** `.claude/`, `.dockerignore`, `.env.development`, `.env.sample`, `.env.test`, `.github/`, `.gitignore`, `.husky/`, `.nvmrc`, `.oxfmtrc.json`, `.oxlint/`, `.oxlintrc.json`, `.sequelizerc`, `.swcrc`, `.vscode/`, `.yarnrc.yml`, `AGENTS.md`, `Dockerfile`, `Dockerfile.base`, `LICENSE`, `Makefile`, `Procfile`, `README.md`, `__mocks__/`, `app.json`, `app/`, `build.js`, `crowdin.yml`, `docker-compose.yml`, `docs/`, `i18next-parser.config.js`, `lint-staged.config.mjs`, `package.json`, `patches/`, `plugins/`
- **Scripts:** `clean, copy:i18n, build:i18n, build:server, build, start, dev, dev:backend, dev:watch, lint, lint:changed, format, format:check, prepare, postinstall`
- **Dependencies (20):** `@aws-sdk/client-s3, @aws-sdk/cloudfront-signer, @aws-sdk/lib-storage, @aws-sdk/s3-presigned-post, @aws-sdk/s3-request-presigner, @aws-sdk/signature-v4-crt, @benrbray/prosemirror-math, @bull-board/api, @bull-board/koa, @bull-board/ui, @css-inline/css-inline-wasm, @dnd-kit/core, @dnd-kit/modifiers, @dnd-kit/sortable, @dotenvx/dotenvx, @emoji-mart/data, @emotion/is-prop-valid, @fast-csv/parse, @firecrawl/pdf-inspector, @fortawesome/fontawesome-svg-core`

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/logos/outline-logo-dark.png" height="29">
    <source media="(prefers-color-scheme: light)" srcset="./public/logos/outline-logo-light.png" height="29">
    <img src="./public/logos/outline-logo-light.png" height="29" alt="Outline" />
  </picture>
</p>
<p align="center">
  <i>A fast, collaborative, knowledge base for your team built using React and Node.js.<br/>Try out Outline using our hosted version at <a href="https://www.getoutline.com">www.getoutline.com</a>.</i>
  <br/>
  <img width="1640" alt="screenshot" src="https://user-images.githubusercontent.com/380914/110356468-26374600-7fef-11eb-9f6a-f2cc2c8c6590.png">
</p>
<p align="center">
  <a href="http://www.typescriptlang.org" rel="nofollow"><img src="https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg" alt="TypeScript"></a>
  <a href="https://github.com/styled-components/styled-components"><img src="https://img.shields.io/badge/style-%F0%9F%92%85%20styled--components-orange.svg" alt="Styled Components"></a>
  <a href="https://translate.getoutline.com/project/outline" alt="Localized"><img src="https://badges.crowdin.net/outline/localized.svg"></a>
</p>

This is the source code that runs [**Outline**](https://www.getoutline.com) and all the associated services. If you want to use Outline then you don't need to run this code, A hosted version of the app is offered at [getoutline.com](https://www.getoutline.com). You can also find documentation on using Outline in [our guide](https://docs.getoutline.com/s/guide).

If you'd like to run your own copy of Outline then this is the place for you.

# Installation

Please see the [documentation](https://docs.getoutline.com/s/hosting/) for running your own copy of Outline in a production configuration.

Available container images:
* [![Container Image Release](https://img.shields.io/docker/v/outlinewiki/outline?sort=semver&label=Latest%20release)](https://hub.docker.com/r/outlinewiki/outline)
* [![Container Image Nightly](https://img.shields.io/docker/v/outlinewiki/outline?sort=date&label=Latest%20development%20version)](https://hub.docker.com/r/outlinewiki/outline)

If you have questions or improvements for the docs please create a thread in [GitHub discussions](https://github.com/outline/outline/discussions).

# Translation

Outline is localized through community contributions on [CrowdIn](https://translate.getoutline.com/project/outline). See the [translation guide](docs/TRANSLATION.md) to help bring Outline to other languages.

# Development

There is a short guide for [setting up a development environment](https://docs.getoutline.com/s/hosting/doc/local-development-5hEhFRXow7).

## Architecture

If you're interested in learning more about the Outline codebase
please refer to the [architecture document](docs/ARCHITECTURE.md) first for a high level overview of how the application is put together.

```
</details>
