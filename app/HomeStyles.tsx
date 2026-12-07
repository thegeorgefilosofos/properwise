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
:root { --hm-rx: 9deg; --hm-ry: -20deg; --hm-rz: 2deg; --hm-w: 296px; --hm-tone: var(--accent); --hm-step: 64px; }
.hm-root a { -webkit-tap-highlight-color: transparent; }

${/* ── HERO ─────────────────────────────────────────────────────────── */''}
.hm-hero { position: relative; overflow: clip; padding: clamp(28px, 5vw, 72px) 0 clamp(48px, 7vw, 104px); }
.hm-hero::before {
  content: ''; position: absolute; inset: -30% -20% 0; pointer-events: none; z-index: 0;
  background:
    radial-gradient(38% 46% at 74% 40%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 72%),
    radial-gradient(30% 36% at 12% 6%, color-mix(in srgb, var(--info) 16%, transparent), transparent 70%),
    radial-gradient(26% 30% at 96% 92%, color-mix(in srgb, var(--positive) 12%, transparent), transparent 70%);
}
.hm-hero::after {
  content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 0; opacity: .55;
  background-image: radial-gradient(color-mix(in srgb, var(--text-tertiary) 26%, transparent) 1px, transparent 1.4px);
  background-size: 22px 22px;
  -webkit-mask-image: radial-gradient(70% 60% at 50% 30%, black, transparent 75%);
          mask-image: radial-gradient(70% 60% at 50% 30%, black, transparent 75%);
}
.hm-hero-in { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, .88fr); gap: 0 clamp(24px, 4vw, 64px); align-items: center; }
.hm-kicker { display: flex; width: fit-content; align-items: center; gap: 8px; margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--text-secondary); }
.hm-kicker i { width: 8px; height: 8px; border-radius: 50%; background: var(--positive); box-shadow: 0 0 0 4px color-mix(in srgb, var(--positive) 18%, transparent); }
.hm-h1 { font-size: clamp(38px, 3.75vw, 54px); font-weight: 700; letter-spacing: -0.042em; line-height: 1.02; margin: 0 0 20px; color: var(--text-primary); text-wrap: balance; }
.hm-h1 span { display: block; }
.hm-h1 .hm-h1-accent { color: var(--accent); }
.hm-lede { font-size: clamp(16px, 1.55vw, 19px); line-height: 1.55; color: var(--text-secondary); margin: 0 0 28px; max-width: 34em; text-wrap: pretty; }
.hm-lede b { color: var(--text-primary); font-weight: 600; }
.hm-ctas { display: flex; align-items: center; gap: 14px 20px; flex-wrap: wrap; }
.hm-cta {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 56px; padding: 0 30px;
  border-radius: 999px; background: var(--accent); color: var(--accent-text); text-decoration: none; font-size: 17px; font-weight: 700; letter-spacing: -0.01em;
  box-shadow: 0 1px 0 color-mix(in srgb, var(--bg-surface) 30%, transparent) inset, 0 14px 34px -14px color-mix(in srgb, var(--accent) 75%, transparent);
  transition: transform .18s cubic-bezier(.2,.7,.2,1), box-shadow .18s, filter .18s;
}
.hm-cta svg { transition: transform .18s cubic-bezier(.2,.7,.2,1); }
@media (hover: hover) {
  .hm-cta:hover { transform: translateY(-2px); filter: brightness(1.06); box-shadow: 0 1px 0 color-mix(in srgb, var(--bg-surface) 30%, transparent) inset, 0 20px 40px -16px color-mix(in srgb, var(--accent) 80%, transparent); }
  .hm-cta:hover svg { transform: translateX(3px); }
}
.hm-cta:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 3px; }
.hm-cta-note { font-size: 14px; color: var(--text-tertiary); font-weight: 500; }
.hm-trust { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 24px 0 0; padding: 0; font-size: 14px; color: var(--text-tertiary); }
.hm-trust li { display: inline-flex; align-items: center; gap: 8px; }
.hm-trust svg { color: var(--positive); }
@media (max-width: 960px) { .hm-trust { justify-content: center; } }
.hm-link { color: var(--accent); font-weight: 600; text-decoration: none; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
.hm-link:hover { text-decoration: underline; text-underline-offset: 4px; }

.hm-steps { list-style: none; margin: 32px 0 0; width: 100%; padding: 0; display: grid; gap: 8px; counter-reset: hm; max-width: 480px; }
.hm-steps li { position: relative; display: grid; grid-template-columns: 32px minmax(0, 1fr); column-gap: 16px; align-items: center; padding: 16px; border-radius: 16px; background: color-mix(in srgb, var(--bg-surface) 76%, transparent); border: 1px solid var(--border-subtle); box-shadow: var(--elev-1); counter-increment: hm; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.hm-steps li::before { content: counter(hm); display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: 12px; font-weight: 700; color: var(--accent-text); background: var(--accent); grid-row: span 2; }
.hm-steps b { display: block; font-size: 14px; font-weight: 700; color: var(--text-primary); letter-spacing: -0.01em; line-height: 1.3; }
.hm-steps span { display: block; font-size: 13px; color: var(--text-tertiary); line-height: 1.4; margin-top: 3px; }

${/* ── ΤΟ ΤΗΛΕΦΩΝΟ ─────────────────────────────────────────────────────
   Τρία στρώματα σε preserve-3d: η «ακμή» λίγο πίσω (δίνει πάχος όταν γέρνει),
   το σώμα με την οθόνη και τα πλωτά δελτία μπροστά σε διαφορετικό βάθος. Η
   κλίση είναι στατική και οι --hm-px/--hm-py/--hm-sy του HomeDepth την κουνούν λίγο. */''}
.hm-stage { position: relative; display: grid; place-items: center; min-height: clamp(540px, 46vw, 640px); }
.hm-stage::before { content: ''; position: absolute; width: 120%; aspect-ratio: 1; left: -10%; top: 50%; margin-top: -60%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 22%, transparent), color-mix(in srgb, var(--accent) 6%, transparent) 55%, transparent); pointer-events: none; }
.hm-phone-wrap { --hm-rx: 9deg; --hm-ry: -20deg; --hm-rz: 2deg; margin: 0; position: relative; display: grid; place-items: center; perspective: 1600px; }
.hm-phone-wrap.hm-tilt-l { --hm-ry: 18deg; --hm-rz: -2deg; }
.hm-phone-bob { transform-style: preserve-3d; animation: hmIn 1.1s cubic-bezier(.16,.84,.24,1) both, hmBob 7s ease-in-out 1.1s infinite alternate; }
.hm-phone {
  --hm-w: 296px; position: relative; width: var(--hm-w); aspect-ratio: 9 / 18.6; transform-style: preserve-3d;
  transform: rotateX(calc(var(--hm-rx) - var(--hm-py, 0) * 9deg + var(--hm-sy, 0) * 7deg)) rotateY(calc(var(--hm-ry) + var(--hm-px, 0) * 16deg)) rotateZ(var(--hm-rz));
  transition: transform .6s cubic-bezier(.2,.7,.2,1);
}
.hm-phone-md .hm-phone { --hm-w: 270px; }
.hm-phone-md .hm-screen { zoom: .91; }
.hm-phone-edge { position: absolute; inset: 0; border-radius: 50px; background: linear-gradient(140deg, color-mix(in srgb, color-mix(in srgb, var(--brand-ink) 78%, var(--shadow-ink)) 70%, var(--text-tertiary)), color-mix(in srgb, var(--brand-ink) 78%, var(--shadow-ink)) 40%); transform: translateZ(-16px); box-shadow: 0 50px 80px -30px color-mix(in srgb, var(--shadow-ink) 55%, transparent); }
.hm-phone-body {
  position: absolute; inset: 0; border-radius: 50px; padding: 11px; background: color-mix(in srgb, var(--brand-ink) 78%, var(--shadow-ink)); transform: translateZ(0);
  box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-tertiary) 22%, transparent),
    inset 0 0 0 4px color-mix(in srgb, var(--brand-ink) 78%, var(--shadow-ink)),
    0 2px 4px color-mix(in srgb, var(--shadow-ink) 18%, transparent),
    0 30px 60px -20px color-mix(in srgb, var(--shadow-ink) 40%, transparent),
    0 60px 120px -40px color-mix(in srgb, var(--accent) 40%, transparent);
}
.hm-screen { position: relative; height: 100%; border-radius: 40px; overflow: hidden; background: var(--bg-base); color: var(--text-primary); display: flex; flex-direction: column; font-size: 13px; line-height: 1.35; text-align: left; letter-spacing: 0; }
.hm-island { position: absolute; top: 9px; left: 50%; width: 84px; height: 24px; margin-left: -42px; border-radius: 999px; background: color-mix(in srgb, var(--brand-ink) 78%, var(--shadow-ink)); z-index: 3; }
.hm-glare { position: absolute; inset: 11px; border-radius: 40px; pointer-events: none; background: linear-gradient(118deg, color-mix(in srgb, var(--bg-surface) 38%, transparent) 0%, transparent 32%, transparent 70%, color-mix(in srgb, var(--accent) 8%, transparent) 100%); mix-blend-mode: soft-light; }
.hm-floor { position: absolute; left: 50%; bottom: -34px; width: 76%; height: 46px; margin-left: -38%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--shadow-ink) 30%, transparent), transparent); filter: blur(6px); z-index: -1; }
.hm-floats { position: absolute; inset: 0; transform-style: preserve-3d; pointer-events: none; }
.hm-float {
  position: absolute; display: flex; align-items: center; gap: 10px; padding: 10px 14px 10px 10px; border-radius: 16px; white-space: nowrap;
  background: color-mix(in srgb, var(--bg-surface) 88%, transparent); border: 1px solid var(--border-subtle); color: var(--text-primary);
  box-shadow: var(--elev-3); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); font-size: 13px; line-height: 1.25;
}
.hm-float b { display: block; font-weight: 700; letter-spacing: -0.01em; }
.hm-float small { display: block; color: var(--text-tertiary); font-size: 12px; margin-top: 1px; }
.hm-float-ico { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 11px; flex-shrink: 0; }
.hm-tone-accent { background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent); }
.hm-tone-warn { background: color-mix(in srgb, var(--warning) 16%, transparent); color: var(--warning); }
.hm-tone-pos { background: color-mix(in srgb, var(--positive) 14%, transparent); color: var(--positive); }
.hm-float-a { left: -130px; top: 19%; transform: translateZ(70px); }
.hm-float-b { right: -150px; top: 47%; transform: translateZ(110px); }
.hm-float-c { left: -112px; bottom: 15%; transform: translateZ(50px); }
.hm-float-plate { bottom: 7%; transform: translateZ(90px); }
.hm-float-plate-r { right: -96px; }
.hm-float-plate-l { left: -96px; }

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
.hm-tick { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: color-mix(in srgb, var(--positive) 16%, transparent); color: var(--positive); flex-shrink: 0; }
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
  --hm-tone: var(--accent); position: relative; display: grid; place-items: center; padding: clamp(40px, 5vw, 64px) 16px clamp(56px, 6vw, 80px); border-radius: 32px; overflow: clip;
  background: radial-gradient(80% 70% at 50% 20%, color-mix(in srgb, var(--hm-tone) 18%, var(--bg-surface)), color-mix(in srgb, var(--hm-tone) 6%, var(--bg-base)) 75%);
  border: 1px solid color-mix(in srgb, var(--hm-tone) 18%, var(--border-subtle));
}
.hm-plate::before { content: ''; position: absolute; width: 70%; aspect-ratio: 1; border-radius: 50%; top: -24%; right: -18%; background: radial-gradient(closest-side, color-mix(in srgb, var(--hm-tone) 22%, transparent), transparent); pointer-events: none; }
.hm-tone-1 { --hm-tone: var(--accent); }
.hm-tone-2 { --hm-tone: var(--positive); }
.hm-tone-3 { --hm-tone: var(--info); }
.hm-tone-4 { --hm-tone: var(--warning); }
.hm-plate .hm-phone-wrap { --hm-rx: 6deg; --hm-ry: -12deg; --hm-rz: 1deg; }
.hm-feat-flip .hm-plate .hm-phone-wrap { --hm-ry: 12deg; --hm-rz: -1deg; }
.hm-plate .hm-phone-bob { animation: hmBob 8s ease-in-out infinite alternate; }
.hm-over { display: inline-flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; letter-spacing: .02em; color: var(--accent); margin: 0 0 14px; }
.hm-over span { display: grid; place-items: center; min-width: 30px; height: 30px; padding: 0 8px; border-radius: 10px; background: color-mix(in srgb, var(--accent) 12%, transparent); font-variant-numeric: tabular-nums; }
.hm-soon { font-style: normal; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; color: var(--warning); background: color-mix(in srgb, var(--warning) 14%, transparent); }
.hm-h2 { font-size: clamp(28px, 3.2vw, 40px); font-weight: 700; letter-spacing: -0.035em; line-height: 1.1; margin: 0 0 24px; color: var(--text-primary); text-wrap: balance; }
.hm-p { font-size: clamp(16px, 1.4vw, 18px); line-height: 1.6; color: var(--text-secondary); margin: 0 0 18px; max-width: 32em; text-wrap: pretty; }
.hm-list { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 10px; }
.hm-list li { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; line-height: 1.45; color: var(--text-primary); }
.hm-list li > span:first-child { margin-top: 2px; }

${/* ── ΜΟΝΟ ΕΔΩ ─────────────────────────────────────────────────────── */''}
.hm-only { position: relative; border-radius: 32px; padding: clamp(28px, 4vw, 56px); background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--elev-2); overflow: clip; }
.hm-only::before { content: ''; position: absolute; inset: 0 0 auto; height: 3px; background: linear-gradient(90deg, var(--accent), var(--info), var(--positive)); }
.hm-only-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 40px; margin: 28px 0 0; padding: 0; list-style: none; }
.hm-only-grid li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 14px; align-items: start; padding: 16px 0; border-top: 1px solid var(--border-subtle); }
.hm-only-grid li > span:first-child { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 11%, transparent); color: var(--accent); }
.hm-only-grid b { display: block; font-size: 17px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-primary); line-height: 1.3; }
.hm-only-grid p { margin: 4px 0 0; font-size: 15px; line-height: 1.5; color: var(--text-secondary); }
.hm-only .lp-stats { margin-top: 28px; }

${/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ────────────────────────────────────────────── */''}
.hm-price { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: clamp(24px, 4vw, 56px); align-items: center; }
.hm-plans { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.hm-plan { position: relative; padding: 18px 18px 16px; border-radius: 20px; background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--elev-1); text-decoration: none; color: var(--text-primary); transition: transform .18s cubic-bezier(.2,.7,.2,1), box-shadow .18s, border-color .18s; }
@media (hover: hover) { .hm-plan:hover { transform: translateY(-3px); box-shadow: var(--elev-3); border-color: color-mix(in srgb, var(--accent) 40%, var(--border-subtle)); } }
.hm-plan-on { border-color: color-mix(in srgb, var(--accent) 55%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent), var(--elev-2); }
.hm-plan-name { font-size: 14px; font-weight: 700; color: var(--text-secondary); }
.hm-plan-on .hm-plan-name { color: var(--accent); }
.hm-plan-price { font-size: 28px; font-weight: 700; letter-spacing: -0.035em; margin: 6px 0 2px; font-variant-numeric: tabular-nums; }
.hm-plan-price small { font-size: 14px; font-weight: 600; color: var(--text-tertiary); letter-spacing: 0; }
.hm-plan-tag { font-size: 14px; line-height: 1.4; color: var(--text-tertiary); }
.hm-fine { font-size: 14px; line-height: 1.6; color: var(--text-tertiary); margin: 16px 0 0; }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────── */''}
.hm-final { position: relative; overflow: clip; text-align: center; padding: clamp(56px, 8vw, 120px) 0; }
.hm-final::before { content: ''; position: absolute; inset: 10% -10% -30%; background: radial-gradient(45% 55% at 50% 60%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 72%); pointer-events: none; }
.hm-final > div { position: relative; }
.hm-final .hm-h2 { max-width: 820px; margin-left: auto; margin-right: auto; }
.hm-final .hm-p { margin-left: auto; margin-right: auto; }

${/* ── Ο ΕΠΙΛΟΓΕΑΣ ΑΝΑΓΝΩΣΤΗ ───────────────────────────────────────────
   Τρία κουμπιά επιλογής σε σχήμα χαπιού. Η εκδοχή που φαίνεται βγαίνει από το
   :has(:checked) του hero, χωρίς JavaScript. Ο προεπιλεγμένος είναι ο
   ιδιοκτήτης· χωρίς υποστήριξη :has φαίνεται μόνο αυτός (.hm-for κρυφό). */''}
.hm-aud { display: inline-flex; gap: 4px; padding: 4px; margin: 0 0 24px; border: 1px solid var(--border-subtle); border-radius: 999px; background: color-mix(in srgb, var(--bg-surface) 80%, transparent); box-shadow: var(--elev-1); }
.hm-aud-opt { position: relative; }
.hm-aud-opt input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.hm-aud-opt span { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--text-secondary); transition: background .18s, color .18s; }
.hm-aud-opt input:checked + span { background: var(--accent); color: var(--accent-text); }
.hm-aud-opt input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (hover: hover) { .hm-aud-opt:hover input:not(:checked) + span { color: var(--text-primary); background: var(--bg-hover); } }
.hm-for { display: none; }
.hm-for-owner { display: block; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-owner, .hm-hero:has(#hm-aud-manager:checked) .hm-for-owner { display: none; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-tenant, .hm-hero:has(#hm-aud-manager:checked) .hm-for-manager { display: block; }
.hm-stage > .hm-for { animation: hmSwap .5s cubic-bezier(.2,.7,.2,1); }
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
.hm-stack-stage { position: relative; height: clamp(420px, 44vw, 540px); display: grid; place-items: center; perspective: 2000px; }
.hm-stack-stage::before { content: ''; position: absolute; inset: 10% 5%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 18%, transparent), transparent); }
.hm-stack { position: relative; width: min(400px, 84%); aspect-ratio: 16 / 9; transform-style: preserve-3d; transform: rotateX(56deg) rotateZ(-38deg) translate3d(8%, 18%, -40px); }
.hm-layer {
  --hm-step: calc(64px + (1 - var(--hm-open, 1)) * 64px);
  position: absolute; inset: 0; display: grid; align-content: end; gap: 8px; padding: 16px; border-radius: 16px;
  background: var(--bg-surface); border: 1px solid var(--border-subtle); color: var(--text-primary); font-size: 13px;
  box-shadow: 0 1px 0 color-mix(in srgb, var(--bg-surface) 60%, transparent) inset, -16px 24px 40px -12px color-mix(in srgb, var(--shadow-ink) 22%, transparent);
  transform: translateZ(calc(var(--hm-i) * var(--hm-step)));
  transition: transform .5s cubic-bezier(.2,.7,.2,1);
}
.hm-layer:nth-child(1) { background: color-mix(in srgb, var(--accent) 8%, var(--bg-surface)); }
.hm-layer:nth-child(4) { border-color: color-mix(in srgb, var(--accent) 40%, var(--border-subtle)); }
.hm-layer-h { display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 700; font-size: 14px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-layer .hm-muted { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-layer-h svg { color: var(--accent); flex-shrink: 0; }
.hm-layer-lines { display: grid; gap: 8px; }
.hm-layer-lines i { display: block; height: 8px; border-radius: 4px; background: var(--bg-elevated); }

${/* ── ΑΥΤΟΜΑΤΙΣΜΟΙ ───────────────────────────────────────────────────── */''}
.hm-auto { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.hm-auto li { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr); column-gap: 16px; row-gap: 4px; align-items: start; padding: 24px; border-radius: 20px; background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--elev-1); }
.hm-auto-ico { grid-row: span 2; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 11%, transparent); color: var(--accent); }
.hm-auto b { font-size: 16px; font-weight: 700; letter-spacing: -0.015em; color: var(--text-primary); padding-right: 72px; }
.hm-auto span:not(.hm-auto-ico) { font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
.hm-state { position: absolute; top: 24px; right: 24px; font-style: normal; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 999px; color: var(--positive); background: color-mix(in srgb, var(--positive) 12%, transparent); }
.hm-state-soon { color: var(--warning); background: color-mix(in srgb, var(--warning) 14%, transparent); }
@media (max-width: 960px) {
  .hm-stack-wrap { grid-template-columns: minmax(0, 1fr); }
  .hm-auto { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .hm-auto { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .hm-auto li { padding: 16px; }
  .hm-state { top: 16px; right: 16px; }
  .hm-stack-stage { height: 400px; }
  .hm-layer { padding: 12px; }
  .hm-layer > :not(.hm-layer-h) { display: none; }
  .hm-stack { width: 62%; }
  .hm-aud-opt span { padding: 0 12px; font-size: 14px; }
}

${/* ── ΚΙΝΗΣΗ ─────────────────────────────────────────────────────────── */''}
@keyframes hmIn { from { opacity: 0; transform: translateY(48px) rotateX(18deg) rotateY(-14deg) scale(.94); } to { opacity: 1; transform: none; } }
@keyframes hmBob { from { transform: translateY(0); } to { transform: translateY(-12px); } }
@keyframes hmRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.hm-rise { animation: hmRise .7s cubic-bezier(.2,.7,.2,1) both; }
.hm-rise-2 { animation: hmRise .7s .08s cubic-bezier(.2,.7,.2,1) both; }
.hm-rise-3 { animation: hmRise .7s .16s cubic-bezier(.2,.7,.2,1) both; }
@media (prefers-reduced-motion: reduce) {
  .hm-phone-bob, .hm-plate .hm-phone-bob, .hm-rise, .hm-rise-2, .hm-rise-3 { animation: none; }
  .hm-phone, .hm-cta, .hm-plan, .hm-layer { transition: none; }
  .hm-stage > .hm-for { animation: none; }
}
:root[data-motion="reduce"] :is(.hm-phone-bob, .hm-rise, .hm-rise-2, .hm-rise-3) { animation: none; }

${/* ── ΠΛΑΤΗ ────────────────────────────────────────────────────────────
   Κάτω από τα 960 όλα σε μία στήλη: πρώτα το κείμενο, μετά η οθόνη. Τα πλωτά
   δελτία πλησιάζουν το τηλέφωνο ώστε να μένουν μέσα στην οθόνη. */''}
@media (max-width: 1240px) {
  .hm-float-a { left: -96px; } .hm-float-b { right: -96px; } .hm-float-c { left: -84px; }
}
@media (min-width: 961px) { .hm-h1 span { white-space: nowrap; } }
@media (max-width: 960px) {
  .hm-hero-in, .hm-feat, .hm-price { grid-template-columns: minmax(0, 1fr); }
  .hm-aud { margin-left: auto; margin-right: auto; }
  .hm-kicker { display: flex; width: fit-content; margin-left: auto; margin-right: auto; }
  .hm-hero-text { text-align: center; }
  .hm-lede { margin-left: auto; margin-right: auto; }
  .hm-ctas { justify-content: center; }
  .hm-feat-flip .hm-feat-text { order: 0; }
  .hm-stage { min-height: 0; padding: 8px 0 40px; }
}
@media (max-width: 640px) {
  .hm-h1 { font-size: clamp(36px, 10.4vw, 46px); }
  .hm-phone { --hm-w: 252px; }
  .hm-screen { zoom: .85; }
  .hm-phone-md .hm-phone { --hm-w: 240px; }
  .hm-phone-md .hm-screen { zoom: .81; }
  .hm-phone-wrap { --hm-rx: 6deg; --hm-ry: -14deg; }
  .hm-float { padding: 8px 11px 8px 8px; font-size: 12px; border-radius: 14px; }
  .hm-float small { font-size: 11px; }
  .hm-float-ico { width: 28px; height: 28px; border-radius: 9px; }
  .hm-float-a { left: -54px; top: 15%; }
  .hm-float-b { right: -58px; top: 50%; }
  .hm-float-c { display: none; }
  .hm-float-plate-r { right: -12px; }
  .hm-float-plate-l { left: -12px; }
  .hm-only-grid, .hm-plans { grid-template-columns: minmax(0, 1fr); }
  .hm-plate { border-radius: 24px; }
  .hm-cta { width: 100%; }
}
${/* ΣΤΑ 320 ΤΑ ΔΕΛΤΙΑ ΜΠΑΙΝΟΥΝ ΜΕΣΑ ΣΤΟ ΠΛΑΤΟΣ ΤΟΥ ΤΗΛΕΦΩΝΟΥ: με 34 εικονοστοιχεία
   ως την άκρη, κάθε προεξοχή βγαίνει από την οθόνη (e2e:rendered, 320×800). */''}
@media (max-width: 400px) {
  .hm-aud { display: flex; width: 100%; }
  .hm-aud-opt { flex: 1; min-width: 0; }
  .hm-aud-opt span { width: 100%; justify-content: center; padding: 0 4px; font-size: 13px; }
  .hm-stack { width: 58%; }
}
@media (max-width: 340px) {
  .hm-aud-opt span { font-size: 12px; padding: 0 2px; }
  .hm-float-a { left: -6px; }
  .hm-float-b { right: -6px; }
  .hm-float-plate-r { right: 4px; }
  .hm-float-plate-l { left: 4px; }
}
`}</style>
  );
}
