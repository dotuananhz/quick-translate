import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { BrowserRouter } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import React, { useEffect } from 'react';
import { useTheme } from 'next-themes';

import Screenshot from './window/Screenshot';
import Translate from './window/Translate';
import Recognize from './window/Recognize';
import Config from './window/Config';
import { useConfig } from './hooks';
import './i18n';

const appWindow = getCurrentWebviewWindow();

const windows = {
    translate: Translate,
    screenshot: Screenshot,
    recognize: Recognize,
    config: Config,
};

// The bundled Google Sans, with the platform UI font for characters it does not have.
const DEFAULT_FONT = '"Google Sans Variable", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';

// Elements that use Escape (or every key) themselves.
const KEY_OWNERS =
    '[data-slot="dialog-content"], [data-slot="alert-dialog-content"], [data-slot="select-content"], [data-hotkey-input]:focus';

export default function App() {
    const [devMode] = useConfig('dev_mode', false);
    const [appTheme] = useConfig('app_theme', 'system');
    const [appLanguage] = useConfig('app_language', 'en');
    const [appFont] = useConfig('app_font', 'default');
    const [appFallbackFont] = useConfig('app_fallback_font', 'default');
    const [appFontSize] = useConfig('app_font_size', 16);
    const { setTheme } = useTheme();
    const { i18n } = useTranslation();

    useEffect(() => {
        const onKeyDown = (e) => {
            if (document.querySelector(KEY_OWNERS)) return;
            const editing = ['c', 'v', 'x', 'a', 'z', 'y'].includes(e.key.toLowerCase());
            if (e.ctrlKey && !editing) e.preventDefault();
            if (devMode && e.key === 'F12') invoke('open_devtools');
            if (/^F\d+$/.test(e.key)) e.preventDefault();
            if (e.key === 'Escape') appWindow.close();
        };
        // Capture: look for open popups before they close themselves.
        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
    }, [devMode]);

    useEffect(() => {
        if (appTheme !== null) setTheme(appTheme);
    }, [appTheme]);

    useEffect(() => {
        if (appLanguage === null) return;
        i18n.changeLanguage(appLanguage);
        document.documentElement.lang = { zh_cn: 'zh-CN' }[appLanguage] ?? appLanguage;
    }, [appLanguage]);

    useEffect(() => {
        if (appFont === null || appFallbackFont === null) return;
        const fonts = [appFont, appFallbackFont].filter((font) => font !== 'default').map((font) => `"${font}"`);
        document.documentElement.style.fontFamily = [...fonts, DEFAULT_FONT].join(', ');
    }, [appFont, appFallbackFont]);

    useEffect(() => {
        if (appFontSize !== null) document.documentElement.style.fontSize = `${appFontSize}px`;
    }, [appFontSize]);

    const Window = windows[appWindow.label];
    return (
        <BrowserRouter>
            <Window />
        </BrowserRouter>
    );
}
