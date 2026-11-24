import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

import { UI_LANGUAGES } from '@/utils/language';
import { ChoiceRow, Section } from '../components/Settings';

export default function Appearance() {
    const { t } = useTranslation();
    const [fonts, setFonts] = useState([]);

    useEffect(() => {
        invoke('font_list').then((list) => setFonts([...new Set(list)].sort((a, b) => a.localeCompare(b))));
    }, []);

    const fontOptions = [
        { value: 'default', label: t('appearance.default_font') },
        ...fonts.map((font) => ({ value: font, label: font, style: { fontFamily: `"${font}"` } })),
    ];

    return (
        <>
            <Section title={t('sections.display')}>
                <ChoiceRow
                    k='app_language'
                    config='app_language'
                    fallback='en'
                    options={UI_LANGUAGES}
                    onChange={(language) => invoke('update_tray', { language, copyMode: '' })}
                />
                <ChoiceRow
                    k='theme'
                    config='app_theme'
                    fallback='system'
                    options={['system', 'light', 'dark'].map((value) => ({ value, label: t(`theme.${value}`) }))}
                />
            </Section>
            <Section title={t('sections.text')}>
                <ChoiceRow
                    k='font'
                    config='app_font'
                    fallback='default'
                    options={fontOptions}
                />
                <ChoiceRow
                    k='fallback_font'
                    config='app_fallback_font'
                    fallback='default'
                    options={fontOptions}
                />
                <ChoiceRow
                    k='font_size'
                    config='app_font_size'
                    fallback={16}
                    options={[12, 14, 16, 18, 20, 24].map((value) => ({ value, label: `${value} px` }))}
                />
            </Section>
        </>
    );
}
