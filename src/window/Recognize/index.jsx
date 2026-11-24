import { CopyIcon, LanguagesIcon, PinIcon, RefreshCwIcon, SpaceIcon, WrapTextIcon } from 'lucide-react';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { sendNotification } from '@tauri-apps/plugin-notification';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';

import { languageList, languageName } from '@/utils/language';
import { joinLines, recognize } from '@/utils/ocr';
import { useConfig, usePinnedWindow } from '@/hooks';
import WindowControl from '@/components/WindowControl';
import { Skeleton } from '@/components/ui/skeleton';
import IconButton from '@/components/IconButton';
import { Button } from '@/components/ui/button';
import { errorText } from '@/utils/errors';
import Choice from '@/components/Choice';
import { osType } from '@/utils/env';

const appWindow = getCurrentWebviewWindow();

export default function Recognize() {
    const { t, i18n } = useTranslation();
    const [closeOnBlur] = useConfig('recognize_close_on_blur', false);
    const [autoCopy] = useConfig('recognize_auto_copy', false);
    const [joinOnRead] = useConfig('recognize_delete_newline', false);
    const [hideWindow] = useConfig('recognize_hide_window', false);
    const [defaultLanguage] = useConfig('recognize_language', 'auto');
    const [defaultEngine] = useConfig('recognize_engine', 'gemini');
    const [pinned, togglePin] = usePinnedWindow({ closeOnBlur });

    const [language, setLanguage] = useState('auto');
    const [engine, setEngine] = useState('gemini');
    const [image, setImage] = useState('');
    const [text, setText] = useState('');
    const [notice, setNotice] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const imageRef = useRef(null);
    const runId = useRef(0);

    const ready = [autoCopy, joinOnRead, hideWindow, defaultLanguage, defaultEngine].every((v) => v !== null);

    const run = async (picture, options = { language, engine }) => {
        const id = ++runId.current;
        setText('');
        setNotice('');
        setError(null);
        if (!picture) return;
        setBusy(true);
        try {
            const read = await recognize(picture, options.language, options.engine);
            if (id !== runId.current) return;
            const output = joinOnRead ? joinLines(read.text) : read.text;
            setText(output);
            if (read.fallback) setNotice(t('ocr.fallback', { reason: errorText(read.fallback, t) }));
            else if (output === '') setNotice(t('ocr.no_text'));
            if (autoCopy && output !== '') {
                await writeText(output);
                if (hideWindow) sendNotification({ title: t('translate.copied'), body: output });
            }
        } catch (e) {
            if (id === runId.current) setError(e);
        } finally {
            if (id === runId.current) setBusy(false);
        }
    };

    const load = async () => {
        const picture = await invoke('get_base64');
        setImage(picture);
        if (hideWindow) {
            appWindow.hide();
        } else {
            appWindow.show();
            appWindow.setFocus();
        }
        setLanguage(defaultLanguage);
        setEngine(defaultEngine);
        run(picture, { language: defaultLanguage, engine: defaultEngine });
    };

    const loadRef = useRef(load);
    loadRef.current = load;
    useEffect(() => {
        if (!ready) return;
        loadRef.current();
        const listener = listen('new_image', () => loadRef.current());
        return () => void listener.then((off) => off());
    }, [ready]);

    const change = (options) => {
        setLanguage(options.language);
        setEngine(options.engine);
        run(image, options);
    };

    return (
        <div
            className={`flex h-screen flex-col bg-background text-foreground ${
                osType === 'Linux' ? 'rounded-[10px] border' : ''
            }`}
        >
            <header className='flex h-10 shrink-0 items-center'>
                <IconButton
                    label={t(pinned ? 'window.unpin' : 'window.pin')}
                    aria-pressed={pinned}
                    className={`mx-1.5 ${pinned ? 'bg-accent' : 'text-muted-foreground'}`}
                    onClick={togglePin}
                >
                    <PinIcon className={pinned ? 'fill-current' : ''} />
                </IconButton>
                <div
                    className='h-full flex-1'
                    data-tauri-drag-region='true'
                />
                {osType !== 'Darwin' && <WindowControl />}
            </header>
            <main className='grid min-h-0 flex-1 grid-cols-2 gap-3 px-3'>
                <section className='flex min-h-0 flex-col rounded-xl border'>
                    <div className='min-h-0 flex-1 p-2'>
                        {image !== '' && (
                            <img
                                ref={imageRef}
                                alt={t('ocr.captured_image')}
                                draggable={false}
                                className='h-full w-full object-contain'
                                src={`data:image/png;base64,${image}`}
                            />
                        )}
                    </div>
                    <div className='border-t p-1.5'>
                        <IconButton
                            label={t('ocr.copy_image')}
                            disabled={image === ''}
                            onClick={() =>
                                invoke('copy_img', {
                                    width: imageRef.current.naturalWidth,
                                    height: imageRef.current.naturalHeight,
                                })
                            }
                        >
                            <CopyIcon />
                        </IconButton>
                    </div>
                </section>
                <section className='flex min-h-0 flex-col rounded-xl border'>
                    {busy ? (
                        <div className='flex-1 space-y-3 p-3.5'>
                            <Skeleton className='h-3 w-3/5' />
                            <Skeleton className='h-3 w-4/5' />
                            <Skeleton className='h-3 w-2/5' />
                        </div>
                    ) : error ? (
                        <p className='flex-1 overflow-y-auto p-3.5 text-sm break-words text-destructive select-text'>
                            {errorText(error, t)}
                        </p>
                    ) : (
                        <textarea
                            aria-label={t('ocr.text')}
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className='min-h-0 flex-1 resize-none bg-transparent p-3.5 text-base outline-none'
                        />
                    )}
                    {notice !== '' && <p className='px-3.5 pb-2 text-xs text-muted-foreground'>{notice}</p>}
                    <div className='flex gap-0.5 border-t p-1.5'>
                        <IconButton
                            label={t('common.copy')}
                            disabled={text === ''}
                            onClick={() => writeText(text)}
                        >
                            <CopyIcon />
                        </IconButton>
                        <IconButton
                            label={t('translate.join_lines')}
                            disabled={text === ''}
                            onClick={() => setText(joinLines(text))}
                        >
                            <WrapTextIcon />
                        </IconButton>
                        <IconButton
                            label={t('ocr.remove_spaces')}
                            disabled={text === ''}
                            onClick={() => setText(text.replaceAll(' ', ''))}
                        >
                            <SpaceIcon />
                        </IconButton>
                    </div>
                </section>
            </main>
            <footer className='flex shrink-0 items-center gap-2 p-3'>
                <Choice
                    align='start'
                    label={t('settings.ocr_engine')}
                    value={engine}
                    options={[
                        { value: 'gemini', label: t('ocr.engine_gemini') },
                        { value: 'system', label: t('ocr.engine_system') },
                    ]}
                    onChange={(value) => change({ language, engine: value })}
                />
                <Choice
                    align='start'
                    label={t('settings.ocr_language')}
                    value={language}
                    options={[
                        { value: 'auto', label: t('lang.auto') },
                        ...languageList.map((code) => ({ value: code, label: languageName(code, i18n.language) })),
                    ]}
                    onChange={(value) => change({ language: value, engine })}
                />
                <span className='flex-1' />
                <Button
                    variant='secondary'
                    className='rounded-full px-3.5'
                    disabled={image === '' || busy}
                    onClick={() => run(image)}
                >
                    <RefreshCwIcon /> {t('ocr.recognize')}
                </Button>
                <Button
                    className='rounded-full px-3.5'
                    disabled={text === ''}
                    onClick={() => invoke('translate_text', { text })}
                >
                    <LanguagesIcon /> {t('translate.translate')}
                </Button>
            </footer>
        </div>
    );
}
