import { CheckIcon, ExternalLinkIcon, EyeIcon, EyeOffIcon, TriangleAlertIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { open } from '@tauri-apps/plugin-shell';
import { toast } from 'sonner';

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { API_KEY_URL, listModels } from '@/utils/gemini';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { errorText } from '@/utils/errors';
import Choice from '@/components/Choice';
import { store } from '@/utils/store';
import { Row, Section } from '../components/Settings';

// The key is checked first; a valid key brings the list of models; only then can both be saved.
export default function AiStudio() {
    const { t } = useTranslation();
    const [saved, setSaved] = useState({ key: '', model: '' });
    const [key, setKey] = useState('');
    const [visible, setVisible] = useState(false);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState(null);
    const [models, setModels] = useState(null);
    const [model, setModel] = useState(null);
    const checkId = useRef(0);

    const check = async (value, preferred) => {
        const id = ++checkId.current;
        setChecking(true);
        setError(null);
        setModels(null);
        setModel(null);
        try {
            const list = await listModels(value);
            if (id !== checkId.current) return;
            setModels(list);
            setModel(list.some((item) => item.value === preferred) ? preferred : null);
        } catch (e) {
            if (id === checkId.current) setError(e);
        } finally {
            if (id === checkId.current) setChecking(false);
        }
    };

    // Show the models of a key that was saved before.
    useEffect(() => {
        (async () => {
            const savedKey = (await store.get('gemini_api_key')) ?? '';
            const savedModel = (await store.get('gemini_model')) ?? '';
            setSaved({ key: savedKey, model: savedModel });
            setKey(savedKey);
            if (savedKey !== '') check(savedKey, savedModel);
        })();
        return () => void checkId.current++;
    }, []);

    const editKey = (value) => {
        // A result for the previous key says nothing about this one.
        checkId.current++;
        setKey(value);
        setChecking(false);
        setError(null);
        setModels(null);
        setModel(null);
    };

    const write = async (nextKey, nextModel) => {
        await store.set('gemini_api_key', nextKey);
        if (nextModel) await store.set('gemini_model', nextModel);
        await store.save();
        setSaved({ key: nextKey, model: nextModel || saved.model });
    };

    const save = async () => {
        await write(key.trim(), model);
        toast.success(t('settings.saved'));
    };

    const remove = async () => {
        await write('', null);
        editKey('');
        toast.success(t('settings.key_removed'));
    };

    const changed = key.trim() !== saved.key || model !== saved.model;

    return (
        <Section
            title={t('sections.api_key')}
            description={t('sections.api_key_hint')}
        >
            <Row
                k='api_key'
                stacked
            >
                <form
                    className='flex gap-2'
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (key.trim() !== '') check(key.trim(), saved.model);
                    }}
                >
                    <InputGroup>
                        <InputGroupInput
                            aria-label={t('settings.api_key')}
                            aria-invalid={error !== null}
                            type={visible ? 'text' : 'password'}
                            autoComplete='off'
                            spellCheck={false}
                            value={key}
                            onChange={(e) => editKey(e.target.value)}
                        />
                        <InputGroupAddon align='inline-end'>
                            <InputGroupButton
                                size='icon-xs'
                                aria-label={t(visible ? 'settings.hide_key' : 'settings.show_key')}
                                onClick={() => setVisible(!visible)}
                            >
                                {visible ? <EyeOffIcon /> : <EyeIcon />}
                            </InputGroupButton>
                        </InputGroupAddon>
                    </InputGroup>
                    <Button
                        type='submit'
                        variant={models ? 'secondary' : 'default'}
                        className='rounded-full px-3.5'
                        disabled={checking || key.trim() === ''}
                    >
                        {checking && <Spinner />} {t('settings.check_key')}
                    </Button>
                </form>
                <p
                    role='status'
                    className='flex min-h-5 items-center gap-1.5 text-[0.8125rem]'
                >
                    {models && (
                        <>
                            <CheckIcon className='size-4 shrink-0 text-green-600 dark:text-green-400' />
                            {t('settings.key_valid', { number: models.length })}
                        </>
                    )}
                    {error && (
                        <span className='flex items-center gap-1.5 text-destructive'>
                            <TriangleAlertIcon className='size-4 shrink-0' /> {errorText(error, t)}
                        </span>
                    )}
                </p>
            </Row>
            <Row k='model'>
                {models ? (
                    <Choice
                        className='max-w-[70%] shrink-0'
                        label={t('settings.model')}
                        placeholder={t('settings.choose_model')}
                        value={model}
                        options={models}
                        onChange={setModel}
                    />
                ) : (
                    <span className='shrink-0 text-[0.8125rem] text-muted-foreground'>
                        {t('settings.model_locked')}
                    </span>
                )}
            </Row>
            <div className='flex flex-wrap items-center gap-2 px-4 py-3'>
                <Button
                    className='rounded-full px-3.5'
                    disabled={!models || !model || !changed}
                    onClick={save}
                >
                    {t('common.save')}
                </Button>
                <Button
                    variant='secondary'
                    className='rounded-full px-3.5'
                    onClick={() => open(API_KEY_URL)}
                >
                    <ExternalLinkIcon /> {t('settings.get_key')}
                </Button>
                {saved.key !== '' && (
                    <Button
                        variant='destructive'
                        className='ml-auto rounded-full px-3.5'
                        onClick={remove}
                    >
                        {t('settings.remove_key')}
                    </Button>
                )}
            </div>
        </Section>
    );
}
