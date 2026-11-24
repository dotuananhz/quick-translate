import {
    CheckIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    CopyIcon,
    DownloadIcon,
    Trash2Icon,
    UploadIcon,
} from 'lucide-react';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { open, save } from '@tauri-apps/plugin-dialog';
import React, { useEffect, useRef, useState } from 'react';
import { relaunch } from '@tauri-apps/plugin-process';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { PAGE_SIZE, clearHistory, countHistory, listHistory, updateHistory } from '@/utils/history';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { languageName } from '@/utils/language';
import IconButton from '@/components/IconButton';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Section } from '../components/Settings';

// Text with a copy button in its top right corner. Both boxes of the dialog keep the same height,
// less in a small window, and scroll on their own.
function HistoryBox({ label, value, onChange, onError }) {
    const { t } = useTranslation();
    const [copied, setCopied] = useState(false);
    const timer = useRef(null);
    useEffect(() => () => clearTimeout(timer.current), []);

    const copy = async () => {
        await writeText(value);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className='relative'>
            <Textarea
                aria-label={label}
                className='field-sizing-fixed h-[min(13rem,calc((100vh-12rem)/2))] min-h-10 pr-12 select-text'
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
            <div className='absolute top-1.5 right-3 rounded-lg bg-popover'>
                <IconButton
                    label={t(copied ? 'translate.copied' : 'common.copy')}
                    className='text-muted-foreground'
                    disabled={value === ''}
                    onClick={() => copy().catch(onError)}
                >
                    {copied ? <CheckIcon className='text-green-600 dark:text-green-400' /> : <CopyIcon />}
                </IconButton>
            </div>
        </div>
    );
}

function Confirm({ request, onClose }) {
    const { t } = useTranslation();
    return (
        <AlertDialog
            open={request !== null}
            onOpenChange={(isOpen) => !isOpen && onClose()}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{request?.title}</AlertDialogTitle>
                    <AlertDialogDescription>{request?.description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                        variant={request?.destructive ? 'destructive' : 'default'}
                        onClick={() => {
                            request.action();
                            onClose();
                        }}
                    >
                        {request?.confirm}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export default function Data() {
    const { t, i18n } = useTranslation();
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [request, setRequest] = useState(null);
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const fail = (e) => toast.error(e?.message ?? String(e));
    const refresh = async () => {
        setTotal(await countHistory());
        setItems(await listHistory(page));
    };
    useEffect(() => {
        refresh().catch(fail);
    }, [page]);

    const filters = [{ name: t('data.backup_file'), extensions: ['zip'] }];
    const backup = async () => {
        const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '').replace('T', '-');
        const path = await save({ defaultPath: `quick-translate-${stamp}.zip`, filters });
        if (!path) return;
        await invoke('local', { operate: 'put', path });
        toast.success(t('data.backup_done'));
    };
    const restore = async () => {
        const path = await open({ multiple: false, directory: false, filters });
        if (!path) return;
        setRequest({
            title: t('data.restore_title'),
            description: t('data.restore_description'),
            confirm: t('data.restore'),
            action: () =>
                invoke('local', { operate: 'get', path })
                    .then(() => relaunch())
                    .catch(fail),
        });
    };

    const name = (code) => (code ? languageName(code, i18n.language) : t('lang.auto'));
    const time = new Intl.DateTimeFormat(i18n.language.replace('_', '-'), { dateStyle: 'short', timeStyle: 'short' });

    return (
        <>
            <Section
                title={t('sections.backup')}
                description={t('sections.backup_hint')}
            >
                <div className='flex flex-wrap gap-2 p-3'>
                    <Button
                        className='rounded-full px-3.5'
                        onClick={() => backup().catch(fail)}
                    >
                        <DownloadIcon /> {t('data.backup')}
                    </Button>
                    <Button
                        variant='secondary'
                        className='rounded-full px-3.5'
                        onClick={() => restore().catch(fail)}
                    >
                        <UploadIcon /> {t('data.restore')}
                    </Button>
                </div>
            </Section>
            <Section title={t('sections.history')}>
                {items.length === 0 && (
                    <p className='px-4 py-10 text-center text-sm text-muted-foreground'>{t('data.no_history')}</p>
                )}
                {items.map((item) => (
                    <button
                        key={item.id}
                        type='button'
                        onClick={() => setSelected(item)}
                        className='block w-full cursor-pointer px-4 py-2.5 text-left transition-colors first:rounded-t-2xl hover:bg-muted/60'
                    >
                        <span className='block truncate text-sm'>{item.text}</span>
                        <span className='block truncate text-sm text-muted-foreground'>{item.result}</span>
                        <span className='mt-0.5 flex justify-between gap-2 text-xs text-muted-foreground'>
                            <span>
                                {name(item.source)} → {name(item.target)}
                            </span>
                            <span className='shrink-0'>{time.format(new Date(item.timestamp))}</span>
                        </span>
                    </button>
                ))}
                {total > 0 && (
                    <div className='flex items-center gap-1 px-3 py-2'>
                        <IconButton
                            label={t('data.previous')}
                            disabled={page <= 1}
                            onClick={() => setPage(page - 1)}
                        >
                            <ChevronLeftIcon />
                        </IconButton>
                        <span className='text-xs text-muted-foreground'>
                            {page} / {pageCount}
                        </span>
                        <IconButton
                            label={t('data.next')}
                            disabled={page >= pageCount}
                            onClick={() => setPage(page + 1)}
                        >
                            <ChevronRightIcon />
                        </IconButton>
                        <Button
                            size='sm'
                            variant='destructive'
                            className='ml-auto rounded-full'
                            onClick={() =>
                                setRequest({
                                    title: t('data.clear_title'),
                                    description: t('data.clear_description'),
                                    confirm: t('common.clear'),
                                    destructive: true,
                                    action: () =>
                                        clearHistory()
                                            .then(() => {
                                                setPage(1);
                                                setItems([]);
                                                setTotal(0);
                                            })
                                            .catch(fail),
                                })
                            }
                        >
                            <Trash2Icon /> {t('common.clear')}
                        </Button>
                    </div>
                )}
            </Section>
            <Dialog
                open={selected !== null}
                onOpenChange={(isOpen) => !isOpen && setSelected(null)}
            >
                <DialogContent className='sm:max-w-lg'>
                    <DialogHeader>
                        <DialogTitle>{selected && `${name(selected.source)} → ${name(selected.target)}`}</DialogTitle>
                    </DialogHeader>
                    <HistoryBox
                        key={`text-${selected?.id}`}
                        label={t('translate.source_text')}
                        value={selected?.text ?? ''}
                        onChange={(value) => setSelected({ ...selected, text: value })}
                        onError={fail}
                    />
                    <HistoryBox
                        key={`result-${selected?.id}`}
                        label={t('translate.translation')}
                        value={selected?.result ?? ''}
                        onChange={(value) => setSelected({ ...selected, result: value })}
                        onError={fail}
                    />
                    <DialogFooter>
                        <Button
                            className='rounded-full px-3.5'
                            onClick={() =>
                                updateHistory(selected)
                                    .then(() => {
                                        setSelected(null);
                                        return refresh();
                                    })
                                    .catch(fail)
                            }
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Confirm
                request={request}
                onClose={() => setRequest(null)}
            />
        </>
    );
}
