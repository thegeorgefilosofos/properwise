// ═══════════════════════════════════════════════════════════════════════════
// ΨΕΥΤΙΚΗ ΒΑΣΗ ΚΑΙ ΨΕΥΤΙΚΟΣ ΠΑΡΟΧΟΣ ΓΙΑ ΤΑ ΤΕΣΤ ΤΗΣ ΝΟΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η βάση κρατά κάθε ανάγνωση και εγγραφή, απαντά 23505 σε δεύτερο insert με το
// ίδιο id (όπως το πρωτεύον κλειδί της Postgres) και επιστρέφει τις γραμμές που
// άλλαξαν όταν ένα update ζητά `.select()`. Ο πάροχος είναι σενάριο απαντήσεων:
// κανένα αίτημα δεν φεύγει από τη μηχανή.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { MessagesClient } from './noaLoop';

export type Row = Record<string, unknown>;

export const PROP: Row = {
  id: 'aaaaaaaa-0000-4000-8000-000000000001', user_id: 'u1', name: 'Παγκράτι', prop_type: 'apartment', address: 'Υμηττού 12',
  sqm: 85, value: 180000, obj_value: 96000, year_built: 1990, floor: '2', ownership: 100, postal_code: '11633', enfia: null,
  status: null, status_detail: null, rental_mode: null, client_id: null,
};
export const RENT: Row = { id: 'bbbbbbbb-0000-4000-8000-000000000002', user_id: 'u1', property_id: PROP.id, period_year: 2026, period_month: 11, amount: 650, paid: false, due_date: '2026-11-01' };
export const TAX_EVENT: Row = { id: 'cccccccc-0000-4000-8000-000000000003', user_id: 'u1', property_id: PROP.id, title: 'Φόρος εισοδήματος, 3η δόση', event_date: '2026-05-29', amount: 104.13, category: 'tax', status: 'pending' };
export const OTHER_EXPENSE: Row = { id: 'dddddddd-0000-4000-8000-000000000004', user_id: 'u2', property_id: 'zzzz', description: 'ξένη', amount: 10 };

export function fakeDb(extra: Record<string, Row[]> = {}) {
  const tables: Record<string, Row[]> = {
    user_properties: [{ ...PROP }], rent_payments: [{ ...RENT }], calendar_events: [{ ...TAX_EVENT }], expenses: [{ ...OTHER_EXPENSE }], ...extra,
  };
  const log = { reads: 0, writes: [] as { table: string; op: string; payload: unknown }[] };
  let seq = 0;
  const db = {
    from(table: string) {
      const filters: [string, string, unknown][] = [];
      let op = 'select', payload: unknown = null, selectAfter = false;
      const rows = () => (tables[table] ?? []).filter(r => filters.every(([k, f, v]) =>
        f === 'eq' ? r[k] === v : f === 'in' ? (v as unknown[]).includes(r[k]) : true));
      const result = (single: boolean) => {
        if (op === 'select') { log.reads++; const rs = rows(); return { data: single ? rs[0] ?? null : rs, error: null }; }
        if (op === 'insert') {
          const p = (Array.isArray(payload) ? payload[0] : payload) as Row;
          const id = (p.id as string | undefined) ?? `new-${++seq}`;
          if ((tables[table] ?? []).some(r => r.id === id)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
          log.writes.push({ table, op, payload });
          (tables[table] ??= []).push({ ...p, id });
          return { data: single ? { id } : [{ id }], error: null };
        }
        const hit = rows();
        log.writes.push({ table, op, payload });
        if (op === 'update') for (const r of hit) Object.assign(r, payload as Row);
        if (op === 'delete') tables[table] = (tables[table] ?? []).filter(r => !hit.includes(r));
        return { data: selectAfter ? hit.map(r => ({ id: r.id })) : null, error: null };
      };
      const b: Record<string, unknown> = {};
      const chain = (name: string) => (...a: unknown[]) => {
        if (name === 'eq' || name === 'in') filters.push([String(a[0]), name, a[1]]);
        if (['insert', 'update', 'delete', 'upsert'].includes(name)) { op = name; payload = a[0]; }
        if (name === 'select' && op !== 'select') selectAfter = true;
        return b;
      };
      for (const m of ['select', 'eq', 'in', 'gte', 'lte', 'lt', 'not', 'or', 'ilike', 'order', 'range', 'limit', 'is', 'neq', 'insert', 'update', 'delete', 'upsert']) b[m] = chain(m);
      b.maybeSingle = () => Promise.resolve(result(true));
      b.single = () => Promise.resolve(result(true));
      b.then = (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(result(false)).then(res, rej);
      return b;
    },
    rpc() { return Promise.resolve({ data: null, error: null }); },
  };
  return { db: db as unknown as SupabaseClient, log, tables };
}

export type Turn = { content: Anthropic.ContentBlock[]; stop?: Anthropic.StopReason };
export function fakeClient(turns: (Anthropic.ContentBlock[] | Turn)[]) {
  const sent: Anthropic.MessageCreateParamsNonStreaming[] = [];
  const client: MessagesClient = {
    messages: {
      async create(body) {
        sent.push(JSON.parse(JSON.stringify(body)));
        const t = turns[sent.length - 1] ?? [{ type: 'text', text: 'τέλος', citations: null }];
        const content = Array.isArray(t) ? t : t.content;
        const stop = !Array.isArray(t) && t.stop ? t.stop : content.some(b => b.type === 'tool_use') ? 'tool_use' : 'end_turn';
        return { id: `msg_${sent.length}`, type: 'message', role: 'assistant', model: body.model, content,
          stop_reason: stop, stop_sequence: null, usage: {} } as unknown as Anthropic.Message;
      },
    },
  };
  return { client, sent };
}
export const toolUse = (id: string, name: string, input: unknown) => ({ type: 'tool_use', id, name, input }) as unknown as Anthropic.ContentBlock;
export const text = (t: string, citations: unknown[] | null = null) => ({ type: 'text', text: t, citations }) as unknown as Anthropic.ContentBlock;
export const REQ = (q: string, system = 'σύστημα') => ({
  model: 'claude-sonnet-5', max_tokens: 1800, system: [{ type: 'text' as const, text: system }], messages: [{ role: 'user' as const, content: q }],
});
