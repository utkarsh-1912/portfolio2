'use client';

import React, { useState, useTransition, useMemo } from 'react';
import { addProjectAction, updateProjectAction, deleteProjectAction, reorderProjectsAction, importFromGitHubAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { TagInput } from '@/components/ui/tag-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Code, Plus, Edit, Save, ExternalLink, Star } from 'lucide-react';
import { AdminPageHeader } from './admin-ui';
import { AdminList, AdminRow, AdminSaveBar, AdminSection, BackButton, ImageField, RowThumb } from './admin-form';
import { useAdminAction } from './use-admin-action';
import { useDragReorder } from './use-drag-reorder';
import { MarkdownEditor, clearDraft } from './markdown-editor';
import { GalleryEditor } from './gallery-editor';
import { Download } from 'lucide-react';
import { StatusToggle } from './status-toggle';

export function AdminProjectsForm({ initialData }: { initialData: any[] }) {
    // Read straight from props: revalidation after each save re-renders with fresh rows
    const projects = initialData || [];
    const [editingId, setEditingId] = useState<number | 'new' | null>(null);
    const [formData, setFormData] = useState<any>({});
    const [isPending, startTransition] = useTransition();
    const [isUploading, setIsUploading] = useState(false);
    const run = useAdminAction();
    const { ordered, rowProps, move } = useDragReorder(projects, (ids) => run(reorderProjectsAction(ids), 'Order saved.'));
    const [repoUrl, setRepoUrl] = useState('');
    const [isImporting, startImport] = useTransition();

    const handleImport = () => {
        startImport(async () => {
            const { ok, data } = await run(importFromGitHubAction(repoUrl), 'Imported from GitHub. Review and save.');
            if (ok && data) setFormData((prev: any) => ({ ...prev, ...data, tags: data.tags?.length ? data.tags : prev.tags }));
        });
    };

    // Calculate tag frequencies from initialData and sort descending
    const sortedTags = React.useMemo(() => {
        const tagFrequencies = (initialData || []).reduce((acc: Record<string, number>, proj: any) => {
            proj.tags?.forEach((tag: string) => {
                acc[tag] = (acc[tag] || 0) + 1;
            });
            return acc;
        }, {});
        return Object.entries(tagFrequencies)
            .sort((a, b) => b[1] - a[1])
            .map(([tag]) => tag);
    }, [initialData]);

    const handleEdit = (proj: any) => {
        setEditingId(proj.id);
        setFormData(proj);
    };

    const handleAddNew = () => {
        setEditingId('new');
        setFormData({ title: '', description: '', tags: [], imageUrl: '', gallery: [], liveUrl: '', githubUrl: '', sequence: 0, status: 'active', featured: false });
    };

    const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const tagsArray = e.target.value.split(',').map(t => t.trim());
        setFormData({ ...formData, tags: tagsArray });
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
                editingId === 'new' ? addProjectAction(formData) : updateProjectAction(formData.id, formData),
                'Project saved.'
            );
            if (ok) {
                ['problem', 'approach', 'architecture', 'results'].forEach((k) => clearDraft(`project-${editingId}-${k}`));
                setEditingId(null);
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this project?')) return;
        startTransition(async () => {
            await run(deleteProjectAction(id), 'Project deleted.');
        });
    };

    if (editingId) {
        return (
            <form onSubmit={onSubmit} className="panels">
                <AdminPageHeader eyebrow="Projects" title={editingId === 'new' ? 'New project' : formData.title || 'Edit project'} description="Everything visitors see on the card, in the popup and on the case-study page." action={<BackButton onClick={() => setEditingId(null)} />} />
                <AdminSection title="Basics" description="The name, summary and technologies on the project card.">
                    {editingId === 'new' && (
                        <div className="rounded-2xl bg-primary/10 p-5">
                            <Label htmlFor="import-repo">Start from a GitHub repo</Label>
                            <p className="mt-1 text-xs text-muted-foreground">Fills in the name, description, tags and links. You can edit everything before saving.</p>
                            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                <Input id="import-repo" className="bg-background" placeholder="https://github.com/utkarsh-1912/geocore" value={repoUrl} onChange={e => setRepoUrl(e.target.value)} />
                                <Button type="button" variant="outline" onClick={handleImport} disabled={!repoUrl.trim() || isImporting} className="gap-2 shrink-0">
                                    <Download className="h-4 w-4" /> {isImporting ? 'Importing…' : 'Import'}
                                </Button>
                            </div>
                        </div>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="projects-title">Title</Label>
                        <Input id="projects-title" className="bg-background font-headline" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="projects-description">Description</Label>
                        <Textarea id="projects-description" className="bg-background resize-none min-h-[100px]" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="projects-tags">Technologies</Label>
                            <TagInput id="projects-tags" 
                                value={formData.tags || []} 
                                onChange={(tags) => setFormData({ ...formData, tags })} 
                                suggestions={sortedTags} 
                                placeholder="Type a tag..." 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="projects-display-order">Display order</Label>
                            <Input id="projects-display-order" className="bg-background" type="number" min={0} value={formData.sequence ?? 0} onChange={e => setFormData({ ...formData, sequence: parseInt(e.target.value) || 0 })} />
                            <p className="text-xs text-muted-foreground">Lower = shown first (0 = top)</p>
                        </div>
                    </div>
                </AdminSection>
                <AdminSection title="Visibility" description="Featured projects lead the home page.">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="project-status">Visibility</Label>
                            <select
                                id="project-status"
                                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                                value={formData.status || 'active'}
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option value="active">Published</option>
                                <option value="draft">Draft (hidden)</option>
                                <option value="archived">Archived (hidden)</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label>Featured</Label>
                            <label className="flex h-10 items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                                <Checkbox checked={!!formData.featured} onCheckedChange={v => setFormData({ ...formData, featured: v === true })} />
                                Show large on the home page (first three)
                            </label>
                        </div>
                    </div>

                </AdminSection>
                <AdminSection title="Images" description="The cover shows on the card. Add more to turn the popup into a carousel.">
                    <ImageField id="project-cover" value={formData.imageUrl} uploading={isUploading} onFile={handleImageUpload} onClear={() => setFormData((prev: any) => ({ ...prev, imageUrl: '' }))} />

                    {/* Extra screenshots for the carousel (popup and case-study page) */}
                    <div className="space-y-4">
                        <Label>More screenshots (carousel)</Label>
                        <GalleryEditor
                            value={formData.gallery || []}
                            onChange={(gallery) => setFormData((prev: any) => ({ ...prev, gallery }))}
                            onMakeCover={(i) =>
                                setFormData((prev: any) => {
                                    const gallery = [...(prev.gallery || [])];
                                    const [picked] = gallery.splice(i, 1);
                                    // The old cover (if any) takes the picked image's place in the gallery
                                    if (prev.imageUrl) gallery.splice(i, 0, { url: prev.imageUrl, caption: null });
                                    return { ...prev, imageUrl: picked.url, gallery };
                                })
                            }
                        />
                    </div>

                </AdminSection>
                <AdminSection title="Links">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="projects-live-site">Live site</Label>
                            <Input id="projects-live-site" className="bg-background" type="url" value={formData.liveUrl || ''} onChange={e => setFormData({ ...formData, liveUrl: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="projects-source-code">Source code</Label>
                            <Input id="projects-source-code" className="bg-background" type="url" value={formData.githubUrl || ''} onChange={e => setFormData({ ...formData, githubUrl: e.target.value })} />
                        </div>
                    </div>

                </AdminSection>
                <AdminSection title="Case study" description="Optional Markdown sections for the project’s own page. Empty ones are hidden." aside={editingId !== 'new' && formData.slug && (
                    <a href={`/projects/${formData.slug}?preview=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Preview page <ExternalLink className="h-3.5 w-3.5" /></a>
                )}>
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="project-slug">URL name</Label>
                            <div className="flex items-center gap-2">
                                <span className="shrink-0 text-sm text-muted-foreground">/projects/</span>
                                <Input id="project-slug" className="bg-background font-mono" placeholder="auto from title" value={formData.slug || ''} onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase() })} />
                            </div>
                        </div>
                        {[
                            ['problem', 'The problem', 'What was broken, slow or missing? Who had the problem?'],
                            ['approach', 'Approach', 'Key decisions and trade-offs.'],
                            ['architecture', 'Architecture', 'Components, data flow, stack. Lists and code blocks work.'],
                            ['results', 'Results', 'Outcomes, numbers, what you learned.'],
                        ].map(([key, label, hint]) => (
                            <div key={key} className="space-y-2">
                                <Label htmlFor={`project-${key}`}>{label}</Label>
                                <MarkdownEditor
                                    id={`project-${key}`}
                                    draftKey={`project-${editingId}-${key}`}
                                    placeholder={hint}
                                    minHeight={140}
                                    value={formData[key] || ''}
                                    onChange={(v) => setFormData((prev: any) => ({ ...prev, [key]: v }))}
                                />
                            </div>
                        ))}
                    </div>
                </AdminSection>
                <AdminSaveBar label="Save project" pending={isPending} busy={isUploading} onCancel={() => setEditingId(null)} />
            </form>
        );
    }

    return (
        <>
            <AdminPageHeader eyebrow="Content" title="Projects" description="A star marks projects featured on the home page." action={<Button onClick={handleAddNew}><Plus /> New project</Button>} />
            <AdminList items={ordered} sortable text={(item) => `${item.title} ${item.tags?.join(' ')}`} icon={Code} empty="No projects yet. Add your first one.">
                {(item, filtering) => (
                    <AdminRow
                        key={item.id}
                        id={item.id}
                        title={item.title}
                        status={item.status}
                        meta={<>{item.featured && <Star aria-label="Featured" className="mr-1.5 inline h-3.5 w-3.5 fill-primary align-[-2px] text-primary" />}{item.tags?.slice(0, 4).join(', ')}</>}
                        thumb={<RowThumb src={item.imageUrl} icon={Code} />}
                        order={filtering ? undefined : { rowProps, move }}
                        onEdit={() => handleEdit(item)}
                        onDelete={() => handleDelete(item.id)}
                        pending={isPending}
                    >
                        <StatusToggle item={item} save={updateProjectAction} />
                        {item.slug && (
                            <Button asChild variant="ghost" size="icon" className="text-muted-foreground">
                                <a href={`/projects/${item.slug}?preview=1`} target="_blank" rel="noreferrer" aria-label={`Preview ${item.title}`}><ExternalLink /></a>
                            </Button>
                        )}
                    </AdminRow>
                )}
            </AdminList>
        </>
    );
}
