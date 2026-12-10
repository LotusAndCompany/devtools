# Xcode Archive for Mac App Store and TestFlight

Open `PetalArchive.xcodeproj` and choose the shared `Petal Archive` scheme. Set
the run destination to `Any Mac`, then choose **Product > Archive**. Xcode
signs the archive with the configured Apple Distribution certificate and
opens it in Organizer.

In Organizer, select the archive and choose **Distribute App > TestFlight &
App Store**. This option manages distribution signing and the build number
during upload. Sign in to Xcode with an account that can upload builds for
team `C9VXW45UBV`.

The build phase invokes the Tauri release build for Apple Silicon with Rust
line-table debug information enabled. It runs `dsymutil`, checks that the
dSYM UUID matches the app executable, strips DWARF from the app binary, and
places the dSYM in Xcode's archive output. Xcode signs the copied app after
the script completes.

Release Please updates `MARKETING_VERSION` in both Xcode build configurations
alongside `frontend/package.json` in each release PR. Keep the
`x-release-please-version` annotations when editing the Xcode project.

`CURRENT_PROJECT_VERSION` sets the build number in the local archive. Xcode
can assign a higher build number to the uploaded copy, including for a repeat
upload of the same marketing version. Check the assigned version and build
number in App Store Connect under **TestFlight > macOS > Build Uploads**.

The Mac needs the Apple Distribution certificate and private key for the
archive step.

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
