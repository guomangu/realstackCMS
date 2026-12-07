# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-07T17:49:48.292Z | Repos inspected: 4

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [Leaflet/Leaflet](https://github.com/Leaflet/Leaflet) | 46046 | JavaScript | `BSD-2-CLAUSE` (PERMISSIVE_OK) | 2026-12-06 |
| [orestbida/cookieconsent](https://github.com/orestbida/cookieconsent) | 5800 | JavaScript | `MIT` (PERMISSIVE_OK) | 2026-12-05 |
| [getfider/fider](https://github.com/getfider/fider) | 4671 | Go | `AGPL-3.0` (RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)) | 2026-12-04 |
| [nocodb/nocodb](https://github.com/nocodb/nocodb) | 65692 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-07 |

## Leaflet/Leaflet
- **URL:** https://github.com/Leaflet/Leaflet
- **Description:** 🍃 number one JavaScript library for interactive maps 🇺🇦
- **License:** `BSD-2-CLAUSE` — PERMISSIVE_OK
- **Topics:** javascript, leaflet, maps
- **Top Files:** `.gitattributes`, `.github/`, `.gitignore`, `.husky/`, `AGENTS.md`, `CHANGELOG.md`, `CITATION.cff`, `CONTRIBUTING.md`, `FAQ.md`, `LICENSE`, `MIGRATION.md`, `PLUGIN-GUIDE.md`, `README.md`, `build/`, `debug/`, `docs/`, `eslint.config.js`, `logo.svg`, `package-lock.json`, `package.json`, `spec/`, `src/`, `tsconfig.json`, `vitest.config.js`
- **Scripts:** `debug, test, test:ui, coverage, build, build:js, build:types, watch, zip, lint, lintfix, lint:docs, typecheck, test:types, site`
- **Dependencies (1):** `@types/geojson`

<details><summary>README Excerpt</summary>

```markdown
Leaflet was created in 2010 by [Volodymyr Agafonkin](https://agafonkin.com), a Ukrainian living in Kyiv.

Russia's full-scale invasion of Ukraine began in February 2022 and is still going. Russian troops have killed tens of thousands of civilians and committed mass war crimes. Missiles and drones hit Kyiv and other Ukrainian cities day and night.

Leaflet is used for [documenting Russia's war crimes](https://ukraine.bellingcat.com/), [tracking the front line](https://deepstatemap.live/) and [finding humanitarian aid](https://ukraine.servicesadvisor.net/). The future of Ukraine is the future of Leaflet.

If you'd like to help, donate to [Come Back Alive](https://savelife.in.ua/en/) or another charity listed on [StandWithUkraine](https://stand-with-ukraine.pp.ua), and keep asking your government to support Ukraine and pressure Russia. Just don't be silent.

Yours truly,<br>
Leaflet maintainers

---

<img width="600" src="logo.svg" alt="Leaflet" />

Leaflet is the leading open-source JavaScript library for **building powerful interactive maps**.

Weighing just about 40 kB of gzipped JS plus 2.4 kB of gzipped CSS code, it has all the mapping [features][] most developers ever need.

Leaflet is designed with *simplicity*, *performance* and *usability* in mind.
It works efficiently across all major desktop and mobile platforms out of the box,
taking advantage of modern browser features.
It can be extended with a huge amount of [plugins][],
has a beautiful, easy to use and [well-documented][] API
and a simple, readable [source code][] that is a joy to [contribute][] to.

For more info, docs and tutorials, check out the [official website][].<br>
For **Leaflet downloads** (including the built main version), check out the [install page][].

We're happy to meet new contributors.
If you want to **get involved** with Leaflet development, check out the [contribution guide][contribute].
Let's make the best mapping library that will ever exist,
and push the limits of what's possible with online maps!

[![CI](https://github.com/Leaflet/Leaflet/actions/workflows/main.yml/badge.svg)](https://github.com/Leaflet/Leaflet/actions/workflows/main.yml) [![minzipped size](https://img.shields.io/bundlejs/size/leaflet?label=min%2Bgzip)](https://esm.run/leaflet) [![Simply Awesome](https://img.shields.io/badge/simply-awesome-2ebc4f.svg)](https://github.com/mourner/projects)

 [features]: https://leafletjs.com/#features
 [plugins]: https://leafletjs.com/plugins.html
 [well-documented]: https://leafletjs.com/reference.html "Leaflet API reference"
 [source code]: https://github.com/Leaflet/Leaflet "Leaflet GitHub repository"
 [contribute]: https://github.com/Leaflet/Leaflet/blob/main/CONTRIBUTING.md "A guide to contributing to Leaflet"
 [official website]: https://leafletjs.com
 [install page]: https://leafletjs.com/install.html

```
</details>

## orestbida/cookieconsent
- **URL:** https://github.com/orestbida/cookieconsent
- **Description:** :cookie: Simple cross-browser cookie-consent plugin written in vanilla js
- **License:** `MIT` — PERMISSIVE_OK
- **Topics:** cookie-consent, cookie-policy, cookie-settings, cookieconsent, gdpr, javascript-plugin
- **Top Files:** `.github/`, `.gitignore`, `CONTRIBUTING.md`, `LICENSE`, `Readme.md`, `babel.config.js`, `demo/`, `dist/`, `docs/`, `eslint.config.mjs`, `package.json`, `playground/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `rollup-core.config.mjs`, `rollup-full.config.mjs`, `scripts/`, `src/`, `tests/`, `types/`
- **Scripts:** `dev, build, rollup:full, rollup:core, docs:dev, docs:build, docs:serve, test`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
# CookieConsent v3

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Latest version](https://img.shields.io/github/package-json/v/orestbida/cookieconsent?color=2b4eed&label=Release)](https://github.com/orestbida/cookieconsent/releases/tag/v3.3.1)
[![Test](https://github.com/orestbida/cookieconsent/actions/workflows/test.yml/badge.svg)](https://github.com/orestbida/cookieconsent/actions/workflows/test.yml)

A __lightweight__ & __gdpr compliant__ cookie consent plugin written in plain javascript.

![CookieConsent v3 cover](demo/assets/cover.png "Cover")

## Demo
Check out the [playground](https://playground.cookieconsent.orestbida.com).

There are also a few examples available on [Stackblitz](https://stackblitz.com/@orestbida/collections/cookieconsent-v3).

## Documentation
Docs. available at [cookieconsent.orestbida.com](https://cookieconsent.orestbida.com).

## Contributing
Please read the [contribution guide](/CONTRIBUTING.md).

Thanks to all the people who already contributed!

<a href="https://github.com/orestbida/cookieconsent/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=orestbida/cookieconsent" />
</a>

<br>
<br>

A special thanks goes [Till Sanders](https://github.com/tillsanders) for creating and maintaining the npm package!

## License
Distributed under the MIT License. See [LICENSE](https://github.com/orestbida/cookieconsent/blob/master/LICENSE) for more information.
```
</details>

## getfider/fider
- **URL:** https://github.com/getfider/fider
- **Description:** Open platform to collect and prioritize feedback
- **License:** `AGPL-3.0` — RESTRICTED_COPYLEFT (concepts only; rewrite from scratch)
- **Topics:** customer, feature-request, feedback, ideas, suggestions
- **Top Files:** `.dockerignore`, `.eslintignore`, `.eslintrc.js`, `.example.env`, `.github/`, `.gitignore`, `.nvmrc`, `.prettierrc`, `.test.env`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTEXT.md`, `CONTRIBUTING.md`, `Dockerfile`, `GUIDELINES.md`, `LICENSE`, `MODERATION.md`, `Makefile`, `Procfile`, `README.md`, `SECURITY.md`, `WARP.md`, `air.conf`, `app/`, `babel.config.json`, `docker-compose.yml`, `docs/`, `e2e/`, `esbuild-shim.js`, `esbuild.config.js`, `etc/`, `favicon.png`, `go.mod`, `go.sum`, `index.d.ts`

<details><summary>README Excerpt</summary>

```markdown

<p align="center">
  <a href="https://fider.io/" target="_blank">
    <img src="etc/fiderlogo.png" width="300" alt="Fider">
  </a>
</p>

<p align="center">
    <a href="https://fider.io/">Fider.io</a> •
    <a href="https://feedback.fider.io">Fider Feedback</a> •
    <a href="https://demo.fider.io">Fider Demo</a> •
    <a href="https://docs.fider.io">Docs</a> •
    <a href="https://github.com/getfider/fider/blob/main/CONTRIBUTING.md">Contributing</a>
</p>

<br/>
<br/>

<img src="etc/fidergithub.png">

<br/>
<br/>

[![build](https://github.com/getfider/fider/actions/workflows/build.yml/badge.svg)](https://github.com/getfider/fider/actions/workflows/build.yml)

# Fider is a feedback portal for feature requests and suggestions.

__Give your customers a voice and let them tell you what they need. Spend less time guessing and more time building the right product.__

# Getting Started

## ☁️ **Fider Cloud**

The easiest and quickest way to get started. A fully managed services by the creators of Fider to help you get started in minutes. Forget about managing software updates and patches, we do it all for you! [Sign up now](https://fider.io/#get-started)

## 🏢 **Self-Hosted**

Install Fider on your own servers, in your own infrastructure. It's totally free, but of course you're responsible for everything. [Learn how](https://docs.fider.io/self-hosted/)

If you do self-host and enjoy Fider, please [let us know where you're using it](https://github.com/getfider/fider/issues/899) - we really appreciate it 🙏

# 💰 Donations and Sponsors

Support the development of Fider to help us make it the best feedback tool! You can set up donations as small or large as you want to help us keep Fider going. [Donate](https://opencollective.com/fider)

```
</details>

## nocodb/nocodb
- **URL:** https://github.com/nocodb/nocodb
- **Description:** 🔥 🔥 🔥 A Free & Self-hostable Airtable Alternative
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** airtable, airtable-alternative, automatic-api, hacktoberfest, low-code, no-code, no-code-database, no-code-platform, postgresql, rest-api, restful-api, spreadsheet, sqlite, swagger
- **Top Files:** `.do/`, `.github/`, `.gitignore`, `.husky/`, `.npmrc`, `.run/`, `APIs.json`, `LICENSE.md`, `README.md`, `SECURITY.md`, `charts/`, `crowdin.yml`, `ct.yaml`, `docker-compose/`, `lerna.json`, `markdown/`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `renovate.json`, `scripts/`, `tsconfig.json`
- **Scripts:** `bootstrap, integrations:build, start:frontend, start:backend, prepare, preinstall, registerIntegrations, install:local-sdk`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
<h1 align="center" style="border-bottom: none">
    <div>
        <a style="color:#36f" href="https://www.nocodb.com">
            <img src="/packages/nc-gui/assets/img/brand/nocodb-full.png" height="80" />
            <br>
        </a>
        <br>
    </div>
</h1>

<p align="center">
NocoDB is the fastest and easiest way to build databases online.
</p>


<p align="center">
    <a href="http://www.nocodb.com"><b>Website</b></a> •
    <a href="https://discord.gg/c7GEYrvFtT"><b>Discord</b></a> •
    <a href="https://community.nocodb.com/"><b>Community</b></a> •
    <a href="https://twitter.com/nocodb"><b>Twitter</b></a> •
    <a href="https://www.reddit.com/r/NocoDB/"><b>Reddit</b></a> •
    <a href="https://docs.nocodb.com/"><b>Documentation</b></a>
</p>

![video avi](https://github.com/nocodb/nocodb/assets/86527202/e2fad786-f211-4dcb-9bd3-aaece83a6783)

<div align="center">

[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263434-75fe793d-42af-49e4-b964-d70920e41655.png">](markdown/readme/languages/chinese.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263474-787d71e7-3a87-42a8-92a8-be1d1f55413d.png">](markdown/readme/languages/french.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263531-fae58600-6616-4b43-95a0-5891019dd35d.png">](markdown/readme/languages/german.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263589-3dbeda9a-0d2e-4bbd-b1fc-691404bb74fb.png">](markdown/readme/languages/spanish.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263669-f567196a-d4e8-4143-a80a-93d3be32ba90.png">](markdown/readme/languages/portuguese.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263707-ba4e04a4-268a-4626-91b8-048e572fd9f6.png">](markdown/readme/languages/italian.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263770-38e3e79d-11d4-472e-ac27-ae0f17cf65c4.png">](markdown/readme/languages/japanese.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263822-28fce9de-915a-44dc-962d-7a61d340e91d.png">](markdown/readme/languages/korean.md)
[<img height="38" src="https://user-images.githubusercontent.com/61551451/135263888-151d4ad1-7084-4943-97c9-56f28cd40b80.png">](markdown/readme/languages/russian.md)
[<img height="38" alt="Bengali translation" src="">](markdown/readme/languages/bengali.md)

</div>

<p align="center"><a href="markdown/readme/languages/README.md"><b>See other languages »</b></a></p>

<img src="https://static.scarf.sh/a.png?x-pxid=c12a77cc-855e-4602-8a0f-614b2d0da56a" />

```
</details>
