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

## ブラウザ版のビルド

リポジトリのルートで Rust の Wasm ターゲットを追加し、
`src-tauri/Cargo.lock` に記録されているバージョンの `wasm-bindgen` CLI をインストールします。

~~~bash
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --locked --version 0.2.130
cd frontend
bun install --frozen-lockfile
bun run wasm:build
bun run wasm:preview
~~~

Vite が表示するローカル URL を開きます。静的ファイルは `frontend/dist-web/` に出力されます。
開発時は `bun run wasm:dev` を使います。Rust のコードを変更したら、このコマンドを実行し直してください。

ファイルを開くときはブラウザのファイル選択画面を使い、保存するときはダウンロードします。
データベース画面では 64 MiB までのローカル SQLite ファイルを開けます。
SQL で加えた変更はブラウザのメモリに保持され、データベースのコピーを書き出せば変更を残せます。
WAL を使うデータベースを開くときは、チェックポイントを済ませた単独の SQLite ファイルを使ってください。

MySQL・PostgreSQL への接続には macOS 版が必要です。
Web 版から HTTP リクエストを送るには、接続先で CORS の許可が必要です。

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
