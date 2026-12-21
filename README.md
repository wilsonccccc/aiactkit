# AIActKit — Remote MCP Server, CLI & GitHub Action

[![AIActKit Compliance Readiness](https://aiactkit.mayleaf.dev/api/badge?score=85&jurisdiction=EU%2BKR)](https://aiactkit.mayleaf.dev)

Zero-install **Remote Streamable HTTP MCP Server** (`https://aiactkit.mayleaf.dev/api/mcp`), zero-dependency Node.js CLI, and composite GitHub Action to classify AI systems and audit repositories for **EU AI Act Article 50** (active since Aug 2, 2026) and **South Korea AI Basic Act Article 31 / High-Impact AI** (grace period ending Jan 22, 2027).

- **Zero-install Remote MCP Server** — connect Claude, Cursor, Windsurf, or any MCP client directly to `https://aiactkit.mayleaf.dev/api/mcp` (`dev.mayleaf/aiactkit`).
- **100% local CLI & zero dependencies** — runs directly on Node.js 18+; nothing leaves your machine.
- **Detects JS/TS & Python AI stacks** — `openai`, `@anthropic-ai/sdk`, `@google/genai`, `@google/generative-ai`, Vercel `ai`, `langchain`, `llamaindex`, `ollama`, `replicate`, `elevenlabs`, `@modelcontextprotocol/sdk`, `diffusers`, `transformers`, Bedrock/Mistral/Cohere/Groq.
- **Audits 5 concrete compliance signals** — prior AI user disclosure banners, machine-readable provenance (`X-AI-Generated` / C2PA / watermarking), AI disclosure policy docs, AI system inventory / model cards / Annex IV docs, and CI compliance guardrails.
- **Generates live SVG README badges & PR audit tables** — ready for pull requests, legal reviews, and enterprise RFPs.

---

## Zero-Install Remote MCP Server (Streamable HTTP)

Connect AIActKit directly to any MCP-compatible agent or IDE with zero local installation:

- **Endpoint URL:** `https://aiactkit.mayleaf.dev/api/mcp`
- **Transport:** Streamable HTTP (JSON-RPC 2.0, MCP protocol `2025-03-26`)
- **Official MCP Registry ID:** `dev.mayleaf/aiactkit`

### Exposed MCP Tools

| Tool | Purpose |
| :--- | :--- |
| `classify_ai_compliance` | Classifies an AI use case under EU AI Act (Art. 5 / Art. 6 Annex III / Art. 50) & Korea AI Basic Act 2027 (Art. 31 / High-Impact AI), estimates statutory penalty exposure (turnover-aware), and lists mandatory obligations. |
| `get_ai_disclosure_notice` | Generates ready-to-use EN / KO EU AI Act Art. 50 & Korea AI Basic Act Art. 31 disclosure copy, HTTP `X-AI-Generated` headers, and a drop-in HTML banner. |

### Client Configuration (`mcp.json`)

```json
{
  "mcpServers": {
    "aiactkit": {
      "type": "streamable-http",
      "url": "https://aiactkit.mayleaf.dev/api/mcp"
    }
  }
}
```

Or add via Claude Code CLI:

```bash
claude mcp add --transport http aiactkit https://aiactkit.mayleaf.dev/api/mcp
```

---

## Quick Start CLI (Zero Install)

```bash
# Try the built-in demo scan immediately
npx -y github:mayleaf/aiactkit --sample

# Scan your current repository
npx -y github:mayleaf/aiactkit .

# Output a Markdown PR / Legal Audit Checklist Table
npx -y github:mayleaf/aiactkit . --markdown

# Output JSON for CI pipelines & enforce a minimum readiness score
npx -y github:mayleaf/aiactkit . --json --min-score=70
```

---

## GitHub Action (Zero-Install CI Guardrail)

Add `.github/workflows/aiactkit.yml` to audit every pull request and publish a compliance summary directly in GitHub Actions Job Summary:

```yaml
name: AIActKit Compliance Check

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  ai-compliance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Scan EU Art. 50 & Korea Art. 31 Readiness
        uses: mayleaf/aiactkit@v0.2.0
        with:
          path: "."
          jurisdiction: "EU+KR"
          # Optional: fail CI if readiness score drops below 70
          # min-score: "70"
```

---

## Live Dynamic README Badge

Embed your compliance readiness badge in your repository README:

```markdown
[![AIActKit Compliance Readiness](https://aiactkit.mayleaf.dev/api/badge?score=85&jurisdiction=EU%2BKR)](https://aiactkit.mayleaf.dev)
```

Supported query parameters on `/api/badge`:
- `?score=85&jurisdiction=EU%2BKR` — green (`>= 80`), amber (`50–79`), red (`< 50`)
- `?tier=limited&kr=art31` — tier-based EU + Korea status badge

---

## Web Classifier & $39 Pro Evidence Kit

- **Interactive Bilingual Risk Classifier (EN / KO):** https://aiactkit.mayleaf.dev (Korean: https://aiactkit.mayleaf.dev/ko)
- **$39 Pro Compliance & Evidence Kit (8 ready-to-ship files):** https://aiactkit.mayleaf.dev/pro
  1. Bilingual EN + KO Terms of Service & Privacy Policy AI Addendum
  2. Typed React/Next.js `AiDisclosureBanner.tsx` component
  3. Vanilla HTML/CSS drop-in disclosure widget
  4. TypeScript HTTP `X-AI-Generated` & C2PA JSON-LD provenance helper
  5. EU Annex IV & Korea High-Impact AI Technical Documentation template
  6. Importable AI System Inventory Register (`ai-system-inventory.csv`)
  7. Enterprise Customer AI Security & Compliance 30 Q&A Pack
  8. GitHub Actions CI Guardrail (`ai-disclosure-check.yml`)

---

## Mayleaf AI Production Suite

| Tool | Focus | Web App | Remote MCP |
| :--- | :--- | :--- | :--- |
| **TokenCut** | LLM API Cost Calculator & FinOps Optimizer | https://tokencut.mayleaf.dev | `https://tokencut.mayleaf.dev/api/mcp` |
| **MCPCheck** | MCP Security, Supply-Chain & Token-Bloat Auditor | https://mcpcheck.mayleaf.dev | `https://mcpcheck.mayleaf.dev/api/mcp` |
| **AIActKit** | EU AI Act Art. 50 & Korea AI Basic Act 2027 Classifier | https://aiactkit.mayleaf.dev | `https://aiactkit.mayleaf.dev/api/mcp` |
| **LLMsReady** | `llms.txt` & AI Search (GEO) Readiness Auditor | https://llmsready.mayleaf.dev | `https://llmsready.mayleaf.dev/api/mcp` |

---

## Disclaimer

AIActKit provides operational engineering readiness diagnostics and compliance templates — not formal legal representation or legal advice.

## License

MIT © Mayleaf Studio
