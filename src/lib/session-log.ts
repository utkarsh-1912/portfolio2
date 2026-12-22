import { useSyncExternalStore } from 'react';
import { buildMessage, type Field } from './fix';

/*
 * The visit, kept as a FIX session. Lives in this tab's memory only: nothing here is sent or stored.
 */
export type Entry = { seq: number; at: number; text: string; type: string; inbound: boolean; fields: Field[] };

const VISITOR = 'VISITOR';
const SITE = 'UTKARSH';
const EMPTY: Entry[] = [];

let entries: Entry[] = EMPTY;
const next = { out: 1, in: 1 };
const listeners = new Set<() => void>();

/** Adds a message. `text` is the plain-English version shown first. */
export function record(type: string, text: string, body: Field[], inbound = false) {
    const at = Date.now();
    // Each direction numbers its own messages, as in a real session
    const seq = inbound ? next.in++ : next.out++;
    const [sender, target] = inbound ? [SITE, VISITOR] : [VISITOR, SITE];
    entries = [...entries, { seq, at, text, type, inbound, fields: buildMessage({ type, sender, target, seq, time: new Date(at) }, body) }].slice(-200);
    listeners.forEach((l) => l());
}

export const nextSeq = () => next.out;

export function useSession() {
    return useSyncExternalStore(
        (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
        () => entries,
        () => EMPTY
    );
}

export const OPEN_SESSION_EVENT = 'session:open';
