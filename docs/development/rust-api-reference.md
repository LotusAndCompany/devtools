# Rust API Reference

Generate the Rust API reference locally when you need to inspect Rust types
or follow the implementation. For the request and event contract used by the
frontend, see the [Tauri native bridge guide](native-bridge.md).

## Generate and open

Set up the app toolchain using the [build instructions](../../BUILD.md).
From the repository root, build the frontend assets and open the Rust
library reference:

```sh
(cd frontend && bun install --frozen-lockfile && bun run --bun build:tauri)
cargo doc --locked --no-deps --lib --manifest-path src-tauri/Cargo.toml --open
```

Add `--document-private-items` to include internal functions and types.
For example, search for `start_operation`, then select **Source** on the
function page to read its implementation.
