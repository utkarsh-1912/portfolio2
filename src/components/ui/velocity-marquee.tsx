'use client';

import { useEffect, useRef } from 'react';

/** Speeds the CSS marquee up with the page's scroll speed, then lets it settle back. */
export function VelocityMarquee({ children }: { children: React.ReactNode }) {
    const track = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = track.current;
        if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // Looked up once: asking for it every frame makes the browser recalculate styles
        const animation = el.getAnimations()[0];
        let frame = 0;
        let lastY = scrollY;
        let rate = 1;
        const tick = () => {
            const speed = Math.min(Math.abs(scrollY - lastY) / 12, 5);
            lastY = scrollY;
            rate += (1 + speed - rate) * 0.1;
            const settled = rate < 1.01;
            animation?.updatePlaybackRate(settled ? 1 : rate);
            frame = settled && speed === 0 ? 0 : requestAnimationFrame(tick);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(tick); };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    return <div className="marquee"><div ref={track} className="marquee-track">{children}</div></div>;
}
