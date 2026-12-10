# Icon Assets

The macOS app icon sources are the icon files referenced by
`src-tauri/tauri.conf.json`. React-only assets live under `frontend/src/`.
The React UI and Tauri app bundle share `res/petal_logo.png`. Vite serves
that same file during frontend development.

When changing an app icon, update the source asset, build the Tauri app bundle,
and inspect the generated app bundle and Xcode Archive. Do not edit generated
bundle assets.
For screen layouts, use the Pencil workflow in [Design Files](design-files.md).
