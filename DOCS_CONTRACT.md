# DOCS_CONTRACT.md — kbllr-docs

> This contract defines how Core-X documentation stays in sync.
> Both Core-X and kbllr-docs repos carry a copy.

## Source-of-Truth Files

These Core-X files drive the docs site. When they change, docs must regenerate.

| File / Directory | What It Feeds |
|---|---|
| `PROJECT_GUIDE.md` | All content pages (overview, quickstart, architecture, UI, CLI, etc.) |
| `core-x/config/services.manifest.json` | **services.mdx** — port table, service count |
| `core-x/config/ecosystem.config.yaml` | **services.mdx** — tier definitions, memory profiles |
| `core-x/schemas/*.json` | **truth-check.mdx** — schema count |
| `core-x/ui/src/modes/*.tsx` | **truth-check.mdx** — mode count |
| `core-x/config/mcp-servers.json` | **mcp-servers.md**, **spacebot.md** — MCP tool registry |
| `AGENTS.md` | Future: agent navigation page |

## Change Rules

### When you change Core-X files:

1. **PROJECT_GUIDE.md** changed → docs site content updates automatically via `docs-sync.yml`
2. **services.manifest.json** changed → services page regenerates (new ports, tiers, descriptions)
3. **ecosystem.config.yaml** changed → tier/memory tables regenerate
4. **Schemas added/removed** → truth-check count updates
5. **UI modes added/removed** → truth-check count updates

### When you change docs repo files:

1. **astro.config.mjs** → sidebar structure, site metadata
2. **scripts/docgen.mjs** → page generation logic (run `npm run docgen` after)
3. **src/styles/custom.css** → visual theme
4. **openapi/*.yaml** → API reference (when specs exist)

## Agent Pre-Merge Checklist

Before merging any PR that touches source-of-truth files:

- [ ] Run `npm run docgen` in kbllr-docs (with COREX_ROOT set)
- [ ] Run `npm run verify:generated` — must exit 0
- [ ] Run `npm run build` — must succeed
- [ ] Commit any changed generated pages

## Commands

```bash
# Generate docs from Core-X sources
COREX_ROOT=~/core-x-kbllr_0 npm run docgen

# Verify generated docs are up-to-date (CI uses this)
npm run verify:generated

# Full CI pipeline locally
npm run ci

# Dev server
npm run dev
```

## Generated vs Hand-Crafted

| Page | Source |
|------|--------|
| services.md | **GENERATED** from services.manifest.json |
| truth-check.md | **GENERATED** from file counts |
| All other .md | **GENERATED** from PROJECT_GUIDE.md sections |
| astro.config.mjs | Hand-maintained (sidebar, site config) |
| scripts/docgen.mjs | Hand-maintained (generation logic) |
| openapi/*.yaml | Hand-maintained (when specs exist) |

## CI Workflows

| Workflow | Repo | Trigger | What It Does |
|----------|------|---------|-------------|
| `ci.yml` | kbllr-docs | PR / push to main | docgen → drift check → build |
| `docs-sync.yml` | core-x | push to main (paths) + nightly | checkout both → docgen → commit + push to docs |
