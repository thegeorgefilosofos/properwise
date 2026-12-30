'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΒΡΕΣ ΤΟΝ ΔΗΜΟ ΣΟΥ»: ΣΥΝΤΕΛΕΣΤΗΣ, ΠΟΣΟ ΚΑΙ Ο ΣΥΝΔΕΣΜΟΣ ΣΤΟ ΣΩΣΤΟ ΣΗΜΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (28/12/2026, αίτημα ιδιοκτήτη). Η σελίδα έστελνε στην αναζήτηση της
// Διαύγειας με οδηγίες: γράψε το τέλος, διάλεξε φορέα, βρες τη νεότερη. Εδώ ο
// αναγνώστης γράφει τον δήμο του και ανοίγει κατευθείαν η απόφαση ή, όπου δεν υπάρχει,
// η αναζήτηση ήδη φιλτραρισμένη στον δήμο και στο τέλος.
//
// Ο ΚΑΤΑΛΟΓΟΣ ΦΟΡΤΩΝΕΤΑΙ ΜΕ ΤΗΝ ΠΡΩΤΗ ΕΣΤΙΑΣΗ: 332 δήμοι δεν βαραίνουν όποιον
// διαβάζει μόνο το κείμενο. Τίποτα δεν στέλνεται πουθενά· όλα γίνονται στη συσκευή.
//
// ΣΤΑ ΑΓΓΛΙΚΑ (lang="en") η σελίδα δίνει και τα ονόματα των δήμων ανά κωδικό. Η
// αναζήτηση δέχεται κάθε λατινική γραφή («Halandri», «Chalandri») και τα ελληνικά.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import { T } from '@/components/tokens';
import { ShareLinkButton, SHARE_LINK_EL } from '@/app/ToolShare';
import { utmLink, SHARE_UTM } from '@/lib/analytics/utmLink';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { latinWords } from '@/lib/zones/latin';
import { parseAmount } from '@/lib/core/greek';
import { LOCAL_LEVY, diavgeiaSearchUrl, diavgeiaUrl, localLevy, perMilleText } from '@/lib/guides/localLevy';
import type { LevyTown } from '@/lib/guides/levyTowns';

/** «2026-12-30» → «30 December 2026». Ο φύλακας guard-en-client δεν αφήνει εδώ το lib/i18n/en. */
const longDateEn = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

type Data = typeof import('@/lib/guides/levyTowns');

const CSS = `
.ltf{margin-top:14px;max-width:560px;padding:${T.sp.xl}px;border:1px solid var(--border-subtle);border-radius:${T.radius.card}px;background:var(--bg-elevated)}
.ltf-fields{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:${T.sp.lg}px}
.ltf label{display:block;margin-bottom:6px;font-size:13px;font-weight:600;color:var(--text-secondary)}
.ltf-box{position:relative}
.ltf input{width:100%;box-sizing:border-box;height:46px;padding:0 14px;font:inherit;font-size:16px;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px}
.ltf input::placeholder{color:var(--text-tertiary);opacity:1}
.ltf input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-dim)}
.ltf-money input{padding-right:34px;font-variant-numeric:tabular-nums}
.ltf-money span{position:absolute;right:14px;top:0;height:46px;display:flex;align-items:center;color:var(--text-tertiary);pointer-events:none}
.ltf-list{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 6px);margin:0;padding:6px;list-style:none;background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px;box-shadow:var(--shadow-lg)}
.ltf-list li{display:flex;align-items:center;justify-content:space-between;gap:${T.sp.md}px;min-height:44px;padding:4px 10px;border-radius:8px;font-size:15px;color:var(--text-primary);cursor:pointer}
.ltf-list li:hover,.ltf-list li[aria-selected="true"]{background:var(--bg-elevated)}
.ltf-list li > span:last-child{flex-shrink:0;color:var(--text-tertiary);font-size:13px;font-variant-numeric:tabular-nums}
.ltf-out{margin-top:${T.sp.xl}px;padding-top:${T.sp.xl}px;border-top:1px solid var(--border-subtle)}
.ltf-town{margin:0;font-size:15px;font-weight:600;color:var(--text-primary);text-wrap:balance}
.ltf-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${T.sp.lg}px;margin:${T.sp.lg}px 0 0}
.ltf-nums dt{font-size:13px;color:var(--text-secondary)}
.ltf-nums dd{margin:2px 0 0;font-size:26px;font-weight:600;letter-spacing:-.02em;line-height:1.2;color:var(--text-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
.ltf-nums-wide{grid-template-columns:minmax(0,1fr)}
.ltf-note{margin:${T.sp.md}px 0 0;font-size:14px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.ltf-links{display:flex;flex-wrap:wrap;gap:${T.sp.md}px;margin-top:${T.sp.lg}px}
.ltf-links a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:${T.radius.pill}px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font-size:14px;font-weight:600;text-decoration:none}
.ltf-links button{min-height:44px;padding:0 16px!important;border-radius:${T.radius.pill}px!important;border-color:var(--border-default)!important;background:var(--bg-surface)!important;font-size:14px!important;font-weight:600!important}
.ltf-links a:hover{border-color:var(--border-strong,var(--text-tertiary))}
.ltf-next{margin-top:${T.sp.lg}px;padding-top:${T.sp.lg}px;border-top:1px solid var(--border-subtle)}
.ltf-next p{margin:0 0 ${T.sp.md}px;font-size:15px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.ltf-next a{display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 24px;border-radius:${T.radius.pill}px;font-size:15px;font-weight:700;text-decoration:none}
.ltf-all{margin-top:16px;max-width:680px;border:1px solid var(--border-subtle);border-radius:${T.radius.card}px;background:var(--bg-elevated)}
.ltf-all > summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 ${T.sp.xl}px;font-size:15px;font-weight:600;color:var(--text-primary);cursor:pointer;list-style:none}
.ltf-all > summary::-webkit-details-marker{display:none}
.ltf-all > summary::after{content:"";width:8px;height:8px;border-right:1.5px solid var(--text-tertiary);border-bottom:1.5px solid var(--text-tertiary);transform:translateY(-2px) rotate(45deg)}
.ltf-all[open] > summary::after{transform:translateY(2px) rotate(225deg)}
.ltf-all dl{margin:0;padding:0 ${T.sp.xl}px ${T.sp.md}px}
.ltf-all dl > div{display:grid;grid-template-columns:84px minmax(0,1fr);gap:${T.sp.lg}px;padding:12px 0;border-top:1px solid var(--border-subtle)}
.ltf-all dt{font-size:15px;font-weight:600;line-height:1.6;color:var(--text-primary);font-variant-numeric:tabular-nums}
.ltf-all dd{margin:0;font-size:15px;line-height:1.6;color:var(--text-secondary);text-wrap:pretty}
@media (max-width:560px){
  .ltf-all > summary,.ltf-all dl{padding-left:${T.sp.lg}px;padding-right:${T.sp.lg}px}
  .ltf-all dl > div{grid-template-columns:72px minmax(0,1fr);gap:${T.sp.md}px}
  .ltf{padding:${T.sp.lg}px}
  .ltf-fields{grid-template-columns:minmax(0,1fr)}
  .ltf-links a,.ltf-links button{flex:1 1 100%}
}
`;

const EL = fmtFor('el'), EN = fmtFor('en');
const WORDS = {
  el: {
    f: EL, rate: perMilleText, hrefLang: undefined, path: '/odigos/telos-topikis-anaptyxis', aYear: 'τον χρόνο', share: SHARE_LINK_EL,
    town: 'Ο δήμος σου', hint: 'π.χ. Ζωγράφου', list: 'Δήμοι', value: 'Αξία ακινήτου', of: (n: string) => `Δήμος ${n}`,
    none: 'Δεν υπάρχει δήμος με αυτό το όνομα. Δοκίμασε την έδρα του, για παράδειγμα «Πάτρα».',
    perMille: 'Συντελεστής 2027', yearly: 'Ποσό τον χρόνο', decision: 'Η απόφαση του δήμου', search: 'Αναζήτηση στη Διαύγεια',
    above: (max: string) => `Ξεπερνά το ${max} με την εξαίρεση που προβλέπει ο νόμος.`,
    to: 'έως', units: 'Αλλάζει ανά δημοτική ενότητα. Ο δικός σου γράφεται μέσα στην απόφαση.',
    proposal: 'Έχει αναρτηθεί μόνο η εισήγηση. Τον συντελεστή τον ορίζει το δημοτικό συμβούλιο.', draft: 'Η εισήγηση',
    missing: (iso: string) => `Έως τις ${EL.date(iso)} δεν βρέθηκε αναρτημένος συντελεστής. Χωρίς απόφαση, το αργότερο έως τις ${EL.date(LOCAL_LEVY.fallbackUntil)} εισπράττεται μόνο το ποσό του παλιού ΤΑΠ.`,
  },
  en: {
    f: EN, rate: (n: number) => perMilleText(n).replace(',', '.'), hrefLang: 'el', path: '/en/guides/local-development-charge-greece', aYear: 'a year',
    share: { share: 'Share', copy: 'Copy link', copied: 'Link copied', field: 'The page link' },
    town: 'Your municipality', hint: 'e.g. Zografou', list: 'Municipalities', value: 'Property value', of: (n: string) => `Municipality of ${n}`,
    none: 'No municipality has this name. Try its main town, for example “Patras”.',
    perMille: '2027 rate', yearly: 'Amount per year', decision: 'The decision (in Greek)', search: 'Search Diavgeia (in Greek)',
    above: (max: string) => `This is above ${max}, under the exception in the law.`,
    to: 'to', units: 'The rate differs by municipal unit. Yours is written in the decision.',
    proposal: 'Only the proposal has been published. The municipal council sets the rate.', draft: 'The proposal (in Greek)',
    missing: (iso: string) => `By ${longDateEn(iso)}, no published rate had been found. Without a decision, until ${longDateEn(LOCAL_LEVY.fallbackUntil)} at the latest only the old TAP amount is collected.`,
  },
} as const;
type Words = (typeof WORDS)[keyof typeof WORDS];

/** Το κείμενο κάτω από το όνομα του δήμου, όταν δεν υπάρχει καθαρός συντελεστής ή χρειάζεται εξήγηση. */
function note(t: LevyTown, readAt: string, w: Words): string {
  if (t.perMille !== null) return t.perMille > LOCAL_LEVY.maxPerMille ? w.above(w.rate(LOCAL_LEVY.maxPerMille)) : '';
  return t.range ? w.units : t.ada ? w.proposal : w.missing(readAt);
}

/** Η αναζήτηση στα αγγλικά ονόματα («Όνομα|άλλες γραφές»): κάθε λέξη που γράφτηκε αρχίζει μια λέξη του δήμου. */
function findLatin(towns: readonly LevyTown[], names: Readonly<Record<number, string>>, query: string, max = 6): LevyTown[] {
  const typed = latinWords(query);
  if (!typed.length) return [];
  return towns.flatMap(t => {
    const words = latinWords(names[t.uid] ?? '');
    if (!typed.every(q => words.some(x => x.startsWith(q) || (q.length > 5 && x === q.replace(/[sn]$/, ''))))) return [];
    return [{ t, score: words[0] === typed[0] ? 0 : words.includes(typed[0]) ? 1 : words[0].startsWith(typed[0]) ? 2 : 3 }];
  }).sort((a, b) => a.score - b.score || names[a.t.uid].localeCompare(names[b.t.uid], 'en')).slice(0, max).map(x => x.t);
}

export function LevyTownFinder({ initialValue, lang = 'el', names, next }: {
  initialValue: number; lang?: keyof typeof WORDS;
  /** Τα αγγλικά ονόματα ανά κωδικό δήμου («Όνομα|άλλες γραφές για την αναζήτηση»). */
  names?: Readonly<Record<number, string>>;
  /**
   * Το επόμενο βήμα, αφού βρεθεί ο δήμος (30/12/2026: ως τότε η οθόνη τελείωνε στη
   * Διαύγεια και έστελνε τον αναγνώστη έξω). Το κουμπί το γράφει η σελίδα από το
   * lib/billing/trialOffer.ts, ώστε τα πακέτα να μη φορτώνονται στη συσκευή.
   */
  next?: { text: string; action: string; href: string };
}) {
  const w: Words = WORDS[lang];
  const nameOf = (t: LevyTown) => names?.[t.uid]?.split('|')[0] ?? t.name;
  const id = useId();
  const [data, setData] = useState<Data | null>(null);
  const [text, setText] = useState('');
  const [value, setValue] = useState(w.f.feWhole(initialValue).replace('€', ''));
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [town, setTown] = useState<LevyTown | null>(null);
  const asked = useRef(false);

  const load = () => {
    if (asked.current) return;
    asked.current = true;
    void import('@/lib/guides/levyTowns').then(setData, () => { asked.current = false; });
  };
  const hits = !data || !open ? [] : names && !/\p{Script=Greek}/u.test(text) ? findLatin(data.LEVY_TOWNS, names, text) : data.findTowns(text);
  const choose = (t: LevyTown) => { setTown(t); setText(nameOf(t)); setOpen(false); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!hits.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt(i => (i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(hits[Math.min(at, hits.length - 1)]); }
  };
  // Ο ΣΥΝΔΕΣΜΟΣ ΜΕ ΤΟΝ ΔΗΜΟ (30/12/2026): ο ιδιοκτήτης στέλνει στον ενοικιαστή το
  // ποσό έτοιμο. `dimos` = ο κωδικός του δήμου, `axia` = η αξία. Τίποτα προσωπικό.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const uid = Number(q.get('dimos'));
    if (!uid) return;
    asked.current = true;
    void import('@/lib/guides/levyTowns').then(d => {
      setData(d);
      const t = d.LEVY_TOWNS.find(x => x.uid === uid);
      if (!t) return;
      setTown(t); setText(names?.[t.uid]?.split('|')[0] ?? t.name);
      const v = parseAmount(q.get('axia') ?? '');
      if (v && v > 0) setValue(w.f.feWhole(v).replace('€', ''));
    }, () => { asked.current = false; });
  }, [names, w]);
  const amount = parseAmount(value);
  // Ένας συντελεστής ή δύο άκρα: η οθόνη γράφει «0,50‰» ή «0,50‰ έως 0,70‰».
  const rates = !town ? [] : town.range ?? (town.perMille !== null ? [town.perMille] : []);
  const yearly = amount && amount > 0 ? rates.map(r => localLevy(amount, r)) : [];
  const span = (parts: string[]) => parts.join(` ${w.to} `);
  const why = town && data ? note(town, data.LEVY_TOWNS_READ_AT, w) : '';
  const none = open && !!data && text.trim().length > 1 && !hits.length;
  const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: w.hrefLang } as const;

  return (
    <div className="ltf">
      <style>{CSS}</style>
      <div className="ltf-fields">
        <div>
          <label htmlFor={`${id}-t`}>{w.town}</label>
          <div className="ltf-box" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
            <input id={`${id}-t`} role="combobox" autoComplete="off" spellCheck={false} placeholder={w.hint}
              aria-autocomplete="list" aria-expanded={hits.length > 0} aria-controls={`${id}-l`}
              aria-activedescendant={hits.length ? `${id}-o${Math.min(at, hits.length - 1)}` : undefined}
              value={text} onFocus={() => { load(); }} onKeyDown={onKey}
              onChange={e => { load(); setText(e.target.value); setAt(0); setOpen(true); setTown(null); }} />
            {hits.length > 0 && (
              <ul id={`${id}-l`} role="listbox" aria-label={w.list} className="ltf-list">
                {hits.map((t, i) => (
                  <li key={t.uid} id={`${id}-o${i}`} role="option" aria-selected={i === Math.min(at, hits.length - 1)}
                    onMouseDown={e => e.preventDefault()} onClick={() => choose(t)}>
                    <span>{nameOf(t)}</span><span>{t.perMille !== null ? w.rate(t.perMille) : t.range ? span(t.range.map(w.rate)) : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-v`}>{w.value}</label>
          <div className="ltf-box ltf-money">
            <input id={`${id}-v`} inputMode="decimal" autoComplete="off" value={value} onChange={e => setValue(e.target.value.replace(/[^\d.,]/g, ''))} />
            <span aria-hidden="true">€</span>
          </div>
        </div>
      </div>
      <div aria-live="polite">
        {none && <p className="ltf-note">{w.none}</p>}
        {town && (
          <div className="ltf-out">
            <p className="ltf-town">{w.of(nameOf(town))}</p>
            {rates.length > 0 && (
              <dl className={`ltf-nums${town.range ? ' ltf-nums-wide' : ''}`}>
                <div><dt>{w.perMille}</dt><dd>{span(rates.map(w.rate))}</dd></div>
                {yearly.length > 0 && <div><dt>{w.yearly}</dt><dd>{span(yearly.map(n => w.f.fe(n)))}</dd></div>}
              </dl>
            )}
            {why && <p className="ltf-note">{why}</p>}
            <div className="ltf-links">
              {town.ada && <a href={diavgeiaUrl(town.ada)} {...EXT}>{rates.length ? w.decision : w.draft}<ExternalLink size={15} aria-hidden="true" /></a>}
              <a href={diavgeiaSearchUrl(town.uid)} {...EXT}>{w.search}<ExternalLink size={15} aria-hidden="true" /></a>
              {yearly.length > 0 && <ShareLinkButton words={w.share} title={`${w.of(nameOf(town))}: ${span(yearly.map(n => w.f.fe(n)))} ${w.aYear}`}
                url={utmLink(`${siteUrl(w.path)}?dimos=${town.uid}&axia=${amount}`, { ...SHARE_UTM, campaign: 'telos-topikis' })} />}
            </div>
            {next && (
              <div className="ltf-next">
                <p>{next.text}</p>
                <a href={next.href} className="lp-cta lp-primary lp-press">{next.action}</a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
