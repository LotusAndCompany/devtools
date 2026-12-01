# DevTools Documentation

Browse the [documentation website](https://LotusAndCompany.github.io/devtools/).

## Getting started

- [Installation](getting-started/installation.md) — install, update, back up,
  recover, and uninstall the macOS app.
- [Quick Start](getting-started/quick-start.md) — launch the app and open the
  tools.
- [Build instructions](../BUILD.md) — set up development and run checks.

## User guide

- [Overview](user-guide/overview.md)
- [QR code generation](user-guide/qr-code-generation.md)
- [Image processing](user-guide/image-processing.md)
- [Data conversion](user-guide/data-conversion.md)
- [API testing](user-guide/api-testing.md)
- [Markdown preview](user-guide/markdown-preview.md)
- [Command generation](user-guide/command-execution.md)
- [Phrase generation](user-guide/phrase-generation.md)
- [Database management](user-guide/database-management.md)
- [Regular expression tester](user-guide/regex-tester.md)
- [Timestamp conversion](user-guide/timestamp-conversion.md)
- [Diff comparison](user-guide/diff-tool.md)

## Development

- [Architecture](development/architecture.md)
- [Tauri native bridge](development/native-bridge.md)
- [Coding standards](development/coding-standards.md)
- [UI development](development/ui-development.md)
- [Adding a tool](development/adding-new-tools.md)
- [Testing](development/testing-guide.md)
- [Localization](development/localization.md)
- [Icons](development/icon-assets.md)
- [Design files](development/design-files.md)
- [AI agent harness](development/ai-agent-harness.md)

## Migration

- [Migration history and milestones](migration/README.md)
- [M6 completion report](migration/completion-report.md)

## Troubleshooting

- [Common issues](troubleshooting/common-issues.md)
- [FAQ](troubleshooting/faq.md)

## Documentation builds

Run `bun install --frozen-lockfile` and `bun run dev` from `docs-site/` with
Node.js 26 and Bun 1.3.14. Astro serves the site under `/devtools/`.
To try full-text search locally, run `bun run build` followed by
`bun run preview`.

The site reads guides from the `getting-started`, `user-guide`, `development`,
and `troubleshooting` directories at build time. Edit the Markdown files in
those directories when updating a guide.

To generate a local Rust API reference, build the frontend assets first, then
run rustdoc for the Tauri library from the repository root:

```sh
(cd frontend && bun install --frozen-lockfile && bun run --bun build:tauri)
cargo doc --locked --no-deps --lib --manifest-path src-tauri/Cargo.toml --open
```

## License

DevTools is licensed under the [Apache License 2.0](../LICENSE). Third-party
dependency review and notices are a release gate; see the
[M6 completion report](migration/completion-report.md#release-gate).
