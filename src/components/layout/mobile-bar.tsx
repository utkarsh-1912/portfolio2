'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, Layers, Mail, PenLine, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MenuItem } from './mobile-menu';

const ICONS: Record<string, typeof Layers> = { Work: Layers, Experience: Briefcase, About: UserRound, Writing: PenLine, Contact: Mail };

/** Phone navigation within reach of the thumb. It leaves and returns with the header, and steps aside while something is being typed. */
export function MobileBar({ items, hidden }: { items: MenuItem[]; hidden: boolean }) {
    const [typing, setTyping] = useState(false);
    useEffect(() => {
        const update = () => setTyping(!!document.activeElement?.matches('input, textarea, select'));
        // focusout fires before the next field takes focus
        const later = () => setTimeout(update);
        document.addEventListener('focusin', update);
        document.addEventListener('focusout', later);
        return () => {
            document.removeEventListener('focusin', update);
            document.removeEventListener('focusout', later);
        };
    }, []);

    return (
        <nav aria-label="Sections" className={cn('mobile-bar md:hidden', (hidden || typing) && 'invisible translate-y-[150%]')}>
            <ul className="grid grid-cols-5">
                {items.map(({ name, href, active }) => {
                    const Icon = ICONS[name] ?? Layers;
                    return (
                        <li key={name}>
                            <Link href={href} aria-current={active ? 'true' : undefined} className={cn('flex h-14 flex-col items-center justify-center gap-1 rounded-full text-xs transition-colors duration-300', active ? 'font-medium text-primary' : 'text-muted-foreground')}>
                                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                                {name}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
