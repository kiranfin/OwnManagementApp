//! Installing a new version. The app itself asks the backend whether there is one (with its normal login), this only
//! downloads, verifies and runs the installer. The updater refuses a file without a valid signature of the key in
//! `tauri.conf.json`, so neither the backend nor the network can slip in another program.

use std::path::PathBuf;
use std::{fs, io};

use tauri::{AppHandle, Manager, Url};
use tauri_plugin_updater::UpdaterExt;

/// Left behind by an update: the next start shows the window, even when the old process was started hidden and the
/// installer passes that argument on.
const SHOW_MARKER: &str = "show-after-update";

fn marker(app: &AppHandle) -> io::Result<PathBuf> {
    let folder = app.path().app_data_dir().map_err(io::Error::other)?;
    Ok(folder.join(SHOW_MARKER))
}

/// Whether this is the first start after an update. Asking removes the marker.
pub fn take_show_after_update(app: &AppHandle) -> bool {
    let Ok(file) = marker(app) else {
        return false;
    };
    fs::remove_file(file).is_ok()
}

fn remember_to_show(app: &AppHandle) {
    let written = marker(app).and_then(|file| fs::write(file, b""));
    if let Err(error) = written {
        eprintln!("The window may stay hidden after the update: {error}");
    }
}

/// Where the updater asks, on the backend the app is signed in to.
fn endpoint(api_url: &str, current_version: &str) -> Result<Url, String> {
    Url::parse(&format!(
        "{}/desktop/update?current_version={current_version}",
        api_url.trim_end_matches('/')
    ))
    .map_err(|error| format!("Die Adresse des Servers ist ungültig: {error}"))
}

/// Downloads and installs the newest version. On success the installer ends this process and starts the new one, so the
/// command only returns when there is nothing to install or something went wrong.
#[tauri::command]
pub async fn update_install(app: AppHandle, api_url: String, token: String) -> Result<(), String> {
    let current = app.package_info().version.to_string();
    let update = app
        .updater_builder()
        .endpoints(vec![endpoint(&api_url, &current)?])
        .and_then(|builder| builder.header("Authorization", format!("Bearer {token}")))
        .and_then(|builder| builder.build())
        .map_err(|error| error.to_string())?
        .check()
        .await
        .map_err(|error| error.to_string())?
        .ok_or("Es gibt keine neuere Version")?;

    let installed = update
        .download_and_install(|_, _| {}, || remember_to_show(&app))
        .await;
    installed.map_err(|error| {
        take_show_after_update(&app);
        error.to_string()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_below_the_api_address() {
        assert_eq!(
            endpoint("https://example.com/prefix/api/", "0.31.7")
                .unwrap()
                .as_str(),
            "https://example.com/prefix/api/desktop/update?current_version=0.31.7"
        );
    }

    #[test]
    fn refuses_an_address_that_is_none() {
        assert!(endpoint("nonsense", "0.31.7").is_err());
    }
}
