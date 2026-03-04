# OpenAPI Specs

This directory will hold OpenAPI 3.1 specs for Core-X services.

## Strategy

- **One spec per service**: `gateway.yaml`, `mlx-llm.yaml`, etc.
- **Rendered via Redoc**: built to `public/api/{service}.html` during docgen
- **Validated in CI**: `npx @redocly/cli lint openapi/*.yaml`

## Pipeline (when specs exist)

```bash
# Lint all specs
npx @redocly/cli lint openapi/*.yaml

# Build rendered HTML
npx @redocly/cli build-docs openapi/gateway.yaml -o public/api/gateway.html

# Bundle for distribution
npx @redocly/cli bundle openapi/gateway.yaml -o dist/api/gateway.yaml
```

## Status

| Service | Spec | Status |
|---------|------|--------|
| gateway (:8090) | `gateway.yaml` | Planned |
| mlx-llm (:8091) | `mlx-llm.yaml` | Planned |
| mlx-rag (:8092) | `mlx-rag.yaml` | Planned |
| event-bus (:8085) | `event-bus.yaml` | Planned |

## Contributing

1. Create `{service}.yaml` following OpenAPI 3.1
2. Validate: `npx @redocly/cli lint openapi/{service}.yaml`
3. Add build step to `scripts/docgen.mjs`
4. Submit PR
