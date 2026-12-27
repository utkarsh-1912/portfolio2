import { createHash } from 'node:crypto';
import mermaid from 'mermaid';

/**
 * Draws a Mermaid diagram on the server, so visitors get a finished SVG and no diagram library.
 * Its colours are CSS variables, set per theme in globals.css (.diagram). If the source can't be
 * drawn, it's shown as text instead.
 */
export async function MermaidDiagram({ code }: { code: string }) {
    // Ids inside the SVG must be unique on the page, and the same on every render
    const id = `diagram-${createHash('sha1').update(code).digest('hex').slice(0, 8)}`;
    let svg: string;
    try {
        svg = (await mermaid.render(id, code)).svg;
    } catch (error) {
        console.warn('Mermaid diagram could not be drawn:', error instanceof Error ? error.message : error);
        return <pre tabIndex={0} className="mt-6 overflow-x-auto rounded-2xl border border-border p-5 font-mono text-sm">{code}</pre>;
    }
    return <figure className="diagram" dangerouslySetInnerHTML={{ __html: svg }} />;
}
