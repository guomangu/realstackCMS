# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T22:55:47.370Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [supabase/supabase](https://github.com/supabase/supabase) | 116010 | TypeScript | `APACHE-2.0` (PERMISSIVE_OK) | 2026-12-08 |
| [modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk) | 13888 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |

## supabase/supabase
- **URL:** https://github.com/supabase/supabase
- **Description:** The Postgres development platform. Supabase gives you a dedicated Postgres database to build your web, mobile, and AI applications.
- **License:** `APACHE-2.0` — PERMISSIVE_OK
- **Topics:** ai, alternative, auth, database, deno, embeddings, example, firebase, nextjs, oauth2, pgvector, postgis, postgres, postgresql, postgrest, realtime, supabase, vectors, websockets
- **Top Files:** `.agents/`, `.claude/`, `.coderabbit.yaml`, `.dockerignore`, `.github/`, `.gitignore`, `.mcp.json`, `.misspell-fixer.ignore`, `.nvmrc`, `.oxfmtrc.jsonc`, `.vscode/`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `DEVELOPERS.md`, `LICENSE`, `Makefile`, `README.md`, `apps/`, `assets/`, `blocks/`, `docker/`, `e2e/`, `examples/`, `i18n/`, `knip.jsonc`, `package.json`, `packages/`, `patches/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `scripts/`, `supabase/`, `tsconfig.json`, `turbo.jsonc`
- **Scripts:** `preinstall, build, build:studio, build:studio:docker, build:design-system, build:docs, build:kb, clean, dev, dev:studio, dev:studio-local, dev:docs, dev:kb, dev:www, dev:design-system`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<p align="center">
<img src="https://user-images.githubusercontent.com/8291514/213727234-cda046d6-28c6-491a-b284-b86c5cede25d.png#gh-light-mode-only">
<img src="https://user-images.githubusercontent.com/8291514/213727225-56186826-bee8-43b5-9b15-86e839d89393.png#gh-dark-mode-only">
</p>

# Supabase

[Supabase](https://supabase.com) is the Postgres development platform. We're building the features of Firebase using enterprise-grade open source tools.

- [x] Hosted Postgres Database. [Docs](https://supabase.com/docs/guides/database/overview)
- [x] Authentication and Authorization. [Docs](https://supabase.com/docs/guides/auth)
- [x] Auto-generated APIs.
  - [x] REST. [Docs](https://supabase.com/docs/guides/api)
  - [x] GraphQL. [Docs](https://supabase.com/docs/guides/graphql)
  - [x] Realtime subscriptions. [Docs](https://supabase.com/docs/guides/realtime)
- [x] Functions.
  - [x] Database Functions. [Docs](https://supabase.com/docs/guides/database/functions)
  - [x] Edge Functions. [Docs](https://supabase.com/docs/guides/functions)
- [x] File Storage. [Docs](https://supabase.com/docs/guides/storage)
- [x] AI + Vector/Embeddings Toolkit. [Docs](https://supabase.com/docs/guides/ai)
- [x] Dashboard.

![Supabase Dashboard](https://raw.githubusercontent.com/supabase/supabase/master/apps/www/public/images/github/supabase-dashboard.png)

Watch "releases" of this repo to get notified of major updates.

<kbd><img src="https://raw.githubusercontent.com/supabase/supabase/d5f7f413ab356dc1a92075cb3cee4e40a957d5b1/web/static/watch-repo.gif" alt="Watch this repo"/></kbd>

## Documentation

For full documentation, visit [supabase.com/docs](https://supabase.com/docs)

To see how to Contribute, visit [Getting Started](./DEVELOPERS.md)

## Community & Support

- [Community Forum](https://github.com/supabase/supabase/discussions). Best for: help with building, discussion about database best practices.
- [GitHub Issues](https://github.com/supabase/supabase/issues). Best for: bugs and errors you encounter using Supabase.
- [Email Support](https://supabase.com/docs/support#business-support). Best for: problems with your database or infrastructure.
- [Discord](https://discord.supabase.com). Best for: sharing your applications and hanging out with the community.

## How it works

Supabase is a combination of open source tools. We’re building the features of Firebase using enterprise-grade, open source products. If the tools and communities exist, with an MIT, Apache 2, or equivalent open license, we will use and support that tool. If the tool doesn't exist, we build and open source it ourselves. Supabase is not a 1-to-1 mapping of Firebase. Our aim is to give developers a Firebase-like developer experience using open source tools.

```
</details>

## modelcontextprotocol/typescript-sdk
- **URL:** https://github.com/modelcontextprotocol/typescript-sdk
- **Description:** The official TypeScript SDK for Model Context Protocol servers and clients
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** mcp, mcp-client, mcp-server, typescript
- **Top Files:** `.changeset/`, `.git-blame-ignore-revs`, `.github/`, `.gitignore`, `.npmrc`, `.prettierignore`, `.prettierrc.json`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `DEPENDENCY_POLICY.md`, `LICENSE`, `README.md`, `REVIEW.md`, `ROADMAP.md`, `SECURITY.md`, `VERSIONING.md`, `common/`, `docs/`, `examples/`, `lefthook-local.example.yml`, `lefthook.yml`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `scripts/`, `skills/`, `test/`, `typedoc.config.mjs`, `vitest.workspace.js`
- **Scripts:** `fetch:schema-twins, fetch:spec-examples, fetch:spec-types, sync:snippets, check:skills, examples:oauth-server:w, run:examples, docs:examples, docs:api, docs:dev, docs:build, docs:multi, docs:check, typecheck:all, build:all`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
# MCP TypeScript SDK

<!-- prettier-ignore -->
> [!IMPORTANT]
> **This is the `main` branch: v2 of the SDK** (`@modelcontextprotocol/server`, `@modelcontextprotocol/client`), the stable release line, implementing the [2026-07-28 MCP spec](https://modelcontextprotocol.io/specification/2026-07-28). Start with the [v2 documentation](https://ts.sdk.modelcontextprotocol.io/v2/); coming from v1, see the [migration guide](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2).
>
> **v1.x** (`@modelcontextprotocol/sdk`) lives on the [`v1.x` branch](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x) and continues to receive bug fixes and security updates for at least six months after the v2 release (2026-07-27). Its documentation is at [ts.sdk.modelcontextprotocol.io](https://ts.sdk.modelcontextprotocol.io/).
>
> Found a problem in v2? [Open an issue](https://github.com/modelcontextprotocol/typescript-sdk/issues/new?template=v2-feedback.yml).

<!-- prettier-ignore -->
> [!NOTE]
> **Contributors without write access can have one open pull request at a time.** Draft pull requests don't count toward the limit. For a feature or a larger change, please [open an issue](https://github.com/modelcontextprotocol/typescript-sdk/issues/new/choose) first; see [CONTRIBUTING.md](CONTRIBUTING.md).

[![NPM Version - Server](https://img.shields.io/npm/v/%40modelcontextprotocol%2Fserver?label=%40modelcontextprotocol%2Fserver)](https://www.npmjs.com/package/@modelcontextprotocol/server)
[![NPM Version - Client](https://img.shields.io/npm/v/%40modelcontextprotocol%2Fclient?label=%40modelcontextprotocol%2Fclient)](https://www.npmjs.com/package/@modelcontextprotocol/client) ![Apache-2.0 licensed](https://img.shields.io/npm/l/%40modelcontextprotocol%2Fserver)

<details>
<summary>Table of Contents</summary>

- [Overview](#overview)
- [Packages](#packages)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

</details>

## Overview

The Model Context Protocol (MCP) allows applications to provide context for LLMs in a standardized way, separating the concerns of providing context from the actual LLM interaction.

This repository contains the TypeScript SDK implementation of the MCP specification. It runs on **Node.js**, **Bun**, and **Deno**, and ships:

- MCP **server** libraries (tools/resources/prompts, Streamable HTTP, stdio, auth helpers)
- MCP **client** libraries (transports, high-level helpers, OAuth helpers)
- Optional **middleware packages** for specific runtimes/frameworks (Express, Fastify, Hono, Node.js HTTP)
- Runnable **examples** (under [`examples/`](https://github.com/modelcontextprotocol/typescript-sdk/tree/main/examples))

## Packages

This monorepo publishes split packages:

```
</details>
