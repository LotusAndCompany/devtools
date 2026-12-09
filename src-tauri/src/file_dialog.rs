use crate::Failure;
use std::path::PathBuf;
use tauri::AppHandle;

pub(crate) enum FileDialog {
    Open(&'static [&'static str]),
    Save(&'static [&'static str], String),
    Folder {
        directory: Option<PathBuf>,
        title: &'static str,
        message: Option<&'static str>,
        prompt: Option<&'static str>,
    },
}

#[cfg(target_os = "macos")]
mod platform {
    use super::*;
    use objc2::{rc::Retained, MainThreadMarker};
    use objc2_app_kit::{NSModalResponseCancel, NSModalResponseOK, NSOpenPanel, NSSavePanel};
    use objc2_foundation::{NSArray, NSString, NSURL};
    use std::sync::mpsc::channel;

    pub(crate) struct FileAccess(Retained<NSURL>);

    impl FileAccess {
        pub(crate) fn restore(url: Retained<NSURL>) -> Option<Self> {
            // SAFETY: The caller obtained this URL from a security-scoped bookmark.
            unsafe { url.startAccessingSecurityScopedResource() }.then(|| Self(url))
        }

        pub(crate) fn url(&self) -> &NSURL {
            &self.0
        }

        pub(crate) fn path(&self) -> Result<PathBuf, Failure> {
            self.0.to_file_path().ok_or_else(dialog_failure)
        }
    }

    impl Drop for FileAccess {
        fn drop(&mut self) {
            // SAFETY: The panel starts access implicitly; bookmark restoration starts it explicitly.
            unsafe { self.0.stopAccessingSecurityScopedResource() };
        }
    }

    pub(crate) fn select(app: &AppHandle, dialog: FileDialog) -> Result<FileAccess, Failure> {
        let (sender, receiver) = channel();
        app.run_on_main_thread(move || {
            let result = objc2::rc::autoreleasepool(|_| {
                let main = MainThreadMarker::new().ok_or_else(dialog_failure)?;
                let panel = match dialog {
                    FileDialog::Save(extensions, name) => {
                        let panel = NSSavePanel::savePanel(main);
                        set_extensions(&panel, extensions);
                        panel.setNameFieldStringValue(&NSString::from_str(&name));
                        panel
                    }
                    FileDialog::Open(extensions) => {
                        let panel = NSOpenPanel::openPanel(main);
                        panel.setCanChooseFiles(true);
                        panel.setCanChooseDirectories(false);
                        panel.setAllowsMultipleSelection(false);
                        set_extensions(&panel, extensions);
                        Retained::into_super(panel)
                    }
                    FileDialog::Folder {
                        directory,
                        title,
                        message,
                        prompt,
                    } => {
                        let panel = NSOpenPanel::openPanel(main);
                        panel.setCanChooseFiles(false);
                        panel.setCanChooseDirectories(true);
                        panel.setAllowsMultipleSelection(false);
                        if let Some(directory) = directory.and_then(NSURL::from_directory_path) {
                            panel.setDirectoryURL(Some(&directory));
                        }
                        panel.setTitle(Some(&NSString::from_str(title)));
                        panel.setMessage(message.map(NSString::from_str).as_deref());
                        panel.setPrompt(prompt.map(NSString::from_str).as_deref());
                        Retained::into_super(panel)
                    }
                };
                let response = panel.runModal();
                if response == NSModalResponseOK {
                    // Keep the panel's original URL so dropping this guard releases its scope.
                    panel.URL().map(FileAccess).ok_or_else(dialog_failure)
                } else if response == NSModalResponseCancel {
                    Err(cancelled())
                } else {
                    Err(dialog_failure())
                }
            });
            let _ = sender.send(result);
        })
        .map_err(|_| dialog_failure())?;
        receiver.recv().map_err(|_| dialog_failure())?
    }

    fn set_extensions(panel: &NSSavePanel, extensions: &[&str]) {
        let extensions = extensions
            .iter()
            .map(|extension| NSString::from_str(extension))
            .collect::<Vec<_>>();
        #[allow(deprecated)]
        panel.setAllowedFileTypes(Some(&NSArray::from_retained_slice(&extensions)));
    }
}

#[cfg(not(target_os = "macos"))]
mod platform {
    use super::*;
    use tauri_plugin_dialog::DialogExt;

    pub(crate) struct FileAccess(PathBuf);

    impl FileAccess {
        pub(crate) fn path(&self) -> Result<PathBuf, Failure> {
            Ok(self.0.clone())
        }
    }

    pub(crate) fn select(app: &AppHandle, dialog: FileDialog) -> Result<FileAccess, Failure> {
        let builder = app.dialog().file();
        let selected = match dialog {
            FileDialog::Open(extensions) => {
                builder.add_filter("Files", extensions).blocking_pick_file()
            }
            FileDialog::Save(extensions, name) => builder
                .add_filter("Files", extensions)
                .set_file_name(name)
                .blocking_save_file(),
            FileDialog::Folder {
                directory,
                title,
                message: _,
                prompt: _,
            } => {
                let builder = builder.set_title(title);
                let builder = if let Some(directory) = directory {
                    builder.set_directory(directory)
                } else {
                    builder
                };
                builder.blocking_pick_folder()
            }
        };
        selected
            .ok_or_else(cancelled)?
            .into_path()
            .map(FileAccess)
            .map_err(|_| dialog_failure())
    }
}

pub(crate) use platform::select;
#[cfg(target_os = "macos")]
pub(crate) use platform::FileAccess;

fn cancelled() -> Failure {
    Failure::new("CANCELLED", "File selection was cancelled.")
}

fn dialog_failure() -> Failure {
    Failure::new("IO_ERROR", "Could not open the file selection dialog.")
}
