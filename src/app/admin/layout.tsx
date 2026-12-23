import { Metadata } from 'next';
import { Suspense } from 'react';
import { AdminSidebar } from '@/components/admin/sidebar';

export const metadata: Metadata = {
    title: 'Admin',
    description: 'Admin dashboard for portfolio content management',
    robots: { index: false, follow: false },
};

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex h-screen flex-col gap-1.5 overflow-hidden bg-[hsl(var(--canvas))] p-1.5 text-foreground antialiased md:flex-row">
            <Suspense fallback={<aside className="panel hidden w-64 md:block" />}>
                <AdminSidebar />
            </Suspense>

            {/* Not <main>: the root layout already provides it */}
            <div className="admin-panels relative min-w-0 flex-1 overflow-y-auto rounded-[1.5rem] md:rounded-[2rem]">
                <div className="panels min-h-full animate-in fade-in duration-500">
                    {children}
                </div>
            </div>
        </div>
    );
}
