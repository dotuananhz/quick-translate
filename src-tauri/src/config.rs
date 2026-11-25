use crate::APP;
use dirs::config_dir;
use log::{info, warn};
use serde_json::{Value, json};
use std::sync::Arc;
use tauri::{Manager, Wry};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_store::{Store, StoreBuilder};

pub struct StoreWrapper(pub Arc<Store<Wry>>);

pub fn init_config(app: &mut tauri::App) {
    let config_path = config_dir().unwrap();
    let config_path = config_path.join(app.config().identifier.clone());
    let config_path = config_path.join("config.json");
    info!("Load config from: {:?}", config_path);
    let store = StoreBuilder::new(app.handle(), config_path)
        .build()
        .expect("Failed to create config store");

    match store.reload() {
        Ok(_) => info!("Config loaded"),
        Err(e) => {
            warn!("Config load error: {:?}", e);
            info!("Config not found, creating new config");
        }
    }
    app.manage(StoreWrapper(store));
}

/// App languages that have a translation.
pub const APP_LANGUAGES: [&str; 5] = ["en", "vi", "ja", "ko", "zh_cn"];
const SCHEMA_VERSION: i64 = 3;

/// The system language when the app has it, English otherwise.
pub fn default_app_language() -> &'static str {
    let locale = tauri_plugin_os::locale().unwrap_or_default().to_lowercase();
    match locale.split(['-', '_']).next().unwrap_or("") {
        "vi" => "vi",
        "ja" => "ja",
        "ko" => "ko",
        "zh" => "zh_cn",
        _ => "en",
    }
}

/// Bring settings written by older versions up to date. Call after `is_first_run`,
/// which looks at whether the store is still empty.
pub fn migrate() {
    let state = APP.get().unwrap().state::<StoreWrapper>();
    let store = &state.0;
    let version = store
        .get("schema_version")
        .and_then(|v| v.as_i64())
        .unwrap_or(1);
    if version >= SCHEMA_VERSION {
        return;
    }
    info!("Migrate config from schema {}", version);
    if version < 2 {
        migrate_services(store);
    }
    // Version 3: the app was renamed, and with that its folder.
    let autostart = APP.get().unwrap().autolaunch();
    if autostart.is_enabled().unwrap_or(false) {
        if let Err(e) = autostart.enable() {
            warn!("Failed to update autostart: {}", e);
        }
    }
    store.set("schema_version", json!(SCHEMA_VERSION));
    if let Err(e) = store.save() {
        warn!("Failed to save migrated config: {}", e);
    }
}

fn migrate_services(store: &Store<Wry>) {
    // One API key for translation and OCR instead of service lists and plugins.
    for key in store.keys() {
        if key.starts_with("geminipro") || key.starts_with("gemini_ocr") {
            let old_key = store
                .get(&key)
                .and_then(|v| v["apiKey"].as_str().map(str::to_string))
                .unwrap_or_default();
            if !old_key.is_empty() && store.get("gemini_api_key").is_none() {
                store.set("gemini_api_key", json!(old_key));
            }
            store.delete(&key);
        } else if key.ends_with("_service_list")
            || key.starts_with("plugin")
            || key.starts_with("google")
            || key == "system"
            || key == "translate_detect_engine"
            || key == "transparent"
        {
            store.delete(&key);
        }
    }
    // Simplified Chinese was the default target before.
    if store.get("translate_target_language") == Some(json!("zh_cn")) {
        store.set("translate_target_language", json!("vi"));
    }
    let language = store.get("app_language");
    let known = language
        .as_ref()
        .and_then(|v| v.as_str())
        .is_some_and(|v| APP_LANGUAGES.contains(&v));
    if !known {
        store.delete("app_language");
    }
}

pub fn get(key: &str) -> Option<Value> {
    let state = APP.get().unwrap().state::<StoreWrapper>();
    state.0.get(key)
}

pub fn set<T: serde::ser::Serialize>(key: &str, value: T) {
    let state = APP.get().unwrap().state::<StoreWrapper>();
    state.0.set(key.to_string(), json!(value));
    state.0.save().unwrap();
}

pub fn is_first_run() -> bool {
    let state = APP.get().unwrap().state::<StoreWrapper>();
    state.0.is_empty()
}
