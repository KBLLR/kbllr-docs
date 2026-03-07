---
title: "Common Workflows"
description: "Everyday tasks with Core-X"
---

### Chat via UI

1. Start services: `./launch-core-x.sh`
2. Open `http://localhost:5200`
3. Select "Chat" from the launcher app grid (or nav rail)
4. Launcher activates Chat profile (`/api/apps/activate`): ensures required services, unloads irrelevant lanes, prepares text lane
5. Messages route through gateway (`:8090`) → mlx-llm (`:8091`) via OpenResponses

### Disk Study via Launcher

1. Open launcher app grid
2. Select `Disk Study` (`core-x-disk study`)
3. Run study/plan/dry-run workflows inside Disk mode
4. No MLX service startup is required for this mode (local filesystem workflow)

### RAG Search via CLI

```bash
corex rag search "your query here"
# Requires: gateway (:8090) + mlx-rag (:8092)
```

### Video Analysis via corex-cli-v2

```bash
cd ~/core-x-kbllr_0/corex-cli-v2
source .venv/bin/activate
corex video analyze -i ~/path/to/video.mp4 -o ./output
# Requires: gateway (:8090), mlx-audio (:8093), mlx-vision (:8094)
```

### Run Data Pipelines

```bash
# All pipelines (requires gateway + RAG online)
python core-x/pipelines/run_all.py

# Local only (no RAG dependency)
python core-x/pipelines/run_all.py --local
```

### Validate Ecosystem Integrity

```bash
python core-x/scripts/validate-ecosystem.py   # schemas + config
python model-zoo/scripts/validate_registry.py  # model zoo
python scripts/generate-registries.py          # rebuild registries
```

### Isolated UI Development

```bash
cd ~/core-x-kbllr_0/core-x/ui
npm run dev   # starts on :5200, hot-reloads
# Gateway doesn't need to be running — UI handles offline services gracefully
```
