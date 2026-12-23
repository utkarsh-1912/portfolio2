'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { CandlesIcon } from './candles-icon';
import { ArrowRight, Copy, CornerDownLeft, FileText, Hash, Moon, Search, Sun, Terminal, User, X } from 'lucide-react';
import { useExperience } from '@/components/exchange/experience-provider';
import { ProjectPlaceholder } from '@/components/sections/project-placeholder';
import { usePresence } from '@/hooks/use-presence';
import { resolveImage, skipOptimization } from '@/lib/images';
import { useTheme } from '@/components/theme-provider';
import { articleHref } from '@/lib/site';
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';

type Item = {
    id: string;
    group: 'Pages' | 'Sections' | 'Projects' | 'Writing' | 'Actions';
    label: string;
    hint?: string;
    keywords?: string;
    icon: React.ComponentType<{ className?: string }>;
    /** Shown beside the results on wide screens */
    preview?: { text?: string | null; image?: string; cover?: boolean; tags?: string[] };
    run: () => void;
};

export type PaletteData = {
    projects: { id: number; title: string; slug?: string | null; tags?: string[]; description?: string | null; imageUrl?: string | null }[];
    blogs: { id: number; title: string; url: string; slug?: string | null; hasBody?: boolean; description?: string | null; imageUrl?: string | null; imageHint?: string | null }[];
    pages: { name: string; href: string }[];
    resumeUrl?: string | null;
    email: string;
};

export const OPEN_PALETTE_EVENT = 'palette:open';
/** Asks the projects page to open a project's popup. From other pages, `/projects#project-<id>` does the same. */
export const OPEN_PROJECT_EVENT = 'project:open';

const FILTERS = [
    { label: 'All', groups: null },
    { label: 'Pages', groups: ['Pages', 'Sections'] },
    { label: 'Projects', groups: ['Projects'] },
    { label: 'Writing', groups: ['Writing'] },
    { label: 'Actions', groups: ['Actions'] },
] as const;

/** Bolds the part of a result that matches what was typed. */
function Match({ text, query }: { text: string; query: string }) {
    const q = query.trim().toLowerCase();
    const at = q ? text.toLowerCase().indexOf(q) : -1;
    if (at < 0) return <>{text}</>;
    return <>{text.slice(0, at)}<span className="text-primary">{text.slice(at, at + q.length)}</span>{text.slice(at + q.length)}</>;
}

/** Scores how well `query` matches `text`: substring beats in-order letters; 0 means no match. */
function score(text: string, query: string) {
    const t = text.toLowerCase();
    const q = query.toLowerCase().trim();
    if (!q) return 1;
    const at = t.indexOf(q);
    if (at >= 0) return 100 - at;
    let i = 0;
    for (const ch of t) if (ch === q[i]) i++;
    return i === q.length ? 10 : 0;
}

/** ⌘K / Ctrl+K quick navigation across pages, sections, projects, articles and actions. */
export function CommandPalette({ data }: { data: PaletteData }) {
    const router = useRouter();
    const pathname = usePathname();
    const { theme, setTheme } = useTheme();
    const { experience, setExperience } = useExperience();
    const mode = experience === 'exchange' ? 'exchange' : theme === 'dark' ? 'dark' : 'light';
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [filter, setFilter] = useState(0);
    const { mounted, closing } = usePresence(open);
    const dialogRef = useRef<HTMLDivElement>(null);
    const returnTo = useRef<HTMLElement | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    const close = useCallback(() => {
        setOpen(false);
        returnTo.current?.focus({ preventScroll: true });
    }, []);

    const go = useCallback(
        (href: string) => {
            close();
            if (href.startsWith('/#') && pathname === '/') {
                document.getElementById(href.slice(2))?.scrollIntoView({ behavior: 'smooth' });
            } else {
                router.push(href);
            }
        },
        [close, pathname, router]
    );

    const items: Item[] = useMemo(() => {
        const list: Item[] = [
            { id: 'home', group: 'Pages', label: 'Home', icon: FileText, run: () => go('/') },
            { id: 'about', group: 'Pages', label: 'About', icon: User, run: () => go('/about') },
            { id: 'projects', group: 'Pages', label: 'All projects', icon: FileText, run: () => go('/projects') },
            { id: 'blog', group: 'Pages', label: 'Writing', keywords: 'blog articles', icon: FileText, run: () => go('/blog') },
            ...data.pages.map((p) => ({ id: `page-${p.href}`, group: 'Pages' as const, label: p.name, icon: FileText, run: () => go(p.href) })),
            ...[
                ['about', 'About'],
                ['education', 'Experience', 'work timeline education'],
                ['certifications', 'Certifications'],
                ['projects', 'Selected work'],
                ['blog', 'Notes & articles'],
                ['contact', 'Contact', 'email hire message'],
            ].map(([id, label, keywords]) => ({ id: `section-${id}`, group: 'Sections' as const, label, keywords, hint: 'Home', icon: Hash, run: () => go(`/#${id}`) })),
            ...data.projects.map((p) => ({
                id: `project-${p.id}`,
                group: 'Projects' as const,
                label: p.title,
                keywords: p.tags?.join(' '),
                hint: p.slug ? 'Case study' : undefined,
                preview: { text: p.description, image: resolveImage(p.imageUrl), cover: true, tags: p.tags },
                icon: ArrowRight,
                run: () => {
                    if (p.slug) go(`/projects/${p.slug}`);
                    else if (pathname === '/projects') { close(); window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: p.id })); }
                    else go(`/projects#project-${p.id}`);
                },
            })),
            ...data.blogs.map((b) => {
                const href = articleHref(b);
                return {
                    id: `blog-${b.id}`,
                    group: 'Writing' as const,
                    label: b.title,
                    hint: href.startsWith('/') ? undefined : 'External',
                    preview: { text: b.description, image: resolveImage(b.imageUrl, b.imageHint) },
                    icon: FileText,
                    run: () => {
                        if (href.startsWith('/')) go(href);
                        else { close(); window.open(href, '_blank', 'noopener,noreferrer'); }
                    },
                };
            }),
            ...([['light', 'Light', Sun], ['dark', 'Dark', Moon], ['exchange', 'Exchange', CandlesIcon]] as const)
                .filter(([value]) => value !== mode)
                .map(([value, name, icon]) => ({
                    id: `theme-${value}`,
                    group: 'Actions' as const,
                    label: `Switch to ${name} theme`,
                    keywords: 'theme appearance mode trading',
                    icon,
                    run: () => {
                        setTheme(value === 'light' ? 'light' : 'dark');
                        setExperience(value === 'exchange' ? 'exchange' : 'daylight');
                        close();
                    },
                })),
            {
                id: 'copy-email',
                group: 'Actions',
                label: 'Copy email address',
                hint: data.email,
                icon: Copy,
                run: () => { navigator.clipboard?.writeText(data.email); trackEvent('copy_email', { source: 'palette' }); close(); },
            },
            {
                id: 'terminal',
                group: 'Actions',
                label: 'Open terminal',
                hint: 'Ctrl + `',
                icon: Terminal,
                run: () => { close(); window.dispatchEvent(new Event('utkristi:terminal')); },
            },
        ];
        if (data.resumeUrl) {
            list.push({
                id: 'resume',
                group: 'Actions',
                label: 'Open resume',
                keywords: 'cv',
                icon: FileText,
                run: () => { trackEvent('resume_open', { source: 'palette' }); close(); window.open(data.resumeUrl!, '_blank', 'noopener,noreferrer'); },
            });
        }
        return list;
    }, [data, mode, setTheme, setExperience, pathname, go, close]);

    const results = useMemo(() => {
        const groups = FILTERS[filter].groups as readonly string[] | null;
        const scored = items
            .filter((item) => !groups || groups.includes(item.group))
            .map((item) => ({ item, s: Math.max(score(item.label, query), score(item.keywords ?? '', query) * 0.8, score(item.group, query) * 0.5) }))
            .filter((r) => r.s > 0);
        if (!query.trim()) return scored.map((r) => r.item);
        // Best match first, with each group kept together and ranked by its own best match
        const best: Record<string, number> = {};
        scored.forEach(({ item, s }) => { best[item.group] = Math.max(best[item.group] ?? 0, s); });
        const rank = Object.keys(best).sort((a, b) => best[b] - best[a]);
        return scored.sort((a, b) => rank.indexOf(a.item.group) - rank.indexOf(b.item.group) || b.s - a.s).map((r) => r.item);
    }, [items, query, filter]);

    // Open with ⌘K / Ctrl+K, or from the header button via a custom event
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((o) => !o);
            }
        };
        const onOpen = () => setOpen(true);
        window.addEventListener('keydown', onKey);
        window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
        };
    }, []);

    useEffect(() => {
        if (!open) return;
        trackEvent('palette_open');
        returnTo.current = document.activeElement as HTMLElement | null;
        setQuery('');
        setActive(0);
        setFilter(0);
        document.body.style.overflow = 'hidden';
        setTimeout(() => inputRef.current?.focus(), 10);
        return () => { document.body.style.overflow = ''; };
    }, [open]);

    useEffect(() => setActive(0), [query, filter]);

    // Keep the highlighted row in view
    useEffect(() => {
        listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    if (!mounted || pathname.startsWith('/admin') || pathname.startsWith('/login')) return null;

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
        else if (e.key === 'Enter') { e.preventDefault(); results[active]?.run(); }
    };
    const current = results[active];

    let lastGroup = '';

    return createPortal(
        <div
            data-closing={closing}
            className="overlay-backdrop fixed inset-0 z-[250] flex items-start justify-center sm:px-6 sm:pt-[11vh]"
            onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label="Search"
                onKeyDown={(e) => {
                    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
                    if (e.key !== 'Tab') return;
                    // Results are reached with the arrow keys, so Tab only visits the other controls
                    const stops = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('input,button:not([tabindex="-1"])') ?? []);
                    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
                    if (e.target === edge) { e.preventDefault(); (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus(); }
                }}
                className="overlay-panel flex h-dvh w-full origin-top flex-col overflow-hidden bg-background shadow-2xl sm:h-auto sm:max-w-4xl sm:max-h-[min(40rem,78vh)] sm:rounded-[2rem]"
            >
                <div className="flex shrink-0 items-center gap-3 pl-5 pr-3 pt-2 sm:pl-7">
                    <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={onKeyDown}
                        placeholder="Search the site"
                        role="combobox"
                        aria-label="Search"
                        aria-expanded="true"
                        aria-autocomplete="list"
                        aria-controls="palette-results"
                        aria-activedescendant={current ? `palette-${current.id}` : undefined}
                        autoComplete="off"
                        spellCheck={false}
                        className="h-16 min-w-0 flex-1 bg-transparent font-headline text-2xl font-medium tracking-[-0.03em] outline-none placeholder:text-muted-foreground sm:text-3xl"
                    />
                    <button type="button" aria-label="Close search" onClick={close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted transition-colors hover:bg-foreground hover:text-background">
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>

                <div role="group" aria-label="Filter results" className="flex shrink-0 gap-1.5 overflow-x-auto px-5 pb-4 pt-1 [scrollbar-width:none] sm:px-7">
                    {FILTERS.map(({ label }, i) => (
                        <button
                            key={label}
                            type="button"
                            aria-pressed={filter === i}
                            onClick={() => { setFilter(i); inputRef.current?.focus(); }}
                            className={cn('shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors', filter === i ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground')}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <div className="flex min-h-0 flex-1 gap-1.5 p-1.5 pt-0">
                    <ul key={filter} ref={listRef} id="palette-results" role="listbox" aria-label="Results" className="min-h-[16rem] min-w-0 flex-1 overflow-y-auto overscroll-contain rounded-[1.25rem] bg-muted/60 p-2 sm:rounded-[1.5rem]">
                        {results.length === 0 && <li className="px-4 py-12 text-center text-muted-foreground">Nothing matches “{query}”.</li>}
                        {results.map((item, i) => {
                            const header = item.group !== lastGroup ? item.group : null;
                            lastGroup = item.group;
                            return (
                                <li key={item.id} role="presentation" className="rise" style={{ '--i': Math.min(i, 12) } as React.CSSProperties}>
                                    {header && <p className="px-3.5 pb-1.5 pt-4 text-xs text-muted-foreground">{header}</p>}
                                    <button
                                        type="button"
                                        tabIndex={-1}
                                        id={`palette-${item.id}`}
                                        role="option"
                                        aria-selected={i === active}
                                        data-index={i}
                                        onMouseMove={() => setActive(i)}
                                        onClick={() => item.run()}
                                        className={cn('flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-[15px] transition-colors duration-150', i === active && 'bg-background shadow-sm')}
                                    >
                                        <item.icon className={cn('h-4 w-4 shrink-0 transition-colors', i === active ? 'text-primary' : 'text-muted-foreground')} />
                                        <span className="min-w-0 flex-1 truncate"><Match text={item.label} query={query} /></span>
                                        {item.hint && <span className="max-w-[45%] shrink-0 truncate text-xs text-muted-foreground">{item.hint}</span>}
                                        {i === active && <CornerDownLeft className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>

                    {/* Preview of the highlighted result; the list already says all of it to screen readers */}
                    <div aria-hidden="true" className="hidden w-[20rem] shrink-0 overflow-hidden rounded-[1.5rem] bg-muted/60 p-2 md:block">
                        {current && (
                            <div key={current.id} className="flex h-full flex-col animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="relative aspect-[16/10] shrink-0 overflow-hidden rounded-[1.1rem] bg-background">
                                    {current.preview?.image
                                        ? <Image src={current.preview.image} alt="" fill sizes="304px" unoptimized={skipOptimization(current.preview.image)} className="object-cover object-top" />
                                        : current.preview?.cover
                                            ? <ProjectPlaceholder title={current.label} />
                                            : <span className="absolute inset-0 flex items-center justify-center text-primary"><current.icon className="h-14 w-14" /></span>}
                                </div>
                                <div className="p-3 pt-4">
                                    <p className="font-headline text-2xl font-medium leading-tight tracking-[-0.03em]">{current.label}</p>
                                    {current.preview?.text && <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted-foreground">{current.preview.text}</p>}
                                    {!!current.preview?.tags?.length && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{current.preview.tags.slice(0, 5).join(', ')}</p>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
