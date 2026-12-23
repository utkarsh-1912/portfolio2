'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { CandlesIcon } from '@/components/ui/candles-icon';
import { useTheme } from '@/components/theme-provider';
import { withTransition } from '@/lib/view-transition';
import { useExperience } from '@/components/exchange/experience-provider';

const modes = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'exchange', label: 'Exchange', Icon: CandlesIcon },
] as const;

/**
 * One button that cycles Light → Dark → Exchange (the trading theme) → Light.
 * The icon shows the current mode. `allowExchange={false}` (the admin) cycles light/dark only.
 */
export function ThemeToggle({ allowExchange = true }: { allowExchange?: boolean }) {
  const { theme, setTheme } = useTheme();
  const { experience, setExperience } = useExperience();
  // The first render has to match the server's, which can't know the saved mode
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const available = modes.filter(item => allowExchange || item.value !== 'exchange');
  const mode = !mounted ? 'light' : allowExchange && experience === 'exchange' ? 'exchange' : theme === 'dark' ? 'dark' : 'light';
  const index = available.findIndex(item => item.value === mode);
  const current = available[index];
  const next = available[(index + 1) % available.length];
  const Icon = current.Icon;

  return <button
    type="button"
    className="appearance-cycle"
    data-mode={mode}
    aria-label={`Appearance: ${current.label}. Switch to ${next.label}`}
    title={`${current.label} → ${next.label}`}
    onClick={(e) => {
      // The new look opens as a circle from this button
      const box = e.currentTarget.getBoundingClientRect();
      const root = document.documentElement.style;
      root.setProperty('--vx', `${box.left + box.width / 2}px`);
      root.setProperty('--vy', `${box.top + box.height / 2}px`);
      void withTransition('vt-theme', () => {
      if (next.value === 'exchange') {
        setTheme('dark'); // Exchange is a dark palette, so dark-only styles should apply too
        setExperience('exchange');
      }
      else {
        setTheme(next.value);
        if (allowExchange) setExperience('daylight');
      }
      });
    }}
  >
    <span key={mode} className="appearance-cycle-icon"><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
    <span className="sr-only" role="status">{current.label} appearance</span>
  </button>;
}
