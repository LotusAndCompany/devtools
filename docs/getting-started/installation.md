# Installation and Updates

## Supported system

Petal supports macOS 15.0 or later on Apple Silicon (arm64).

## Install

Install Petal from the
[Mac App Store](https://apps.apple.com/jp/app/devtools/id6736692957?mt=12).

## Update

Install available updates through the Mac App Store.

## App data locations

Petal stores its settings, connection history, and phrase templates in
Application Support. The folder depends on how you run the app:

- Mac App Store and TestFlight:
  `~/Library/Containers/com.lotusandcompanyinc.dev-tools/Data/Library/Application Support/com.lotusandcompanyinc.dev-tools`
- Local development and local Tauri builds:
  `~/Library/Application Support/com.lotusandcompanyinc.dev-tools`

## Backup and recovery

Before updating, quit Petal and copy the app data folder for your build to a
safe location. To recover, quit Petal and restore the backup to the same
location.

### Back up data from an earlier installation

Before updating, also copy these files if they exist:

- The settings file at
  `~/Library/Preferences/com.trolltech.unknown-organization.DevTools.plist`.
- Any phrase templates you edited in `content/*.txt` under the folder the
  earlier app ran from. This location depends on how you launched the app.

At startup, if a current settings file is missing and the source plist is
accessible, Petal imports supported preferences, regex settings, and database
connection history into the missing files. The source plist stays in place.
If the import fails, Petal opens with its current settings and displays a
warning. See [settings import troubleshooting](../troubleshooting/common-issues.md#petal-could-not-import-legacy-settings).

Petal looks for templates in `content/` under its working directory when
you use Phrase Generation. If your templates do not appear, copy the saved
`.txt` files into `content/` in the [app data folder](#app-data-locations)
while Petal is closed. Keep any existing templates with the same names.

## Uninstall

Quit Petal and move the app from Applications to Trash. To remove its
settings, connection history, and templates, back up the app data folder if you
need it, then remove the folder for your build. User-selected files and external
