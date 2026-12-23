import * as React from 'react';

/**
 * Icon for the Exchange (trading) theme: three rising candlesticks, the latest one solid in the
 * accent colour. Drawn on Lucide's 24px grid with round strokes, so it sits beside Sun and Moon.
 */
export function CandlesIcon({ size = 24, strokeWidth = 2, ...props }: React.SVGProps<SVGSVGElement> & { size?: number | string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
            <g className="candle">
                <path d="M4.5 10.5v2M4.5 19v2.5" />
                <rect x="2.25" y="12.5" width="4.5" height="6.5" rx="1.25" />
            </g>
            <g className="candle">
                <path d="M12 6v2.5M12 15v2.5" />
                <rect x="9.75" y="8.5" width="4.5" height="6.5" rx="1.25" />
            </g>
            <g className="candle" style={{ color: 'hsl(var(--primary))' }}>
                <path d="M19.5 2v2.5M19.5 12v2.5" />
                <rect x="17.25" y="4.5" width="4.5" height="7.5" rx="1.25" fill="currentColor" />
            </g>
        </svg>
    );
}
