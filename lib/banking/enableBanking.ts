// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΡΟΣΑΡΜΟΓΕΑΣ ΤΟΥ ENABLE BANKING
// ─────────────────────────────────────────────────────────────────────────
// ΚΑΘΕ ΔΙΕΥΘΥΝΣΗ ΚΑΙ ΚΑΘΕ ΠΕΔΙΟ ΑΠΟ ΤΗΝ ΕΠΙΣΗΜΗ ΤΕΚΜΗΡΙΩΣΗ, ανάγνωση 29/12/2026:
// https://enablebanking.com/docs/api/reference/ . Οσα διαβάζονται εδώ γράφονται
// με το όνομα που έχουν εκεί· ό,τι δεν είναι υποχρεωτικό στο σχήμα του παρόχου
// ελέγχεται πριν χρησιμοποιηθεί.
//
//   JWT        RS256, `kid` το αναγνωριστικό της εφαρμογής, `iss` enablebanking.com,
//              `aud` api.enablebanking.com. Ζει πέντε λεπτά (το όριό τους: 24 ώρες).
//   GET  /aspsps                 οι τράπεζες, με `maximum_consent_validity` σε δευτ.
//   POST /auth                   διεύθυνση της τράπεζας για τη συγκατάθεση
//   POST /sessions               ο κωδικός της επιστροφής γίνεται συνεδρία
//   GET  /sessions/{id}          η κατάσταση της συνεδρίας
//   DELETE /sessions/{id}        διακοπή
//   GET  /accounts/{uid}/transactions   κινήσεις, σε σελίδες (`continuation_key`)
//
// ΜΟΝΟ `BOOK`. Κίνηση που εκκρεμεί (PDNG, HOLD, SCHD) μπορεί να ακυρωθεί· δεν
// εξοφλεί ποτέ δόση.
//
// ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΗΣ ΚΙΝΗΣΗΣ. Το `entry_reference` είναι προαιρετικό και το
// `transaction_id` αλλάζει από ανάγνωση σε ανάγνωση (το λένε οι ίδιοι). Οπου
// λείπει το πρώτο, το αποτύπωμα βγαίνει από ημέρα, ποσό, κείμενο και πληρωτή,
// με αύξοντα για όσες είναι ολόιδιες την ίδια ημέρα.
//
// Μπροστά μπαίνει το αποτύπωμα του λογαριασμού (`identification_hash`, ίδιο σε κάθε
// συγκατάθεση): η αναφορά μιας τράπεζας είναι μοναδική μόνο μέσα στον λογαριασμό.
//
// ΔΙΑΒΑΖΕΤΑΙ ΜΟΝΟ Ο ΛΟΓΑΡΙΑΣΜΟΣ ΕΙΣΠΡΑΞΗΣ. Αν ο ιδιοκτήτης έχει ορίσει IBAN και δεν
// τον ενέκρινε, η σύνδεση κλείνει και του το λέμε: ούτε διαβάζονται οι άλλοι του
// λογαριασμοί, ούτε μένει με την εντύπωση ότι δουλεύει.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash, createSign } from 'node:crypto';
import type { AisProvider, BankInstitution, ConnectionStatus, ProviderTxn } from './types';

export const EB_API = 'https://api.enablebanking.com';
const TOKEN_SECONDS = 300;
/** Πόση διάρκεια ζητάμε το πολύ: 180 ημέρες, ή λιγότερο αν τόσο δίνει η τράπεζα. */
const CONSENT_SECONDS = 180 * 86_400;
/** Ως πόσες σελίδες ανά λογαριασμό. Οι κινήσεις λίγων ημερών χωρούν σε μία ή δύο. */
const MAX_PAGES = 20;
const TIMEOUT_MS = 20_000;

/** Σφάλμα του παρόχου, με τον δικό του κωδικό (`ErrorCode` της τεκμηρίωσης). */
export class EnableBankingError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(`Enable Banking ${status} ${code}`);
    this.name = 'EnableBankingError';
  }
}

const b64 = (v: string | Buffer) => Buffer.from(v).toString('base64url');

/** Το κλειδί όπως μπαίνει σε μεταβλητή περιβάλλοντος: συχνά με «\n» αντί για αλλαγές γραμμής. */
export const pemOf = (raw: string): string => raw.replace(/\\n/g, '\n').trim();

export function signToken(appId: string, pem: string, nowMs: number): string {
  const iat = Math.floor(nowMs / 1000);
  const head = b64(JSON.stringify({ typ: 'JWT', alg: 'RS256', kid: appId }));
  const body = b64(JSON.stringify({ iss: 'enablebanking.com', aud: 'api.enablebanking.com', iat, exp: iat + TOKEN_SECONDS }));
  const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(pemOf(pem));
  return `${head}.${body}.${b64(sig)}`;
}

/** Η τράπεζα δεν έχει δικό της αναγνωριστικό: την ορίζουν η χώρα και το όνομα μαζί. */
const instId = (country: string, name: string) => `${country}/${name}`;
const instOf = (id: string) => ({ country: id.slice(0, 2), name: id.slice(3) });

export interface EbAccount { uid: string; key: string }
/** Συνεδρία και λογαριασμοί σε μία τιμή, για τον bank_connection_refs. */
export const packRef = (session: string, accounts: readonly EbAccount[]): string => [session, ...accounts.map(a => `${a.uid}~${a.key}`)].join('|');
export const unpackRef = (ref: string): { session: string; accounts: EbAccount[] } => {
  const [session = '', ...rest] = ref.split('|');
  return { session, accounts: rest.filter(Boolean).map(x => { const [uid, key = 'eb'] = x.split('~'); return { uid, key }; }) };
};
/** Σύντομο και σταθερό: δεν αφήνει τον IBAN να φτάσει στη βάση. */
const accountKey = (stable: string): string => createHash('sha256').update(stable).digest('hex').slice(0, 12);

const STATUS: Record<string, ConnectionStatus> = {
  AUTHORIZED: 'active', PENDING_AUTHORIZATION: 'pending', RETURNED_FROM_BANK: 'pending',
  EXPIRED: 'expired', CLOSED: 'revoked', REVOKED: 'revoked', CANCELLED: 'revoked', INVALID: 'error',
};

interface EbTxn {
  entry_reference?: string | null;
  transaction_amount?: { currency?: string; amount?: string } | null;
  credit_debit_indicator?: string; status?: string;
  booking_date?: string | null; value_date?: string | null; transaction_date?: string | null;
  debtor?: { name?: string | null } | null; creditor?: { name?: string | null } | null;
  reference_number?: string | null; remittance_information?: string[] | null;
}

/** Μία σελίδα κινήσεων στους δικούς μας τύπους. Ο,τι δεν είναι λογιστικοποιημένο φεύγει. */
export function mapTransactions(rows: readonly EbTxn[], accountKey: string, seen: Map<string, number>): ProviderTxn[] {
  const out: ProviderTxn[] = [];
  for (const t of rows) {
    if (t.status !== 'BOOK') continue;
    const sign = t.credit_debit_indicator === 'CRDT' ? 1 : t.credit_debit_indicator === 'DBIT' ? -1 : 0;
    const raw = String(t.transaction_amount?.amount ?? '');
    const size = /^\d+(\.\d+)?$/.test(raw.replace(/^-/, '')) ? Math.abs(Number(raw)) : NaN;
    const date = t.booking_date || t.value_date || t.transaction_date || '';
    if (!sign || !(size > 0) || !date) continue;
    const text = [...(t.remittance_information ?? []), t.reference_number ?? ''].map(x => String(x).trim()).filter(Boolean);
    const description = [...new Set(text)].join(' ');
    const counterparty = (sign > 0 ? t.debtor?.name : t.creditor?.name)?.trim() || null;
    // Αναφορά μεγαλύτερη από το όριο της βάσης θα κοβόταν και δύο θα γίνονταν μία.
    const given = t.entry_reference?.trim() ?? '';
    const base = (given.length > 64 ? createHash('sha256').update(given).digest('hex').slice(0, 32) : given)
      || createHash('sha256').update([date, sign * size, description, counterparty ?? ''].join('|')).digest('hex').slice(0, 32);
    // Με αναφορά της τράπεζας, η δεύτερη φορά είναι η ίδια κίνηση (σελίδες που επικαλύπτονται).
    const same = given ? `${base}|${date}|${raw}` : base;
    const n = (seen.get(same) ?? 0) + 1;
    seen.set(same, n);
    if (given && n > 1) continue;
    const twin = given ? (seen.get(base) ?? 0) + 1 : n;
    if (given) seen.set(base, twin);
    out.push({
      providerTxnId: `${accountKey}:${base}${twin > 1 ? `#${twin}` : ''}`,
      date, amount: sign * size, currency: String(t.transaction_amount?.currency ?? '').toUpperCase(), description, counterparty,
    });
  }
  return out;
}

export interface EnableBankingOptions {
  appId: string;
  privateKey: string;
  fetch?: typeof fetch;
  now?: () => number;
}

export function enableBanking(o: EnableBankingOptions): AisProvider {
  const now = o.now ?? Date.now;
  const call = async <T>(method: string, path: string, body?: unknown, until = Infinity): Promise<T> => {
    const wait = Math.min(TIMEOUT_MS, until - now());
    if (wait <= 0) throw new EnableBankingError(0, 'DEADLINE');
    const res = await (o.fetch ?? fetch)(EB_API + path, {
      method,
      headers: { Authorization: `Bearer ${signToken(o.appId, o.privateKey, now())}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(wait),
    });
    const json = await res.json().catch(() => null) as { error?: string } | null;
    // Το `message` του παρόχου δεν ταξιδεύει: μπορεί να έχει στοιχεία της κλήσης.
    if (!res.ok || !json) throw new EnableBankingError(res.status, typeof json?.error === 'string' ? json.error : 'UNKNOWN');
    return json as T;
  };
  interface Aspsp { name: string; country: string; logo?: string; maximum_consent_validity?: number }
  const banks = async (country: string) =>
    (await call<{ aspsps?: Aspsp[] }>('GET', `/aspsps?country=${encodeURIComponent(country)}&psu_type=personal&service=AIS`)).aspsps ?? [];

  return {
    id: 'enablebanking',
    async institutions(country) {
      return (await banks(country)).map((a): BankInstitution => ({ id: instId(a.country, a.name), name: a.name, country: a.country, logoUrl: a.logo ?? null }));
    },
    async startConnection({ institutionId, redirectUrl, reference }) {
      const bank = instOf(institutionId);
      const found = (await banks(bank.country)).find(a => a.name === bank.name);
      if (!found) throw new EnableBankingError(404, 'WRONG_ASPSP_PROVIDED');
      const seconds = Math.min(CONSENT_SECONDS, found.maximum_consent_validity || CONSENT_SECONDS) - 60;
      const until = new Date(now() + seconds * 1000).toISOString();
      const r = await call<{ url: string; authorization_id: string }>('POST', '/auth', {
        access: { valid_until: until, balances: false, transactions: true }, aspsp: bank, state: reference, redirect_url: redirectUrl, psu_type: 'personal', language: 'el',
      });
      return { externalRef: r.authorization_id, authUrl: r.url, consentExpiresAt: until };
    },
    async finishConnection(code, rentIban) {
      const s = await call<{ session_id: string; access?: { valid_until?: string }; accounts?: Array<{ uid?: string; identification_hash?: string; account_id?: { iban?: string } | null }> }>('POST', '/sessions', { code });
      const flat = (v?: string | null) => String(v ?? '').replace(/\s+/g, '').toUpperCase();
      const all = (s.accounts ?? []).flatMap(a => (a.uid ? [{ uid: a.uid, iban: flat(a.account_id?.iban), key: accountKey(a.identification_hash || flat(a.account_id?.iban) || 'eb') }] : []));
      let mine = rentIban ? all.filter(a => a.iban === flat(rentIban)) : all;
      // Τράπεζα που δεν δίνει IBAN: ένας λογαριασμός είναι αυτός που διάλεξε.
      if (!mine.length && all.length === 1 && !all[0].iban) mine = all;
      if (!mine.length) {
        await call('DELETE', `/sessions/${encodeURIComponent(s.session_id)}`).catch(() => null);
        throw new EnableBankingError(0, 'RENT_ACCOUNT_MISSING');
      }
      return { externalRef: packRef(s.session_id, mine), consentExpiresAt: s.access?.valid_until ?? null };
    },
    async connectionStatus(ref) {
      const s = await call<{ status?: string; access?: { valid_until?: string } }>('GET', `/sessions/${encodeURIComponent(unpackRef(ref).session)}`);
      return { status: STATUS[s.status ?? ''] ?? 'error', consentExpiresAt: s.access?.valid_until ?? null };
    },
    async transactions(ref, since, until) {
      const out: ProviderTxn[] = [];
      for (const { uid, key: account } of unpackRef(ref).accounts) {
        const seen = new Map<string, number>();
        let key: string | null = null;
        // Και άδεια σελίδα μπορεί να έχει συνέχεια: σταματά μόνο όταν λείψει το κλειδί.
        for (let page = 0; ; page++) {
          // Μισή ανάγνωση θα περνούσε για πλήρης και η δόση θα έμενε απλήρωτη για πάντα.
          if (page === MAX_PAGES) throw new EnableBankingError(0, 'TOO_MANY_PAGES');
          const q = new URLSearchParams({ ...(since ? { date_from: since } : {}), transaction_status: 'BOOK', ...(key ? { continuation_key: key } : {}) });
          const r: { transactions?: EbTxn[]; continuation_key?: string | null } = await call('GET', `/accounts/${encodeURIComponent(uid)}/transactions?${q}`, undefined, until);
          out.push(...mapTransactions(r.transactions ?? [], account, seen));
          key = r.continuation_key ?? null;
          if (!key) break;
        }
      }
      return out;
    },
    async close(ref) { await call('DELETE', `/sessions/${encodeURIComponent(unpackRef(ref).session)}`); },
  };
}
