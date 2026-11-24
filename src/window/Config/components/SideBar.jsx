import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import React from 'react';

import { appVersion } from '@/utils/env';
import Logo from '@/components/Logo';

const groups = [
    ['settings', ['ai', 'translate', 'ocr', 'shortcuts']],
    ['application', ['appearance', 'system', 'data']],
];

function NavItem({ page }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const active = useLocation().pathname === `/${page}`;
    return (
        <button
            type='button'
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(`/${page}`)}
            className={`h-[34px] shrink-0 cursor-pointer truncate rounded-lg px-2.5 text-left text-sm transition-colors ${
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'hover:bg-sidebar-accent/60'
            }`}
        >
            {t(`pages.${page}`)}
        </button>
    );
}

export default function SideBar() {
    const { t } = useTranslation();
    return (
        <>
            <nav
                aria-label={t('nav.settings')}
                className='flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2.5'
            >
                {groups.map(([group, items]) => (
                    <React.Fragment key={group}>
                        <p className='px-2.5 pt-2.5 pb-1 text-xs font-medium text-muted-foreground'>
                            {t(`nav.${group}`)}
                        </p>
                        {items.map((page) => (
                            <NavItem
                                key={page}
                                page={page}
                            />
                        ))}
                    </React.Fragment>
                ))}
            </nav>
            <div className='flex flex-col px-2.5 py-2'>
                <NavItem page='about' />
            </div>
            <div className='flex items-center gap-2.5 border-t px-5 py-3.5'>
                <Logo className='size-7 shrink-0' />
                <div className='min-w-0 leading-tight'>
                    <p className='truncate text-[0.8125rem]'>Quick Translate</p>
                    <p className='text-xs text-muted-foreground'>{appVersion}</p>
                </div>
            </div>
        </>
    );
}
