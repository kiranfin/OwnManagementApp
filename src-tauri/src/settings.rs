//! What this PC does with the app: keep running after closing, the global quick entry and the reminders. These settings
//! belong to the device, so Rust keeps them: the window is closed and reminders are due without asking JavaScript.
//! Autostart is not stored here, Windows itself knows it.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::{fs, io};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_autostart::ManagerExt;

use crate::quick_entry;

const FILE: &str = "desktop-settings.json";

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    /// Closing the window only hides it.
    pub keep_running: bool,
    /// Ctrl Shift Space opens the quick entry from anywhere.
    pub quick_entry: bool,
    pub reminders: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            keep_running: true,
            quick_entry: false,
            reminders: false,
        }
    }
}

pub struct SettingsState {
    file: PathBuf,
    current: Mutex<Settings>,
}

impl SettingsState {
    pub fn load(folder: &Path) -> Self {
        let file = folder.join(FILE);
        let current = Mutex::new(read(&file));
        Self { file, current }
    }

    pub fn get(&self) -> Settings {
        *self
            .current
            .lock()
            .unwrap_or_else(|error| error.into_inner())
    }

    fn change(&self, change: impl FnOnce(&mut Settings)) -> io::Result<()> {
        let mut current = self
            .current
            .lock()
            .unwrap_or_else(|error| error.into_inner());
        let mut next = *current;
        change(&mut next);
        write_atomically(&self.file, &serde_json::to_vec(&next)?)?;
        *current = next;
        Ok(())
    }
}

/// A missing or damaged file counts as never set.
fn read(file: &Path) -> Settings {
    match fs::read(file) {
        Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_else(|error| {
            eprintln!("The device settings cannot be read and are reset: {error}");
            Settings::default()
        }),
        Err(error) => {
            if error.kind() != io::ErrorKind::NotFound {
                eprintln!("The device settings cannot be read: {error}");
            }
            Settings::default()
        }
    }
}

/// Replacing by renaming keeps the old content when the app ends in the middle of a write.
pub fn write_atomically(file: &Path, content: &[u8]) -> io::Result<()> {
    if let Some(folder) = file.parent() {
        fs::create_dir_all(folder)?;
    }
    let draft = file.with_extension("new");
    fs::write(&draft, content)?;
    fs::rename(draft, file)
}

/// What the settings page of the app shows.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceSettings {
    autostart: bool,
    #[serde(flatten)]
    stored: Settings,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SettingName {
    Autostart,
    KeepRunning,
    QuickEntry,
    Reminders,
}

fn device_settings(app: &AppHandle, state: &SettingsState) -> Result<DeviceSettings, String> {
    Ok(DeviceSettings {
        autostart: app
            .autolaunch()
            .is_enabled()
            .map_err(|error| error.to_string())?,
        stored: state.get(),
    })
}

#[tauri::command]
pub async fn desktop_settings_get(app: AppHandle) -> Result<DeviceSettings, String> {
    device_settings(&app, &app.state::<SettingsState>())
}

#[tauri::command]
pub async fn desktop_settings_set(
    app: AppHandle,
    state: State<'_, SettingsState>,
    name: SettingName,
    value: bool,
) -> Result<DeviceSettings, String> {
    let stored = match name {
        SettingName::Autostart => {
            let autostart = app.autolaunch();
            let changed = if value {
                autostart.enable()
            } else {
                autostart.disable()
            };
            changed.map_err(|error| error.to_string())?;
            Ok(())
        }
        SettingName::KeepRunning => state.change(|settings| settings.keep_running = value),
        SettingName::QuickEntry => {
            // Registering fails when another program holds the keys, the setting then stays as it was.
            quick_entry::set_shortcut(&app, value)?;
            state.change(|settings| settings.quick_entry = value)
        }
        SettingName::Reminders => state.change(|settings| settings.reminders = value),
    };
    stored.map_err(|error| error.to_string())?;
    device_settings(&app, &state)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn folder(test: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("om-settings-{}-{test}", std::process::id()));
        // It may be left over from an earlier run.
        let _ = fs::remove_dir_all(&folder);
        folder
    }

    #[test]
    fn starts_with_reminders_and_quick_entry_off() {
        let state = SettingsState::load(&folder("defaults"));

        assert_eq!(
            state.get(),
            Settings {
                keep_running: true,
                quick_entry: false,
                reminders: false
            }
        );
    }

    #[test]
    fn keeps_a_change_over_a_restart() {
        let folder = folder("keep");

        SettingsState::load(&folder)
            .change(|settings| settings.reminders = true)
            .unwrap();

        assert!(SettingsState::load(&folder).get().reminders);
    }

    #[test]
    fn ignores_a_damaged_file() {
        let folder = folder("damaged");
        write_atomically(&folder.join(FILE), b"{broken").unwrap();

        assert_eq!(SettingsState::load(&folder).get(), Settings::default());
    }
}
