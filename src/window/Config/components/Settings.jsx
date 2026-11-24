import { useTranslation } from 'react-i18next';
import React from 'react';

import { Field, FieldContent, FieldDescription, FieldTitle } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import Choice from '@/components/Choice';
import { useConfig } from '@/hooks';

// A titled, outlined group of rows.
export function Section({ title, description, children }) {
    return (
        <section className='mb-10'>
            <h2 className='text-[0.9375rem] font-medium'>{title}</h2>
            {description && <p className='mt-0.5 text-[0.8125rem] text-muted-foreground'>{description}</p>}
            <div className='mt-3 divide-y rounded-2xl border'>{children}</div>
        </section>
    );
}

// One row. Its title is `settings.<k>`; an explanation is shown when `settings.<k>_hint` exists.
export function Row({ k, stacked = false, children }) {
    const { t, i18n } = useTranslation();
    const hint = `settings.${k}_hint`;
    return (
        <Field
            orientation={stacked ? 'vertical' : 'horizontal'}
            className={`min-h-14 justify-between gap-x-5 px-4 py-3 ${stacked ? '' : 'items-center!'}`}
        >
            <FieldContent className='min-w-0'>
                <FieldTitle className='font-normal'>{t(`settings.${k}`)}</FieldTitle>
                {i18n.exists(hint) && <FieldDescription className='mt-0! text-[0.8125rem]'>{t(hint)}</FieldDescription>}
            </FieldContent>
            {children}
        </Field>
    );
}

export function SwitchRow({ k, config, fallback }) {
    const { t } = useTranslation();
    const [value, setValue] = useConfig(config, fallback);
    return (
        <Row k={k}>
            {value !== null && (
                <Switch
                    aria-label={t(`settings.${k}`)}
                    checked={value}
                    onCheckedChange={(checked) => setValue(checked)}
                />
            )}
        </Row>
    );
}

export function ChoiceRow({ k, config, fallback, options, onChange }) {
    const { t } = useTranslation();
    const [value, setValue] = useConfig(config, fallback);
    return (
        <Row k={k}>
            {value !== null && (
                <Choice
                    className='shrink-0'
                    label={t(`settings.${k}`)}
                    value={value}
                    options={options}
                    onChange={(next) => {
                        setValue(next);
                        onChange?.(next);
                    }}
                />
            )}
        </Row>
    );
}
