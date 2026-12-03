---
paths:
  - "**/*"
---

# Project Rules

DevTools targets macOS 15+ on Apple Silicon. The app uses a Tauri 2 Rust
backend and a React/TypeScript frontend with shadcn/ui and Base UI. The OS
provides WebKit.

## Build and checks

~~~bash
cd frontend
bun install --frozen-lockfile
bun run tauri:dev
bun run tauri:build

cd ..
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --workspace --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked --workspace
~~~

A local release build creates a macOS app bundle. Public distribution uses the
shared Xcode Archive scheme and App Store Connect for TestFlight or Mac App
Store release; GitHub Releases do not carry app installers.

## Architecture

- src-tauri/src/: Tauri commands, bridge validation, native file/database
  services, and app data persistence.
- src-tauri/core/: Rust processing shared by the native operations, with no
  dependency on Tauri.
- frontend/src/app/, features/, and shared/: React shell, tools, shared UI,
  typed bridge contract, and Effect helpers.
- frontend/src/platform/tauri/: the sole frontend/native transport.
- tests/fixtures/: shared test data for the bridge contract and native operations.

Keep native operations typed in frontend/src/shared/bridge/types.ts and
validate them in Rust. Keep user data writes bounded and atomic, preserve
existing data on updates and retries, and never store database passwords.

## Dependencies

Rust dependencies are pinned by src-tauri/Cargo.lock; frontend dependencies
are pinned by frontend/bun.lock.

The project supports macOS only. Do not report Windows, Linux, or Intel macOS
as supported without an explicit support-scope change and verification.
