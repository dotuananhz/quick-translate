use crate::config::get;
use log::{info, warn};
use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_updater::UpdaterExt;

/// Title and body of the notification about a new version.
fn message(language: &str, version: &str) -> (String, &'static str) {
    match language {
        "vi" => (
            format!("Có Quick Translate {version}"),
            "Mở Cài đặt > Giới thiệu để cập nhật.",
        ),
        "ja" => (
            format!("Quick Translate {version} を利用できます"),
            "設定 > 情報 から更新できます。",
        ),
        "ko" => (
            format!("Quick Translate {version} 사용 가능"),
            "설정 > 정보에서 업데이트하세요.",
        ),
        "zh_cn" => (
            format!("Quick Translate {version} 可用"),
            "请在 设置 > 关于 中更新。",
        ),
        _ => (
            format!("Quick Translate {version} is available"),
            "Open Settings > About to update.",
        ),
    }
}

/// The updater leaves the downloaded installer in the temp folder, in a folder named
/// "<app name>-<version>-updater-<random>", because the app exits while it installs.
/// Removes those of earlier updates; one still in use stays until the next start.
fn remove_old_installers(app: &AppHandle) {
    let names = [app.package_info().name.as_str(), "quick-translate"];
    let Ok(entries) = std::fs::read_dir(std::env::temp_dir()) else {
        return;
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        let ours = names
            .iter()
            .any(|app| name.starts_with(&format!("{app}-")) && name.contains("-updater-"));
        if ours && entry.path().is_dir() {
            match std::fs::remove_dir_all(entry.path()) {
                Ok(()) => info!("Removed old installer {}", name),
                Err(e) => warn!("Could not remove old installer {}: {}", name, e),
            }
        }
    }
}

/// Looks for a new version in the background and tells the user. Never installs anything.
pub fn check_on_startup(app: AppHandle) {
    remove_old_installers(&app);
    if get("check_update").and_then(|v| v.as_bool()) == Some(false) {
        return;
    }
    tauri::async_runtime::spawn(async move {
        let result = match app.updater() {
            Ok(updater) => updater.check().await,
            Err(e) => Err(e),
        };
        match result {
            Ok(Some(update)) => {
                info!("Version {} is available", update.version);
                let language = get("app_language");
                let language = language.as_ref().and_then(|v| v.as_str()).unwrap_or("en");
                let (title, body) = message(language, &update.version);
                let _ = app.notification().builder().title(title).body(body).show();
            }
            Ok(None) => info!("No new version"),
            Err(e) => warn!("Update check failed: {}", e),
        }
    });
}
