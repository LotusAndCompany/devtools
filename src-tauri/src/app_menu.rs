use serde_json::json;
use tauri::menu::{
    AboutMetadata, Menu, MenuEvent, MenuItem, PredefinedMenuItem as NativeItem, Submenu,
    HELP_SUBMENU_ID, WINDOW_SUBMENU_ID,
};
use tauri::{AppHandle, Manager};

const SETTINGS_ID: &str = "petal.settings";

pub(super) fn install(app: &AppHandle, language: &str) -> tauri::Result<()> {
    let text = |english, japanese| {
        if language == "ja_JP" {
            japanese
        } else {
            english
        }
    };
    let about = AboutMetadata {
        name: Some("Petal".into()),
        version: Some(app.package_info().version.to_string()),
        copyright: Some(super::COPYRIGHT.into()),
        icon: app.default_window_icon().cloned(),
        ..Default::default()
    };
    let petal = Submenu::with_items(
        app,
        "Petal",
        true,
        &[
            &NativeItem::about(app, Some(text("About Petal", "Petalについて")), Some(about))?,
            &NativeItem::separator(app)?,
            &MenuItem::with_id(
                app,
                SETTINGS_ID,
                text("Settings…", "設定…"),
                true,
                Some("Cmd+,"),
            )?,
            &NativeItem::separator(app)?,
            &NativeItem::services(app, Some(text("Services", "サービス")))?,
            &NativeItem::separator(app)?,
            &NativeItem::hide(app, Some(text("Hide Petal", "Petalを隠す")))?,
            &NativeItem::hide_others(app, Some(text("Hide Others", "ほかを隠す")))?,
            &NativeItem::separator(app)?,
            &NativeItem::quit(app, Some(text("Quit Petal", "Petalを終了")))?,
        ],
    )?;
    let file = Submenu::with_items(
        app,
        text("File", "ファイル"),
        true,
        &[&NativeItem::close_window(
            app,
            Some(text("Close Window", "ウインドウを閉じる")),
        )?],
    )?;
    let edit = Submenu::with_items(
        app,
        text("Edit", "編集"),
        true,
        &[
            &NativeItem::undo(app, Some(text("Undo", "取り消す")))?,
            &NativeItem::redo(app, Some(text("Redo", "やり直す")))?,
            &NativeItem::separator(app)?,
            &NativeItem::cut(app, Some(text("Cut", "カット")))?,
            &NativeItem::copy(app, Some(text("Copy", "コピー")))?,
            &NativeItem::paste(app, Some(text("Paste", "ペースト")))?,
            &NativeItem::select_all(app, Some(text("Select All", "すべてを選択")))?,
        ],
    )?;
    let view = Submenu::with_items(
        app,
        text("View", "表示"),
        true,
        &[&NativeItem::fullscreen(
            app,
            Some(text("Toggle Full Screen", "フルスクリーンを切り替える")),
        )?],
    )?;
    let window = Submenu::with_id_and_items(
        app,
        WINDOW_SUBMENU_ID,
        text("Window", "ウインドウ"),
        true,
        &[
            &NativeItem::minimize(app, Some(text("Minimize", "しまう")))?,
            &NativeItem::maximize(app, Some(text("Zoom", "拡大／縮小")))?,
            &NativeItem::separator(app)?,
            &NativeItem::close_window(app, Some(text("Close Window", "ウインドウを閉じる")))?,
        ],
    )?;
    let help = Submenu::with_id(app, HELP_SUBMENU_ID, text("Help", "ヘルプ"), true)?;
    app.set_menu(Menu::with_items(
        app,
        &[&petal, &file, &edit, &view, &window, &help],
    )?)?;
    Ok(())
}

pub(super) fn update_language(app: &AppHandle, language: String) {
    let handle = app.clone();
    if let Err(error) = app.run_on_main_thread(move || {
        if let Err(error) = install(&handle, &language) {
            eprintln!("Could not update the Petal menu: {error}");
        }
    }) {
        eprintln!("Could not schedule the Petal menu update: {error}");
    }
}

pub(super) fn on_event(app: &AppHandle, event: MenuEvent) {
    if event.id() == SETTINGS_ID {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.set_focus();
            super::emit(app, json!({"type":"navigate", "route":"settings"}));
        }
    }
}
