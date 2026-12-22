/*
 * Minimal FIX 4.4 message builder. FIX is the tag=value protocol used in electronic trading.
 * Messages are well formed: BodyLength (9) and CheckSum (10) are computed over the real bytes.
 */
export type Field = [tag: number, value: string | number];

export const TAG_NAMES: Record<number, string> = {
    8: 'BeginString', 9: 'BodyLength', 10: 'CheckSum', 33: 'LinesOfText', 34: 'MsgSeqNum', 35: 'MsgType', 49: 'SenderCompID',
    52: 'SendingTime', 55: 'Symbol', 56: 'TargetCompID', 58: 'Text', 94: 'EmailType', 98: 'EncryptMethod', 108: 'HeartBtInt',
    146: 'NoRelatedSym', 147: 'Subject', 164: 'EmailThreadID', 262: 'MDReqID', 263: 'SubscriptionRequestType', 264: 'MarketDepth',
    267: 'NoMDEntryTypes', 269: 'MDEntryType', 320: 'SecurityReqID', 321: 'SecurityRequestType', 335: 'TradSesReqID',
    336: 'TradingSessionID', 340: 'TradSesStatus',
};

export const MSG_NAMES: Record<string, string> = {
    A: 'Logon', C: 'Email', V: 'Market Data Request', c: 'Security Definition Request', h: 'Trading Session Status',
};

const SOH = '\x01';
const encoder = new TextEncoder();
const join = (fields: Field[]) => fields.map(([tag, value]) => `${tag}=${String(value).replaceAll(SOH, ' ')}${SOH}`).join('');

/** 20261223-18:42:07.123, always UTC. */
export function fixTime(date: Date) {
    return date.toISOString().replace(/^(\d+)-(\d+)-(\d+)T(.+)Z$/, '$1$2$3-$4');
}

/** Sum of every byte before the CheckSum field, modulo 256, as three digits. */
export function checksum(raw: string) {
    return String(encoder.encode(raw).reduce((sum, byte) => (sum + byte) % 256, 0)).padStart(3, '0');
}

type Header = { type: string; sender: string; target: string; seq: number; time: Date };

/** Returns the complete message, standard header and trailer included, as ordered fields. */
export function buildMessage({ type, sender, target, seq, time }: Header, body: Field[]): Field[] {
    const inner: Field[] = [[35, type], [49, sender], [56, target], [34, seq], [52, fixTime(time)], ...body];
    const start: Field[] = [[8, 'FIX.4.4'], [9, encoder.encode(join(inner)).length]];
    return [...start, ...inner, [10, checksum(join([...start, ...inner]))]];
}

/** A name as an identifier: "Colabs - Code Editor" becomes COLABS-CODE-EDITOR. */
export const symbol = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Email (35=C): one Text field per line, as the spec's LinesOfText group asks. */
export function emailBody(name: string, message: string, reply = false): Field[] {
    const lines = message.split(/\r?\n/);
    return [[164, 'PORTFOLIO'], [94, reply ? 1 : 0], [147, reply ? `Re: ${name}` : name], [33, lines.length], ...lines.map((l): Field => [58, l])];
}
