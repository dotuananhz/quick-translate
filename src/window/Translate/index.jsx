import {
    ArrowLeftRightIcon,
    CopyIcon,
    EraserIcon,
    LanguagesIcon,
    PinIcon,
    RefreshCwIcon,
    RepeatIcon,
    SettingsIcon,
    WrapTextIcon,
    XIcon,
} from 'lucide-react';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import { sendNotification } from '@tauri-apps/plugin-notification';
import { error as logError } from '@tauri-apps/plugin-log';
import { currentMonitor } from '@tauri-apps/api/window';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';

import { languageList, languageName } from '@/utils/language';
import { joinLines, recognize } from '@/utils/ocr';
import { useConfig, usePinnedWindow } from '@/hooks';
import { transformVarName } from '@/utils/var_name';
import IconButton from '@/components/IconButton';
import { addHistory } from '@/utils/history';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { errorText } from '@/utils/errors';
import { Badge } from '@/components/ui/badge';
import Choice from '@/components/Choice';
import { translate } from '@/utils/gemini';
import detect from '@/utils/lang_detect';
import { store } from '@/utils/store';
import { osType } from '@/utils/env';

const appWindow = getCurrentWebviewWindow();

// The window and both boxes keep their height: long text scrolls inside its box.
const BOX = 'flex min-h-0 flex-1 basis-0 flex-col overflow-hidden rounded-xl border focus-within:border-ring';

// Saves window geometry (in logical pixels) shortly after it changes.
function useSavedGeometry(enabled, event, read) {
    useEffect(() => {
        if (!enabled) return;
        let timer = null;
        const listener = appWindow.listen(event, () => {
            clearTimeout(timer);
            timer = setTimeout(async () => {
                const factor = (await currentMonitor()).scaleFactor;
                for (const [key, value] of Object.entries(await read(factor))) {
                    await store.set(key, Math.trunc(value));
                }
                await store.save();
            }, 100);
        });
        return () => {
            clearTimeout(timer);
            listener.then((off) => off());
        };
    }, [enabled]);
}

export default function Translate() {
    const { t, i18n } = useTranslation();
    const [closeOnBlur] = useConfig('translate_close_on_blur', true);
    const [alwaysOnTop] = useConfig('translate_always_on_top', false);
    const [windowPosition] = useConfig('translate_window_position', 'mouse');
    const [rememberSize] = useConfig('translate_remember_window_size', false);
    const [defaultSource, setDefaultSource] = useConfig('translate_source_language', 'auto');
    const [defaultTarget, setDefaultTarget] = useConfig('translate_target_language', 'vi');
    const [secondLanguage] = useConfig('translate_second_language', 'en');
    const [rememberLanguage] = useConfig('translate_remember_language', false);
    const [autoCopy] = useConfig('translate_auto_copy', 'disable');
    const [joinOnPaste] = useConfig('translate_delete_newline', false);
    const [incremental] = useConfig('incremental_translate', false);
    const [dynamic] = useConfig('dynamic_translate', false);
    const [historyDisabled] = useConfig('history_disable', false);
    const [hideWindow] = useConfig('translate_hide_window', false);
    const [hideSource] = useConfig('hide_source', false);
    const [hideLanguage] = useConfig('hide_language', false);
    const [ocrLanguage] = useConfig('recognize_language', 'auto');
    const [ocrEngine] = useConfig('recognize_engine', 'gemini');
    const [clipboardMonitor] = useConfig('clipboard_monitor', false);
    const [pinned, togglePin] = usePinnedWindow({ closeOnBlur, pinnedByDefault: alwaysOnTop === true });

    const [text, setText] = useState('');
    const [source, setSource] = useState('auto');
    const [target, setTarget] = useState('vi');
    const [detected, setDetected] = useState('');
    const [result, setResult] = useState('');
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const [inputMode, setInputMode] = useState(false);
    const inputRef = useRef(null);
    const runId = useRef(0);
    const typingTimer = useRef(null);

    const ready = [
        defaultSource,
        defaultTarget,
        secondLanguage,
        rememberLanguage,
        autoCopy,
        joinOnPaste,
        incremental,
        historyDisabled,
        hideWindow,
        ocrLanguage,
        ocrEngine,
        clipboardMonitor,
    ].every((value) => value !== null);

    const position = useRef(null);
    position.current = async (factor) => {
        const { x, y } = (await appWindow.outerPosition()).toLogical(factor);
        return { translate_window_position_x: x, translate_window_position_y: y };
    };
    useSavedGeometry(windowPosition === 'pre_state', 'tauri://move', (factor) => position.current(factor));
    useSavedGeometry(rememberSize === true, 'tauri://resize', async (factor) => {
        const { width } = (await appWindow.innerSize()).toLogical(factor);
        return { translate_window_width: width };
    });

    const copy = async (value) => {
        await writeText(value);
        if (hideWindow) sendNotification({ title: t('translate.copied'), body: value });
    };

    const run = async (input, { from = source, to = target } = {}) => {
        const id = ++runId.current;
        const current = () => id === runId.current;
        clearTimeout(typingTimer.current);
        setResult('');
        setError(null);
        setDetected('');
        input = input.trim();
        if (input === '') {
            setBusy(false);
            return;
        }
        setBusy(true);
        try {
            const language = from === 'auto' ? await detect(input) : from;
            if (!current()) return;
            if (from === 'auto') setDetected(language);
            // Text that is already in the target language goes to the second language instead.
            const other = secondLanguage !== to ? secondLanguage : defaultTarget;
            const output = language === to ? other : to;
            if (autoCopy === 'source' && !clipboardMonitor) await copy(input);
            const translation = await translate(input, {
                from,
                to: output,
                onText: (partial) => current() && setResult(partial),
            });
            if (!current()) return;
            setResult(translation);
            if (!clipboardMonitor) {
                if (autoCopy === 'target') await copy(translation);
                if (autoCopy === 'source_target') await copy(`${input}\n\n${translation}`);
            }
            if (!historyDisabled) await addHistory(input, language, output, translation);
        } catch (e) {
            logError(`Translate: ${e?.code ?? ''} ${e?.message ?? e}`);
            if (current()) setError(e);
        } finally {
            if (current()) setBusy(false);
        }
    };

    const accept = (incoming, options) => {
        const cleaned = joinOnPaste ? joinLines(incoming) : incoming;
        const next = incremental && text !== '' ? `${text} ${cleaned}` : cleaned;
        setText(next);
        run(next, options);
    };

    // Text sent by the Rust side: a selection, or a marker for typed or captured text.
    const receive = async (message) => {
        message = message.trim();
        setNotice('');
        setInputMode(message === '[INPUT_TRANSLATE]');
        if (hideWindow && message !== '[INPUT_TRANSLATE]') {
            appWindow.hide();
        } else {
            appWindow.show();
            appWindow.setFocus();
        }
        if (message === '[INPUT_TRANSLATE]') {
            setText('');
            run('');
            inputRef.current?.focus();
        } else if (message === '[IMAGE_TRANSLATE]') {
            const id = ++runId.current;
            setText('');
            setResult('');
            setError(null);
            setDetected('');
            setBusy(true);
            try {
                const image = await invoke('get_base64');
                const { text: read, fallback } = await recognize(image, ocrLanguage, ocrEngine);
                if (id !== runId.current) return;
                if (fallback) setNotice(t('ocr.fallback', { reason: errorText(fallback, t) }));
                setBusy(false);
                accept(read);
            } catch (e) {
                if (id !== runId.current) return;
                setBusy(false);
                setError(e);
            }
        } else {
            accept(message);
        }
    };

    useEffect(() => {
        if (defaultSource) setSource(defaultSource);
    }, [defaultSource]);
    useEffect(() => {
        if (defaultTarget) setTarget(defaultTarget);
    }, [defaultTarget]);

    const receiveRef = useRef(receive);
    receiveRef.current = receive;
    useEffect(() => {
        if (!ready) return;
        invoke('get_text').then((message) => receiveRef.current(message));
        const listener = listen('new_text', (event) => receiveRef.current(event.payload));
        return () => void listener.then((off) => off());
    }, [ready]);

    const changeLanguages = (from, to) => {
        setSource(from);
        setTarget(to);
        if (rememberLanguage) {
            setDefaultSource(from);
            setDefaultTarget(to);
        }
        run(text, { from, to });
    };

    const swap = () => {
        if (source !== 'auto') return changeLanguages(target, source);
        const other = target === defaultTarget ? detected || secondLanguage : defaultTarget;
        changeLanguages('auto', other === target ? secondLanguage : other);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            run(text);
        }
        if (e.altKey && e.shiftKey && e.code === 'KeyU') {
            const { selectionStart: start, selectionEnd: end } = e.currentTarget;
            setText(text.slice(0, start) + transformVarName(text.slice(start, end)) + text.slice(end));
        }
    };

    const onType = (value) => {
        setText(value);
        setDetected('');
        clearTimeout(typingTimer.current);
        if (dynamic) typingTimer.current = setTimeout(() => runRef.current(value), 1000);
    };
    const runRef = useRef(run);
    runRef.current = run;

    const languages = languageList.map((code) => ({ value: code, label: languageName(code, i18n.language) }));
    const showSource = !hideSource || inputMode;

    return (
        <div
            className={`flex h-screen w-screen flex-col bg-background text-foreground ${
                osType === 'Linux' ? 'rounded-[10px] border' : ''
            }`}
        >
            <header className='flex h-10 shrink-0 items-center px-1.5'>
                <IconButton
                    label={t(pinned ? 'window.unpin' : 'window.pin')}
                    aria-pressed={pinned}
                    className={pinned ? 'bg-accent' : 'text-muted-foreground'}
                    onClick={togglePin}
                >
                    <PinIcon className={pinned ? 'fill-current' : ''} />
                </IconButton>
                <div
                    className='h-full flex-1'
                    data-tauri-drag-region='true'
                />
                {osType !== 'Darwin' && (
                    <IconButton
                        label={t('window.close')}
                        className='text-muted-foreground'
                        onClick={() => appWindow.close()}
                    >
                        <XIcon />
                    </IconButton>
                )}
            </header>
            <main className='flex min-h-0 flex-1 flex-col gap-2 px-2.5 pb-2.5'>
                {showSource && (
                    <section className={BOX}>
                        <textarea
                            autoFocus
                            ref={inputRef}
                            aria-label={t('translate.source_text')}
                            placeholder={t('translate.placeholder')}
                            className='block min-h-0 w-full flex-1 resize-none overflow-y-auto bg-transparent px-3.5 py-3 text-base outline-none placeholder:text-muted-foreground'
                            value={text}
                            onKeyDown={onKeyDown}
                            onChange={(e) => onType(e.target.value)}
                        />
                        <div className='flex shrink-0 items-center gap-0.5 border-t p-1.5'>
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
                                onClick={() => {
                                    const joined = joinLines(text);
                                    setText(joined);
                                    run(joined);
                                }}
                            >
                                <WrapTextIcon />
                            </IconButton>
                            <IconButton
                                label={t('common.clear')}
                                disabled={text === ''}
                                onClick={() => {
                                    setText('');
                                    run('');
                                    inputRef.current?.focus();
                                }}
                            >
                                <EraserIcon />
                            </IconButton>
                            {detected !== '' && (
                                <Badge
                                    variant='secondary'
                                    className='ml-1'
                                >
                                    {languageName(detected, i18n.language)}
                                </Badge>
                            )}
                            <span className='flex-1' />
                            <IconButton
                                label={t('translate.translate')}
                                className='text-primary'
                                disabled={text.trim() === ''}
                                onClick={() => run(text)}
                            >
                                <LanguagesIcon />
                            </IconButton>
                        </div>
                    </section>
                )}
                {!hideLanguage && (
                    <section className='flex shrink-0 items-center justify-between gap-1'>
                        <Choice
                            size='sm'
                            align='start'
                            className='min-w-0 shrink'
                            label={t('settings.source_language')}
                            value={source}
                            options={[{ value: 'auto', label: t('lang.auto') }, ...languages]}
                            onChange={(value) => changeLanguages(value, target)}
                        />
                        <IconButton
                            label={t('translate.swap')}
                            className='text-muted-foreground'
                            onClick={swap}
                        >
                            <ArrowLeftRightIcon />
                        </IconButton>
                        <Choice
                            size='sm'
                            className='min-w-0 shrink'
                            label={t('settings.target_language')}
                            value={target}
                            options={languages}
                            onChange={(value) => changeLanguages(source, value)}
                        />
                    </section>
                )}
                <section
                    aria-live='polite'
                    className={BOX}
                >
                    <div
                        tabIndex={0}
                        role='region'
                        aria-label={t('translate.translation')}
                        className='min-h-0 flex-1 overflow-y-auto px-3.5 py-3 outline-none'
                    >
                        {result !== '' && (
                            <p className='text-base break-words whitespace-pre-wrap select-text'>{result}</p>
                        )}
                        {busy && result === '' && (
                            <p className='flex items-center gap-2 text-sm text-muted-foreground'>
                                <Spinner /> {t('translate.translating')}
                            </p>
                        )}
                        {error && (
                            <p className='text-sm break-words text-destructive select-text'>{errorText(error, t)}</p>
                        )}
                        {!busy && !error && result === '' && (
                            <p className='text-base text-muted-foreground'>{t('translate.translation')}</p>
                        )}
                        {notice !== '' && <p className='mt-2 text-xs text-muted-foreground'>{notice}</p>}
                    </div>
                    <div className='flex shrink-0 items-center gap-0.5 border-t p-1.5'>
                        <IconButton
                            label={t('common.copy')}
                            disabled={result === ''}
                            onClick={() => writeText(result)}
                        >
                            <CopyIcon />
                        </IconButton>
                        <IconButton
                            label={t('translate.translate_back')}
                            disabled={busy || result === ''}
                            onClick={() => {
                                const back = source === 'auto' ? detected || secondLanguage : source;
                                setText(result);
                                run(result, { from: 'auto', to: back });
                            }}
                        >
                            <RepeatIcon />
                        </IconButton>
                        {error && (
                            <IconButton
                                label={t('common.retry')}
                                disabled={text.trim() === ''}
                                onClick={() => run(text)}
                            >
                                <RefreshCwIcon />
                            </IconButton>
                        )}
                        {error?.code === 'no_key' && (
                            <Button
                                size='sm'
                                variant='secondary'
                                className='ml-auto rounded-full'
                                onClick={() => invoke('open_settings')}
                            >
                                <SettingsIcon /> {t('translate.add_key')}
                            </Button>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
