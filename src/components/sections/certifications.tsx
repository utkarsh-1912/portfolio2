import Image from 'next/image';
import { ArrowUpRight, Award } from 'lucide-react';
import { getCertifications } from '@/db/queries';
import { hasLink, skipOptimization } from '@/lib/images';
import { formatMonth } from '@/lib/timeline';

type Certification = Awaited<ReturnType<typeof getCertifications>>[number];

function validity(cert: Certification) {
    if (!cert.issueDate) return null;
    const issued = `Issued ${formatMonth(cert.issueDate)}`;
    if (!cert.expiryDate) return issued;
    const expired = cert.expiryDate < new Date().toISOString().slice(0, 10);
    return `${issued} · ${expired ? 'Expired' : 'Valid until'} ${formatMonth(cert.expiryDate)}`;
}

export function CertificationCard({ cert, index }: { cert: Certification; index: number }) {
    const meta = validity(cert);
    const verify = hasLink(cert.credentialUrl) ? cert.credentialUrl : null;
    const Wrapper = verify ? 'a' : 'div';

    return (
        <Wrapper
            {...(verify ? { href: verify, target: '_blank', rel: 'noopener noreferrer', 'data-cursor': 'Verify' } : {})}
            data-spotlight
            className="lift group relative flex h-full flex-col justify-between gap-10 overflow-hidden rounded-3xl border border-border bg-card p-7 hover:border-foreground/25 sm:p-8"
        >
            <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="relative flex items-start justify-between gap-6">
                {cert.imageUrl ? (
                    <Image src={cert.imageUrl} alt="" width={64} height={64} unoptimized={skipOptimization(cert.imageUrl)} className="h-16 w-16 object-contain" />
                ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                        <Award className="h-6 w-6 text-primary" />
                    </span>
                )}
                <span className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
            </div>
            <div className="relative">
                <p className="eyebrow">{cert.issuer}</p>
                <h3 className="mt-2 font-headline text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{cert.title}</h3>
                {meta && <p className="mt-3 text-sm text-muted-foreground">{meta}</p>}
                {cert.skills && cert.skills.length > 0 && (
                    <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{cert.skills.slice(0, 4).join(' · ')}</p>
                )}
                {verify && (
                    <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium">
                        <span className="link-draw">Verify credential</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                )}
                {cert.credentialId && (
                    <p className="mt-2 font-mono text-[11px] text-muted-foreground">ID {cert.credentialId}</p>
                )}
            </div>
        </Wrapper>
    );
}

/** Certifications as compact rows, shown at the end of the home page's experience section. */
export async function CertificationRows() {
    const certs = await getCertifications();
    if (certs.length === 0) return null;

    return (
        <div id="certifications">
            <h3 className="font-headline text-2xl font-semibold tracking-tight">Certifications</h3>
            <ul className="mt-5 border-t border-border">
                {certs.map((cert) => (
                    <li key={cert.id} data-reveal="up" className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border py-5">
                        {cert.imageUrl ? (
                            <Image src={cert.imageUrl} alt="" width={48} height={48} unoptimized={skipOptimization(cert.imageUrl)} className="h-12 w-12 shrink-0 object-contain" />
                        ) : (
                            <Award aria-hidden="true" className="h-6 w-6 shrink-0 text-primary" />
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="font-medium">{cert.title}</p>
                            <p className="text-sm text-muted-foreground">{[cert.issuer, validity(cert)].filter(Boolean).join(' · ')}</p>
                        </div>
                        {hasLink(cert.credentialUrl) && (
                            <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary">
                                <span className="link-draw">Verify<span className="sr-only"> {cert.title}</span></span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
