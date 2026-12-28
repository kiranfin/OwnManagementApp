//! The Windows app around the web build of OwnManagement: the window, encrypted storage and the plugins the app needs.

// No console window next to the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod main_window;
mod secrets;

use tauri_plugin_window_state::StateFlags;

fn main() {
    let window_state = tauri_plugin_window_state::Builder::default()
        // Not the decorations: the app draws its own title bar.
        .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
        .build();

    tauri::Builder::default()
        // Has to be the first plugin, so a second start ends before anything else runs.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            main_window::show(app)
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(window_state)
        .invoke_handler(tauri::generate_handler![
            secrets::secret_get,
            secrets::secret_set,
            secrets::secret_delete
        ])
        .setup(|app| {
            main_window::create(app)?;
            // Only a built app claims `ownmanagement://`: a dev build stops working without its dev server.
            #[cfg(not(debug_assertions))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                app.deep_link().register_all()?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
