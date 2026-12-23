'use client';

import { useState, useTransition } from 'react';
import { addCertificationAction, updateCertificationAction, deleteCertificationAction, reorderCertificationsAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { TagInput } from '@/components/ui/tag-input';
import { Award, Plus, Edit, Save } from 'lucide-react';
import { AdminPageHeader } from './admin-ui';
import { AdminList, AdminRow, AdminSaveBar, AdminSection, BackButton, ImageField, RowThumb } from './admin-form';
import { useAdminAction } from './use-admin-action';
import { useDragReorder } from './use-drag-reorder';
import { StatusToggle } from './status-toggle';

const EMPTY = {
    title: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    credentialUrl: '',
    imageUrl: '',
    skills: [] as string[],
    sequence: 0,
    status: 'active',
};

export function AdminCertificationsForm({ initialData }: { initialData: any[] }) {
    // Read straight from props: revalidation after each save re-renders with fresh rows
    const items = initialData || [];
    const [editingId, setEditingId] = useState<number | 'new' | null>(null);
    const [formData, setFormData] = useState<any>(EMPTY);
    const [isPending, startTransition] = useTransition();
    const [isUploading, setIsUploading] = useState(false);
    const run = useAdminAction();
    const { ordered, rowProps, move } = useDragReorder(items, (ids) => run(reorderCertificationsAction(ids), 'Order saved.'));

    const handleEdit = (item: any) => {
        setEditingId(item.id);
        setFormData({ ...EMPTY, ...item, issueDate: item.issueDate ?? '', expiryDate: item.expiryDate ?? '' });
    };

    const handleAddNew = () => {
        setEditingId('new');
        setFormData(EMPTY);
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const form = new FormData();
        form.append('image', file);
        try {
            const res = await fetch('/api/upload', { method: 'POST', body: form });
            const data = await res.json();
            if (data.url) setFormData((prev: any) => ({ ...prev, imageUrl: data.url }));
            else alert(data.error || 'Upload failed');
        } catch {
            alert('Upload error');
        } finally {
            setIsUploading(false);
        }
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const { ok } = await run(
                editingId === 'new' ? addCertificationAction(formData) : updateCertificationAction(formData.id, formData),
                'Certification saved.'
            );
            if (ok) setEditingId(null);
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this certification?')) return;
        startTransition(async () => {
            await run(deleteCertificationAction(id), 'Certification deleted.');
        });
    };

    if (editingId) {
        return (
            <form onSubmit={onSubmit} className="panels">
                <AdminPageHeader eyebrow="Certifications" title={editingId === 'new' ? 'New certification' : 'Edit certification'} description="Shown on the home page and the About page." action={<BackButton onClick={() => setEditingId(null)} />} />
                <AdminSection title="Credential" description="What it is and who issued it.">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="cert-title">Certification name</Label>
                            <Input id="cert-title" className="bg-background font-headline" placeholder="e.g. Generative AI Leader" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="cert-issuer">Issuer</Label>
                            <Input id="cert-issuer" className="bg-background" placeholder="e.g. Google Cloud" value={formData.issuer} onChange={e => setFormData({ ...formData, issuer: e.target.value })} required />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="cert-issued">Issued</Label>
                            <Input id="cert-issued" className="bg-background" type="date" value={formData.issueDate || ''} onChange={e => setFormData({ ...formData, issueDate: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="cert-expires">Expires</Label>
                            <Input id="cert-expires" className="bg-background" type="date" value={formData.expiryDate || ''} min={formData.issueDate || undefined} onChange={e => setFormData({ ...formData, expiryDate: e.target.value })} />
                            <p className="text-xs text-muted-foreground">Leave empty if it doesn&apos;t expire.</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="cert-order">Display order</Label>
                            <Input id="cert-order" className="bg-background" type="number" value={formData.sequence ?? 0} onChange={e => setFormData({ ...formData, sequence: parseInt(e.target.value) || 0 })} />
                            <p className="text-xs text-muted-foreground">Leave 0 to sort newest first.</p>
                        </div>
                    </div>

                </AdminSection>
                <AdminSection title="Proof" description="A link lets visitors verify it.">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="cert-url">Verification URL</Label>
                            <Input id="cert-url" className="bg-background" type="url" placeholder="https://www.credly.com/badges/..." value={formData.credentialUrl || ''} onChange={e => setFormData({ ...formData, credentialUrl: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="cert-id">Credential ID</Label>
                            <Input id="cert-id" className="bg-background" value={formData.credentialId || ''} onChange={e => setFormData({ ...formData, credentialId: e.target.value })} />
                        </div>
                    </div>

                </AdminSection>
                <AdminSection title="Details">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="certifications-tags">Skills covered</Label>
                            <TagInput id="certifications-tags" value={formData.skills || []} onChange={(skills) => setFormData({ ...formData, skills })} placeholder="Type a skill..." />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="cert-status">Visibility</Label>
                            <select
                                id="cert-status"
                                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                                value={formData.status || 'active'}
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option value="active">Published</option>
                                <option value="draft">Draft (hidden)</option>
                                <option value="archived">Archived (hidden)</option>
                            </select>
                        </div>
                    </div>

                </AdminSection>
                <AdminSection title="Badge" description="Optional. An award icon is used without one.">
                    <ImageField contain id="cert-badge" value={formData.imageUrl} uploading={isUploading} onFile={handleImageUpload} onClear={() => setFormData((prev: any) => ({ ...prev, imageUrl: '' }))} />
                </AdminSection>
                <AdminSaveBar label="Save certification" pending={isPending} busy={isUploading} onCancel={() => setEditingId(null)} />
            </form>
        );
    }

    return (
        <>
            <AdminPageHeader eyebrow="Content" title="Certifications" description="Credentials listed on your site." action={<Button onClick={handleAddNew}><Plus /> New certification</Button>} />
            <AdminList items={ordered} sortable text={(item) => `${item.title} ${item.issuer}`} icon={Award} empty="No certifications yet. Add your first one.">
                {(item, filtering) => (
                    <AdminRow
                        key={item.id}
                        id={item.id}
                        title={item.title}
                        status={item.status}
                        meta={[item.issuer, item.issueDate || 'no date', !item.credentialUrl && 'no verification link'].filter(Boolean).join(' · ')}
                        thumb={<RowThumb contain src={item.imageUrl} icon={Award} />}
                        order={filtering ? undefined : { rowProps, move }}
                        onEdit={() => handleEdit(item)}
                        onDelete={() => handleDelete(item.id)}
                        pending={isPending}
                    >
                        <StatusToggle item={item} save={updateCertificationAction} />
                    </AdminRow>
                )}
            </AdminList>
        </>
    );
}
