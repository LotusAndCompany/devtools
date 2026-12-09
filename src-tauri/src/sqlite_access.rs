use crate::{
    file_dialog::{self, FileAccess, FileDialog},
    Failure,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use objc2::runtime::Bool;
use objc2_foundation::{
    NSData, NSURLBookmarkCreationOptions, NSURLBookmarkResolutionOptions, NSURL,
};
use std::path::{Path, PathBuf};
use tauri::AppHandle;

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
) -> Result<(PathBuf, FileAccess, Option<String>), Failure> {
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
    let folder = access.path().map_err(|_| folder_picker_failure())?;
    let path = validate_file(database, &folder)?;
    let bookmark = objc2::rc::autoreleasepool(|_| create_bookmark(access.url()));
    Ok((path, access, bookmark))
}

fn pick_folder(app: &AppHandle, parent: PathBuf, japanese: bool) -> Result<FileAccess, Failure> {
    let (title, message, prompt) = if japanese {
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
    file_dialog::select(
        app,
        FileDialog::Folder {
            directory: Some(parent),
            title,
            message: Some(message),
            prompt: Some(prompt),
        },
    )
    .map_err(|error| {
        if error.code == "CANCELLED" {
            error
        } else {
            folder_picker_failure()
        }
    })
}

fn folder_picker_failure() -> Failure {
    Failure::new(
        "SQLITE_FOLDER_PICKER_FAILED",
        "Could not open the SQLite folder selection dialog.",
    )
}

fn restore(parent: &Path, bookmark: &str) -> Option<(FileAccess, Option<String>)> {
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
        let access = FileAccess::restore(url)?;
        if !same_folder(parent, &access.path().ok()?) {
            return None;
        }
        let bookmark = if stale.as_bool() {
            create_bookmark(access.url())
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
