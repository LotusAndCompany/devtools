use std::{env, path::PathBuf, process::Command};

fn git(args: &[&str]) -> Option<String> {
    let output = Command::new("git").args(args).output().ok()?;
    output
        .status
        .success()
        .then(|| String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

fn git_path(name: &str) -> Option<PathBuf> {
    git(&["rev-parse", "--path-format=absolute", "--git-path", name]).map(PathBuf::from)
}

fn set_git_revision() {
    println!("cargo:rerun-if-env-changed=PETAL_GIT_REVISION");
    if env::var_os("PETAL_GIT_REVISION").is_some() {
        return;
    }

    // Watch both HEAD and its branch so commits and checkouts refresh cached builds.
    for name in ["HEAD", "packed-refs"] {
        if let Some(path) = git_path(name).filter(|path| path.is_file()) {
            println!("cargo:rerun-if-changed={}", path.display());
        }
    }
    if let Some(branch_path) =
        git(&["symbolic-ref", "--quiet", "HEAD"]).and_then(|branch| git_path(&branch))
    {
        // A commit on a packed branch creates a loose ref without modifying packed-refs.
        if let Some(path) = branch_path.ancestors().find(|path| path.exists()) {
            println!("cargo:rerun-if-changed={}", path.display());
        }
    }

    if let Some(revision) = git(&["rev-parse", "--short", "HEAD"]) {
        println!("cargo:rustc-env=PETAL_GIT_REVISION={revision}");
    }
}

fn main() {
    set_git_revision();
    // Keep this list aligned with the application commands in `generate_handler!`.
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&["start_operation", "cancel_operation"]),
    ))
    .expect("failed to configure Tauri build");
}
