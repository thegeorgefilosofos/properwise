// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΣΤΥΛ ΤΗΣ ΝΕΑΣ ΑΡΧΙΚΗΣ (06/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το `LandingStyles` μένει για κεφαλίδα, συχνές ερωτήσεις, ζώνη μετρήσεων και
// την αγγλική αρχική. Εδώ ζει ό,τι είναι καινούργιο: hero με τηλέφωνο σε βάθος,
// τέσσερις ενότητες με οθόνη, το «μόνο εδώ» και η τιμή με μια ματιά.
//
// ΜΟΝΟ TOKENS. Κάθε χρώμα είναι `var(--…)` ή `color-mix` πάνω σε token, οπότε
// το ίδιο φύλλο δίνει το φωτεινό (προεπιλογή) και το σκούρο της επιλογής του
// επισκέπτη. Το πλαίσιο του τηλεφώνου είναι σκούρο και στα δύο: βγαίνει από το
// `--brand-ink`, που το φωτεινό θέμα δεν αλλάζει.
//
// ΚΙΝΗΣΗ ΜΟΝΟ ΜΕ transform ΚΑΙ opacity. Με μειωμένη κίνηση (σύστημα ή
// `data-motion`) σβήνουν η είσοδος και η αιώρηση και η κλίση μένει στατική.
//
// Τα σχόλια είναι σχόλια JavaScript μέσα στο template: δεν φτάνουν στο HTML.
// ═══════════════════════════════════════════════════════════════════════════
export function HomeStyles() {
  return (
    <style>{`
:root { --hm-l: 1; --hm-ease: cubic-bezier(.16, 1, .3, 1); --hm-fast: 200ms; --hm-mid: 600ms; --hm-slow: 900ms; --hm-w: 296px; --hm-step: 64px; }
.hm-root a { -webkit-tap-highlight-color: transparent; }

${/* ── HERO ─────────────────────────────────────────────────────────── */''}
.hm-hero { position: relative; overflow: clip; padding: clamp(32px, 5vw, 72px) 0 clamp(48px, 7vw, 96px); background: linear-gradient(180deg, var(--bg-surface), var(--bg-base)); }
.hm-hero-in { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, .88fr); gap: 0 clamp(24px, 4vw, 64px); align-items: center; }
.hm-kicker { display: flex; width: fit-content; align-items: center; gap: 8px; margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--text-secondary); }
.hm-h1 { font-size: clamp(38px, 3.75vw, 54px); font-weight: 600; letter-spacing: -0.046em; line-height: 1.02; margin: 0 0 20px; color: var(--text-primary); text-wrap: balance; }
.hm-h1 span { display: block; }
.hm-h1 .hm-h1-accent { color: var(--accent); }
.hm-lede { font-size: clamp(16px, 1.55vw, 19px); line-height: 1.55; color: var(--text-secondary); margin: 0 0 28px; max-width: 34em; text-wrap: pretty; }
.hm-lede b { color: var(--text-primary); font-weight: 600; }
.hm-ctas { display: flex; align-items: center; gap: 14px 20px; flex-wrap: wrap; }
.hm-cta {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 56px; padding: 0 30px;
  border-radius: 999px; background: var(--accent); color: var(--accent-text); text-decoration: none; font-size: 17px; font-weight: 700; letter-spacing: -0.01em;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow-ink) 16%, transparent), 0 8px 20px -10px color-mix(in srgb, var(--shadow-ink) 30%, transparent);
  transition: transform var(--hm-fast) var(--hm-ease), box-shadow var(--hm-fast) var(--hm-ease), filter var(--hm-fast) var(--hm-ease);
}
.hm-cta svg { transition: transform var(--hm-fast) var(--hm-ease); }
.hm-cta:active { transform: translateY(0) scale(.98); }
.hm-aud-opt input:active + span { transform: scale(.97); }
@media (hover: hover) {
  .hm-cta:hover { transform: translateY(-1px); filter: brightness(1.06); }
  .hm-cta:hover svg { transform: translateX(3px); }
}
.hm-cta:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 3px; }
.hm-cta-note { font-size: 14px; color: var(--text-tertiary); font-weight: 500; }
.hm-trust { margin: 24px 0 0; font-size: 14px; line-height: 1.5; color: var(--text-tertiary); }
.hm-link { color: var(--accent); font-weight: 600; text-decoration: none; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
.hm-link:hover { text-decoration: underline; text-underline-offset: 4px; }

.hm-steps { list-style: none; margin: 32px 0 0; width: 100%; padding: 0; display: grid; gap: 8px; counter-reset: hm; max-width: 480px; }
.hm-steps li { position: relative; display: grid; grid-template-columns: 24px minmax(0, 1fr); column-gap: 16px; padding: 16px 0; border-top: 1px solid var(--border-subtle); counter-increment: hm; transition: opacity var(--hm-mid) var(--hm-ease); }
.hm-steps li::before { content: counter(hm); grid-row: span 2; align-self: start; font-size: 14px; font-weight: 600; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.hm-steps b { display: block; font-size: 14px; font-weight: 700; color: var(--text-primary); letter-spacing: -0.01em; line-height: 1.3; }
.hm-steps span { display: block; font-size: 13px; color: var(--text-tertiary); line-height: 1.4; margin-top: 3px; }

${/* ── ΤΟ ΤΗΛΕΦΩΝΟ ─────────────────────────────────────────────────────
   Τρία στρώματα σε preserve-3d: η «ακμή» λίγο πίσω (δίνει πάχος όταν γέρνει),
   το σώμα με την οθόνη και τα πλωτά δελτία μπροστά σε διαφορετικό βάθος. Η
   κλίση είναι στατική και οι --hm-px/--hm-py/--hm-sy του HomeDepth την κουνούν λίγο. */''}
.hm-stage { position: relative; display: grid; place-items: center; min-height: clamp(540px, 46vw, 640px); }
.hm-phone-wrap { margin: 0; position: relative; display: grid; place-items: center; }
.hm-phone-bob { animation: hmIn var(--hm-slow) 320ms var(--hm-ease) both; }
${/* Αναλογίες iPhone (71,6 × 147,6 mm): πλάτος προς ύψος 1 : 2,06, πλαίσιο 3%,
   ακτίνη οθόνης 14% του πλάτους. Μία σκιά, όπως πέφτει από φως πάνω από τη
   συσκευή και μία λεπτή ακμή για το μέταλλο. Καμία κλίση, καμία αντανάκλαση. */''}
.hm-phone { --hm-w: 296px; position: relative; width: var(--hm-w); aspect-ratio: 1 / 2.06; }
.hm-phone-md .hm-phone { --hm-w: 280px; }
.hm-phone-md .hm-screen { zoom: .94; }
.hm-phone-body {
  position: absolute; inset: 0; border-radius: calc(var(--hm-w) * .17); padding: calc(var(--hm-w) * .032); background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink));
  box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent),
    0 32px 64px -24px color-mix(in srgb, var(--shadow-ink) 34%, transparent);
}
.hm-screen { position: relative; height: 100%; border-radius: calc(var(--hm-w) * .14); overflow: hidden; background: var(--bg-base); color: var(--text-primary); display: flex; flex-direction: column; font-size: 13px; line-height: 1.35; text-align: left; letter-spacing: 0; }
.hm-island { position: absolute; top: 11px; left: 50%; width: 28%; height: 24px; transform: translateX(-50%); border-radius: 999px; background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink)); z-index: 3; }

${/* ── Η ΟΘΟΝΗ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ─────────────────────────────────────────── */''}
.hm-appbar { padding: 46px 18px 10px; background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle); }
.hm-appbar-t { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
.hm-appbar-s { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
.hm-sc-body { flex: 1; display: flex; flex-direction: column; gap: 9px; padding: 12px 12px 0; overflow: hidden; }
.hm-card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 11px 12px; box-shadow: var(--elev-1); }
.hm-card-soft { background: color-mix(in srgb, var(--warning) 9%, var(--bg-surface)); border-color: color-mix(in srgb, var(--warning) 24%, transparent); }
.hm-card-ok { background: color-mix(in srgb, var(--positive) 9%, var(--bg-surface)); border-color: color-mix(in srgb, var(--positive) 24%, transparent); font-weight: 600; }
.hm-banner { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 11%, var(--bg-surface)); border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent); font-size: 12px; line-height: 1.35; color: var(--text-secondary); }
.hm-banner b { color: var(--text-primary); font-weight: 700; }
.hm-banner-ico { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: var(--accent); color: var(--accent-text); flex-shrink: 0; }
.hm-prop-name { font-weight: 700; font-size: 14px; letter-spacing: -0.015em; }
.hm-muted { color: var(--text-tertiary); }
.hm-chips { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0 4px; }
.hm-chip { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; background: var(--bg-elevated); color: var(--text-secondary); }
.hm-row { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
.hm-row b { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-row b.hm-wrap { white-space: normal; }
.hm-doc { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 7px; background: var(--bg-elevated); color: var(--text-secondary); flex-shrink: 0; }
.hm-row > span:first-child:not(.hm-tick):not(.hm-dot):not(.hm-doc) { flex: 1; }
.hm-row-line { border-top: 1px solid var(--border-subtle); }
.hm-grow { flex: 1; min-width: 0; white-space: normal; overflow-wrap: break-word; }
.hm-wrap { white-space: normal; font-weight: 600; }
.hm-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.hm-dot-warn { background: var(--warning); }
.hm-dot-accent { background: var(--accent); }
.hm-label { font-size: 11px; font-weight: 700; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: .04em; margin: 4px 2px -2px; }
.hm-hero-num { text-align: left; }
.hm-screen small { font-size: 12px; }
.hm-big { font-size: 28px; font-weight: 700; letter-spacing: -0.035em; margin: 2px 0 2px; font-variant-numeric: tabular-nums; }
.hm-note { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 11px; color: var(--text-tertiary); text-align: center; }
.hm-btn { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 38px; border-radius: 999px; background: var(--accent); color: var(--accent-text); font-weight: 700; font-size: 13px; }
.hm-acts { display: flex; gap: 6px; margin-top: 4px; }
.hm-act { flex: 1; text-align: center; font-size: 12px; font-weight: 700; padding: 6px 0; border-radius: 999px; background: var(--bg-elevated); color: var(--text-secondary); }
.hm-act-on { background: var(--accent); color: var(--accent-text); }
.hm-tabs { display: grid; grid-template-columns: repeat(4, 1fr); padding: 8px 6px 18px; background: var(--bg-surface); border-top: 1px solid var(--border-subtle); margin-top: auto; }
.hm-tab { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 11px; font-weight: 600; color: var(--text-tertiary); }
.hm-tab-on { color: var(--accent); }

${/* ── ΟΙ ΤΕΣΣΕΡΙΣ ΕΝΟΤΗΤΕΣ ──────────────────────────────────────────────
   Κείμενο και οθόνη πάνω σε μια απαλή «πλάκα» με το χρώμα της ενότητας. Η
   πλάκα αλλάζει τόνο ανά ενότητα (μπλε, πράσινο, ινδικό, χρυσό) από τα tokens
   σήματος· η σελίδα κρατά ρυθμό χωρίς νέα χρώματα. */''}
.hm-sec { position: relative; padding: clamp(40px, 5vw, 72px) 0; }
.hm-feat { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 72px); align-items: center; }
.hm-feat-flip .hm-feat-text { order: 2; }
.hm-plate {
  position: relative; display: grid; justify-items: center; align-items: start; height: clamp(440px, 40vw, 520px); padding-top: clamp(40px, 4vw, 56px);
  border-radius: 28px; overflow: clip; background: var(--bg-surface); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 7%, transparent);
}
.hm-plate .hm-phone-bob { animation: none; }
${/* Η πλάκα κόβει το τηλέφωνο στο κάτω άκρο επίτηδες· η μπάρα καρτελών, που θα
   έμενε μισή, δεν αποδίδεται εκεί, ώστε το κόψιμο να πέφτει σε άδεια οθόνη. */''}
.hm-plate .hm-tabs { display: none; }
.hm-over { margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--text-tertiary); }
.hm-soon { font-style: normal; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; color: var(--warning); background: color-mix(in srgb, var(--warning) 14%, transparent); }
.hm-h2 { font-size: clamp(28px, 3.2vw, 40px); font-weight: 600; letter-spacing: -0.04em; line-height: 1.08; margin: 0 0 24px; color: var(--text-primary); text-wrap: balance; }
.hm-p { font-size: clamp(16px, 1.4vw, 18px); line-height: 1.6; color: var(--text-secondary); margin: 0 0 18px; max-width: 32em; text-wrap: pretty; }
.hm-list { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 10px; }
.hm-list li { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; line-height: 1.45; color: var(--text-primary); }
.hm-list li > span:first-child { margin-top: 2px; }

${/* ── ΜΟΝΟ ΕΔΩ ─────────────────────────────────────────────────────── */''}

${/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ────────────────────────────────────────────── */''}
.hm-price { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: clamp(24px, 4vw, 56px); align-items: center; }
.hm-fine { font-size: 14px; line-height: 1.6; color: var(--text-tertiary); margin: 16px 0 0; }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────── */''}
.hm-final { position: relative; padding: clamp(56px, 8vw, 112px) 0; border-top: 1px solid var(--border-subtle); }
.hm-final .hm-h2 { max-width: 760px; }
.hm-final > div { position: relative; }

${/* ── Ο ΕΠΙΛΟΓΕΑΣ ΑΝΑΓΝΩΣΤΗ ───────────────────────────────────────────
   Τρία κουμπιά επιλογής σε σχήμα χαπιού. Η εκδοχή που φαίνεται βγαίνει από το
   :has(:checked) του hero, χωρίς JavaScript. Ο προεπιλεγμένος είναι ο
   ιδιοκτήτης· χωρίς υποστήριξη :has φαίνεται μόνο αυτός (.hm-for κρυφό). */''}
.hm-aud { display: inline-flex; gap: 4px; padding: 4px; margin: 0 0 24px; border: 1px solid var(--border-subtle); border-radius: 999px; background: color-mix(in srgb, var(--bg-surface) 80%, transparent); box-shadow: var(--elev-1); }
.hm-aud-opt { position: relative; }
.hm-aud-opt input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.hm-aud-opt span { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--text-secondary); transition: background var(--hm-fast) var(--hm-ease), color var(--hm-fast) var(--hm-ease), transform var(--hm-fast) var(--hm-ease); }
.hm-aud-opt input:checked + span { background: var(--text-primary); color: var(--bg-surface); }
.hm-aud-opt input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (hover: hover) { .hm-aud-opt:hover input:not(:checked) + span { color: var(--text-primary); background: var(--bg-hover); } }
.hm-for { display: none; }
.hm-for-owner { display: block; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-owner, .hm-hero:has(#hm-aud-manager:checked) .hm-for-owner { display: none; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-tenant, .hm-hero:has(#hm-aud-manager:checked) .hm-for-manager { display: block; }
.hm-stage > .hm-for { animation: hmSwap var(--hm-mid) var(--hm-ease); }
@keyframes hmSwap { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.hm-brand { display: grid; gap: 4px; }
.hm-brand-logo { display: grid; place-items: center; height: 56px; border-radius: 12px; border: 1px dashed var(--border-strong); font-weight: 700; color: var(--text-secondary); }

${/* ── Η ΣΤΟΙΒΑ ΣΕ ΒΑΘΟΣ (το περιεχόμενο κάθε επιπέδου κάθεται στο κάτω μέρος του,
   εκεί που μένει ορατό όταν το επόμενο επίπεδο ανεβαίνει από πάνω του) ──────────────────────────────────────────────────
   Ισομετρική προβολή (rotateX 58°, rotateZ −40°). Κάθε επίπεδο ανεβαίνει κατά
   --hm-i βήματα· το βήμα μεγαλώνει όσο η στοίβα απέχει από το κέντρο της
   οθόνης (--hm-open, από το HomeDepth) και κλείνει όταν φτάσει. Χωρίς
   JavaScript ή με μειωμένη κίνηση: δεμένη, βήμα 40. */''}
.hm-stack-wrap { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: clamp(32px, 5vw, 64px); align-items: center; }
.hm-stack-stage { position: relative; height: clamp(420px, 44vw, 540px); display: grid; place-items: center; perspective: 1800px; }
.hm-stack {
  position: relative; width: min(400px, 84%); aspect-ratio: 16 / 9; transform-style: preserve-3d;
  transform: rotateX(56deg) rotateZ(calc(-38deg + (1 - var(--hm-p, 1)) * 14deg)) translate3d(8%, 18%, -40px);
  transition: transform var(--hm-slow) var(--hm-ease);
}
.hm-stack-floor { position: absolute; left: 50%; top: 62%; width: 64%; height: 96px; margin-left: -32%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--shadow-ink) 26%, transparent), transparent); filter: blur(10px); opacity: calc(.35 + var(--hm-p, 1) * .65); transform: scale(calc(.7 + var(--hm-p, 1) * .3)); transition: opacity var(--hm-slow) var(--hm-ease), transform var(--hm-slow) var(--hm-ease); }
.hm-layer {
  --hm-l: clamp(0, calc(var(--hm-p, 1) * 4.2 - var(--hm-i)), 1);
  position: absolute; inset: 0; display: grid; align-content: end; gap: 8px; padding: 16px; border-radius: 16px;
  background: linear-gradient(135deg, var(--bg-elevated), var(--bg-surface) 60%);
  color: var(--text-primary); font-size: 13px;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--bg-surface) 70%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent),
    -2px 3px 0 color-mix(in srgb, var(--text-primary) 5%, transparent),
    -20px 28px 48px -16px color-mix(in srgb, var(--shadow-ink) 24%, transparent);
  transform: translateZ(calc(var(--hm-i) * 64px + (1 - var(--hm-l)) * 220px));
  opacity: calc(.15 + var(--hm-l) * .85);
  transition: transform var(--hm-slow) var(--hm-ease), opacity var(--hm-mid) var(--hm-ease);
}
.hm-layer-h { display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 700; font-size: 14px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-layer .hm-muted { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-layer-h svg { color: var(--text-tertiary); flex-shrink: 0; }
.hm-layer-lines { display: grid; gap: 8px; }
${/* Το βήμα της λίστας που αντιστοιχεί στο επίπεδο που μόλις κάθισε φωτίζεται·
   όσα δεν έχουν έρθει ακόμη μένουν πίσω. Χωρίς JavaScript δεν υπάρχει
   data-step και η λίστα μένει ουδέτερη. */''}
[data-step] .hm-steps li { opacity: .5; }
[data-step="0"] .hm-steps li:nth-child(-n+1), [data-step="1"] .hm-steps li:nth-child(-n+2),
[data-step="2"] .hm-steps li:nth-child(-n+3), [data-step="3"] .hm-steps li { opacity: 1; }
[data-step="0"] .hm-steps li:nth-child(1)::before, [data-step="1"] .hm-steps li:nth-child(2)::before,
[data-step="2"] .hm-steps li:nth-child(3)::before, [data-step="3"] .hm-steps li:nth-child(4)::before { color: var(--accent); }
.hm-layer-lines i { display: block; height: 8px; border-radius: 4px; background: var(--bg-elevated); }

${/* ── ΑΥΤΟΜΑΤΙΣΜΟΙ ───────────────────────────────────────────────────── */''}
@media (max-width: 960px) {
  .hm-stack-wrap { grid-template-columns: minmax(0, 1fr); }
  .hm-stack-wrap { gap: 0; }
  .hm-stack-wrap > div:first-child { display: contents; }
  .hm-stack-stage { order: 1; }
  .hm-stack-wrap .hm-steps { order: 2; }
}
@media (max-width: 640px) {
  .hm-stack-stage { height: 320px; }
  .hm-layer { padding: 12px; }
  .hm-layer > :not(.hm-layer-h) { display: none; }
  .hm-stack { width: 62%; }
  .hm-aud-opt span { padding: 0 12px; font-size: 14px; }
}


${/* ── ΓΡΑΜΜΕΣ ΑΝΤΙ ΓΙΑ ΚΑΡΤΕΣ (v4) ─────────────────────────────────────
   Αυτοματισμοί, «χτισμένο για» και πακέτα διαβάζονται ως πίνακας: όνομα,
   περιγραφή και, μόνο όπου είναι γεγονός, η κατάσταση σε απλό κείμενο.
   Λεπτή γραμμή ανάμεσα στις σειρές, τίποτα άλλο. */''}
.hm-rows { margin: 0; border-bottom: 1px solid var(--border-subtle); }
.hm-rows > div { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr) minmax(0, 1fr); gap: 8px 32px; padding: 20px 0; border-top: 1px solid var(--border-subtle); }
.hm-rows dt { font-size: 17px; font-weight: 600; letter-spacing: -0.015em; color: var(--text-primary); }
.hm-rows dt b { font-weight: 600; }
.hm-rows dd { margin: 0; font-size: 16px; line-height: 1.5; color: var(--text-secondary); }
.hm-rows dd p { margin: 0; }
.hm-rows-note { text-align: right; font-size: 14px; color: var(--text-tertiary); }
.hm-only-grid > div { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
.hm-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 32px; margin: 48px 0 0; }
.hm-stats > div { display: grid; align-content: start; gap: 4px; }
.hm-stats dt { order: 2; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.hm-stats dd { order: 3; margin: 0; font-size: 14px; line-height: 1.5; color: var(--text-tertiary); }
.hm-stats .hm-stats-n { order: 1; font-size: clamp(36px, 4vw, 48px); font-weight: 600; letter-spacing: -0.04em; line-height: 1; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.hm-plans { display: grid; grid-template-columns: minmax(0, 1fr); border-bottom: 1px solid var(--border-subtle); }
.hm-plan { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) auto; align-items: baseline; gap: 4px 24px; padding: 20px 0; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-primary); }
.hm-plan-name { font-size: 17px; font-weight: 600; letter-spacing: -0.015em; }
.hm-plan-tag { font-size: 15px; color: var(--text-tertiary); }
.hm-plan-price { font-size: 20px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
.hm-plan-price small { font-size: 14px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0; }
.hm-plan-on .hm-plan-name { color: var(--accent); }
@media (hover: hover) { .hm-plan:hover .hm-plan-name { text-decoration: underline; text-underline-offset: 4px; } }
@media (max-width: 760px) {
  .hm-rows > div, .hm-only-grid > div { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .hm-rows-note { text-align: left; }
  .hm-rows-note:empty { display: none; }
  .hm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
  .hm-plan { grid-template-columns: minmax(0, 1fr) auto; }
  .hm-plan-tag { grid-column: 1; grid-row: 2; }
  .hm-plan-price { grid-row: 1 / span 2; grid-column: 2; align-self: center; }
}

${/* ── Η ΝΟΑ ΩΣ ΑΠΟΣΠΑΣΜΑ: μεγάλη ερώτηση, απάντηση σε σώμα, λεζάντα. Καμία
   φούσκα συνομιλίας: διαβάζεται σαν παράθεμα σε άρθρο. */''}
.hm-noa { margin-top: 0; margin-bottom: 0; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: 32px; row-gap: 16px; padding-top: 32px; border-top: 1px solid var(--border-subtle); }
.hm-noa .hm-over { grid-column: 1; margin: 0; }
.hm-noa-q { grid-column: 1; margin: 0; font-size: clamp(24px, 2.6vw, 32px); font-weight: 600; letter-spacing: -0.03em; line-height: 1.2; color: var(--text-primary); text-wrap: balance; }
.hm-noa-a { grid-column: 2; grid-row: 1 / span 2; margin: 0; font-size: clamp(17px, 1.5vw, 20px); line-height: 1.6; color: var(--text-secondary); max-width: 36em; }
.hm-noa-cap { grid-column: 2; font-size: 14px; color: var(--text-tertiary); }
@media (max-width: 760px) {
  .hm-noa { grid-template-columns: minmax(0, 1fr); }
  .hm-noa .hm-over, .hm-noa-q, .hm-noa-a, .hm-noa-cap { grid-column: 1; grid-row: auto; }
}

${/* ── ΚΙΝΗΣΗ ─────────────────────────────────────────────────────────── */''}
@keyframes hmIn { from { opacity: 0; transform: translateY(48px) rotateX(18deg) rotateY(-14deg) scale(.94); } to { opacity: 1; transform: none; } }
@keyframes hmBob { from { transform: translateY(0); } to { transform: translateY(-12px); } }
@keyframes hmRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.hm-rise { animation: hmRise var(--hm-mid) var(--hm-ease) both; }
.hm-rise-2 { animation: hmRise var(--hm-mid) 100ms var(--hm-ease) both; }
.hm-rise-3 { animation: hmRise var(--hm-mid) 200ms var(--hm-ease) both; }
@media (prefers-reduced-motion: reduce) {
  .hm-phone-bob, .hm-rise, .hm-rise-2, .hm-rise-3 { animation: none; }
  .hm-stage > .hm-for { animation: none; }
}
:root[data-motion="reduce"] :is(.hm-phone-bob, .hm-rise, .hm-rise-2, .hm-rise-3) { animation: none; }

${/* ── ΠΛΑΤΗ ────────────────────────────────────────────────────────────
   Κάτω από τα 960 όλα σε μία στήλη: πρώτα το κείμενο, μετά η οθόνη. Τα πλωτά
   δελτία πλησιάζουν το τηλέφωνο ώστε να μένουν μέσα στην οθόνη. */''}
@media (max-width: 1240px) {
}
@media (min-width: 961px) { .hm-h1 span { white-space: nowrap; } }
@media (max-width: 960px) {
  .hm-hero-in, .hm-feat, .hm-price { grid-template-columns: minmax(0, 1fr); }
  .hm-feat-flip .hm-feat-text { order: 0; }
  .hm-stage { min-height: 0; padding: 8px 0 40px; }
}
@media (max-width: 640px) {
  .hm-h1 { font-size: clamp(36px, 10.4vw, 46px); }
  .hm-phone { --hm-w: 252px; }
  .hm-screen { zoom: .85; }
  .hm-phone-md .hm-phone { --hm-w: 256px; }
  .hm-phone-md .hm-screen { zoom: .86; }
  .hm-plate { height: 420px; }
  .hm-plate { border-radius: 24px; }
  .hm-cta { width: 100%; }
}
${/* ΣΤΑ 320 ΤΑ ΔΕΛΤΙΑ ΜΠΑΙΝΟΥΝ ΜΕΣΑ ΣΤΟ ΠΛΑΤΟΣ ΤΟΥ ΤΗΛΕΦΩΝΟΥ: με 34 εικονοστοιχεία
   ως την άκρη και με την κλίση του τηλεφώνου, κάθε προεξοχή βγαίνει από την
   οθόνη (e2e:rendered 320×800, e2e:mobile Android 360). */''}
@media (max-width: 400px) {
  .hm-aud { display: flex; width: 100%; }
  .hm-aud-opt { flex: 1; min-width: 0; }
  .hm-aud-opt span { width: 100%; justify-content: center; padding: 0 4px; font-size: 13px; }
  .hm-stack { width: 58%; }
}
@media (max-width: 340px) {
  .hm-aud-opt span { font-size: 12px; padding: 0 2px; }
}
`}</style>
  );
}
