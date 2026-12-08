# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T17:18:37.149Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [triggerdotdev/trigger.dev](https://github.com/triggerdotdev/trigger.dev) | 16916 | TypeScript | `APACHE-2.0` (PERMISSIVE_OK) | 2026-12-08 |
| [pocketbase/pocketbase](https://github.com/pocketbase/pocketbase) | 61629 | Go | `MIT` (PERMISSIVE_OK) | 2026-10-26 |

## triggerdotdev/trigger.dev
- **URL:** https://github.com/triggerdotdev/trigger.dev
- **Description:** Trigger.dev – build and deploy durable AI agents and workflows
- **License:** `APACHE-2.0` — PERMISSIVE_OK
- **Topics:** ai, ai-agent-framework, ai-agents, automation, background-jobs, mcp, mcp-server, nextjs, orchestration, scheduler, serverless, workflow-automation, workflows
- **Top Files:** `.changeset/`, `.claude/`, `.configs/`, `.cursor/`, `.cursorignore`, `.dockerignore`, `.env.example`, `.env.schema`, `.gitattributes`, `.github/`, `.gitignore`, `.gitmodules`, `.infisical.json`, `.nvmrc`, `.oxfmtrc.json`, `.oxlintrc.json`, `.repo-ops-baseline`, `.server-changes/`, `.vouch.yml`, `.vscode/`, `.zed/`, `AGENTS.md`, `CHANGESETS.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `DOCKER_INSTALLATION.md`, `LICENSE`, `ONBOARDING.md`, `README.md`, `RELEASE.md`, `SECURITY.md`, `ai/`, `ailogger-output.log`, `apps/`, `base-images/`

<details><summary>README Excerpt</summary>

```markdown
<div align="center">

![Trigger.dev logo](https://content.trigger.dev/github-header-banner.jpg)

### Build and deploy fully‑managed AI agents and workflows

[Website](https://trigger.dev) | [Docs](https://trigger.dev/docs) | [Issues](https://github.com/triggerdotdev/trigger.dev/issues) | [Example projects](https://github.com/triggerdotdev/examples) | [Feature requests](https://triggerdev.featurebase.app/) | [Public roadmap](https://triggerdev.featurebase.app/roadmap) | [Self-hosting](https://trigger.dev/docs/self-hosting/overview) 

[![Open Source](https://img.shields.io/badge/Open%20Source-%E2%9D%A4-red.svg)](https://github.com/triggerdotdev/trigger.dev)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](https://github.com/triggerdotdev/trigger.dev/blob/main/LICENSE)
[![npm](https://img.shields.io/npm/v/@trigger.dev/sdk.svg?label=npm)](https://www.npmjs.com/package/@trigger.dev/sdk)
[![SDK downloads](https://img.shields.io/npm/dm/@trigger.dev/sdk.svg?label=SDK%20downloads)](https://www.npmjs.com/package/@trigger.dev/sdk)

[![Twitter Follow](https://img.shields.io/twitter/follow/triggerdotdev?style=social)](https://twitter.com/triggerdotdev)
[![Discord](https://img.shields.io/discord/1066956501299777596?logo=discord&logoColor=white&color=7289da)](https://discord.gg/nkqV9xBYWy)
[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/triggerdotdev/trigger.dev)
[![GitHub stars](https://img.shields.io/github/stars/triggerdotdev/trigger.dev?style=social)](https://github.com/triggerdotdev/trigger.dev)

</div>

## About Trigger.dev

Trigger.dev is the open-source platform for building AI workflows in TypeScript. Long-running tasks with retries, queues, LLM observability, and elastic scaling.

## The platform designed for building AI agents

Build [AI agents](https://trigger.dev/product/ai-agents) using all the frameworks, services and LLMs you're used to, deploy them to Trigger.dev and get durable, long-running agents with retries, queues, LLM observability, and elastic scaling out of the box.

- **Long-running without timeouts**: Execute your tasks with absolutely no timeouts, unlike AWS Lambda, Vercel, and other serverless platforms.

- **Durability, retries & queues**: Build rock solid agents and AI applications using our durable tasks, retries, queues and idempotency.

- **True runtime freedom**: Customize your deployed tasks with system packages – run browsers, Python scripts, FFmpeg and more.

- **Human-in-the-loop**: Programmatically pause your tasks until a human can approve, reject or give feedback.

- **Realtime apps & streaming**: Move your background jobs to the foreground by subscribing to runs or streaming AI responses to your app.

- **Observability & monitoring**: Each run has full tracing and logs. Configure error alerts to catch bugs fast.

## Key features

- **[AI chat agents](https://trigger.dev/docs/ai-chat/overview)** - Durable multi-turn AI chats — one Trigger.dev task per conversation, surviving refreshes, deploys, and crashes.
- **[Prompts](https://trigger.dev/docs/ai/prompts)** - Define prompt templates as code, version them on deploy, and override from the dashboard without redeploying.
- **[LLM observability](https://trigger.dev/docs/ai/observability)** - Capture Vercel AI SDK calls in a task as spans in the run trace, with model, token usage, cost, and latency.
```
</details>

## pocketbase/pocketbase
- **URL:** https://github.com/pocketbase/pocketbase
- **Description:** Open Source realtime backend in 1 file
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** authentication, backend, golang, realtime
- **Top Files:** `.github/`, `.gitignore`, `.goreleaser.yaml`, `CHANGELOG.md`, `CHANGELOG_08_15.md`, `CHANGELOG_16_22.md`, `CHANGELOG_23_39.md`, `CONTRIBUTING.md`, `LICENSE.md`, `Makefile`, `README.md`, `apis/`, `cmd/`, `core/`, `examples/`, `forms/`, `go.mod`, `go.sum`, `golangci.yml`, `mails/`, `migrations/`, `modernc_versions_check.go`, `plugins/`, `pocketbase.go`, `pocketbase_test.go`, `tests/`, `tools/`, `ui/`

<details><summary>README Excerpt</summary>

```markdown
**⚠️ The repo has moved to https://ganigeorgiev.com/pocketbase/pocketbase.**

---

<p align="center">
    <a href="https://pocketbase.io" target="_blank" rel="noopener">
        <img src="https://i.imgur.com/aCBbjKx.png" alt="PocketBase - open source backend in 1 file" />
    </a>
</p>

<p align="center">
    <a href="https://github.com/pocketbase/pocketbase/actions/workflows/release.yaml" target="_blank" rel="noopener"><img src="https://github.com/pocketbase/pocketbase/actions/workflows/release.yaml/badge.svg" alt="build" /></a>
    <a href="https://github.com/pocketbase/pocketbase/releases" target="_blank" rel="noopener"><img src="https://img.shields.io/github/release/pocketbase/pocketbase.svg" alt="Latest releases" /></a>
    <a href="https://pkg.go.dev/github.com/pocketbase/pocketbase" target="_blank" rel="noopener"><img src="https://godoc.org/github.com/pocketbase/pocketbase?status.svg" alt="Go package documentation" /></a>
</p>

[PocketBase](https://pocketbase.io) is an open source Go backend that includes:

- embedded database (_SQLite_) with **realtime subscriptions**
- built-in **files and users management**
- convenient **Admin dashboard UI**
- and simple **REST-ish API**

**For documentation and examples, please visit https://pocketbase.io/docs.**

> [!WARNING]
> Please keep in mind that PocketBase is still under active development
> and therefore full backward compatibility is not guaranteed before reaching v1.0.0.

## API SDK clients

The easiest way to interact with the PocketBase Web APIs is to use one of the official SDK clients:

- **JavaScript - [pocketbase/js-sdk](https://github.com/pocketbase/js-sdk)** (_Browser, Node.js, React Native_)
- **Dart - [pocketbase/dart-sdk](https://github.com/pocketbase/dart-sdk)** (_Web, Mobile, Desktop, CLI_)

You could also check the recommendations in https://pocketbase.io/docs/how-to-use/.


## Overview

### Use as standalone app

You could download the prebuilt executable for your platform from the [Releases page](https://github.com/pocketbase/pocketbase/releases).
Once downloaded, extract the archive and run `./pocketbase serve` in the extracted directory.
```
</details>
