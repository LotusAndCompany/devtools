# Installation and Updates

## Supported system

DevTools supports macOS 15.0 or later on Apple Silicon (arm64).

## Install

Install DevTools from the
[Mac App Store](https://apps.apple.com/jp/app/devtools/id6736692957?mt=12).

## Update

Install available updates through the Mac App Store.

## App data locations

DevTools stores its settings, connection history, and phrase templates in
Application Support. The folder depends on how you run the app:

- Mac App Store and TestFlight:
  `~/Library/Containers/com.lotusandcompanyinc.dev-tools/Data/Library/Application Support/com.lotusandcompanyinc.dev-tools`
- Local development and local Tauri builds:
  `~/Library/Application Support/com.lotusandcompanyinc.dev-tools`

## Backup and recovery

Before updating, quit DevTools and copy the app data folder for your build to a
safe location. To recover, quit DevTools and restore the backup to the same
location.

## Uninstall

Quit DevTools and move the app from Applications to Trash. To remove its
settings, connection history, and templates, back up the app data folder if you
need it, then remove the folder for your build. User-selected files and external
