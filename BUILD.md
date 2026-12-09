# Build Instructions

[日本語版](docs/ja/BUILD.md)

## Requirements

- macOS 15.0 or later on Apple Silicon (arm64)
- Xcode Command Line Tools
- Rust 1.100.0 with rustfmt and clippy
- Bun 1.3.14

The native host is Tauri 2 with Rust. macOS provides WebKit. The Tauri CLI is installed with the frontend dependencies.

## Development

~~~bash
git clone https://github.com/LotusAndCompany/petal.git
cd petal/frontend
bun install --frozen-lockfile
bun run tauri:dev
~~~

## Build a local macOS app bundle

~~~bash
cd frontend
bun run tauri:build
~~~

This creates a local `Petal.app` bundle. To prepare a build for TestFlight
or the Mac App Store, use the shared Xcode Archive scheme and upload it through
App Store Connect as described in [macos/README.md](macos/README.md). The local
bundle build does not upload or publish an app.

## Browser build

From the repository root, install the Rust Wasm target and the CLI version
locked in `src-tauri/Cargo.lock`.

~~~bash
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --locked --version 0.2.130
cd frontend
bun install --frozen-lockfile
bun run wasm:build
bun run wasm:preview
~~~

Open the local URL printed by Vite. The static output is in
`frontend/dist-web/`. Use `bun run wasm:dev` to develop with Vite and rerun it
after editing Rust. File operations use the browser's picker and downloads.
The Database tool opens local SQLite files up to 64 MiB. SQL edits stay in
browser memory until you export a copy. Use a self-contained, checkpointed
file for databases that use WAL. MySQL and PostgreSQL connections require
the macOS app. The browser HTTP client requires the destination to allow CORS.

## Tests and checks

From the repository root:

~~~bash
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --workspace --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked --workspace
~~~

From `frontend/` with Node.js 26 available on `PATH` for Vitest:

~~~bash
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run --bun typecheck
bun run test
bun run --bun build
~~~

Pull request CI checks the Rust core and the frontend on Ubuntu. For Release
Please PRs targeting `main` and on manual dispatch, GitHub Actions verifies
the release versions, checks the Tauri host, and builds the app bundle on macOS.
