use crate::Failure;
use base64::{engine::general_purpose::STANDARD, Engine};
use objc2::{rc::Retained, runtime::Bool, MainThreadMarker};
use objc2_app_kit::{NSModalResponseCancel, NSModalResponseOK, NSOpenPanel};
use objc2_foundation::{
    NSData, NSString, NSURLBookmarkCreationOptions, NSURLBookmarkResolutionOptions, NSURL,
};
use std::path::{Path, PathBuf};
use std::sync::mpsc::channel;
use tauri::AppHandle;

pub(crate) struct FolderAccess(Retained<NSURL>);

impl Drop for FolderAccess {
    fn drop(&mut self) {
        // SAFETY: The panel starts access implicitly, and bookmark restoration starts it explicitly.
        unsafe { self.0.stopAccessingSecurityScopedResource() };
    }
}

pub(crate) fn database_candidate(path: &Path) -> PathBuf {
    if !path.is_absolute() {
        return path.to_owned();
    }
    path.canonicalize()
        .or_else(|_| path.read_link().map(|target| path.with_file_name(target)))
        .unwrap_or_else(|_| path.to_owned())
}

pub(crate) fn authorize(
    app: &AppHandle,
    database: &Path,
    saved_bookmark: Option<&str>,
    japanese: bool,
) -> Result<(PathBuf, FolderAccess, Option<String>), Failure> {
    let parent = database
        .parent()
        .filter(|_| database.is_absolute() && database.file_name().is_some())
        .ok_or_else(|| Failure::new("SQLITE_INVALID_PATH", "SQLite database path is invalid."))?;

    if let Some((access, bookmark)) = saved_bookmark.and_then(|bookmark| restore(parent, bookmark))
    {
        let path = validate_file(database, parent)?;
        return Ok((path, access, bookmark));
    }

    let access = pick_folder(app, parent.to_owned(), japanese)?;
    let folder = access.0.to_file_path().ok_or_else(folder_picker_failure)?;
    let path = validate_file(database, &folder)?;
    let bookmark = objc2::rc::autoreleasepool(|_| create_bookmark(&access.0));
    Ok((path, access, bookmark))
}

fn pick_folder(app: &AppHandle, parent: PathBuf, japanese: bool) -> Result<FolderAccess, Failure> {
    let (sender, result) = channel();
    app.run_on_main_thread(move || {
        let selection = objc2::rc::autoreleasepool(|_| {
            let main_thread = MainThreadMarker::new().ok_or_else(folder_picker_failure)?;
            let panel = NSOpenPanel::openPanel(main_thread);
            panel.setCanChooseFiles(false);
            panel.setCanChooseDirectories(true);
            panel.setAllowsMultipleSelection(false);
            panel.setDirectoryURL(NSURL::from_directory_path(&parent).as_deref());
            let (title, message, button) = if japanese {
                (
                    "SQLiteフォルダへのアクセス",
                    "SQLiteデータベース本体が入っているフォルダを選択してください。",
                    "アクセスを許可",
                )
            } else {
                (
                    "SQLite Folder Access",
                    "Select the folder containing the SQLite database.",
                    "Allow Access",
                )
            };
            panel.setTitle(Some(&NSString::from_str(title)));
            panel.setMessage(Some(&NSString::from_str(message)));
            panel.setPrompt(Some(&NSString::from_str(button)));
            let response = panel.runModal();
            if response == NSModalResponseOK {
                // Keep the panel's URL. Rebuilding it from its path loses the active scope.
                panel
                    .URL()
                    .map(FolderAccess)
                    .ok_or_else(folder_picker_failure)
            } else if response == NSModalResponseCancel {
                Err(Failure::new("CANCELLED", "Folder selection was cancelled."))
            } else {
                Err(folder_picker_failure())
            }
        });
        let _ = sender.send(selection);
    })
    .map_err(|_| folder_picker_failure())?;
    result.recv().map_err(|_| folder_picker_failure())?
}

fn folder_picker_failure() -> Failure {
    Failure::new(
        "SQLITE_FOLDER_PICKER_FAILED",
        "Could not open the SQLite folder selection dialog.",
    )
}

fn restore(parent: &Path, bookmark: &str) -> Option<(FolderAccess, Option<String>)> {
    objc2::rc::autoreleasepool(|_| {
        let bookmark_data = NSData::with_bytes(&STANDARD.decode(bookmark).ok()?);
        let mut stale = Bool::NO;
        // SAFETY: The stale output points to a live Bool for the duration of the call.
        let url = unsafe {
            NSURL::URLByResolvingBookmarkData_options_relativeToURL_bookmarkDataIsStale_error(
                &bookmark_data,
                NSURLBookmarkResolutionOptions::WithSecurityScope
                    | NSURLBookmarkResolutionOptions::WithoutUI,
                None,
                &mut stale,
            )
        }
        .ok()?;
        // SAFETY: The URL was resolved with security scope, which the guard balances.
        if !unsafe { url.startAccessingSecurityScopedResource() } {
            return None;
        }
        let access = FolderAccess(url);
        if !same_folder(parent, &access.0.to_file_path()?) {
            return None;
        }
        let bookmark = if stale.as_bool() {
            create_bookmark(&access.0)
        } else {
            Some(bookmark.to_owned())
        };
        Some((access, bookmark))
    })
}

fn create_bookmark(folder: &NSURL) -> Option<String> {
    let data = folder
        .bookmarkDataWithOptions_includingResourceValuesForKeys_relativeToURL_error(
            NSURLBookmarkCreationOptions::WithSecurityScope,
            None,
            None,
        )
        .ok()?;
    Some(STANDARD.encode(data.to_vec()))
}

fn same_folder(expected: &Path, selected: &Path) -> bool {
    expected
        .canonicalize()
        .and_then(|expected| selected.canonicalize().map(|selected| expected == selected))
        .unwrap_or(false)
}

fn validate_file(database: &Path, folder: &Path) -> Result<PathBuf, Failure> {
    let resolved = database.canonicalize();
    let parent = resolved.as_deref().unwrap_or(database).parent();
    if !parent.is_some_and(|parent| same_folder(parent, folder)) {
        return Err(Failure::new(
            "SQLITE_FOLDER_MISMATCH",
            "Select the folder containing the SQLite database.",
        ));
    }
    resolved.ok().filter(|path| path.is_file()).ok_or_else(|| {
        Failure::new(
            "SQLITE_FILE_UNAVAILABLE",
            "Could not access the SQLite file in the selected folder. Choose the database file again.",
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn requires_the_folder_containing_the_actual_database() {
        let selected = tempfile::tempdir().unwrap();
        let other = tempfile::tempdir().unwrap();
        let database = selected.path().join("database.sqlite");
        std::fs::File::create(&database).unwrap();
        assert!(validate_file(&database, selected.path()).is_ok());
        assert!(validate_file(&database, other.path()).is_err());
        let link = other.path().join("database.sqlite");
        std::os::unix::fs::symlink(&database, &link).unwrap();
        let resolved = database.canonicalize().unwrap();
        assert_eq!(database_candidate(&link), resolved);
        assert_eq!(validate_file(&link, selected.path()).unwrap(), resolved);
        assert_eq!(
            validate_file(&link, other.path()).unwrap_err().code,
            "SQLITE_FOLDER_MISMATCH"
        );
        assert_eq!(
            validate_file(&selected.path().join("missing.sqlite"), selected.path())
                .unwrap_err()
                .code,
            "SQLITE_FILE_UNAVAILABLE"
        );
    }
}
