'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, GripVertical, ImagePlus, Loader2, Pencil, Save, Search, Trash2, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resolveImage } from '@/lib/images';
import { cn } from '@/lib/utils';
import type { useDragReorder } from './use-drag-reorder';

/** Back to the list, shown in the header of an editor. */
export function BackButton({ onClick }: { onClick: () => void }) {
    return <Button type="button" variant="secondary" onClick={onClick}><ArrowLeft /> Back to list</Button>;
}

/** One group of fields on its own panel: what it is on the left, the fields on the right. */
export function AdminSection({ title, description, aside, children }: { title: string; description?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="panel grid gap-6 p-6 md:p-10 xl:grid-cols-12 xl:gap-10">
            <div className="xl:col-span-4">
                <h2 className="font-headline text-2xl font-medium tracking-[-0.035em]">{title}</h2>
                {description && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>}
                {aside && <div className="mt-4">{aside}</div>}
            </div>
            <div className="min-w-0 space-y-6 xl:col-span-8">{children}</div>
        </section>
    );
}

/** Save controls that stay in view while a long form scrolls. Ctrl/Cmd + S saves the form you're in. */
export function AdminSaveBar({ label, pending, busy, onCancel, children }: { label: string; pending: boolean; busy?: boolean; onCancel?: () => void; children?: React.ReactNode }) {
    const bar = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const form = bar.current?.closest('form');
            if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's' || !form?.contains(document.activeElement)) return;
            e.preventDefault();
            const submit = bar.current?.querySelector<HTMLButtonElement>('[type=submit]');
            if (!submit?.disabled) form.requestSubmit();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <div ref={bar} className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 rounded-[1.5rem] bg-foreground p-2.5 text-background md:rounded-[2rem] md:p-3">
            <div className="mr-auto px-3 text-sm">{children ?? <span className="hidden sm:inline">Ctrl + S to save</span>}</div>
            {onCancel && <Button type="button" variant="ghost" onClick={onCancel} className="hover:bg-background/15">Cancel</Button>}
            <Button type="submit" disabled={pending || busy} className="disabled:opacity-60">
                {pending || busy ? <Loader2 className="animate-spin" /> : <Save />} {pending ? 'Saving…' : busy ? 'Uploading…' : label}
            </Button>
        </div>
    );
}

type ListItem = { id: number; status?: string | null };

/** The rows of a list screen, with search and a Published/Hidden filter once there are enough to need it. */
export function AdminList<T extends ListItem>({ items, text, empty, icon: Icon, sortable, children }: {
    items: T[];
    /** What search matches against */
    text: (item: T) => string;
    empty: string;
    icon: LucideIcon;
    sortable?: boolean;
    children: (item: T, filtering: boolean) => React.ReactNode;
}) {
    const [query, setQuery] = useState('');
    const [show, setShow] = useState<'all' | 'live' | 'hidden'>('all');
    const hidden = items.filter((i) => (i.status ?? 'active') !== 'active').length;
    const filtering = query.trim() !== '' || show !== 'all';
    const shown = items.filter((i) => {
        const live = (i.status ?? 'active') === 'active';
        return (show === 'all' || (show === 'live') === live) && text(i).toLowerCase().includes(query.trim().toLowerCase());
    });

    return (
        <section className="panel p-3 md:p-5">
            {items.length > 4 && (
                <div className="mb-3 flex flex-wrap items-center gap-2 px-1 pt-1">
                    <label className="relative min-w-[12rem] flex-1 sm:max-w-xs">
                        <span className="sr-only">Search this list</span>
                        <Search aria-hidden="true" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="h-11 w-full rounded-full pl-11 pr-4 text-sm" />
                    </label>
                    {hidden > 0 && (
                        <div className="flex gap-1 rounded-full bg-muted p-1">
                            {([['all', 'All'], ['live', 'Published'], ['hidden', 'Hidden']] as const).map(([key, label]) => (
                                <button key={key} type="button" aria-pressed={show === key} onClick={() => setShow(key)} className={cn('rounded-full px-3.5 py-1.5 text-sm transition-colors', show === key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>{label}</button>
                            ))}
                        </div>
                    )}
                    {sortable && !filtering && <p className="ml-auto hidden pr-2 text-xs text-muted-foreground lg:block">Drag to change the order on your site</p>}
                </div>
            )}
            <ul>{shown.map((item) => children(item, filtering))}</ul>
            {shown.length === 0 && (
                <div className="flex flex-col items-center gap-4 rounded-2xl bg-muted/50 px-6 py-16 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background"><Icon className="h-6 w-6 text-primary" /></span>
                    <p className="text-muted-foreground">{items.length ? 'Nothing matches that filter.' : empty}</p>
                </div>
            )}
        </section>
    );
}

/** One row. Clicking anywhere on it opens the editor; the controls sit above that. */
export function AdminRow({ id, title, meta, status, thumb, order, onEdit, onDelete, pending, children }: {
    id: number;
    title: string;
    meta?: React.ReactNode;
    status?: string | null;
    thumb?: React.ReactNode;
    order?: Pick<ReturnType<typeof useDragReorder>, 'rowProps' | 'move'>;
    onEdit: () => void;
    onDelete: () => void;
    pending: boolean;
    children?: React.ReactNode;
}) {
    return (
        <li {...order?.rowProps(id)} className="group relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl p-3 transition-colors hover:bg-muted/70 data-[drag-over]:bg-primary/15 [&+&]:mt-1">
            {order && (
                <div className="relative z-[1] hidden flex-col items-center sm:flex">
                    <button type="button" aria-label={`Move ${title} up`} onClick={() => order.move(id, -1)} className="rounded p-0.5 text-muted-foreground hover:text-foreground"><ChevronUp className="h-3.5 w-3.5" /></button>
                    <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground active:cursor-grabbing" aria-hidden="true" />
                    <button type="button" aria-label={`Move ${title} down`} onClick={() => order.move(id, 1)} className="rounded p-0.5 text-muted-foreground hover:text-foreground"><ChevronDown className="h-3.5 w-3.5" /></button>
                </div>
            )}
            {thumb}
            <div className="min-w-0 flex-1 basis-40">
                <button type="button" onClick={onEdit} className="block max-w-full text-left before:absolute before:inset-0 before:rounded-2xl">
                    <span className="sr-only">Edit </span>
                    <span className="block truncate font-headline text-lg font-medium tracking-[-0.02em]">{title}</span>
                </button>
                <div className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                    {status && status !== 'active' && <span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-xs capitalize text-foreground">{status}</span>}
                    {meta}
                </div>
            </div>
            <div className="relative z-[1] flex w-full items-center justify-end gap-1 sm:w-auto">
                <div className="mr-auto flex items-center gap-1 sm:mr-2">{children}</div>
                <Pencil aria-hidden="true" className="pointer-events-none mx-2 h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
                <Button type="button" variant="ghost" size="icon" disabled={pending} onClick={onDelete} className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 /><span className="sr-only">Delete {title}</span>
                </Button>
            </div>
        </li>
    );
}

/** Small picture at the start of a row; an icon stands in when there isn't one. */
export function RowThumb({ src, icon: Icon, contain }: { src?: string | null; icon: LucideIcon; contain?: boolean }) {
    const img = src ? resolveImage(src) : null;
    return (
        <span className={cn('flex h-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted', contain ? 'w-14' : 'w-[5.6rem]')}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {img ? <img src={img} alt="" loading="lazy" className={cn('h-full w-full', contain ? 'object-contain p-1.5' : 'object-cover object-left-top')} /> : <Icon className="h-5 w-5 text-primary" />}
        </span>
    );
}

/** Image picker with a real preview. */
export function ImageField({ id, value, uploading, onFile, onClear, contain }: {
    id: string;
    value?: string | null;
    uploading: boolean;
    onFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onClear: () => void;
    contain?: boolean;
}) {
    const img = value ? resolveImage(value) : null;
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className={cn('relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted', contain ? 'h-32 w-32' : 'aspect-[16/10] w-full sm:w-64')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img ? <img src={img} alt="Current image" className={cn('h-full w-full', contain ? 'object-contain p-3' : 'object-cover object-left-top')} /> : <ImagePlus className="h-6 w-6 text-muted-foreground" />}
                {uploading && <span className="absolute inset-0 flex items-center justify-center bg-background/75"><Loader2 className="h-6 w-6 animate-spin text-primary" /></span>}
            </div>
            <div>
                <div className="flex flex-wrap gap-2">
                    <input id={id} type="file" accept="image/*" onChange={onFile} disabled={uploading} className="peer sr-only" />
                    <label htmlFor={id} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-85 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:opacity-50">
                        <ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading…' : img ? 'Replace image' : 'Upload image'}
                    </label>
                    {img && <Button type="button" variant="ghost" onClick={onClear} className="text-muted-foreground hover:text-destructive">Remove</Button>}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">PNG, JPG or WebP, hosted on ImgBB.</p>
            </div>
        </div>
    );
}
