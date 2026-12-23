'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useExperience } from './experience-provider';
import { cn } from '@/lib/utils';
import { advanceFeed, initialFeed } from './feed-model';

const price = (cents: number) => (cents / 100).toFixed(2);
export function MarketDemo() {
  const [feed, setFeed] = useState(initialFeed);
  const [view, setView] = useState<'depth' | 'book' | 'tape'>('depth');
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(true);
  const panel = useRef<HTMLElement>(null);
  const { experience } = useExperience();
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setRunning(!query.matches);
    sync(); query.addEventListener('change', sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (panel.current) observer.observe(panel.current);
    const onVisibility = () => setForeground(!document.hidden);
    onVisibility(); document.addEventListener('visibilitychange', onVisibility);
    return () => { query.removeEventListener('change', sync); observer.disconnect(); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);
  useEffect(() => {
    if (!running || !visible || !foreground || experience !== 'exchange') return;
    const timer = setInterval(() => setFeed(advanceFeed), 700);
    return () => clearInterval(timer);
  }, [running, visible, foreground, experience]);
  const last = feed.events[0];
  const totalBid = feed.bids.reduce((sum, n) => sum + n, 0);
  const totalAsk = feed.asks.reduce((sum, n) => sum + n, 0);
  const depthArea = (sizes: number[], bid: boolean) => {
    const maxTotal = Math.max(totalBid, totalAsk);
    let total = 0;
    let path = `M${bid ? 232 : 248},100`;
    sizes.forEach((size, i) => {
      total += size;
      const x = bid ? 232 - i * 58 : 248 + i * 58;
      const y = 100 - total / maxTotal * 92;
      path += ` H${x} V${y}`;
    });
    return path + ` V100 Z`;
  };

  const tool = 'inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs transition-colors hover:border-foreground/40 hover:bg-muted';
  const cell = 'border-t border-border px-3 py-2 text-right';

  return <section ref={panel} className="market-panel flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-border bg-card tabular-nums" aria-label="Simulated market data feed">
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-5">
      <p className="text-sm font-medium">Order book <span className="font-normal text-muted-foreground">simulated</span></p>
      <div className="flex gap-1.5">
        <button type="button" className={tool} aria-label={running ? 'Pause market replay' : 'Play market replay'} onClick={() => setRunning(value => !value)}>{running ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}{running ? 'Pause' : 'Play'}</button>
        <button type="button" className={tool} aria-label="Step market replay" onClick={() => { setRunning(false); setFeed(advanceFeed); }}><StepForward size={13} aria-hidden="true" />Step</button>
        <button type="button" className={cn(tool, 'px-2')} aria-label="Reset market replay" onClick={() => { setRunning(false); setFeed(initialFeed); }}><RotateCcw size={13} aria-hidden="true" /></button>
      </div>
    </div>

    <dl className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 px-5 pb-5 pt-2">
      <div><dt className="text-xs text-muted-foreground">Best bid</dt><dd className="mt-1 font-headline text-2xl font-semibold tracking-tight text-[hsl(var(--bid))] sm:text-3xl">1,024.70</dd></div>
      <div className="pb-1 text-center"><dt className="text-xs text-muted-foreground">Spread</dt><dd className="mt-1 font-medium">0.10</dd></div>
      <div className="text-right"><dt className="text-xs text-muted-foreground">Best ask</dt><dd className="mt-1 font-headline text-2xl font-semibold tracking-tight text-[hsl(var(--ask))] sm:text-3xl">1,024.80</dd></div>
    </dl>

    <div className="flex gap-1.5 px-5" role="group" aria-label="Market panel view">
      {([['depth', 'Depth chart'], ['book', 'Order book'], ['tape', 'Event tape']] as const).map(([value, label]) => (
        <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={cn('rounded-full border px-3 py-1 text-xs transition-colors', view === value ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground')}>{label}</button>
      ))}
    </div>

    {/* The same height for every view, so switching never moves the page */}
    <div className="mt-4 flex min-h-[236px] flex-1 flex-col overflow-hidden text-xs">
      {view === 'depth' ? <div className="flex min-h-0 flex-1 flex-col px-5">
        <svg viewBox="0 0 480 100" preserveAspectRatio="none" role="img" aria-label={`Cumulative depth: ${totalBid} bid units and ${totalAsk} ask units`} className="h-0 min-h-0 w-full flex-1">
          {[25, 50, 75].map(y => <path key={y} d={`M0 ${y}H480`} stroke="hsl(var(--border))" vectorEffect="non-scaling-stroke" />)}
          <path d={depthArea(feed.bids, true)} fill="hsl(var(--bid) / 0.18)" stroke="hsl(var(--bid))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={depthArea(feed.asks, false)} fill="hsl(var(--ask) / 0.18)" stroke="hsl(var(--ask))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex justify-between py-3 text-muted-foreground"><span>{totalBid.toLocaleString('en-US')} units bid</span><span>{totalAsk.toLocaleString('en-US')} units offered</span></div>
      </div> : view === 'book' ? <table className="w-full"><caption className="sr-only">Simulated market depth, five levels</caption>
        <thead><tr className="text-muted-foreground">{['Bid size', 'Bid', 'Ask', 'Ask size'].map(h => <th key={h} className="px-3 py-2 text-right font-normal">{h}</th>)}</tr></thead>
        <tbody>{feed.bids.map((qty, i) => {
          const hit = (side: 'BID' | 'ASK') => last?.side === side && last.level === i;
          return <tr key={i}>
            <td key={`b${i}${hit('BID') ? feed.seq : ''}`} className={cn(cell, hit('BID') && 'tick-update')}>{qty}</td>
            <td className={cn(cell, 'text-[hsl(var(--bid))]')}>{price(102470 - i * 5)}</td>
            <td className={cn(cell, 'text-[hsl(var(--ask))]')}>{price(102480 + i * 5)}</td>
            <td key={`a${i}${hit('ASK') ? feed.seq : ''}`} className={cn(cell, hit('ASK') && 'tick-update')}>{feed.asks[i]}</td>
          </tr>;
        })}</tbody></table>
      : <div className="tick-events">
        <table className="w-full"><caption className="sr-only">Most recent book events</caption>
          <thead><tr className="text-muted-foreground">{['Sequence', 'Event', 'Side', 'Qty'].map(h => <th key={h} className="px-3 py-2 text-right font-normal">{h}</th>)}</tr></thead>
          <tbody>{feed.events.slice(0, 6).map(event => <tr key={event.seq}><td className={cn(cell, 'text-muted-foreground')}>{event.seq}</td><td className={cn(cell, event.kind === 'TRADE' && 'text-primary')}>{event.kind}</td><td className={cn(cell, event.side === 'BID' ? 'text-[hsl(var(--bid))]' : 'text-[hsl(var(--ask))]')}>{event.side}</td><td className={cell}>{event.qty}</td></tr>)}</tbody>
        </table>
        {!last && <p className="px-5 py-6 text-muted-foreground">Press Step to see the first event.</p>}
      </div>}
    </div>

    <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-xs text-muted-foreground">
      <span className="tick-sequence">Seq {feed.seq}</span>
      <span>{feed.trades[0] ? <>Last trade <b className="font-medium text-primary">{price(feed.trades[0].price)} × {feed.trades[0].qty}</b></> : 'No trades yet'}</span>
    </div>
  </section>;
}
