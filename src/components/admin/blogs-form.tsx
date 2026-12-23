'use client';

import { useState, useTransition } from 'react';
import { addBlogAction, updateBlogAction, deleteBlogAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { TagInput } from '@/components/ui/tag-input';
import { FileText, Plus, Edit, Save, ExternalLink } from 'lucide-react';
import { AdminPageHeader } from './admin-ui';
import { AdminList, AdminRow, AdminSaveBar, AdminSection, BackButton, ImageField, RowThumb } from './admin-form';
import { useAdminAction } from './use-admin-action';
import { MarkdownEditor, clearDraft } from './markdown-editor';
import { StatusToggle } from './status-toggle';

export function AdminBlogsForm({ initialData }: { initialData: any[] }) {
    // Read straight from props: revalidation after each save re-renders with fresh rows
    const items = initialData || [];
    const [editingId, setEditingId] = useState<number | 'new' | null>(null);
    const [formData, setFormData] = useState<any>({});
    const [isPending, startTransition] = useTransition();
    const [isUploading, setIsUploading] = useState(false);
    const run = useAdminAction();

    const handleEdit = (item: any) => {
        setEditingId(item.id);
        setFormData(item);
    };

    const handleAddNew = () => {
        setEditingId('new');
        setFormData({ title: '', description: '', url: '', imageUrl: '', imageHint: '', sequence: 0, status: 'active', tags: [], publishedAt: '', slug: '', content: '' });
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
            if (data.url) {
                setFormData({ ...formData, imageUrl: data.url });
            } else {
                alert(data.error || 'Upload failed');
            }
        } catch (error) {
            alert('Upload error');
        } finally {
            setIsUploading(false);
        }
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const { ok } = await run(
                editingId === 'new' ? addBlogAction(formData) : updateBlogAction(formData.id, formData),
                'Post saved.'
            );
            if (ok) {
                clearDraft(`blog-${editingId}-content`);
                setEditingId(null);
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this blog post?')) return;
        startTransition(async () => {
            await run(deleteBlogAction(id), 'Post deleted.');
        });
    };

    if (editingId) {
        return (
            <form onSubmit={onSubmit} className="panels">
                <AdminPageHeader eyebrow="Writing" title={editingId === 'new' ? 'New article' : 'Edit article'} description="Link to something you published elsewhere, or write it here." action={<BackButton onClick={() => setEditingId(null)} />} />
                <AdminSection title="Basics" description="What shows on the article card.">
                    <div className="space-y-2">
                        <Label htmlFor="blogs-title">Title</Label>
                        <Input id="blogs-title" className="bg-background font-headline" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="blogs-summary">Summary</Label>
                        <Textarea id="blogs-summary" className="bg-background resize-none min-h-[100px]" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="blogs-original-url">Original URL</Label>
                            <Input id="blogs-original-url" className="bg-background" type="url" placeholder="https://medium.com/..." value={formData.url} onChange={e => setFormData({ ...formData, url: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="blogs-display-order">Display order</Label>
                            <Input id="blogs-display-order" className="bg-background" type="number" min={0} value={formData.sequence ?? 0} onChange={e => setFormData({ ...formData, sequence: parseInt(e.target.value) || 0 })} />
                            <p className="text-xs text-muted-foreground">Lower = shown first (0 = top)</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="blogs-tags">Tags</Label>
                            <TagInput id="blogs-tags" value={formData.tags || []} onChange={(tags) => setFormData({ ...formData, tags })} placeholder="Type a tag..." />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="blog-published">Published on</Label>
                            <Input id="blog-published" className="bg-background" type="date" value={formData.publishedAt || ''} onChange={e => setFormData({ ...formData, publishedAt: e.target.value })} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="blog-status">Visibility</Label>
                            <select
                                id="blog-status"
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
                <AdminSection title="Cover">
                    <ImageField id="blog-cover" value={formData.imageUrl} uploading={isUploading} onFile={handleImageUpload} onClear={() => setFormData((prev: any) => ({ ...prev, imageUrl: '' }))} />
                    <div className="space-y-2">
                        <Label htmlFor="blogs-placeholder-hint-optional">Placeholder hint (optional)</Label>
                        <Input id="blogs-placeholder-hint-optional" className="bg-background" value={formData.imageHint || ''} onChange={e => setFormData({ ...formData, imageHint: e.target.value })} />
                        <p className="text-xs text-muted-foreground mt-1">If no image is uploaded, this prompt is used to generate a placeholder.</p>
                    </div>
                </AdminSection>
                <AdminSection title="Publish on this site" description="Write it in Markdown to host it here. Leave it empty to keep linking to the original." aside={editingId !== 'new' && formData.slug && formData.content && (
                    <a href={`/blog/${formData.slug}?preview=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Preview article <ExternalLink className="h-3.5 w-3.5" /></a>
                )}>
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="blog-slug">URL name</Label>
                            <div className="flex items-center gap-2">
                                <span className="shrink-0 text-sm text-muted-foreground">/blog/</span>
                                <Input id="blog-slug" className="bg-background font-mono" placeholder="auto from title" value={formData.slug || ''} onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase() })} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="blog-content">Article (Markdown)</Label>
                            <MarkdownEditor
                                id="blog-content"
                                draftKey={`blog-${editingId}-content`}
                                minHeight={360}
                                placeholder={'## Heading\n\nWrite your article here. **Bold**, lists, links, `code` and tables all work.'}
                                value={formData.content || ''}
                                onChange={(v) => setFormData((prev: any) => ({ ...prev, content: v }))}
                            />
                        </div>
                    </div>

                </AdminSection>
                <AdminSaveBar label="Save article" pending={isPending} busy={isUploading} onCancel={() => setEditingId(null)} />
            </form>
        );
    }

    return (
        <>
            <AdminPageHeader eyebrow="Content" title="Writing" description="Articles hosted here or linked from elsewhere." action={<Button onClick={handleAddNew}><Plus /> New article</Button>} />
            <AdminList items={items} text={(item) => `${item.title} ${item.description}`} icon={FileText} empty="No articles yet. Add your first one.">
                {(item) => (
                    <AdminRow key={item.id} id={item.id} title={item.title} status={item.status} meta={item.description} thumb={<RowThumb src={item.imageUrl} icon={FileText} />} onEdit={() => handleEdit(item)} onDelete={() => handleDelete(item.id)} pending={isPending}>
                        <StatusToggle item={item} save={updateBlogAction} />
                    </AdminRow>
                )}
            </AdminList>
        </>
    );
}
