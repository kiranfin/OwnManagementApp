//! The reminders of the Windows app (the other half of `src/web/notifications.ts`). The app plans them like on the phone,
//! Rust keeps them on disk and shows each as a Windows notification when it is due, also while the window is hidden.
//! A press on a notification goes back to the app, which does the work of the button.

use std::collections::{BTreeMap, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use std::{fs, io, thread};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_winrt_notification::Toast;

use crate::main_window;
use crate::settings::{write_atomically, SettingsState};

const FILE: &str = "reminders.json";
const ICON_FILE: &str = "notification-icon.png";
const ICON: &[u8] = include_bytes!("../icons/128x128.png");
/// Tells the app that a notification was pressed, it then takes the presses.
const RESPONSE_EVENT: &str = "reminder-response";
/// Tells the app to load the data of the reminders again, so what was done on the phone does not remind here.
const REFRESH_EVENT: &str = "reminders-refresh";
/// Action of a press on the notification itself, as `expo-notifications` calls it.
const DEFAULT_ACTION: &str = "expo.modules.notifications.actions.DEFAULT";

const TICK: Duration = Duration::from_secs(5);
const REFRESH_EVERY: Duration = Duration::from_secs(15 * 60);
/// A reminder missed by more than this (PC asleep or off) is dropped instead of shown.
const MAX_LATE_MS: i64 = 60 * 60 * 1000;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Button {
    id: String,
    label: String,
    /// The window comes to the front when this button is pressed.
    foreground: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Reminder {
    identifier: String,
    /// When it is due, in milliseconds since 1970.
    at: i64,
    title: String,
    body: String,
    buttons: Vec<Button>,
    /// The request as the app made it, handed back unchanged.
    request: Value,
}

/// One press on a notification.
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Press {
    action_identifier: String,
    /// Differs for every shown notification, also when the same reminder comes back.
    delivery: i64,
    request: Value,
}

type Planned = BTreeMap<String, Reminder>;

pub struct ReminderState {
    file: PathBuf,
    planned: Mutex<Planned>,
    presses: Mutex<VecDeque<Press>>,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|error| error.into_inner())
}

impl ReminderState {
    pub fn load(folder: &Path) -> Self {
        let file = folder.join(FILE);
        let planned = Mutex::new(read(&file));
        Self {
            file,
            planned,
            presses: Mutex::default(),
        }
    }

    fn save(&self, planned: &Planned) -> io::Result<()> {
        write_atomically(&self.file, &serde_json::to_vec(planned)?)
    }

    /// Takes what is due out of the plan. Returns what is still worth showing.
    fn take_due(&self, now: i64) -> Vec<Reminder> {
        let mut planned = lock(&self.planned);
        let due: Vec<String> = planned
            .values()
            .filter(|reminder| reminder.at <= now)
            .map(|reminder| reminder.identifier.clone())
            .collect();
        if due.is_empty() {
            return Vec::new();
        }

        let mut shown: Vec<Reminder> = due
            .iter()
            .filter_map(|identifier| planned.remove(identifier))
            .filter(|reminder| now - reminder.at <= MAX_LATE_MS)
            .collect();
        shown.sort_by_key(|reminder| reminder.at);
        if let Err(error) = self.save(&planned) {
            eprintln!("The reminders cannot be saved: {error}");
        }
        shown
    }
}

fn read(file: &Path) -> Planned {
    let parsed = match fs::read(file) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(io::Error::from),
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Planned::new(),
        Err(error) => Err(error),
    };
    // The app plans everything again at its start, so a lost file costs little.
    parsed.unwrap_or_else(|error| {
        eprintln!("The planned reminders cannot be read: {error}");
        Planned::new()
    })
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| {
            i64::try_from(elapsed.as_millis()).unwrap_or(i64::MAX)
        })
}

/// Shows everything that is due. While reminders are off on this PC the due ones are dropped unseen.
fn deliver_due(app: &AppHandle) {
    let now = now_ms();
    let due = app.state::<ReminderState>().take_due(now);
    if !app.state::<SettingsState>().get().reminders {
        return;
    }
    for reminder in due {
        if let Err(error) = show(app, reminder, now) {
            eprintln!("A reminder could not be shown: {error}");
        }
    }
}

fn show(
    app: &AppHandle,
    reminder: Reminder,
    delivery: i64,
) -> tauri_winrt_notification::Result<()> {
    let mut toast = Toast::new(&app.config().identifier)
        .title(&reminder.title)
        .text1(&reminder.body);
    for button in &reminder.buttons {
        toast = toast.add_button(&button.label, &button.id);
    }

    let app = app.clone();
    let Reminder {
        buttons, request, ..
    } = reminder;
    toast
        .on_activated(move |action| {
            press(&app, &buttons, &request, action, delivery);
            Ok(())
        })
        .show()
}

fn press(
    app: &AppHandle,
    buttons: &[Button],
    request: &Value,
    action: Option<String>,
    delivery: i64,
) {
    let opens = match &action {
        None => true,
        Some(id) => buttons
            .iter()
            .any(|button| &button.id == id && button.foreground),
    };
    lock(&app.state::<ReminderState>().presses).push_back(Press {
        action_identifier: action.unwrap_or_else(|| DEFAULT_ACTION.to_string()),
        delivery,
        request: request.clone(),
    });
    if opens {
        main_window::show(app);
    }
    if let Err(error) = app.emit_to(main_window::LABEL, RESPONSE_EVENT, ()) {
        eprintln!("The app was not told about a notification: {error}");
    }
}

/// Watches the clock for the whole run of the app. A thread of Rust, since WebView2 slows the timers of a hidden window.
pub fn start(app: &AppHandle) {
    register_sender(app);
    let app = app.clone();
    thread::spawn(move || {
        let mut since_refresh = Duration::ZERO;
        loop {
            deliver_due(&app);
            thread::sleep(TICK);
            since_refresh += TICK;
            if since_refresh >= REFRESH_EVERY {
                since_refresh = Duration::ZERO;
                if app.state::<SettingsState>().get().reminders {
                    if let Err(error) = app.emit_to(main_window::LABEL, REFRESH_EVENT, ()) {
                        eprintln!("The app was not asked to load again: {error}");
                    }
                }
            }
        }
    });
}

/// Windows only shows notifications of programs it knows by their id: name and icon go into the registry of the user.
fn register_sender(app: &AppHandle) {
    let identifier = &app.config().identifier;
    let subkey = format!(r"Software\Classes\AppUserModelId\{identifier}");
    set_registry_text(&subkey, "DisplayName", &app.package_info().name);

    let icon = app.path().app_data_dir().map(|data| data.join(ICON_FILE));
    match icon {
        Ok(icon) => match write_atomically(&icon, ICON) {
            Ok(()) => set_registry_text(&subkey, "IconUri", &icon.to_string_lossy()),
            Err(error) => eprintln!("The notification icon cannot be written: {error}"),
        },
        Err(error) => eprintln!("There is no folder for the notification icon: {error}"),
    }
}

fn set_registry_text(subkey: &str, name: &str, value: &str) {
    use windows_sys::Win32::System::Registry::{RegSetKeyValueW, HKEY_CURRENT_USER, REG_SZ};

    let wide = |text: &str| -> Vec<u16> { text.encode_utf16().chain([0]).collect() };
    let data = wide(value);
    // SAFETY: all pointers are zero terminated buffers that outlive the call, the length is the one of `data` in bytes.
    let status = unsafe {
        RegSetKeyValueW(
            HKEY_CURRENT_USER,
            wide(subkey).as_ptr(),
            wide(name).as_ptr(),
            REG_SZ,
            data.as_ptr().cast(),
            u32::try_from(data.len() * 2).unwrap_or(0),
        )
    };
    if status != 0 {
        eprintln!("The registry value {name} could not be written (error {status})");
    }
}

#[tauri::command]
pub fn reminder_schedule(
    app: AppHandle,
    state: State<'_, ReminderState>,
    reminder: Reminder,
) -> Result<(), String> {
    {
        let mut planned = lock(&state.planned);
        planned.insert(reminder.identifier.clone(), reminder);
        state.save(&planned).map_err(|error| error.to_string())?;
    }
    // A reminder without a later time shows at once, not at the next tick.
    deliver_due(&app);
    Ok(())
}

#[tauri::command]
pub fn reminder_cancel(
    app: AppHandle,
    state: State<'_, ReminderState>,
    identifier: String,
) -> Result<(), String> {
    // A reminder that just became due still shows: the new plan of the app no longer lists it.
    deliver_due(&app);
    let mut planned = lock(&state.planned);
    if planned.remove(&identifier).is_none() {
        return Ok(());
    }
    state.save(&planned).map_err(|error| error.to_string())
}

/// The requests that are still to come.
#[tauri::command]
pub fn reminder_list(state: State<'_, ReminderState>) -> Vec<Value> {
    lock(&state.planned)
        .values()
        .map(|reminder| reminder.request.clone())
        .collect()
}

/// The next press the app has not seen yet.
#[tauri::command]
pub fn reminder_take_press(state: State<'_, ReminderState>) -> Option<Press> {
    lock(&state.presses).pop_front()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state(test: &str) -> ReminderState {
        let folder =
            std::env::temp_dir().join(format!("om-reminders-{}-{test}", std::process::id()));
        // It may be left over from an earlier run.
        let _ = fs::remove_dir_all(&folder);
        ReminderState::load(&folder)
    }

    fn plan(state: &ReminderState, identifier: &str, at: i64) {
        let mut planned = lock(&state.planned);
        planned.insert(
            identifier.to_string(),
            Reminder {
                identifier: identifier.to_string(),
                at,
                title: "Titel".into(),
                body: String::new(),
                buttons: Vec::new(),
                request: Value::Null,
            },
        );
        state.save(&planned).unwrap();
    }

    fn names(reminders: &[Reminder]) -> Vec<&str> {
        reminders
            .iter()
            .map(|reminder| reminder.identifier.as_str())
            .collect()
    }

    const NOW: i64 = 10 * MAX_LATE_MS;

    #[test]
    fn takes_only_what_is_due_and_only_once() {
        let state = state("due");
        plan(&state, "later", NOW + 1);
        plan(&state, "now", NOW);
        plan(&state, "a-minute-ago", NOW - 60_000);

        assert_eq!(names(&state.take_due(NOW)), ["a-minute-ago", "now"]);
        assert!(state.take_due(NOW).is_empty());
        assert_eq!(lock(&state.planned).len(), 1);
    }

    #[test]
    fn drops_what_was_missed_by_more_than_an_hour() {
        let state = state("old");
        plan(&state, "too-old", NOW - MAX_LATE_MS - 1);
        plan(&state, "just-in-time", NOW - MAX_LATE_MS);

        assert_eq!(names(&state.take_due(NOW)), ["just-in-time"]);
        assert!(lock(&state.planned).is_empty());
    }

    #[test]
    fn keeps_the_plan_over_a_restart() {
        let state = state("restart");
        plan(&state, "later", NOW);

        let again = ReminderState::load(state.file.parent().unwrap());

        assert_eq!(names(&again.take_due(NOW)), ["later"]);
    }
}
