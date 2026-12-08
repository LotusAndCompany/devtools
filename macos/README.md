# Xcode Archive for Mac App Store and TestFlight

Open `PetalArchive.xcodeproj` and choose the shared `Petal Archive` scheme. Set
the run destination to `Any Mac`, then choose **Product > Archive**. Xcode
signs the archive with the configured Apple Distribution certificate and
opens it in Organizer. Upload the archive to App Store Connect, then distribute
it through TestFlight or submit it for Mac App Store review.

The build phase invokes the Tauri release build for Apple Silicon with Rust
line-table debug information enabled. It runs `dsymutil`, checks that the
dSYM UUID matches the app executable, strips DWARF from the app binary, and
places the dSYM in Xcode's archive output. Xcode signs the copied app after
the script completes.

Release Please updates `MARKETING_VERSION` in both Xcode build configurations
alongside `frontend/package.json` in each release PR. Keep the
`x-release-please-version` annotations when editing the Xcode project.

Increment the build number (`CURRENT_PROJECT_VERSION`) in the Xcode project
before each App Store Connect upload, including repeat uploads for the same
marketing version. The Mac needs the Apple Distribution certificate and private
key for team `C9VXW45UBV`. Sign in to App Store Connect in Xcode to upload the
archive.

## Before uploading an archive

1. Review the locked dependencies against the bundled [third-party notices](../THIRD-PARTY-NOTICES.md).
   If either lockfile has changed, recheck the dependency inventory and notice
   text. See the [licensing review](../docs/licensing-review.md) for the review scope.
2. Check that the archived app contains the current `THIRD-PARTY-NOTICES.md`
   in its resources. Open the app and verify that About displays the
   application license and third-party notices.
3. In a test macOS profile, verify clean installation, update with existing data,
   recovery from a backup, and uninstallation. Follow the
   [installation and recovery guide](../docs/getting-started/installation.md).
