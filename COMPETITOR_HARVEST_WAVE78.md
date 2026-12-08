# GitHub Competitive Harvesting Dossier

> Generated: 2026-12-08T22:17:45.628Z | Repos inspected: 2

| Repo | Stars | Lang | License | Last Push |
| :--- | :---: | :--- | :--- | :--- |
| [vercel/ai](https://github.com/vercel/ai) | 28449 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | 92655 | TypeScript | `NOASSERTION` (REVIEW_REQUIRED) | 2026-12-08 |

## vercel/ai
- **URL:** https://github.com/vercel/ai
- **Description:** The AI Toolkit for TypeScript. From the creators of Next.js, the AI SDK is a free open-source library for building AI-powered applications and agents 
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Topics:** anthropic, artificial-intelligence, gemini, generative-ai, generative-ui, javascript, language-model, llm, nextjs, openai, react, svelte, typescript, vercel, vue
- **Top Files:** `.agents/`, `.changeset/`, `.claude/`, `.codex/`, `.cursor/`, `.github/`, `.gitignore`, `.husky/`, `.kodiak.toml`, `.npmrc`, `.oxfmtrc.jsonc`, `.oxlintrc.json`, `.vercel.approvers`, `.vscode/`, `AGENTS.md`, `CHANGELOG.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `apps/`, `architecture/`, `assets/`, `content/`, `contributing/`, `examples/`, `package.json`, `packages/`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `skills/`, `socket.yaml`, `tools/`, `turbo.json`
- **Scripts:** `build, build:examples, build:packages, benchmark:memory, changeset, clean, dev, prepare, type-check, lint:types, publint, test, test:bundlers, test:tarballs, test:update`
- **Dependencies (0):** ``

<details><summary>README Excerpt</summary>

```markdown
packages/ai/README.md

```
</details>

## modelcontextprotocol/servers
- **URL:** https://github.com/modelcontextprotocol/servers
- **Description:** Model Context Protocol Reference Servers
- **License:** `NOASSERTION` — REVIEW_REQUIRED
- **Top Files:** `.changeset/`, `.claude/`, `.gitattributes`, `.github/`, `.gitignore`, `.mcp.json`, `.npmrc`, `.prettierignore`, `ADDITIONAL.md`, `AGENTS.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `RELEASING.md`, `SECURITY.md`, `docs/`, `eslint.config.js`, `package-lock.json`, `package.json`, `scripts/`, `src/`, `tsconfig.json`
- **Scripts:** `build, watch, publish-all, link-all, changeset, version-packages, verify:skills, verify:skills:cli, skills:eval, test:scripts, validate, validate:guards, format, format:root, format:check`
- **Dependencies (4):** `@modelcontextprotocol/server-everything, @modelcontextprotocol/server-filesystem, @modelcontextprotocol/server-memory, @modelcontextprotocol/server-sequential-thinking`

<details><summary>README Excerpt</summary>

```markdown
# Model Context Protocol servers

This repository is a collection of *reference implementations* for the [Model Context Protocol](https://modelcontextprotocol.io/) (MCP), as well as references to community-built servers and additional resources.

> [!IMPORTANT]
> If you are looking for a list of MCP servers, you can browse published servers on [the MCP Registry](https://registry.modelcontextprotocol.io/). The repository served by this README is dedicated to housing just the small number of reference servers maintained by the MCP steering group.

> [!WARNING]
> The servers in this repository are intended as **reference implementations** to demonstrate MCP features and SDK usage. They are meant to serve as educational examples for developers building their own MCP servers, not as production-ready solutions. Developers should evaluate their own security requirements and implement appropriate safeguards based on their specific threat model and use case.

The servers in this repository showcase the versatility and extensibility of MCP, demonstrating how it can be used to give Large Language Models (LLMs) secure, controlled access to tools and data sources.
Typically, each MCP server is implemented with an MCP SDK:

- [C# MCP SDK](https://github.com/modelcontextprotocol/csharp-sdk)
- [Go MCP SDK](https://github.com/modelcontextprotocol/go-sdk)
- [Java MCP SDK](https://github.com/modelcontextprotocol/java-sdk)
- [Kotlin MCP SDK](https://github.com/modelcontextprotocol/kotlin-sdk)
- [PHP MCP SDK](https://github.com/modelcontextprotocol/php-sdk)
- [Python MCP SDK](https://github.com/modelcontextprotocol/python-sdk)
- [Ruby MCP SDK](https://github.com/modelcontextprotocol/ruby-sdk)
- [Rust MCP SDK](https://github.com/modelcontextprotocol/rust-sdk)
- [Swift MCP SDK](https://github.com/modelcontextprotocol/swift-sdk)
- [TypeScript MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk)

## 🌟 Reference Servers

These servers aim to demonstrate MCP features and the official SDKs.

- **[Everything](src/everything)** - Reference / test server with prompts, resources, and tools.
- **[Fetch](src/fetch)** - Web content fetching and conversion for efficient LLM usage.
- **[Filesystem](src/filesystem)** - Secure file operations with configurable access controls.
- **[Git](src/git)** - Tools to read, search, and manipulate Git repositories.
- **[Memory](src/memory)** - Knowledge graph-based persistent memory system.
- **[Sequential Thinking](src/sequentialthinking)** - Dynamic and reflective problem-solving through thought sequences.
- **[Time](src/time)** - Time and timezone conversion capabilities.

### Archived

The following reference servers are now archived and can be found at [servers-archived](https://github.com/modelcontextprotocol/servers-archived).

- **[AWS KB Retrieval](https://github.com/modelcontextprotocol/servers-archived/tree/main/src/aws-kb-retrieval-server)** - Retrieval from AWS Knowledge Base using Bedrock Agent Runtime.
- **[Brave Search](https://github.com/modelcontextprotocol/servers-archived/tree/main/src/brave-search)** - Web and local search using Brave's Search API. Has been replaced by the [official server](https://github.com/brave/brave-search-mcp-server) ([`@brave/brave-search-mcp-server`](https://www.npmjs.com/package/@brave/brave-search-mcp-server)).
- **[EverArt](https://github.com/modelcontextprotocol/servers-archived/tree/main/src/everart)** - AI image generation using various models.
- **[GitHub](https://github.com/modelcontextprotocol/servers-archived/tree/main/src/github)** - Repository management, file operations, and GitHub API integration.
- **[GitLab](https://github.com/modelcontextprotocol/servers-archived/tree/main/src/gitlab)** - GitLab API, enabling project management.
```
</details>
