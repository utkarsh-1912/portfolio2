import { TAG_NAMES, type Field } from '@/lib/fix';

/** A raw FIX message, with the field separators shown as | and the tag names on hover. */
export function FixMessage({ fields }: { fields: Field[] }) {
    return (
        <code className="block font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
            {fields.map(([tag, value], i) => (
                <span key={i} title={TAG_NAMES[tag]}>
                    <span className="text-primary">{tag}</span>=<span>{value}</span>
                    <span className="text-muted-foreground">|</span><wbr />
                </span>
            ))}
        </code>
    );
}
