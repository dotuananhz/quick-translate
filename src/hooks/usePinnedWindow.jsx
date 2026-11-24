import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { useEffect, useState } from 'react';

const appWindow = getCurrentWebviewWindow();

// Pin state of a popup window. While it is not pinned and `closeOnBlur` is on,
// the window closes when it loses focus.
export function usePinnedWindow({ closeOnBlur, pinnedByDefault = false }) {
    const [pinned, setPinned] = useState(false);

    const setPin = (value) => {
        appWindow.setAlwaysOnTop(value);
        setPinned(value);
    };

    useEffect(() => {
        if (pinnedByDefault) setPin(true);
    }, [pinnedByDefault]);

    useEffect(() => {
        if (closeOnBlur !== true || pinned) return;
        let timer = null;
        const cancel = () => clearTimeout(timer);
        const listeners = [
            // Dragging on Windows blurs the window for a moment, so wait before closing.
            appWindow.listen('tauri://blur', () => {
                cancel();
                timer = setTimeout(() => appWindow.close(), 100);
            }),
            appWindow.listen('tauri://focus', cancel),
            appWindow.listen('tauri://move', cancel),
        ];
        return () => {
            cancel();
            listeners.forEach((listener) => listener.then((off) => off()));
        };
    }, [closeOnBlur, pinned]);

    return [pinned, () => setPin(!pinned)];
}
