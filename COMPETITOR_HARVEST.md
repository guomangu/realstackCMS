# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T16:26:16.068Z | Repos inspected: 4

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [resend/react-email](https://github.com/resend/react-email) | 20041 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-06 |
| [documenso/documenso](https://github.com/documenso/documenso) | 16025 | TypeScript | `AGPL-3.0` (RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)) | 2026-12-07 |
| [calcom/cal.diy](https://github.com/calcom/cal.diy) | 50642 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-11-13 |
| [directus/directus](https://github.com/directus/directus) | 38874 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |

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

## documenso/documenso
- **URL:** https://github.com/documenso/documenso
- **Description:** The Open Source DocuSign Alternative.
- **License:** `AGPL-3.0` — RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)
- **Topics:** digital-signature, document-signing, docusign-alternative, e-signature, esign, esignature, next-auth, nextjs, open-source, pades-standard, pdf, pdf-sign, pdf-signature, postgresql, prisma, self-hosted, signing, typescript
- **Top Files:** `.agents/`, `.concepts/`, `.cursorrules`, `.devcontainer/`, `.dockerignore`, `.editorconfig`, `.env.example`, `.github/`, `.gitignore`, `.gitpod.yml`, `.husky/`, `.npmrc`, `.opencode/`, `.vscode/`, `.well-known/`, `AGENTS.md`, `ARCHITECTURE.md`, `CLA.md`, `CODE_OF_CONDUCT.md`, `CODE_STYLE.md`, `CONTRIBUTING.md`, `LICENSE`, `MANIFEST.md`, `README.md`, `SECURITY.md`, `SIGNING.md`, `WRITING_STYLE.md`, `apps/`, `assets/`, `biome.json`, `commitlint.config.cjs`, `crowdin.yml`, `docker/`, `lingui.config.ts`, `lint-staged.config.cjs`

<details><summary>README Excerpt</summary>

```markdown
<img src="https://github.com/documenso/documenso/assets/13398220/a643571f-0239-46a6-a73e-6bef38d1228b" alt="Documenso Logo">

<p align="center" style="margin-top: 20px">
  <p align="center">
  The Open Source DocuSign Alternative.
  <br>
    <a href="https://documenso.com"><strong>Learn more »</strong></a>
    <br />
    <br />
    <a href="https://documen.so/discord">Discord</a>
    ·
    <a href="https://documenso.com">Website</a>
    ·
    <a href="https://docs.documenso.com">Documentation</a>
    ·
    <a href="https://github.com/documenso/documenso/issues">Issues</a>
    ·
    <a href="https://documen.so/live">Upcoming Releases</a>
    ·
    <a href="https://documen.so/roadmap">Roadmap</a>
  </p>
</p>

<p align="center">
   <a href="https://documen.so/discord"><img src="https://img.shields.io/badge/Discord-documen.so/discord-%235865F2" alt="Join Documenso on Discord"></a>
   <a href="https://github.com/documenso/documenso/stargazers"><img src="https://img.shields.io/github/stars/documenso/documenso" alt="Github Stars"></a>
   <a href="https://github.com/documenso/documenso/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-AGPLv3-purple" alt="License"></a>
   <a href="https://github.com/documenso/documenso/pulse"><img src="https://img.shields.io/github/commit-activity/m/documenso/documenso" alt="Commits-per-month"></a>
   <a href="https://vscode.dev/redirect?url=vscode://ms-vscode-remote.remote-containers/cloneInVolume?url=https://github.com/documenso/documenso">
   <img alt="open in devcontainer" src="https://img.shields.io/static/v1?label=Dev%20Containers&message=Enabled&color=blue&logo=visualstudiocode" />
   </a>
   <a href="CODE_OF_CONDUCT.md"><img src="https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg" alt="Contributor Covenant"></a>
</p>

<div align="center">
  <img src="https://github.com/documenso/documenso/assets/13398220/d96ed533-6f34-4a97-be9b-442bdb189c69" style="width: 80%;" />
</div>

## About Documenso

Signing documents digitally should be fast and easy and should be the best practice for every document signed worldwide. This is technically quite easy today, but it also introduces a new party to every signature: The signing tool providers. While this is not a problem in itself, it should make us think about how we want these providers of trust to work. Documenso aims to be the world's most trusted document-signing tool. This trust is built by empowering you to self-host Documenso and review how it works under the hood.

Join us in creating the next generation of open trust infrastructure.

## Recognition
```
</details>

## calcom/cal.diy
- **URL:** https://github.com/calcom/cal.diy
- **Description:** Scheduling infrastructure for absolutely everyone.
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** next-auth, nextjs, open-source, postgresql, prisma, t3-stack, tailwindcss, trpc, turborepo, typescript, zod
- **Top Files:** `.changeset/`, `.claude/`, `.cursor/`, `.dockerignore`, `.editorconfig`, `.env.appStore.example`, `.env.example`, `.gitattributes`, `.github/`, `.gitignore`, `.gitpod.yml`, `.husky/`, `.kodiak.toml`, `.npmrc`, `.opencode/`, `.snaplet/`, `.vscode/`, `.well-known/`, `.yarn/`, `.yarnrc.yml`, `AGENTS.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `Dockerfile`, `LICENSE`, `PERMISSIONS.md`, `Procfile`, `README.md`, `SECURITY.md`, `SPEC-WORKFLOW.md`, `__checks__/`, `agents/`, `app.json`, `apps/`

<details><summary>README Excerpt</summary>

```markdown
> [!WARNING]  
> Use at your own risk. Cal.diy is the open source community edition of Cal.com and it is intended for users who want to self-host their own Cal.diy instance. It is strictly recommended for personal, non-production use. Please review all installation and configuration steps carefully. Self-hosting requires advanced knowledge of server administration, database management, and securing sensitive data. Proceed only if you are comfortable with these responsibilities.

> [!TIP]
> For any commercial and enterprise-ready scheduling infrastructure, use Cal.com, not Cal.diy; hosted by us or get invited to on-prem enterprise access here: <a href="https://cal.com/sales">https://cal.com/sales</a>

<!-- PROJECT LOGO -->
<p align="center">
  <a href="https://github.com/calcom/cal.diy">
   <img src="https://user-images.githubusercontent.com/8019099/210054112-5955e812-a76e-4160-9ddd-58f2c72f1cce.png" alt="Logo">
  </a>

  <h3 align="center">Cal.diy</h3>

  <p align="center">
    The community-driven, open-source scheduling platform.
    <br />
    <a href="https://github.com/calcom/cal.diy"><strong>GitHub</strong></a>
    <br />
    <a href="https://github.com/calcom/cal.diy/issues">Issues</a>
    &middot;
    <a href="./CONTRIBUTING.md">Contributing</a>
  </p>
</p>

<p align="center">
   <a href="https://github.com/calcom/cal.diy/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-purple" alt="License"></a>
   <a href="https://github.com/calcom/cal.diy/stargazers"><img src="https://img.shields.io/github/stars/calcom/cal.diy" alt="Github Stars"></a>
   <a href="https://github.com/calcom/cal.diy/pulse"><img src="https://img.shields.io/github/commit-activity/m/calcom/cal.diy" alt="Commits-per-month"></a>
   <a href="https://hub.docker.com/r/calcom/cal.diy"><img src="https://img.shields.io/docker/pulls/calcom/cal.diy" alt="Docker Pulls"></a>
   <a href="https://github.com/calcom/cal.diy/issues?q=is:issue+is:open+label:%22%F0%9F%99%8B%F0%9F%8F%BB%E2%80%8D%E2%99%82%EF%B8%8Fhelp+wanted%22"><img src="https://img.shields.io/badge/Help%20Wanted-Contribute-blue"></a>
   <a href="https://contributor-covenant.org/version/1/4/code-of-conduct/"><img src="https://img.shields.io/badge/Contributor%20Covenant-1.4-purple" /></a>
</p>

<!-- ABOUT THE PROJECT -->

## About Cal.diy

<img width="100%" alt="booking-screen" src="https://github.com/calcom/cal.diy/assets/8019099/407e727e-ff19-4ca4-bcae-049dca05cf02">

**Cal.diy** is the community-driven, fully open-source scheduling platform — a fork of [Cal.com](https://cal.com) with all enterprise/commercial code removed.

Cal.diy is **100% MIT-licensed** with no proprietary "Enterprise Edition" features. It's designed for individuals and self-hosters who want full control over their scheduling infrastructure without any commercial dependencies.

### What's different from Cal.com?
```
</details>

## directus/directus
- **URL:** https://github.com/directus/directus
- **Description:** The flexible backend for all your projects 🐰 Turn your DB into a headless CMS, admin panels, or apps with a custom UI, instant APIs, auth & more.
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** api, app, cms, composable, data-visualization, database, directus, graphql, headless-cms, javascript, mariadb, mssql, mysql, no-code, node, postgresql, sql, sqlite, typescript, vue
- **Top Files:** `.changeset/`, `.claude/`, `.dockerignore`, `.editorconfig`, `.github/`, `.gitignore`, `.prettierignore`, `.prettierrc.json`, `.stylelintignore`, `.stylelintrc.json`, `.vscode/`, `AGENTS.md`, `Dockerfile`, `Dockerfile.dhi`, `ai_policy.md`, `api/`, `app/`, `cla.md`, `code_of_conduct.md`, `codecov.yaml`, `contributing.md`, `contributors.yml`, `crowdin.yml`, `directus/`, `docker-compose.yml`, `docker-entrypoint.cjs`, `ecosystem.config.cjs`, `eslint.config.js`, `license`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `readme.md`, `sdk/`
- **Scripts:** `build, format, lint, lint:style, test, test:coverage`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
directus/readme.md
```
</details>
