'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΒΡΕΣ ΤΗΝ ΤΙΜΗ ΖΩΝΗΣ: ΠΕΡΙΟΧΗ, ΖΩΝΗ, ΤΙΜΗ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ (28/12/2026, αίτημα ιδιοκτήτη). Ο υπολογιστής ΕΝΦΙΑ ζητά την τιμή ζώνης και
// έστελνε τον επισκέπτη σε άλλη ιστοσελίδα. Εδώ γράφει την περιοχή του, αναγνωρίζει
// τη ζώνη από τους δρόμους της και η τιμή μπαίνει στον υπολογισμό.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Δεν βρίσκει ζώνη από διεύθυνση: το ΦΕΚ δίνει τα όρια, όχι τα κτίρια.
// Γι' αυτό κάθε αποτέλεσμα έχει τον κωδικό ζώνης και τον επίσημο χάρτη για επιβεβαίωση.
// Ο δρόμος που γράφει ο επισκέπτης μένει στη συσκευή του.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { T } from '@/components/tokens';
import { feWhole } from '@/lib/core/format';
import { OBJECTIVE_VALUES } from '@/lib/tax/aade';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabase/env';
import { areaQuery, zonesOnStreet, type ZoneArea, type ZonePrice } from '@/lib/zones/match';

const CSS = `
.zf{display:grid;gap:${T.sp.lg}px;text-align:left}
.zf-panel{padding:${T.sp.xl}px;border:1px solid var(--border-subtle);border-radius:${T.radius.card}px;background:var(--bg-elevated)}
.zf label{display:block;margin-bottom:6px;font-size:13px;font-weight:600;color:var(--text-secondary)}
.zf-box{position:relative}
.zf input{width:100%;box-sizing:border-box;height:46px;padding:0 14px;font:inherit;font-size:16px;color:var(--text-primary);background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px}
.zf input::placeholder{color:var(--text-tertiary);opacity:1}
.zf input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-dim)}
.zf-list{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 6px);margin:0;padding:6px;list-style:none;background:var(--bg-surface);border:1px solid var(--border-default);border-radius:${T.radius.inner}px;box-shadow:var(--shadow-lg)}
.zf-list li{display:flex;align-items:center;justify-content:space-between;gap:${T.sp.md}px;min-height:48px;padding:6px 10px;border-radius:8px;font-size:15px;color:var(--text-primary);cursor:pointer}
.zf-list li:hover,.zf-list li[aria-selected="true"]{background:var(--bg-elevated)}
.zf-list small{display:block;margin-top:1px;font-size:13px;line-height:1.35;color:var(--text-secondary)}
.zf-list b{flex-shrink:0;font-size:13px;font-weight:500;color:var(--text-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.zf-zones{display:grid;gap:8px;max-height:392px;margin-top:${T.sp.lg}px;padding:2px;overflow-y:auto;overscroll-behavior:contain}
.zf-zone{display:block;width:100%;padding:12px 14px;border:1px solid var(--border-subtle);border-radius:${T.radius.inner}px;background:var(--bg-surface);font:inherit;text-align:left;color:var(--text-primary);cursor:pointer}
.zf-zone:hover{border-color:var(--border-strong,var(--text-tertiary))}
.zf-zone[aria-pressed="true"]{border-color:var(--text-primary);box-shadow:inset 0 0 0 1px var(--text-primary)}
.zf-zone:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.zf-top{display:flex;align-items:baseline;justify-content:space-between;gap:${T.sp.md}px;font-size:15px;font-weight:600}
.zf-top span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
.zf-kind,.zf-bounds{text-wrap:pretty}
.zf-kind{display:block;margin-top:4px;font-size:13px;line-height:1.45;color:var(--text-secondary)}
.zf-bounds{display:-webkit-box;margin-top:6px;font-size:13px;line-height:1.55;color:var(--text-secondary);overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:3;white-space:pre-line}
.zf-zone[aria-pressed="true"] .zf-bounds{display:block}
.zf-note{margin:${T.sp.md}px 0 0;font-size:14px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.zf-out{margin-top:${T.sp.xl}px;padding-top:${T.sp.xl}px;border-top:1px solid var(--border-subtle)}
.zf-out dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${T.sp.lg}px;margin:0}
.zf-out dt{font-size:13px;color:var(--text-secondary)}
.zf-out dd{margin:2px 0 0;font-size:26px;font-weight:600;letter-spacing:-.02em;line-height:1.2;color:var(--text-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
.zf-links{display:flex;flex-wrap:wrap;gap:${T.sp.md}px;margin-top:${T.sp.lg}px}
.zf-links > *{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:${T.radius.pill}px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer}
.zf-links > *:hover{border-color:var(--border-strong,var(--text-tertiary))}
@media (max-width:560px){.zf-out dd{font-size:22px}.zf-panel{padding:${T.sp.lg}px}.zf-links > *{flex:1 1 100%}}
`;

const EXT = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** Ανάγνωση μιας δημόσιας συνάρτησης της βάσης, χωρίς πελάτη Supabase στη σελίδα. */
async function read<R>(fn: 'zone_search' | 'zone_area', arg: Record<string, string>, signal: AbortSignal): Promise<R[]> {
  if (!SUPABASE_URL) throw new Error('no database');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}?${new URLSearchParams(arg)}`, { signal, headers: { apikey: SUPABASE_ANON_KEY } });
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return await res.json() as R[];
}

const place = (a: ZoneArea): string => a.hint || `Δήμος ${a.municipality}${a.community ? `, κοινότητα ${a.community}` : ''}`;
const range = (a: ZoneArea): string => (a.min_eur === a.max_eur ? feWhole(a.min_eur) : `${feWhole(a.min_eur).replace('€', '')}–${feWhole(a.max_eur)}`);

export function ZoneFinder({ action }: {
  /** Τι γίνεται με την τιμή: σύνδεσμος προς τον υπολογιστή ή συμπλήρωση του πεδίου. */
  action: (eurPerSqm: number) => ReactNode;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [found, setFound] = useState<{ q: string; rows: ZoneArea[] } | null>(null);
  const [area, setArea] = useState<ZoneArea | null>(null);
  const [zones, setZones] = useState<ZonePrice[] | null>(null);
  const [street, setStreet] = useState('');
  const [picked, setPicked] = useState<ZonePrice | null>(null);
  const [failed, setFailed] = useState(false);
  const areaCall = useRef<AbortController | null>(null);

  const q = areaQuery(text);
  useEffect(() => {
    if (!open || !q) return;
    const stop = new AbortController();
    const wait = setTimeout(() => {
      read<ZoneArea>('zone_search', { p_query: q }, stop.signal)
        .then(rows => { setFound({ q, rows }); setFailed(false); }, () => { if (!stop.signal.aborted) setFailed(true); });
    }, 160);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [q, open]);
  useEffect(() => () => areaCall.current?.abort(), []);

  const hits = open && q && found ? found.rows : [];
  const choose = (a: ZoneArea) => {
    setArea(a); setText(a.name); setOpen(false); setZones(null); setPicked(null); setStreet('');
    areaCall.current?.abort();
    const stop = areaCall.current = new AbortController();
    read<ZonePrice>('zone_area', { p_id: String(a.id) }, stop.signal)
      .then(rows => { setZones(rows); setFailed(false); if (rows.length === 1) setPicked(rows[0]); }, () => { if (!stop.signal.aborted) setFailed(true); });
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!hits.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt(i => (i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(hits[Math.min(at, hits.length - 1)]); }
  };

  const many = zones !== null && zones.length > 1;
  const withBounds = many && zones.some(z => z.bounds);
  const onStreet = many ? zonesOnStreet(zones, street) : [];
  const shown = onStreet.length ? onStreet : zones ?? [];
  const nothing = open && !!q && found?.q === q && !found.rows.length;
  const now = Math.min(at, hits.length - 1);

  return (
    <div className="zf">
      <style>{CSS}</style>
      <div className="zf-panel">
        <label htmlFor={`${id}-a`}>Η περιοχή σου</label>
        <div className="zf-box" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
          <input id={`${id}-a`} role="combobox" autoComplete="off" spellCheck={false} placeholder="π.χ. Χαλάνδρι"
            aria-autocomplete="list" aria-expanded={hits.length > 0} aria-controls={`${id}-l`}
            aria-activedescendant={hits.length ? `${id}-o${now}` : undefined}
            value={text} onKeyDown={onKey}
            onChange={e => { setText(e.target.value); setAt(0); setOpen(true); setArea(null); setZones(null); setPicked(null); }} />
          {hits.length > 0 && (
            <ul id={`${id}-l`} role="listbox" aria-label="Περιοχές" className="zf-list">
              {hits.map((a, i) => (
                <li key={a.id} id={`${id}-o${i}`} role="option" aria-selected={i === now}
                  onMouseDown={e => e.preventDefault()} onClick={() => choose(a)}>
                  <span>{a.name}<small>{place(a)}</small></span><b>{range(a)}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div aria-live="polite">
          {failed && <p className="zf-note">Η αναζήτηση δεν απαντά αυτή τη στιγμή. Η τιμή υπάρχει και στον <a href={OBJECTIVE_VALUES} {...EXT} style={{ color: 'var(--accent)' }}>χάρτη του Υπουργείου</a>.</p>}
          {!failed && nothing && <p className="zf-note">Δεν βρέθηκε περιοχή με αυτό το όνομα. Δοκίμασε τον δήμο ή έναν γειτονικό οικισμό.</p>}
        </div>

        {many && (
          <>
            {withBounds && (
              <div style={{ marginTop: T.sp.lg }}>
                <label htmlFor={`${id}-s`}>Ο δρόμος σου</label>
                <input id={`${id}-s`} autoComplete="off" spellCheck={false} placeholder="Προαιρετικό" value={street} onChange={e => setStreet(e.target.value)} />
              </div>
            )}
            <p className="zf-note" aria-live="polite">
              {onStreet.length
                ? (onStreet.length === 1 ? 'Μία ζώνη γράφει αυτόν τον δρόμο στα όριά της.' : `${onStreet.length} ζώνες γράφουν αυτόν τον δρόμο στα όριά τους.`)
                : street.trim().length > 2
                  ? 'Ο δρόμος δεν γράφεται σε κανένα όριο. Συμβαίνει όταν βρίσκεται στο εσωτερικό μιας ζώνης. Δες ποια περικλείεται από δρόμους γύρω σου.'
                  : withBounds ? `Η περιοχή έχει ${zones.length} ζώνες. Διάλεξε τη δική σου από τους δρόμους που την ορίζουν.` : `Η περιοχή έχει ${zones.length} ζώνες. Ο χάρτης του Υπουργείου δείχνει ποια είναι η δική σου.`}
            </p>
            <div className="zf-zones" role="group" aria-label="Ζώνες">
              {shown.map(z => (
                <button key={z.code} type="button" className="zf-zone" aria-pressed={picked?.code === z.code} onClick={() => setPicked(z)}>
                  <span className="zf-top"><span>{`Ζώνη ${z.letter}`}</span><span>{`${feWhole(z.eur_per_sqm)}/τ.μ.`}</span></span>
                  {z.is_linear && <span className="zf-kind">Για ακίνητα πάνω στους δρόμους</span>}
                  {z.bounds && <span className="zf-bounds">{z.bounds}</span>}
                </button>
              ))}
            </div>
          </>
        )}

        {picked && area && (
          <div className="zf-out" aria-live="polite">
            <dl>
              <div><dt>Τιμή ζώνης</dt><dd>{`${feWhole(picked.eur_per_sqm)}/τ.μ.`}</dd></div>
              <div><dt>Κωδικός ζώνης</dt><dd>{picked.code}</dd></div>
            </dl>
            {!many && <p className="zf-note">Όλη η περιοχή έχει μία τιμή.</p>}
            <div className="zf-links">
              {action(picked.eur_per_sqm)}
              <a href={OBJECTIVE_VALUES} {...EXT}>Επιβεβαίωση στον χάρτη<ExternalLink size={15} aria-hidden="true" /></a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
