import { disable, enable, isEnabled } from '@tauri-apps/plugin-autostart';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { toast } from 'sonner';

import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { osType } from '@/utils/env';
import { useConfig } from '@/hooks';
import { ChoiceRow, Row, Section, SwitchRow } from '../components/Settings';

const isPort = (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 65535;

// Text input that is stored when editing ends and the value is valid.
function TextRow({ k, config, fallback, numeric = false, valid = () => true, className, onSaved }) {
    const { t } = useTranslation();
    const [saved, setSaved] = useConfig(config, fallback);
    const [draft, setDraft] = useState(null);
    const value = draft ?? (saved === null ? '' : String(saved));

    const commit = () => {
        if (draft === null) return;
        const next = draft.trim();
        setDraft(null);
        if (!valid(next)) {
            toast.error(t('settings.invalid_value'));
        } else if (next !== String(saved)) {
            setSaved(numeric && next !== '' ? Number(next) : next);
            onSaved?.();
        }
    };

    return (
        <Row k={k}>
            <Input
                aria-label={t(`settings.${k}`)}
                className={`shrink-0 ${className}`}
                spellCheck={false}
                value={value}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => e.key === 'Enter' && commit()}
            />
        </Row>
    );
}

export default function System() {
    const { t } = useTranslation();
    const [autoStart, setAutoStart] = useState(null);
    const [proxyEnabled, setProxyEnabled] = useConfig('proxy_enable', false);
    const [proxyHost] = useConfig('proxy_host', '');
    const [proxyPort] = useConfig('proxy_port', '');
    const restartNeeded = () => toast.info(t('settings.restart_needed'));

    useEffect(() => {
        isEnabled().then(setAutoStart);
    }, []);

    const toggleAutoStart = async (value) => {
        try {
            await (value ? enable() : disable());
            setAutoStart(value);
        } catch (e) {
            toast.error(String(e));
        }
    };

    const toggleProxy = (value) => {
        if (value && (!proxyHost || !proxyPort)) {
            toast.error(t('settings.proxy_incomplete'));
            return;
        }
        setProxyEnabled(value);
        restartNeeded();
    };

    return (
        <>
            <Section title={t('sections.startup')}>
                <Row k='auto_start'>
                    {autoStart !== null && (
                        <Switch
                            aria-label={t('settings.auto_start')}
                            checked={autoStart}
                            onCheckedChange={toggleAutoStart}
                        />
                    )}
                </Row>
            </Section>
            {osType === 'Windows_NT' && (
                <Section title={t('sections.tray')}>
                    <ChoiceRow
                        k='tray_click'
                        config='tray_click_event'
                        fallback='config'
                        options={['config', 'translate', 'ocr_recognize', 'ocr_translate', 'disable'].map((value) => ({
                            value,
                            label: t(`tray_click.${value}`),
                        }))}
                    />
                </Section>
            )}
            <Section title={t('sections.network')}>
                <TextRow
                    k='port'
                    config='server_port'
                    fallback={60828}
                    numeric
                    valid={isPort}
                    className='w-24'
                    onSaved={restartNeeded}
                />
                <Row k='proxy'>
                    {proxyEnabled !== null && (
                        <Switch
                            aria-label={t('settings.proxy')}
                            checked={proxyEnabled}
                            onCheckedChange={toggleProxy}
                        />
                    )}
                </Row>
                <TextRow
                    k='proxy_host'
                    config='proxy_host'
                    fallback=''
                    className='w-56'
                />
                <TextRow
                    k='proxy_port'
                    config='proxy_port'
                    fallback=''
                    numeric
                    valid={(value) => value === '' || isPort(value)}
                    className='w-24'
                />
                <TextRow
                    k='no_proxy'
                    config='no_proxy'
                    fallback='localhost,127.0.0.1'
                    className='w-56'
                />
            </Section>
            <Section title={t('sections.advanced')}>
                <SwitchRow
                    k='dev_mode'
                    config='dev_mode'
                    fallback={false}
                />
            </Section>
        </>
    );
}
