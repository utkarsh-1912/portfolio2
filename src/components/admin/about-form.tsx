'use client';

import { useState, useTransition, useRef } from 'react';
import { updateAboutAction } from '../../app/admin/actions';
import { addSkillCategoryAction, updateSkillCategoryAction, deleteSkillCategoryAction, reorderSkillsAction } from '../../app/admin/actions';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Plus, Trash2, Save, ChevronDown, ChevronUp, GripVertical, ArrowUpDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AdminPageHeader } from './admin-ui';
import { AdminSaveBar, AdminSection } from './admin-form';
import { useAdminAction } from './use-admin-action';
import { IconPicker, LucideIcon } from './icon-picker';

// ─── Skill Types ──────────────────────────────────────────────
type SkillItem = { name: string; icon: string };
type SkillCategory = { id: number; category: string; categoryIcon: string; items: SkillItem[] };

// ─── Skill Category Card ──────────────────────────────────────
function SkillCategoryCard({ cat, onDelete }: { cat: SkillCategory; onDelete: (id: number) => void }) {
    const [category, setCategory] = useState(cat.category);
    const [categoryIcon, setCategoryIcon] = useState(cat.categoryIcon);
    const [items, setItems] = useState<SkillItem[]>(cat.items || []);
    const [isOpen, setIsOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const run = useAdminAction();

    const addItem = () => setItems([...items, { name: '', icon: 'Code' }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: keyof SkillItem, value: string) => {
        const updated = [...items];
        updated[i] = { ...updated[i], [field]: value };
        setItems(updated);
    };

    const handleSave = () => {
        startTransition(async () => {
            const { ok } = await run(updateSkillCategoryAction(cat.id, { category, categoryIcon, items }));
            if (!ok) return;
            toast({ title: 'Saved!', description: `"${category}" updated.` });
        });
    };

    return (
        <div className="overflow-hidden rounded-2xl bg-muted/50">
            {/* Header */}
            <div
                className="flex items-center justify-between py-3 px-4 cursor-pointer transition-colors hover:bg-muted"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-3">
                    <LucideIcon name={categoryIcon} className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-headline text-lg font-medium tracking-[-0.02em]">{category}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{items.length} skills</span>
                </div>
                {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </div>

            {isOpen && (
                <div className="border-t border-border">
                    <div className="p-4 space-y-4">
                        {/* Category meta */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-sm" htmlFor={`skill-group-${cat.id}`}>Group name</Label>
                                <Input
                                    id={`skill-group-${cat.id}`}
                                    value={category}
                                    onChange={e => setCategory(e.target.value)}
                                    className="bg-background h-10 text-sm"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-sm">Icon</Label>
                                <IconPicker value={categoryIcon} onChange={setCategoryIcon} />
                            </div>
                        </div>

                        {/* Skill items */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm">Skills</Label>
                                <Button type="button" variant="outline" size="sm" onClick={addItem} className="text-xs border-border hover:bg-muted hover:text-primary gap-1 h-7">
                                    <Plus className="h-3 w-3" /> Add Skill
                                </Button>
                            </div>
                            <div className="space-y-1.5">
                                {items.map((item, i) => (
                                    <div key={i} className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 sm:items-center group rounded-xl bg-background/60 p-2 sm:bg-transparent sm:p-0">
                                        {/* Row 1 (mobile) / inline (desktop): grip + icon preview + name */}
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                            <GripVertical className="h-4 w-4 text-muted-foreground/30 shrink-0 hidden sm:block" />
                                            <LucideIcon name={item.icon} className="h-4 w-4 text-primary shrink-0" />
                                            <Input
                                                value={item.name}
                                                onChange={e => updateItem(i, 'name', e.target.value)}
                                                placeholder="Skill name"
                                                aria-label="Skill name"
                                                className="bg-background h-10 text-sm min-w-0"
                                            />
                                        </div>
                                        {/* Row 2 (mobile) / inline (desktop): icon picker + delete */}
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 sm:w-36 sm:flex-none">
                                                <IconPicker
                                                    value={item.icon}
                                                    onChange={v => updateItem(i, 'icon', v)}
                                                />
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeItem(i)}
                                                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 h-8 w-8"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {items.length === 0 && (
                                    <p className="text-xs text-muted-foreground py-3 px-2 border border-dashed border-border text-center">No skills yet.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="py-2.5 px-4 border-t border-border flex justify-between gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(cat.id)}
                            className="text-destructive hover:bg-destructive/10 text-xs gap-1 h-8"
                        >
                            <Trash2 className="h-3 w-3" /> Delete group
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleSave}
                            disabled={isPending}
                            className="gap-1 text-xs h-8"
                        >
                            <Save className="h-3 w-3" /> {isPending ? 'Saving...' : 'Save'}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Main About Form ──────────────────────────────────────────
export function AdminAboutForm({ initialData, skillsData }: { initialData: any; skillsData?: any[] }) {
    const [paragraphs, setParagraphs] = useState<string[]>(initialData?.paragraphs || ['']);
    const [categories, setCategories] = useState<SkillCategory[]>(skillsData || []);
    const [isPending, startTransition] = useTransition();
    const [isAddingCat, startAddTransition] = useTransition();
    const [dragOverId, setDragOverId] = useState<number | null>(null);
    const dragIdRef = useRef<number | null>(null);
    const { toast } = useToast();
    const run = useAdminAction();

    const handleParagraphChange = (index: number, value: string) => {
        const newParagraphs = [...paragraphs];
        newParagraphs[index] = value;
        setParagraphs(newParagraphs);
    };

    const addParagraph = () => setParagraphs([...paragraphs, '']);
    const removeParagraph = (index: number) => {
        setParagraphs(paragraphs.filter((_, i) => i !== index));
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            await run(updateAboutAction(initialData.id, paragraphs), 'About section updated.');
        });
    };

    const handleAddCategory = () => {
        startAddTransition(async () => {
            const { data: newCat } = await run(addSkillCategoryAction({ category: 'New Category', categoryIcon: 'Code', items: [] }));
            if (newCat) {
                setCategories(prev => [...prev, newCat as SkillCategory]);
                toast({ title: 'Category Added', description: 'Expand it below to edit.' });
            }
        });
    };

    const handleDeleteCategory = (id: number) => {
        startTransition(async () => {
            const { ok } = await run(deleteSkillCategoryAction(id), 'Skill category removed.');
            if (ok) setCategories(prev => prev.filter(c => c.id !== id));
        });
    };

    // ── Drag-to-reorder handlers ──
    const handleDragStart = (id: number) => {
        dragIdRef.current = id;
    };

    const handleDragOver = (e: React.DragEvent, overId: number) => {
        e.preventDefault();
        if (dragIdRef.current === overId) return;
        setDragOverId(overId);
    };

    const handleDrop = (e: React.DragEvent, dropId: number) => {
        e.preventDefault();
        setDragOverId(null);
        const draggedId = dragIdRef.current;
        if (!draggedId || draggedId === dropId) return;

        const updated = [...categories];
        const fromIdx = updated.findIndex(c => c.id === draggedId);
        const toIdx = updated.findIndex(c => c.id === dropId);
        const [moved] = updated.splice(fromIdx, 1);
        updated.splice(toIdx, 0, moved);
        setCategories(updated);
        // persist order in background (kept out of the state updater, which may run twice)
        run(reorderSkillsAction(updated.map(c => c.id)));

        dragIdRef.current = null;
    };

    const handleDragEnd = () => {
        setDragOverId(null);
        dragIdRef.current = null;
    };

    return (
        <div className="panels">
            <AdminPageHeader eyebrow="Content" title="About" description="Your bio and the skills listed under it." />

            {/* ── Bio Paragraphs ── */}
            <form onSubmit={onSubmit} className="panels">
                <AdminSection title="Bio" description="The first paragraph is shown large, so make it count." aside={<Button type="button" variant="secondary" size="sm" onClick={addParagraph}><Plus /> Add paragraph</Button>}>
                        <div className="space-y-4">
                            {paragraphs.map((p, index) => (
                                <div key={index} className="flex gap-3 items-start group">
                                    <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs text-muted-foreground mt-2 font-mono">
                                        {index + 1}
                                    </span>
                                    <Textarea
                                        className="bg-background resize-none flex-1 min-h-[100px]"
                                        value={p}
                                        aria-label={`Paragraph ${index + 1}`}
                                        placeholder="A few sentences about you"
                                        onChange={e => handleParagraphChange(index, e.target.value)}
                                        required
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeParagraph(index)}
                                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 mt-1"
                                        disabled={paragraphs.length === 1}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">Remove</span>
                                    </Button>
                                </div>
                            ))}
                        </div>
                </AdminSection>
                <AdminSaveBar label="Save bio" pending={isPending} />
            </form>

            {/* ── Skills Manager ── */}
            <AdminSection title="Skills" description="Drag groups to reorder them. A group with “Core” in its name fills the home page marquee." aside={<Button type="button" variant="secondary" size="sm" onClick={handleAddCategory} disabled={isAddingCat}><Plus /> Add group</Button>}>
                <div className="space-y-2">
                    {categories.map(cat => (
                        <div
                            key={cat.id}
                            draggable
                            onDragStart={() => handleDragStart(cat.id)}
                            onDragOver={e => handleDragOver(e, cat.id)}
                            onDrop={e => handleDrop(e, cat.id)}
                            onDragEnd={handleDragEnd}
                            className={`relative transition-all duration-150 ${
                                dragOverId === cat.id
                                    ? 'border-t-2 border-primary scale-[1.01]'
                                    : ''
                            }`}
                        >
                            {/* Drag handle strip */}
                            <div
                                className="absolute left-0 top-0 h-full w-6 flex items-center justify-center cursor-grab active:cursor-grabbing hover:text-foreground transition-colors z-10 select-none"
                                title="Drag to reorder"
                            >
                                <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                            </div>
                            <div className="pl-6">
                                <SkillCategoryCard cat={cat} onDelete={handleDeleteCategory} />
                            </div>
                        </div>
                    ))}
                    {categories.length === 0 && (
                        <div className="border border-dashed border-border py-12 text-center text-muted-foreground text-sm">
                            No skill groups yet. Add one to get started.
                        </div>
                    )}
                </div>
            </AdminSection>
        </div>
    );
}
