// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ: ΤΙ ΕΚΚΡΕΜΕΙ, ΣΕ ΤΕΣΣΕΡΑ ΕΙΔΗ ΓΡΑΜΜΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ενα σύντομο email τη Δευτέρα, μόνο σε όσους το άναψαν (lib/digest/weeklyPref):
//   · ο μετρητής «Η χρονιά σου» με τη φράση του («3 βήματα ως τον λογιστή»)·
//   · το ενοίκιο του μήνα που δεν σημειώθηκε ακόμη, ανά ακίνητο·
//   · οι προθεσμίες των επόμενων `WEEKLY_HORIZON_DAYS` ημερών·
//   · τα έγγραφα που περιμένουν στα Εισερχόμενα.
//
// ΚΑΘΕ ΓΡΑΜΜΗ ΟΔΗΓΕΙ ΣΤΗΝ ΟΘΟΝΗ ΤΗΣ. `/dashboard?tab=…#…/<ακίνητο>`: το
// ερώτημα επιζεί από τη σύνδεση και το hash κρατά το ακίνητο
// (lib/nav/history.ts, readLaunchShortcut).
//
// ΤΙΠΟΤΑ ΕΚΚΡΕΜΕΣ, ΚΑΝΕΝΑ EMAIL. Η καθαρή συνάρτηση γυρίζει κενή λίστα και ο
// καλών δεν βάζει τίποτα στην ουρά. Μετρητής που δεν διαβάστηκε (`year: null`)
// δεν γίνεται «έτοιμη»· απλώς δεν λέει τίποτα.
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΔΕΝ ΓΡΑΦΕΤΑΙ ΕΔΩ. Η φράση και τα βήματα από το `yearReady`,
// η δόση και το ποσό από το `rentDueThisMonth`, οι προθεσμίες από το
// ημερολόγιο (που γεμίζει το lib/calendar/taxSync από το lib/tax), η απόσταση
// από το `dueText`.
// ═══════════════════════════════════════════════════════════════════════════
import type { YearReady } from '@/lib/accounting/yearReady';
import type { RentTap } from '@/lib/home/rentTap';
import type { FeedItem } from '@/lib/calendar/feed';
import { athensParts } from '@/lib/core/time';
import { daysFrom, dueText } from '@/lib/facts/deadlines';
import { dueTextEn } from '@/lib/i18n/en/app/overview';
import { MONTHS_EN } from '@/lib/i18n/en/dates';
import { fe } from '@/lib/core/format';
import { WEEKLY_DIGEST_COPY_ID, WEEKLY_HORIZON_DAYS } from './weeklyPref';
import { INBOX_QUERY } from '@/lib/nav/inboxLink';

export type WeeklySection = 'year' | 'rent' | 'deadline' | 'inbox';

export interface WeeklyItem {
  section: WeeklySection;
  title: string;
  detail?: string;
  /** Η οθόνη της εφαρμογής όπου γίνεται η δουλειά. */
  href: string;
}

export interface WeeklyRent { propertyId: string; propertyName: string; tap: RentTap }

export interface WeeklyInput {
  appUrl: string;
  lang: 'el' | 'en';
  /** «YYYY-MM-DD», ώρα Αθήνας. */
  today: string;
  /** Ο μετρητής της χρονιάς που ανοίγει η Λογιστική· `null` όταν κάτι δεν διαβάστηκε. */
  year: { year: number; ready: YearReady } | null;
  rent: readonly WeeklyRent[];
  /** Οι προθεσμίες του ημερολογίου (deadlineItems), ήδη χωρίς τις κλειστές. */
  deadlines: readonly FeedItem[];
  /** Πόσα έγγραφα περιμένουν στα Εισερχόμενα. */
  inbox: number;
}

/** Το πολύ τόσες προθεσμίες ονομαστικά· οι υπόλοιπες γίνονται μία γραμμή. */
export const MAX_DEADLINES = 5;

/** Η σύνοψη φεύγει τη Δευτέρα, ώρα Αθήνας. */
export function isDigestDay(now: Date = new Date()): boolean {
  return athensParts(now).weekday === 1;
}

/**
 * Ενα κλειδί ανά χρήστη και Δευτέρα: δεύτερη εκτέλεση την ίδια μέρα δεν βάζει
 * δεύτερο μήνυμα (`enqueue_email … on conflict (dedup_key) do nothing`). Τελειώνει
 * σε ημερομηνία, ώστε το καθάρισμα της ουράς να σβήνει ολόκληρη τη γραμμή
 * όταν περάσει ο χρόνος της (μετανάστευση 20261116172000, #523).
 */
export function weekKey(userId: string, today: string): string {
  return `${WEEKLY_DIGEST_COPY_ID}:${userId}:${today}`;
}

/** Η διεύθυνση μιας καρτέλας, με επιπλέον κλειδιά ερωτήματος και το ακίνητο όταν υπάρχουν. */
export function screenUrl(appUrl: string, tab: string, propertyId?: string | null, query: Record<string, string> = {}): string {
  const q = new URLSearchParams({ tab, ...query }).toString();
  const base = `${appUrl}/dashboard?${q}`;
  return propertyId ? `${base}#${tab}/${encodeURIComponent(propertyId)}` : base;
}

function plusDays(iso: string, n: number): string {
  const d = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + n));
  return d.toISOString().slice(0, 10);
}

const WORDS = {
  el: {
    year: (y: number, headline: string) => `Η χρονιά ${y}: ${headline}`,
    rent: (t: RentTap, name: string) => `${t.label} · ${name}`,
    rentDetail: (t: RentTap) => `${fe(t.amount)}, δεν έχει σημειωθεί ως πληρωμένο`,
    due: (d: number | null) => dueText(d) ?? '',
    more: (n: number) => n === 1 ? 'Ακόμη 1 προθεσμία' : `Ακόμη ${n} προθεσμίες`,
    inbox: (n: number) => n === 1 ? '1 έγγραφο περιμένει στα Εισερχόμενα' : `${n} έγγραφα περιμένουν στα Εισερχόμενα`,
  },
  en: {
    // Με πολλά ακίνητα μετρά ακίνητα, όπως ο μετρητής (lib/accounting/yearReady, κύμα 1).
    year: (y: number, _h: string, left: number, props?: { ready: number; total: number }) => (props && props.total > 1
      ? `Your ${y}: ${props.ready} of ${props.total} properties ready for your accountant`
      : `Your ${y}: ${left} ${left === 1 ? 'step' : 'steps'} to your accountant`),
    rent: (t: RentTap, name: string) => `${MONTHS_EN[t.month - 1] ?? ''} rent · ${name}`.trim(),
    rentDetail: (t: RentTap) => `${fe(t.amount)}, not marked as paid yet`,
    due: (d: number | null) => dueTextEn(d) ?? '',
    more: (n: number) => n === 1 ? '1 more deadline' : `${n} more deadlines`,
    inbox: (n: number) => n === 1 ? '1 document is waiting in your Inbox' : `${n} documents are waiting in your Inbox`,
  },
} as const;

/** Οι γραμμές της σύνοψης. Κενή λίστα σημαίνει: δεν στέλνεται τίποτα. */
export function weeklyDigestItems(i: WeeklyInput): WeeklyItem[] {
  const w = WORDS[i.lang];
  const out: WeeklyItem[] = [];

  // ── Η χρονιά ─────────────────────────────────────────────────────────────
  // Χωρίς ακίνητο ο μετρητής λέει «Πρόσθεσε το πρώτο ακίνητο»: δεν είναι
  // εκκρεμότητα της εβδομάδας, είναι η αρχή της εφαρμογής.
  const r = i.year?.ready;
  if (i.year && r && !r.ready && r.total > 0 && r.items.length) {
    out.push({
      section: 'year',
      title: i.lang === 'el' ? WORDS.el.year(i.year.year, r.headline) : WORDS.en.year(i.year.year, r.headline, r.total - r.done, { ready: r.propsReady, total: r.propsTotal }),
      // Τα βήματα ονομαστικά μόνο στα ελληνικά: εκεί τα γράφει ο μετρητής.
      ...(i.lang === 'el' ? { detail: r.items.map(x => x.label).join(' · ') } : {}),
      // ΜΙΑ ΓΡΑΜΜΗ, ΕΝΑΣ ΣΥΝΔΕΣΜΟΣ: Η ΧΡΟΝΙΑ. Τα βήματα είναι η λεπτομέρεια της
      // ίδιας γραμμής, όχι δικές τους γραμμές· ο σύνδεσμος πάει εκεί όπου ο
      // μετρητής δείχνει όλα τα βήματα με το κουμπί του καθενός (Λογιστική,
      // YearReadyCard), όχι στον προορισμό μόνο του πρώτου.
      href: screenUrl(i.appUrl, 'accounting'),
    });
  }

  // ── Το ενοίκιο του μήνα ──────────────────────────────────────────────────
  for (const x of i.rent) {
    out.push({
      section: 'rent', title: w.rent(x.tap, x.propertyName), detail: w.rentDetail(x.tap),
      href: screenUrl(i.appUrl, 'tenant', x.propertyId),
    });
  }

  // ── Προθεσμίες μέσα στον ορίζοντα ────────────────────────────────────────
  const until = plusDays(i.today, WEEKLY_HORIZON_DAYS);
  const due = i.deadlines
    .filter(d => d.date >= i.today && d.date <= until && d.title)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  const calendar = screenUrl(i.appUrl, 'calendar');
  for (const d of due.slice(0, MAX_DEADLINES)) {
    out.push({ section: 'deadline', title: d.title, detail: w.due(daysFrom(i.today, d.date)), href: calendar });
  }
  if (due.length > MAX_DEADLINES) out.push({ section: 'deadline', title: w.more(due.length - MAX_DEADLINES), href: calendar });

  // ── Εισερχόμενα ──────────────────────────────────────────────────────────
  if (i.inbox > 0) out.push({ section: 'inbox', title: w.inbox(i.inbox), href: screenUrl(i.appUrl, 'finances', null, { ...INBOX_QUERY }) });

  return out;
}
