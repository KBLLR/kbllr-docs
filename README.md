# kbllr-docs

Documentation site for the Core-X ecosystem, published at **docs.kbllr.com**.

Built with [Astro](https://astro.build) + [Starlight](https://starlight.astro.build).

## Quick Start

```bash
npm install
COREX_ROOT=~/core-x-kbllr_0 npm run docgen
npm run dev
```

## Scripts

| Command | What It Does |
|---------|-------------|
| `npm run dev` | Start dev server (localhost:4321) |
| `npm run build` | Production build → `dist/` |
| `npm run docgen` | Generate pages from Core-X sources |
| `npm run verify:generated` | Fail if generated pages are stale |
| `npm run check` | Astro type checking |
| `npm run ci` | Full CI pipeline (docgen → check → build) |

## Architecture

```
Core-X repo                    kbllr-docs repo               Cloudflare Pages
┌──────────────┐  docs-sync   ┌─────────────────┐  git push  ┌──────────────┐
│ PROJECT_GUIDE │──workflow──▶│ docgen.mjs       │──────────▶│ astro build  │
│ configs/      │             │ src/content/docs/│            │ → dist/      │
│ schemas/      │             │                  │            │ docs.kbllr.com│
└──────────────┘              └─────────────────┘            └──────────────┘
```

## DOCS_CONTRACT

See [DOCS_CONTRACT.md](./DOCS_CONTRACT.md) for the full sync contract.

## Cloudflare Setup

See [CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md) for deployment instructions.
