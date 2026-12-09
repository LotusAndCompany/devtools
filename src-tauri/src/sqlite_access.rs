use crate::{selected_path, Failure};
use base64::{engine::general_purpose::STANDARD, Engine};
use objc2::{rc::Retained, runtime::Bool};
use objc2_foundation::{
    NSData, NSURLBookmarkCreationOptions, NSURLBookmarkResolutionOptions, NSURL,
};
use std::path::Path;
use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

pub(crate) struct FolderAccess(Retained<NSURL>);

impl Drop for FolderAccess {
    fn drop(&mut self) {
        // SAFETY: This guard is created only after starting access successfully.
        unsafe { self.0.stopAccessingSecurityScopedResource() };
    }
}

pub(crate) fn authorize(
    app: &AppHandle,
    database: &Path,
    saved_bookmark: Option<&str>,
) -> Result<(Option<FolderAccess>, Option<String>), Failure> {
    let parent = database
        .parent()
        .filter(|_| database.is_absolute())
        .ok_or_else(|| Failure::new("INVALID_INPUT", "SQLite database path is invalid."))?;

    if let Some((access, bookmark)) = saved_bookmark.and_then(|bookmark| restore(parent, bookmark))
    {
        validate_file(database, parent)?;
        return Ok((Some(access), bookmark));
    }

    let folder = app
        .dialog()
        .file()
        .set_directory(parent)
        .set_title("Allow access to the folder containing the SQLite database")
        .blocking_pick_folder()
        .ok_or_else(|| Failure::new("CANCELLED", "Folder selection was cancelled."))?;
    let folder = selected_path(folder)?;
    if !same_folder(parent, &folder) {
        return Err(Failure::new(
            "PERMISSION_DENIED",
            "Select the folder containing the SQLite database.",
        ));
    }
    validate_file(database, &folder)?;

    // The folder picker grants access for this launch, even when signing does not
    // support persistent bookmarks (for example, a development build).
    let bookmark = objc2::rc::autoreleasepool(|_| {
        NSURL::from_file_path(&folder).and_then(|url| create_bookmark(&url))
    });
    Ok((None, bookmark))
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

fn validate_file(database: &Path, folder: &Path) -> Result<(), Failure> {
    let resolved = database.canonicalize().ok().filter(|path| {
        path.is_file()
            && path
                .parent()
                .is_some_and(|parent| same_folder(parent, folder))
    });
    resolved.map(|_| ()).ok_or_else(|| {
        Failure::new(
            "PERMISSION_DENIED",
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
        assert!(validate_file(&link, other.path()).is_err());
        assert!(validate_file(&selected.path().join("missing.sqlite"), selected.path()).is_err());
    }
}
