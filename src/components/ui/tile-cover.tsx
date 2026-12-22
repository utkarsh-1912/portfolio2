const COLS = 8;
const ROWS = 5;

/** Tiles in the panel's colour that clear away in a scattered order to uncover the image below. */
export function TileCover() {
    return (
        <span aria-hidden="true" data-reveal="tiles" className="tile-cover" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
            {Array.from({ length: COLS * ROWS }, (_, i) => (
                // A fixed scramble, so the server and browser agree on the order
                <span key={i} style={{ '--t': (i * 17 + (i % COLS) * 5) % (COLS * ROWS) } as React.CSSProperties} />
            ))}
        </span>
    );
}
