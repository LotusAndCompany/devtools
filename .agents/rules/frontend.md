---
paths:
  - "frontend/src/**/*"
  - "frontend/vite.config.ts"
  - "frontend/tsconfig*.json"
  - "frontend/components.json"
---

# Frontend Architecture

- Follow docs/development/ui-development.md for shadcn CLI, component
  composition, layout, styling, and feedback patterns.
- Keep startup, shell composition, navigation, and the tool registry in
  src/app/.
- Keep each screen and its private components, hooks, styles, and tests in
  src/features/<feature>/.
- Put reusable UI, contract types, and Effect helpers in src/shared/ only
  when multiple features use them.
- Reuse components from src/shared/components/ui/ and
  src/shared/components/ before adding or recreating primitives.
- Keep UI components on the configured Base UI API; do not assume Radix
  props such as asChild.
- Use src/platform/tauri/ as the only native transport.
- Preserve the dependency direction: app -> features/platform -> shared;
  features must not import other features.
- Export feature APIs through index.ts; avoid cross-feature implementation
  imports.
- Keep tool label, icon, native ID, component, and lifetime policy in
  src/app/tool-registry.ts.
- Use Tailwind utilities and semantic theme tokens. For selectors shared
  within a feature, keep the rules in its styles.ts, scope them with the
  data-page value, and register them in src/app/styles.ts.
- Use shared layout classes from src/shared/styles/components.ts and semantic
  theme tokens from src/shared/styles/tokens.ts. The Vite build embeds styles
  in the HTML entry. Keep source and output free of standalone CSS files.
- Keep bridge operations typed through the shared contract and use the shared
  Effect runner for asynchronous UI operations.
- Run bun run lint, bun run format:check, bun run --bun typecheck,
  bun run test, and bun run --bun build from frontend/ after frontend changes.
  Vitest runs on Node.js 26.
- Keep frontend imports and shadcn output paths rooted at @/.
