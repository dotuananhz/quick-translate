//! Keeps the tray and window icons readable: dark on a light taskbar, light on a dark one.
//! macOS recolors its template tray icon itself and has no window icons.

#[cfg(not(target_os = "macos"))]
pub use adaptive::{apply, apply_to_window, tray_icon, watch};

#[cfg(not(target_os = "macos"))]
mod adaptive {
    use crate::tray::TRAY_ID;
    use log::warn;
    use tauri::image::Image;
    use tauri::{AppHandle, Manager, WebviewWindow, include_image};

    pub fn tray_icon(app: &AppHandle) -> Image<'static> {
        if super::taskbar_is_light(app) {
            include_image!("icons/mark-dark-32.png")
        } else {
            include_image!("icons/mark-light-32.png")
        }
    }

    fn window_icon(app: &AppHandle) -> Image<'static> {
        if super::taskbar_is_light(app) {
            include_image!("icons/mark-dark-64.png")
        } else {
            include_image!("icons/mark-light-64.png")
        }
    }

    pub fn apply_to_window(window: &WebviewWindow) {
        if let Err(e) = window.set_icon(window_icon(window.app_handle())) {
            warn!("Failed to set window icon: {}", e);
        }
    }

    /// Set the icons that match the current taskbar color.
    pub fn apply(app: &AppHandle) {
        if let Some(tray) = app.tray_by_id(TRAY_ID) {
            if let Err(e) = tray.set_icon(Some(tray_icon(app))) {
                warn!("Failed to set tray icon: {}", e);
            }
        }
        for window in app.webview_windows().values() {
            apply_to_window(window);
        }
    }

    /// Update the icons whenever the taskbar color changes.
    #[cfg(target_os = "windows")]
    pub fn watch(app: &AppHandle) {
        use super::registry;

        let app = app.clone();
        std::thread::spawn(move || {
            let mut light = registry::taskbar_is_light();
            while registry::wait_for_change(registry::PERSONALIZE).is_ok() {
                let now = registry::taskbar_is_light();
                if now != light {
                    light = now;
                    let handle = app.clone();
                    let _ = app.run_on_main_thread(move || apply(&handle));
                }
            }
            warn!("Stopped watching the taskbar color");
        });
    }

    #[cfg(target_os = "linux")]
    pub fn watch(app: &AppHandle) {
        if let Some(window) = app.get_webview_window("daemon") {
            let app = app.clone();
            window.on_window_event(move |event| {
                if let tauri::WindowEvent::ThemeChanged(_) = event {
                    apply(&app);
                }
            });
        }
    }
}

#[cfg(target_os = "windows")]
fn taskbar_is_light(_app: &tauri::AppHandle) -> bool {
    registry::taskbar_is_light()
}

#[cfg(target_os = "linux")]
fn taskbar_is_light(app: &tauri::AppHandle) -> bool {
    use tauri::Manager;
    app.get_webview_window("daemon")
        .and_then(|window| window.theme().ok())
        .is_none_or(|theme| theme != tauri::Theme::Dark)
}

#[cfg(target_os = "windows")]
mod registry {
    use windows::Win32::Foundation::HANDLE;
    use windows::Win32::System::Registry::{
        HKEY, HKEY_CURRENT_USER, KEY_NOTIFY, REG_NOTIFY_CHANGE_LAST_SET, RRF_RT_REG_DWORD,
        RegCloseKey, RegGetValueW, RegNotifyChangeKeyValue, RegOpenKeyExW,
    };
    use windows::core::{HSTRING, Result, w};

    pub const PERSONALIZE: &str = r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    /// The taskbar can have another mode than apps, so this is not the app theme.
    pub fn taskbar_is_light() -> bool {
        let mut value = 1u32;
        let mut size = size_of::<u32>() as u32;
        // SAFETY: the buffer and its size describe `value`, which outlives the call.
        let _ = unsafe {
            RegGetValueW(
                HKEY_CURRENT_USER,
                &HSTRING::from(PERSONALIZE),
                w!("SystemUsesLightTheme"),
                RRF_RT_REG_DWORD,
                None,
                Some((&raw mut value).cast()),
                Some(&mut size),
            )
        };
        value != 0
    }

    /// Block until a value of the key (below HKEY_CURRENT_USER) changes.
    pub fn wait_for_change(path: &str) -> Result<()> {
        let mut key = HKEY::default();
        // SAFETY: `key` is a valid out pointer, and is closed after the wait.
        unsafe {
            RegOpenKeyExW(
                HKEY_CURRENT_USER,
                &HSTRING::from(path),
                0,
                KEY_NOTIFY,
                &mut key,
            )
            .ok()?;
            let result = RegNotifyChangeKeyValue(
                key,
                false,
                REG_NOTIFY_CHANGE_LAST_SET,
                HANDLE::default(),
                false,
            )
            .ok();
            let _ = RegCloseKey(key);
            result
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use std::process::Command;
        use std::time::Duration;

        const TEST_KEY: &str = r"Software\QuickTranslateTest";

        fn reg(args: &[&str]) -> String {
            let output = Command::new("reg").args(args).output().unwrap();
            String::from_utf8_lossy(&output.stdout).into_owned()
        }

        #[test]
        fn reads_the_taskbar_mode() {
            let key = format!(r"HKCU\{PERSONALIZE}");
            let output = reg(&["query", &key, "/v", "SystemUsesLightTheme"]);
            assert_eq!(taskbar_is_light(), !output.contains("0x0"));
        }

        #[test]
        fn notices_a_change() {
            let key = format!(r"HKCU\{TEST_KEY}");
            reg(&["add", &key, "/v", "a", "/t", "REG_DWORD", "/d", "0", "/f"]);
            let (sender, receiver) = std::sync::mpsc::channel();
            std::thread::spawn(move || sender.send(wait_for_change(TEST_KEY).is_ok()));
            let early = receiver.recv_timeout(Duration::from_millis(500));
            reg(&["add", &key, "/v", "a", "/t", "REG_DWORD", "/d", "1", "/f"]);
            let noticed = receiver.recv_timeout(Duration::from_secs(5));
            reg(&["delete", &key, "/f"]);
            assert!(early.is_err(), "returned before any change");
            assert_eq!(noticed, Ok(true));
        }
    }
}
