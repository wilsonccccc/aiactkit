#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const VERSION = "0.2.0";
const SITE_URL = "https://aiactkit.mayleaf.dev";
const PRO_URL = "https://aiactkit.mayleaf.dev/pro";
const MCP_URL = "https://aiactkit.mayleaf.dev/api/mcp";
const KR_ENFORCEMENT_ISO = "2027-01-22T00:00:00+09:00";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
  ".venv",
  "venv",
  "__pycache__",
  ".turbo",
  ".vercel",
  "vendor",
  "target",
  ".cache",
  ".pytest_cache",
]);

const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rb",
  ".java",
  ".cs",
  ".php",
  ".html",
  ".vue",
  ".svelte",
]);

const DOC_EXTENSIONS = new Set([".md", ".mdx", ".txt", ".rst", ".csv", ".json", ".yaml", ".yml"]);

const MAX_FILES = 4000;
const MAX_FILE_BYTES = 512 * 1024;

const SDK_RULES = [
  {
    id: "openai",
    label: "OpenAI SDK",
    category: "llm",
    depNames: ["openai"],
    codePattern: /\b(?:from\s+["']openai(?:\/[^"']*)?["']|require\(["']openai["']\)|from\s+openai\s+import|import\s+openai\b)/,
  },
  {
    id: "anthropic",
    label: "Anthropic Claude SDK",
    category: "llm",
    depNames: ["@anthropic-ai/sdk", "anthropic"],
    codePattern: /\b(?:from\s+["']@anthropic-ai\/sdk["']|require\(["']@anthropic-ai\/sdk["']\)|from\s+anthropic\s+import|import\s+anthropic\b)/,
  },
  {
    id: "google-genai",
    label: "Google Gemini SDK",
    category: "llm",
    depNames: ["@google/genai", "@google/generative-ai", "google-genai", "google-generativeai"],
    codePattern: /\b(?:from\s+["']@google\/(?:genai|generative-ai)["']|from\s+google\s+import\s+genai|import\s+google\.generativeai\b)/,
  },
  {
    id: "vercel-ai",
    label: "Vercel AI SDK",
    category: "llm",
    depNames: ["ai", "@ai-sdk/openai", "@ai-sdk/anthropic", "@ai-sdk/google"],
    codePattern: /\b(?:from\s+["'](?:ai|ai\/react|@ai-sdk\/[a-z0-9-]+)["']|require\(["']ai["']\))/,
  },
  {
    id: "langchain",
    label: "LangChain",
    category: "agent",
    depNames: ["langchain", "@langchain/core", "@langchain/openai", "@langchain/anthropic", "langchain-core", "langchain-openai"],
    codePattern: /\b(?:from\s+["'](?:langchain|@langchain\/[^"']+)["']|from\s+langchain(?:_[a-z]+)?\s+import|import\s+langchain\b)/,
  },
  {
    id: "llamaindex",
    label: "LlamaIndex",
    category: "agent",
    depNames: ["llamaindex", "llama-index", "llama-index-core"],
    codePattern: /\b(?:from\s+["']llamaindex["']|from\s+llama_index(?:\.[a-z0-9_]+)?\s+import|import\s+llama_index\b)/,
  },
  {
    id: "ollama",
    label: "Ollama",
    category: "llm",
    depNames: ["ollama"],
    codePattern: /\b(?:from\s+["']ollama["']|require\(["']ollama["']\)|import\s+ollama\b|from\s+ollama\s+import)/,
  },
  {
    id: "replicate",
    label: "Replicate (Media/GenAI)",
    category: "media",
    depNames: ["replicate"],
    codePattern: /\b(?:from\s+["']replicate["']|require\(["']replicate["']\)|import\s+replicate\b|from\s+replicate\s+import)/,
  },
  {
    id: "elevenlabs",
    label: "ElevenLabs (Voice Synthesis)",
    category: "media",
    depNames: ["elevenlabs", "@elevenlabs/elevenlabs-js"],
    codePattern: /\b(?:from\s+["'](?:elevenlabs|@elevenlabs\/[^"']+)["']|import\s+elevenlabs\b|from\s+elevenlabs\s+import)/,
  },
  {
    id: "mcp-sdk",
    label: "Model Context Protocol SDK",
    category: "agent",
    depNames: ["@modelcontextprotocol/sdk", "mcp"],
    codePattern: /\b(?:from\s+["']@modelcontextprotocol\/sdk(?:\/[^"']*)?["']|from\s+mcp(?:\.[a-z0-9_]+)?\s+import)/,
  },
  {
    id: "diffusers",
    label: "Hugging Face Diffusers",
    category: "media",
    depNames: ["diffusers"],
    codePattern: /\b(?:from\s+diffusers\s+import|import\s+diffusers\b)/,
  },
  {
    id: "transformers",
    label: "Hugging Face Transformers",
    category: "llm",
    depNames: ["transformers", "@huggingface/transformers", "@huggingface/inference"],
    codePattern: /\b(?:from\s+transformers\s+import|import\s+transformers\b|from\s+["']@huggingface\/(?:transformers|inference)["'])/,
  },
  {
    id: "bedrock-mistral-cohere",
    label: "Bedrock / Mistral / Cohere / Groq",
    category: "llm",
    depNames: ["@aws-sdk/client-bedrock-runtime", "@mistralai/mistralai", "mistralai", "cohere-ai", "cohere", "groq-sdk", "litellm"],
    codePattern: /\b(?:@aws-sdk\/client-bedrock-runtime|@mistralai\/mistralai|from\s+["'](?:cohere-ai|groq-sdk)["']|import\s+(?:mistralai|cohere|litellm)\b)/,
  },
];

const SIGNAL_DEFINITIONS = [
  {
    id: "prior_disclosure_ui",
    weight: 25,
    citation: "EU Art. 50(1) · KR Art. 31(1)",
    title: "Prior User AI Disclosure Notice / UI Marker",
    remediation: "Render a clear prior AI notice banner (e.g. AiDisclosureBanner or data-ai-compliance) above chat/generative UIs.",
    contentPattern: /(?:data-ai-act-disclosure|data-ai-compliance|AiDisclosureBanner|AI\s+Transparency\s+Notice|AI\s+사전\s*고지|인공지능기본법\s*제31조|EU\s+AI\s+Act\s+Art\.?\s*50|generated\s+by\s+artificial\s+intelligence|interacting\s+with\s+an\s+AI)/i,
  },
  {
    id: "provenance_metadata",
    weight: 20,
    citation: "EU Art. 50(2),(4) · KR Art. 31(2)",
    title: "Machine-Readable Output Metadata / C2PA / Watermark",
    remediation: "Attach X-AI-Generated HTTP headers or C2PA/IPTC provenance metadata to AI-generated text, image, audio, or video outputs.",
    contentPattern: /(?:X-AI-Generated|X-AI-Act-Disclosure|c2pa-node|c2pa\.actions|trainedAlgorithmicMedia|ai_watermark|synthetic_content_watermark|digitalSourceType)/i,
  },
  {
    id: "disclosure_policy_docs",
    weight: 15,
    citation: "EU Art. 50 · KR Art. 31",
    title: "AI Disclosure / Policy Documentation",
    remediation: "Add an AI_DISCLOSURE.md or ToS/Privacy AI addendum documenting model usage, non-training terms, and user notice language.",
    filenamePattern: /(?:ai[-_]?disclosure|ai[-_]?policy|ai[-_]?transparency|tos[-_]?privacy[-_]?ai)/i,
  },
  {
    id: "inventory_and_risk_docs",
    weight: 12,
    citation: "EU Annex IV · KR Art. 33–34",
    title: "AI System Inventory / Model Card / Risk Assessment",
    remediation: "Maintain ai-system-inventory.csv, model-card.md, or Annex IV technical documentation for enterprise reviews and High-Impact screening.",
    filenamePattern: /(?:ai[-_]?system[-_]?inventory|model[-_]?card|annex[-_]?iv|risk[-_]?assessment|ai[-_]?governance|high[-_]?impact)/i,
  },
  {
    id: "ci_compliance_guardrail",
    weight: 8,
    citation: "EU Art. 4 & 72 · Continuous CI",
    title: "Automated CI/CD AI Compliance Guardrail",
    remediation: "Add uses: mayleaf/aiactkit@v0.2.0 to .github/workflows/ to prevent shipping unlabeled AI SDK calls.",
    workflowPattern: /(?:mayleaf\/aiactkit|ai-disclosure-check|aiactkit)/i,
  },
];

function getKoreaDaysRemaining(now = new Date()) {
  const target = new Date(KR_ENFORCEMENT_ISO).getTime();
  return Math.max(0, Math.ceil((target - now.getTime()) / (1000 * 60 * 60 * 24)));
}

function gradeForScore(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 65) return "C";
  if (score >= 45) return "D";
  return "F";
}

function parseArgs(argv) {
  const opts = {
    dir: ".",
    markdown: false,
    json: false,
    sample: false,
    githubSummary: false,
    jurisdiction: "EU+KR",
    minScore: null,
    help: false,
    version: false,
  };

  for (const arg of argv) {
    if (arg === "--markdown" || arg === "--md") opts.markdown = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--sample") opts.sample = true;
    else if (arg === "--github-summary") opts.githubSummary = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--version" || arg === "-v") opts.version = true;
    else if (arg.startsWith("--jurisdiction=")) {
      const val = arg.slice("--jurisdiction=".length).trim().toUpperCase();
      if (val === "EU" || val === "KR" || val === "EU+KR") opts.jurisdiction = val;
    } else if (arg.startsWith("--min-score=")) {
      const parsed = Number.parseInt(arg.slice("--min-score=".length), 10);
      if (Number.isFinite(parsed)) opts.minScore = Math.max(0, Math.min(100, parsed));
    } else if (!arg.startsWith("-")) {
      opts.dir = arg;
    }
  }
  return opts;
}

function printHelp() {
  console.log(`AIActKit CLI v${VERSION} — EU AI Act Art. 50 & Korea AI Basic Act Art. 31 Repo Scanner

Usage:
  aiactkit [directory] [options]
  npx -y github:mayleaf/aiactkit [directory] [options]

Options:
  --sample                  Run built-in demo scan of a sample AI SaaS repo
  --markdown, --md          Output Markdown report suitable for PR comments
  --json                    Output machine-readable JSON for CI pipelines
  --jurisdiction=EU+KR      Jurisdiction badge label: EU+KR (default), EU, or KR
  --min-score=<0-100>       Exit with code 1 if readiness score is below threshold
  --github-summary          Write Markdown to $GITHUB_STEP_SUMMARY & $GITHUB_OUTPUT
  -v, --version             Show CLI version
  -h, --help                Show this help text

Web Classifier, Remote MCP Server & $39 Pro Evidence Kit:
  Web: ${SITE_URL}
  MCP: ${MCP_URL}
  Pro: ${PRO_URL}
`);
}

function walkFiles(rootDir) {
  const results = [];
  const stack = [rootDir];

  while (stack.length > 0 && results.length < MAX_FILES) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (results.length >= MAX_FILES) break;
      if (entry.isSymbolicLink()) continue;

      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          stack.push(fullPath);
        }
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  }

  return results;
}

function safeReadText(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size > MAX_FILE_BYTES) return null;
    const buf = fs.readFileSync(filePath);
    if (buf.includes(0)) return null; // skip binary files
    return buf.toString("utf8");
  } catch {
    return null;
  }
}

function buildSampleReport(jurisdiction) {
  const krDays = getKoreaDaysRemaining();
  const detectedSdks = [
    { id: "openai", label: "OpenAI SDK", category: "llm", evidence: ["package.json", "src/lib/chat.ts"] },
    { id: "anthropic", label: "Anthropic Claude SDK", category: "llm", evidence: ["package.json", "src/lib/summarize.ts"] },
    { id: "vercel-ai", label: "Vercel AI SDK", category: "llm", evidence: ["package.json", "src/app/api/chat/route.ts"] },
    { id: "replicate", label: "Replicate (Media/GenAI)", category: "media", evidence: ["src/lib/avatar-gen.ts"] },
  ];

  const signals = [
    {
      id: "prior_disclosure_ui",
      passed: true,
      weight: 25,
      citation: "EU Art. 50(1) · KR Art. 31(1)",
      title: "Prior User AI Disclosure Notice / UI Marker",
      evidence: ["src/components/ChatHeader.tsx"],
      remediation: SIGNAL_DEFINITIONS[0].remediation,
    },
    {
      id: "provenance_metadata",
      passed: false,
      weight: 20,
      citation: "EU Art. 50(2),(4) · KR Art. 31(2)",
      title: "Machine-Readable Output Metadata / C2PA / Watermark",
      evidence: [],
      remediation: SIGNAL_DEFINITIONS[1].remediation,
    },
    {
      id: "disclosure_policy_docs",
      passed: false,
      weight: 15,
      citation: "EU Art. 50 · KR Art. 31",
      title: "AI Disclosure / Policy Documentation",
      evidence: [],
      remediation: SIGNAL_DEFINITIONS[2].remediation,
    },
    {
      id: "inventory_and_risk_docs",
      passed: false,
      weight: 12,
      citation: "EU Annex IV · KR Art. 33–34",
      title: "AI System Inventory / Model Card / Risk Assessment",
      evidence: [],
      remediation: SIGNAL_DEFINITIONS[3].remediation,
    },
    {
      id: "ci_compliance_guardrail",
      passed: false,
      weight: 8,
      citation: "EU Art. 4 & 72 · Continuous CI",
      title: "Automated CI/CD AI Compliance Guardrail",
      evidence: [],
      remediation: SIGNAL_DEFINITIONS[4].remediation,
    },
  ];

  const score = 40; // 20 base + 25 disclosure_ui - 5 media synthesis missing metadata
  const badgeUrl = `${SITE_URL}/api/badge?score=${score}&jurisdiction=${encodeURIComponent(jurisdiction)}`;
  return {
    mode: "sample",
    targetDir: "sample-ai-saas-app",
    filesScanned: 42,
    jurisdiction,
    krDaysRemaining: krDays,
    aiDetected: true,
    mediaSynthesisDetected: true,
    detectedSdks,
    signals,
    score,
    grade: gradeForScore(score),
    badgeUrl,
    badgeMarkdown: `[![AIActKit Compliance Readiness](${badgeUrl})](${SITE_URL})`,
    proKitUrl: PRO_URL,
  };
}

function scanDirectory(targetDir, jurisdiction) {
  const absDir = path.resolve(targetDir);
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    throw new Error(`Target directory does not exist: ${absDir}`);
  }

  const files = walkFiles(absDir);
  const sdkHits = new Map();
  const signalHits = new Map(SIGNAL_DEFINITIONS.map((s) => [s.id, []]));

  const addSdkHit = (rule, relPath) => {
    if (!sdkHits.has(rule.id)) {
      sdkHits.set(rule.id, {
        id: rule.id,
        label: rule.label,
        category: rule.category,
        evidence: [],
      });
    }
    const entry = sdkHits.get(rule.id);
    if (entry.evidence.length < 5 && !entry.evidence.includes(relPath)) {
      entry.evidence.push(relPath);
    }
  };

  const addSignalHit = (signalId, relPath) => {
    const arr = signalHits.get(signalId);
    if (arr && arr.length < 5 && !arr.includes(relPath)) {
      arr.push(relPath);
    }
  };

  for (const fullPath of files) {
    const relPath = path.relative(absDir, fullPath).replace(/\\/g, "/");
    const baseName = path.basename(fullPath);
    const ext = path.extname(fullPath).toLowerCase();

    // Check doc filename signals
    for (const sig of SIGNAL_DEFINITIONS) {
      if (sig.filenamePattern && sig.filenamePattern.test(relPath)) {
        addSignalHit(sig.id, relPath);
      }
    }

    // Check package.json dependencies
    if (baseName === "package.json") {
      const raw = safeReadText(fullPath);
      if (raw) {
        try {
          const pkg = JSON.parse(raw);
          const allDeps = {
            ...(pkg.dependencies || {}),
            ...(pkg.devDependencies || {}),
            ...(pkg.peerDependencies || {}),
          };
          const depKeys = Object.keys(allDeps);
          for (const rule of SDK_RULES) {
            if (rule.depNames.some((dep) => depKeys.includes(dep))) {
              addSdkHit(rule, relPath);
            }
          }
        } catch {
          // ignore malformed package.json
        }
      }
      continue;
    }

    // Check Python dependency manifests
    if (baseName === "requirements.txt" || baseName === "pyproject.toml" || baseName === "Pipfile") {
      const raw = safeReadText(fullPath);
      if (raw) {
        const lower = raw.toLowerCase();
        for (const rule of SDK_RULES) {
          for (const dep of rule.depNames) {
            const escaped = dep.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (new RegExp(`(^|["'\\s,])${escaped}([\\s=<>!~"'\\[]|$)`, "m").test(lower)) {
              addSdkHit(rule, relPath);
              break;
            }
          }
        }
      }
      continue;
    }

    // Check GitHub workflows for CI compliance guardrail
    if (relPath.startsWith(".github/workflows/") && (ext === ".yml" || ext === ".yaml")) {
      const raw = safeReadText(fullPath);
      if (raw) {
        const ciSig = SIGNAL_DEFINITIONS.find((s) => s.id === "ci_compliance_guardrail");
        if (ciSig && ciSig.workflowPattern.test(raw)) {
          addSignalHit(ciSig.id, relPath);
        }
      }
      continue;
    }

    if (!CODE_EXTENSIONS.has(ext) && !DOC_EXTENSIONS.has(ext)) continue;

    const raw = safeReadText(fullPath);
    if (!raw) continue;

    if (CODE_EXTENSIONS.has(ext)) {
      for (const rule of SDK_RULES) {
        if (rule.codePattern.test(raw)) {
          addSdkHit(rule, relPath);
        }
      }
    }

    for (const sig of SIGNAL_DEFINITIONS) {
      if (sig.contentPattern && sig.contentPattern.test(raw)) {
        addSignalHit(sig.id, relPath);
      }
    }
  }

  const detectedSdks = Array.from(sdkHits.values());
  const aiDetected = detectedSdks.length > 0;
  const mediaSynthesisDetected = detectedSdks.some((s) => s.category === "media");

  const signals = SIGNAL_DEFINITIONS.map((sig) => {
    const evidence = signalHits.get(sig.id) || [];
    return {
      id: sig.id,
      passed: evidence.length > 0,
      weight: sig.weight,
      citation: sig.citation,
      title: sig.title,
      evidence,
      remediation: sig.remediation,
    };
  });

  let score = 100;
  if (aiDetected) {
    score = 20;
    for (const s of signals) {
      if (s.passed) score += s.weight;
    }
    const hasMetadata = signals.find((s) => s.id === "provenance_metadata")?.passed;
    if (mediaSynthesisDetected && !hasMetadata) {
      score -= 5;
    }
    score = Math.max(0, Math.min(100, score));
  }

  const badgeUrl = `${SITE_URL}/api/badge?score=${score}&jurisdiction=${encodeURIComponent(jurisdiction)}`;
  return {
    mode: "scan",
    targetDir: absDir,
    filesScanned: files.length,
    jurisdiction,
    krDaysRemaining: getKoreaDaysRemaining(),
    aiDetected,
    mediaSynthesisDetected,
    detectedSdks,
    signals,
    score,
    grade: gradeForScore(score),
    badgeUrl,
    badgeMarkdown: `[![AIActKit Compliance Readiness](${badgeUrl})](${SITE_URL})`,
    proKitUrl: PRO_URL,
  };
}

function renderMarkdown(report) {
  const dDay =
    report.krDaysRemaining > 0
      ? `D-${report.krDaysRemaining} (Jan 22, 2027)`
      : "ACTIVE (Jan 22, 2027)";

  const lines = [
    `## AIActKit Compliance Readiness Audit`,
    `${report.badgeMarkdown}`,
    ``,
    `- **Target:** \`${report.targetDir}\` (${report.filesScanned} files scanned${report.mode === "sample" ? " · sample mode" : ""})`,
    `- **Readiness Score:** **${report.score}/100** (Grade **${report.grade}**) · Jurisdiction: \`${report.jurisdiction}\``,
    `- **Deadlines:** EU AI Act Art. 50 **ACTIVE** (since Aug 2, 2026) · Korea AI Basic Act Art. 31/34 **${dDay}**`,
    `- **AI/LLM SDKs Detected:** ${report.aiDetected ? report.detectedSdks.map((s) => `\`${s.id}\``).join(", ") : "None detected"}`,
    ``,
    `### EU Art. 50 & Korea Art. 31 Signal Checklist`,
    `| Status | Citation | Control | Evidence |`,
    `| :---: | :--- | :--- | :--- |`,
  ];

  for (const s of report.signals) {
    const icon = s.passed ? "✅" : report.aiDetected ? "❌" : "➖";
    const ev = s.evidence.length > 0 ? s.evidence.slice(0, 2).map((f) => `\`${f}\``).join(", ") : "_Missing_";
    lines.push(`| ${icon} | ${s.citation} | ${s.title} | ${ev} |`);
  }

  const missing = report.signals.filter((s) => !s.passed);
  if (report.aiDetected && missing.length > 0) {
    lines.push(``, `### Recommended Remediation`);
    for (const m of missing) {
      lines.push(`- **[${m.citation}] ${m.title}:** ${m.remediation}`);
    }
  }

  lines.push(
    ``,
    `### README Compliance Badge`,
    `\`\`\`markdown`,
    report.badgeMarkdown,
    `\`\`\``,
    ``,
    `> **Need all 8 production EU/KR compliance files today?** Get the [$39 AIActKit Pro Compliance & Evidence Kit](${report.proKitUrl}) (EN+KO ToS/Privacy addenda, React/HTML banners, C2PA/HTTP headers, Annex IV tech docs, AI Inventory CSV, Enterprise 30 Q&As, and GitHub Action).`
  );

  return lines.join("\n");
}

function renderTerminal(report) {
  const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
  const c = {
    reset: useColor ? "\x1b[0m" : "",
    bold: useColor ? "\x1b[1m" : "",
    dim: useColor ? "\x1b[2m" : "",
    cyan: useColor ? "\x1b[36m" : "",
    green: useColor ? "\x1b[32m" : "",
    yellow: useColor ? "\x1b[33m" : "",
    red: useColor ? "\x1b[31m" : "",
  };

  const scoreColor =
    report.score >= 80 ? c.green : report.score >= 50 ? c.yellow : c.red;
  const dDay =
    report.krDaysRemaining > 0
      ? `D-${report.krDaysRemaining} to Jan 22, 2027`
      : "ACTIVE (Jan 22, 2027)";

  const lines = [
    ``,
    `${c.bold}${c.cyan}AIActKit v${VERSION}${c.reset} ${c.dim}— EU AI Act Art. 50 & Korea AI Basic Act Art. 31 Scanner${c.reset}`,
    `${c.dim}Target:${c.reset} ${report.targetDir} (${report.filesScanned} files${report.mode === "sample" ? ", --sample demo" : ""})`,
    `${c.dim}Deadlines:${c.reset} EU Art. 50 ACTIVE (Aug 2026) | Korea Art. 31/34 ${dDay}`,
    ``,
    `${c.bold}Readiness Score:${c.reset} ${scoreColor}${c.bold}${report.score}/100 (Grade ${report.grade})${c.reset} [${report.jurisdiction}]`,
    ``,
    `${c.bold}Detected AI / LLM SDKs (${report.detectedSdks.length}):${c.reset}`,
  ];

  if (!report.aiDetected) {
    lines.push(`  ${c.green}✓${c.reset} No AI/LLM SDK imports or dependencies detected.`);
  } else {
    for (const sdk of report.detectedSdks) {
      lines.push(
        `  ${c.cyan}•${c.reset} ${c.bold}${sdk.label}${c.reset} ${c.dim}(${sdk.evidence.join(", ")})${c.reset}`
      );
    }
  }

  lines.push(``, `${c.bold}EU Art. 50 + Korea Art. 31 Compliance Controls:${c.reset}`);
  for (const sig of report.signals) {
    const icon = sig.passed
      ? `${c.green}PASS${c.reset}`
      : report.aiDetected
        ? `${c.red}MISS${c.reset}`
        : `${c.dim}N/A ${c.reset}`;
    const detail =
      sig.evidence.length > 0
        ? `${c.dim}(${sig.evidence.slice(0, 2).join(", ")})${c.reset}`
        : report.aiDetected
          ? `${c.dim}— ${sig.remediation}${c.reset}`
          : "";
    lines.push(`  [${icon}] ${c.bold}${sig.title}${c.reset} ${c.dim}[${sig.citation}]${c.reset}`);
    if (detail) lines.push(`         ${detail}`);
  }

  lines.push(
    ``,
    `${c.bold}README Badge Markdown:${c.reset}`,
    `  ${report.badgeMarkdown}`,
    ``,
    `${c.bold}${c.cyan}Ship all 8 EU/KR compliance deliverables in one afternoon ($39 one-time):${c.reset}`,
    `  ${report.proKitUrl}`,
    `  ${c.dim}Interactive EN/KO web classifier:${c.reset} ${SITE_URL}`,
    ``
  );

  return lines.join("\n");
}

function writeGithubOutputs(report, markdown) {
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, "utf8");
  }
  if (process.env.GITHUB_OUTPUT) {
    const missingControls = report.signals
      .filter((s) => !s.passed)
      .map((s) => s.id)
      .join(",");
    const outLines = [
      `score=${report.score}`,
      `grade=${report.grade}`,
      `ai_detected=${report.aiDetected}`,
      `sdk_count=${report.detectedSdks.length}`,
      `badge_url=${report.badgeUrl}`,
      `badge_markdown=${report.badgeMarkdown}`,
      `missing_controls=${missingControls}`,
    ].join("\n");
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${outLines}\n`, "utf8");
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (opts.version) {
    console.log(VERSION);
    process.exit(0);
  }

  let report;
  try {
    report = opts.sample
      ? buildSampleReport(opts.jurisdiction)
      : scanDirectory(opts.dir, opts.jurisdiction);
  } catch (err) {
    console.error(`aiactkit error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const markdown = renderMarkdown(report);
  if (opts.githubSummary) {
    writeGithubOutputs(report, markdown);
  }

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else if (opts.markdown) {
    console.log(markdown);
  } else {
    console.log(renderTerminal(report));
  }

  if (opts.minScore !== null && report.score < opts.minScore) {
    console.error(
      `aiactkit: readiness score ${report.score}/100 is below --min-score=${opts.minScore}`
    );
    process.exit(1);
  }
}

main();
