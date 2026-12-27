'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, FileText, Search, SquareTerminal } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { OPEN_PALETTE_EVENT } from '@/components/ui/command-palette';
import { LogoMark } from '@/components/ui/logo-mark';
import { cn } from '@/lib/utils';

export type MenuItem = { name: string; href: string; active: boolean };

const order = (i: number) => ({ '--i': i }) as React.CSSProperties;

/** Full-screen phone menu. It opens as a circle from the menu button while the links rise in one by one. */
export function MobileMenu({ items, resumeUrl, open, onOpenChange }: { items: MenuItem[]; resumeUrl?: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
    // What closed the menu. A link must not hand focus back to the button: that stops the scroll to its section
    const next = useRef<string | null>(null);
    const follow = (to: string) => { next.current = to; onOpenChange(false); };
    const pathname = usePathname();

    // The button is phone-only, so don't leave the menu open after rotating to a wide screen
    useEffect(() => {
        if (!open) return;
        const wide = matchMedia('(min-width: 768px)');
        const close = () => onOpenChange(false);
        wide.addEventListener('change', close);
        return () => wide.removeEventListener('change', close);
    }, [open, onOpenChange]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Trigger aria-label="Open menu" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full md:hidden">
                <span className="burger" aria-hidden="true"><i /><i /></span>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Content
                    aria-describedby={undefined}
                    onCloseAutoFocus={(e) => {
                        const to = next.current;
                        next.current = null;
                        if (!to) return;
                        e.preventDefault();
                        // These open once this one has let go of the page
                        if (to.startsWith('/#')) {
                            window.history.pushState(null, '', to);
                            document.getElementById(to.slice(2))?.scrollIntoView();
                        }
                        const event = { search: OPEN_PALETTE_EVENT, terminal: 'utkristi:terminal' }[to];
                        if (event) window.dispatchEvent(new Event(event));
                    }}
                    className="menu-sheet band fixed inset-0 z-[120] flex flex-col overflow-y-auto overscroll-contain outline-none"
                >
                    <Dialog.Title className="sr-only">Menu</Dialog.Title>
                    <div className="flex h-20 shrink-0 items-center justify-between pl-[1.375rem] pr-[1.125rem]">
                        <Link href="/" onClick={() => follow('link')} className="flex items-center gap-2" aria-label="Utkristi, home">
                            <LogoMark />
                            <span className="font-headline text-lg font-semibold tracking-tight">Utkristi</span>
                        </Link>
                        <Dialog.Close aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full">
                            <span className="burger" data-open="" aria-hidden="true"><i /><i /></span>
                        </Dialog.Close>
                    </div>

                    <nav aria-label="Menu" className="my-auto px-[1.375rem] py-6">
                        <ul>
                            {items.map((item, i) => (
                                <li key={item.name} className="menu-line border-b border-border" style={order(i)}>
                                    <Link
                                        href={item.href}
                                        aria-current={item.active ? 'page' : undefined}
                                        onClick={(e) => {
                                            // Sections of the page you're on need no navigation, only a scroll
                                            const here = pathname === '/' && item.href.startsWith('/#');
                                            if (here) e.preventDefault();
                                            follow(here ? item.href : 'link');
                                        }}
                                        className={cn('flex items-center justify-between py-[1.4svh] transition-[color,padding] duration-300 active:pl-3 active:text-primary', item.active && 'text-primary')}
                                    >
                                        <span className="display !leading-none text-[clamp(2.25rem,min(12.5vw,8svh),4.5rem)]">{item.name}</span>
                                        <ArrowUpRight className={cn('h-6 w-6 shrink-0', !item.active && 'text-muted-foreground')} strokeWidth={1.5} aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="menu-line grid shrink-0 grid-cols-2 gap-2 px-[1.375rem] pb-2" style={order(items.length)}>
                        <button type="button" onClick={() => follow('terminal')} className={cn('flex h-12 items-center gap-3 rounded-full bg-muted px-5 text-base', !resumeUrl && 'col-span-2')}>
                            <SquareTerminal className="h-4 w-4 text-primary" aria-hidden="true" /> Terminal
                        </button>
                        {resumeUrl && (
                            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" data-track="resume_open" data-track-label="menu" onClick={() => onOpenChange(false)} className="flex h-12 items-center gap-3 rounded-full bg-muted px-5 text-base">
                                <FileText className="h-4 w-4 text-primary" aria-hidden="true" /> Resume
                            </a>
                        )}
                    </div>
                    <div className="menu-line flex shrink-0 items-center gap-2 px-[1.375rem] pb-5" style={order(items.length + 1)}>
                        <button
                            type="button"
                            onClick={() => follow('search')}
                            className="flex h-12 flex-1 items-center gap-3 rounded-full bg-muted px-5 text-base text-muted-foreground"
                        >
                            <Search className="h-4 w-4" aria-hidden="true" /> Search the site
                        </button>
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted"><ThemeToggle /></span>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
