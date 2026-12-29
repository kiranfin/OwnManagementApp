//! The small window for a new todo from anywhere (Ctrl Shift Space). It only takes the text: the main window, which may
//! be hidden, creates the todo. So there is one place that signs in and renews the session.

use std::thread;

use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

use crate::main_window::is_own_page;

pub const LABEL: &str = "quick";
const SHORTCUT: &str = "Ctrl+Shift+Space";
const WIDTH: f64 = 560.0;
const HEIGHT: f64 = 132.0;

/// Takes or gives back the keys. Doing the same twice is fine.
pub fn set_shortcut(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let shortcuts = app.global_shortcut();
    if shortcuts.is_registered(SHORTCUT) == enabled {
        return Ok(());
    }
    let changed = if enabled {
        shortcuts.on_shortcut(SHORTCUT, |app, _shortcut, event| {
            if event.state == ShortcutState::Pressed {
                toggle(app);
            }
        })
    } else {
        shortcuts.unregister(SHORTCUT)
    };
    changed.map_err(|error| error.to_string())
}

fn toggle(app: &AppHandle) {
    let app = app.clone();
    // Building a window inside an event handler can block Windows for good, so this runs on its own thread.
    thread::spawn(move || {
        if let Err(error) = open_or_hide(&app) {
            eprintln!("The quick entry could not be opened: {error}");
        }
    });
}

fn open_or_hide(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(LABEL) {
        if window.is_visible()? {
            return window.hide();
        }
        window.center()?;
        window.show()?;
        return window.set_focus();
    }

    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::default())
        .title("Schnelleingabe")
        .inner_size(WIDTH, HEIGHT)
        .decorations(false)
        .resizable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .center()
        .focused(true)
        .on_navigation(|url| is_own_page(url, tauri::is_dev()))
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .build()?;
    Ok(())
}
