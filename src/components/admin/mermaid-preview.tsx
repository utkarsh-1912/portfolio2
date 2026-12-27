'use client';

import { useEffect, useId, useState } from 'react';

/** Live Mermaid preview for the Markdown editor. The library loads only once a diagram is typed. */
export function MermaidPreview({ code }: { code: string }) {
    const id = `preview-${useId().replace(/\W/g, '')}`;
    const [svg, setSvg] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let current = true;
        const timer = setTimeout(async () => {
            try {
                const { default: mermaid } = await import('mermaid');
                const result = await mermaid.render(id, code);
                if (current) { setSvg(result.svg); setError(''); }
            } catch (e) {
                if (current) setError(e instanceof Error ? e.message : 'This diagram has a mistake in it.');
            }
        }, 300);
        return () => { current = false; clearTimeout(timer); };
    }, [id, code]);

    return (
        <>
            {svg && <figure className="diagram" dangerouslySetInnerHTML={{ __html: svg }} />}
            {error && <p role="status" className="mt-3 whitespace-pre-wrap font-mono text-xs text-destructive">{error}</p>}
        </>
    );
}
