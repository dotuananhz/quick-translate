import { Store } from '@tauri-apps/plugin-store';
import { appConfigDir, join } from '@tauri-apps/api/path';

// Loaded by initStore() before the UI renders. The Rust side opens the same file,
// so both share one in-memory store.
export let store = null;

export async function initStore() {
    store = await Store.load(await join(await appConfigDir(), 'config.json'), { autoSave: false });
}
