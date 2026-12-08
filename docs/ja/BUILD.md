# ビルド手順

[English version](../../BUILD.md)

## 必要環境

- macOS 15.0以降、Apple Silicon（arm64）
- Xcode Command Line Tools
- Rust 1.100.0（rustfmt、clippyを含む）
- Bun 1.3.14

ネイティブホストにはTauri 2とRustを使い、WebKitはmacOSが提供します。
フロントエンドの依存関係をインストールすると、Tauri CLIも入ります。

## 開発

~~~bash
git clone https://github.com/LotusAndCompany/petal.git
cd petal/frontend
bun install --frozen-lockfile
bun run tauri:dev
~~~

## ローカルmacOSアプリバンドルのビルド

~~~bash
cd frontend
bun run tauri:build
~~~

ローカルに `Petal.app` バンドルが作られます。TestFlightまたはMac App Store向けの
ビルドは、共有Xcode Archiveスキームでアーカイブし、App Store Connectへアップロードします。
手順は[macos/README.md](../../macos/README.md)を参照してください。このローカルビルドは
アプリをアップロード・公開しません。

## テストとチェック

リポジトリのルートで実行します。

~~~bash
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --workspace --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked --workspace
~~~

Vitest の実行に必要な Node.js 26 を `PATH` に追加し、`frontend/` で実行します。

~~~bash
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run --bun typecheck
bun run test
bun run --bun build
~~~

PRでは、Ubuntu上でRustコアとフロントエンドを検証します。`main` 向けの Release Please PR と
手動実行時は、macOS上でリリースバージョンの一致とTauriホストを検証し、アプリバンドルをビルドします。
