import * as DocumentPicker from "expo-document-picker";
import { parseSamsungSleepCsv } from "../utils/sleepCsv";
import type { SessionLike } from "./sleepSessions";

/**
 * Lets the user pick the sleep file of a Samsung Health export and reads its sessions. Resolves to null when the picker
 * was closed, and throws a `SleepFileError` when the file is no sleep export. The copy in the cache is read with `fetch`,
 * which handles local file addresses on Android.
 */
export async function pickSleepSessions(): Promise<SessionLike[] | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false, type: "*/*" });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const text = await (await fetch(asset.uri)).text();
  return parseSamsungSleepCsv(text);
}
