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
:root { --hm-bleed: 0px; --hm-z: 24px; --hm-d: 0ms; --hm-sh-1: 0 0 0 1px color-mix(in srgb, var(--text-primary) 7%, transparent), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 6%, transparent), 0 12px 32px -12px color-mix(in srgb, var(--shadow-ink) 18%, transparent); --hm-ease: cubic-bezier(.22, 1.18, .36, 1); --hm-hi: transparent; --hm-fast: 200ms; --hm-mid: 600ms; --hm-slow: 900ms; --hm-w: 296px; }
.hm-root a { -webkit-tap-highlight-color: transparent; }

${/* ── HERO ─────────────────────────────────────────────────────────── */''}
.hm-hero { position: relative; overflow: clip; padding: clamp(32px, 5vw, 72px) 0 clamp(48px, 7vw, 96px); background: linear-gradient(180deg, var(--bg-surface), var(--bg-base)); }
.hm-hero-in { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 clamp(24px, 3vw, 40px); align-items: center; }
.hm-kicker { display: flex; width: fit-content; align-items: center; gap: 8px; margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--text-secondary); }
.hm-h1 { font-size: clamp(38px, 3.6vw, 52px); font-weight: 600; letter-spacing: -0.05em; line-height: 1.04; margin: 0 0 16px; color: var(--text-primary); text-wrap: balance; }
.hm-lede { font-size: clamp(16px, 1.55vw, 19px); line-height: 1.55; color: var(--text-secondary); margin: 0 0 32px; max-width: 34em; text-wrap: pretty; }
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
.hm-trust { margin: 16px 0 0; font-size: 14px; line-height: 1.5; color: var(--text-tertiary); text-wrap: balance; }
.hm-trust-part { white-space: nowrap; }
.hm-link { color: var(--accent); font-weight: 600; text-decoration: none; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
.hm-link:hover { text-decoration: underline; text-underline-offset: 4px; }


${/* ── Η ΣΚΗΝΗ ΤΟΥ HERO (v6): ΕΝΑ ΑΝΤΙΚΕΙΜΕΝΟ ΜΕ ΥΛΙΚΟ ──────────────────────
   Βάση με λεπτή ακμή και σκιά επαφής, πάνω της το χαρτί Ε9 και δίπλα του η
   στήλη με τις τρεις κάρτες, σε τρία ίσα βήματα βάθους (--hm-z).
   ΕΝΑ ΦΩΣ, ΠΑΝΩ ΑΡΙΣΤΕΡΑ: κάθε σκιά πέφτει κάτω δεξιά, με οριζόντια
   μετατόπιση το 40% της κάθετης. Το χαρτί έχει κόκκο (θόρυβος SVG χωρίς
   χρώμα), λοξοτομή στην πάνω ακμή και ελαφριά καμπύλη στην κάτω, που
   σηκώνει τις γωνίες του και ρίχνει σκιά από κάτω τους.
   ΚΙΝΗΣΗ ΜΕ ΒΑΡΟΣ: η κλίση από τον δείκτη κόβεται στις ±6° (--hm-px/--hm-py
   από −0,5 ως 0,5, επί 12°). Βάση, χαρτί και στήλη μετακινούνται σε τρία
   διαφορετικά βάθη, γι' αυτό η σκηνή έχει παράλλαξη. Όλα με την ίδια
   καμπύλη ελατηρίου (--hm-ease). */''}
.hm-stage > .hm-for-owner { width: 100%; }
@media (min-width: 1100px) { .hm-stage > .hm-for-owner { --hm-bleed: clamp(0px, calc((100vw - 1240px) / 2), 96px); width: calc(100% + var(--hm-bleed)); margin-right: calc(var(--hm-bleed) * -1); } }
.hm-scene { position: relative; margin: 0 auto; width: 100%; perspective: 2400px; perspective-origin: 30% 20%; }
.hm-scene-in {
  position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: center; padding: 32px;
  transform-style: preserve-3d;
  transform: rotateX(calc(14deg - var(--hm-py, 0) * 12deg)) rotateY(calc(-12deg + var(--hm-px, 0) * 12deg));
  transition: transform var(--hm-slow) var(--hm-ease);
}
.hm-desk {
  position: absolute; inset: 0; border-radius: 32px;
  transform: translate3d(calc(var(--hm-px, 0) * -8px), calc(var(--hm-py, 0) * -8px), -1px);
  transition: transform var(--hm-slow) var(--hm-ease);
  background: linear-gradient(160deg, var(--bg-surface), color-mix(in srgb, var(--bg-base) 75%, var(--bg-surface)));
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--bg-surface) 85%, transparent),
    2px 4px 8px color-mix(in srgb, var(--shadow-ink) 5%, transparent),
    16px 40px 64px -24px color-mix(in srgb, var(--shadow-ink) 24%, transparent),
    32px 80px 120px -48px color-mix(in srgb, var(--shadow-ink) 18%, transparent);
}
.hm-e9 {
  position: relative; padding: 24px 20px 28px; overflow: hidden; border-radius: 6px;
  transform: translate3d(calc(var(--hm-px, 0) * 6px), calc(var(--hm-py, 0) * 6px), 4px);
  transition: transform var(--hm-slow) var(--hm-ease);
  background:
    linear-gradient(180deg, transparent 82%, color-mix(in srgb, var(--shadow-ink) 4%, transparent)),
    var(--bg-surface);
  color: var(--text-primary); font-size: 11px; line-height: 1.45;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--text-primary) 9%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--bg-surface) 90%, transparent),
    1px 2px 3px color-mix(in srgb, var(--shadow-ink) 8%, transparent),
    6px 14px 24px -8px color-mix(in srgb, var(--shadow-ink) 16%, transparent),
    8px 22px 14px -16px color-mix(in srgb, var(--shadow-ink) 30%, transparent);
}
.hm-e9::before {
  content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .14; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23n)'/%3E%3C/svg%3E");
}
.hm-e9 > * { position: relative; }
.hm-e9-top { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; letter-spacing: .04em; color: var(--text-tertiary); padding-bottom: 8px; border-bottom: 1px solid var(--border-strong); }
.hm-e9-t { margin-top: 16px; font-size: 14px; font-weight: 700; letter-spacing: -0.015em; line-height: 1.25; text-wrap: balance; }
.hm-e9-s { margin-top: 4px; color: var(--text-tertiary); }
.hm-e9-rows { margin-top: 16px; border-bottom: 1px solid var(--border-subtle); }
.hm-e9-row { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0 8px 10px; border-top: 1px solid var(--border-subtle); box-shadow: inset 2px 0 0 var(--accent); }
.hm-e9-row span { color: var(--text-secondary); min-width: 0; }
.hm-e9-row b { font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: .02em; white-space: nowrap; }
.hm-e9-lines { display: grid; gap: 8px; margin-top: 16px; }
.hm-e9-lines i { display: block; height: 6px; border-radius: 3px; background: var(--bg-elevated); }
.hm-e9-lines i:nth-child(2) { width: 82%; } .hm-e9-lines i:nth-child(4) { width: 56%; }
.hm-e9-scan { position: absolute; inset: 0; border-top: 2px solid var(--accent); transform: translateY(-100%); animation: hmScan 1200ms var(--hm-ease) 160ms both; pointer-events: none; }
@keyframes hmScan { from { transform: translateY(0); } to { transform: translateY(100%); } }
.hm-col {
  display: grid; gap: 16px; transform-style: preserve-3d;
  transform: translate3d(calc(var(--hm-px, 0) * 14px), calc(var(--hm-py, 0) * 14px), calc(max(0px, var(--hm-sy, 0) * -40px)));
  transition: transform var(--hm-slow) var(--hm-ease);
}
.hm-lift {
  position: relative; padding: 16px; border-radius: 16px; background: var(--bg-surface); color: var(--text-primary); font-size: 12px; line-height: 1.4;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--text-primary) 9%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--bg-surface) 90%, transparent),
    1px 2px 2px color-mix(in srgb, var(--shadow-ink) 6%, transparent),
    calc(var(--hm-z) * .2) calc(var(--hm-z) * .5) calc(var(--hm-z) * .8) calc(var(--hm-z) * -.3) color-mix(in srgb, var(--shadow-ink) 16%, transparent),
    calc(var(--hm-z) * .4) calc(var(--hm-z) * 1) calc(var(--hm-z) * 1.6) calc(var(--hm-z) * -.6) color-mix(in srgb, var(--shadow-ink) 12%, transparent);
  transform: translateZ(var(--hm-z));
  animation: hmLift var(--hm-slow) var(--hm-ease) var(--hm-d) both;
}
:root[data-pub="dark"] :is(.hm-lift, .hm-e9) { background: var(--bg-elevated); }
:root[data-pub="dark"] :is(.hm-lift, .hm-e9, .hm-desk) { --hm-hi: color-mix(in srgb, var(--text-primary) 12%, transparent); }
:root[data-pub="dark"] .hm-lift { box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 1px 0 var(--hm-hi), 2px 6px 16px -4px color-mix(in srgb, var(--shadow-ink) 50%, transparent); }
:root[data-pub="dark"] .hm-e9::before { mix-blend-mode: screen; opacity: .06; filter: invert(1); }
${/* Ο ΑΞΟΝΑΣ: από το χαρτί (αριστερά, στο ύψος του) προς τη στήλη. */''}
@keyframes hmLift { from { translate: calc(-100% - 24px) 0 calc(var(--hm-z) * -1); } to { translate: 0 0 0; } }
@keyframes hmLiftS { from { translate: -50% 0 calc(var(--hm-z) * -1); } to { translate: 0 0 0; } }
.hm-lift-1 { --hm-z: 24px; --hm-d: 900ms; }
.hm-lift-2 { --hm-z: 48px; --hm-d: 1020ms; }
.hm-lift-3 { --hm-z: 72px; --hm-d: 1140ms; }
.hm-lift-k { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 8px; }
.hm-lift-n { font-size: 28px; font-weight: 700; letter-spacing: -0.035em; font-variant-numeric: tabular-nums; line-height: 1.1; }
.hm-lift-d { font-size: 14px; font-weight: 700; letter-spacing: -0.015em; margin-bottom: 4px; }
.hm-lift .hm-prop-name { font-size: 15px; }
.hm-lift .hm-chips { margin-bottom: 0; }
@media (min-width: 1200px) {
  .hm-scene-in { padding: 40px; gap: 32px; }
  .hm-e9 { padding: 28px 24px 32px; font-size: 12px; }
  .hm-e9-t { font-size: 16px; }
  .hm-lift { padding: 18px 20px; font-size: 13px; }
  .hm-lift-n { font-size: 32px; }
  .hm-lift-d { font-size: 15px; }
}
@media (max-width: 640px) {
  .hm-scene-in { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 12px; padding: 16px; transform: rotateX(10deg) rotateY(-6deg); }
  .hm-lift-1 { --hm-z: 10px; } .hm-lift-2 { --hm-z: 20px; } .hm-lift-3 { --hm-z: 30px; }
  .hm-desk { border-radius: 24px; transform: translateZ(-1px); }
  .hm-e9 { padding: 16px 12px 20px; transform: translateZ(4px); }
  .hm-e9-t { margin-top: 8px; font-size: 12px; }
  .hm-e9-rows { margin-top: 8px; }
  .hm-e9-row { flex-direction: column; gap: 0; padding: 4px 0 4px 8px; }
  .hm-e9-lines { display: none; }
  .hm-col { gap: 8px; transform: none; }
  .hm-lift { padding: 12px; border-radius: 14px; animation-name: hmLiftS; }
  .hm-lift .hm-chips { display: none; }
  .hm-lift .hm-prop-name { font-size: 13px; }
  .hm-lift-n { font-size: 22px; }
  .hm-lift-d { font-size: 13px; }
}

${/* ── Η ΟΘΟΝΗ ΚΛΕΙΔΩΜΑΤΟΣ ΤΗΣ ΥΠΕΝΘΥΜΙΣΗΣ ─────────────────────────────── */''}
.hm-lock { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 56px 12px 0; background: linear-gradient(180deg, var(--bg-elevated), var(--bg-base) 70%); }
.hm-lock-day { text-align: center; font-size: 15px; font-weight: 600; color: var(--text-secondary); }
.hm-lock-time { text-align: center; font-size: 64px; font-weight: 600; letter-spacing: -0.04em; line-height: 1; color: var(--text-primary); font-variant-numeric: tabular-nums; margin: 0 0 24px; }
.hm-lock-list { display: grid; gap: 8px; }
.hm-notif { padding: 12px 14px; border-radius: 18px; background: color-mix(in srgb, var(--bg-surface) 86%, transparent); backdrop-filter: blur(12px); box-shadow: var(--hm-sh-1); }
.hm-notif-h { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; letter-spacing: .04em; color: var(--text-secondary); margin-bottom: 6px; }
.hm-notif-app { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; background: var(--accent); color: var(--accent-text); }
.hm-notif-t { font-size: 14px; font-weight: 700; letter-spacing: -0.01em; }
.hm-notif-b { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
.hm-notif-acts { display: flex; gap: 8px; margin-top: 12px; }
.hm-notif-quiet { opacity: .72; }

${/* ── ΤΟ ΤΗΛΕΦΩΝΟ ─────────────────────────────────────────────────────
   Τρία στρώματα σε preserve-3d: η «ακμή» λίγο πίσω (δίνει πάχος όταν γέρνει),
   το σώμα με την οθόνη και τα πλωτά δελτία μπροστά σε διαφορετικό βάθος. Η
   κλίση είναι στατική και οι --hm-px/--hm-py/--hm-sy του HomeDepth την κουνούν λίγο. */''}
.hm-stage { position: relative; display: grid; place-items: center; min-height: clamp(480px, 40vw, 600px); }
.hm-phone-wrap { margin: 0; position: relative; display: grid; place-items: center; }
.hm-phone-bob { animation: hmIn var(--hm-slow) 320ms var(--hm-ease) both; }
${/* Αναλογίες iPhone (71,6 × 147,6 mm): πλάτος προς ύψος 1 : 2,06, πλαίσιο 3%,
   ακτίνη οθόνης 14% του πλάτους. Μία σκιά, όπως πέφτει από φως πάνω από τη
   συσκευή και μία λεπτή ακμή για το μέταλλο. Καμία κλίση, καμία αντανάκλαση. */''}
.hm-phone { --hm-w: 296px; position: relative; width: var(--hm-w); aspect-ratio: 1 / 2.06; }
.hm-phone-md .hm-phone { --hm-w: 312px; }
.hm-phone-md .hm-screen { zoom: .94; }
.hm-phone-body {
  position: absolute; inset: 0; border-radius: calc(var(--hm-w) * .17); padding: calc(var(--hm-w) * .032); background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink));
  box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent),
    0 32px 64px -24px color-mix(in srgb, var(--shadow-ink) 34%, transparent);
}
.hm-screen { position: relative; height: 100%; border-radius: calc(var(--hm-w) * .14); overflow: hidden; background: var(--bg-base); color: var(--text-primary); display: flex; flex-direction: column; font-size: 13px; line-height: 1.35; text-align: left; letter-spacing: 0; }
.hm-status { position: absolute; top: 14px; left: 26px; right: 22px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 700; letter-spacing: -0.01em; color: var(--text-primary); z-index: 3; font-variant-numeric: tabular-nums; }
.hm-screen:has(.hm-lock) .hm-status > span:first-child { visibility: hidden; }
.hm-status-r { display: inline-flex; align-items: flex-end; gap: 2px; }
.hm-status-r i { display: block; width: 3px; border-radius: 1px; background: currentColor; }
.hm-status-r i:nth-child(1) { height: 5px; } .hm-status-r i:nth-child(2) { height: 7px; } .hm-status-r i:nth-child(3) { height: 9px; }
.hm-status-r b { display: block; width: 20px; height: 10px; margin-left: 5px; border-radius: 3px; border: 1px solid color-mix(in srgb, currentColor 45%, transparent); padding: 1.5px; background: currentColor; background-clip: content-box; }
.hm-island { position: absolute; top: 11px; left: 50%; width: 28%; height: 24px; transform: translateX(-50%); border-radius: 999px; background: color-mix(in srgb, var(--brand-ink) 70%, var(--shadow-ink)); z-index: 3; }

${/* ── Η ΟΘΟΝΗ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ─────────────────────────────────────────── */''}
.hm-appbar { padding: 46px 18px 10px; background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle); }
.hm-appbar-t { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
.hm-appbar-s { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
.hm-sc-body { flex: 1; display: flex; flex-direction: column; gap: 9px; padding: 12px 12px 0; overflow: hidden; }
.hm-card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 11px 12px; box-shadow: var(--elev-1); }
.hm-card-soft { background: color-mix(in srgb, var(--warning) 9%, var(--bg-surface)); border-color: color-mix(in srgb, var(--warning) 24%, transparent); }
.hm-card-ok { background: color-mix(in srgb, var(--positive) 9%, var(--bg-surface)); border-color: color-mix(in srgb, var(--positive) 24%, transparent); font-weight: 600; }
.hm-banner { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 14px; background: var(--bg-base); border: 1px solid var(--border-subtle); font-size: 12px; line-height: 1.35; color: var(--text-secondary); }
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
.hm-sec { position: relative; padding: clamp(56px, 7vw, 104px) 0; }
.hm-feat { display: grid; grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr); gap: clamp(32px, 5vw, 80px); align-items: center; }
.hm-feat-flip { grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr); }
.hm-feat-flip .hm-feat-text { order: 2; }
.hm-plate {
  position: relative; display: grid; justify-items: center; align-items: start; height: clamp(440px, 38vw, 540px); padding-top: clamp(40px, 4vw, 56px);
  border-radius: 28px; overflow: clip; background: var(--bg-surface); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 7%, transparent);
}
.hm-plate .hm-phone-bob { animation: none; }
${/* Η πλάκα κόβει το τηλέφωνο στο κάτω άκρο επίτηδες· η μπάρα καρτελών, που θα
   έμενε μισή, δεν αποδίδεται εκεί, ώστε το κόψιμο να πέφτει σε άδεια οθόνη. */''}
.hm-plate .hm-tabs { display: none; }
.hm-over { margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--text-tertiary); }
.hm-soon { font-style: normal; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; color: var(--warning); background: color-mix(in srgb, var(--warning) 14%, transparent); }
.hm-h2 { font-size: clamp(30px, 3.2vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; margin: 0 0 24px; color: var(--text-primary); text-wrap: balance; }
.hm-p { font-size: clamp(16px, 1.4vw, 18px); line-height: 1.6; color: var(--text-secondary); margin: 0 0 16px; max-width: 32em; text-wrap: pretty; }
.hm-list { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 10px; }
.hm-list li { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; line-height: 1.45; color: var(--text-primary); }
.hm-list li > span:first-child { margin-top: 2px; }

${/* ── ΜΟΝΟ ΕΔΩ ─────────────────────────────────────────────────────── */''}

${/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ────────────────────────────────────────────── */''}
.hm-price { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: clamp(24px, 4vw, 56px); align-items: center; }
.hm-fine { font-size: 14px; line-height: 1.6; color: var(--text-tertiary); margin: 16px 0 0; }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────── */''}
.hm-final { position: relative; padding: clamp(56px, 8vw, 112px) 0; border-top: 1px solid var(--border-subtle); }
.hm-final .hm-h2 { max-width: 980px; font-size: clamp(34px, 3.6vw, 52px); letter-spacing: -0.05em; line-height: 1.06; }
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
@keyframes hmSwap { from { transform: translateY(16px) scale(.98); } to { transform: none; } }
.hm-brand { display: grid; gap: 4px; }
.hm-brand-logo { display: grid; place-items: center; height: 56px; border-radius: 12px; border: 1px dashed var(--border-strong); font-weight: 700; color: var(--text-secondary); }

${/* ── ΑΥΤΟΜΑΤΙΣΜΟΙ ───────────────────────────────────────────────────── */''}
@media (max-width: 640px) {
  .hm-aud-opt span { padding: 0 12px; font-size: 14px; }
}


${/* ── ΓΡΑΜΜΕΣ ΑΝΤΙ ΓΙΑ ΚΑΡΤΕΣ (v4) ─────────────────────────────────────
   Αυτοματισμοί, «χτισμένο για» και πακέτα διαβάζονται ως πίνακας: όνομα,
   περιγραφή και, μόνο όπου είναι γεγονός, η κατάσταση σε απλό κείμενο.
   Λεπτή γραμμή ανάμεσα στις σειρές, τίποτα άλλο. */''}
.hm-rows { margin: 0; border-bottom: 1px solid var(--border-subtle); }
${/* Ο ΠΙΝΑΚΑΣ ΤΩΝ ΑΥΤΟΜΑΤΙΣΜΩΝ ΩΣ ΑΝΤΙΚΕΙΜΕΝΟ (v6): μία επιφάνεια με ακμή και
   σκιά, όπως οι κάρτες της εφαρμογής, αντί για γυμνές γραμμές στη σελίδα. */''}
.hm-panel { padding: 8px clamp(20px, 3vw, 40px); border-radius: 24px; background: var(--bg-surface); box-shadow: var(--hm-sh-1); }
.hm-panel .hm-rows { border-bottom: 0; }
.hm-panel .hm-rows > div:first-child { border-top: 0; }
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
.hm-noa-q { grid-column: 1; margin: 0; font-size: clamp(30px, 3.2vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; color: var(--text-primary); text-wrap: balance; }
.hm-noa-a { grid-column: 2; grid-row: 1 / span 2; margin: 0; font-size: clamp(17px, 1.5vw, 20px); line-height: 1.6; color: var(--text-secondary); max-width: 36em; }
.hm-noa-cap { grid-column: 2; font-size: 14px; color: var(--text-tertiary); }
@media (max-width: 760px) {
  .hm-noa { grid-template-columns: minmax(0, 1fr); }
  .hm-noa .hm-over, .hm-noa-q, .hm-noa-a, .hm-noa-cap { grid-column: 1; grid-row: auto; }
}

${/* ── ΚΙΝΗΣΗ ─────────────────────────────────────────────────────────── */''}
@keyframes hmIn { from { transform: translateY(48px) rotateX(18deg) rotateY(-14deg) scale(.94); } to { transform: none; } }
@keyframes hmBob { from { transform: translateY(0); } to { transform: translateY(-12px); } }
@keyframes hmRise { from { transform: translateY(16px); } to { transform: none; } }
.hm-rise { animation: hmRise var(--hm-mid) var(--hm-ease) both; }
.hm-rise-2 { animation: hmRise var(--hm-mid) 100ms var(--hm-ease) both; }
${/* ΕΝΑ ΣΥΣΤΗΜΑ ΚΙΝΗΣΗΣ (v5). Είσοδος με κλιμάκωση στο hero, αποκάλυψη στην
   κύλιση με χρονολόγιο προβολής (χωρίς JavaScript) για κάθε στοιχείο των
   ενοτήτων, βάθος στα τηλέφωνα από το --hm-sy. Παντού μόνο μετατόπιση: τίποτα
   δεν ξεκινά από μηδενική αδιαφάνεια, άρα ό,τι δεν κινηθεί φαίνεται κανονικά. */''}
@keyframes hmReveal { from { transform: perspective(1000px) translate3d(0, 24px, -40px); } to { transform: none; } }
.hm-root .lp-reveal { animation-name: hmReveal; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    :is(.hm-feat-text, .hm-noa, .hm-final > div) > *, .hm-rows > div, .hm-plan, .hm-stats > div {
      animation: hmReveal linear both; animation-timeline: view(); animation-range: entry 0% cover 22%;
    }
    :is(.hm-feat-text, .hm-noa) > :nth-child(2), .hm-rows > div:nth-child(2n) { animation-range: entry 4% cover 26%; }
    :is(.hm-feat-text, .hm-noa) > :nth-child(n+3), .hm-rows > div:nth-child(3n) { animation-range: entry 8% cover 30%; }
  }
}
.hm-plate .hm-phone { transform: perspective(1400px) rotateX(calc(var(--hm-sy, 0) * 10deg)) translateY(calc(var(--hm-sy, 0) * 24px)); transition: transform var(--hm-mid) var(--hm-ease); }
.hm-link svg { transition: transform var(--hm-fast) var(--hm-ease); }
@media (hover: hover) { .hm-link:hover svg { transform: translateX(3px); } }
@media (prefers-reduced-motion: reduce) {
  .hm-phone-bob, .hm-rise, .hm-rise-2, .hm-lift, .hm-e9-scan { animation: none; }
  .hm-stage > .hm-for { animation: none; }
  .hm-scene-in, .hm-lift, .hm-plate .hm-phone { transition: none; }
}
:root[data-motion="reduce"] :is(.hm-phone-bob, .hm-rise, .hm-rise-2, .hm-lift, .hm-e9-scan, .lp-reveal) { animation: none; }

${/* ── ΠΛΑΤΗ ────────────────────────────────────────────────────────────
   Κάτω από τα 960 όλα σε μία στήλη: πρώτα το κείμενο, μετά η οθόνη. Τα πλωτά
   δελτία πλησιάζουν το τηλέφωνο ώστε να μένουν μέσα στην οθόνη. */''}
@media (max-width: 1240px) {
}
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
}
@media (max-width: 340px) {
  .hm-aud-opt span { font-size: 12px; padding: 0 2px; }
}
`}</style>
  );
}
