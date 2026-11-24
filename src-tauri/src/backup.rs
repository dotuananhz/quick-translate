use crate::APP;
use crate::config::StoreWrapper;
use crate::error::Error;
use serde_json::Value;
use std::io::{Read, Write};
use std::path::PathBuf;
use tauri::Manager;
use zip::read::ZipArchive;
use zip::write::SimpleFileOptions;

const API_KEY: &str = "gemini_api_key";

fn app_config_dir() -> Result<PathBuf, Error> {
    Ok(APP.get().unwrap().path().app_config_dir()?)
}

/// Back up to (`operate = "put"`) or restore from (`operate = "get"`) a local .zip file
/// with config.json and history.db. The API key never leaves this computer: it is left
/// out of backups, and the current one is kept on restore.
#[tauri::command(async)]
pub fn local(operate: &str, path: String) -> Result<(), Error> {
    let dir = app_config_dir()?;
    let state = APP.get().unwrap().state::<StoreWrapper>();
    let store = &state.0;
    match operate {
        "put" => {
            store.save()?;
            let mut config: Value =
                serde_json::from_slice(&std::fs::read(dir.join("config.json"))?)?;
            if let Some(entries) = config.as_object_mut() {
                entries.remove(API_KEY);
            }
            let options =
                SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
            let mut zip = zip::ZipWriter::new(std::fs::File::create(&path)?);
            zip.start_file("config.json", options)?;
            zip.write_all(&serde_json::to_vec_pretty(&config)?)?;
            let history = dir.join("history.db");
            if history.exists() {
                zip.start_file("history.db", options)?;
                zip.write_all(&std::fs::read(history)?)?;
            }
            zip.finish()?;
            Ok(())
        }
        "get" => {
            let mut zip = ZipArchive::new(std::fs::File::open(&path)?)?;
            // Read everything first, so a bad file changes nothing.
            let mut config = Vec::new();
            zip.by_name("config.json")
                .map_err(|_| Error::Error("Invalid backup file: config.json not found".into()))?
                .read_to_end(&mut config)?;
            let mut config: Value = serde_json::from_slice(&config)?;
            let entries = config
                .as_object_mut()
                .ok_or_else(|| Error::Error("Invalid backup file: bad config.json".into()))?;
            match store.get(API_KEY) {
                Some(key) => entries.insert(API_KEY.to_string(), key),
                None => entries.remove(API_KEY),
            };
            let mut history = Vec::new();
            if let Ok(mut file) = zip.by_name("history.db") {
                file.read_to_end(&mut history)?;
            }
            std::fs::write(dir.join("config.json"), serde_json::to_vec_pretty(&config)?)?;
            if !history.is_empty() {
                std::fs::write(dir.join("history.db"), history)?;
            }
            // The store saves itself on exit; make it hold the restored values.
            store.reload()?;
            Ok(())
        }
        _ => Err(Error::Error(
            format!("Unknown operation: {}", operate).into(),
        )),
    }
}
