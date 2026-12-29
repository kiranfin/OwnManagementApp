import { invoke } from "@tauri-apps/api/core";

/** What this PC does with the app, kept by Rust (`src-tauri/src/settings.rs`). Only for the Windows app. */
export type DeviceSettings = {
  autostart: boolean;
  keepRunning: boolean;
  quickEntry: boolean;
  reminders: boolean;
};

export const readDeviceSettings = () => invoke<DeviceSettings>("desktop_settings_get");

/** Answers with all settings as they are afterwards. */
export const changeDeviceSetting = (name: keyof DeviceSettings, value: boolean) => invoke<DeviceSettings>("desktop_settings_set", { name, value });
