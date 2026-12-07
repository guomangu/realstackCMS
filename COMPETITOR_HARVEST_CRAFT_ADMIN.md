# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T19:33:45.610Z | Repos inspected: 3

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [craftcms/cms](https://github.com/craftcms/cms) | 3634 | PHP | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |
| [payloadcms/payload](https://github.com/payloadcms/payload) | 46170 | TypeScript | `MIT` (PERMISSIVE_OK) | 2026-12-07 |
| [directus/directus](https://github.com/directus/directus) | 38874 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |

## craftcms/cms
- **URL:** https://github.com/craftcms/cms
- **Description:** Build bespoke content experiences with Craft.
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** cms, content-management, craft3, craft4, craftcms, graphql, php, php7, php8, twig, yii2
- **Top Files:** `.agents/`, `.amp/`, `.claude/`, `.codecov.yml`, `.dockerignore`, `.env.example`, `.git-blame-ignore-revs`, `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `.lintstagedrc.json`, `.npmrc`, `.nvmrc`, `.prettierignore`, `.prettierrc.json`, `.stylelintignore`, `.stylelintrc.json`, `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE.md`, `README.md`, `bootstrap/`, `codeception.yml`, `composer.json`, `composer.lock`, `docs/`, `ecs.php`, `lib/`, `package-lock.json`, `package.json`, `packages/`, `phpstan.neon`, `playwright.config.js`
- **Scripts:** `prebuild, build, dev, serve, check-prettier, fix-prettier, prepare, lint:styles`
- **Dependencies (20):** `@benmajor/jquery-touch-events, @craftcms/graphiql, @craftcms/sass, @craftcms/vue, @floating-ui/dom, @selectize/selectize, @simplewebauthn/browser, @tanstack/highlight, @types/jquery, accounting, axios, blueimp-file-upload, codemirror, d3, fabric, htmx.org, iframe-resizer, inputmask, jquery, jquery-ui`

<details><summary>README Excerpt</summary>

```markdown
<a href="https://craftcms.com/" rel="noopener" target="_blank"><picture><img width="247" height="60" src="https://craftcms.com/craftcms.svg" alt="Craft CMS"></picture></a>

<br>

## About Craft CMS

Craft is a flexible, user-friendly CMS for creating custom digital experiences on the web and beyond.

It features:

- An intuitive, user-friendly control panel for content creation and administrative tasks.
- A clean-slate approach to content modeling that doesn’t make any assumptions about the content you need to manage.
- A fast and flexible [templating system](https://craftcms.com/docs/5.x/development/templates.html) based on Twig.
- An auto-generated [GraphQL API](https://craftcms.com/docs/5.x/development/graphql.html) for building headless applications.
- A powerful [ecommerce platform](https://craftcms.com/commerce) for building bespoke ecommerce experiences.
- A built-in Plugin Store with hundreds of free and commercial [plugins](https://plugins.craftcms.com/).
- A robust [extension framework](https://craftcms.com/docs/5.x/extend/) for advanced customization.
- An active, vibrant [community](https://craftcms.com/community).

You can learn more about it at [craftcms.com](https://craftcms.com), or dive into the documentation at [craftcms.com/docs](https://craftcms.com/docs/5.x/).

## Tech Specs

Craft is a self-hosted PHP application. It can connect to MySQL and PostgreSQL for content storage. See [Server Requirements](https://craftcms.com/docs/5.x/requirements.html) for more details.

## Resources

### Official

- **[Website](https://craftcms.com)** — Welcome to Craft!
- **[Tutorial](https://craftcms.com/docs/getting-started-tutorial/)** — Build a blog with step-by-step instructions.
- **[Installation](https://craftcms.com/docs/5.x/install.html)** — Jump right in with Composer.
- **[Documentation](https://craftcms.com/docs/)** — Read the official docs.
- **[Knowledge Base](https://craftcms.com/knowledge-base)** — Find answers to common problems.
- **[Newsletter](https://craftcms.com/newsletter/subscribe)** — Get official news and community updates.
- **[Events](https://craftcms.com/events)** — Upcoming community events.

### Community

- **[Discord](https://craftcms.com/discord)** — Meet the community.
- **[Stack Exchange](http://craftcms.stackexchange.com/)** — Get help and help others.
- **[CraftQuest](https://craftquest.io/)** — Watch unlimited video lessons and courses.

```
</details>

## payloadcms/payload
- **URL:** https://github.com/payloadcms/payload
- **Description:** Payload is the open-source, fullstack Next.js framework, giving you instant backend superpowers. Get a full TypeScript backend and admin panel instantly. Use Payload as a headless CMS or for building powerful applications.
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** cms, content-management, content-management-system, express, graphql, headless, headless-cms, jamstack, javascript, mit-license, mongodb, nextjs, nodejs, open-source, payload, payloadcms, postgres, react, typescript
- **Top Files:** `.agents/`, `.claude-plugin/`, `.claude/`, `.coderabbit.yaml`, `.codex/`, `.cursor/`, `.devcontainer/`, `.editorconfig`, `.env.example`, `.git-blame-ignore-revs`, `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `.idea/`, `.lintstagedrc.mjs`, `.mcp.json`, `.node-version`, `.nvmrc`, `.stylelint/`, `.stylelintrc.json`, `.swcrc`, `.tool-versions`, `.vscode/`, `AGENTS.md`, `CONTRIBUTING.md`, `ISSUE_GUIDE.md`, `LICENSE.md`, `README.md`, `SECURITY.md`, `VERSIONING.md`, `app-tanstack/`, `app/`, `docs/`, `examples/`

<details><summary>README Excerpt</summary>

```markdown
<a href="https://payloadcms.com"><img width="100%" src="https://l4wlsi8vxy8hre4v.public.blob.vercel-storage.com/github-banner-new-logo.jpg" alt="Payload headless CMS Admin panel built with React" /></a>
<br />
<br />

<p align="left">
  <a href="https://github.com/payloadcms/payload/actions"><img alt="GitHub Workflow Status" src="https://img.shields.io/github/actions/workflow/status/payloadcms/payload/main.yml?style=flat-square"></a>
  &nbsp;
  <a href="https://discord.gg/payload"><img alt="Discord" src="https://img.shields.io/discord/967097582721572934?label=Discord&color=7289da&style=flat-square" /></a>
  &nbsp;
  <a href="https://www.npmjs.com/package/payload"><img alt="npm" src="https://img.shields.io/npm/dw/payload?style=flat-square" /></a>
  &nbsp;
  <a href="https://github.com/payloadcms/payload/graphs/contributors"><img alt="npm" src="https://img.shields.io/github/contributors-anon/payloadcms/payload?color=yellow&style=flat-square" /></a>
  &nbsp;
  <a href="https://www.npmjs.com/package/payload"><img alt="npm" src="https://img.shields.io/npm/v/payload?style=flat-square" /></a>
  &nbsp;
  <a href="https://twitter.com/payloadcms"><img src="https://img.shields.io/badge/follow-payloadcms-1DA1F2?logo=twitter&style=flat-square" alt="Payload Twitter" /></a>
</p>
<hr/>
<h4>
<a target="_blank" href="https://payloadcms.com/docs/getting-started/what-is-payload" rel="dofollow"><strong>Explore the Docs</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://payloadcms.com/community-help" rel="dofollow"><strong>Community Help</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://github.com/payloadcms/payload/discussions/1539" rel="dofollow"><strong>Roadmap</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://www.g2.com/products/payload-cms/reviews#reviews" rel="dofollow"><strong>View G2 Reviews</strong></a>
</h4>
<hr/>

> [!IMPORTANT]
> Star this repo or keep an eye on it to follow along.

Payload is the first-ever Next.js native CMS that can install directly in your existing `/app` folder. It's the start of a new era for headless CMS.

<h3>Benefits over a regular CMS</h3>
<ul>
   <li>It's both an app framework & headless CMS</li>
  <li>Deploy anywhere, including serverless on Vercel for free</li>
  <li>Combine your front+backend in the same <code>/app</code> folder if you want</li>
  <li>Don't sign up for yet another SaaS - Payload is open source</li>
  <li>Query your database in React Server Components</li>
  <li>Both admin and backend are 100% extensible</li>
  <li>No vendor lock-in</li>
  <li>Never touch ancient WP code again</li>
  <li>Build faster, never hit a roadblock</li>
</ul>

## Quickstart

Before beginning to work with Payload, make sure you have all of the [required software](https://payloadcms.com/docs/getting-started/installation).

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
