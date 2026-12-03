---
paths:
  - "src-tauri/**"
  - "frontend/src/**"
  - "tests/fixtures/**"
---

# Testing Rules

- Rust tests live with the host in src-tauri/src/ and with the core in
  src-tauri/core/src/. Run both with
  cargo test --manifest-path src-tauri/Cargo.toml --locked --workspace.
- Frontend tests live beside the React feature or bridge code and use Vitest
  with Testing Library. Run them from frontend/ with bun run test and Node.js 26 on PATH.
- Use tests/fixtures/ for shared test data. Never include real credentials or
  user data in fixtures.
- Keep bridge contract parity checks between the TypeScript contract and Rust
  operation registry.
- Exercise persistence changes with fresh and existing data. Cover invalid
  input, partial failure, retry, and preservation of saved data.
