import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { useTranslation } from 'react-i18next';
import { listen } from '@tauri-apps/api/event';
import React, { useEffect } from 'react';

import WindowControl from '@/components/WindowControl';
import { osType } from '@/utils/env';
import Appearance from './pages/Appearance';
import Recognize from './pages/Recognize';
import Translate from './pages/Translate';
import AiStudio from './pages/AiStudio';
import SideBar from './components/SideBar';
import System from './pages/System';
import Hotkey from './pages/Hotkey';
import About from './pages/About';
import Data from './pages/Data';

const appWindow = getCurrentWebviewWindow();

const pages = {
    ai: AiStudio,
    translate: Translate,
    ocr: Recognize,
    shortcuts: Hotkey,
    appearance: Appearance,
    system: System,
    data: Data,
    about: About,
};

export default function Config() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const key = useLocation().pathname.slice(1);

    useEffect(() => {
        appWindow.show();
        const listener = listen('open_page', (event) => navigate(`/${event.payload}`));
        return () => void listener.then((off) => off());
    }, []);

    return (
        <div
            className={`flex h-screen w-screen cursor-default overflow-hidden bg-background text-foreground select-none ${
                osType === 'Linux' ? 'rounded-[10px] border' : ''
            }`}
        >
            <aside className='flex h-full w-[200px] shrink-0 flex-col border-r bg-sidebar'>
                <div
                    className='h-8 shrink-0'
                    data-tauri-drag-region='true'
                />
                <SideBar />
            </aside>
            <main className='flex h-full min-w-0 flex-1 flex-col'>
                <header className='flex h-10 shrink-0'>
                    <div
                        className='flex-1'
                        data-tauri-drag-region='true'
                    />
                    {osType !== 'Darwin' && <WindowControl />}
                </header>
                <div className='flex-1 overflow-y-auto px-8 pb-6'>
                    <div className='mx-auto max-w-[680px]'>
                        {key in pages && (
                            <div className='mb-8'>
                                <h1 className='text-[1.375rem] font-medium'>{t(`pages.${key}`)}</h1>
                                <p className='text-sm text-muted-foreground'>{t(`pages.${key}_hint`)}</p>
                            </div>
                        )}
                        <Routes>
                            {Object.entries(pages).map(([path, Page]) => (
                                <Route
                                    key={path}
                                    path={`/${path}`}
                                    element={<Page />}
                                />
                            ))}
                            <Route
                                path='*'
                                element={<Navigate to='/ai' />}
                            />
                        </Routes>
                    </div>
                </div>
            </main>
        </div>
    );
}
