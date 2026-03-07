#!/usr/bin/env node
/**
 * docgen.mjs — Core-X documentation generator
 *
 * Reads PROJECT_GUIDE.md + config files from Core-X repo and generates
 * Starlight-compatible MDX pages in src/content/docs/.
 *
 * Usage:
 *   COREX_ROOT=~/core-x-kbllr_0 node scripts/docgen.mjs
 *
 * Generated pages are committed to the docs repo. CI verifies they're
 * up-to-date via `npm run verify:generated`.
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DOCS_ROOT = resolve(__dirname, "..");
const OUT_DIR = join(DOCS_ROOT, "src", "content", "docs");

// ── Resolve Core-X root ──────────────────────────────────────────────
const COREX_ROOT = process.env.COREX_ROOT
  ? resolve(process.env.COREX_ROOT)
  : resolve(DOCS_ROOT, "..", "core-x-kbllr_0");

function requireFile(path) {
  if (!existsSync(path)) {
    console.error(`FATAL: required file not found: ${path}`);
    console.error(`Set COREX_ROOT env var to the Core-X repo root`);
    process.exit(1);
  }
  return readFileSync(path, "utf-8");
}

// ── Read sources ─────────────────────────────────────────────────────
console.log(`docgen: COREX_ROOT = ${COREX_ROOT}`);

const guideRaw = requireFile(join(COREX_ROOT, "PROJECT_GUIDE.md"));
const manifestRaw = requireFile(
  join(COREX_ROOT, "core-x", "config", "services.manifest.json")
);
const ecosystemRaw = requireFile(
  join(COREX_ROOT, "core-x", "config", "ecosystem.config.yaml")
);

const manifest = JSON.parse(manifestRaw);

// ── Count truth-check values ─────────────────────────────────────────
function countFiles(dir, pattern, recursive = false) {
  if (!existsSync(dir)) return "N/A (dir missing)";
  try {
    const entries = readdirSync(dir, { recursive });
    if (pattern) return entries.filter((f) => pattern.test(String(f))).length;
    return entries.length;
  } catch {
    return "N/A (read error)";
  }
}

const schemaCount = countFiles(
  join(COREX_ROOT, "core-x", "schemas"),
  /\.json$/,
  true // recursive — matches `find core-x/schemas -name '*.json'`
);
const modeCount = countFiles(
  join(COREX_ROOT, "core-x", "ui", "src", "modes"),
  /\.tsx$/
);
const serviceCount = Object.keys(manifest.services).length;

// Museum count — best effort (separate repo)
let exhibitCount = "N/A";
const museumExhibitsDir = join(
  process.env.HOME || "/Users/davidcaballero",
  "kbllr-museum",
  "exhibits"
);
if (existsSync(museumExhibitsDir)) {
  try {
    exhibitCount = readdirSync(museumExhibitsDir).filter((d) =>
      existsSync(join(museumExhibitsDir, d, "exhibit.manifest.json"))
    ).length;
  } catch {
    exhibitCount = "N/A (read error)";
  }
}

console.log(`docgen: schemas=${schemaCount} modes=${modeCount} services=${serviceCount} exhibits=${exhibitCount}`);

// ── Parse PROJECT_GUIDE.md into sections ─────────────────────────────
function parseSections(md) {
  const sections = [];
  const lines = md.split("\n");
  let current = null;

  for (const line of lines) {
    const h2Match = line.match(/^## (.+)/);
    if (h2Match) {
      if (current) sections.push(current);
      current = { heading: h2Match[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map((s) => ({
    heading: s.heading,
    body: s.lines.join("\n").replace(/^---\s*$/gm, "").trim(),
  }));
}

const sections = parseSections(guideRaw);

function findSection(pattern) {
  return sections.find((s) => pattern.test(s.heading));
}

function sectionBody(pattern) {
  const s = findSection(pattern);
  return s ? s.body : "";
}

// ── Build services table from manifest ───────────────────────────────
function buildServicesTable() {
  const tierOrder = { core: 0, standard: 1, full: 2, infra: 3 };
  const entries = Object.entries(manifest.services).sort(
    ([, a], [, b]) => (tierOrder[a.tier] ?? 9) - (tierOrder[b.tier] ?? 9)
  );

  let table =
    "| Service | Port | Tier | Protocol | Health | Description |\n";
  table +=
    "|---------|------|------|----------|--------|-------------|\n";

  for (const [name, svc] of entries) {
    const protocol = svc.protocol || "HTTP";
    const health = svc.health_path
      ? `\`${svc.health_path}\``
      : "—";
    table += `| **${name}** | ${svc.port} | ${svc.tier} | ${protocol} | ${health} | ${svc.description} |\n`;
  }
  return table;
}

// ── Page definitions ─────────────────────────────────────────────────
// Each page: { slug, title, description, content }
// content is either extracted from guide sections or generated

const pages = [
  {
    slug: "index",
    title: "Core-X Documentation",
    description: "Local-first AI ecosystem for Apple Silicon",
    template: "hero",
    content: () => {
      const tldr = sectionBody(/^TL;DR$/);
      const whatIs = sectionBody(/^What is Core-X/);
      return `${whatIs}\n\n## Quick Facts\n\n${tldr}`;
    },
  },
  {
    slug: "quickstart",
    title: "Quickstart",
    description: "Get Core-X running in minutes",
    content: () => sectionBody(/^Quickstart/),
  },
  {
    slug: "architecture",
    title: "System Architecture",
    description: "How the pieces fit together",
    content: () => {
      const arch = sectionBody(/^Architecture at a Glance/);
      const repo = sectionBody(/^Repository Layout/);
      const config = sectionBody(/^Where Config Lives/);
      return `${arch}\n\n## Repository Layout\n\n${repo}\n\n## Where Config Lives\n\n${config}`;
    },
  },
  {
    slug: "services",
    title: "Services & Ports",
    description: "Service registry, tiers, and memory profiles",
    generated: true,
    content: () => {
      const tierBody = sectionBody(/^Ports & Services/);
      // Extract just the tier and memory tables from the guide
      const tierTableMatch = tierBody.match(
        /### Service Tiers[\s\S]*?(?=###|$)/
      );
      const memoryMatch = tierBody.match(
        /### Memory Profiles[\s\S]*?(?=###|$)/
      );

      return `:::note[Auto-generated]
This page is generated from \`core-x/config/services.manifest.json\` and \`core-x/config/ecosystem.config.yaml\`.
Run \`npm run docgen\` to regenerate.
:::

## Service Registry

**${serviceCount} services** registered in manifest v${manifest.version}.

${buildServicesTable()}

${tierTableMatch ? `## Service Tiers\n\n${tierTableMatch[0].replace("### Service Tiers", "").trim()}` : ""}

${memoryMatch ? `## Memory Profiles\n\n${memoryMatch[0].replace("### Memory Profiles", "").trim()}` : ""}
`;
    },
  },
  {
    slug: "protocols",
    title: "Protocols",
    description: "OpenResponses canonical protocol",
    content: () => {
      // Extract protocol info from the guide (it's spread across sections)
      return `The canonical LLM protocol for Core-X is **OpenResponses** (\`POST /v1/responses\`) — not \`/v1/chat/completions\`.

## Why OpenResponses?

Every LLM-capable service speaks \`POST /v1/responses\` with SSE streaming. The legacy \`/v1/chat/completions\` endpoint has been removed from the codebase.

### Key Properties

- **Streaming**: Server-Sent Events (SSE) for real-time token delivery
- **Unified**: Same protocol for gateway, mlx-llm, and mlx-rag
- **A2A**: Agent-to-Agent communication uses the event bus (\`:8085\`) over SSE

### Request Flow

\`\`\`
Client → POST /v1/responses → Gateway (:8090) → mlx-llm (:8091)
                                              → mlx-rag  (:8092)
                                              → [other services]
         ← SSE stream ←
\`\`\`

### Event Bus (A2A)

The event bus at \`:8085\` provides SSE pub/sub for agent-to-agent communication. Services publish events and subscribe to channels for real-time coordination.

\`\`\`bash
# Health check
curl http://localhost:8085/health

# Start standalone
python core-x/scripts/run_event_bus.py --host 127.0.0.1 --port 8085
\`\`\`
`;
    },
  },
  {
    slug: "ui",
    title: "Unified UI",
    description: "React + Three.js adaptive interface",
    content: () => {
      const ui = sectionBody(/^Unified UI$/);
      const health = sectionBody(/^Health Dashboard/);
      return `${ui}\n\n## Health Dashboard\n\n${health}`;
    },
  },
  {
    slug: "cli",
    title: "CLI Usage",
    description: "corex CLI, corex-cli-v2, and corex-disk-study",
    content: () => sectionBody(/^CLI.*Usage/),
  },
  {
    slug: "workflows",
    title: "Common Workflows",
    description: "Everyday tasks with Core-X",
    content: () => sectionBody(/^Common Workflows$/),
  },
  {
    slug: "data-pipelines",
    title: "Data & Pipelines",
    description: "Pipeline orchestrator, data flow, and scripts",
    content: () => sectionBody(/^Data \+ Pipelines/),
  },
  {
    slug: "spacebot",
    title: "Spacebot Orchestrator",
    description: "Spacebot as MCP client, Studio and Stories surfaces",
    content: () => sectionBody(/^Spacebot/),
  },
  {
    slug: "mcp-servers",
    title: "MCP Servers",
    description: "Narrative MCP and Stories MCP server reference",
    content: () => sectionBody(/^MCP Servers$/),
  },
  {
    slug: "media-stack",
    title: "Media Stack",
    description: "Shared media runtime, video presets, and pipeline split",
    content: () => sectionBody(/^Media Stack$/),
  },
  {
    slug: "museum",
    title: "Museum",
    description: "Activate and use the kbllr-museum exhibit gallery",
    content: () => sectionBody(/^Museum/),
  },
  {
    slug: "anthology",
    title: "Anthology",
    description: "Documentation archive and working library",
    content: () => sectionBody(/^Anthology/),
  },
  {
    slug: "disk-study",
    title: "Disk Study",
    description: "Safe macOS disk analysis and cleanup planning",
    content: () => {
      // Disk study is inside CLI section — extract it
      const cliBody = sectionBody(/^CLI.*Usage/);
      const diskMatch = cliBody.match(
        /### corex-disk-study[\s\S]*?(?=###|$)/
      );
      return diskMatch
        ? `${diskMatch[0].replace("### corex-disk-study", "").trim()}\n\n## Safety Gates\n\n- **SAFE-only targets**: Only analyzes directories the OS marks as safe to clean\n- **Trash-only deletes**: Files go to macOS Trash, never \`rm -rf\`\n- **Gated confirmation**: Interactive prompts before any destructive action\n- **Dry-run default**: \`disk apply\` requires explicit \`--no-dry-run\` to execute\n- **Snapshot history**: Every study is saved; compare over time with \`disk snapshots\``
        : "See the [CLI page](/cli/) for corex-disk-study quickstart.";
    },
  },
  {
    slug: "api-reference",
    title: "API Reference",
    description: "OpenAPI specs and rendered reference",
    content: () => {
      return `:::caution[Work in Progress]
The API reference is under construction. The pipeline is documented below.
:::

## Strategy

Core-X services expose REST APIs. The plan is:

1. **One OpenAPI spec per service** — lives in \`openapi/{service}.yaml\` in the docs repo
2. **Rendered via Redoc** — embedded as an iframe or Starlight component
3. **Validated in CI** — \`openapi-lint\` runs on every PR

## Current Status

| Service | Spec Status | Rendered |
|---------|------------|----------|
| gateway (:8090) | Planned | — |
| mlx-llm (:8091) | Planned | — |
| mlx-rag (:8092) | Planned | — |
| event-bus (:8085) | Planned | — |

## Pipeline

\`\`\`bash
# When specs exist:
npx @redocly/cli lint openapi/*.yaml
npx @redocly/cli build-docs openapi/gateway.yaml -o public/api/gateway.html
\`\`\`

## Contributing a Spec

1. Create \`openapi/{service}.yaml\` following OpenAPI 3.1
2. Run \`npx @redocly/cli lint openapi/{service}.yaml\`
3. Add a Redoc build step to \`scripts/docgen.mjs\`
4. PR to kbllr-docs
`;
    },
  },
  {
    slug: "truth-check",
    title: "Truth-Check",
    description: "Computed ecosystem counts and verification commands",
    generated: true,
    content: () => {
      return `:::note[Auto-generated]
This page is generated by \`npm run docgen\`. Values are computed from the Core-X repo at generation time.
:::

## Computed Counts

| Metric | Computed Value | Verification Command |
|--------|---------------|---------------------|
| JSON schemas | **${schemaCount}** | \`find core-x/schemas -name '*.json' \\| wc -l\` |
| UI modes | **${modeCount}** | \`ls core-x/ui/src/modes/ \\| wc -l\` |
| Services in manifest | **${serviceCount}** | \`python3 -c "import json; d=json.load(open('core-x/config/services.manifest.json')); print(len(d['services']))"\` |
| Museum exhibits | **${exhibitCount}** | \`find ~/kbllr-museum/exhibits -maxdepth 2 -name exhibit.manifest.json \\| wc -l\` |

## Last Generated

\`${new Date().toISOString()}\`

## How It Works

The \`docgen.mjs\` script reads the Core-X directory and counts files matching known patterns. If a directory is missing (e.g., museum not cloned), the value shows "N/A".

These counts should match claims in PROJECT_GUIDE.md. If they don't, either the guide is stale or the source files changed.

## Manual Verification

Run these in the Core-X repo root:

\`\`\`bash
# Schema count
find core-x/schemas -name '*.json' | wc -l

# Mode count
ls core-x/ui/src/modes/ | wc -l

# Exhibit count (requires kbllr-museum cloned)
find ~/kbllr-museum/exhibits -maxdepth 2 -name exhibit.manifest.json | wc -l

# Service count
python3 -c "import json; d=json.load(open('core-x/config/services.manifest.json')); print(len(d['services']))"

# Tracked dirs
git ls-tree --name-only HEAD
\`\`\`
`;
    },
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    description: "Common issues and fixes",
    content: () => sectionBody(/^Troubleshooting$/),
  },
  {
    slug: "changelog",
    title: "Changelog",
    description: "Latest changes and roadmap",
    content: () => {
      const latest = sectionBody(/^Latest Changes$/);
      const roadmap = sectionBody(/^Roadmap/);
      return `${latest}\n\n## Roadmap\n\n${roadmap}`;
    },
  },
  {
    slug: "cheat-sheet",
    title: "Command Cheat-Sheet",
    description: "Every Core-X command in one place",
    content: () => sectionBody(/^Appendix/),
  },
];

// ── Write pages ──────────────────────────────────────────────────────
mkdirSync(OUT_DIR, { recursive: true });

let written = 0;
for (const page of pages) {
  const content = page.content();
  const genTag = page.generated
    ? `\n# Auto-generated — do not edit manually\n# Source: npm run docgen\n`
    : "";

  const frontmatter = `---
title: "${page.title}"
description: "${page.description}"${genTag}
---`;

  const body = `${frontmatter}\n\n${content}\n`;
  const outPath = join(OUT_DIR, `${page.slug}.md`);

  writeFileSync(outPath, body, "utf-8");
  written++;
  console.log(`  wrote ${page.slug}.md${page.generated ? " [GENERATED]" : ""}`);
}

console.log(`\ndocgen: ${written} pages written to ${OUT_DIR}`);
console.log("docgen: done ✓");
