import { useTranslation } from 'react-i18next';
import React from 'react';

import { languageList, languageName } from '@/utils/language';
import { ChoiceRow, Section, SwitchRow } from '../components/Settings';
import { invoke } from '@tauri-apps/api/core';

export default function Translate() {
    const { t, i18n } = useTranslation();
    const languages = languageList.map((code) => ({ value: code, label: languageName(code, i18n.language) }));

    return (
        <>
            <Section title={t('sections.languages')}>
                <ChoiceRow
                    k='source_language'
                    config='translate_source_language'
                    fallback='auto'
                    options={[{ value: 'auto', label: t('lang.auto') }, ...languages]}
                />
                <ChoiceRow
                    k='target_language'
                    config='translate_target_language'
                    fallback='vi'
                    options={languages}
                />
                <ChoiceRow
                    k='second_language'
                    config='translate_second_language'
                    fallback='en'
                    options={languages}
                />
                <SwitchRow
                    k='remember_language'
                    config='translate_remember_language'
                    fallback={false}
                />
            </Section>
            <Section title={t('sections.results')}>
                <ChoiceRow
                    k='auto_copy'
                    config='translate_auto_copy'
                    fallback='disable'
                    options={['disable', 'source', 'target', 'source_target'].map((value) => ({
                        value,
                        label: t(`auto_copy.${value}`),
                    }))}
                    onChange={(copyMode) => invoke('update_tray', { language: '', copyMode })}
                />
                <SwitchRow
                    k='join_lines'
                    config='translate_delete_newline'
                    fallback={false}
                />
                <SwitchRow
                    k='incremental'
                    config='incremental_translate'
                    fallback={false}
                />
                <SwitchRow
                    k='dynamic'
                    config='dynamic_translate'
                    fallback={false}
                />
                <SwitchRow
                    k='history_disable'
                    config='history_disable'
                    fallback={false}
                />
            </Section>
            <Section title={t('sections.window')}>
                <ChoiceRow
                    k='window_position'
                    config='translate_window_position'
                    fallback='mouse'
                    options={['mouse', 'pre_state'].map((value) => ({ value, label: t(`position.${value}`) }))}
                />
                <SwitchRow
                    k='remember_size'
                    config='translate_remember_window_size'
                    fallback={false}
                />
                <SwitchRow
                    k='always_on_top'
                    config='translate_always_on_top'
                    fallback={false}
                />
                <SwitchRow
                    k='close_on_blur'
                    config='translate_close_on_blur'
                    fallback={true}
                />
                <SwitchRow
                    k='hide_window'
                    config='translate_hide_window'
                    fallback={false}
                />
                <SwitchRow
                    k='hide_source'
                    config='hide_source'
                    fallback={false}
                />
                <SwitchRow
                    k='hide_language'
                    config='hide_language'
                    fallback={false}
                />
            </Section>
        </>
    );
}
