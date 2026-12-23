'use client';

import { useState, useTransition, useRef, useCallback } from 'react';
import { updateHeroAction, uploadImageAction } from '../../app/admin/actions';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { Save, Upload, Loader2, CheckCircle2, RotateCcw } from 'lucide-react';
import { XLogo } from '@/components/ui/x-logo';
import { AdminPageHeader } from './admin-ui';
import { AdminSaveBar, AdminSection } from './admin-form';
import { useAdminAction } from './use-admin-action';

const DEFAULT_PHOTO = '/profile.jpg';

export function AdminHeroForm({ initialData }: { initialData: any }) {
    const [data, setData] = useState(initialData || {
        title: '', roles: [], description: '', githubUrl: '', linkedinUrl: '', twitterUrl: '', photoUrl: ''
    });
    const [isPending, startTransition] = useTransition();
    const run = useAdminAction();

    // Photo upload state
    const [preview, setPreview] = useState<string>(initialData?.photoUrl || DEFAULT_PHOTO);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
    const [uploadError, setUploadError] = useState('');
    const [isDragging, setIsDragging] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleRolesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rolesArray = e.target.value.split(',').map(r => r.trim());
        setData({ ...data, roles: rolesArray });
    };

    const processFile = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) {
            setUploadError('Please select an image file.');
            return;
        }
        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64 = reader.result as string;
            setPreview(base64);        // immediate local preview
            setUploadStatus('uploading');
            setUploadError('');

            const res = await uploadImageAction(base64);
            if (res.success && res.url) {
                setData((prev: any) => ({ ...prev, photoUrl: res.url }));
                setPreview(res.url);
                setUploadStatus('done');
            } else {
                setUploadError(res.error || 'Upload failed.');
                setUploadStatus('error');
                // Don't save the base64 data URL: it would bloat the database row. Keep the previous photo.
                setPreview(initialData?.photoUrl || DEFAULT_PHOTO);
            }
        };
        reader.readAsDataURL(file);
    }, []);

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) processFile(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) processFile(file);
    };

    const resetPhoto = () => {
        setPreview(DEFAULT_PHOTO);
        setData((prev: any) => ({ ...prev, photoUrl: '' }));
        setUploadStatus('idle');
        setUploadError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            await run(updateHeroAction(data.id, data), 'Hero section updated.');
        });
    };

    const isUsingDefault = !data.photoUrl;

    return (
        <form onSubmit={onSubmit} className="panels">
            <AdminPageHeader eyebrow="Content" title="Hero" description="Your photo, introduction and links." />
            <AdminSection title="Photo" description="Used on the About page and in the About section.">
                <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                        {/* Preview circle */}
                        <div className="flex-shrink-0 flex flex-col items-center gap-2">
                            <div className="relative w-28 h-28">
                                <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-border bg-muted shadow-md">
                                    <img
                                        src={preview}
                                        alt="Profile preview"
                                        className="w-full h-full object-cover"
                                        onError={() => setPreview(DEFAULT_PHOTO)}
                                    />
                                </div>
                                {/* Status indicator */}
                                {uploadStatus === 'uploading' && (
                                    <div className="absolute inset-0 rounded-full bg-background/70 flex items-center justify-center">
                                        <Loader2 className="h-7 w-7 text-primary animate-spin" />
                                    </div>
                                )}
                                {uploadStatus === 'done' && (
                                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary rounded-full border-2 border-background flex items-center justify-center">
                                        <CheckCircle2 className="h-4 w-4 text-primary-foreground" />
                                    </div>
                                )}
                                {isUsingDefault && (
                                    <div className="absolute -bottom-1 -right-1">
                                        <span className="text-[9px] bg-muted text-muted-foreground border border-border px-1 py-0.5 rounded font-bold uppercase tracking-wide whitespace-nowrap">Default</span>
                                    </div>
                                )}
                            </div>
                            {!isUsingDefault && (
                                <button
                                    type="button"
                                    onClick={resetPhoto}
                                    className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
                                >
                                    <RotateCcw className="h-3 w-3" /> Reset to default
                                </button>
                            )}
                        </div>

                        {/* Drop zone */}
                        <div
                            className={`flex-1 w-full rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all
                                ${isDragging
                                    ? 'border-primary bg-primary/10 scale-[1.01]'
                                    : uploadStatus === 'done'
                                        ? 'border-primary/40 bg-primary/5'
                                        : uploadStatus === 'error'
                                            ? 'border-destructive/40 bg-destructive/5'
                                            : 'border-border hover:border-primary/50 hover:bg-muted/60'
                                }`}
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileInput}
                            />
                            <div className="flex flex-col items-center gap-3 pointer-events-none">
                                {uploadStatus === 'uploading' ? (
                                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                ) : uploadStatus === 'done' ? (
                                    <CheckCircle2 className="h-8 w-8 text-primary" />
                                ) : (
                                    <Upload className={`h-8 w-8 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                                )}
                                <div>
                                    <p className="text-sm font-semibold text-foreground">
                                        {uploadStatus === 'uploading' ? 'Uploading to cloud…' :
                                            uploadStatus === 'done' ? 'Photo uploaded successfully!' :
                                                isDragging ? 'Drop it here!' :
                                                    'Drag & drop or click to upload'}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {uploadStatus === 'done'
                                            ? 'Hit "Save Changes" to apply it to your portfolio.'
                                            : 'PNG, JPG, WEBP supported. Photo is uploaded to ImgBB automatically.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    {uploadStatus === 'error' && (
                        <p className="text-sm text-destructive font-medium flex items-center gap-1.5">
                            ⚠ {uploadError} Photo saved locally — save to keep it.
                        </p>
                    )}
                </div>

            </AdminSection>
            <AdminSection title="Introduction" description="The first thing visitors read.">
                <div className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="hero-name-title">Name / Title</Label>
                        <Input id="hero-name-title"
                            className="bg-background"
                            value={data.title}
                            onChange={e => setData({ ...data, title: e.target.value })}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-roles-comma-separated">Roles (comma separated)</Label>
                        <Input id="hero-roles-comma-separated"
                            className="bg-background"
                            value={data.roles?.join(', ')}
                            onChange={handleRolesChange}
                            required
                        />
                        <p className="text-xs text-muted-foreground">These will be animated in the hero section.</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-description">Description</Label>
                        <Textarea id="hero-description"
                            className="bg-background resize-none"
                            value={data.description}
                            onChange={e => setData({ ...data, description: e.target.value })}
                            rows={4}
                            required
                        />
                    </div>
                </div>

            </AdminSection>
            <AdminSection title="Links" description="Empty links are left out of the site.">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="hero-github-url">GitHub URL</Label>
                        <Input id="hero-github-url"
                            className="bg-background"
                            type="url"
                            value={data.githubUrl || ''}
                            onChange={e => setData({ ...data, githubUrl: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-linkedin-url">LinkedIn URL</Label>
                        <Input id="hero-linkedin-url"
                            className="bg-background"
                            type="url"
                            value={data.linkedinUrl || ''}
                            onChange={e => setData({ ...data, linkedinUrl: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-x-twitter-url">X (Twitter) URL</Label>
                        <Input id="hero-x-twitter-url"
                            className="bg-background"
                            type="url"
                            value={data.twitterUrl || ''}
                            onChange={e => setData({ ...data, twitterUrl: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-youtube-url">YouTube URL</Label>
                        <Input id="hero-youtube-url"
                            className="bg-background"
                            type="url"
                            value={data.youtubeUrl || ''}
                            onChange={e => setData({ ...data, youtubeUrl: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-resume">Resume URL</Label>
                        <Input
                            id="hero-resume"
                            className="bg-background"
                            type="url"
                            placeholder="https://drive.google.com/… or a PDF link"
                            value={data.resumeUrl || ''}
                            onChange={e => setData({ ...data, resumeUrl: e.target.value })}
                        />
                        <p className="text-xs text-muted-foreground">Shows a Resume button in the hero and enables the terminal&apos;s <code>resume</code> command.</p>
                    </div>
                </div>
            </AdminSection>
            <AdminSaveBar label="Save changes" pending={isPending} busy={uploadStatus === 'uploading'} />
        </form>
    );
}
