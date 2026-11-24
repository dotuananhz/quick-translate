import { ChevronRightIcon, ExternalLinkIcon } from 'lucide-react';
import { appConfigDir, appLogDir } from '@tauri-apps/api/path';
import { useTranslation } from 'react-i18next';
import { open } from '@tauri-apps/plugin-shell';
import React from 'react';

import { appVersion } from '@/utils/env';
import Logo from '@/components/Logo';
import { Section } from '../components/Settings';
import Updater from '../components/Updater';

const DEVELOPER = 'Kahald Team';
const WEBSITE = 'kahald.com';

function Action({ label, onClick }) {
    return (
        <button
            type='button'
            onClick={onClick}
            className='flex min-h-13 w-full cursor-pointer items-center px-4 text-left text-sm transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted/60'
        >
            <span className='flex-1'>{label}</span>
            <ChevronRightIcon className='size-4 text-muted-foreground' />
        </button>
    );
}

function Info({ label, children }) {
    return (
        <div className='flex min-h-13 items-center justify-between gap-5 px-4 text-sm'>
            <span>{label}</span>
            <span className='text-muted-foreground'>{children}</span>
        </div>
    );
}

export default function About() {
    const { t } = useTranslation();
    return (
        <>
            <Section title='Quick Translate'>
                <div className='flex items-center gap-5 p-5'>
                    <Logo className='size-14 shrink-0' />
                    <div className='min-w-0 text-sm'>
                        <p>
                            {t('about.version')} {appVersion}
                        </p>
                        <p className='mt-1 text-muted-foreground'>{t('about.license')}</p>
                    </div>
                </div>
                <Info label={t('about.developer')}>{DEVELOPER}</Info>
                <Info label={t('about.website')}>
                    <button
                        type='button'
                        onClick={() => open(`https://${WEBSITE}`)}
                        className='flex cursor-pointer items-center gap-1.5 text-primary hover:underline'
                    >
                        {WEBSITE} <ExternalLinkIcon className='size-3.5' />
                    </button>
                </Info>
            </Section>
            <Updater />
            <Section title={t('sections.links')}>
                <Action
                    label={t('about.view_log')}
                    onClick={async () => open(await appLogDir())}
                />
                <Action
                    label={t('about.view_config')}
                    onClick={async () => open(await appConfigDir())}
                />
            </Section>
        </>
    );
}
