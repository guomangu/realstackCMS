# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T19:01:33.701Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [TryGhost/Ghost](https://github.com/TryGhost/Ghost) | 55999 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-08 |
| [resend/react-email](https://github.com/resend/react-email) | 20045 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-06 |

## TryGhost/Ghost
- **URL:** https://github.com/TryGhost/Ghost
- **Description:** Independent technology for modern publishing, memberships, subscriptions and newsletters.
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** blogging, cms, ghost, javascript, journalism, nodejs, publishing, web-application
- **Top Files:** `.agents/`, `.amp/`, `.changeset/`, `.claude/`, `.coderabbit.yaml`, `.codex/`, `.cursor/`, `.dependency-cruiser-known-violations.json`, `.dependency-cruiser.cjs`, `.devcontainer/`, `.dockerignore`, `.editorconfig`, `.env.example`, `.git-blame-ignore-revs`, `.gitattributes`, `.github/`, `.gitignore`, `.gitmodules`, `.lintstagedrc.cjs`, `.markdownlint-cli2.jsonc`, `.node-version`, `.nvmrc`, `.nx/`, `.nxignore`, `.oxfmtrc.json`, `.oxlintrc.json`, `.pnpmfile.mjs`, `.secretlintrc.json`, `.vscode/`, `AGENTS.md`, `CONTEXT-MAP.md`, `Dockerfile.production`, `LICENSE`, `README.md`, `SECURITY.md`

<details><summary>README Excerpt</summary>

```markdown
&nbsp;
<p align="center">
  <a href="https://ghost.org/#gh-light-mode-only" target="_blank">
    <img src="https://user-images.githubusercontent.com/65487235/157884383-1b75feb1-45d8-4430-b636-3f7e06577347.png" alt="Ghost" width="200px">
  </a>
  <a href="https://ghost.org/#gh-dark-mode-only" target="_blank">
    <img src="https://user-images.githubusercontent.com/65487235/157849205-aa24152c-4610-4d7d-b752-3a8c4f9319e6.png" alt="Ghost" width="200px">
  </a>
</p>
&nbsp;

<p align="center">
    <a href="https://ghost.org/">Ghost.org</a> •
    <a href="https://forum.ghost.org">Forum</a> •
    <a href="https://docs.ghost.org">Docs</a> •
    <a href="https://github.com/TryGhost/Ghost/blob/main/docs/README.md">Contributing</a> •
    <a href="https://twitter.com/ghost">Twitter</a>
    <br /><br />
    <a href="https://ghost.org/">
        <img src="https://img.shields.io/badge/downloads-100M+-brightgreen.svg" alt="Downloads" />
    </a>
    <a href="https://github.com/TryGhost/Ghost/releases/">
        <img src="https://img.shields.io/github/release/TryGhost/Ghost.svg" alt="Latest release" />
    </a>
    <a href="https://github.com/TryGhost/Ghost/actions">
        <img src="https://github.com/TryGhost/Ghost/actions/workflows/ci.yml/badge.svg?branch=main" alt="Build status" />
    </a>
    <a href="https://github.com/TryGhost/Ghost/contributors/">
        <img src="https://img.shields.io/github/contributors/TryGhost/Ghost.svg" alt="Contributors" />
    </a>
    <a href="https://digitalpublicgoods.net/r/ghost"><img src="https://img.shields.io/badge/Verified-DPG-3333AB?logo=data:image/svg%2bxml;base64,PHN2ZyB3aWR0aD0iMzEiIGhlaWdodD0iMzMiIHZpZXdCb3g9IjAgMCAzMSAzMyIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE0LjIwMDggMjEuMzY3OEwxMC4xNzM2IDE4LjAxMjRMMTEuNTIxOSAxNi40MDAzTDEzLjk5MjggMTguNDU5TDE5LjYyNjkgMTIuMjExMUwyMS4xOTA5IDEzLjYxNkwxNC4yMDA4IDIxLjM2NzhaTTI0LjYyNDEgOS4zNTEyN0wyNC44MDcxIDMuMDcyOTdMMTguODgxIDUuMTg2NjJMMTUuMzMxNCAtMi4zMzA4MmUtMDVMMTEuNzgyMSA1LjE4NjYyTDUuODU2MDEgMy4wNzI5N0w2LjAzOTA2IDkuMzUxMjdMMCAxMS4xMTc3TDMuODQ1MjEgMTYuMDg5NUwwIDIxLjA2MTJMNi4wMzkwNiAyMi44Mjc3TDUuODU2MDEgMjkuMTA2TDExLjc4MjEgMjYuOTkyM0wxNS4zMzE0IDMyLjE3OUwxOC44ODEgMjYuOTkyM0wyNC44MDcxIDI5LjEwNkwyNC42MjQxIDIyLjgyNzdMMzAuNjYzMSAyMS4wNjEyTDI2LjgxNzYgMTYuMDg5NUwzMC42NjMxIDExLjExNzdMMjQuNjI0MSA5LjM1MTI3WiIgZmlsbD0id2hpdGUiLz4KPC9zdmc+Cg==" alt="DPG Badge"/></a>
</p>

&nbsp;

> [!NOTE]
> Love open source? We're hiring! Ghost is looking staff engineers to [join the team](https://careers.ghost.org) and work with us full-time

<a href="https://ghost.org/"><img src="https://user-images.githubusercontent.com/353959/169805900-66be5b89-0859-4816-8da9-528ed7534704.png" alt="Fiercely independent, professional publishing. Ghost is the most popular open source, headless Node.js CMS which already works with all the tools you know and love." /></a>

&nbsp;

<a href="https://ghost.org/pricing/#gh-light-mode-only" target="_blank"><img src="https://user-images.githubusercontent.com/65487235/157849437-9b8fcc48-1920-4b26-a1e8-5806db0e6bb9.png" alt="Ghost(Pro)" width="165px" /></a>
<a href="https://ghost.org/pricing/#gh-dark-mode-only" target="_blank"><img src="https://user-images.githubusercontent.com/65487235/157849438-79889b04-b7b6-4ba7-8de6-4c1e4b4e16a5.png" alt="Ghost(Pro)" width="165px" /></a>

```
</details>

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
