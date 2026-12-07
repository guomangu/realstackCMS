# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T14:43:08.941Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [resend/react-email](https://github.com/resend/react-email) | 20041 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-06 |
| [useplunk/plunk](https://github.com/useplunk/plunk) | 5653 | TypeScript | `AGPL-3.0` (RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)) | 2026-12-07 |

## resend/react-email
- **URL:** https://github.com/resend/react-email
- **Description:** 💌 Build and send emails using React
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** email, hacktoberfest
- **Top Files:** `.changeset/`, `.github/`, `.gitignore`, `.vscode/`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `LICENSE.md`, `README.md`, `SECURITY.md`, `apps/`, `benchmarks/`, `biome.json`, `examples/`, `package.json`, `packages/`, `playground/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `renovate.json`, `scripts/`, `skills/`, `tsconfig.json`, `turbo.json`, `vitest.config.ts`
- **Scripts:** `build, canary:enter, canary:exit, lint, lint:fix, release:build, release:dry-run, release:github, release:pack, test, test:watch, typecheck, version`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
![React email cover](https://react.email/static/covers/react-email.png)

<div align="center"><strong>React Email</strong></div>
<div align="center">The next generation of writing emails.<br />High-quality, unstyled components for creating emails.</div>
<br />
<div align="center">
<a href="https://react.email">Website</a>
<span> · </span>
<a href="https://github.com/resend/react-email">GitHub</a>
</div>

## Introduction

A collection of high-quality, unstyled components for creating beautiful emails using React and TypeScript.
It reduces the pain of coding responsive emails with dark mode support. It also takes care of inconsistencies between Gmail, Outlook, and other email clients for you.

## Why

We believe that email is an extremely important medium for people to communicate. However, we need to stop developing emails like 2010, and rethink how email can be done in 2026 and beyond. Email development needs a revamp. A renovation. Modernized for the way we build web apps today.

## Install

```sh
npm i react-email@latest
```

## Getting started

Define your email template with React, include styles and our components where needed.

```jsx
import { Button } from "react-email";

export default function Email() {
  return (
    <Button href="https://example.com" style={{ color: "#61dafb" }}>
      Click me
    </Button>
  );
};
```

## Using with AI

Install the React Email skill to teach your coding agent (Claude Code, Codex, Cursor, GitHub Copilot, and others) how to build emails with React Email:
```
</details>

## useplunk/plunk
- **URL:** https://github.com/useplunk/plunk
- **Description:** The Open-Source Email Platform
- **License:** `AGPL-3.0` — RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)
- **Top Files:** `.dockerignore`, `.env.self-host.example`, `.eslintrc.js`, `.github/`, `.gitignore`, `.prettierrc`, `.release-please-manifest.json`, `.yarn/`, `.yarnrc.yml`, `CHANGELOG.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `Dockerfile`, `LICENSE`, `PRODUCT.md`, `README.md`, `apps/`, `docker-compose.yml`, `docker-entrypoint-nginx.sh`, `docker/`, `package.json`, `packages/`, `release-please-config.json`, `test/`, `turbo.json`, `vitest.config.ts`, `yarn.lock`
- **Scripts:** `build, start, dev, lint, clean, format, services:up, services:down, test, test:watch, test:ui, test:coverage, test:run`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
![card.png](https://www.useplunk.com/api/og?title=Open-Source%0AEmail%20Platform&description=%E2%82%AC0.001+per+email.+No+contact+limits.+Free+to+self-host.)

<h1 align="center">Plunk</h1>

<p align="center">
    The Open-Source Email Platform
</p>

<p align="center">
    <a href="https://github.com/useplunk/plunk/graphs/contributors"><img src="https://img.shields.io/github/contributors/useplunk/plunk" alt="Contributors"/></a>
    <a href="https://github.com/useplunk/plunk/actions"><img src="https://img.shields.io/github/actions/workflow/status/useplunk/plunk/docker-publish.yml" alt="Build Status"/></a>
    <a href="https://github.com/useplunk/plunk/blob/next/LICENSE"><img src="https://img.shields.io/github/license/useplunk/plunk" alt="License"/></a>
    <a href="https://github.com/useplunk/plunk/stargazers"><img src="https://img.shields.io/github/stars/useplunk/plunk" alt="Stars"/></a>
    <a href="https://github.com/useplunk/plunk/issues"><img src="https://img.shields.io/github/issues/useplunk/plunk" alt="Issues"/></a>
    <a href="https://github.com/useplunk/plunk/network/members"><img src="https://img.shields.io/github/forks/useplunk/plunk" alt="Forks"/></a>
    <a href="https://github.com/useplunk/plunk/pkgs/container/plunk"><img src="https://img.shields.io/badge/docker-available-blue?logo=docker" alt="Docker"/></a>
    <a href="https://github.com/sponsors/driaug"><img src="https://img.shields.io/badge/sponsor-❤-ff69b4" alt="Sponsor"/></a>
    <a href="https://docs.useplunk.com"><img src="https://img.shields.io/badge/docs-docs.useplunk.com-black" alt="Documentation"/></a>
    <a href="https://useplunk.com/discord"><img src="https://img.shields.io/badge/discord-join-5865F2?logo=discord&logoColor=white" alt="Discord"/></a>
</p>

## Introduction

Transactional emails, marketing campaigns, and workflow automation — in one platform. Self-hostable, €0.001 per email, no contact limits.

An open-source, self-hosted alternative to tools [SendGrid](https://sendgrid.com/), [Resend](https://resend.com) or [Mailgun](https://www.mailgun.com/).

## Features

- **Transactional Emails**: Send emails straight from your API with template support and variable substitution
- **SMTP**: Use Plunk as an SMTP relay to send emails from any existing tool or framework
- **Campaigns**: Send newsletters and product updates to large audiences
- **Workflows**: Create advanced automations with triggers, delays, and conditional logic
- **Segments**: Organize contacts with dynamic filtering and target the right audience
- **Contact Management**: Manage contacts with custom fields and full activity history
- **Analytics**: Track opens, clicks, bounces, and engagement metrics in real-time
- **Custom Domains**: Verify and send from your own domains with DKIM/SPF support
- **Inbound Emails**: Receive and process incoming emails with custom routing rules

## Sponsors

Plunk is made possible by the support of our sponsors. If you self-host Plunk, consider supporting
via [GitHub Sponsors](https://github.com/sponsors/driaug).

## Self-hosting Plunk
```
</details>
