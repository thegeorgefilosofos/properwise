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
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import { T } from '@/components/tokens';
import { fe, feWhole, grDate } from '@/lib/core/format';
import { parseAmount } from '@/lib/core/greek';
import { LOCAL_LEVY, diavgeiaSearchUrl, diavgeiaUrl, localLevy, perMilleText } from '@/lib/guides/localLevy';
import type { LevyTown } from '@/lib/guides/levyTowns';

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
.ltf-note{margin:${T.sp.md}px 0 0;font-size:14px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.ltf-links{display:flex;flex-wrap:wrap;gap:${T.sp.md}px;margin-top:${T.sp.lg}px}
.ltf-links a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:${T.radius.pill}px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font-size:14px;font-weight:600;text-decoration:none}
.ltf-links a:hover{border-color:var(--border-strong,var(--text-tertiary))}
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
  .ltf-links a{flex:1 1 100%}
}
`;

/** Το κείμενο κάτω από το όνομα του δήμου, όταν δεν υπάρχει καθαρός συντελεστής ή χρειάζεται εξήγηση. */
function note(t: LevyTown, readAt: string): string {
  if (t.perMille !== null) return t.perMille > LOCAL_LEVY.maxPerMille
    ? `Πάνω από ${perMilleText(LOCAL_LEVY.maxPerMille)}, με την κατ\u2019 εξαίρεση διαδικασία του νόμου.` : '';
  return t.ada
    ? 'Ο συντελεστής γράφεται μέσα στην απόφαση. Ορισμένοι δήμοι έχουν διαφορετικό ανά δημοτική ενότητα.'
    : `Έως τις ${grDate(readAt)} δεν βρέθηκε απόφαση με αυτό το θέμα. Η αναζήτηση δείχνει αν αναρτήθηκε από τότε.`;
}

export function LevyTownFinder({ initialValue }: { initialValue: number }) {
  const id = useId();
  const [data, setData] = useState<Data | null>(null);
  const [text, setText] = useState('');
  const [value, setValue] = useState(feWhole(initialValue).replace('€', ''));
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [town, setTown] = useState<LevyTown | null>(null);
  const asked = useRef(false);

  const load = () => {
    if (asked.current) return;
    asked.current = true;
    void import('@/lib/guides/levyTowns').then(setData, () => { asked.current = false; });
  };
  const hits = data && open ? data.findTowns(text) : [];
  const choose = (t: LevyTown) => { setTown(t); setText(t.name); setOpen(false); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!hits.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt(i => (i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(hits[Math.min(at, hits.length - 1)]); }
  };
  const amount = parseAmount(value);
  const yearly = town?.perMille != null && amount && amount > 0 ? localLevy(amount, town.perMille) : null;
  const why = town && data ? note(town, data.LEVY_TOWNS_READ_AT) : '';
  const none = open && !!data && text.trim().length > 1 && !hits.length;
  const EXT = { target: '_blank', rel: 'noopener noreferrer' } as const;

  return (
    <div className="ltf">
      <style>{CSS}</style>
      <div className="ltf-fields">
        <div>
          <label htmlFor={`${id}-t`}>Ο δήμος σου</label>
          <div className="ltf-box" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
            <input id={`${id}-t`} role="combobox" autoComplete="off" spellCheck={false} placeholder="π.χ. Ζωγράφου"
              aria-autocomplete="list" aria-expanded={hits.length > 0} aria-controls={`${id}-l`}
              aria-activedescendant={hits.length ? `${id}-o${Math.min(at, hits.length - 1)}` : undefined}
              value={text} onFocus={() => { load(); }} onKeyDown={onKey}
              onChange={e => { load(); setText(e.target.value); setAt(0); setOpen(true); setTown(null); }} />
            {hits.length > 0 && (
              <ul id={`${id}-l`} role="listbox" aria-label="Δήμοι" className="ltf-list">
                {hits.map((t, i) => (
                  <li key={t.uid} id={`${id}-o${i}`} role="option" aria-selected={i === Math.min(at, hits.length - 1)}
                    onMouseDown={e => e.preventDefault()} onClick={() => choose(t)}>
                    <span>{t.name}</span><span>{t.perMille !== null ? perMilleText(t.perMille) : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-v`}>Αξία ακινήτου</label>
          <div className="ltf-box ltf-money">
            <input id={`${id}-v`} inputMode="decimal" autoComplete="off" value={value} onChange={e => setValue(e.target.value.replace(/[^\d.,]/g, ''))} />
            <span aria-hidden="true">€</span>
          </div>
        </div>
      </div>
      <div aria-live="polite">
        {none && <p className="ltf-note">Δεν υπάρχει δήμος με αυτό το όνομα. Δοκίμασε την έδρα του, για παράδειγμα «Πάτρα».</p>}
        {town && (
          <div className="ltf-out">
            <p className="ltf-town">{`Δήμος ${town.name}`}</p>
            {town.perMille !== null && (
              <dl className="ltf-nums">
                <div><dt>Συντελεστής 2027</dt><dd>{perMilleText(town.perMille)}</dd></div>
                {yearly !== null && <div><dt>Τον χρόνο</dt><dd>{fe(yearly)}</dd></div>}
              </dl>
            )}
            {why && <p className="ltf-note">{why}</p>}
            <div className="ltf-links">
              {town.ada && <a href={diavgeiaUrl(town.ada)} {...EXT}>Η απόφαση του δήμου<ExternalLink size={15} aria-hidden="true" /></a>}
              <a href={diavgeiaSearchUrl(town.uid)} {...EXT}>{town.ada ? 'Όλες στη Διαύγεια' : 'Αναζήτηση στη Διαύγεια'}<ExternalLink size={15} aria-hidden="true" /></a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
