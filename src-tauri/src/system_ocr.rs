use dirs::cache_dir;

#[tauri::command(async)]
#[cfg(target_os = "windows")]
pub fn system_ocr(app_handle: tauri::AppHandle, lang: &str) -> Result<String, String> {
    use windows::Globalization::Language;
    use windows::Graphics::Imaging::BitmapDecoder;
    use windows::Media::Ocr::OcrEngine;
    use windows::Storage::{FileAccessMode, StorageFile};
    use windows::core::HSTRING;

    let mut image_path = cache_dir().ok_or("Get Cache Dir Failed")?;
    image_path.push(&app_handle.config().identifier);
    image_path.push("screenshot_cut.png");
    let path = image_path.to_string_lossy().replace("\\\\?\\", "");

    let bitmap = || -> windows::core::Result<_> {
        let file = StorageFile::GetFileFromPathAsync(&HSTRING::from(path))?.get()?;
        BitmapDecoder::CreateWithIdAsync(
            BitmapDecoder::PngDecoderId()?,
            &file.OpenAsync(FileAccessMode::Read)?.get()?,
        )?
        .get()?
        .GetSoftwareBitmapAsync()?
        .get()
    }()
    .map_err(|e| e.to_string())?;

    let engine = match lang {
        "auto" => OcrEngine::TryCreateFromUserProfileLanguages(),
        _ => Language::CreateLanguage(&HSTRING::from(lang))
            .and_then(|language| OcrEngine::TryCreateFromLanguage(&language)),
    }
    .map_err(|e| {
        if e.to_string().contains("0x00000000") {
            "Language package not installed!\n\nSee: https://learn.microsoft.com/windows/powertoys/text-extractor#supported-languages".to_string()
        } else {
            e.to_string()
        }
    })?;

    engine
        .RecognizeAsync(&bitmap)
        .and_then(|result| result.get())
        .and_then(|result| result.Text())
        .map(|text| text.to_string_lossy())
        .map_err(|e| e.to_string())
}

#[tauri::command(async)]
#[cfg(target_os = "macos")]
pub fn system_ocr(app_handle: tauri::AppHandle, lang: &str) -> Result<String, String> {
    use tauri::Manager;
    use tauri::path::BaseDirectory;

    let mut app_cache_dir_path = cache_dir().expect("Get Cache Dir Failed");
    app_cache_dir_path.push(&app_handle.config().identifier);
    app_cache_dir_path.push("screenshot_cut.png");

    let arch = std::env::consts::ARCH;
    let bin_path = app_handle
        .path()
        .resolve(
            format!("resources/ocr-{arch}-apple-darwin"),
            BaseDirectory::Resource,
        )
        .map_err(|_| "Failed to resolve ocr binary".to_string())?;

    match std::process::Command::new("chmod")
        .arg("+x")
        .arg(bin_path.to_str().unwrap())
        .output()
    {
        Ok(_) => {}
        Err(e) => return Err(e.to_string()),
    }

    let output = match std::process::Command::new(bin_path)
        .arg(app_cache_dir_path.to_str().unwrap())
        .arg(lang)
        .output()
    {
        Ok(v) => v,
        Err(e) => return Err(e.to_string()),
    };

    if output.status.success() {
        let content = String::from_utf8(output.stdout).unwrap_or_default();
        Ok(content)
    } else {
        let content = String::from_utf8(output.stderr).unwrap_or_default();
        Err(content)
    }
}

#[tauri::command(async)]
#[cfg(target_os = "linux")]
pub fn system_ocr(app_handle: tauri::AppHandle, lang: &str) -> Result<String, String> {
    let mut app_cache_dir_path = cache_dir().expect("Get Cache Dir Failed");
    app_cache_dir_path.push(&app_handle.config().identifier);
    app_cache_dir_path.push("screenshot_cut.png");
    let mut args = ["", ""];
    if lang != "auto" {
        args = ["-l", lang];
    }

    let output = match std::process::Command::new("tesseract")
        .arg(app_cache_dir_path.to_str().unwrap())
        .arg("stdout")
        .args(args)
        .output()
    {
        Ok(v) => v,
        Err(e) => {
            if e.to_string().contains("os error 2") {
                return Err("Tesseract not installed!".to_string());
            }
            return Err(e.to_string());
        }
    };
    if output.status.success() {
        let content = String::from_utf8(output.stdout).unwrap_or_default();
        Ok(content)
    } else {
        let content = String::from_utf8(output.stderr).unwrap_or_default();

        if content.contains("data") {
            if lang == "auto" {
                return Err(
                    "Language data not installed!\nPlease try install tesseract-ocr-eng"
                        .to_string(),
                );
            } else {
                return Err(format!(
                    "Language data not installed!\nPlease try install tesseract-ocr-{lang}"
                ));
            }
        }
        Err(content)
    }
}
