'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    Text,
    UserCircle,
    Code,
    GraduationCap,
    FileText,
    LogOut,
    Menu,
    ArrowUpRight,
    Mail,
    Award,
    MessageSquareQuote,
    Files,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet';
import { LogoMark } from '../ui/logo-mark';
import { ThemeToggle } from '../theme-toggle';
import { useState, useEffect, useRef } from 'react';

const navGroups = [
    {
        label: 'Overview',
        items: [{ href: '/admin', id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
        label: 'Content',
        items: [
            { href: '/admin?tab=hero', id: 'hero', label: 'Hero', icon: Text },
            { href: '/admin?tab=about', id: 'about', label: 'About & Skills', icon: UserCircle },
            { href: '/admin?tab=education', id: 'education', label: 'Experience', icon: GraduationCap },
            { href: '/admin?tab=certifications', id: 'certifications', label: 'Certifications', icon: Award },
            { href: '/admin?tab=projects', id: 'projects', label: 'Projects', icon: Code },
            { href: '/admin?tab=blogs', id: 'blogs', label: 'Writing', icon: FileText },
            { href: '/admin?tab=testimonials', id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
            { href: '/admin?tab=pages', id: 'pages', label: 'Now & Uses', icon: Files },
        ],
    },
    {
        label: 'Inbox',
        items: [{ href: '/admin?tab=contacts', id: 'contacts', label: 'Messages', icon: Mail }],
    },
];

function SidebarContent({ currentTab, onNavigate }: { currentTab: string; onNavigate?: () => void }) {
    const nav = useRef<HTMLElement>(null);
    // Where the highlight sits; it slides between items as the tab changes
    const [mark, setMark] = useState<{ top: number; height: number } | null>(null);
    useEffect(() => {
        const el = nav.current;
        if (!el) return;
        // Measured from the list item, whose position ignores its entry animation, and again
        // whenever the sidebar resizes: it has no size while hidden on phones
        const measure = () => {
            const item = el.querySelector('[aria-current]')?.closest('li');
            setMark(item?.offsetHeight ? { top: item.offsetTop, height: item.offsetHeight } : null);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [currentTab]);
    let order = 0;

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    };

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center justify-between px-5">
                <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2">
                    <LogoMark />
                    <span className="font-headline text-lg font-semibold tracking-tight">Utkristi</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Admin</span>
                </Link>
            </div>

            <nav ref={nav} className="relative flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
                {mark && <span aria-hidden="true" className="absolute inset-x-3 top-0 rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={{ height: mark.height, transform: `translateY(${mark.top}px)` }} />}
                {navGroups.map((group) => (
                    <div key={group.label} className="mb-6">
                        <p className="eyebrow px-3 pb-2">{group.label}</p>
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const isActive = currentTab === item.id;
                                return (
                                    <li key={item.id} className={onNavigate && 'rise'} style={{ '--i': order++ } as React.CSSProperties}>
                                        <Link
                                            href={item.href}
                                            onClick={onNavigate}
                                            aria-current={isActive ? 'page' : undefined}
                                            className={cn(
                                                'relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm transition-colors duration-300',
                                                isActive
                                                    ? cn('text-primary-foreground', !mark && 'bg-primary')
                                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                            )}
                                        >
                                            <item.icon className="h-4 w-4" />
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="space-y-1 border-t border-border p-3">
                <Link
                    href="/"
                    target="_blank"
                    className="flex items-center gap-3 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <ArrowUpRight className="h-4 w-4" />
                    View site
                </Link>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                    <LogOut className="h-4 w-4" />
                    Log out
                </button>
                <div className="flex items-center justify-between px-3 pt-2">
                    <span className="text-xs text-muted-foreground">Theme</span>
                    <ThemeToggle allowExchange={false} />
                </div>
            </div>
        </div>
    );
}

export function AdminSidebar() {
    const searchParams = useSearchParams();
    const currentTab = searchParams.get('tab') || 'dashboard';
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    // Close mobile sheet on tab change
    useEffect(() => {
        setIsMobileOpen(false);
    }, [currentTab]);

    return (
        <>
            {/* Mobile top bar */}
            <div className="panel z-20 flex shrink-0 items-center justify-between px-4 py-2 md:hidden">
                <Link href="/admin" className="flex items-center gap-2">
                    <LogoMark />
                    <span className="font-headline text-lg font-semibold tracking-tight">Admin</span>
                </Link>
                <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Menu className="h-5 w-5" />
                            <span className="sr-only">Open admin menu</span>
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="inset-y-1.5 left-1.5 h-auto w-[min(19rem,calc(100vw-3.5rem))] overflow-hidden rounded-[1.5rem] border-0 p-0">
                        <SheetHeader className="sr-only">
                            <SheetTitle>Admin navigation</SheetTitle>
                        </SheetHeader>
                        <SidebarContent currentTab={currentTab} onNavigate={() => setIsMobileOpen(false)} />
                    </SheetContent>
                </Sheet>
            </div>

            {/* Desktop sidebar */}
            <aside className="panel z-10 hidden h-full !w-64 shrink-0 flex-col md:flex">
                <SidebarContent currentTab={currentTab} />
            </aside>
        </>
    );
}
