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
.hc-h1 { margin: 0; font-size: clamp(38px, 3.5vw, 52px); line-height: 1.02; font-weight: 600; letter-spacing: -0.05em; color: var(--text-primary); text-wrap: balance; }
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
${/* ΕΝΑ ΜΠΛΕ ΚΟΥΜΠΙ ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ. Το κουμπί της κεφαλίδας είναι ήσυχο
   περίγραμμα σε κάθε δημόσια σελίδα (.hn-btn, app/globals.css)· το μπλε το
   κρατά μόνο το «Αποθήκευσέ το». */''}
.fl-ask { display: grid; gap: 10px; margin: 0; }
.fl-label { font-size: 17px; line-height: 24px; font-weight: 600; letter-spacing: -0.012em; color: var(--text-primary); }
.fl-box { display: flex; align-items: center; height: 56px; border-radius: 12px; background: var(--bg-base); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 18%, transparent); transition: box-shadow var(--hm-fast) var(--hm-ease); }
:root[data-pub="dark"] .fl-box { background: color-mix(in srgb, var(--text-primary) 4%, transparent); }
.fl-box:focus-within { box-shadow: inset 0 0 0 2px var(--text-primary); }
.fl-input { flex: 1; width: 100%; min-width: 0; height: 100%; padding: 0 8px 0 16px; border: 0; background: transparent; font-family: inherit; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; color: var(--text-primary); outline: none; }
${/* ΜΙΑ ΕΝΔΕΙΞΗ ΕΣΤΙΑΣΗΣ, ΓΥΡΩ ΑΠΟ ΟΛΟ ΤΟ ΠΕΔΙΟ. Ο γενικός κανόνας «input:focus-visible»
   (globals.css) είναι ισχυρότερος από το .fl-input και ζωγράφιζε δεύτερο, μπλε πλαίσιο μόνο
   γύρω από τον αριθμό, πάνω στη μονάδα. Η εστίαση φαίνεται από το .fl-box/.hd-box. */''}
.fl-box .fl-input:focus-visible, .hd-box .hd-input:focus-visible { outline: none; }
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
${/* Οι δύο άλλες πόρτες: ερώτηση και σύνδεσμος στην ίδια γραμμή, μία γραμμή η καθεμία. */''}
.fl-others { list-style: none; margin: 10px 0 0; padding: 10px 0 0; border-top: 1px solid var(--hm-hair); display: flex; flex-wrap: wrap; gap: 0 24px; }
.fl-others li { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0 6px; min-height: 44px; font-size: 14px; line-height: 20px; color: var(--text-secondary); }
@media (max-width: 640px) {
  .fl-card { padding: 16px 16px 16px; border-radius: 16px; }
  .fl-label { font-size: 16px; }
  .fl-go { flex-direction: column; align-items: stretch; text-align: center; gap: 4px; }
  .fl-others { flex-direction: column; }
  .fl-cta { width: 100%; padding: 10px 20px; line-height: 1.3; }
}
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

${/* Οι ετικέτες πηγής του φύλλου του hero και η ετικέτα κεφαλίδας των βημάτων. */''}
.hc-short { display: none; }
.hc-cap { font-size: 11px; line-height: 14px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--text-tertiary); }
.hc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.hc-chip { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: 7px; font-size: 12px; font-weight: 600; white-space: nowrap; color: var(--text-secondary);
  background: color-mix(in srgb, var(--text-primary) 4%, transparent); box-shadow: inset 0 0 0 1px var(--hm-hair); }
.hc-chip-e9 { color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 22%, transparent); }


${/* ── ΕΝΑΣ ΡΥΘΜΟΣ ΓΙΑ ΚΑΘΕ ΕΝΟΤΗΤΑ ───────────────────────────────────────
   Ίδιο κάθετο κενό, ίδια κεφαλίδα: το «πάνω από τον τίτλο» σε μικρά γράμματα,
   ο τίτλος και 40 ως το περιεχόμενο. */''}
.hm-sec { position: relative; padding: var(--hm-sec) 0 0; }
${/* ΟΙ ΥΠΟΛΟΓΙΣΜΟΙ ΧΩΡΙΣ ΕΓΓΡΑΦΗ: τέσσερις ίσες κάρτες σε μία σειρά στον υπολογιστή,
   δύο και δύο στο tablet, μία στήλη στο κινητό. Λεπτό περίγραμμα, καμία απόχρωση:
   το μπλε μένει για το κύριο κουμπί. Η ενέργεια στη βάση, στο ίδιο ύψος σε όλη τη σειρά. */''}
${/* ΤΙΤΛΟΣ ΚΑΙ ΚΕΙΜΕΝΟ ΣΕ ΜΙΑ ΓΡΑΜΜΗ (απόφαση ιδιοκτήτη, 28/12/2026): ίδια γραμμή βάσης,
   ο τίτλος στην αριστερή άκρη των καρτών, το κείμενο στη δεξιά. */''}
.hk-head { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0 clamp(24px, 4vw, 64px); align-items: last baseline; margin: 0 0 28px; }
@media (min-width: 961px) { .hk-head .hm-p { max-width: none; text-align: right; text-wrap: balance; font-size: clamp(15px, 1.3vw, 18px); } }
.hk-head .hm-h2, .hk-head .hm-p { margin: 0; }
.hk-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.hk-grid > li { display: flex; }
.hk-card { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 20px 20px 16px; border-radius: 14px; background: var(--bg-surface); box-shadow: inset 0 0 0 1px var(--hm-hair); text-decoration: none; transition: box-shadow var(--hm-fast) var(--hm-ease); }
:root[data-pub="dark"] .hk-card { background: var(--bg-elevated); }
@media (hover: hover) { .hk-card:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 32%, transparent); } .hk-card:hover .hk-go svg { transform: translateX(3px); } }
.hk-card:focus-visible { outline: 2px solid var(--text-primary); outline-offset: 2px; }
.hk-t { font-size: 17px; line-height: 22px; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); text-wrap: balance; }
.hk-d { font-size: 14px; line-height: 20px; color: var(--text-secondary); text-wrap: pretty; }
.hk-go { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 10px; font-size: 13px; font-weight: 600; color: var(--text-primary); }
.hk-go svg { width: 14px; height: 14px; transition: transform var(--hm-fast) var(--hm-ease); }
.hk-all { margin-top: 12px; }
@media (min-width: 1101px) and (max-width: 1360px) { .hk-t { font-size: 16px; letter-spacing: -0.03em; } }
@media (max-width: 1100px) { .hk-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 960px) { .hk-head { grid-template-columns: minmax(0, 1fr); row-gap: 14px; margin-bottom: 24px; } }
/* Στο κινητό κάθε υπολογισμός είναι μία γραμμή: όνομα και βέλος. Με την περιγραφή
   και το «Υπολόγισε» οι τέσσερις κάρτες έπιαναν πάνω από μισή οθόνη η καθεμία
   σειρά και η αρχική περνούσε το όριο ύψους της (scripts/e2e-landing.mjs). */
@media (max-width: 560px) {
  .hk-grid { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .hk-card { flex-direction: row; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; }
  .hk-d, .hk-go-t { display: none; }
  .hk-go { margin-top: 0; padding-top: 0; }
  .hk-go svg { width: 16px; height: 16px; }
}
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

${/* ── Ο ΛΟΓΙΣΤΗΣ: κείμενο και, δίπλα του, η οθόνη «Λογιστική» της εφαρμογής ως
   πραγματικό στιγμιότυπο σε πλαίσιο τηλεφώνου (app/HomePhones.tsx). */''}
.hm-feat { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: center; }
.hm-feat-shot { display: grid; justify-items: center; }
/* Στο κινητό το τηλέφωνο του λογιστή δείχνει το πάνω μέρος της οθόνης πάνω από
   μια λεπτή γραμμή: ολόκληρο πρόσθετε μία οθόνη ύψος κάτω από τρία τηλέφωνα. */
@media (max-width: 760px) {
  .hm-feat-shot { align-items: start; max-height: 320px; overflow: hidden; border-bottom: 1px solid var(--hm-hair); }
  /* Η σκιά κοβόταν στις άκρες του κουτιού και έγραφε ένα γκρίζο ορθογώνιο. */
  .hm-feat-shot .hp-img, :root[data-pub="dark"] .hm-feat-shot .hp-img { filter: none; }
}

${/* ── ΟΙ ΟΘΟΝΕΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ: ΠΡΑΓΜΑΤΙΚΑ ΣΤΙΓΜΙΟΤΥΠΑ ΣΕ ΠΛΑΙΣΙΟ ΤΗΛΕΦΩΝΟΥ (26/12/2026) ──
   Ως τότε η αρχική ζωγράφιζε την εφαρμογή σε HTML (ένα «παράθυρο» και ένα τηλέφωνο
   με κάρτες). Τώρα δείχνει τις ίδιες τις οθόνες, όπως τις βγάζει ο πάγκος με δείγμα
   δεδομένων (scripts/readme/screens.mjs). Κάθε εικόνα έχει ρητό πλάτος και ύψος,
   φορτώνει όταν πλησιάσει στην οθόνη και υπάρχει σε φωτεινή και σκούρα εκδοχή·
   φαίνεται εκείνη του θέματος της σελίδας. Η σκιά είναι της σελίδας, όχι της εικόνας. */''}
.hp-shot { margin: 0; display: grid; justify-items: center; gap: 20px; }
.hp-img { display: block; width: 278px; max-width: 100%; height: auto; filter: drop-shadow(0 24px 32px color-mix(in srgb, var(--shadow-ink) 16%, transparent)); }
:root[data-pub="dark"] .hp-img { filter: drop-shadow(0 24px 40px color-mix(in srgb, var(--shadow-ink) 60%, transparent)); }
.hp-dark { display: none; }
:root[data-pub="dark"] .hp-light { display: none; }
:root[data-pub="dark"] .hp-dark { display: block; }
.hp-cap { max-width: 278px; text-align: center; }
.hp-cap b { display: block; font-size: 17px; line-height: 24px; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); }
.hp-cap span { display: block; margin-top: 4px; font-size: 14px; line-height: 21px; color: var(--text-secondary); text-wrap: pretty; }
.hp-row { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px clamp(24px, 4vw, 64px); max-width: 1040px; margin-inline: auto; }
.hp-note { margin: 28px 0 0; text-align: center; font-size: 13px; line-height: 20px; color: var(--text-tertiary); }
${/* Στο κινητό οι τρεις οθόνες γίνονται σειρά που κυλά στο πλάι και σταματά σε κάθε
   οθόνη: κάθε μία μένει σε μέγεθος που διαβάζεται και η σελίδα δεν μακραίνει. */''}
@media (max-width: 820px) {
  .hp-row { display: flex; gap: 16px; max-width: none; margin-inline: calc(-1 * var(--pub-gutter)); padding: 0 var(--pub-gutter) 4px; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scroll-padding-inline: var(--pub-gutter); scrollbar-width: none; }
  .hp-row::-webkit-scrollbar { display: none; }
  .hp-row > li { flex: 0 0 min(278px, 78%); scroll-snap-align: start; }
}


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
${/* ΤΟ «ΑΠΟ» ΣΕ ΜΙΑ ΕΥΘΕΙΑ (απόφαση ιδιοκτήτη, 27/12/2026): στην αριστερή ακμή της στήλης
   σε κάθε πακέτο, το ποσό στη δεξιά. Πριν ακολουθούσε το ποσό και στο 4,99€ έμπαινε πιο μέσα. */''}
.hm-plan-amt { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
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
   Εμφανίζεται όταν η κάρτα του hero, που έχει το ίδιο κουμπί, φεύγει από την
   οθόνη. Χρονολόγιο προβολής,
   χωρίς JavaScript. */''}
.hm-sticky { display: none; }
@media (max-width: 640px) {
  .hm-sticky { display: block; position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; padding: 12px var(--hm-gut) calc(12px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--bg-base) 92%, transparent); border-top: 1px solid var(--border-subtle); transform: translateY(110%); }
  .hm-sticky .hm-cta { width: 100%; min-height: 52px; }
  .hm-root footer { padding-bottom: calc(88px + env(safe-area-inset-bottom, 0px)); }
  @supports (animation-timeline: view()) {
    .hm-root { timeline-scope: --hm-stage; }
    .fl-card { view-timeline-name: --hm-stage; }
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
  .hc-hero-in { grid-template-columns: minmax(0, 1fr); }
  ${/* ΤΟ ΚΤΙΡΙΟ ΠΑΝΩ ΑΠΟ ΤΗΝ ΚΑΡΤΑ (απόφαση ιδιοκτήτη, 27/12/2026): το κείμενο διαλύεται
     στο πλέγμα του hero και το σχέδιο μπαίνει ανάμεσα στον υπότιτλο και στην κάρτα. Όλα
     στο κέντρο: μία στήλη με αριστερό κείμενο άφηνε τη δεξιά μισή οθόνη άδεια. */''}
  .hc-copy { display: contents; }
  .hc-copy > .fl-card, .hc-copy > .hm-ctas, .hc-copy > .hm-trust { order: 2; justify-self: center; }
  .hc-copy > .fl-card { width: 100%; }
  .hc-sheet { order: 1; margin: 0; }
  .hc-kicker { justify-content: center; }
  .hc-h1, .hc-lede, .hm-trust { text-align: center; }
  .hc-lede { margin-bottom: 20px; }
  .hc-hero { --grid-fade: 90% 34% at 50% 34%; }
}
${/* Στοιβαγμένο, το σχέδιο θα έπιανε όλο το πλάτος και 800 ύψος: ταβάνι 300. */''}
@media (min-width: 641px) and (max-width: 1100px) { .hc-draw { height: 300px; margin: 0 0 20px; aspect-ratio: auto; display: flex; justify-content: center; } .hc-axo { width: auto; aspect-ratio: 45.68 / 37.37; } }
@media (max-width: 960px) {
  .hm-feat, .hm-price { grid-template-columns: minmax(0, 1fr); }
  .hc-br { display: none; }
}
@media (max-width: 640px) {
  .hc-hero { padding-top: 28px; }
  .hc-kicker { margin-bottom: 18px; font-size: 11px; }
  ${/* Στο μέγεθος αυτό το «Χαρτιά, φόροι και ενοίκια» και το «του ακινήτου σου σε τάξη.»
     χωρούν από μία γραμμή στα 320–640: κανένα «τάξη.» μόνο του, κανένα «του» ή «σε» στο τέλος. */''}
  .hc-h1 { font-size: clamp(24px, 7vw, 42px); }
  .hc-lede { margin: 14px 0 8px; }
  .hm-cta { width: 100%; }
  .hc-draw { height: clamp(176px, 52vw, 260px); aspect-ratio: auto; display: flex; justify-content: center; margin: 0 0 12px; }
  .hc-axo { width: auto; aspect-ratio: 45.68 / 37.37; }
  .hc-long { display: none; } .hc-short { display: inline; }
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
.hd-text .hm-p { margin-bottom: 16px; max-width: 38em; }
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
${/* ── ΣΤΟ ΚΙΝΗΤΟ ΚΑΙ ΣΤΗΝ ΤΑΜΠΛΕΤΑ: ΕΝΑΣ ΑΞΟΝΑΣ, ΤΟ ΚΕΝΤΡΟ (27/12/2026) ─────────
   Στη μία στήλη κάθε κεφαλίδα ενότητας (ετικέτα, τίτλος, παράγραφος, σύνδεσμος) και κάθε
   λεζάντα στέκονται στο κέντρο· ό,τι είναι πίνακας (ετικέτα και ποσό, ερωτήσεις, πακέτα)
   πιάνει όλο το πλάτος, από άκρη σε άκρη. Τίποτα δεν στοιχίζεται μόνο αριστερά.
   ΚΑΘΕ ΤΙΤΛΟΣ ΕΝΟΤΗΤΑΣ ΣΕ ΜΙΑ ΓΡΑΜΜΗ: ως 28 χαρακτήρες (app/homeTitle.test.ts) και
   μέγεθος που ακολουθεί το πλάτος της οθόνης. */''}
@media (max-width: 960px) {
  .hc-head, .hk-head, .hd-text, .hm-proof-text, .hm-feat-text, .hm-price > div:first-child { text-align: center; }
  .hm-sec .hm-h2, .hm-final .hm-h2 { font-size: clamp(21px, 6.7vw, 36px); max-width: none; white-space: nowrap; letter-spacing: -0.045em; line-height: 1.15; }
  .hm-sec .hm-h2 { margin-bottom: 14px; }
  .hm-over { margin-bottom: 10px; }
  .hc-head { margin-bottom: 28px; }
  .hm-p, .hm-fine { margin-inline: auto; text-wrap: balance; }
  .hk-all, .hm-spec-more { display: flex; justify-content: center; }
  .hd-card { justify-self: center; }
  .hd-cta { justify-self: stretch; justify-content: center; }
  .hd-note { text-align: center; text-wrap: balance; }
  .hk-head .hm-h2 { margin-bottom: 0; }
  .hk-head .hm-p { margin-inline: auto; }
  .lp-band-head { text-align: center; }
  .hm-root .lp-faq-more > summary { display: flex; justify-content: center; }
  .hs-flow .hm-step-d { max-width: none; }
}
@media (max-width: 760px) {
  .hs-flow .hm-step-t, .hs-flow .hm-step-d { padding: 0; text-align: center; text-wrap: balance; }
  .hs-flow .hm-step-t { font-size: clamp(17px, 4.7vw, 20px); }
  .hs-flow .hm-step-d { max-width: 28em; justify-self: center; }
}
@media (max-width: 1100px) {
  .fl-label, .fl-note { text-align: center; }
  .fl-go, .fl-others, .fl-others li { justify-content: center; }
}
@media (max-width: 640px) {
  .fl-src { font-size: 12px; }
  .hd-src { text-wrap: balance; }
  .fl-cta-t { white-space: nowrap; }
  .fl-note span { display: inline-block; }
  .fl-others { align-items: center; }
  ${/* ΚΑΘΕ ΥΠΟΤΙΤΛΟΣ ΔΥΟ ΓΡΑΜΜΕΣ (απόφαση ιδιοκτήτη, 27/12/2026): σύντομο κείμενο και
     μέγεθος που ακολουθεί το πλάτος. Το φυλάει το scripts/e2e-landing.mjs. */''}
  .hm-p, .hs-flow .hm-step-d { font-size: clamp(13px, 4vw, 16px); }
  .hc-lede { font-size: clamp(12.5px, 3.9vw, 16px); }
  .hm-fine { font-size: clamp(11.5px, 3.05vw, 14px); }
  ${/* Η πρώτη οθόνη στέκεται στο κέντρο και φαίνονται οι γειτονικές της. */''}
  .hp-row { padding-inline: calc((100vw - min(278px, 78vw)) / 2); }
  .hp-row > li { flex-basis: min(278px, 78vw); scroll-snap-align: center; }
}
${/* Η ετικέτα «Προτείνεται» πέφτει κάτω από το όνομα και ξεκινά στην ίδια ευθεία. */''}
@media (max-width: 440px) { .hm-plan-name .hm-pill { display: block; width: fit-content; margin: 4px 0 0; } }
@media (max-width: 359px) { .hm-root .hm-cta { padding-inline: 12px; font-size: 15px; } }
@media (max-width: 479px) { .hm-spec > div { justify-items: center; text-align: center; } }
`}</style>
  );
}
