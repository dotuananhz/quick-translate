<img width="96px" src="public/icon.svg" align="left"/>

# Quick Translate

> Translate selected text, typed text and screenshots on your desktop, with Gemini.

![License](https://img.shields.io/badge/license-GPL--3.0--only-black)
![Tauri](https://img.shields.io/badge/Tauri-2-black?logo=tauri)
![Rust](https://img.shields.io/badge/Rust-2024_edition-black?logo=rust&logoColor=white)

<br clear="left"/>

[Tiếng Việt](#tiếng-việt)

<p align="center">
  <img src="docs/screenshots/translate-light.png" width="260" alt="Translation window, light theme"/>
  <img src="docs/screenshots/translate-dark.png" width="260" alt="Translation window, dark theme"/>
</p>
<p align="center">
  <img src="docs/screenshots/settings-light.png" width="420" alt="Settings window, light theme"/>
  <img src="docs/screenshots/settings-dark.png" width="420" alt="Settings window, dark theme"/>
</p>

## Features

-   Translate selected text with a global shortcut, or type text into a translation window
-   Detects the language (offline) and translates into Vietnamese by default; Vietnamese text goes to English
-   Screenshot OCR and screenshot translation
-   Translation by **Gemini** with an API key from Google AI Studio
-   OCR by **Gemini**, falling back to **System OCR** (Windows OCR, macOS Vision, Tesseract on Linux) when it fails
-   Clipboard listening (copied text is translated automatically)
-   Interface in English, Vietnamese, Japanese, Korean and Simplified Chinese
-   Backup and restore of settings and history to a local `.zip` file, without the API key
-   Local HTTP API for other apps
-   Checks for updates at startup and installs them from Settings > About

Create an API key at [Google AI Studio](https://aistudio.google.com/apikey) and enter it under Settings > AI Studio. Check the key, choose a model from the list, then save.
The key is stored unencrypted in the config file of the app. Text and images you process with Gemini are sent to Google.

## Calling it from other apps

The app listens on `http://127.0.0.1:60828` (the port can be changed under Settings > System).

| Request | Action |
| --- | --- |
| `POST /translate` with the text as body | Translate the text |
| `GET /selection_translate` | Translate the selected text |
| `GET /input_translate` | Open an empty translation window |
| `GET /ocr_recognize` | Select an area of the screen and read its text |
| `GET /ocr_translate` | Select an area of the screen and translate its text |
| `GET /config` | Open the settings |

Add `?screenshot=false` to the OCR requests to use the last captured image.

## Building from source

Requirements:

-   Node.js 20 or newer and pnpm 9
-   Rust 1.85 or newer (latest stable recommended, installed with [rustup](https://rustup.rs))
-   Windows: Microsoft C++ Build Tools ("Desktop development with C++") and WebView2
-   Linux:

    ```bash
    sudo apt-get install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf libxdo-dev libxcb1 libxrandr2 libdbus-1-3
    ```

Then:

```bash
pnpm install
pnpm tauri dev     # run in development mode
pnpm tauri build   # build installers into src-tauri/target/release/bundle
```

## Releasing

GitHub Actions builds every push to `main` and every pull request. A tag builds the installers for Windows, macOS and
Linux, signs the updates and publishes a release, which installed apps then find:

1. Set `version` in `package.json` and add a `## <version>` section to `CHANGELOG.md`. It becomes the release notes.
2. Commit, then `git tag v1.0.1` and `git push origin main v1.0.1`.

Once per repository, create the key that signs the updates. Keep the private key and its password: without them,
installed apps cannot be updated anymore.

```bash
pnpm tauri signer generate -w ~/.tauri/quick-translate.key
```

Put the content of `quick-translate.key.pub` into `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`. Under
Settings > Secrets and variables > Actions, add the content of `quick-translate.key` as `TAURI_SIGNING_PRIVATE_KEY`
and the password as `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. The installers are not code signed, so Windows and macOS
show a warning when they are opened.

## Contributing

Issues and pull requests are welcome. Translation strings live in `src/i18n/locales`.

## License

Quick Translate is free software under the **GNU General Public License v3.0 only**.
See [LICENSE](./LICENSE) and [NOTICE](./NOTICE).

## Tiếng Việt

Quick Translate là ứng dụng dịch nhanh trên máy tính (Windows, macOS, Linux): bôi đen văn bản rồi nhấn phím tắt để dịch,
gõ văn bản để dịch, dịch và nhận dạng chữ (OCR) từ ảnh chụp màn hình. Dịch bằng Gemini (cần API key của Google AI Studio), mặc định
dịch sang tiếng Việt. OCR ưu tiên Gemini, lỗi thì dùng OCR của hệ thống. Sao lưu và khôi phục ra file `.zip` trên máy. Phát hành theo giấy phép GPL-3.0.

Dự án dùng Tauri 2 và Rust edition 2024. Build từ mã nguồn: cài Node.js, pnpm 9, Rust stable (qua rustup) và Microsoft C++ Build Tools, rồi chạy
`pnpm install` và `pnpm tauri build`.
