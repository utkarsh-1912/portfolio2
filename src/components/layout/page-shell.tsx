'use client';

import { usePathname } from 'next/navigation';

/**
 * Public pages sit on rounded panels over a tinted canvas. The home page lays out its own panels;
 * every other public page is one panel, tucked under the floating header. The admin is untouched.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    if (pathname.startsWith('/admin') || pathname.startsWith('/login')) return <>{children}</>;
    if (pathname === '/') return <div data-canvas>{children}</div>;
    return <div data-canvas className="p-1.5"><div className="panel -mt-[4.25rem] min-h-[80svh] pt-[4.25rem]">{children}</div></div>;
}
