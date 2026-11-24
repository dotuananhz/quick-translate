import { invoke } from '@tauri-apps/api/core';

// Offline detection in Rust. Resolves to a language code, or '' when unsure.
export default async function detect(text) {
    try {
        return await invoke('lang_detect', { text });
    } catch {
        return '';
    }
}
