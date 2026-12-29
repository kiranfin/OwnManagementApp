//! The Windows app around the web build of OwnManagement: the windows, encrypted storage, the tray, the reminders and the
//! plugins the app needs.

// No console window next to the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod main_window;
mod quick_entry;
mod reminders;
mod secrets;
mod settings;
mod tray;
mod updates;

use tauri::{Manager, Window, WindowEvent};
use tauri_plugin_window_state::StateFlags;

use crate::reminders::ReminderState;
use crate::settings::SettingsState;

/// Closing hides the main window when it keeps running, else it ends the app, hidden windows included. The quick entry
/// only ever hides, also when another window is clicked.
fn on_window_event(window: &Window, event: &WindowEvent) {
    let app = window.app_handle();
    match (window.label(), event) {
        (main_window::LABEL, WindowEvent::CloseRequested { api, .. }) => {
            if app.state::<SettingsState>().get().keep_running {
                api.prevent_close();
                if let Err(error) = window.hide() {
                    eprintln!("Could not hide the window: {error}");
                }
            } else {
                app.exit(0);
            }
        }
        (quick_entry::LABEL, WindowEvent::CloseRequested { api, .. }) => {
            api.prevent_close();
            if let Err(error) = window.hide() {
                eprintln!("Could not hide the quick entry: {error}");
            }
        }
        (quick_entry::LABEL, WindowEvent::Focused(false)) => {
            if let Err(error) = window.hide() {
                eprintln!("Could not hide the quick entry: {error}");
            }
        }
        _ => {}
    }
}

fn main() {
    let window_state = tauri_plugin_window_state::Builder::default()
        // Not the decorations: the app draws its own title bar.
        .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
        // The quick entry always opens in the middle of the screen.
        .with_denylist(&[quick_entry::LABEL])
        .build();

    tauri::Builder::default()
        // Has to be the first plugin, so a second start ends before anything else runs.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            // The autostart entry running into an app that is already open changes nothing.
            if !args.iter().any(|arg| arg == main_window::HIDDEN_ARGUMENT) {
                main_window::show(app);
            }
        }))
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .args([main_window::HIDDEN_ARGUMENT])
                .build(),
        )
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(window_state)
        .invoke_handler(tauri::generate_handler![
            secrets::secret_get,
            secrets::secret_set,
            secrets::secret_delete,
            settings::desktop_settings_get,
            settings::desktop_settings_set,
            reminders::reminder_schedule,
            reminders::reminder_cancel,
            reminders::reminder_list,
            reminders::reminder_take_press,
            updates::update_install
        ])
        .on_window_event(on_window_event)
        .setup(|app| {
            let data = app.path().app_data_dir()?;
            let settings = SettingsState::load(&data);
            let quick_entry_on = settings.get().quick_entry;
            app.manage(settings);
            app.manage(ReminderState::load(&data));

            // Read first: after an update the window has to show, so the marker is always used up.
            let updated = updates::take_show_after_update(app.handle());
            let hidden =
                !updated && std::env::args().any(|arg| arg == main_window::HIDDEN_ARGUMENT);
            main_window::create(app, hidden)?;
            tray::create(app)?;
            reminders::start(app.handle());
            if quick_entry_on {
                // Another program may hold the keys, the app starts without them then.
                if let Err(error) = quick_entry::set_shortcut(app.handle(), true) {
                    eprintln!("The quick entry shortcut is taken: {error}");
                }
            }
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
