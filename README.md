# AIActKit CLI & GitHub Action

[![AIActKit Compliance Readiness](https://aiactkit-two.vercel.app/api/badge?score=85&jurisdiction=EU%2BKR)](https://aiactkit-two.vercel.app)

Zero-dependency Node.js CLI & composite GitHub Action to scan your repository for AI/LLM/GenAI SDKs and measure **EU AI Act Article 50** (active since Aug 2, 2026) and **South Korea AI Basic Act Article 31** (grace period ending Jan 22, 2027) compliance readiness.

- **100% local & zero dependencies** — runs directly on Node.js 18+; nothing leaves your machine.
- **Detects JS/TS & Python AI stacks** — `openai`, `@anthropic-ai/sdk`, `@google/genai`, `@google/generative-ai`, Vercel `ai`, `langchain`, `llamaindex`, `ollama`, `replicate`, `elevenlabs`, `@modelcontextprotocol/sdk`, `diffusers`, `transformers`, Bedrock/Mistral/Cohere/Groq.
- **Audits 5 concrete compliance signals** — prior AI user disclosure banners, machine-readable provenance (`X-AI-Generated` / C2PA / watermarking), AI disclosure policy docs, AI system inventory / model cards / Annex IV docs, and CI compliance guardrails.
- **Generates live SVG README badges & PR audit tables** — ready for pull requests, legal reviews, and enterprise RFPs.

---

## Quick Start (Zero Install)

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
        uses: mayleaf/aiactkit@v0.1.0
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
[![AIActKit Compliance Readiness](https://aiactkit-two.vercel.app/api/badge?score=85&jurisdiction=EU%2BKR)](https://aiactkit-two.vercel.app)
```

Supported query parameters on `/api/badge`:
- `?score=85&jurisdiction=EU%2BKR` — green (`>= 80`), amber (`50–79`), red (`< 50`)
- `?tier=limited&kr=art31` — tier-based EU + Korea status badge

---

## Web Classifier & $39 Pro Evidence Kit

- **Interactive Bilingual Risk Classifier (EN / KO):** https://aiactkit-two.vercel.app (Korean: https://aiactkit-two.vercel.app/ko)
- **$39 Pro Compliance & Evidence Kit (8 ready-to-ship files):** https://aiactkit-two.vercel.app/pro
  1. Bilingual EN + KO Terms of Service & Privacy Policy AI Addendum
  2. Typed React/Next.js `AiDisclosureBanner.tsx` component
  3. Vanilla HTML/CSS drop-in disclosure widget
  4. TypeScript HTTP `X-AI-Generated` & C2PA JSON-LD provenance helper
  5. EU Annex IV & Korea High-Impact AI Technical Documentation template
  6. Importable AI System Inventory Register (`ai-system-inventory.csv`)
  7. Enterprise Customer AI Security & Compliance 30 Q&A Pack
  8. GitHub Actions CI Guardrail (`ai-disclosure-check.yml`)

---

## Related Open-Source AI Governance & FinOps Tools

- **[TokenCut](https://github.com/mayleaf/tokencut)** — Zero-dependency CLI to estimate & cut LLM API bills across 22 models (OpenAI, Anthropic, Gemini, DeepSeek, xAI, Mistral).
- **[MCPCheck](https://github.com/mayleaf/mcpcheck)** — Zero-dependency CLI & GitHub Action to audit `mcp.json` for hardcoded secrets, unpinned `npx` supply-chain risks, and hidden LLM context-token bloat.

---

## Disclaimer

AIActKit provides operational engineering readiness diagnostics and compliance templates — not formal legal representation or legal advice.

## License

MIT © Mayleaf Studio
