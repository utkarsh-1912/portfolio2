'use client';

import { useState, useTransition } from 'react';
import { addEducationAction, updateEducationAction, deleteEducationAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { GraduationCap, Briefcase, Plus, Edit, Save } from 'lucide-react';
import { formatDuration, parseDuration } from '@/lib/timeline';
import { AdminPageHeader } from './admin-ui';
import { AdminList, AdminRow, AdminSaveBar, AdminSection, BackButton, RowThumb } from './admin-form';
import { useAdminAction } from './use-admin-action';

// <input type="month"> works with "YYYY-MM"; the database stores "YYYY-MM-01".
const toMonth = (iso?: string | null) => (iso ? iso.slice(0, 7) : '');
const fromMonth = (month: string) => (month ? `${month}-01` : null);

export function AdminEducationForm({ initialData }: { initialData: any[] }) {
    // Read straight from props: revalidation after each save re-renders with fresh, sorted rows
    const items = initialData || [];
    const [editingId, setEditingId] = useState<number | 'new' | null>(null);
    const [formData, setFormData] = useState<any>({});
    const [isPending, startTransition] = useTransition();
    const run = useAdminAction();

    const handleEdit = (item: any) => {
        // Rows created before dates existed: prefill from the old free-text duration
        const dates = item.startDate ? { startDate: item.startDate, endDate: item.endDate } : parseDuration(item.duration || '');
        setEditingId(item.id);
        setFormData({
            ...item,
            startMonth: toMonth(dates.startDate),
            endMonth: toMonth(dates.endDate),
            current: !dates.endDate,
            sequence: item.sequence ?? 0,
        });
    };

    const handleAddNew = () => {
        setEditingId('new');
        setFormData({ degree: '', institution: '', description: '', icon: 'Briefcase', startMonth: '', endMonth: '', current: false, sequence: 0 });
    };

    const startDate = fromMonth(formData.startMonth || '');
    const endDate = formData.current ? null : fromMonth(formData.endMonth || '');
    const durationPreview = startDate ? formatDuration(startDate, endDate) : '';

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            degree: formData.degree,
            institution: formData.institution,
            description: formData.description,
            icon: formData.icon,
            startDate,
            endDate,
            sequence: formData.sequence,
        };
        startTransition(async () => {
            const { ok } = await run(
                editingId === 'new' ? addEducationAction(payload) : updateEducationAction(formData.id, payload),
                'Timeline entry saved.'
            );
            if (ok) setEditingId(null);
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this career/education entry?')) return;
        startTransition(async () => {
            await run(deleteEducationAction(id), 'Timeline entry deleted.');
        });
    };

    if (editingId) {
        return (
            <form onSubmit={onSubmit} className="panels">
                <AdminPageHeader eyebrow="Experience" title={editingId === 'new' ? 'New entry' : 'Edit entry'} description="A job or a course on your timeline." action={<BackButton onClick={() => setEditingId(null)} />} />
                <AdminSection title="Role" description="Consecutive roles at the same company are joined and shown as a promotion.">
                    <div className="space-y-2">
                        <Label>Type</Label>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, icon: 'GraduationCap' })}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full border text-sm font-medium transition-colors ${formData.icon !== 'Briefcase'
                                        ? 'border-foreground bg-foreground text-background'
                                        : 'border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                                    }`}
                            >
                                <GraduationCap className="h-4 w-4" /> Education
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, icon: 'Briefcase' })}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full border text-sm font-medium transition-colors ${formData.icon === 'Briefcase'
                                        ? 'border-foreground bg-foreground text-background'
                                        : 'border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                                    }`}
                            >
                                <Briefcase className="h-4 w-4" /> Work
                            </button>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="education-job-title-or-degree">Job title or degree</Label>
                        <Input id="education-job-title-or-degree" className="bg-background font-headline" value={formData.degree} onChange={e => setFormData({ ...formData, degree: e.target.value })} required />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="education-company-or-institution">Company or institution</Label>
                            <Input id="education-company-or-institution" className="bg-background" value={formData.institution} onChange={e => setFormData({ ...formData, institution: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="education-order-override">Order override</Label>
                            <Input id="education-order-override" className="bg-background" type="number" value={formData.sequence ?? 0} onChange={e => setFormData({ ...formData, sequence: parseInt(e.target.value) || 0 })} />
                            <p className="text-xs text-muted-foreground">Leave 0 to sort newest first. Negative = pin to top.</p>
                        </div>
                    </div>
                </AdminSection>
                <AdminSection title="Dates" description="These draw the bar on the career map.">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="edu-start">Start</Label>
                            <Input id="edu-start" className="bg-background" type="month" value={formData.startMonth} onChange={e => setFormData({ ...formData, startMonth: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edu-end">End</Label>
                            <Input id="edu-end" className="bg-background" type="month" value={formData.current ? '' : formData.endMonth} min={formData.startMonth || undefined} disabled={formData.current} onChange={e => setFormData({ ...formData, endMonth: e.target.value })} required={!formData.current} />
                            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                                <Checkbox checked={!!formData.current} onCheckedChange={v => setFormData({ ...formData, current: v === true })} />
                                I currently work / study here
                            </label>
                        </div>
                    </div>
                    {durationPreview && (
                        <p className="text-xs text-muted-foreground">Shown on the site as <span className="font-medium text-primary">{durationPreview}</span></p>
                    )}
                </AdminSection>
                <AdminSection title="What you did" description="Each sentence becomes its own line. Lead with what changed because of your work.">
                    <div className="space-y-2">
                        <Label htmlFor="education-description">Description</Label>
                        <Textarea id="education-description" className="bg-background resize-none" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required rows={6} />
                    </div>
                </AdminSection>
                <AdminSaveBar label="Save entry" pending={isPending} onCancel={() => setEditingId(null)} />
            </form>
        );
    }

    return (
        <>
            <AdminPageHeader eyebrow="Content" title="Experience" description="Your work and education, newest first." action={<Button onClick={handleAddNew}><Plus /> New entry</Button>} />
            <AdminList items={items} text={(item) => `${item.degree} ${item.institution}`} icon={Briefcase} empty="No work or education yet. Add your first entry.">
                {(item) => (
                    <AdminRow key={item.id} id={item.id} title={item.degree} meta={`${item.institution} · ${item.duration}`} thumb={<RowThumb contain icon={item.icon === 'Briefcase' ? Briefcase : GraduationCap} />} onEdit={() => handleEdit(item)} onDelete={() => handleDelete(item.id)} pending={isPending} />
                )}
            </AdminList>
        </>
    );
}
