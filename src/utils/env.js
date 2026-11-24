import { type, arch as archFn, version } from '@tauri-apps/plugin-os';
import { getVersion } from '@tauri-apps/api/app';

export let osType = '';
export let arch = '';
export let osVersion = '';
export let appVersion = '';

export async function initEnv() {
    // Keep Tauri v1 names ("Windows_NT", "Darwin", "Linux"); the UI compares against them.
    osType = { windows: 'Windows_NT', macos: 'Darwin', linux: 'Linux' }[type()] ?? type();
    arch = archFn();
    osVersion = version();
    appVersion = await getVersion();
}
