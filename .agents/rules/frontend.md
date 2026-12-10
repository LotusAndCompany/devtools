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
- Put layout and state styles in Tailwind utility classes on the affected
  JSX. Reuse shared components and classes from src/shared/layout-classes.ts.
- Keep the Tailwind entry and theme values in src/index.css. Use shared
  typography rules for generated Markdown HTML.
- Keep bridge operations typed through the shared contract and use the shared
  Effect runner for asynchronous UI operations.
- Run bun run lint, bun run format:check, bun run --bun typecheck,
  bun run test, and bun run --bun build from frontend/ after frontend changes.
  Vitest runs on Node.js 26.
- Use @/ for imports between directories under frontend/src/. Same-directory
  imports and re-exports may use ./, including feature index.ts files.
- Keep shadcn output paths rooted at @/. Shared assets outside frontend/src/
  may be imported by relative path.
