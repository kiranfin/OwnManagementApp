//! Tokens and settings of the app (the stand-in for `expo-secure-store`, see `src/web/secureStore.ts`).
//! One file per key in the app data folder, encrypted with Windows DPAPI, so only the signed in Windows user can read it.
//! The Credential Manager is not used: its limit of 2.5 KB is too small for the saved accounts.

use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};
use std::{fs, ptr, slice};

use tauri::{AppHandle, Manager};
use windows_sys::Win32::Foundation::LocalFree;
use windows_sys::Win32::Security::Cryptography::{
    CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
};

const FOLDER: &str = "secrets";

#[derive(Clone, Copy)]
enum Direction {
    Protect,
    Unprotect,
}

/// Runs `input` through DPAPI, which ties the result to the Windows account.
fn dpapi(input: &[u8], direction: Direction) -> io::Result<Vec<u8>> {
    let source = CRYPT_INTEGER_BLOB {
        cbData: u32::try_from(input.len()).map_err(io::Error::other)?,
        // The API takes a mutable pointer but only reads from it.
        pbData: input.as_ptr().cast_mut(),
    };
    let mut target = CRYPT_INTEGER_BLOB {
        cbData: 0,
        pbData: ptr::null_mut(),
    };

    // SAFETY: `source` points to `input`, which outlives the call, and `target` is filled by the call.
    let succeeded = unsafe {
        match direction {
            Direction::Protect => CryptProtectData(
                &source,
                ptr::null(),
                ptr::null(),
                ptr::null(),
                ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut target,
            ),
            Direction::Unprotect => CryptUnprotectData(
                &source,
                ptr::null_mut(),
                ptr::null(),
                ptr::null(),
                ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut target,
            ),
        }
    };
    if succeeded == 0 {
        return Err(io::Error::last_os_error());
    }

    // SAFETY: on success `target` holds `cbData` bytes that the API allocated and that are freed exactly once here.
    let output = unsafe { slice::from_raw_parts(target.pbData, target.cbData as usize) }.to_vec();
    unsafe { LocalFree(target.pbData.cast()) };
    Ok(output)
}

/// The file of a key. The key is written as hex, so any character in it gives a valid file name.
fn file_of(folder: &Path, key: &str) -> PathBuf {
    let name: String = key.bytes().map(|byte| format!("{byte:02x}")).collect();
    folder.join(name)
}

fn read(folder: &Path, key: &str) -> io::Result<Option<String>> {
    let encrypted = match fs::read(file_of(folder, key)) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(error),
    };

    // A file that cannot be decrypted (damaged, or copied from another Windows account) counts as not stored:
    // the app then asks to sign in again instead of failing at every start.
    match dpapi(&encrypted, Direction::Unprotect).map(String::from_utf8) {
        Ok(Ok(value)) => Ok(Some(value)),
        Ok(Err(error)) => {
            eprintln!("A stored value is not text and is ignored: {error}");
            Ok(None)
        }
        Err(error) => {
            eprintln!("A stored value cannot be decrypted and is ignored: {error}");
            Ok(None)
        }
    }
}

fn write(folder: &Path, key: &str, value: &str) -> io::Result<()> {
    let encrypted = dpapi(value.as_bytes(), Direction::Protect)?;
    let file = file_of(folder, key);
    let draft = file.with_extension("new");

    fs::create_dir_all(folder)?;
    fs::write(&draft, encrypted)?;
    // Replacing by renaming keeps the old value when the app ends in the middle of a write.
    fs::rename(draft, file)
}

fn remove(folder: &Path, key: &str) -> io::Result<()> {
    match fs::remove_file(file_of(folder, key)) {
        Err(error) if error.kind() != ErrorKind::NotFound => Err(error),
        _ => Ok(()),
    }
}

fn folder_of(app: &AppHandle) -> Result<PathBuf, String> {
    let data = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    Ok(data.join(FOLDER))
}

#[tauri::command]
pub fn secret_get(app: AppHandle, key: String) -> Result<Option<String>, String> {
    read(&folder_of(&app)?, &key).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn secret_set(app: AppHandle, key: String, value: String) -> Result<(), String> {
    write(&folder_of(&app)?, &key, &value).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn secret_delete(app: AppHandle, key: String) -> Result<(), String> {
    remove(&folder_of(&app)?, &key).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// An empty folder of its own for one test.
    fn folder(test: &str) -> PathBuf {
        let folder = std::env::temp_dir().join(format!("om-secrets-{}-{test}", std::process::id()));
        // It may be left over from an earlier run.
        let _ = fs::remove_dir_all(&folder);
        folder
    }

    #[test]
    fn keeps_a_value_and_does_not_store_it_readable() {
        let folder = folder("keep");
        let value = "eyJhbGciOiJIUzI1NiJ9.a-refresh-token";

        write(&folder, "own_management_refresh_token", value).unwrap();

        let stored = fs::read(file_of(&folder, "own_management_refresh_token")).unwrap();
        assert!(!stored
            .windows(8)
            .any(|part| value.as_bytes().windows(8).any(|secret| secret == part)));
        assert_eq!(
            read(&folder, "own_management_refresh_token")
                .unwrap()
                .as_deref(),
            Some(value)
        );
    }

    #[test]
    fn replaces_and_removes_a_value() {
        let folder = folder("replace");

        write(&folder, "key", "first").unwrap();
        write(&folder, "key", "second").unwrap();
        assert_eq!(read(&folder, "key").unwrap().as_deref(), Some("second"));

        remove(&folder, "key").unwrap();
        remove(&folder, "key").unwrap();
        assert_eq!(read(&folder, "key").unwrap(), None);
    }

    #[test]
    fn holds_more_than_the_credential_manager_could() {
        let folder = folder("large");
        let accounts = "a".repeat(20_000);

        write(&folder, "accounts", &accounts).unwrap();

        assert_eq!(read(&folder, "accounts").unwrap(), Some(accounts));
    }

    #[test]
    fn ignores_a_file_that_cannot_be_decrypted() {
        let folder = folder("damaged");
        fs::create_dir_all(&folder).unwrap();
        fs::write(file_of(&folder, "key"), b"not encrypted").unwrap();

        assert_eq!(read(&folder, "key").unwrap(), None);
    }

    #[test]
    fn makes_a_file_name_of_any_key() {
        assert_eq!(
            file_of(Path::new("x"), "a:/\\").file_name().unwrap(),
            "613a2f5c"
        );
    }
}
