use crate::clipboard::*;
use crate::config::{default_app_language, get, set};
use crate::window::config_window;
use crate::window::input_translate;
use crate::window::ocr_recognize;
use crate::window::ocr_translate;
use log::{info, warn};
use tauri::menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{TrayIcon, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Wry};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

pub const TRAY_ID: &str = "main";

/// Tray menu labels, in this order:
/// input_translate, clipboard_monitor, auto_copy (submenu), copy_source, copy_target,
/// copy_source_target, copy_disable, ocr_recognize, ocr_translate, config,
/// view_log, restart, quit
type Labels = [&'static str; 13];

fn tray_labels(language: &str) -> Labels {
    match language {
        "vi" => [
            "Gõ để dịch",
            "Theo dõi clipboard",
            "Tự động sao chép",
            "Văn bản gốc",
            "Bản dịch",
            "Văn bản gốc và bản dịch",
            "Tắt",
            "Đọc chữ trên màn hình",
            "Dịch chữ trên màn hình",
            "Cài đặt",
            "Xem nhật ký",
            "Khởi động lại",
            "Thoát",
        ],
        "zh_cn" => [
            "输入翻译",
            "监听剪贴板",
            "自动复制",
            "原文",
            "译文",
            "原文+译文",
            "关闭",
            "文字识别",
            "截图翻译",
            "设置",
            "查看日志",
            "重启应用",
            "退出",
        ],
        "ja" => [
            "入力して翻訳",
            "クリップボードを監視する",
            "自動コピー",
            "原文",
            "訳文",
            "原文+訳文",
            "オフ",
            "テキスト認識",
            "スクリーンショットの翻訳",
            "設定",
            "ログを見る",
            "再起動",
            "終了",
        ],
        "ko" => [
            "입력 번역",
            "클립보드 감시",
            "자동 복사",
            "원문",
            "번역문",
            "원문+번역문",
            "끄기",
            "화면 텍스트 읽기",
            "화면 텍스트 번역",
            "설정",
            "로그 보기",
            "다시 시작",
            "종료",
        ],
        _ => [
            "Input Translate",
            "Clipboard Monitor",
            "Auto Copy",
            "Source",
            "Target",
            "Source+Target",
            "Disable",
            "OCR Recognize",
            "OCR Translate",
            "Config",
            "View Log",
            "Restart",
            "Quit",
        ],
    }
}

/// Create the tray icon once at startup. `update_tray` fills in the menu.
pub fn create_tray(app: &AppHandle) -> tauri::Result<TrayIcon> {
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .show_menu_on_left_click(cfg!(not(target_os = "windows")))
        .on_menu_event(tray_menu_event_handler)
        .on_tray_icon_event(tray_icon_event_handler);
    #[cfg(target_os = "macos")]
    {
        builder = builder
            .icon(tauri::include_image!("icons/tray-template.png"))
            .icon_as_template(true);
    }
    #[cfg(not(target_os = "macos"))]
    {
        builder = builder.icon(crate::theme::tray_icon(app));
    }
    builder.build(app)
}

fn build_menu(
    app: &AppHandle,
    language: &str,
    copy_mode: &str,
    clipboard_monitor: bool,
) -> tauri::Result<Menu<Wry>> {
    let l = tray_labels(language);
    let item = |id: &str, text: &str| MenuItem::with_id(app, id, text, true, None::<&str>);
    let check = |id: &str, text: &str, checked: bool| {
        CheckMenuItem::with_id(app, id, text, true, checked, None::<&str>)
    };
    let separator = || PredefinedMenuItem::separator(app);

    let auto_copy = Submenu::with_items(
        app,
        l[2],
        true,
        &[
            &check("copy_source", l[3], copy_mode == "source")?,
            &check("copy_target", l[4], copy_mode == "target")?,
            &check("copy_source_target", l[5], copy_mode == "source_target")?,
            &separator()?,
            &check("copy_disable", l[6], copy_mode == "disable")?,
        ],
    )?;

    Menu::with_items(
        app,
        &[
            &item("input_translate", l[0])?,
            &check("clipboard_monitor", l[1], clipboard_monitor)?,
            &auto_copy,
            &separator()?,
            &item("ocr_recognize", l[7])?,
            &item("ocr_translate", l[8])?,
            &separator()?,
            &item("config", l[9])?,
            &item("view_log", l[10])?,
            &separator()?,
            &item("restart", l[11])?,
            &item("quit", l[12])?,
        ],
    )
}

#[tauri::command]
pub fn update_tray(app_handle: tauri::AppHandle, mut language: String, mut copy_mode: String) {
    if language.is_empty() {
        language = match get("app_language") {
            Some(v) => v.as_str().unwrap().to_string(),
            None => {
                let language = default_app_language();
                set("app_language", language);
                language.to_string()
            }
        };
    }
    if copy_mode.is_empty() {
        copy_mode = match get("translate_auto_copy") {
            Some(v) => v.as_str().unwrap().to_string(),
            None => {
                set("translate_auto_copy", "disable");
                "disable".to_string()
            }
        };
    }

    info!(
        "Update tray with language: {}, copy mode: {}",
        language, copy_mode
    );

    let enable_clipboard_monitor = match get("clipboard_monitor") {
        Some(v) => v.as_bool().unwrap(),
        None => {
            set("clipboard_monitor", false);
            false
        }
    };

    let Some(tray) = app_handle.tray_by_id(TRAY_ID) else {
        warn!("Tray icon not found");
        return;
    };
    match build_menu(&app_handle, &language, &copy_mode, enable_clipboard_monitor) {
        Ok(menu) => {
            let _ = tray.set_menu(Some(menu));
        }
        Err(e) => warn!("Failed to build tray menu: {}", e),
    }
    #[cfg(not(target_os = "linux"))]
    let _ = tray.set_tooltip(Some(format!(
        "Quick Translate {}",
        app_handle.package_info().version
    )));
}

fn tray_menu_event_handler(app: &AppHandle, event: MenuEvent) {
    match event.id().as_ref() {
        "input_translate" => on_input_translate_click(),
        "copy_source" => on_auto_copy_click(app, "source"),
        "clipboard_monitor" => on_clipboard_monitor_click(app),
        "copy_target" => on_auto_copy_click(app, "target"),
        "copy_source_target" => on_auto_copy_click(app, "source_target"),
        "copy_disable" => on_auto_copy_click(app, "disable"),
        "ocr_recognize" => on_ocr_recognize_click(),
        "ocr_translate" => on_ocr_translate_click(),
        "config" => on_config_click(),
        "view_log" => on_view_log_click(app),
        "restart" => on_restart_click(app),
        "quit" => on_quit_click(app),
        _ => {}
    }
}

#[allow(unused_variables)]
fn tray_icon_event_handler(tray: &TrayIcon, event: TrayIconEvent) {
    #[cfg(target_os = "windows")]
    if let TrayIconEvent::Click {
        button: tauri::tray::MouseButton::Left,
        button_state: tauri::tray::MouseButtonState::Up,
        ..
    } = event
    {
        on_tray_click();
    }
}

#[cfg(target_os = "windows")]
fn on_tray_click() {
    let event = match get("tray_click_event") {
        Some(v) => v.as_str().unwrap().to_string(),
        None => {
            set("tray_click_event", "config");
            "config".to_string()
        }
    };
    match event.as_str() {
        "config" => config_window(),
        "translate" => input_translate(),
        "ocr_recognize" => ocr_recognize(),
        "ocr_translate" => ocr_translate(),
        "disable" => {}
        _ => config_window(),
    }
}
fn on_input_translate_click() {
    input_translate();
}
fn on_clipboard_monitor_click(app: &AppHandle) {
    let enable_clipboard_monitor = match get("clipboard_monitor") {
        Some(v) => v.as_bool().unwrap(),
        None => {
            set("clipboard_monitor", false);
            false
        }
    };
    let current = !enable_clipboard_monitor;
    // Update Config File
    set("clipboard_monitor", current);
    // Update State and Start Monitor
    let state = app.state::<ClipboardMonitorEnableWrapper>();
    state
        .0
        .lock()
        .unwrap()
        .replace_range(.., &current.to_string());
    if current {
        start_clipboard_monitor(app.clone());
    }
    // Rebuild the menu so the check marks match the config
    update_tray(app.clone(), "".to_string(), "".to_string());
}
fn on_auto_copy_click(app: &AppHandle, mode: &str) {
    info!("Set copy mode to: {}", mode);
    set("translate_auto_copy", mode);
    app.emit("translate_auto_copy_changed", mode).unwrap();
    update_tray(app.clone(), "".to_string(), mode.to_string());
}
fn on_ocr_recognize_click() {
    ocr_recognize();
}
fn on_ocr_translate_click() {
    ocr_translate();
}

fn on_config_click() {
    config_window();
}

#[allow(deprecated)]
fn on_view_log_click(app: &AppHandle) {
    use tauri_plugin_shell::ShellExt;
    match app.path().app_log_dir() {
        Ok(log_path) => {
            if let Err(e) = app.shell().open(log_path.to_string_lossy(), None) {
                warn!("Failed to open log dir: {}", e);
            }
        }
        Err(e) => warn!("Failed to get log dir: {}", e),
    }
}
fn on_restart_click(app: &AppHandle) {
    info!("============== Restart App ==============");
    app.restart();
}
fn on_quit_click(app: &AppHandle) {
    let _ = app.global_shortcut().unregister_all();
    info!("============== Quit App ==============");
    app.exit(0);
}
