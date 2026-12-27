'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { useExperience } from '@/components/exchange/experience-provider';
import { useTheme } from '@/components/theme-provider';
import { MSG_NAMES, TAG_NAMES, symbol } from '@/lib/fix';
import { OPEN_SESSION_EVENT, record, useSession } from '@/lib/session-log';
import { cn } from '@/lib/utils';
import { FixMessage } from './fix-message';

const SECTIONS: Record<string, string> = {
    projects: 'the selected work', education: 'the experience', about: 'the about section', blog: 'the writing', contact: 'the contact section',
};
const PAGES: [RegExp, string][] = [
    [/^\/projects\/.+/, 'a case study'], [/^\/projects$/, 'all projects'], [/^\/about$/, 'the about page'], [/^\/blog\/.+/, 'an article'], [/^\/blog$/, 'all articles'],
];

let requests = 0;
/** Market Data Request (35=V): a one-off snapshot of one symbol. */
const look = (name: string, id: string) =>
    record('V', `Reading ${name}`, [[262, `R${++requests}`], [263, 0], [264, 0], [267, 1], [269, 2], [146, 1], [55, symbol(id)]]);

/** Records what the visitor does as FIX messages: the sections and pages they reach, and theme changes. */
function useRecorder(enabled: boolean) {
    const pathname = usePathname();
    const { theme } = useTheme();
    const { experience } = useExperience();
    const mode = experience === 'exchange' ? 'Exchange' : theme === 'dark' ? 'Dark' : 'Light';
    const lastMode = useRef<string | null>(null);
    const started = useRef(false);
    const seen = useRef(new Set<string>());

    useEffect(() => {
        if (!enabled) return;
        if (!started.current) {
            started.current = true;
            record('A', 'You logged on', [[98, 0], [108, 30]]);
            record('A', 'Welcome. This visit is a FIX session', [[98, 0], [108, 30]], true);
        }
        const page = PAGES.find(([pattern]) => pattern.test(pathname));
        if (page) look(page[1], pathname);
        if (pathname !== '/') return;

        const io = new IntersectionObserver((found) => {
            for (const { isIntersecting, target } of found) {
                if (!isIntersecting || seen.current.has(target.id)) continue;
                seen.current.add(target.id);
                look(SECTIONS[target.id], target.id);
            }
        }, { rootMargin: '-45% 0px -45% 0px' });
        Object.keys(SECTIONS).forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
        return () => io.disconnect();
    }, [enabled, pathname]);

    useEffect(() => {
        if (!enabled) return;
        // The saved theme loads just after the page, so only count changes the visitor makes
        const timer = setTimeout(() => {
            if (lastMode.current && lastMode.current !== mode) record('h', `You switched to the ${mode} theme`, [[335, `R${++requests}`], [336, symbol(mode)], [340, 2]]);
            lastMode.current = mode;
        }, 400);
        return () => clearTimeout(timer);
    }, [enabled, mode]);
}

/**
 * One quiet line in the corner showing the latest message in plain English. Opens into the
 * session log, where every message can be read raw or field by field. Phones open the log from the home page footer.
 */
export function SessionTape() {
    const pathname = usePathname();
    const enabled = !pathname.startsWith('/admin') && !pathname.startsWith('/login');
    useRecorder(enabled);
    const entries = useSession();
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);
    // On the home page it waits until the hero, whose buttons share this corner, has scrolled away
    const [clear, setClear] = useState(false);
    useEffect(() => {
        const hero = pathname === '/' ? document.getElementById('hero') : null;
        if (!hero) { setClear(true); return; }
        const io = new IntersectionObserver(([entry]) => setClear(!entry.isIntersecting), { rootMargin: '0px 0px -55% 0px' });
        io.observe(hero);
        return () => io.disconnect();
    }, [pathname]);
    const shown = clear || open;
    const toggle = useRef<HTMLButtonElement>(null);
    const close = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener(OPEN_SESSION_EVENT, show);
        return () => window.removeEventListener(OPEN_SESSION_EVENT, show);
    }, []);

    useEffect(() => {
        if (!open) return;
        close.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const last = entries[entries.length - 1];
    if (!enabled || !last) return null;

    return (
        <div className="fixed bottom-6 left-4 z-[90] sm:left-6">
            {open && (
                <section aria-label="Session log" className="absolute bottom-[3.75rem] left-0 flex max-md:fixed max-md:inset-x-1.5 max-md:bottom-1.5 max-md:max-h-[80svh] max-md:w-auto max-h-[min(34rem,70svh)] w-[min(32rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-300">
                    <header className="flex items-start justify-between gap-4 border-b border-border p-5">
                        <div>
                            <h2 className="font-headline text-xl font-medium tracking-[-0.03em]">Your visit, as a FIX session</h2>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                FIX is the protocol trading systems talk in, and I work on it. These messages are written in your browser and stay there.
                            </p>
                        </div>
                        <button ref={close} type="button" aria-label="Close session log" onClick={() => { setOpen(false); toggle.current?.focus(); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted transition-colors hover:bg-foreground hover:text-background">
                            <X className="h-4 w-4" />
                        </button>
                    </header>
                    <ol className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
                        {entries.map((entry, i) => ({ entry, i })).reverse().map(({ entry, i }) => {
                            const Arrow = entry.inbound ? ArrowDownLeft : ArrowUpRight;
                            return (
                                <li key={`${entry.at}-${entry.inbound}-${entry.seq}`} className="border-b border-border last:border-0">
                                    <button type="button" aria-expanded={expanded === i} onClick={() => setExpanded(expanded === i ? null : i)} className="block w-full py-3 text-left">
                                        <span className="flex items-center gap-2 text-sm font-medium">
                                            <Arrow className={cn('h-4 w-4 shrink-0', entry.inbound ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
                                            {entry.text}
                                            <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">{MSG_NAMES[entry.type]}</span>
                                        </span>
                                        <span className="mt-1.5 block pl-6"><FixMessage fields={entry.fields} /></span>
                                    </button>
                                    {expanded === i && (
                                        <dl className="mb-4 ml-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 rounded-xl bg-muted p-4 text-xs">
                                            {entry.fields.map(([tag, value], f) => (
                                                <div key={f} className="contents">
                                                    <dt className="text-muted-foreground"><span className="font-mono text-primary">{tag}</span> {TAG_NAMES[tag]}</dt>
                                                    <dd className="min-w-0 font-mono [overflow-wrap:anywhere]">{value}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}
            <button
                ref={toggle}
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className={cn('hidden h-12 max-w-[calc(100vw-5.75rem)] md:flex items-center gap-2.5 rounded-full border border-border bg-background/90 pl-3 pr-5 text-sm shadow-lg backdrop-blur-xl transition-[border-color,opacity,transform,visibility] duration-500 hover:border-foreground/40 motion-reduce:transition-none', !shown && 'invisible translate-y-4 opacity-0')}
            >
                <span key={`type-${entries.length}`} className="pop shrink-0 rounded-full bg-primary px-2 py-0.5 font-mono text-xs text-primary-foreground">35={last.type}</span>
                {/* Keyed, so each new message slides in */}
                <span key={`text-${entries.length}`} className="truncate animate-in fade-in slide-in-from-bottom-2 duration-500">{last.text}</span>
                <span className="sr-only">. Open the session log</span>
            </button>
        </div>
    );
}

/** Footer line that sums the visit up. */
export function SessionSummary() {
    const entries = useSession();
    const sent = entries.filter((e) => !e.inbound).length;
    const minutes = entries.length ? Math.round((entries[entries.length - 1].at - entries[0].at) / 60_000) : 0;
    return (
        <>
            {sent === 0 ? 'Thanks for the visit.' : <>You&apos;ve sent me <span className="text-primary">{sent} FIX message{sent === 1 ? '' : 's'}</span>{minutes > 0 && ` in ${minutes} minute${minutes === 1 ? '' : 's'}`}.</>}
            {sent > 0 && (
                <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SESSION_EVENT))} className="mt-5 block font-body text-base font-medium tracking-normal">
                    <span className="link-draw">Read your session log</span>
                </button>
            )}
        </>
    );
}
