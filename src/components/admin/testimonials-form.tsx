'use client';

import { useState, useTransition } from 'react';
import { addTestimonialAction, updateTestimonialAction, deleteTestimonialAction, reorderTestimonialsAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Edit, MessageSquareQuote, Plus, Save } from 'lucide-react';
import { AdminPageHeader } from './admin-ui';
import { AdminList, AdminRow, AdminSaveBar, AdminSection, BackButton, RowThumb } from './admin-form';
import { useAdminAction } from './use-admin-action';
import { useDragReorder } from './use-drag-reorder';
import { StatusToggle } from './status-toggle';

const EMPTY = { quote: '', name: '', role: '', company: '', avatarUrl: '', linkUrl: '', sequence: 0, status: 'active' };

export function AdminTestimonialsForm({ initialData }: { initialData: any[] }) {
    // Read straight from props: revalidation after each save re-renders with fresh rows
    const items = initialData || [];
    const [editingId, setEditingId] = useState<number | 'new' | null>(null);
    const [formData, setFormData] = useState<any>(EMPTY);
    const [isPending, startTransition] = useTransition();
    const run = useAdminAction();
    const { ordered, rowProps, move } = useDragReorder(items, (ids) => run(reorderTestimonialsAction(ids), 'Order saved.'));

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const { ok } = await run(
                editingId === 'new' ? addTestimonialAction(formData) : updateTestimonialAction(formData.id, formData),
                'Testimonial saved.'
            );
            if (ok) setEditingId(null);
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Delete this testimonial?')) return;
        startTransition(async () => {
            await run(deleteTestimonialAction(id), 'Testimonial deleted.');
        });
    };

    if (editingId) {
        return (
            <form onSubmit={onSubmit} className="panels">
                <AdminPageHeader eyebrow="Testimonials" title={editingId === 'new' ? 'New testimonial' : 'Edit testimonial'} description="A recommendation from a manager, colleague or client." action={<BackButton onClick={() => setEditingId(null)} />} />
                <AdminSection title="Quote" description="In their words.">
                    <div className="space-y-2">
                        <Label htmlFor="t-quote">Quote</Label>
                        <Textarea id="t-quote" className="min-h-[140px] bg-background" value={formData.quote} onChange={(e) => setFormData({ ...formData, quote: e.target.value })} required />
                    </div>
                </AdminSection>
                <AdminSection title="Person">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        <div className="space-y-2">
                            <Label htmlFor="t-name">Name</Label>
                            <Input id="t-name" className="bg-background" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="t-role">Role</Label>
                            <Input id="t-role" className="bg-background" placeholder="Engineering Manager" value={formData.role || ''} onChange={(e) => setFormData({ ...formData, role: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="t-company">Company</Label>
                            <Input id="t-company" className="bg-background" value={formData.company || ''} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
                        </div>
                    </div>
                </AdminSection>
                <AdminSection title="Source and visibility" description="A link to the original makes it credible.">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        <div className="space-y-2">
                            <Label htmlFor="t-avatar">Photo URL (optional)</Label>
                            <Input id="t-avatar" className="bg-background" type="url" value={formData.avatarUrl || ''} onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="t-link">Source link (optional)</Label>
                            <Input id="t-link" className="bg-background" type="url" placeholder="LinkedIn recommendation URL" value={formData.linkUrl || ''} onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="t-status">Visibility</Label>
                            <select id="t-status" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={formData.status || 'active'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                                <option value="active">Published</option>
                                <option value="draft">Draft (hidden)</option>
                                <option value="archived">Archived (hidden)</option>
                            </select>
                        </div>
                    </div>
                </AdminSection>
                <AdminSaveBar label="Save testimonial" pending={isPending} onCancel={() => setEditingId(null)} />
            </form>
        );
    }

    return (
        <>
            <AdminPageHeader eyebrow="Content" title="Testimonials" description="Recommendations shown on the home page." action={<Button onClick={() => { setEditingId('new'); setFormData(EMPTY); }}><Plus /> New testimonial</Button>} />
            <AdminList items={ordered} sortable text={(item) => `${item.name} ${item.company} ${item.quote}`} icon={MessageSquareQuote} empty="No testimonials yet. The section stays hidden until you add one.">
                {(item, filtering) => (
                    <AdminRow
                        key={item.id}
                        id={item.id}
                        title={item.name}
                        status={item.status}
                        meta={<>&ldquo;{item.quote}&rdquo;</>}
                        thumb={<RowThumb contain src={item.avatarUrl} icon={MessageSquareQuote} />}
                        order={filtering ? undefined : { rowProps, move }}
                        onEdit={() => { setEditingId(item.id); setFormData({ ...EMPTY, ...item }); }}
                        onDelete={() => handleDelete(item.id)}
                        pending={isPending}
                    >
                        <StatusToggle item={{ ...item, title: item.name }} save={updateTestimonialAction} />
                    </AdminRow>
                )}
            </AdminList>
        </>
    );
}
