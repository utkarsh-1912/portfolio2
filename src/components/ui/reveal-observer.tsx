'use client';

import { useEffect } from 'react';
import { INTRO_DONE_EVENT } from './intro-loader';

/**
 * Watches every element with a `data-reveal` attribute and sets `data-in`
 * once it scrolls into view. The actual animation lives in globals.css.
 * A MutationObserver picks up elements added later (route changes, Suspense).
 */
export function RevealObserver() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-in', '');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px' }
    );

    const scan = (root: ParentNode) => {
      root.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => {
        // The hero always plays on arrival, even the parts near the bottom edge of the screen
        if (el.closest('#hero')) el.setAttribute('data-in', '');
        else io.observe(el);
      });
    };

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches('[data-reveal]:not([data-in])')) io.observe(node);
          scan(node);
        });
      }
    });
    const begin = () => {
      scan(document);
      mo.observe(document.body, { childList: true, subtree: true });
    };

    // While the intro loader covers the page, hold reveals so they play once it lifts
    const waiting = document.documentElement.classList.contains('intro-active');
    if (waiting) window.addEventListener(INTRO_DONE_EVENT, begin, { once: true });
    else begin();

    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, begin);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
