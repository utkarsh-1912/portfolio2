'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle, CornerDownRight, Mail, Send, Trash2 } from 'lucide-react';
import { updateContactStatus, deleteContact, sendReply } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { AdminPageHeader } from './admin-ui';

type Contact = {
    id: number;
    name: string;
    email: string;
    message: string;
    status: string | null;
    createdAt: Date | null;
    adminReply: string | null;
};

const day = (date: Date | null) => (date ? new Date(date).toISOString().slice(0, 10) : 'No date');

export function AdminContactsView({ initialData }: { initialData: Contact[] }) {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const { toast } = useToast();
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [replyText, setReplyText] = useState('');
    const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'resolved'>('all');
    const [openId, setOpenId] = useState<number | null>(null);

    const handleStatusUpdate = (id: number, status: 'read' | 'unread' | 'resolved') => {
        startTransition(async () => {
            await updateContactStatus(id, status);
            router.refresh();
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this message?')) return;
        startTransition(async () => {
            await deleteContact(id);
            setOpenId(null);
            router.refresh();
        });
    };

    const handleSendReply = (id: number) => {
        if (!replyText.trim()) return;

        startTransition(async () => {
            const res = await sendReply(id, replyText);
            if (res.success) {
                toast({ title: 'Reply Sent', description: res.message });
                setReplyingTo(null);
                setReplyText('');
                router.refresh();
            } else {
                toast({ title: 'Failed to send', description: res.message, variant: 'destructive' });
            }
        });
    };

    const count = (status: string) => initialData.filter((c) => (c.status ?? 'unread') === status).length;
    const shown = initialData.filter((c) => filter === 'all' || (c.status ?? 'unread') === filter);
    // Wide screens always show a message; on phones the list comes first and a tap opens one
    const open = shown.find((c) => c.id === openId) ?? shown[0];

    const select = (id: number) => {
        setOpenId(id);
        setReplyingTo(null);
        setReplyText('');
    };

    return (
        <>
            <AdminPageHeader eyebrow="Inbox" title="Messages" description={count('unread') ? `${count('unread')} waiting for you.` : 'Nothing unread.'} />

            <div className="grid items-start gap-1.5 lg:grid-cols-[minmax(17rem,24rem)_1fr]">
                <section aria-label="Message list" className={cn('panel p-3 md:p-4', openId !== null && 'hidden lg:block')}>
                    <div className="flex flex-wrap gap-1 pb-3">
                        {(['all', 'unread', 'read', 'resolved'] as const).map((f) => (
                            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setOpenId(null); }} className={cn('rounded-full px-3 py-1.5 text-sm capitalize transition-colors', filter === f ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                                {f} <span className="font-mono text-xs">{f === 'all' ? initialData.length : count(f)}</span>
                            </button>
                        ))}
                    </div>
                    <ul>
                        {shown.map((c) => (
                            <li key={c.id}>
                                <button type="button" onClick={() => select(c.id)} aria-current={open?.id === c.id || undefined} className={cn('flex w-full gap-3 rounded-2xl p-3 text-left transition-colors', open?.id === c.id ? 'lg:bg-muted' : 'hover:bg-muted/60')}>
                                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-headline font-medium', c.status === 'unread' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground')} aria-hidden="true">{c.name[0]?.toUpperCase()}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-baseline justify-between gap-3">
                                            <span className={cn('truncate', c.status === 'unread' && 'font-semibold')}>{c.name}{c.status === 'unread' && <span className="sr-only"> (unread)</span>}</span>
                                            <span className="shrink-0 font-mono text-xs text-muted-foreground">{day(c.createdAt)}</span>
                                        </span>
                                        <span className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{c.message}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                    {shown.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted-foreground">{initialData.length ? `No ${filter} messages.` : 'No messages yet.'}</p>}
                </section>

                {open ? (
                    <article key={open.id} className={cn('panel animate-in fade-in slide-in-from-bottom-2 p-5 duration-300 md:p-10', openId === null && 'hidden lg:block')}>
                        <Button type="button" variant="secondary" size="sm" onClick={() => setOpenId(null)} className="mb-6 lg:hidden"><ArrowLeft /> All messages</Button>
                        <header className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h2 className="font-headline text-3xl font-medium tracking-[-0.04em] md:text-4xl">{open.name}</h2>
                                <a href={`mailto:${open.email}`} className="mt-1 block break-all text-muted-foreground transition-colors hover:text-primary">{open.email}</a>
                            </div>
                            <p className="flex items-center gap-2 text-sm capitalize text-muted-foreground">
                                <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', open.status === 'unread' ? 'bg-primary' : 'bg-muted-foreground/50')} /> {open.status ?? 'unread'} · {day(open.createdAt)}
                            </p>
                        </header>

                        <div className="mt-8 space-y-3">
                            <p className="max-w-2xl whitespace-pre-wrap break-words rounded-2xl rounded-tl-md bg-muted p-5 leading-relaxed">{open.message}</p>
                            {open.adminReply && (
                                <div className="ml-auto max-w-2xl rounded-2xl rounded-br-md bg-primary p-5 leading-relaxed text-primary-foreground">
                                    <p className="mb-2 text-xs font-medium">Your reply</p>
                                    <p className="whitespace-pre-wrap break-words">{open.adminReply}</p>
                                </div>
                            )}
                        </div>

                        {replyingTo === open.id && (
                            <div className="mt-6 space-y-3 animate-in fade-in slide-in-from-bottom-2">
                                <Textarea aria-label={`Reply to ${open.name}`} placeholder={`Write your reply to ${open.name}…`} value={replyText} onChange={(e) => setReplyText(e.target.value)} className="min-h-[160px]" autoFocus />
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="ghost" onClick={() => setReplyingTo(null)} disabled={isPending}>Cancel</Button>
                                    <Button type="button" onClick={() => handleSendReply(open.id)} disabled={isPending || !replyText.trim()}><Send /> {isPending ? 'Sending…' : 'Send reply'}</Button>
                                </div>
                            </div>
                        )}

                        <footer className="mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-5">
                            {replyingTo !== open.id && <Button type="button" onClick={() => setReplyingTo(open.id)} disabled={isPending}><CornerDownRight /> Reply</Button>}
                            {open.status === 'unread' && <Button type="button" variant="secondary" onClick={() => handleStatusUpdate(open.id, 'read')} disabled={isPending}>Mark as read</Button>}
                            {open.status === 'read' && (
                                <>
                                    <Button type="button" variant="secondary" onClick={() => handleStatusUpdate(open.id, 'resolved')} disabled={isPending}><CheckCircle /> Resolve</Button>
                                    <Button type="button" variant="ghost" onClick={() => handleStatusUpdate(open.id, 'unread')} disabled={isPending}>Mark unread</Button>
                                </>
                            )}
                            <Button type="button" variant="ghost" size="icon" onClick={() => handleDelete(open.id)} disabled={isPending} className="ml-auto text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 /><span className="sr-only">Delete message from {open.name}</span></Button>
                        </footer>
                    </article>
                ) : (
                    <div className="panel hidden min-h-[20rem] flex-col items-center justify-center gap-4 text-muted-foreground lg:flex">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted"><Mail className="h-6 w-6 text-primary" /></span>
                        <p>Messages from your contact form land here.</p>
                    </div>
                )}
            </div>
        </>
    );
}
