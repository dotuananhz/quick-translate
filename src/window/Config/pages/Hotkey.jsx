import { isRegistered, unregister } from '@tauri-apps/plugin-global-shortcut';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import React, { useState } from 'react';
import { XIcon } from 'lucide-react';
import { toast } from 'sonner';

import IconButton from '@/components/IconButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { osType } from '@/utils/env';
import { useConfig } from '@/hooks';
import { Row, Section } from '../components/Settings';

// Keyboard codes whose shortcut name differs from the code.
const KEY_NAMES = {
    Backquote: '`',
    Backslash: '\\',
    BracketLeft: '[',
    BracketRight: ']',
    Comma: ',',
    Equal: '=',
    Minus: '-',
    Period: '.',
    Quote: "'",
    Semicolon: ';',
    Slash: '/',
    Space: 'Space',
    Tab: 'Tab',
    Delete: 'Delete',
    End: 'End',
    Home: 'Home',
    PageDown: 'PageDown',
    PageUp: 'PageUp',
    PrintScreen: 'PrintScreen',
    ScrollLock: 'ScrollLock',
    Pause: 'Pause',
    Insert: 'Insert',
};

function shortcutOf(e) {
    const keys = [];
    if (e.ctrlKey) keys.push('Ctrl');
    if (e.shiftKey) keys.push('Shift');
    if (e.metaKey) keys.push(osType === 'Darwin' ? 'Command' : 'Super');
    if (e.altKey) keys.push('Alt');
    const code = e.code;
    let key = KEY_NAMES[code] ?? '';
    if (/^Key[A-Z]$/.test(code)) key = code.slice(3);
    else if (/^Digit\d$/.test(code)) key = code.slice(5);
    else if (/^Numpad\d$/.test(code)) key = `Num${code.slice(6)}`;
    else if (/^Arrow/.test(code)) key = code.slice(5);
    else if (/^F\d+$/.test(code)) key = code;
    return { text: [...keys, key].filter(Boolean).join('+'), complete: key !== '' };
}

function HotkeyRow({ k, name }) {
    const { t } = useTranslation();
    const [saved, setSaved] = useConfig(name, '');
    const [draft, setDraft] = useState(null);
    const value = draft?.text ?? saved ?? '';

    const save = async () => {
        try {
            if (draft.text !== saved) {
                if (await isRegistered(draft.text)) {
                    toast.error(t('shortcuts.taken'));
                    return;
                }
                await invoke('register_shortcut_by_frontend', { name, shortcut: draft.text });
                if (saved) await unregister(saved);
                setSaved(draft.text, true);
            }
            setDraft(null);
            toast.success(t('shortcuts.saved'));
        } catch (e) {
            toast.error(String(e));
        }
    };

    const remove = async () => {
        if (saved) await unregister(saved).catch(() => {});
        setSaved('', true);
        setDraft(null);
    };

    return (
        <Row k={k}>
            <div className='flex shrink-0 items-center gap-1.5'>
                <Input
                    data-hotkey-input
                    readOnly
                    aria-label={t(`settings.${k}`)}
                    className='w-44'
                    placeholder={t('shortcuts.press')}
                    value={value}
                    onKeyDown={(e) => {
                        if (e.key === 'Tab') return;
                        e.preventDefault();
                        if (e.key === 'Escape') setDraft(null);
                        else if (e.key === 'Backspace') remove();
                        else setDraft(shortcutOf(e));
                    }}
                    onBlur={() => draft && !draft.complete && setDraft(null)}
                />
                {draft?.complete ? (
                    <Button
                        size='sm'
                        className='rounded-full'
                        onClick={save}
                    >
                        {t('common.save')}
                    </Button>
                ) : (
                    value !== '' && (
                        <IconButton
                            label={t('shortcuts.remove')}
                            onClick={remove}
                        >
                            <XIcon />
                        </IconButton>
                    )
                )}
            </div>
        </Row>
    );
}

export default function Hotkey() {
    const { t } = useTranslation();
    return (
        <Section title={t('sections.shortcuts')}>
            <HotkeyRow
                k='hotkey_selection'
                name='hotkey_selection_translate'
            />
            <HotkeyRow
                k='hotkey_input'
                name='hotkey_input_translate'
            />
            <HotkeyRow
                k='hotkey_ocr'
                name='hotkey_ocr_recognize'
            />
            <HotkeyRow
                k='hotkey_ocr_translate'
                name='hotkey_ocr_translate'
            />
        </Section>
    );
}
