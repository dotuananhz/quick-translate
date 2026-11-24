use std::path::Path;

/// Saves the content of the monitor at this position. Returns false when it is another monitor.
#[cfg(target_os = "windows")]
fn capture(x: i32, y: i32, path: &Path) -> bool {
    use screenshots::{Compression, Screen};

    for screen in Screen::all().unwrap() {
        let info = screen.display_info;
        log::info!("Screen: {:?}", info);
        if info.x == x && info.y == y {
            let image = screen.capture().unwrap();
            std::fs::write(path, image.to_png(Compression::Fast).unwrap()).unwrap();
            return true;
        }
    }
    false
}

#[cfg(target_os = "linux")]
fn capture(x: i32, y: i32, path: &Path) -> bool {
    for monitor in xcap::Monitor::all().unwrap() {
        let position = (monitor.x().unwrap_or(0), monitor.y().unwrap_or(0));
        log::info!("Screen: {:?}", position);
        if position == (x, y) {
            monitor.capture_image().unwrap().save(path).unwrap();
            return true;
        }
    }
    false
}

/// macOS selects and captures an area with its own tool, see `ocr_recognize`.
#[cfg(target_os = "macos")]
fn capture(_x: i32, _y: i32, _path: &Path) -> bool {
    false
}

#[tauri::command]
pub fn screenshot(x: i32, y: i32) {
    use crate::APP;
    use dirs::cache_dir;
    use std::fs;

    log::info!("Screenshot screen with position: x={}, y={}", x, y);
    let handle = APP.get().unwrap();
    let mut path = cache_dir().expect("Get Cache Dir Failed");
    path.push(&handle.config().identifier);
    if !path.exists() {
        // Create the folder
        fs::create_dir_all(&path).expect("Create Cache Dir Failed");
    }
    path.push("screenshot.png");
    if !capture(x, y, &path) {
        log::warn!("No screen at this position");
    }
}
