// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΣΤΥΛ ΤΗΣ ΑΡΧΙΚΗΣ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το `LandingStyles` μένει για κεφαλίδα και συχνές ερωτήσεις. Εδώ ζουν το
// hero με το αξονομετρικό σχέδιο, το πάνελ της εφαρμογής και οι ενότητες από
// κάτω, για το / και το /en (ένα component, app/HomeLanding.tsx).
//
// ΜΟΝΟ TOKENS. Κάθε χρώμα είναι `var(--…)` ή `color-mix` πάνω σε token, οπότε
// το ίδιο φύλλο δίνει το φωτεινό (προεπιλογή) και το σκούρο της επιλογής του
// επισκέπτη. Και το σχέδιο: το SVG δεν έχει ούτε ένα χρώμα, μόνο κλάσεις
// (app/HomeAxoSvg.ts) και τα `--ax-*` εδώ τις βάφουν.
//
// ΕΝΑΣ ΡΥΘΜΟΣ. Κάθε ενότητα έχει το ίδιο κάθετο κενό (`--hm-sec`), την ίδια
// κεφαλίδα (γραμμή πάνω, τίτλος) και την ίδια κλίμακα: 56/64 ο τίτλος της
// σελίδας, 30–40 οι τίτλοι ενοτήτων, 17–18 το σώμα, 14 τα ψιλά.
//
// ΚΙΝΗΣΗ ΜΟΝΟ ΜΕ transform, opacity ΚΑΙ clip-path. Το σχέδιο «χαράζεται» από
// κάτω προς τα πάνω μία φορά, μόνο στον υπολογιστή· με μειωμένη κίνηση
// (σύστημα ή `data-motion`) είναι στατικό από την αρχή.
//
// Τα σχόλια είναι σχόλια JavaScript μέσα στο template: δεν φτάνουν στο HTML.
// ═══════════════════════════════════════════════════════════════════════════
export function HomeStyles() {
  return (
    <style>{`

${/* ── HERO: ΤΟ ΑΚΡΙΒΕΣ ΣΧΕΔΙΟ ───────────────────────────────────────────
   Δύο στήλες: το κείμενο (~540) και το φύλλο σχεδίου, που ξεχειλώνει προς
   τη δεξιά άκρη της οθόνης ως 120 εικ. Το χαρτί σχεδίου είναι αχνό πλέγμα 24
   εικ. που σβήνει με μάσκα γύρω από το κτίριο. Κάτω από τα 960 μία στήλη.
   Το πλέγμα είναι το κοινό «.po-grid» (app/globals.css, «ΤΟ ΠΛΕΓΜΑ»)· εδώ
   λέγεται μόνο πού κάθεται η μάσκα. */''}
.hc-hero { position: relative; overflow: clip; padding: clamp(40px, 5vw, 72px) 0 clamp(48px, 5vw, 72px); --grid-fade: 56% 78% at 74% 48%; --grid-solid: 30%; }
.hc-hero-in { position: relative; display: grid; grid-template-columns: minmax(0, 640px) minmax(0, 1fr); gap: 0 clamp(24px, 3vw, 48px); align-items: center; }
.hc-copy { position: relative; z-index: 1; }
.hc-kicker { display: flex; align-items: center; gap: 12px; margin: 0 0 28px; font-size: 12px; line-height: 16px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--text-tertiary); }
.hc-h1 { margin: 0; font-size: clamp(38px, 3.75vw, 56px); line-height: 1.02; font-weight: 600; letter-spacing: -0.05em; color: var(--text-primary); text-wrap: balance; }
.hc-lede { margin: 28px 0 32px; font-size: 16px; line-height: 1.6; color: var(--text-secondary); text-wrap: pretty; }
.hm-ctas { display: flex; align-items: center; gap: 14px 20px; flex-wrap: wrap; }
.hm-cta {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 56px; padding: 0 28px;
  border-radius: 999px; background: var(--accent); color: var(--accent-text); text-decoration: none; font-size: 17px; font-weight: 600; letter-spacing: -0.012em;
  transition: transform var(--hm-fast) var(--hm-ease), filter var(--hm-fast) var(--hm-ease);
}
.hm-cta svg { transition: transform var(--hm-fast) var(--hm-ease); }
.hm-cta:active { transform: scale(.98); }
@media (hover: hover) {
  .hm-cta:hover { transform: translateY(-1px); filter: brightness(1.06); }
  .hm-cta:hover svg { transform: translateX(3px); }
}
.hm-cta:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 3px; }
:root[data-pub="dark"] .hm-cta { background: var(--cta-strong); color: var(--cta-strong-text); }
${/* Η ΠΡΩΤΗ ΜΑΤΙΑ (app/HeroFirstLook.tsx, 23/12/2026). Η κάρτα στη θέση του
   κουμπιού: ένα πεδίο, τρεις γραμμές, ένα κουμπί. Ίδια γλώσσα με την κάρτα
   «Δοκίμασε» (.hd-*): λευκό φύλλο πάνω στο χαρτί του πλέγματος, χωρίς χρώμα
   εκτός από το κουμπί. Τα ποσά δεν σπάνε ποτέ (nowrap, tabular). */''}
.fl-card { position: relative; max-width: 560px; padding: 20px 22px 18px; border-radius: 18px; background: var(--bg-surface);
  box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent), 0 16px 32px -12px color-mix(in srgb, var(--shadow-ink) 12%, transparent), 0 48px 96px -32px color-mix(in srgb, var(--shadow-ink) 18%, transparent); }
:root[data-pub="dark"] .fl-card { background: var(--bg-elevated); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent), 0 32px 80px -24px color-mix(in srgb, var(--shadow-ink) 70%, transparent); }
${/* ΕΝΑ ΜΠΛΕ ΚΟΥΜΠΙ ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ. Με την κάρτα στο hero, το κουμπί της
   κεφαλίδας γίνεται ήσυχο περίγραμμα: το μπλε το κρατά μόνο το «Αποθήκευσέ το». */''}
:root .hm-root:has(.fl-card) .hn-btn { background: transparent; color: var(--text-primary); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 24%, transparent); }
@media (hover: hover) { :root .hm-root:has(.fl-card) .hn-btn:hover { filter: none; box-shadow: inset 0 0 0 1px var(--text-primary); } }
.fl-ask { display: grid; gap: 10px; margin: 0; }
.fl-label { font-size: 17px; line-height: 24px; font-weight: 600; letter-spacing: -0.012em; color: var(--text-primary); }
.fl-box { display: flex; align-items: center; height: 56px; border-radius: 12px; background: var(--bg-base); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 18%, transparent); transition: box-shadow var(--hm-fast) var(--hm-ease); }
:root[data-pub="dark"] .fl-box { background: color-mix(in srgb, var(--text-primary) 4%, transparent); }
.fl-box:focus-within { box-shadow: inset 0 0 0 2px var(--text-primary); }
.fl-input { flex: 1; width: 100%; min-width: 0; height: 100%; padding: 0 8px 0 16px; border: 0; background: transparent; font-family: inherit; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; color: var(--text-primary); outline: none; }
.fl-input::placeholder { color: var(--text-tertiary); font-weight: 500; opacity: 1; }
.fl-unit { flex: none; padding-right: 16px; font-size: 14px; color: var(--text-tertiary); white-space: nowrap; }
.fl-rows { margin: 16px 0 0; border-top: 1px solid var(--hm-hair); }
.fl-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; column-gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--hm-hair); }
.fl-row dd { margin: 0; }
.fl-k { grid-column: 1; font-size: 14px; line-height: 20px; font-weight: 600; color: var(--text-secondary); }
.fl-n { grid-column: 2; font-size: 18px; line-height: 22px; font-weight: 600; letter-spacing: -0.012em; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--text-primary); text-align: right; }
.fl-wait { font-size: 14px; font-weight: 500; letter-spacing: 0; color: var(--text-tertiary); }
.fl-src { grid-column: 1 / -1; margin-top: 4px; font-size: 12.5px; line-height: 18px; color: var(--text-tertiary); text-wrap: balance; }
.fl-bar { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; margin: 4px 0 8px; }
.fl-bar i { height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--text-primary) 12%, transparent); transition: background-color var(--hm-fast) var(--hm-ease); }
.fl-bar i[data-done] { background: var(--text-primary); }
.fl-go { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 20px; margin-top: 18px; }
.fl-cta { min-height: 52px; padding: 0 24px; font-size: 16px; }
.fl-cta-t { text-wrap: balance; text-align: center; }
.fl-e9 { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--text-secondary); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--text-secondary) 40%, transparent); text-underline-offset: 3px; white-space: nowrap; }
@media (hover: hover) { .fl-e9:hover { color: var(--text-primary); text-decoration-color: currentColor; } }
.fl-e9:focus-visible { outline: 2px solid var(--text-primary); outline-offset: 3px; border-radius: 4px; }
.fl-note { margin: 6px 0 0; font-size: 12.5px; line-height: 18px; color: var(--text-tertiary); text-wrap: balance; }
@media (max-width: 640px) {
  .fl-card { padding: 16px 16px 16px; border-radius: 16px; }
  .fl-label { font-size: 16px; }
  .fl-go { flex-direction: column; align-items: stretch; text-align: center; gap: 4px; }
  .fl-e9 { justify-content: center; }
  .fl-cta { width: 100%; padding: 10px 20px; line-height: 1.3; }
}
${/* Στο στενό κινητό το «Αποθήκευσέ το…» πιάνει δύο γραμμές· το βέλος έμενε
   μόνο του στη δεξιά άκρη. Χωρίς αυτό το κείμενο στέκεται στο κέντρο. */''}
@media (max-width: 440px) { .fl-cta svg { display: none; } }
.hm-trust { margin: 18px 0 0; font-size: 14px; line-height: 1.6; color: var(--text-tertiary); -webkit-hyphens: none; hyphens: none; }
.hm-trust-line { display: inline-block; white-space: nowrap; }

@media (max-width: 440px) { .hm-trust { font-size: 13px; letter-spacing: -0.005em; } }
@media (max-width: 359px) { .hm-trust-line { white-space: normal; } }

${/* ── ΤΟ ΦΥΛΛΟ: ΕΤΙΚΕΤΑ, ΣΧΕΔΙΟ, ΥΠΟΜΝΗΜΑ ─────────────────────────────── */''}
.hc-sheet { position: relative; margin: 0; min-width: 0; }
.hc-draw { position: relative; aspect-ratio: 45.68 / 37.37; margin: 4px 0 24px; }
@media (min-width: 1100px) { .hc-draw { margin-right: calc(-1 * clamp(0px, calc((100vw - 1240px) / 2 - 24px), 40px)); } }
.hc-axo { display: block; width: 100%; height: 100%; overflow: visible; }
${/* Οι επιφάνειες του σχεδίου: πάνω, μπροστά, πλάι, τζάμι. Στο φωτεινό το πάνω
   είναι το λευκό του χαρτιού και οι κάθετες όψεις λίγο πιο σκούρες· στο σκούρο
   ανάποδα, το πάνω πιάνει το φως. Γραμμή πάντα το κείμενο της σελίδας. */''}
:root, .hc-axo { --ax-ln: var(--text-primary); --ax-t: var(--bg-surface);
  --ax-f: color-mix(in srgb, var(--text-primary) 2%, var(--bg-surface)); --ax-s: color-mix(in srgb, var(--text-primary) 6%, var(--bg-surface));
  --ax-g: color-mix(in srgb, var(--text-primary) 8%, var(--bg-surface)); --ax-gs: color-mix(in srgb, var(--text-primary) 11%, var(--bg-surface)); }
:root[data-pub="dark"], :root[data-pub="dark"] .hc-axo { --ax-t: color-mix(in srgb, var(--text-primary) 9%, var(--bg-base)); --ax-f: color-mix(in srgb, var(--text-primary) 6%, var(--bg-base));
  --ax-s: color-mix(in srgb, var(--text-primary) 3.5%, var(--bg-base)); --ax-g: color-mix(in srgb, var(--text-primary) 2.5%, var(--bg-base)); --ax-gs: color-mix(in srgb, var(--text-primary) 1%, var(--bg-base)); }
.hc-axo path, .hc-axo circle { vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; }
.hc-axo .tp { fill: var(--ax-t); stroke: var(--ax-ln); stroke-width: .8; stroke-opacity: .78; }
.hc-axo .fr { fill: var(--ax-f); stroke: var(--ax-ln); stroke-width: .8; stroke-opacity: .78; }
.hc-axo .sd { fill: var(--ax-s); stroke: var(--ax-ln); stroke-width: .8; stroke-opacity: .78; }
.hc-axo .slab.fr, .hc-axo .slab.sd { stroke-width: .9; stroke-opacity: .9; }
.hc-axo .base { stroke-opacity: .5; }
.hc-axo .gl { fill: var(--ax-g); stroke: var(--ax-ln); stroke-width: .55; stroke-opacity: .55; }
.hc-axo .gl.sdg { fill: var(--ax-gs); }
.hc-axo .door { fill: var(--ax-g); stroke: var(--ax-ln); stroke-width: .6; stroke-opacity: .7; }
.hc-axo .sh { fill: var(--ax-f); stroke: var(--ax-ln); stroke-width: .55; stroke-opacity: .55; }
.hc-axo .hh { fill: none; stroke: var(--ax-ln); stroke-width: .4; stroke-opacity: .32; }
.hc-axo .h { fill: none; stroke: var(--ax-ln); stroke-width: .5; stroke-opacity: .42; }
.hc-axo .d { fill: none; stroke: var(--ax-ln); stroke-width: .6; stroke-opacity: .5; }
.hc-axo .e { fill: none; stroke: var(--ax-ln); stroke-width: .85; stroke-opacity: .85; }
.hc-axo .rl { fill: color-mix(in srgb, var(--ax-t) 55%, transparent); stroke: none; }
.hc-axo .rl.rls { fill: color-mix(in srgb, var(--ax-s) 55%, transparent); }
.hc-axo .nb { stroke-opacity: .38; }
.hc-axo .nb.gl { fill: var(--ax-f); }
.hc-axo .core.fr { fill: var(--ax-g); } .hc-axo .core.sd { fill: var(--ax-gs); }
.hc-axo .col.fr { fill: var(--ax-t); } .hc-axo .col.sd { fill: var(--ax-s); }
.hc-axo .slat { stroke-width: .5; } .hc-axo .slat.tp { fill: var(--ax-t); }
.hc-axo .panel { fill: var(--ax-s); stroke: var(--ax-ln); stroke-width: .6; stroke-opacity: .7; }
.hc-axo .tree { fill: color-mix(in srgb, var(--ax-t) 85%, transparent); stroke: var(--ax-ln); stroke-width: .8; stroke-opacity: .7; }
.hc-axo .shadow { stroke: none; }
.hc-axo .hatchln { stroke: var(--ax-ln); stroke-opacity: .2; stroke-width: .6; }
${/* Η ΧΑΡΑΞΗ: μία φορά, από τη βάση προς την ταράτσα, μόνο στον υπολογιστή. */''}
@keyframes hcDraw { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes hcIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: no-preference) and (min-width: 961px) {
  .hc-axo { animation: hcDraw 1200ms 120ms var(--hm-ease) both; }
}
:root[data-motion="reduce"] .hc-axo { animation: none; }

${/* Οι ετικέτες πηγής και η ετικέτα κεφαλίδας των καρτών του πάνελ. */''}
.hc-short { display: none; }
.hc-cap { font-size: 11px; line-height: 14px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--text-tertiary); }
.hc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.hc-chip { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: 7px; font-size: 12px; font-weight: 600; white-space: nowrap; color: var(--text-secondary);
  background: color-mix(in srgb, var(--text-primary) 4%, transparent); box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hc-chip-e9 { color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 22%, transparent); }

${/* ── ΤΟ ΠΑΝΕΛ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ────────────────────────────────────────────
   Παράθυρο με γραμμή τίτλου, πλαϊνή στήλη και τρεις κάρτες. Μία σκιά που
   πέφτει από πάνω· κανένα χρώμα πέρα από το μπλε του συνδέσμου και της πηγής. */''}
.hc-win { margin: 0; border-radius: 16px; overflow: hidden; background: var(--bg-surface); text-align: left;
  box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent), 0 16px 32px -12px color-mix(in srgb, var(--shadow-ink) 12%, transparent), 0 48px 96px -32px color-mix(in srgb, var(--shadow-ink) 20%, transparent); }
:root[data-pub="dark"] .hc-win { background: var(--bg-elevated); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent), 0 32px 80px -24px color-mix(in srgb, var(--shadow-ink) 70%, transparent); }
.hc-wbar { height: 48px; display: flex; align-items: center; gap: 14px; padding: 0 16px 0 18px; border-bottom: 1px solid var(--hm-hair); font-size: 13px; color: var(--text-tertiary); }
.hc-wmark { color: var(--text-primary); display: flex; }
.hc-crumb { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.hc-crumb b { color: var(--text-primary); font-weight: 600; }
.hc-grow { flex: 1; }
.hc-search { display: flex; align-items: center; gap: 8px; height: 30px; width: 220px; padding: 0 10px; border-radius: 8px; box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hc-search kbd { margin-left: auto; font: 600 11px/1 inherit; font-family: inherit; color: var(--text-tertiary); }
.hc-wbody { display: grid; grid-template-columns: 212px minmax(0, 1fr); }
.hc-wside { padding: 14px 10px 24px; border-right: 1px solid var(--hm-hair); background: color-mix(in srgb, var(--text-primary) 1.5%, transparent); }
.hc-it { display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 10px; border-radius: 8px; font-size: 13.5px; font-weight: 500; color: var(--text-secondary); }
.hc-it svg { color: var(--text-tertiary); }
.hc-it.hc-on { background: color-mix(in srgb, var(--text-primary) 5%, transparent); color: var(--text-primary); font-weight: 600; }
.hc-it.hc-on svg { color: var(--text-primary); }
.hc-sec { margin: 18px 10px 6px; font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-tertiary); }
.hc-pr { display: flex; align-items: center; gap: 10px; height: 32px; padding: 0 10px; font-size: 13px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hc-pr i { width: 6px; height: 6px; border-radius: 2px; flex: none; background: color-mix(in srgb, var(--text-primary) 22%, transparent); }
.hc-pr.hc-on { color: var(--text-primary); font-weight: 600; } .hc-pr.hc-on i { background: var(--text-primary); }
.hc-wmain { padding: 26px 30px 30px; min-width: 0; }
.hc-phead { display: flex; align-items: center; gap: 16px; }
.hc-thumb { width: 52px; height: 52px; flex: none; display: grid; place-items: center; border-radius: 12px; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 4%, transparent); box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hc-ptitle { min-width: 0; }
.hc-ptitle b { display: block; font-size: 21px; line-height: 26px; font-weight: 600; letter-spacing: -0.025em; color: var(--text-primary); }
.hc-ptitle > span { display: block; margin-top: 2px; font-size: 13px; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.hc-tabs { display: flex; gap: 2px; padding: 3px; border-radius: 10px; background: color-mix(in srgb, var(--text-primary) 4.5%, transparent); font-size: 13px; font-weight: 500; color: var(--text-secondary); }
.hc-tabs span { height: 28px; padding: 0 12px; display: grid; place-items: center; border-radius: 7px; white-space: nowrap; }
.hc-tabs span.hc-on { background: var(--bg-surface); color: var(--text-primary); font-weight: 600; box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 8%, transparent); }
:root[data-pub="dark"] .hc-tabs span.hc-on { background: color-mix(in srgb, var(--text-primary) 10%, var(--bg-elevated)); }
.hc-kgrid { margin-top: 24px; display: grid; grid-template-columns: 1.3fr 1.1fr 1fr; gap: 14px; }
.hc-k { min-width: 0; border-radius: 12px; padding: 18px 20px 20px; box-shadow: inset 0 0 0 1px var(--hm-hair); }
:root[data-pub="dark"] .hc-k { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 13%, transparent); }
.hc-cap-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.hc-how { position: relative; display: inline-flex; align-items: center; min-height: 44px; margin: -15px 0; text-transform: none; letter-spacing: 0; font-size: 12.5px; font-weight: 600; color: var(--accent); text-decoration: none; white-space: nowrap; }
.hc-how:hover { text-decoration: underline; text-underline-offset: 3px; }
.hc-kn { margin-top: 10px; font-size: 34px; line-height: 40px; font-weight: 600; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; color: var(--text-primary); white-space: nowrap; }
.hc-kn small { margin-left: 6px; font-size: 14px; font-weight: 500; letter-spacing: 0; color: var(--text-tertiary); }
.hc-ks { margin-top: 4px; font-size: 13px; line-height: 18px; color: var(--text-secondary); font-variant-numeric: tabular-nums; }
.hc-lines { margin-top: 16px; border-top: 1px solid var(--hm-hair); }
.hc-lines div { display: flex; justify-content: space-between; gap: 8px; min-height: 32px; align-items: center; font-size: 13px; color: var(--text-secondary); border-bottom: 1px solid var(--hm-hair); font-variant-numeric: tabular-nums; }
.hc-lines div:last-child { border-bottom: 0; color: var(--text-primary); font-weight: 600; }
.hc-lines b { font-weight: inherit; color: inherit; white-space: nowrap; }
.hc-due { display: inline-flex; align-items: center; gap: 6px; margin-top: 12px; height: 24px; padding: 0 9px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 5%, transparent); }
.hc-due i { width: 6px; height: 6px; border-radius: 50%; background: var(--warning); }
.hc-dl { margin-top: 16px; border-top: 1px solid var(--hm-hair); }
.hc-dl div { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 4px; min-height: 32px; align-items: center; font-size: 13px; color: var(--text-secondary); border-bottom: 1px solid var(--hm-hair); font-variant-numeric: tabular-nums; }
.hc-dl div:last-child { border-bottom: 0; }
.hc-dl span:first-child { color: var(--text-tertiary); }
.hc-dl div { padding: 7px 0; }
${/* Ο τίτλος της προθεσμίας αναδιπλώνεται κάτω από τον εαυτό του, δίπλα στην
   ημερομηνία: με αποσιωπητικά έχανε τη δόση στα 1280 και στα 320. */''}
.hc-dl div { grid-template-columns: 84px minmax(0, 1fr); align-items: baseline; }
.hc-bars { margin-top: 20px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 5px; align-items: end; }
.hc-bars span { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 11px; color: var(--text-tertiary); }
${/* Οι μήνες που εισπράχθηκαν μέσα στη χρήση: το μπλε σε χαμηλή αδιαφάνεια. Ο
   Δεκέμβριος, που εισπράχθηκε τον Ιανουάριο, γεμάτος ουδέτερος τόνος (όχι
   διαγράμμιση), ίδιος με το τετράγωνο του υπομνήματος. Στο σκούρο πιο φωτεινά. */''}
.hc-bars i { display: block; width: 100%; border-radius: 3px; background: color-mix(in srgb, var(--accent) 36%, transparent); }
:root[data-pub="dark"] .hc-bars i { background: color-mix(in srgb, var(--accent) 62%, transparent); }
.hc-bars .hc-out i, .hc-legendk i { background: color-mix(in srgb, var(--text-primary) 40%, transparent); }
:root[data-pub="dark"] :is(.hc-bars .hc-out i, .hc-legendk i) { background: color-mix(in srgb, var(--text-primary) 58%, transparent); }
.hc-legendk { margin-top: 14px; display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.hc-legendk i { width: 8px; height: 8px; border-radius: 2px; }

${/* ── ΕΝΑΣ ΡΥΘΜΟΣ ΓΙΑ ΚΑΘΕ ΕΝΟΤΗΤΑ ───────────────────────────────────────
   Ίδιο κάθετο κενό, ίδια κεφαλίδα: το «πάνω από τον τίτλο» σε μικρά γράμματα,
   ο τίτλος και 40 ως το περιεχόμενο. */''}
.hm-sec { position: relative; padding: var(--hm-sec) 0 0; }
.hc-panel-sec { padding-top: clamp(24px, 3vw, 40px); }
.hc-head { margin: 0 0 40px; }
.hc-head .hm-h2 { margin: 0; }
.hm-over { margin: 0 0 14px; font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--text-tertiary); }
.hm-h2 { font-size: clamp(30px, 3vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; margin: 0 0 20px; color: var(--text-primary); text-wrap: balance; }
.hm-p { font-size: clamp(16px, 1.3vw, 18px); line-height: 1.6; color: var(--text-secondary); margin: 0 0 16px; max-width: 32em; text-wrap: pretty; }
.hm-link { color: var(--accent); font-weight: 600; text-decoration: none; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
.hm-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.hm-link svg { transition: transform var(--hm-fast) var(--hm-ease); }
@media (hover: hover) { .hm-link:hover svg { transform: translateX(3px); } }
.hm-fine { font-size: 14px; line-height: 1.6; color: var(--text-tertiary); margin: 16px 0 0; }
.hm-pill { display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: .02em; vertical-align: 2px; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 7%, transparent); }
.hm-pill-on { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }

${/* ── ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ: ΜΙΑ ΛΩΡΙΔΑ ΧΑΡΤΙΟΥ ΣΧΕΔΙΟΥ, ΤΡΙΑ ΚΑΔΡΑ (app/HomeSteps.tsx) ──
   Το χαρτί είναι ΕΝΑ, κάτω από τα τρία κάδρα (::before της λίστας), με το
   πλέγμα του hero: το ίδιο ακίνητο περνά από αριστερά προς τα δεξιά. Μέσα
   κομμάτια της εφαρμογής, με τα tokens της· κανένα χρώμα πέρα από το κείμενο.
   ΧΩΡΙΣ ΡΑΦΗ ανάμεσα στα κάδρα: το πλάτος της στήλης δεν είναι πολλαπλάσιο
   του κελιού (24), οπότε μια γραμμή εκεί έπεφτε δίπλα σε γραμμή του πλέγματος
   και διαβαζόταν διπλή.
   ΜΙΑ ΣΤΗΛΗ ΣΤΟΙΧΙΣΗΣ ΑΝΑ ΚΑΔΡΟ. Αριθμός, μικρογραφία, τίτλος και λεζάντα
   ξεκινούν στο ίδιο x: ένα κελί μέσα από την άκρη του κάδρου. Στον υπολογιστή
   οι τρεις μικρογραφίες έχουν ΙΔΙΟ πάνω και κάτω όριο (ύψος έντεκα κελιά) και
   ίσο κενό από πάνω και από κάτω (δύο κελιά): το Ε9 απλώνεται από άκρη σε
   άκρη, ο ΕΝΦΙΑ και το email έχουν το σύνολο και το κουμπί στη βάση. Κάτω από
   τα 1100 κάθε βήμα παίρνει δικό του κάδρο, που αγκαλιάζει τη μικρογραφία
   με ένα κελί γύρω της. */''}
.hm-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; }
.hm-step-t { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); text-wrap: balance; }
.hm-step-d { margin: 0; font-size: 16px; line-height: 1.55; color: var(--text-secondary); max-width: 30em; text-wrap: pretty; }
.hs-flow { position: relative; gap: 0; }
.hs-flow::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 360px; border-radius: 20px; pointer-events: none;
  background-color: color-mix(in srgb, var(--text-primary) 2%, transparent);
  background-image: var(--grid-paper); background-size: var(--grid-cell) var(--grid-cell); background-position: -1px -1px;
  box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hs-flow > li { position: relative; display: grid; align-content: start; min-width: 0; }
.hs-flow .hm-step-t, .hs-flow .hm-step-d { padding: 0 24px; }
${/* Ο τίτλος ξεκινά στο x της μικρογραφίας και μπορεί να φτάσει ως την άκρη του
   κάδρου: στα 1280 ο τρίτος χρειάζεται τα 24 της δεξιάς εσοχής για μία γραμμή. */''}
.hs-flow .hm-step-t { margin-top: 24px; padding-right: 0; }
.hs-flow .hm-step-d { margin-top: 8px; }
.hs-stage { position: relative; height: 360px; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: 24px minmax(0, 1fr); padding: 24px 24px 48px; min-width: 0; }
.hs-fig { align-self: start; font-size: 11px; line-height: 16px; letter-spacing: .08em; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.hs-stage > :not(.hs-fig) { width: 100%; height: 100%; min-width: 0; }
.hs-card { position: relative; border-radius: 12px; background: var(--bg-surface); text-align: left;
  box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent), 0 12px 24px -12px color-mix(in srgb, var(--shadow-ink) 14%, transparent); }
:root[data-pub="dark"] .hs-card { background: var(--bg-elevated); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent), 0 16px 32px -16px color-mix(in srgb, var(--shadow-ink) 70%, transparent); }
${/* 1. Το Ε9: φύλλο εντύπου (γωνίες χαρτιού, στήλες του Πίνακα 1) και από κάτω το
   ακίνητο. Το βέλος παίρνει ό,τι ύψος μένει, ώστε η στοίβα να πιάνει το ύψος των άλλων. */''}
.hs-e9 { display: flex; flex-direction: column; container-type: inline-size; }
.hs-doc { padding: 12px 16px; border-radius: 4px; background: var(--bg-surface); box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent); text-align: left; }
:root[data-pub="dark"] .hs-doc { background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-base)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent); }
.hs-doc-h { padding-bottom: 8px; margin-bottom: 8px; border-bottom: 1px solid var(--hm-hair); font-size: 11px; line-height: 16px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-tertiary); }
.hs-doc-g { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto auto; gap: 4px 12px; align-items: baseline; }
.hs-doc-k { font-size: 11px; line-height: 16px; color: var(--text-tertiary); white-space: nowrap; }
.hs-doc-v { font-size: 12px; line-height: 16px; font-weight: 500; color: var(--text-primary); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: clip; }
.hs-down { flex: 1; display: flex; flex-direction: column; align-items: center; min-height: 32px; padding: 8px 0 4px; color: var(--text-tertiary); }
${/* Το βέλος είναι η άκρη μιας γραμμής από το έντυπο ως το ακίνητο, όχι σύμβολο στο κενό. */''}
.hs-down::before { content: ''; flex: 1; width: 1px; background: var(--hm-rule); }
.hs-prop { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
.hs-thumb { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 8px; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 4%, transparent); box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hs-prop-t { min-width: 0; display: grid; }
.hs-prop-t b { font-size: 14px; line-height: 20px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hs-prop-t span { font-size: 12px; line-height: 16px; color: var(--text-tertiary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.hs-tag { margin-left: auto; flex: none; display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border-radius: 6px; font-size: 11px; font-weight: 600; white-space: nowrap; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
${/* Η ετικέτα «Νέο ακίνητο» μόνο όπου χωρά δίπλα στο ολόκληρο όνομα: σε στενή
   κάρτα (1024, 1280, 320–400) έκοβε το «Παγκράτι» σε αποσιωπητικά. */''}
@container (max-width: 352px) { .hs-tag { display: none; } }
${/* 2. Ο ΕΝΦΙΑ: πρώτα η ανάλυση με τις ετικέτες του υπολογιστή, στη βάση το σύνολο. */''}
.hs-enfia { display: flex; flex-direction: column; padding: 16px; }
.hs-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 24px; }
.hs-ledger { margin: 8px 0 0; }
.hs-ledger > div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; min-height: 24px; padding-top: 4px; }
.hs-ledger dt { min-width: 0; font-size: 12px; line-height: 16px; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hs-ledger dd { margin: 0; flex: none; font-size: 12px; line-height: 16px; font-weight: 500; color: var(--text-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.hs-op { margin-right: 8px; color: var(--text-tertiary); }
.hs-n { margin-top: auto; padding-top: 8px; border-top: 1px solid var(--text-primary); font-size: 30px; line-height: 34px; font-weight: 600; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; color: var(--text-primary); white-space: nowrap; }
${/* 3. Το email: αποστολέας, θέμα, ετικέτα, μία γραμμή και στη βάση το κουμπί, σε μελάνι. */''}
.hs-mail { display: flex; flex-direction: column; overflow: hidden; }
.hs-from { display: flex; align-items: center; gap: 8px; height: 40px; flex: none; padding: 0 16px; border-bottom: 1px solid var(--hm-hair); font-size: 12px; color: var(--text-tertiary); }
.hs-from b { font-weight: 600; letter-spacing: .02em; color: var(--text-primary); }
.hs-mark { display: flex; color: var(--text-primary); }
.hs-subj { padding: 12px 16px 0; font-size: 14px; line-height: 20px; font-weight: 600; color: var(--text-primary); }
.hs-body { display: flex; flex-direction: column; align-items: flex-start; padding: 8px 16px 16px; }
${/* Η υποσημείωση του πραγματικού email κάθεται στην κοινή κάτω ακμή. */''}
.hs-foot { margin-top: auto; padding: 12px 16px; border-top: 1px solid var(--hm-hair); font-size: 11px; line-height: 16px; color: var(--text-tertiary); }
.hs-eyebrow { font-size: 11px; line-height: 16px; font-weight: 600; letter-spacing: .09em; text-transform: uppercase; color: var(--text-tertiary); }
.hs-line { align-self: stretch; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin: 8px 0 16px; padding: 8px 0; border-top: 1px solid var(--hm-hair); border-bottom: 1px solid var(--hm-hair); }
.hs-line-t, .hs-line-a { display: grid; gap: 2px; min-width: 0; }
.hs-line-t b, .hs-line-a b { font-size: 13px; line-height: 18px; font-weight: 600; color: var(--text-primary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.hs-line-t b { overflow: hidden; text-overflow: ellipsis; }
.hs-line-t span { font-size: 12px; line-height: 16px; color: var(--text-tertiary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.hs-line-a { text-align: right; flex: none; }
.hs-line-a u { font-size: 12px; line-height: 16px; font-weight: 600; color: var(--text-primary); text-underline-offset: 2px; }
.hs-btn { display: inline-flex; align-items: center; height: 32px; padding: 0 16px; border-radius: 999px; font-size: 12px; font-weight: 600; background: var(--text-primary); color: var(--bg-base); }
${/* ΩΣ ΤΑ 1100: κάθε βήμα σε δική του γραμμή, κάδρο αριστερά και κείμενο δεξιά.
   Το κάδρο αγκαλιάζει τη μικρογραφία: ένα κελί γύρω της, ο αριθμός στο πρώτο. */''}
@media (max-width: 1100px) {
  .hs-flow { grid-template-columns: minmax(0, 1fr); row-gap: 24px; }
  .hs-flow::before { display: none; }
  .hs-flow > li { grid-template-columns: minmax(0, 368px) minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 48px; align-items: end; }
  .hs-flow > li .hs-stage { grid-row: 1 / 3; }
  .hs-flow .hm-step-t { align-self: end; margin-top: 0; }
  .hs-flow .hm-step-d { align-self: start; }
  .hs-flow .hm-step-t, .hs-flow .hm-step-d { padding: 0; }
  .hs-stage { height: auto; grid-template-rows: 24px auto; padding: 24px; border-radius: 16px;
    background-color: color-mix(in srgb, var(--text-primary) 2%, transparent);
    background-image: var(--grid-paper); background-size: var(--grid-cell) var(--grid-cell); background-position: -1px -1px;
    box-shadow: inset 0 0 0 1px var(--hm-hair); }
  .hs-stage > :not(.hs-fig) { height: auto; }
  .hs-down { flex: none; min-height: 40px; }
  .hs-n { margin-top: 12px; }
}
@media (max-width: 760px) {
  .hs-flow { row-gap: 40px; }
  .hs-flow > li { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; }
  .hs-flow > li .hs-stage { grid-row: auto; }
  .hs-flow .hm-step-t, .hs-flow .hm-step-d { padding: 0 24px; }
  .hs-flow .hm-step-t { margin-top: 16px; }
}
${/* Στα 320–400 το Ε9 χωρά ολόκληρο: μισό κελί γύρω από τη μικρογραφία, ίδια
   εσοχή στη λεζάντα, χωρίς την ετικέτα «Νέο ακίνητο», ώστε το όνομα να μη κόβεται. */''}
@media (max-width: 400px) {
  .hs-stage { padding: 12px 12px 12px; grid-template-rows: 32px auto; }
  .hs-fig { align-self: center; }
  .hs-flow .hm-step-t, .hs-flow .hm-step-d { padding: 0 12px; }
  .hs-doc { padding: 12px; }
  .hs-doc-g { column-gap: 8px; }
}

${/* ── ΚΑΝΟΝΕΣ ΚΑΙ ΑΣΦΑΛΕΙΑ: κείμενο αριστερά, προδιαγραφή δεξιά ──────────
   Η προδιαγραφή είναι λίστα ορισμών: ετικέτα σε σταθερή στήλη, γεγονός δίπλα,
   λεπτή γραμμή ανάμεσα, μελάνι πάνω από την πρώτη. Χωρίς εικονίδια, χωρίς κάρτες.
   ΚΟΙΝΗ ΓΡΑΜΜΗ ΠΑΝΩ: η γραμμή μελανιού κατεβαίνει όσο απέχει η κορυφή των
   κεφαλαίων του τίτλου από το κουτί του (0,187 του μεγέθους του, Inter με
   διάστιχο 1,1). Κάθε σύνδεσμος κάτω από το μπλοκ του. */''}
.hm-proof { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); grid-template-areas: "text spec" ". more2"; gap: 0 clamp(48px, 6vw, 96px); align-items: start; padding-top: 28px; border-top: 1px solid var(--hm-rule); }
.hm-proof-text { grid-area: text; }
.hm-proof .hm-p { margin-bottom: 0; }
.hm-proof-more { margin-top: 8px; }
.hm-spec { grid-area: spec; margin: calc(clamp(30px, 3vw, 40px) * .187) 0 0; border-top: 1px solid var(--text-primary); }
.hm-spec > div { display: grid; grid-template-columns: 148px minmax(0, 1fr); gap: 4px 24px; align-items: baseline; padding: 14px 0; border-bottom: 1px solid var(--hm-hair); }
.hm-spec dt { font-size: 14px; line-height: 22px; color: var(--text-tertiary); }
.hm-spec dd { margin: 0; font-size: 16px; line-height: 22px; font-weight: 500; color: var(--text-primary); text-wrap: balance; }
.hm-spec-more { grid-area: more2; margin-top: 16px; }
@media (max-width: 960px) {
  .hm-proof { grid-template-columns: minmax(0, 1fr); grid-template-areas: "text" "spec" "more2"; }
  .hm-spec { margin-top: 32px; }
  .hm-spec-more { margin-top: 8px; }
}
@media (max-width: 479px) { .hm-spec > div { grid-template-columns: minmax(0, 1fr); } }

${/* ── Ο ΛΟΓΙΣΤΗΣ: κείμενο και τηλέφωνο πάνω σε φύλλο με το ίδιο χαρτί σχεδίου
   του hero. Το φύλλο κόβει το τηλέφωνο αμέσως κάτω από το κουμπί και τη σημείωσή
   του: το ύψος είναι κλάσμα του πλάτους του τηλεφώνου (--hm-w), οπότε δεν μένει
   άδειο κάτω μισό σε κανένα πλάτος. */''}
.hm-feat { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: center; }
.hm-plate { position: relative; display: grid; justify-items: center; align-items: start; height: calc(clamp(28px, 2.6vw, 36px) + var(--hm-w) * var(--hm-crop)); padding-top: clamp(28px, 2.6vw, 36px); border-radius: 24px; overflow: clip;
  background-color: color-mix(in srgb, var(--text-primary) 2%, transparent);
  background-image: var(--grid-paper); background-size: var(--grid-cell) var(--grid-cell); background-position: -1px -1px;
  box-shadow: inset 0 0 0 1px var(--hm-hair);
  -webkit-mask-image: linear-gradient(180deg, black calc(100% - 20px), transparent); mask-image: linear-gradient(180deg, black calc(100% - 20px), transparent); }
.hm-plate::before { content: ''; position: absolute; inset: 0; background: radial-gradient(70% 60% at 50% 40%, transparent 40%, var(--bg-base) 100%); pointer-events: none; }
.hm-plate > * { position: relative; }

${/* ── ΤΟ ΤΗΛΕΦΩΝΟ ───────────────────────────────────────────────────────
   Αναλογίες iPhone (1 : 2,06), πλαίσιο 3 %, μία σκιά από φως από πάνω. */''}
.hm-phone-wrap { margin: 0; position: relative; display: grid; place-items: center; }
.hm-phone { position: relative; width: var(--hm-w); aspect-ratio: 1 / 2.06; }
.hm-phone-body { position: absolute; inset: 0; border-radius: calc(var(--hm-w) * .17); padding: calc(var(--hm-w) * .032); background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink));
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent), 0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent), 0 32px 64px -24px color-mix(in srgb, var(--shadow-ink) 34%, transparent); }
:root[data-pub="dark"] .hm-phone-body { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--text-primary) 30%, transparent), 0 0 0 1px color-mix(in srgb, var(--text-primary) 20%, transparent), 0 32px 64px -24px color-mix(in srgb, var(--shadow-ink) 60%, transparent); }
.hm-screen { position: relative; height: 100%; border-radius: calc(var(--hm-w) * .14); overflow: hidden; background: var(--bg-base); color: var(--text-primary); display: flex; flex-direction: column; font-size: 13px; line-height: 1.35; text-align: left; letter-spacing: 0; zoom: .84; }
.hm-status { position: absolute; top: 14px; left: 26px; right: 22px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 700; letter-spacing: -0.01em; color: var(--text-primary); z-index: 3; font-variant-numeric: tabular-nums; }
.hm-status-r { display: inline-flex; align-items: flex-end; gap: 2px; }
.hm-status-r i { display: block; width: 3px; border-radius: 1px; background: currentColor; }
.hm-status-r i:nth-child(1) { height: 5px; } .hm-status-r i:nth-child(2) { height: 7px; } .hm-status-r i:nth-child(3) { height: 9px; }
.hm-status-r b { display: block; width: 20px; height: 10px; margin-left: 5px; border-radius: 3px; border: 1px solid color-mix(in srgb, currentColor 45%, transparent); padding: 1.5px; background: currentColor; background-clip: content-box; }
.hm-island { position: absolute; top: 11px; left: 50%; width: 28%; height: 24px; transform: translateX(-50%); border-radius: 999px; background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink)); z-index: 3; }
.hm-appbar { padding: 46px 18px 10px; background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle); }
.hm-appbar-t { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
.hm-appbar-s { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
.hm-sc-body { flex: 1; display: flex; flex-direction: column; gap: 9px; padding: 12px 12px 0; overflow: hidden; }
.hm-card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 11px 12px; box-shadow: var(--elev-1); }
.hm-row { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
.hm-row b { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-row-line { border-top: 1px solid var(--border-subtle); }
.hm-grow { flex: 1; min-width: 0; white-space: normal; overflow-wrap: break-word; }
.hm-muted { color: var(--text-tertiary); }
.hm-note { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 11px; color: var(--text-tertiary); text-align: center; }
.hm-btn { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 38px; border-radius: 999px; background: var(--accent); color: var(--accent-text); font-weight: 700; font-size: 13px; }

${/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ─────────────────────────────────────────────── */''}
.hm-price { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px clamp(48px, 6vw, 96px); align-items: center; }
${/* ΟΙ ΓΡΑΜΜΕΣ ΤΩΝ ΠΑΚΕΤΩΝ ΣΕ ΕΝΑ ΠΛΕΓΜΑ (subgrid): οι υπότιτλοι ξεκινούν στο ίδιο
   x και τα ποσά έχουν μία δεξιά ακμή, με σταθερή θέση για το «/μήνα». */''}
.hm-plans { display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; column-gap: 24px; border-bottom: 1px solid var(--border-subtle); }
.hm-plan { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: baseline; gap: 4px 24px; padding: 20px 12px; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-primary); }
.hm-plan-name { font-size: 17px; font-weight: 600; letter-spacing: -0.015em; }
.hm-plan-tag { font-size: 15px; color: var(--text-tertiary); text-wrap: balance; }
${/* Η ΤΙΜΗ ΣΕ ΔΥΟ ΣΤΗΛΕΣ: ποσό δεξιά, μονάδα σε σταθερό πλάτος. Το ποσό και η μονάδα
   μοιράζονται τη γραμμή βάσης, ώστε το «Δωρεάν» να κάθεται όπως το «4,99€». */''}
.hm-plan-price { display: grid; grid-template-columns: minmax(max-content, 1fr) 2.7em; align-items: baseline; justify-self: stretch; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-plan-amt { text-align: right; }
.hm-plan-from { font-size: 14px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0; }
.hm-plan-unit { text-align: left; padding-left: 4px; font-size: 14px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0; }
${/* Η ΜΠΑΡΑ ΜΕΣΑ ΣΤΗ ΓΡΑΜΜΗ: κάθε γραμμή έχει εσοχή 12, οπότε η μπάρα και η απόχρωση
   μένουν μέσα στο κουτί της χωρίς αρνητικό περιθώριο. */''}
.hm-plan-on { position: relative; background: color-mix(in srgb, var(--accent) 6%, transparent); box-shadow: inset 2px 0 0 var(--accent); }
:root[data-pub="dark"] .hm-plan-on { background: color-mix(in srgb, var(--accent) 11%, transparent); }
@media (hover: hover) { .hm-plan:hover .hm-plan-name { text-decoration: underline; text-underline-offset: 4px; } }
${/* ΟΝΟΜΑ ΠΑΝΩ ΑΠΟ ΤΗΝ ΠΕΡΙΓΡΑΦΗ όπου η στήλη των τιμών είναι στενή για τρεις
   στήλες: στο κινητό και δίπλα στο κείμενο σε κάθε πλάτος υπολογιστή (με το
   φαρδύτερο κενό του 10/12/2026 οι περιγραφές έσπαγαν και στα 1440). Αλλιώς οι περιγραφές
   έσπαγαν σε τρεις και τέσσερις σειρές και κάθε γραμμή είχε άλλο ύψος. Η τιμή
   κάθεται στη γραμμή βάσης του ονόματος, η περιγραφή πιάνει όλο το πλάτος. */''}
@media (max-width: 760px), (min-width: 961px) {
  .hm-plans { grid-template-columns: minmax(0, 1fr) max-content; }
  .hm-plan-name { grid-row: 1; grid-column: 1; }
  .hm-plan-price { grid-row: 1; grid-column: 2; align-self: baseline; }
  .hm-plan-tag { grid-row: 2; grid-column: 1 / -1; }
}
@media (max-width: 760px) { .hm-plans, .hm-plan { column-gap: 16px; } .hm-plan-name { white-space: nowrap; } }
${/* Στα 320–380 όνομα και τιμή μικραίνουν ώστε το «Ιδιοκτήτης με Νόα» να μένει μία γραμμή. */''}
${/* ΤΟ «ΑΠΟ» ΘΕΛΕΙ ΧΩΡΟ (A4): ως 440 η ετικέτα «Προτείνεται» πέφτει κάτω από το όνομα
   αντί να πατά πάνω στην τιμή· ως 380 το «από» και η μονάδα στενεύουν (e2e:landing). */''}
@media (max-width: 440px) { .hm-plan-name { white-space: normal; min-width: 0; } }
@media (max-width: 380px) { .hm-plan-name { white-space: normal; font-size: 16px; } .hm-plan-price { font-size: 18px; grid-template-columns: minmax(max-content, 1fr) 2.4em; } .hm-plan-from { font-size: 12px; } .hm-plans, .hm-plan { column-gap: 10px; } }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────── */''}
${/* Στο κέντρο, ως 720: στα 1440 το κείμενο αριστερά άφηνε κενά τα τρία πέμπτα. */''}
.hm-final { position: relative; margin-top: var(--hm-sec); padding: var(--hm-sec) 0; border-top: 1px solid var(--hm-rule); }
.hm-final-in { max-width: 720px; margin: 0 auto; text-align: center; }
.hm-final .hm-h2 { max-width: 22ch; margin-inline: auto; font-size: clamp(32px, 3.4vw, 48px); letter-spacing: -0.05em; line-height: 1.06; }
.hm-final .hm-p { margin: 0 auto 32px; }
.hm-final .hm-ctas { justify-content: center; }

${/* ── ΚΟΛΛΗΜΕΝΟ ΚΟΥΜΠΙ ΣΤΟ ΚΙΝΗΤΟ ─────────────────────────────────────────
   Εμφανίζεται όταν το σχέδιο του hero έχει φύγει από την οθόνη και κρύβεται
   όσο φαίνεται το κλείσιμο, που έχει το ίδιο κουμπί. Δύο χρονολόγια προβολής,
   χωρίς JavaScript. */''}
.hm-sticky { display: none; }
@media (max-width: 640px) {
  .hm-sticky { display: block; position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; padding: 12px var(--hm-gut) calc(12px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--bg-base) 92%, transparent); border-top: 1px solid var(--border-subtle); transform: translateY(110%); }
  .hm-sticky .hm-cta { width: 100%; min-height: 52px; }
  .hm-root footer { padding-bottom: calc(88px + env(safe-area-inset-bottom, 0px)); }
  @supports (animation-timeline: view()) {
    .hm-root { timeline-scope: --hm-stage; }
    .hc-sheet { view-timeline-name: --hm-stage; }
    ${/* Μένει ως το τέλος: το κλείσιμο δεν έχει πια δικό του κουμπί εγγραφής. */''}
    .hm-sticky { animation: hmSticky linear both; animation-timeline: --hm-stage; animation-range: exit 60% exit 100%; }
  }
}
@keyframes hmSticky { from { transform: translateY(110%); } to { transform: none; } }

${/* ── ΑΠΟΚΑΛΥΨΗ ΣΤΗΝ ΚΥΛΙΣΗ: μόνο μετατόπιση, τίποτα από μηδενική αδιαφάνεια,
   με χρονολόγιο προβολής (χωρίς JavaScript). */''}
@keyframes hmReveal { from { transform: translate3d(0, 16px, 0); } to { transform: none; } }
.hm-root .lp-reveal { animation-name: hmReveal; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .hm-feat-text > *, .hm-final-in > *, .hm-steps > li, .hm-plan, .hm-spec > div {
      animation: hmReveal linear both; animation-timeline: view(); animation-range: entry 0% cover 22%;
    }
    .hm-steps > li:nth-child(2), .hm-spec > div:nth-child(2) { animation-range: entry 4% cover 26%; }
    .hm-steps > li:nth-child(3), .hm-spec > div:nth-child(n+3) { animation-range: entry 8% cover 30%; }
  }
}
:root[data-motion="reduce"] :is(.lp-reveal, .hm-feat-text > *, .hm-final-in > *, .hm-steps > li, .hm-plan, .hm-spec > div) { animation: none; }

${/* ── ΠΛΑΤΗ ────────────────────────────────────────────────────────────── */''}
${/* Κοψίματα του υπότιτλου: στον υπολογιστή μόνο ανάμεσα στις προτάσεις, στο
   κινητό και πριν από το «και». */''}
.hc-br-m { display: none; }
@media (max-width: 640px) { .hc-br-m { display: inline; } .hc-lede { font-size: 15px; } }
@media (min-width: 961px) {
  .hc-br { display: block; }
  ${/* Στον υπολογιστή ο τίτλος είναι ακριβώς δύο γραμμές, όπως τον έσπασε ο ιδιοκτήτης. */''}
  .hc-h1 { white-space: nowrap; }
}
${/* ΩΣ ΤΑ 1100 ΤΟ HERO ΣΤΟΙΒΑΖΕΤΑΙ ΚΑΙ ΤΟ ΠΑΝΕΛ ΧΑΝΕΙ ΤΗΝ ΠΛΑΪΝΗ ΣΤΗΛΗ. Στα 1024 το
   φύλλο δίπλα στο κείμενο είχε 260 εικονοστοιχεία: η ημερομηνία περνούσε την
   ακμή, η ετικέτα έσπαγε και οι ετικέτες πηγής στοιβάζονταν. Το πάνελ έκοβε
   κείμενο με αποσιωπητικά· χωρίς την πλαϊνή στήλη οι κάρτες πάνε 2+1. */''}
@media (max-width: 1100px) {
  .hc-search { display: none; }
  .hc-tabs span:nth-child(n+3) { display: none; }
  .hc-hero-in { grid-template-columns: minmax(0, 1fr); }
  .hc-sheet { margin-top: 40px; }
  .hc-hero { --grid-fade: 80% 40% at 50% 70%; }
  .hc-wbody { grid-template-columns: minmax(0, 1fr); }
  .hc-wside { display: none; }
  .hc-kgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hc-kgrid > :last-child { grid-column: 1 / -1; }
}
${/* Στοιβαγμένο, το σχέδιο θα έπιανε όλο το πλάτος και 800 ύψος: ταβάνι 360. */''}
@media (min-width: 641px) and (max-width: 1100px) { .hc-draw { height: 360px; aspect-ratio: auto; display: flex; justify-content: center; } .hc-axo { width: auto; aspect-ratio: 45.68 / 37.37; } }
@media (max-width: 960px) {
  .hm-feat, .hm-price { grid-template-columns: minmax(0, 1fr); }
  .hc-br { display: none; }
}
@media (max-width: 640px) {
  .hc-hero { padding-top: 28px; }
  .hc-kicker { margin-bottom: 18px; font-size: 11px; }
  ${/* Στο μέγεθος αυτό το «Καλύτερες αποφάσεις» και το «για κάθε ακίνητο.» χωρούν
     από μία γραμμή στα 320–640: κανένα «ακίνητο.» μόνο του, κανένα «για» ή «κάθε» στο τέλος. */''}
  .hc-h1 { font-size: clamp(28px, 8.6vw, 42px); }
  .hc-lede { margin: 18px 0 26px; }
  .hm-cta { width: 100%; }
  .hc-sheet { margin-top: 32px; }
  .hc-draw { margin: 8px -6px 0; }
  .hc-long { display: none; } .hc-short { display: inline; }
  .hc-wbar { height: 44px; padding: 0 14px; }
  .hc-wmain { padding: 18px 16px 18px; }
  .hc-tabs { display: none; }
  .hc-thumb { width: 44px; height: 44px; border-radius: 10px; }
  .hc-ptitle b { font-size: 17px; line-height: 22px; }
  .hc-ptitle > span { font-size: 12px; }
  .hc-kgrid { grid-template-columns: minmax(0, 1fr); margin-top: 18px; gap: 10px; }
  .hc-kn { font-size: 30px; line-height: 34px; }
  .hm-plate { --hm-w: 256px; --hm-crop: 1.26; border-radius: 20px; }
  .hm-screen { zoom: .86; }
}
${/* ── Ο ΖΩΝΤΑΝΟΣ ΥΠΟΛΟΓΙΣΜΟΣ: ΔΙΚΗ ΤΟΥ ΕΝΟΤΗΤΑ, ΚΑΤΩ ΑΠΟ ΤΟ ΠΑΝΕΛ (κύμα 2) ─────
   Δύο στήλες: ο τίτλος με μία γραμμή και το κουμπί, δίπλα η κάρτα. Κάτω από
   τα 960 μία στήλη. Η κάρτα έχει το σχήμα του πάνελ (.hc-win) και μόνο μεγέθη
   που ήδη έχει η σελίδα (12 · 14 · 16 · 17 · 30 · 34). Η εστίαση και οι
   γραμμές είναι στο χρώμα του κειμένου· μπλε μόνο το κουμπί. Στο στενό οι
   τρεις τιμές γίνονται γραμμές (ερώτημα δοχείου πλάτους, όχι «size»: βλ.
   scripts/e2e-landing.mjs). */''}
.hd-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 520px); grid-template-rows: 1fr auto auto 1fr; grid-template-areas: ". card" "text card" "cta card" ". card"; gap: 0 clamp(32px, 6vw, 96px); align-items: start; }
.hd-text { grid-area: text; } .hd-card { grid-area: card; } .hd-cta { grid-area: cta; align-self: start; }
.hd-text .hm-p { margin-bottom: 16px; }
.hd-card { position: relative; min-width: 0; padding: 16px 20px 18px; border-radius: 16px; background: var(--bg-surface); container-type: inline-size;
  box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent), 0 16px 32px -12px color-mix(in srgb, var(--shadow-ink) 12%, transparent), 0 48px 96px -32px color-mix(in srgb, var(--shadow-ink) 20%, transparent); }
:root[data-pub="dark"] .hd-card { background: var(--bg-elevated); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent), 0 32px 80px -24px color-mix(in srgb, var(--shadow-ink) 70%, transparent); }
@media (max-width: 960px) { .hd-grid { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; grid-template-areas: "text" "card" "cta"; row-gap: 24px; } .hd-card { width: 100%; max-width: 560px; } }
@media (max-width: 640px) { .hd-card { padding: 14px 16px 16px; } }
.hd-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; margin-bottom: 8px; }
.hd-title { margin: 0; font-size: 16px; line-height: 22px; font-weight: 600; letter-spacing: -0.01em; color: var(--text-primary); }
.hd-badge, .hd-reset { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border-radius: 7px; font-size: 12px; font-weight: 600; white-space: nowrap; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 5%, transparent); }
.hd-reset { position: relative; border: 0; font-family: inherit; cursor: pointer; }
.hd-reset::after { content: ''; position: absolute; inset: -10px -4px; }
@media (hover: hover) { .hd-reset:hover { color: var(--text-primary); background: color-mix(in srgb, var(--text-primary) 9%, transparent); } }
.hd-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; }
.hd-field { display: grid; gap: 6px; min-width: 0; }
.hd-label { font-size: 12px; line-height: 16px; font-weight: 600; color: var(--text-tertiary); white-space: nowrap; }
.hd-box { display: flex; align-items: center; height: 48px; border-radius: 10px; background: var(--bg-base); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 16%, transparent); transition: box-shadow var(--hm-fast) var(--hm-ease); }
:root[data-pub="dark"] .hd-box { background: color-mix(in srgb, var(--text-primary) 4%, transparent); }
.hd-box:focus-within { box-shadow: inset 0 0 0 2px var(--text-primary); }
.hd-input { flex: 1; width: 100%; min-width: 0; height: 100%; padding: 0 4px 0 12px; border: 0; background: transparent; font-family: inherit; font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; color: var(--text-primary); outline: none; }
.hd-unit { flex: none; padding-right: 10px; font-size: 12px; color: var(--text-tertiary); white-space: nowrap; }
.hd-rows { margin-top: 14px; border-top: 1px solid var(--hm-hair); }
.hd-row { display: grid; grid-template-columns: minmax(0, 1fr) auto 16px; align-items: baseline; column-gap: 12px; min-height: 60px; padding: 10px 0; border-bottom: 1px solid var(--hm-hair); color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
.hd-row:focus-visible { outline: 2px solid var(--text-primary); outline-offset: 2px; border-radius: 6px; }
.hd-k { grid-column: 1; font-size: 14px; line-height: 20px; font-weight: 600; color: var(--text-primary); }
.hd-src { grid-column: 1 / 3; margin-top: 2px; font-size: 12px; line-height: 16px; color: var(--text-tertiary); text-wrap: pretty; }
.hd-nb, .hd-n { white-space: nowrap; font-variant-numeric: tabular-nums; }
.hd-n { grid-column: 2; font-size: 17px; line-height: 20px; font-weight: 600; letter-spacing: -0.01em; color: var(--text-primary); }
.hd-go { grid-column: 3; grid-row: 1 / 3; align-self: center; color: var(--text-tertiary); transition: transform var(--hm-fast) var(--hm-ease); }
@media (hover: hover) { .hd-row:hover .hd-k { text-decoration: underline; text-underline-offset: 3px; } .hd-row:hover .hd-go { transform: translateX(2px); color: var(--text-primary); } }
.hd-net { border-bottom: 0; padding-bottom: 0; }
.hd-net .hd-n { grid-column: 1 / 3; grid-row: 3; min-height: 40px; margin-top: 6px; font-size: 34px; line-height: 40px; letter-spacing: -0.04em; }
.hd-net .hd-go { grid-row: 1 / 4; }
.hd-note { margin: 10px 0 0; font-size: 12px; line-height: 16px; color: var(--text-tertiary); text-wrap: pretty; }
@container (max-width: 400px) {
  .hd-fields { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .hd-field { grid-template-columns: minmax(0, 1fr) 156px; align-items: center; gap: 12px; }
  .hd-label { font-size: 14px; font-weight: 500; color: var(--text-secondary); }
  .hd-net .hd-n { font-size: 30px; line-height: 34px; }
}
`}</style>
  );
}
