// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΙΣ ΓΡΑΜΜΕΣ ΤΟΥ ΦΥΛΛΟΥ ΣΕ ΑΚΙΝΗΤΑ, ΕΝΟΙΚΙΑΣΤΕΣ ΚΑΙ ΜΙΣΘΩΣΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// ΜΙΑ ΓΡΑΜΜΗ ΔΕΝ ΕΙΝΑΙ ΠΑΝΤΑ ΕΝΑ ΑΚΙΝΗΤΟ. Πολλοί κρατούν μία γραμμή τον μήνα: δώδεκα γραμμές
// του ίδιου διαμερίσματος είναι ένα ακίνητο και μία μίσθωση. Οι γραμμές ενώνονται με τον ΑΤΑΚ
// ή με την ίδια γραφή ονόματος και διεύθυνσης. «Κυψέλης 42/3» και «Κυψέλης 42/4» μένουν δύο.
//
// ΤΙΠΟΤΑ ΔΕΝ ΔΙΟΡΘΩΝΕΤΑΙ ΣΙΩΠΗΛΑ. Κελί που δεν διαβάστηκε μένει κενό και γράφεται στα
// `unread` με το κείμενό του, ώστε ο χρήστης να το δει πριν από την καταχώρηση.
// ═══════════════════════════════════════════════════════════════════════════
import { matchProperty, addressKey, type KnownProperty, type MatchResult } from '@/lib/myaade/match';
import { atakDigits } from '@/lib/property/atak';
import { BULK_MAX } from '@/lib/myaade/review';
import { key, isBlank, money, date, afm, atak, phone, email, postcode, sqm, dueDay, floor } from './values';
import type { Field, Sheet } from './columns';
import { propTypeOf } from './propType';
import type { PropertyType } from '@/lib/property/types';

export interface SheetTenant { name: string; afm: string | null; phone: string | null; email: string | null }
export interface SheetLease { rent: number | null; deposit: number | null; start: string | null; end: string | null; dueDay: number | null }

export interface SheetDraft {
  key: number;
  /** Οι γραμμές του φύλλου που έγιναν αυτό το ακίνητο. */
  lines: number[];
  include: boolean;
  name: string;
  address: string | null;
  postcode: string | null;
  floor: string | null;
  sqm: number | null;
  atak: string | null;
  /** Κατοικία ή επαγγελματική: τη θέλει κάθε μίσθωση. */
  commercial: boolean;
  /** Από τη στήλη «Χρήση» ή το όνομα. `null` = δεν το λέει το φύλλο, μένει η προεπιλογή της βάσης. */
  propType: PropertyType | null;
  tenant: SheetTenant | null;
  withTenant: boolean;
  lease: SheetLease;
  /** Κελιά που δεν διαβάστηκαν, με το κείμενό τους. */
  unread: { field: Field; raw: string }[];
  /** Το ενοίκιο άλλαξε ανάμεσα στις γραμμές: κρατιέται το τελευταίο. */
  rentChanged: boolean;
  /** Άλλοι ενοικιαστές του ίδιου ακινήτου στο φύλλο: δεν καταχωρούνται. */
  others: string[];
  match: MatchResult;
  /** Η απάντηση στο «Ίσως υπάρχει»: ναι, όχι ή καμία ακόμη. */
  same: boolean | null;
}

export interface RowsResult {
  drafts: SheetDraft[];
  /** Πόσα ακίνητα έχει το φύλλο συνολικά (πάνω από BULK_MAX τα υπόλοιπα με δεύτερη εισαγωγή). */
  total: number;
  /** Γραμμές χωρίς κανένα στοιχείο ακινήτου. */
  skipped: number;
  /** Καμία στήλη δεν λέει ποιο είναι το ακίνητο. */
  noProperty: boolean;
}

const COMMERCIAL = /ΚΑΤΑΣΤΗΜ|ΓΡΑΦΕΙ|ΕΠΑΓΓΕΛΜ|ΑΠΟΘΗΚ|ΒΙΟΤΕΧΝ|ΙΑΤΡΕΙ|COMMERC|SHOP|OFFICE|WAREHOUSE|^ΕΠΙΧ/;
const TOTALS = /^(ΓΕΝΙΚΟ )?(ΣΥΝΟΛ|TOTAL|SUM$|ΑΘΡΟΙΣΜ)/;

type Get = (f: Field) => string;

interface Parsed { line: number; ids: string[]; draft: Omit<SheetDraft, 'key' | 'include' | 'match' | 'same' | 'others' | 'rentChanged' | 'withTenant'> }

/** Μία γραμμή. `null` όταν δεν λέει ποιο είναι το ακίνητο. */
function parseRow(line: number, get: Get): Parsed {
  const unread: { field: Field; raw: string }[] = [];
  const val = <T,>(f: Field, fn: (raw: string) => T | null): T | null => {
    const raw = get(f);
    if (isBlank(raw)) return null;
    const v = fn(raw);
    if (v === null) unread.push({ field: f, raw });
    return v;
  };
  const text = (f: Field): string | null => { const raw = get(f); return isBlank(raw) ? null : raw; };

  const road = text('address'), no = text('number'), given = text('name');
  // «Ερμού» και «12» σε δύο στήλες. Όποιος έγραψε τον αριθμό και στις δύο τον βλέπει μία φορά.
  const street = road && no && !/\d/.test(road) ? `${road} ${no}` : road;
  const area = [text('area'), text('region')].filter((x, i, xs): x is string => !!x && (i === 0 || key(x) !== key(xs[0] ?? ''))).join(', ') || null;
  // «Κυψέλης 42» στη στήλη «Ακίνητο» είναι και η διεύθυνσή του. Η περιοχή μπαίνει μία φορά.
  const base = street ?? (given && addressKey(given) ? given : null);
  const address = base && area && !key(base).includes(key(area)) ? `${base}, ${area}` : base;
  const number = val('atak', atak);
  const name = given ?? street ?? area ?? (number ? `Ακίνητο ${number}` : '');

  const full = text('tenant') ?? ([text('surname'), text('firstname')].filter(Boolean).join(' ') || null);
  const contact = { afm: val('afm', afm), phone: val('phone', phone), email: val('email', email) };
  const start = val('start', date);
  let end = val('end', date);
  // Λήξη πριν από την έναρξη δεν είναι λήξη: μένει κενή και φαίνεται.
  if (start && end && end <= start) { unread.push({ field: 'end', raw: get('end') }); end = null; }

  return {
    line,
    ids: [number ?? '', given || base ? key(`${given ?? ''}|${base ?? ''}`) : ''].filter(Boolean),
    draft: {
      lines: [line], name, address, atak: number,
      postcode: val('postcode', postcode), floor: val('floor', floor), sqm: val('sqm', sqm),
      propType: propTypeOf(text('use'), given),
      commercial: COMMERCIAL.test(key(text('use'))) || (!text('use') && COMMERCIAL.test(key(given))),
      tenant: full ? { name: full, ...contact } : null,
      lease: { rent: val('rent', money), deposit: val('deposit', money), start, end, dueDay: val('dueDay', dueDay) },
      unread,
    },
  };
}

const sameTenant = (a: SheetTenant | null, b: SheetTenant | null): boolean =>
  !a || !b || key(a.name) === key(b.name) || (!!a.afm && a.afm === b.afm);

/** Ό,τι λείπει από το `a` το δίνει το `b`. Το ποσό του ενοικίου είναι το πιο πρόσφατο. */
function join(a: SheetDraft, b: Parsed['draft']): void {
  a.lines.push(...b.lines);
  a.address ??= b.address; a.postcode ??= b.postcode; a.floor ??= b.floor; a.sqm ??= b.sqm; a.atak ??= b.atak;
  a.commercial ||= b.commercial; a.propType ??= b.propType;
  for (const u of b.unread) if (!a.unread.some(x => x.field === u.field && x.raw === u.raw)) a.unread.push(u);
  if (!sameTenant(a.tenant, b.tenant)) {
    // ΔΥΟ ΕΝΟΙΚΙΑΣΤΕΣ ΣΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ. Τώρα μένει όποιος έχει τη νεότερη έναρξη· ο άλλος γράφεται
    // στα `others` και δεν καταχωρείται: η εφαρμογή δεν μαντεύει ποιος έφυγε.
    const newer = (b.lease.start ?? '') > (a.lease.start ?? '');
    const out = newer ? a.tenant : b.tenant;
    if (out && !a.others.includes(out.name)) a.others.push(out.name);
    if (newer) { a.tenant = b.tenant; a.lease = { ...b.lease }; a.rentChanged = false; }
    return;
  }
  if (!a.tenant) a.tenant = b.tenant;
  else if (b.tenant) { a.tenant.afm ??= b.tenant.afm; a.tenant.phone ??= b.tenant.phone; a.tenant.email ??= b.tenant.email; }
  if (b.lease.rent !== null) {
    if (a.lease.rent !== null && a.lease.rent !== b.lease.rent) a.rentChanged = true;
    a.lease.rent = b.lease.rent;
  }
  a.lease.deposit ??= b.lease.deposit; a.lease.start ??= b.lease.start; a.lease.end ??= b.lease.end; a.lease.dueDay ??= b.lease.dueDay;
}

/** Ο αριθμός διαμερίσματος μετά τον αριθμό της οδού: «Κυψέλης 42/3» → «3». */
const unitOf = (s: string | null | undefined): string => /\d{1,4}\s*\/\s*([\p{L}\d]+)/u.exec(String(s ?? ''))?.[1]?.toUpperCase() ?? '';

/** Έχει δικό του όνομα, όχι τη διεύθυνση γραμμένη δεύτερη φορά; */
const namedApart = (name: string, address: string | null): boolean => !!address && !key(address).startsWith(key(name)) && !key(name).startsWith(key(address));

/**
 * Υπάρχει ήδη; Με ΑΤΑΚ, με ίδιο όνομα ΚΑΙ διεύθυνση, ή με την ίδια ακριβώς γραφή ενός από τα δύο:
 * ναι. Δύο διαμερίσματα της ίδιας διεύθυνσης με άλλα ονόματα είναι δύο ακίνητα: ρωτάμε. Ίδια οδός
 * και αριθμός: ίσως, εκτός αν οι δύο γράφουν διαφορετικό διαμέρισμα.
 */
export function matchRow(d: Pick<SheetDraft, 'name' | 'address' | 'atak'>, known: readonly KnownProperty[]): MatchResult {
  const m = matchProperty(d, known);
  if (m.status === 'exists') return m;
  const free = known.filter(k => !(d.atak && atakDigits(k.atak) && atakDigits(k.atak) !== d.atak));
  const byText = free.filter(k => key(k.name) === key(d.name) || (!!d.address && !!k.address && key(k.address) === key(d.address)));
  const both = byText.filter(k => key(k.name) === key(d.name) && key(k.address) === key(d.address));
  if (both.length === 1) return { status: 'exists', id: both[0].id };
  if (byText.length === 1) {
    const k = byText[0];
    const other = key(k.name) !== key(d.name) && namedApart(d.name, d.address) && namedApart(k.name, k.address);
    return { status: other ? 'maybe' : 'exists', id: k.id };
  }
  if (byText.length > 1) return { status: 'maybe', id: byText[0].id };
  if (m.status === 'maybe') {
    const k = known.find(x => x.id === m.id);
    const a = unitOf(d.address) || unitOf(d.name), b = unitOf(k?.address) || unitOf(k?.name);
    if (a && b && a !== b) return { status: 'new' };
  }
  return m;
}

/** Όλο το φύλλο σε προσχέδια. Καθαρή συνάρτηση: `slots` είναι οι ελεύθερες θέσεις του πακέτου. */
export function buildSheetDrafts(sheet: Sheet, known: readonly KnownProperty[], slots: number): RowsResult {
  const at = new Map<Field, number>();
  for (const c of sheet.columns) if (c.field && !at.has(c.field)) at.set(c.field, c.index);
  if (!(['name', 'address', 'atak', 'area'] as const).some(f => at.has(f))) return { drafts: [], total: 0, skipped: sheet.body.length, noProperty: true };

  const all: SheetDraft[] = [];
  const index = new Map<string, SheetDraft>();
  let last: SheetDraft | null = null, skipped = 0;
  for (const { line, cells } of sheet.body) {
    if (TOTALS.test(key(cells.find(c => !isBlank(c)) ?? ''))) continue;
    const p = parseRow(line, f => (at.has(f) ? cells[at.get(f) as number] ?? '' : ''));
    if (!p.draft.name) {
      // ΣΥΓΧΩΝΕΥΜΕΝΑ ΚΕΛΙΑ: το Excel γράφει το ακίνητο μόνο στην πρώτη γραμμή της ομάδας.
      if (last && sameTenant(last.tenant, p.draft.tenant)) join(last, p.draft); else skipped++;
      continue;
    }
    const hit: SheetDraft | undefined = p.ids.map(id => index.get(id)).find(Boolean);
    if (hit && !(hit.atak && p.draft.atak && hit.atak !== p.draft.atak)) { join(hit, p.draft); last = hit; for (const id of p.ids) index.set(id, hit); continue; }
    const d: SheetDraft = { ...p.draft, key: all.length, include: true, withTenant: true, others: [], rentChanged: false, match: { status: 'new' }, same: null };
    all.push(d); last = d;
    for (const id of p.ids) index.set(id, d);
  }

  for (const d of all) d.match = matchRow(d, known);
  // Πρώτα όσα δεν υπάρχουν: έτσι η δεύτερη εισαγωγή του ίδιου φύλλου δείχνει τα επόμενα.
  const ordered = all.length > BULK_MAX ? [...all].sort((a, b) => Number(a.match.status === 'exists') - Number(b.match.status === 'exists')) : all;
  const drafts = ordered.slice(0, BULK_MAX);
  let room = slots;
  for (const d of drafts) if (d.match.status !== 'exists') { d.include = room > 0; room--; }
  return { drafts, total: all.length, skipped, noProperty: false };
}

/** Γράφεται ως νέο ακίνητο; */
export const isNewDraft = (d: Pick<SheetDraft, 'match' | 'same'>): boolean => d.match.status === 'new' || (d.match.status === 'maybe' && d.same === false);
/** Ο ενοικιαστής του προσχεδίου καταχωρείται; Σε ακίνητο που έχει ήδη ενοικιαστή, όχι. */
export const writesTenant = (d: SheetDraft, occupied: ReadonlySet<string>): boolean =>
  d.include && d.withTenant && !!d.tenant && !(d.match.status !== 'new' && !isNewDraft(d) && occupied.has(d.match.id));

const unanswered = (d: Pick<SheetDraft, 'match' | 'same'>): boolean => d.match.status === 'maybe' && d.same === null;
export interface SheetCounts { properties: number; existing: number; tenants: number; leases: number; /** «Ίσως υπάρχει» χωρίς απάντηση: ούτε νέο ούτε γνωστό. */ asked: number }
/** «3 ακίνητα, 3 ενοικιαστές, 3 μισθώσεις»: ακριβώς ό,τι θα γραφτεί. */
export function countDrafts(drafts: readonly SheetDraft[], occupied: ReadonlySet<string>): SheetCounts {
  const chosen = drafts.filter(d => d.include), t = chosen.filter(d => writesTenant(d, occupied));
  return {
    properties: chosen.filter(isNewDraft).length,
    existing: chosen.filter(d => !isNewDraft(d) && !unanswered(d)).length,
    asked: chosen.filter(unanswered).length,
    tenants: t.length,
    leases: t.filter(d => d.lease.start !== null || d.lease.rent !== null).length,
  };
}
