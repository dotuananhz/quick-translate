import { useTranslation } from 'react-i18next';
import React from 'react';

import { languageList, languageName } from '@/utils/language';
import { ChoiceRow, Section, SwitchRow } from '../components/Settings';

export default function Recognize() {
    const { t, i18n } = useTranslation();

    return (
        <>
            <Section title={t('sections.recognition')}>
                <ChoiceRow
                    k='ocr_engine'
                    config='recognize_engine'
                    fallback='gemini'
                    options={['gemini', 'system'].map((value) => ({ value, label: t(`ocr.engine_${value}`) }))}
                />
                <ChoiceRow
                    k='ocr_language'
                    config='recognize_language'
                    fallback='auto'
                    options={[
                        { value: 'auto', label: t('lang.auto') },
                        ...languageList.map((code) => ({ value: code, label: languageName(code, i18n.language) })),
                    ]}
                />
            </Section>
            <Section title={t('sections.results')}>
                <SwitchRow
                    k='ocr_join_lines'
                    config='recognize_delete_newline'
                    fallback={false}
                />
                <SwitchRow
                    k='ocr_auto_copy'
                    config='recognize_auto_copy'
                    fallback={false}
                />
            </Section>
            <Section title={t('sections.window')}>
                <SwitchRow
                    k='close_on_blur'
                    config='recognize_close_on_blur'
                    fallback={false}
                />
                <SwitchRow
                    k='hide_window'
                    config='recognize_hide_window'
                    fallback={false}
                />
            </Section>
        </>
    );
}
