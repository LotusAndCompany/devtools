---
paths:
  - "src-tauri/target/**"
  - "frontend/node_modules/**"
  - "frontend/dist/**"
  - "src-tauri/gen/schemas/**"
  - "docs-site/dist/**"
---

# Generated Files Rules

- Do not edit Cargo, Vite, Tauri, or generated app bundle outputs directly.
- Do not commit normal outputs from src-tauri/target/, frontend/node_modules/,
  frontend/dist/, src-tauri/gen/schemas/, or docs-site/dist/.
- Cargo and Bun lockfiles are source-controlled inputs; update them through
  their package managers when dependencies change.
- Treat src-tauri/Cargo.lock and frontend/bun.lock as dependency evidence
  during license review.
