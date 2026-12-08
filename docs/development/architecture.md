# Architecture

Petal is a macOS desktop application built from a Tauri 2 host, a Rust
backend, and a React/TypeScript frontend. macOS provides WebKit through Tauri.

## Components

| Area | Implementation |
|---|---|
| Window, commands, file dialogs | Tauri 2 |
| Core feature processing | Rust in `src-tauri/core/` |
| Native integration and persistence | Rust in `src-tauri/src/` |
| Screens and navigation | React/TypeScript in `frontend/src/` |
| UI primitives and styling | shadcn/ui on Base UI, Tailwind CSS v4, shared CSS tokens |
| UI localization | English and Japanese text in the React source |
| Packaging | Tauri `.app` bundle archived with Xcode for App Store Connect |

The React application starts in `frontend/src/main.tsx`. Shell composition,
navigation, and tool registration live under `frontend/src/app/`. Feature
screens are under `frontend/src/features/`; shared UI and bridge contracts
are under `frontend/src/shared/`. The only native transport is
`frontend/src/platform/tauri/`.

The shadcn CLI configuration is in `frontend/components.json`. Shared UI
primitives live in `frontend/src/shared/components/ui/`; app-specific reusable
components live in `frontend/src/shared/components/`. JSX uses Tailwind
utilities with shared class groups in `frontend/src/shared/layout-classes.ts`
and theme values in `frontend/src/index.css`. See the
[UI development guide](ui-development.md) for component, layout, CLI, and
styling conventions.

Rust command registration and application setup are in
`src-tauri/src/lib.rs`. The host calls the `petal-core` crate for text and
data conversion, timestamps, regular expressions, Markdown, QR codes, image
processing, command generation, and HTTP requests.
The shared contract parity check compares the TypeScript operation contract
with the Rust registry. See the [Tauri native bridge](native-bridge.md) for
the request and event lifecycle.

## Data and security

Tauri commands validate typed inputs and return structured results. The
application CSP limits the webview to bundled assets, Tauri IPC, and the
specific local or data sources used by the UI. The frontend does not get an
arbitrary shell command or general filesystem bridge.

Tauri's app config directory holds `settings.json`, `regex-settings.json`,
and `database-history.json`. User phrase templates live under `content/` in
the app data directory. Both directories resolve to the same Application
Support folder for a given build. See
[App data locations](../getting-started/installation.md#app-data-locations) for
the paths used by the sandboxed distribution and local builds.

## Build and distribution

Use `bun run tauri:dev` for development and `bun run tauri:build` to create a
local macOS app bundle. Pull request CI checks the Rust core and frontend on
Ubuntu. For Release Please PRs targeting `main` and on manual dispatch, GitHub
Actions verifies the release versions, checks the Tauri host, and builds the
app bundle on macOS. Public releases go through the shared Xcode Archive scheme
and App Store Connect, with TestFlight for beta testing and App Review before
App Store release. The app has no in-app updater; users install updates through
the Mac App Store.
