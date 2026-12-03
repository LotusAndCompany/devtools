# Testing Guide

## Rust

Rust tests live in `src-tauri/src/` and `src-tauri/core/src/`. Run the
workspace checks from the repository root:

~~~sh
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --workspace --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked --workspace
~~~

To test just the Rust processing without building Tauri, run
`cargo test --manifest-path src-tauri/Cargo.toml --locked -p devtools-core`.

## Frontend

Vitest tests live beside the React feature or bridge code. Run these commands
from `frontend/` with Node.js 26 available on `PATH` for Vitest:

~~~sh
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run --bun typecheck
bun run test
bun run --bun build
~~~

The bridge contract parity test checks the shared TypeScript operations against
the Rust command registry. Keep shared test fixtures in `tests/fixtures/`
and use synthetic data.

## Persistence

Test with both a fresh profile and existing data. Cover invalid input,
interrupted writes, retries, backup restoration, and preservation of saved data.
Before release, follow the [archive and release checks](../../macos/README.md#before-uploading-an-archive).
