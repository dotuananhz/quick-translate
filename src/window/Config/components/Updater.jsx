import { relaunch } from '@tauri-apps/plugin-process';
import React, { useEffect, useRef, useState } from 'react';
import { check } from '@tauri-apps/plugin-updater';
import { useTranslation } from 'react-i18next';

import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { appVersion } from '@/utils/env';
import { Section, SwitchRow } from './Settings';

// Looks for a new release on GitHub, and downloads and installs it when the user asks.
export default function Updater() {
    const { t } = useTranslation();
    // idle, checking, latest, available, downloading, installing
    const [state, setState] = useState('idle');
    const [update, setUpdate] = useState(null);
    const [percent, setPercent] = useState(null);
    const [error, setError] = useState('');

    const look = async () => {
        setState('checking');
        setError('');
        try {
            const found = await check({ timeout: 20_000 });
            setUpdate(found);
            setState(found ? 'available' : 'latest');
        } catch (e) {
            setError(t('update.check_failed', { reason: e?.message ?? String(e) }));
            setState('idle');
        }
    };

    const install = async () => {
        setState('downloading');
        setError('');
        setPercent(null);
        let total = 0;
        let received = 0;
        try {
            // On Windows the installer closes the app and starts it again by itself.
            await update.downloadAndInstall((event) => {
                if (event.event === 'Started') total = event.data.contentLength ?? 0;
                if (event.event === 'Progress') {
                    received += event.data.chunkLength;
                    if (total > 0) setPercent(Math.min(100, Math.floor((received / total) * 100)));
                }
                if (event.event === 'Finished') setState('installing');
            });
            await relaunch();
        } catch (e) {
            setError(t('update.install_failed', { reason: e?.message ?? String(e) }));
            setState('available');
        }
    };

    const status = {
        idle: t('update.current', { version: appVersion }),
        checking: t('update.checking'),
        latest: t('update.latest', { version: appVersion }),
        available: t('update.available', { version: update?.version }),
        downloading: percent === null ? t('update.downloading') : `${t('update.downloading')} ${percent}%`,
        installing: t('update.installing'),
    }[state];
    const busy = ['checking', 'downloading', 'installing'].includes(state);

    return (
        <Section title={t('sections.updates')}>
            <div className='px-4 py-3'>
                <div className='flex min-h-8 items-center justify-between gap-5'>
                    <p
                        role='status'
                        className='min-w-0 text-sm'
                    >
                        {status}
                    </p>
                    <Button
                        variant={update ? 'default' : 'secondary'}
                        className='rounded-full px-3.5'
                        disabled={busy}
                        onClick={update ? install : look}
                    >
                        {busy && <Spinner />} {t(update ? 'update.install' : 'update.check')}
                    </Button>
                </div>
                {error !== '' && (
                    <p
                        role='alert'
                        className='mt-1 text-[0.8125rem] break-words text-destructive select-text'
                    >
                        {error}
                    </p>
                )}
                {update?.body && (
                    <p className='mt-2 max-h-40 overflow-y-auto text-[0.8125rem] break-words whitespace-pre-wrap text-muted-foreground select-text'>
                        {update.body}
                    </p>
                )}
            </div>
            <SwitchRow
                k='check_update'
                config='check_update'
                fallback={true}
            />
        </Section>
    );
}
