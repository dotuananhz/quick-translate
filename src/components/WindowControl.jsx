import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { CopyIcon, MinusIcon, SquareIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';

const appWindow = getCurrentWebviewWindow();

function ControlButton({ label, onClick, className = 'hover:bg-accent', children }) {
    return (
        <button
            type='button'
            aria-label={label}
            onClick={onClick}
            className={`flex h-10 w-[46px] items-center justify-center text-muted-foreground transition-colors ${className}`}
        >
            {children}
        </button>
    );
}

export default function WindowControl() {
    const [maximized, setMaximized] = useState(false);
    const { t } = useTranslation();

    useEffect(() => {
        const listener = appWindow.listen('tauri://resize', async () => setMaximized(await appWindow.isMaximized()));
        return () => void listener.then((off) => off());
    }, []);

    return (
        <div className='flex'>
            <ControlButton
                label={t('window.minimize')}
                onClick={() => appWindow.minimize()}
            >
                <MinusIcon className='size-4' />
            </ControlButton>
            <ControlButton
                label={t(maximized ? 'window.restore' : 'window.maximize')}
                onClick={() => (maximized ? appWindow.unmaximize() : appWindow.maximize())}
            >
                {maximized ? <CopyIcon className='size-3.5 -scale-x-100' /> : <SquareIcon className='size-3.5' />}
            </ControlButton>
            <ControlButton
                label={t('window.close')}
                onClick={() => appWindow.close()}
                className='hover:bg-[#c42b1c] hover:text-white'
            >
                <XIcon className='size-4' />
            </ControlButton>
        </div>
    );
}
