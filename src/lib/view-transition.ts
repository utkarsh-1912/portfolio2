import { flushSync } from 'react-dom';

type Doc = Document & { startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> } };

/**
 * Applies a state update inside a browser view transition, so before and after blend into each
 * other. `kind` becomes a class on <html> while it runs (the animations live in globals.css).
 * Without browser support, or with reduced motion, the update simply happens.
 */
export function withTransition(kind: 'vt-cover' | 'vt-theme' | 'vt-filter', update: () => void) {
    const doc = document as Doc;
    if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        update();
        return Promise.resolve();
    }
    const root = document.documentElement;
    root.classList.add(kind);
    const transition = doc.startViewTransition(() => flushSync(update));
    transition.ready.catch(() => { /* skipped, e.g. the tab was hidden: the update still ran */ });
    return transition.finished.catch(() => {}).then(() => root.classList.remove(kind));
}

const COVER = 'project-cover';
const coverOf = (id?: number) => (id === undefined ? null : document.querySelector<HTMLElement>(`[data-cover="${id}"]`));
const onScreen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
};

/** Opens the project popup by growing the clicked card's cover into it. */
export function openFromCover(id: number, open: () => void) {
    const cover = coverOf(id);
    if (cover) cover.style.viewTransitionName = COVER;
    return withTransition('vt-cover', () => {
        // The popup's own cover carries the name from here on; two at once would cancel the effect
        if (cover) cover.style.viewTransitionName = '';
        open();
    });
}

/** Closes it by shrinking the cover back into its card, when that card is on screen. */
export function closeToCover(id: number | undefined, close: () => void) {
    const cover = coverOf(id);
    const target = cover && onScreen(cover) ? cover : null;
    return withTransition('vt-cover', () => {
        close();
        if (target) target.style.viewTransitionName = COVER;
    }).then(() => { if (target) target.style.viewTransitionName = ''; });
}
