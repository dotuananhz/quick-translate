import { ThemeProvider } from 'next-themes';
import ReactDOM from 'react-dom/client';
import React from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { initStore } from './utils/store';
import { initEnv } from './utils/env';
import App from './App';
import './font.css';
import './style.css';

if (import.meta.env.PROD) {
    document.addEventListener('contextmenu', (e) => e.preventDefault());
}

initStore()
    .then(initEnv)
    .then(() => {
        ReactDOM.createRoot(document.getElementById('root')).render(
            <ThemeProvider
                attribute='class'
                defaultTheme='system'
                enableSystem
            >
                <TooltipProvider delay={400}>
                    <App />
                    <Toaster position='bottom-center' />
                </TooltipProvider>
            </ThemeProvider>
        );
    });
