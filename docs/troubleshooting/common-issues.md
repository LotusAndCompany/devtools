# Common Issues

## Bun or Rust version mismatch

Use Bun 1.3.14 and Rust 1.100.0 with rustfmt and clippy. Run
`bun install --frozen-lockfile` from `frontend/`; run Cargo commands from the
repository root with `--manifest-path src-tauri/Cargo.toml`.

## The app does not start in development

Check that Xcode Command Line Tools are installed, dependencies finished
installing, and port 5173 is available. Start the Tauri application with
`bun run tauri:dev` from `frontend/`. The frontend's `bun run dev` command
alone starts only the Vite server.

## macOS blocks a locally built app

A local app bundle is for development and may not have the distribution
signature used for App Store releases. Install the supported public version
from the [Mac App Store](https://apps.apple.com/jp/app/devtools/id6736692957?mt=12).
Do not bypass macOS security prompts for an unverified build.

## Petal could not import legacy settings

Petal opens with its current settings and keeps the original settings file in
place. If you have a known-good backup of the app data, follow
[Backup and recovery](../getting-started/installation.md#backup-and-recovery)
to restore it. Once you have corrected the cause of the import error, reopen Petal.

An earlier Petal build may have copied the original plist to
`migration/qsettings-source.plist` inside the app data folder. Treat that copy
as privately as the original settings file.

If the issue persists, report the error message and macOS version. Keep settings
files, database passwords, and connection details out of the report.

## Database connection fails

For MySQL or PostgreSQL, check the server address, port, database name, and
account. Enter the password when connecting. For SQLite, select the database
file again if Petal cannot access it.

For more support questions, see the [FAQ](faq.md) and
[installation and recovery guide](../getting-started/installation.md).
