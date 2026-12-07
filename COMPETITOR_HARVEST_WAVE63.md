# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T20:27:37.000Z | Repos inspected: 3

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [keystonejs/keystone](https://github.com/keystonejs/keystone) | 10001 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-07 |
| [tinacms/tinacms](https://github.com/tinacms/tinacms) | 13904 | TypeScript | `APACHE-2.0` (PERMISSIVE_OK) | 2026-12-06 |
| [graphql/graphql-js](https://github.com/graphql/graphql-js) | 20358 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-04 |

## keystonejs/keystone
- **URL:** https://github.com/keystonejs/keystone
- **Description:** The superpowered headless CMS for Node.js — built with GraphQL and React
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** cms, cms-framework, graphql, keystonejs, nodejs, react
- **Top Files:** `.changeset/`, `.devcontainer/`, `.github/`, `.gitignore`, `.npmrc`, `.oxlintrc.json`, `.prettierignore`, `.prettierrc.json`, `CODE-OF-CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `SECURITY.md`, `babel.config.js`, `docs/`, `examples/`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `prisma-utils/`, `renovate.json`, `scripts/`, `tests/`, `tests2/`, `tsconfig.json`, `vitest.config.ts`
- **Scripts:** `test:vitest, test:filters, test:types, test:debug, test:admin-ui, test:node, test:node:only, lint, lint:fix, build, ci:version-packages, postinstall, resolve:create-starter-catalog, format, format:check`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<a href="https://keystonejs.com/">
  <img src=".github/assets/banner.svg" alt="Keystone: The superpowered CMS for developers">
  </br>
  </br>
</a>
<p>
  <a aria-label="NPM version" href="https://www.npmjs.com/package/@keystone-6/core">
    <img alt="" src="https://img.shields.io/npm/v/@keystone-6/core.svg?style=for-the-badge&labelColor=0869B8">
  </a>
  <a aria-label="Twitter Logo" href="https://twitter.com/keystonejs">
    <img src="https://img.shields.io/badge/Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white&labelColor=007BCE">
  </a>
  <a aria-label="Slack Logo" href="https://community.keystonejs.com/">
    <img src="https://img.shields.io/badge/Slack-8C0789?style=for-the-badge&logo=slack&logoColor=white&labelColor=4A154B">
  </a>
  <a aria-label="Website" href="https://keystonejs.com/">
    <img src="https://img.shields.io/badge/Website-2F6BFF.svg?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0iZmVhdGhlciBmZWF0aGVyLWdsb2JlIj48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIxMCI+PC9jaXJjbGU+PGxpbmUgeDE9IjIiIHkxPSIxMiIgeDI9IjIyIiB5Mj0iMTIiPjwvbGluZT48cGF0aCBkPSJNMTIgMmExNS4zIDE1LjMgMCAwIDEgNCAxMCAxNS4zIDE1LjMgMCAwIDEtNCAxMCAxNS4zIDE1LjMgMCAwIDEtNC0xMCAxNS4zIDE1LjMgMCAwIDEgNC0xMHoiPjwvcGF0aD48L3N2Zz4=&labelColor=0737ad&locoColor=white&logoWidth=0">
  </a>
  <a aria-label="Thinkmill Logo" href="https://www.thinkmill.com.au/open-source?utm_campaign=keystone-github">
    <img src="https://img.shields.io/badge/A%20Thinkmill%20Project-ed0000.svg?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTg2IiBoZWlnaHQ9IjU4NiIgdmlld0JveD0iMCAwIDU4NiA1ODYiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxnIGNsaXAtcGF0aD0idXJsKCNjbGlwMF8xOTk2XzQwNikiPgo8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZD0iTTU4NiAyOTNDNTg2IDQ1NC44MTkgNDU0LjgxOSA1ODYgMjkzIDU4NkMxMzEuMTgxIDU4NiAwIDQ1NC44MTkgMCAyOTNDMCAxMzEuMTgxIDEzMS4xODEgMCAyOTMgMEM0NTQuODE5IDAgNTg2IDEzMS4xODEgNTg2IDI5M1pNMjA1Ljc3NiAzNTguOTQ0QzE5MS4zNzYgMzU4Ljk0NCAxODUuOTA0IDM1Mi4zMiAxODUuOTA0IDMzNS45MDRWMjYyLjc1MkgyMTQuNDE2VjIzNy42OTZIMTg1LjkwNFYyMDEuMTJIMTUzLjA3MlYyMzcuNjk2SDEyOC41OTJWMjYyLjc1MkgxNTMuMDcyVjM0MC44QzE1My4wNzIgMzcyLjc2OCAxNjYuNjA4IDM4NS43MjggMTk3LjQyNCAzODUuNzI4QzIwMy40NzIgMzg1LjcyOCAyMTAuOTYgMzg0LjU3NiAyMTUuODU2IDM4My4xMzZWMzU3LjUwNEMyMTMuNTUyIDM1OC4zNjggMjA5LjUyIDM1OC45NDQgMjA1Ljc3NiAzNTguOTQ0Wk00MDcuMzc2IDIzNC4yNEMzODUuMiAyMzQuMjQgMzcxLjA4OCAyNDQuMDMyIDM2MC40MzIgMjYwLjczNkMzNTIuOTQ0IDI0My40NTYgMzM3LjM5MiAyMzQuMjQgMzE3LjIzMiAyMzQuMjRDMjk5Ljk1MiAyMzQuMjQgMjg2Ljk5MiAyNDEuMTUyIDI3Ni42MjQgMjU1LjI2NEgyNzYuMDQ4VjIzNy42OTZIMjQ0LjY1NlYzODRIMjc3LjQ4OFYzMDUuNjY0QzI3Ny40ODggMjc3LjQ0IDI4OC43MiAyNjAuNzM2IDMwOC4zMDQgMjYwLjczNkMzMjUuMjk2IDI2MC43MzYgMzM0LjUxMiAyNzIuODMyIDMzNC41MTIgMjkzLjU2OFYzODRIMzY3LjM0NFYzMDUuMDg4QzM2Ny4zNDQgMjc3LjE1MiAzNzguODY0IDI2MC43MzYgMzk4LjE2IDI2MC43MzZDNDE0LjU3NiAyNjAuNzM2IDQyNC42NTYgMjcxLjEwNCA0MjQuNjU2IDI5Ny4wMjRWMzg0SDQ1Ny40ODhWMjkzLjg1NkM0NTcuNDg4IDI1NC40IDQzOC40OCAyMzQuMjQgNDA3LjM3NiAyMzQuMjRaIiBmaWxsPSJ3aGl0ZSIvPgo8L2c+CjxkZWZzPgo8Y2xpcFBhdGggaWQ9ImNsaXAwXzE5OTZfNDA2Ij4KPHJlY3Qgd2lkdGg9IjU4NiIgaGVpZ2h0PSI1ODYiIGZpbGw9IndoaXRlIi8+CjwvY2xpcFBhdGg+CjwvZGVmcz4KPC9zdmc+Cg==&labelColor=C60200&locoColor=white&logoWidth=0">
  </a>
</p>

---

<br>
<p>Keystone helps you build faster and scale further than any other CMS or App Framework. Describe your schema, and get a powerful GraphQL API & beautiful Management UI for your content and data.</p>
<p>No boilerplate or bootstrapping – just elegant APIs to help you ship the code that matters without sacrificing the flexibility or power of a bespoke back-end.
</p>

## Contents

- [Usage & Documentation](#usage--documentation)
- [Versioning](#versioning)
- [Code of Conduct](#code-of-conduct)
- [Security](#security)
- [License](#license)

## Usage & Documentation

Keystone 6 is published to npm under the `@keystone-6/*` namespace.

You can find our extended documentation on our [website](https://keystonejs.com/docs), but some quick links that might be helpful:

- Read [Why Keystone](https://keystonejs.com/why-keystone) to learn about our vision and what's in the box.
```
</details>

## tinacms/tinacms
- **URL:** https://github.com/tinacms/tinacms
- **Description:** TinaCMS is the leading open-source headless CMS that supports Markdown and Visual Editing. Your content is stored in your own GitHub repo 🦙 ❤️
- **License:** `APACHE-2.0` — PERMISSIVE_OK
- **Topics:** cms, content-management-system, forestry, markdown, nextjs, react, tina, tinacms, typescript
- **Top Files:** `.changeset/`, `.codecov.yml`, `.editorconfig`, `.fallow/`, `.gitattributes`, `.github/`, `.gitignore`, `.nvmrc`, `.vscode/`, `AGENTS.md`, `CHANGELOG.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `SECURITY.md`, `__mocks__/`, `_docs/`, `adr/`, `base.tsconfig.json`, `biome.json`, `examples/`, `graphql.config.yml`, `package.json`, `packages/`, `playwright/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `scripts/`, `tests/`, `turbo.json`, `typedoc.js`, `vitest.config.ts`
- **Scripts:** `dev, watch, build, diff-tina-lock, update-tina-lock, test, lint:packages, test:packages, types, test:dev, test:e2e, version, version:snapshot, publish, publish:beta`
- **Dependencies (2):** `highlight.js, react-colorful`

<details><summary>README Excerpt</summary>

```markdown
[![GitHub license](https://img.shields.io/github/license/tinacms/tinacms?color=blue)](https://github.com/tinacms/tinacms/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/tinacms.svg?style=flat)](https://www.npmjs.com/package/tinacms)
[![Build, Test, Lint for Main](https://github.com/tinacms/tinacms/actions/workflows/main.yml/badge.svg?branch=main&event=push)](https://github.com/tinacms/tinacms/actions/workflows/main.yml)

# [![TINA CMS](./.github/assets/tinacms-logo-small-default.svg)](https://tina.io)

[![Tina Demo](./.github/assets/homepage-demo-2.gif)](https://tina.io/)

Tina is a headless content management system with support for **Markdown**, MDX, JSON, YAML, and more.

It comes with a GraphQL API:

- Query your Markdown content like this 👉 `post.author.firstName`
- Supports statically generated and server side rendered pages
- Supports references between documents

Tina offers a live preview (optional and opt-in) that makes editing Markdown files very intuitive for less-technical people.

## Getting Started

Test a TinaCMS starter site locally

```
npx create-tina-app@latest
```

Or try a [demo site](https://app.tina.io/quickstart) on TinaCloud.

## Documentation

Visit [Tina's documentation](https://tina.io/docs/) to learn more.

## Questions?

[![Tweet](https://img.shields.io/twitter/url/http/shields.io.svg?style=social)](https://twitter.com/intent/tweet?url=https%3A%2F%2Ftinacms.org&text=I%20just%20checked%20out%20@tinacms%20on%20GitHub%20and%20it%20is%20sweet%21&hashtags=TinaCMS%2Cjamstack%2Cheadlesscms)
[![Forum](https://shields.io/github/discussions/tinacms/tinacms)](https://github.com/tinacms/tinacms/discussions)

Visit the [GitHub Discussions](https://github.com/tinacms/tinacms/discussions) or our [Community Discord](https://discord.com/invite/zumN63Ybpf) to ask questions, or look us up on on Twitter at [@tinacms](https://twitter.com/tinacms).

## 🧑‍🎓 Earn a Tina Badge

Go the extra mile and earn a Tina Dev Badge 🦙: [Earn a Tina Credly badge](./_docs/dev-badge.md)
<!-- ## Changelog

Check the [CHANGELOG](./CHANGELOG.md) for the latest updates to TinaCMS.  -->
```
</details>

## graphql/graphql-js
- **URL:** https://github.com/graphql/graphql-js
- **Description:** A reference implementation of GraphQL for JavaScript
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** graphql, graphql-js
- **Top Files:** `.github/`, `.gitignore`, `.husky/`, `.lintstagedrc.json`, `.node-version`, `.npmrc`, `.prettierignore`, `.prettierrc`, `LICENSE`, `README.md`, `benchmark/`, `cspell.yml`, `eslint.config.mjs`, `integrationTests/`, `package-lock.json`, `package.json`, `resources/`, `src/`, `tsconfig.json`, `website/`
- **Scripts:** `node:test, fuzzonly, changelog, release:prepare, release:metadata, benchmark, test, lint, check, check:ts, check:deno, testonly, testonly:examples, testonly:cover, testonly:watch`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
# GraphQL.js

The JavaScript reference implementation for GraphQL, a query language for APIs created by Facebook.

[![npm version](https://badge.fury.io/js/graphql.svg)](https://badge.fury.io/js/graphql)
[![Build Status](https://github.com/graphql/graphql-js/actions/workflows/push.yml/badge.svg?branch=17.x.x)](https://github.com/graphql/graphql-js/actions/workflows/push.yml?query=branch%3A17.x.x)

See more complete documentation at https://graphql.org/ and
https://graphql.org/graphql-js/.

Looking for help? Find resources [from the community](https://graphql.org/community/).

## Getting Started

A general overview of GraphQL is available in the
[README](https://github.com/graphql/graphql-spec/blob/main/README.md) for the
[Specification for GraphQL](https://github.com/graphql/graphql-spec). That overview
describes a simple set of GraphQL examples that exist as [tests](src/__tests__)
in this repository. A good way to get started with this repository is to walk
through that README and the corresponding tests in parallel.

### Using GraphQL.js

Install GraphQL.js from npm

With `npm`:

```sh
npm install --save graphql
```

With `yarn`:

```sh
yarn add graphql
```

With `bun`:

```sh
bun add graphql
```

GraphQL.js provides two important capabilities: building a type schema and
serving queries against that type schema.
```
</details>
