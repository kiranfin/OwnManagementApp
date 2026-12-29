//! The main window of the app. It (like the quick entry) only ever shows the app's own pages and opens no other windows: a `window.open` would
//! show a second app without access to anything. Links to the web open in the default browser (`src/web/desktopLinks.ts`).

use tauri::webview::NewWindowResponse;
use tauri::{App, AppHandle, Manager, Url, WebviewWindowBuilder};

pub const LABEL: &str = "main";
/// Start argument of the autostart entry: the window is built but stays hidden.
pub const HIDDEN_ARGUMENT: &str = "--hidden";
/// Host Tauri serves the bundled app from on Windows.
const APP_HOST: &str = "tauri.localhost";
/// Host of the Metro dev server, only allowed while developing.
const DEV_HOST: &str = "localhost";

/// Builds the window described in `tauri.conf.json`, which does not create it on its own.
pub fn create(app: &App, hidden: bool) -> tauri::Result<()> {
    for config in &app.config().app.windows {
        WebviewWindowBuilder::from_config(app.handle(), config)?
            .on_navigation(|url| is_own_page(url, tauri::is_dev()))
            .on_new_window(|_, _| NewWindowResponse::Deny)
            .visible(!hidden)
            .focused(!hidden)
            .build()?;
    }
    Ok(())
}

/// A second start, also through an `ownmanagement://` link, brings the running window to the front.
pub fn show(app: &AppHandle) {
    let Some(window) = app.get_webview_window(LABEL) else {
        return;
    };
    let shown = window
        .unminimize()
        .and_then(|()| window.show())
        .and_then(|()| window.set_focus());
    if let Err(error) = shown {
        eprintln!("Could not bring the window to the front: {error}");
    }
}

pub fn is_own_page(url: &Url, is_dev: bool) -> bool {
    let host = url.host_str();
    match url.scheme() {
        "tauri" => true,
        "http" | "https" => host == Some(APP_HOST) || (is_dev && host == Some(DEV_HOST)),
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn url(value: &str) -> Url {
        value.parse().expect("valid test url")
    }

    #[test]
    fn allows_the_bundled_app() {
        assert!(is_own_page(&url("http://tauri.localhost/todos"), false));
        assert!(is_own_page(&url("tauri://localhost/"), false));
    }

    #[test]
    fn allows_the_dev_server_only_while_developing() {
        assert!(is_own_page(&url("http://localhost:8081/"), true));
        assert!(!is_own_page(&url("http://localhost:8081/"), false));
    }

    #[test]
    fn refuses_remote_pages() {
        assert!(!is_own_page(&url("https://example.com/"), false));
        assert!(!is_own_page(
            &url("https://tauri.localhost.example.com/"),
            true
        ));
        assert!(!is_own_page(&url("file:///C:/Windows/win.ini"), true));
    }
}
