'use client';

import { usePathname } from 'next/navigation';

/**
 * Public pages sit on rounded panels over a tinted canvas, tucked under the floating header.
 * A page lays out its own `.panels`; one that doesn't (404, loading) becomes a single panel.
 * The admin has its own layout on the same canvas.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    if (pathname.startsWith('/admin') || pathname.startsWith('/login')) return <>{children}</>;
    if (pathname === '/') return <div data-canvas>{children}</div>;
    return <div data-canvas className="page-shell">{children}</div>;
}
