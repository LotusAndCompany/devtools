# DevTools

[English README](../../README.md)

DevTools は開発者向けのデスクトップツール集です。Tauri 2 と Rust が
ネイティブ処理を担い、画面には React、TypeScript、shadcn/ui、Base UI を使います。
WebKit は macOS が提供します。

## 機能

- QRコード生成
- 画像の編集・分割
- JSON、YAML、TOMLの変換
- HTTPリクエスト
- Markdownプレビューとエクスポート
- コマンド生成
- SQLite、MySQL、PostgreSQLの操作
- フレーズテンプレート、正規表現、タイムスタンプ、テキスト差分

## 必要環境

- macOS 15.0以降、Apple Silicon（arm64）
- Xcode Command Line Tools
- Rust 1.100.0（rustfmt、clippyを含む）
- Bun 1.3.14

## クイックスタート

~~~bash
git clone https://github.com/LotusAndCompany/devtools.git
cd devtools/frontend
bun install --frozen-lockfile
bun run tauri:dev
~~~

ローカルのmacOSアプリバンドルを作るには次を実行します。

~~~bash
bun run tauri:build
~~~

公開版のインストールと更新は[Mac App Store](https://apps.apple.com/jp/app/devtools/id6736692957?mt=12)から行えます。
Xcode ArchiveとApp Store Connectへのアップロード手順は[macos/README.md](../../macos/README.md)、
開発者向けビルド・テスト手順は[BUILD.md](BUILD.md)を参照してください。

## ドキュメント

- [ドキュメントサイト（英語）](https://LotusAndCompany.github.io/devtools/)
- [ドキュメント一覧](../README.md)
- [ユーザーガイド](../user-guide/overview.md)
- [開発アーキテクチャ](../development/architecture.md)
- [貢献ガイド](CONTRIBUTING.md)

## ライセンス

DevToolsのソースコードにはApache License 2.0が適用されます。
Rustとフロントエンドの依存関係は、それぞれのロックファイルで管理します。
リリース担当者は公開前に依存パッケージのライセンスを確認します。
[ライセンス確認記録](../licensing-review.md)と[第三者ライセンス表記](../../THIRD-PARTY-NOTICES.md)を参照してください。
