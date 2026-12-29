# PCL — Antigravity MCP Configuration Template (No Secrets)

> **Security notice:** Do **not** commit real API keys, PATs, or database passwords to this repository. Copy only approved entries into your machine-local `~/.gemini/config/mcp_config.json` (or install official Antigravity plugins via the Plugins Manager).

## Already Present in This Environment (Audit Snapshot)
- **Global `mcp_config.json` entries:** `dart-mcp-server`, `firebase-mcp-server`, `StitchMCP` *(action recommended: replace hardcoded header key with an env var / rotate key)*, `adobe-mcp-studio`.
- **Installed relevant plugins:** `context7`, `flutter` (`dart-mcp-server`), `postman`, `figma`, `firebase`, `android-cli-plugin`, `coderabbit` *(sign-in pending)*, `sentry`, `railway`, `cloudflare`, `vercel-plugin`, `supabase` *(sign-in pending; hosting TBD)*.

## Optional Manual Entries (Add Only When Approved & Needed)

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "github-mcp-server"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_PERSONAL_ACCESS_TOKEN}"
      }
    },
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp"]
    }
  }
}
```

### PostgreSQL MCP (Defer Until Phase 2 DB Provisioned)
- **Do NOT use `@modelcontextprotocol/server-postgres`** — archived upstream with known read-only bypass issues.
- **Evaluate `crystaldba/postgres-mcp` (Postgres MCP Pro)** in restricted read-only mode using a **dedicated PostgreSQL role with `SELECT` privileges only** (`DATABASE_URL` injected via env var, never superuser creds).
- Require explicit product-owner approval before any DDL/migration or write-capable DB MCP access.

### Docker MCP
- **Do NOT enable unrestricted Docker MCP** (daemon socket access is near-root). Defer until Phase 2/12 if strictly needed and sandboxed.

### Filesystem & Git MCP
- Antigravity natively provides workspace-scoped file tools and shell `git` execution; standalone Filesystem/Git MCP servers are only needed if using an external client without native tools. If added, scope Filesystem strictly to the `PCL` repository root.
