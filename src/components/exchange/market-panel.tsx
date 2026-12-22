'use client';

import dynamic from 'next/dynamic';
import { useExperience } from './experience-provider';

const MarketDemo = dynamic(() => import('./market-demo').then((m) => m.MarketDemo), { ssr: false });

/** The order book, downloaded and rendered only while the Exchange theme is on. */
export function MarketPanel() {
  const { experience } = useExperience();
  return experience === 'exchange' ? <MarketDemo /> : null;
}
