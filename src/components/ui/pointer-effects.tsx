'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, [data-cursor]';
const MAGNET_STRENGTH = 0.3;
const TILT_DEGREES = 5;

/**
 * Desktop-only pointer polish:
 * - a ring that trails the pointer, grows over interactive elements and shows
 *   a label for elements with `data-cursor="View"`;
 * - "magnetic" elements (`data-magnetic`) that lean toward the pointer;
 * - a soft light that follows the pointer over `data-spotlight` cards;
 * - cards that tip toward the pointer (`data-tilt`) and headline letters that lift near it (`data-wave`).
 * The native cursor stays visible. Disabled for touch, reduced motion and the admin.
 */
export function PointerEffects() {
    const pathname = usePathname();
    const ring = useRef<HTMLDivElement>(null);
    const [enabled, setEnabled] = useState(false);
    const [label, setLabel] = useState('');
    const [active, setActive] = useState(false);
    const [visible, setVisible] = useState(false);

    const isAdmin = pathname.startsWith('/admin') || pathname.startsWith('/login');

    useEffect(() => {
        const query = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
        const update = () => setEnabled(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!enabled || isAdmin) return;

        const target = { x: -100, y: -100 };
        const pos = { x: -100, y: -100 };
        let frame = 0;
        let magnet: HTMLElement | null = null;
        let tilted: HTMLElement | null = null;
        // Letter positions are measured once per visit to a headline, not on every move
        let wave: { el: HTMLElement; size: number; letters: { el: HTMLElement; x: number; y: number }[] } | null = null;

        const releaseTilt = () => {
            tilted?.style.removeProperty('--rx');
            tilted?.style.removeProperty('--ry');
            tilted = null;
        };
        const releaseWave = () => {
            wave?.letters.forEach(({ el }) => { el.style.translate = ''; });
            wave = null;
        };

        const releaseMagnet = () => {
            if (!magnet) return;
            magnet.style.translate = '';
            magnet = null;
        };

        const onMove = (e: PointerEvent) => {
            target.x = e.clientX;
            target.y = e.clientY;
            if (!frame) frame = requestAnimationFrame(tick);
            setVisible(true);

            const el = e.target instanceof Element ? e.target : null;
            const hit = el?.closest<HTMLElement>(INTERACTIVE);
            setActive(!!hit);
            setLabel(el?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '');

            const spot = el?.closest<HTMLElement>('[data-spotlight]');
            if (spot) {
                const sr = spot.getBoundingClientRect();
                spot.style.setProperty('--mx', `${e.clientX - sr.left}px`);
                spot.style.setProperty('--my', `${e.clientY - sr.top}px`);
            }

            const nextTilt = el?.closest<HTMLElement>('[data-tilt]') ?? null;
            if (nextTilt !== tilted) releaseTilt();
            if (nextTilt) {
                tilted = nextTilt;
                const r = nextTilt.getBoundingClientRect();
                nextTilt.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 2 * TILT_DEGREES}deg`);
                nextTilt.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 2 * TILT_DEGREES}deg`);
            }

            const nextWave = el?.closest<HTMLElement>('[data-wave]') ?? null;
            if (nextWave !== (wave?.el ?? null)) {
                releaseWave();
                if (nextWave) {
                    const letters = Array.from(nextWave.querySelectorAll<HTMLElement>('.split-char'), (letter) => {
                        const r = letter.getBoundingClientRect();
                        return { el: letter, x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY };
                    });
                    wave = { el: nextWave, size: letters[0]?.el.offsetHeight ?? 0, letters };
                }
            }
            if (wave) {
                const reach = wave.size * 1.3;
                for (const letter of wave.letters) {
                    const near = Math.max(0, 1 - Math.hypot(e.pageX - letter.x, e.pageY - letter.y) / reach);
                    letter.el.style.translate = near ? `0 ${(-0.13 * wave.size * near * near).toFixed(1)}px` : '';
                }
            }

            const nextMagnet = el?.closest<HTMLElement>('[data-magnetic]') ?? null;
            if (nextMagnet !== magnet) releaseMagnet();
            if (nextMagnet) {
                magnet = nextMagnet;
                const r = magnet.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);
                magnet.style.translate = `${dx * MAGNET_STRENGTH}px ${dy * MAGNET_STRENGTH}px`;
            }
        };

        const onLeave = () => {
            setVisible(false);
            releaseMagnet();
            releaseTilt();
            releaseWave();
        };

        // The ring snaps in on a click and springs back
        const onPress = () => {
            ring.current?.firstElementChild?.animate([{ scale: 1 }, { scale: 0.6, offset: 0.3 }, { scale: 1.15, offset: 0.7 }, { scale: 1 }], { duration: 420, easing: 'ease-out' });
        };

        const tick = () => {
            // Ease toward the pointer for a soft trailing feel
            pos.x += (target.x - pos.x) * 0.2;
            pos.y += (target.y - pos.y) * 0.2;
            if (ring.current) ring.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
            // Sleeps once it has caught up, so a resting pointer costs nothing
            const settled = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) < 0.2;
            frame = settled ? 0 : requestAnimationFrame(tick);
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onPress, { passive: true });
        document.documentElement.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(frame);
            releaseMagnet();
            releaseTilt();
            releaseWave();
            window.removeEventListener('pointerdown', onPress);
            window.removeEventListener('pointermove', onMove);
            document.documentElement.removeEventListener('pointerleave', onLeave);
        };
    }, [enabled, isAdmin]);

    if (!enabled || isAdmin) return null;

    return (
        <div
            ref={ring}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[200] hidden md:block"
            style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.3s' }}
        >
            <div
                className="-translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border border-primary/70 font-mono text-[10px] uppercase tracking-widest text-primary-foreground transition-[width,height,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                    width: label ? 84 : active ? 48 : 28,
                    height: label ? 84 : active ? 48 : 28,
                    backgroundColor: label ? 'hsl(var(--primary))' : active ? 'hsl(var(--primary) / 0.12)' : 'transparent',
                }}
            >
                {label}
            </div>
        </div>
    );
}
