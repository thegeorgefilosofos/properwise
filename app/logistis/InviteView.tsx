// ═══════════════════════════════════════════════════════════════════════════
// «Ο ΛΟΓΙΣΤΗΣ ΣΟΥ ΣΕ ΠΡΟΣΚΑΛΕΙ»: Η ΣΕΛΙΔΑ ΠΟΥ ΑΝΟΙΓΕΙ Ο ΠΕΛΑΤΗΣ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο πελάτης φτάνει εδώ από τον σύνδεσμο ή το QR του λογιστή του, συνήθως στο
// κινητό, μέσα από το Viber. Έχει δέκα δευτερόλεπτα και τρεις ερωτήσεις: ποιος
// με καλεί, τι μου κοστίζει, τι θα δει ο λογιστής μου. Η σελίδα απαντά με
// αυτή τη σειρά και δίνει ΕΝΑ κουμπί: την εγγραφή με τον κωδικό του γραφείου.
//
// ΤΙ ΔΕΝ ΙΣΧΥΡΙΖΕΤΑΙ. Το «ο λογιστής σου» γράφεται ΜΟΝΟ όταν ο κωδικός ανήκει
// σε ενεργό μέλος γραφείου με αποδεκτούς όρους (lib/accountant/inviteFirm.ts)·
// αλλιώς η σελίδα είναι ουδέτερη πρόσκληση. Και στις δύο περιπτώσεις λέει ότι
// η πρόσκληση δεν δίνει πρόσβαση σε τίποτα: την πρόσβαση τη δίνει μόνο ο
// ιδιοκτήτης, με τον σύνδεσμο της Λογιστικής του.
//
// ΑΡΙΘΜΟΙ ΚΑΙ ΤΙΜΗ ΑΠΟ ΤΙΣ ΠΗΓΕΣ ΤΟΥΣ: η διάρκεια του συνδέσμου από το
// lib/data/accountantLink.ts, η τιμή από το lib/legal/billingWords.ts, η
// εμπιστοσύνη από το app/trustLine.ts. Κανένα ψηφίο γραμμένο με το χέρι.
//
// ΤΟ ΙΔΙΟ ΚΟΜΜΑΤΙ ΣΤΗ ΣΕΛΙΔΑ /logistes (`InviteHero` με `demo`): εκεί ο
// λογιστής βλέπει τι θα δει ο πελάτης του, με όνομα γραφείου του παραδείγματος,
// χωρίς επικεφαλίδα εγγράφου και χωρίς συνδέσμους.
// ═══════════════════════════════════════════════════════════════════════════
import { Fragment, type ReactNode } from 'react';
import { PRODUCT_NAME } from '@/lib/core/site';
import { TRUST_LINE } from '../trustLine';

/** Τα λόγια της σελίδας· οι αριθμοί και η τιμή μπαίνουν από τον καλούντα. */
export const INVITE_PAGE = {
  overFirm: 'Πρόσκληση από τον λογιστή σου',
  over: 'Πρόσκληση',
  hFirm: 'Ο λογιστής σου σε προσκαλεί',
  h: `Πρόσκληση στο ${PRODUCT_NAME}`,
  from: 'Από',
  fromNote: 'Δεν βλέπει τίποτα δικό σου πριν του δώσεις πρόσβαση.',
  ledeFirm: 'Πέρασε μία φορά ενοίκια και δαπάνες των ακινήτων σου. Ο λογιστής σου τα βλέπει έτοιμα για τη δήλωση, με έναν σύνδεσμο που του δίνεις εσύ, μόνο για ανάγνωση.',
  lede: 'Πέρασε μία φορά ενοίκια και δαπάνες των ακινήτων σου και δώσε στον λογιστή σου έναν σύνδεσμο για να τα δει έτοιμα για τη δήλωση, μόνο για ανάγνωση.',
  login: 'Έχω ήδη λογαριασμό',
  stepsOver: 'Πώς προχωράς',
  guardsOver: 'Τι βλέπει ο λογιστής σου',
  guardsH: 'Μόνο ό,τι του δώσεις, μόνο για ανάγνωση',
  ignore: 'Δεν περίμενες αυτή την πρόσκληση; Αγνόησέ την: κανείς δεν βλέπει τίποτα από αυτήν.',
  ask: 'Για μια ερώτηση πριν από την εγγραφή: ',
} as const;

export interface InviteCopy {
  /** Το όνομα του γραφείου, μόνο όταν επιβεβαιώθηκε· αλλιώς ουδέτερη πρόσκληση. */
  firm: string | null;
  signup: string;
  login: string;
  cta: string;
  /** `OWNER_INVITE_FREE`, ή `null` όταν το δωρεάν πακέτο αποκτήσει τιμή. */
  free: string | null;
}

const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/**
 * Το πάνω μέρος: ποιος καλεί, τι κερδίζεις, το κουμπί. Με `demo` (σελίδα
 * /logistes) χωρίς `<h1>` και χωρίς συνδέσμους: είναι εικόνα της σελίδας.
 */
export function InviteHero({ c, demo = false }: { c: InviteCopy; demo?: boolean }) {
  const P = INVITE_PAGE;
  const H = demo ? 'p' : 'h1';
  const trust = [c.free, ...TRUST_LINE.el].filter(Boolean) as string[];
  return (
    <div className="iv-hero">
      <p className="ac-over">{c.firm ? P.overFirm : P.over}</p>
      <H className="ac-h1 iv-h1">{c.firm ? P.hFirm : P.h}</H>
      {c.firm && (
        <div className="iv-from">
          <span className="iv-from-k">{P.from}</span>
          <span className="iv-from-v">{c.firm}</span>
          <span className="iv-from-n">{P.fromNote}</span>
        </div>
      )}
      <p className="ac-lede">{c.firm ? P.ledeFirm : P.lede}</p>
      <div className="ac-ctas">
        {demo
          ? <span className="ac-cta" aria-hidden="true">{c.cta}{arrow}</span>
          : <a href={c.signup} className="ac-cta">{c.cta}{arrow}</a>}
        {demo
          ? <span className="ac-link" aria-hidden="true">{P.login}</span>
          : <a href={c.login} className="ac-link">{P.login}</a>}
      </div>
      {/* Το κενό ΕΞΩ από το span: μέσα σε inline-block το τελικό κενό χάνεται («TAXISnet.Βάση»). */}
      <p className="ac-trust">{trust.map((t, i) => <Fragment key={t}>{i > 0 ? ' ' : ''}<span>{t}</span></Fragment>)}</p>
    </div>
  );
}

type Row = { t: string; d: string };

/** Η σελίδα ολόκληρη: το πάνω μέρος, τα βήματα, οι εγγυήσεις, τα ψιλά. */
export function InviteView({ c, steps, guards, fine, supportEmail, mail, hyphen }: {
  c: InviteCopy;
  steps: Row[];
  guards: Row[];
  fine: string;
  supportEmail: string;
  mail: ReactNode;
  hyphen: (x: ReactNode) => ReactNode;
}) {
  const P = INVITE_PAGE;
  return (
    <main id="main">{hyphen(<>
      <section className="ac-hero">
        <div className="ac-wrap ac-hero-in iv-top">
          <InviteHero c={c} />
          <div className="ac-card iv-steps">
            <p className="ac-card-h">{P.stepsOver}</p>
            <ol className="iv-ol">
              {steps.map((s, i) => (
                <li key={s.t}><span className="ac-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><h2>{s.t}</h2><p>{s.d}</p></li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="ac-sec">
        <div className="ac-wrap">
          <div className="ac-head">
            <p className="ac-over">{P.guardsOver}</p>
            <h2 className="ac-h2">{P.guardsH}</h2>
          </div>
          <ul className="ac-grid ac-four">
            {guards.map(g => <li key={g.t}><h3>{g.t}</h3><p>{g.d}</p></li>)}
          </ul>
          <p className="ac-fine" style={{ marginTop: 40 }}>{fine}</p>
          <p className="ac-fine">{P.ignore}</p>
          <p className="ac-fine">{P.ask}{mail}{supportEmail ? '.' : ''}</p>
        </div>
      </section>
    </>)}</main>
  );
}

/** Τα λίγα στυλ πάνω από το φύλλο της σελίδας των λογιστών (AccountantsStyles). */
export function InviteStyles() {
  return (
    <style>{`
.iv-top { align-items: start; }
.iv-h1 { font-size: clamp(34px, 4.4vw, 56px); }
.iv-from { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 12px; align-items: baseline; margin: 24px 0 0; padding: 14px 16px; border-radius: 14px;
  background: var(--bg-surface); box-shadow: inset 0 0 0 1px var(--hm-hair); max-width: 34em; }
:root[data-pub="dark"] .iv-from { background: var(--bg-elevated); }
.iv-from-k { font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--text-tertiary); }
.iv-from-v { font-size: 18px; line-height: 1.35; font-weight: 600; letter-spacing: -0.015em; color: var(--text-primary); overflow-wrap: anywhere; min-width: 0; }
.iv-from-n { grid-column: 2; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
.iv-hero .ac-lede { margin-top: 20px; }
.iv-ol { list-style: none; margin: 8px 0 0; padding: 0; display: grid; }
.iv-ol li { display: grid; grid-template-columns: 32px minmax(0, 1fr); column-gap: 12px; row-gap: 4px; padding: 16px 0; border-top: 1px solid var(--hm-hair); min-width: 0; }
.iv-ol li:first-child { border-top: 0; }
.iv-ol .ac-step-n { grid-row: span 2; padding-top: 3px; }
.iv-ol h2 { margin: 0; font-size: 17px; line-height: 1.35; font-weight: 600; letter-spacing: -0.015em; color: var(--text-primary); }
.iv-ol p { margin: 0; font-size: 15px; line-height: 1.55; color: var(--text-secondary); text-wrap: pretty; }
@media (min-width: 1024px) { .iv-steps { margin-top: 30px; } }
`}</style>
  );
}
