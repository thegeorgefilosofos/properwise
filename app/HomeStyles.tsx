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
:root { --hm-bleed: 0px; --hm-sh-1: 0 0 0 1px color-mix(in srgb, var(--text-primary) 7%, transparent), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 6%, transparent), 0 12px 32px -12px color-mix(in srgb, var(--shadow-ink) 18%, transparent); --hm-ease: cubic-bezier(.16, 1, .3, 1); --hm-fast: 150ms; --hm-mid: 240ms; --hm-slow: 400ms; --hm-w: 296px; --hm-gut: clamp(20px, 4vw, 40px); }
.hm-root a { -webkit-tap-highlight-color: transparent; }

${/* ── HERO ─────────────────────────────────────────────────────────── */''}
.hm-hero { position: relative; overflow: clip; padding: clamp(32px, 4.4vw, 64px) 0 clamp(40px, 4.5vw, 64px); background: linear-gradient(180deg, var(--bg-surface), color-mix(in srgb, var(--bg-surface) 0%, transparent)); }
${/* Η διαβάθμιση του hero τελειώνει σε διαφάνεια, άρα ακριβώς στο φόντο της
   σελίδας από κάτω, χωρίς ραφή σε κανένα θέμα. */''}
.hm-hero-in { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 32px; align-items: center; }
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
.hm-trust { margin: 16px 0 0; font-size: 14px; line-height: 1.5; color: var(--text-tertiary); -webkit-hyphens: none; hyphens: none; }
.hm-trust-line { white-space: nowrap; }
.hm-trust-short { display: none; }
@media (max-width: 440px) { .hm-trust-long { display: none; } .hm-trust-short { display: inline; } }
@media (max-width: 379px) { .hm-trust { font-size: 13px; letter-spacing: -0.005em; } }
${/* Κάτω από τα 360 (πολύ στενές οθόνες) η γραμμή επιτρέπεται να αναδιπλωθεί. */''}
@media (max-width: 359px) { .hm-trust-line { white-space: normal; } }
.hm-link { color: var(--accent); font-weight: 600; text-decoration: none; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
.hm-link:hover { text-decoration: underline; text-underline-offset: 4px; }


${/* ── ΤΟ HERO: Η ΜΑΚΕΤΑ ΚΑΙ ΤΡΕΙΣ ΚΑΡΤΕΣ (v7) ───────────────────────────
   Η μακέτα είναι εικόνα (scripts/render-hero-model.mjs), κατάλευκη, χωρίς
   σημάδια. Τρεις κάρτες σε ελεύθερο χώρο, χωρίς γραμμές σύνδεσης.
   ΕΙΣΟΔΟΣ, 520ms ΤΟ ΠΟΛΥ: οι κάρτες ανεβαίνουν 4 εικ. με σβήσιμο, ανά 80ms
   (120, 200, 280 + 240). Με μειωμένη κίνηση η τελική εικόνα. Ο δείκτης
   γέρνει τη σκηνή ως ±3° στο HomeDepth, χωρίς transition. Στα 640 και κάτω
   όλα επίπεδα. */''}
.hm-stage > .hm-for-owner { width: 100%; }
@media (min-width: 1100px) { .hm-stage > .hm-for-owner { --hm-bleed: clamp(0px, calc((100vw - 1240px) / 2), 96px); width: calc(100% + var(--hm-bleed)); margin-right: calc(var(--hm-bleed) * -1); } }
.hm-survey { position: relative; margin: 0; width: 100%; perspective: 1600px; }
.hm-sv-tilt { position: relative; aspect-ratio: 640 / 560; transform-style: preserve-3d; }
/* Η φωτογραφία δεν έχει πλαίσιο: το γραφείο της είναι ήδη το χρώμα του hero
   και οι άκρες σβήνουν με μάσκα, ώστε η μακέτα να κάθεται πάνω στη σελίδα.
   Αριστερά η μάσκα είναι πιο φαρδιά: εκεί το κάδρο κόβει τον γείτονα. */
.hm-sv-board { position: absolute; inset: 0; }
.hm-sv-img { position: absolute; inset: 0; background: center / cover no-repeat;
  -webkit-mask-image: linear-gradient(180deg, transparent, black 10%, black 90%, transparent), linear-gradient(90deg, transparent, black 18%, black 93%, transparent);
  -webkit-mask-composite: source-in; mask-image: linear-gradient(180deg, transparent, black 10%, black 90%, transparent), linear-gradient(90deg, transparent, black 18%, black 93%, transparent); mask-composite: intersect;
  background-image: image-set(url("/home/maketa-light-1x.avif") type("image/avif") 1x, url("/home/maketa-light-2x.avif") type("image/avif") 2x, url("/home/maketa-light-1x.webp") type("image/webp") 1x, url("/home/maketa-light-2x.webp") type("image/webp") 2x); }
:root[data-pub="dark"] .hm-sv-img { background-image: image-set(url("/home/maketa-dark-1x.avif") type("image/avif") 1x, url("/home/maketa-dark-2x.avif") type("image/avif") 2x, url("/home/maketa-dark-1x.webp") type("image/webp") 1x, url("/home/maketa-dark-2x.webp") type("image/webp") 2x); }
.hm-sv-cards { position: absolute; inset: 0; pointer-events: none; }
${/* ΜΙΑ ΚΑΡΤΑ ΓΙΑ ΟΛΗ ΤΗ ΣΕΛΙΔΑ: ακτίνα 14, εσωτερικό 16/20, γραμμή 1 εικ.,
   δύο απαλές σκιές και λίγο θάμπωμα πίσω της. Ετικέτα σε μικρά κεφαλαία με
   αραίωση, ένα νούμερο με στοιχισμένα ψηφία, μία γκρι γραμμή. */''}
.hm-fact { position: absolute; width: max-content; max-width: 46%; box-sizing: border-box; padding: 16px 20px; border-radius: 14px; text-align: left; color: var(--text-primary);
  border: 1px solid color-mix(in srgb, var(--text-primary) 9%, transparent);
  background: color-mix(in srgb, var(--bg-surface) 84%, transparent); -webkit-backdrop-filter: blur(12px) saturate(1.2); backdrop-filter: blur(12px) saturate(1.2);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow-ink) 6%, transparent), 0 12px 32px color-mix(in srgb, var(--shadow-ink) 9%, transparent); }
.hm-fact-k { font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-tertiary); margin-bottom: 6px; }
.hm-fact-n { font-size: 26px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-fact-t { font-size: 15px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.3; }
.hm-fact-m { margin-top: 4px; font-size: 12px; line-height: 1.4; color: var(--text-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
${/* Στόχος αφής 44: το ύψος μεγαλώνει προς τα κάτω και το αρνητικό κάτω περιθώριο
   κρατά την κάρτα ίδια, χωρίς να πατά το ποσό από πάνω. */''}
.hm-fact-link { display: flex; align-items: flex-start; min-height: 44px; margin-bottom: -27px; pointer-events: auto; text-decoration: none; }
.hm-fact-link:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
${/* Το πάνω ζευγάρι καρτών έχει την ίδια κάτω ακμή. */''}
@media (min-width: 641px) { .hm-sv-cards :is(.hm-fact-0, .hm-fact-1) { min-height: 106px; } }
.hm-fact-sm { padding: 10px 14px; border-radius: 12px; width: auto; }
.hm-fact-sm .hm-fact-k { margin-bottom: 2px; }
.hm-fact-sm .hm-fact-n { font-size: 17px; }
:root[data-pub="dark"] .hm-fact { border-color: color-mix(in srgb, var(--text-primary) 12%, transparent); background: color-mix(in srgb, var(--bg-elevated) 82%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--text-primary) 6%, transparent), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 30%, transparent), 0 12px 32px color-mix(in srgb, var(--shadow-ink) 40%, transparent); }
@keyframes hmRise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: no-preference) {
  .hm-survey .hm-fact { animation: hmRise var(--hm-mid) var(--hm-ease) both; }
  .hm-fact-0 { animation-delay: 120ms; } .hm-fact-1 { animation-delay: 200ms; } .hm-fact-2 { animation-delay: 280ms; }
}
:root[data-motion="reduce"] .hm-fact { animation: none; }
@media (max-width: 640px) {
  .hm-survey { perspective: none; }
  .hm-sv-img { background-image: image-set(url("/home/maketa-m-light-1x.avif") type("image/avif") 1x, url("/home/maketa-m-light-2x.avif") type("image/avif") 2x, url("/home/maketa-m-light-1x.webp") type("image/webp") 1x, url("/home/maketa-m-light-2x.webp") type("image/webp") 2x); }
  :root[data-pub="dark"] .hm-sv-img { background-image: image-set(url("/home/maketa-m-dark-1x.avif") type("image/avif") 1x, url("/home/maketa-m-dark-2x.avif") type("image/avif") 2x, url("/home/maketa-m-dark-1x.webp") type("image/webp") 1x, url("/home/maketa-m-dark-2x.webp") type("image/webp") 2x); }
  .hm-sv-tilt { aspect-ratio: auto; }
  ${/* Στο κινητό η εικόνα κόβεται 12 % από πάνω (άδειο γραφείο), ώστε οι
     κάρτες να χωρούν πιο ψηλά. */''}
  .hm-sv-board { position: relative; aspect-ratio: 640 / 493; }
  .hm-sv-img { background-size: 100% auto; background-position: center bottom; }
  .hm-sv-cards { position: static; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; margin-top: 4px; }
  .hm-sv-cards .hm-fact { position: static; width: auto; max-width: none; padding: 14px 16px; }
  .hm-sv-cards .hm-fact-m { white-space: normal; }
  .hm-sv-cards .hm-fact-link { margin-bottom: -10px; }
  .hm-sv-cards .hm-fact-0 { grid-column: 1 / -1; }
  .hm-sv-cards .hm-fact-n { font-size: 20px; }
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
   κλίση είναι στατική. */''}
.hm-stage { position: relative; display: grid; place-items: center; }
.hm-phone-wrap { margin: 0; position: relative; display: grid; place-items: center; }
.hm-phone-bob { animation: hmIn var(--hm-slow) 320ms var(--hm-ease) both; }
${/* Αναλογίες iPhone (71,6 × 147,6 mm): πλάτος προς ύψος 1 : 2,06, πλαίσιο 3%,
   ακτίνη οθόνης 14% του πλάτους. Μία σκιά, όπως πέφτει από φως πάνω από τη
   συσκευή και μία λεπτή ακμή για το μέταλλο. Καμία κλίση, καμία αντανάκλαση. */''}
.hm-phone { --hm-w: 296px; position: relative; width: var(--hm-w); aspect-ratio: 1 / 2.06; }
.hm-phone-md .hm-phone { --hm-w: 276px; }
.hm-phone-md .hm-screen { zoom: .84; }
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
.hm-chip { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; background: color-mix(in srgb, var(--text-primary) 7%, transparent); color: var(--text-secondary); }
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
.hm-sec { position: relative; padding: clamp(48px, 4.6vw, 66px) 0; }
${/* ΡΥΘΜΟΣ ΕΝΟΤΗΤΩΝ (v7): ένας ρυθμός, ~130 εικ. ανάμεσα σε δύο ενότητες στα
   1440 (66 + 66). Τα 160 και 240 της πρώτης v7 άφηναν 250–300 εικ. κενό ανάμεσα
   στις ενότητες με τηλέφωνο. */''}
${/* Το μιλιμετρέ ζει μόνο μέσα στην εικόνα της μακέτας (v7, σχόλιο ιδιοκτήτη). */''}
.hm-steps { list-style: none; margin: 40px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; counter-reset: none; }
.hm-steps > li { position: relative; display: grid; align-content: start; gap: 8px; }
${/* Οι εικόνες των βημάτων: ίδια φωτογράφιση με το hero, χωρίς πλαίσιο, με
   σβησμένες άκρες. Οι κάρτες εμφανίζονται όταν η εικόνα
   μπαίνει στην οθόνη. */''}
.hm-vig { position: relative; aspect-ratio: 4 / 3; margin: 0 0 12px; }
@media (max-width: 640px) { .hm-vig { aspect-ratio: 16 / 9; } }
.hm-vig-img { position: absolute; inset: 0; background: center / cover no-repeat;
  -webkit-mask-image: linear-gradient(180deg, transparent, black 12%, black 88%, transparent), linear-gradient(90deg, transparent, black 8%, black 92%, transparent);
  -webkit-mask-composite: source-in; mask-image: linear-gradient(180deg, transparent, black 12%, black 88%, transparent), linear-gradient(90deg, transparent, black 8%, black 92%, transparent); mask-composite: intersect; }
.hm-vig-e9 { background-image: image-set(url("/home/vig-e9-light-1x.avif") type("image/avif") 1x, url("/home/vig-e9-light-2x.avif") type("image/avif") 2x, url("/home/vig-e9-light-1x.webp") type("image/webp") 1x, url("/home/vig-e9-light-2x.webp") type("image/webp") 2x); }
.hm-vig-model { background-image: image-set(url("/home/vig-model-light-1x.avif") type("image/avif") 1x, url("/home/vig-model-light-2x.avif") type("image/avif") 2x, url("/home/vig-model-light-1x.webp") type("image/webp") 1x, url("/home/vig-model-light-2x.webp") type("image/webp") 2x); }
:root[data-pub="dark"] .hm-vig-e9 { background-image: image-set(url("/home/vig-e9-dark-1x.avif") type("image/avif") 1x, url("/home/vig-e9-dark-2x.avif") type("image/avif") 2x, url("/home/vig-e9-dark-1x.webp") type("image/webp") 1x, url("/home/vig-e9-dark-2x.webp") type("image/webp") 2x); }
:root[data-pub="dark"] .hm-vig-model { background-image: image-set(url("/home/vig-model-dark-1x.avif") type("image/avif") 1x, url("/home/vig-model-dark-2x.avif") type("image/avif") 2x, url("/home/vig-model-dark-1x.webp") type("image/webp") 1x, url("/home/vig-model-dark-2x.webp") type("image/webp") 2x); }
.hm-vig .hm-fact { width: auto; }
.hm-vig-a { left: 3%; top: 6%; }
.hm-vig-b { left: auto; top: auto; right: 3%; bottom: 10%; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .hm-vig .hm-fact { animation: hmRise linear both; animation-timeline: view(); animation-range: entry 30% cover 45%; }
  }
}
:root[data-motion="reduce"] .hm-vig * { animation: none; }
.hm-step-n { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--accent); }
.hm-step-n::after { content: ''; width: 24px; height: 1px; background: color-mix(in srgb, var(--accent) 40%, transparent); }
.hm-step-t { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); }
.hm-step-d { margin: 0; font-size: 16px; line-height: 1.55; color: var(--text-secondary); max-width: 30em; text-wrap: wrap; }
@media (max-width: 760px) { .hm-steps { grid-template-columns: minmax(0, 1fr); gap: 24px; } }
.hm-sticky { display: none; }
@media (max-width: 640px) {
  .hm-sticky { display: block; position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; padding: 12px var(--hm-gut) calc(12px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--bg-base) 92%, transparent); border-top: 1px solid var(--border-subtle); transform: translateY(110%); }
  .hm-sticky .hm-cta { width: 100%; min-height: 52px; }
  ${/* Η μπάρα δεν σκεπάζει ποτέ το κείμενο του υποσέλιδου: χώρος από κάτω. */''}
  .hm-root footer { padding-bottom: calc(88px + env(safe-area-inset-bottom, 0px)); }
  ${/* Εμφανίζεται όταν έχει φύγει από την οθόνη η μακέτα με τις κάρτες της (όχι
     μόλις φύγει το κουμπί) και κρύβεται ξανά όσο φαίνεται το κλείσιμο, που έχει
     το ίδιο κουμπί. Δύο χρονολόγια προβολής, χωρίς JavaScript. */''}
  @supports (animation-timeline: view()) {
    .hm-root { timeline-scope: --hm-stage, --hm-end; }
    .hm-stage { view-timeline-name: --hm-stage; }
    .hm-final { view-timeline-name: --hm-end; }
    .hm-sticky { animation: hmSticky linear both, hmStickyOut linear both; animation-timeline: --hm-stage, --hm-end; animation-range: exit 60% exit 100%, entry 0% entry 40%; }
  }
}
@keyframes hmSticky { from { transform: translateY(110%); } to { transform: none; } }
@keyframes hmStickyOut { from { translate: 0 0; } to { translate: 0 110%; } }
${/* ΕΝΑ ΠΛΕΓΜΑ (v7, κριτική στοίχισης): κάθε ενότητα δύο στηλών μοιράζεται 6/6 με
   κενό 32, άρα η δεύτερη στήλη αρχίζει στο ίδιο x με τις στήλες του «Πώς δουλεύει». */''}
.hm-feat { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: center; }
.hm-feat-flip { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
@media (min-width: 961px) { .hm-feat-text { margin-bottom: 62px; } }
.hm-feat-flip .hm-feat-text { order: 2; }
.hm-plate {
  position: relative; isolation: isolate; display: grid; justify-items: center; align-items: start; height: clamp(400px, 34vw, 480px); padding-top: clamp(24px, 2.4vw, 32px);
  border-radius: 28px; overflow: clip;
  --hm-desk: image-set(url("/home/desk-light-1x.avif") type("image/avif") 1x, url("/home/desk-light-2x.avif") type("image/avif") 2x, url("/home/desk-light-1x.webp") type("image/webp") 1x, url("/home/desk-light-2x.webp") type("image/webp") 2x);
  -webkit-mask-image: linear-gradient(180deg, black 78%, transparent), linear-gradient(90deg, transparent, black 6%, black 94%, transparent); -webkit-mask-composite: source-in;
  mask-image: linear-gradient(180deg, black 78%, transparent), linear-gradient(90deg, transparent, black 6%, black 94%, transparent); mask-composite: intersect;
}
${/* Το γραφείο σε ψευδοστοιχείο, ώστε στην αντεστραμμένη ενότητα να καθρεφτίζεται
   και το φύλλο σχεδίου να μένει στην εξωτερική πλευρά, όχι στο κενό ανάμεσα. */''}
.hm-plate::before { content: ''; position: absolute; inset: 0; z-index: -1; background: center / cover no-repeat; background-image: var(--hm-desk); }
.hm-feat-flip .hm-plate::before { transform: scaleX(-1); }
${/* Το τηλέφωνο στέκεται στο ίδιο γραφείο με τη μακέτα: φως από πάνω αριστερά,
   σκιά κάτω δεξιά, όπως στις εικόνες της ιχνηλάτησης. */''}
:root[data-pub="dark"] .hm-plate { --hm-desk: image-set(url("/home/desk-dark-1x.avif") type("image/avif") 1x, url("/home/desk-dark-2x.avif") type("image/avif") 2x, url("/home/desk-dark-1x.webp") type("image/webp") 1x, url("/home/desk-dark-2x.webp") type("image/webp") 2x); }
.hm-plate .hm-phone-body { box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent),
    6px 10px 16px -8px color-mix(in srgb, var(--shadow-ink) 22%, transparent),
    28px 44px 72px -28px color-mix(in srgb, var(--shadow-ink) 34%, transparent); }
.hm-feat-flip .hm-plate .hm-phone-body { box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--text-tertiary) 55%, transparent),
    0 0 0 1px color-mix(in srgb, var(--text-primary) 8%, transparent),
    -6px 10px 16px -8px color-mix(in srgb, var(--shadow-ink) 22%, transparent),
    -28px 44px 72px -28px color-mix(in srgb, var(--shadow-ink) 34%, transparent); }
.hm-plate .hm-phone-bob { animation: none; }
${/* ── ΚΑΘΕ ΠΟΣΟ ΜΕ ΤΗΝ ΠΗΓΗ ΤΟΥ ΚΑΙ ΟΙ ΤΕΣΣΕΡΙΣ ΕΓΓΥΗΣΕΙΣ (v7) ────────────── */''}
.hm-proof { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 32px; align-items: start; padding: 32px 0; border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border-subtle); }
.hm-proof-h { margin: 0; font-size: clamp(24px, 2.4vw, 30px); font-weight: 600; letter-spacing: -0.035em; line-height: 1.15; color: var(--text-primary); text-wrap: balance; }
.hm-proof .hm-p { margin-bottom: 8px; }
.hm-proof .hm-link { min-height: 46px; }
.hm-sec4 { list-style: none; margin: 32px 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px 32px; }
.hm-sec4 li { display: grid; gap: 6px; align-content: start; color: var(--text-secondary); font-size: 14px; line-height: 1.5; }
.hm-sec4 svg { color: var(--accent); }
.hm-sec4 b { font-size: 15px; font-weight: 600; color: var(--text-primary); }
@media (max-width: 760px) { .hm-proof { grid-template-columns: minmax(0, 1fr); } .hm-sec4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
${/* Η πλάκα κόβει το τηλέφωνο στο κάτω άκρο επίτηδες· η μπάρα καρτελών, που θα
   έμενε μισή, δεν αποδίδεται εκεί, ώστε το κόψιμο να πέφτει σε άδεια οθόνη. */''}
.hm-plate .hm-tabs { display: none; }
.hm-over { margin: 0 0 16px; font-size: 13px; font-weight: 600; letter-spacing: .02em; color: var(--accent); }
.hm-soon { font-style: normal; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; color: var(--warning); background: color-mix(in srgb, var(--warning) 14%, transparent); }
.hm-h2 { font-size: clamp(30px, 3.2vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; margin: 0 0 24px; color: var(--text-primary); text-wrap: balance; }
.hm-p { font-size: clamp(16px, 1.4vw, 18px); line-height: 1.6; color: var(--text-secondary); margin: 0 0 16px; max-width: 32em; text-wrap: pretty; }
.hm-list { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 10px; }
.hm-list li { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; line-height: 1.45; color: var(--text-primary); }
.hm-list li > span:first-child { margin-top: 2px; }

${/* ── ΜΟΝΟ ΕΔΩ ─────────────────────────────────────────────────────── */''}

${/* ── Η ΤΙΜΗ ΜΕ ΜΙΑ ΜΑΤΙΑ ────────────────────────────────────────────── */''}
.hm-price { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: center; }
.hm-fine { font-size: 14px; line-height: 1.6; color: var(--text-tertiary); margin: 16px 0 0; }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────── */''}
.hm-final { position: relative; padding: clamp(80px, 7vw, 112px) 0; border-top: 1px solid var(--border-subtle); }
.hm-final .hm-h2 { max-width: 22ch; font-size: clamp(32px, 3.2vw, 46px); letter-spacing: -0.05em; line-height: 1.06; }
.hm-final .hm-p { margin-bottom: 32px; }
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
${/* ΣΤΑΥΡΟΕΙΔΗΣ ΜΕΤΑΒΑΣΗ, ΟΧΙ display (v7): οι τρεις εκδοχές κάθονται στο
   ίδιο κελί και αλλάζει μόνο η διαφάνεια. Η χορογραφία του hero τρέχει μία
   φορά: ένα display: none θα την ξεκινούσε από την αρχή σε κάθε αλλαγή. */''}
.hm-fade { display: grid; }
.hm-fade > .hm-for { grid-area: 1 / 1; transition: opacity var(--hm-mid) var(--hm-ease), visibility var(--hm-mid); }
.hm-for { opacity: 0; visibility: hidden; }
.hm-for-owner { opacity: 1; visibility: visible; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-owner, .hm-hero:has(#hm-aud-manager:checked) .hm-for-owner { opacity: 0; visibility: hidden; }
.hm-hero:has(#hm-aud-tenant:checked) .hm-for-tenant, .hm-hero:has(#hm-aud-manager:checked) .hm-for-manager { opacity: 1; visibility: visible; }
.hm-stage.hm-fade { place-items: center; }
${/* Το ύψος του hero το ορίζει η μακέτα: τα τηλέφωνα των άλλων αναγνωστών
   κάθονται από πάνω της χωρίς να το ψηλώνουν. Κάτω από τα 960 στοιβάζονται. */''}
@media (min-width: 961px) { .hm-stage.hm-fade > .hm-for:not(.hm-for-owner) { position: absolute; inset: 0; display: grid; place-items: center; } }
.hm-brand { display: grid; gap: 4px; }
.hm-brand-logo { display: grid; place-items: center; height: 56px; border-radius: 12px; border: 1px dashed var(--border-strong); font-weight: 700; color: var(--text-secondary); }

${/* ── ΑΥΤΟΜΑΤΙΣΜΟΙ ───────────────────────────────────────────────────── */''}
@media (max-width: 640px) {
  .hm-aud-opt span { padding: 0 12px; font-size: 14px; }
}


${/* ΟΙ ΓΡΑΜΜΕΣ ΤΩΝ ΠΑΚΕΤΩΝ ΣΕ ΕΝΑ ΠΛΕΓΜΑ (subgrid): οι υπότιτλοι ξεκινούν στο ίδιο
   x και τα ποσά έχουν μία δεξιά ακμή, με σταθερή θέση για το «/μήνα». */''}
.hm-plans { display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; column-gap: 14px; border-bottom: 1px solid var(--border-subtle); }
.hm-plan { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: baseline; gap: 4px 14px; padding: 20px 0; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-primary); }
.hm-plan-name { font-size: 17px; font-weight: 600; letter-spacing: -0.015em; }
.hm-plan-tag { font-size: 15px; color: var(--text-tertiary); text-wrap: balance; min-width: 0; }
.hm-plan-price { font-size: 20px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
.hm-plan-price small { display: inline-block; min-width: 3.4em; text-align: left; font-size: 14px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0; }
.hm-plan-from { font-size: 14px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0; }
.hm-plan-ghost { visibility: hidden; }
.hm-plan-on { position: relative; background: color-mix(in srgb, var(--accent) 4%, transparent); box-shadow: inset 2px 0 0 var(--accent); padding-left: 12px; margin-left: -12px; }
.hm-pill { display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: .02em; vertical-align: 2px; color: var(--text-secondary); background: color-mix(in srgb, var(--text-primary) 7%, transparent); }
.hm-pill-on { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
@media (hover: hover) { .hm-plan:hover .hm-plan-name { text-decoration: underline; text-underline-offset: 4px; } }
@media (max-width: 1180px) {
  .hm-plans { grid-template-columns: minmax(0, 1fr) max-content; }
  .hm-plan { grid-template-columns: subgrid; }
  .hm-plan-tag { grid-column: 1; grid-row: 2; }
  .hm-plan-price { grid-row: 1 / span 2; grid-column: 2; align-self: center; }
}

${/* ── Η ΝΟΑ ΩΣ ΑΠΟΣΠΑΣΜΑ: μεγάλη ερώτηση, απάντηση σε σώμα, λεζάντα. Καμία
   φούσκα συνομιλίας: διαβάζεται σαν παράθεμα σε άρθρο. */''}
.hm-noa { margin-top: 0; margin-bottom: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 32px; row-gap: 16px; padding-top: 32px; border-top: 1px solid var(--border-subtle); }
.hm-noa .hm-over { grid-column: 1; margin: 0; }
.hm-noa-q { grid-column: 1; margin: 0; font-size: clamp(30px, 3.2vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; color: var(--text-primary); text-wrap: balance; }
.hm-noa-a { grid-column: 2; grid-row: 1 / span 2; margin: 0; font-size: clamp(17px, 1.5vw, 20px); line-height: 1.6; color: var(--text-secondary); max-width: 36em; }
.hm-noa-cap { grid-column: 2; font-size: 14px; color: var(--text-tertiary); }
@media (max-width: 760px) {
  .hm-noa { grid-template-columns: minmax(0, 1fr); }
  .hm-noa .hm-over, .hm-noa-q, .hm-noa-a, .hm-noa-cap { grid-column: 1; grid-row: auto; }
}

${/* ── ΣΚΟΥΡΟ ΘΕΜΑ (v7, κριτική) ──────────────────────────────────────────
   Το κύριο κουμπί σε κορεσμένο μπλε με λευκό κείμενο, όπως στο φωτεινό: το
   απαλό γαλάζιο διαβαζόταν σαν απενεργοποιημένο. Η μακέτα λίγο πιο φωτεινή και
   ουδέτερη, το φύλλο σχεδίου κάτω από τα τηλέφωνα πιο αχνό. */''}
:root[data-pub="dark"] .hm-cta { background: var(--cta-strong); color: var(--cta-strong-text); }
:root[data-pub="dark"] .hm-sv-img { filter: brightness(1.06) saturate(.7); }
:root[data-pub="dark"] .hm-plate::before { opacity: .45; }
:root[data-pub="dark"] .hm-vig-img { filter: brightness(1.04) saturate(.75); }
${/* ── ΚΙΝΗΤΟ: ΕΝΑ ΚΟΥΜΠΙ ΣΤΗΝ ΠΡΩΤΗ ΟΘΟΝΗ (v7) ──────────────────────────────
   Στην αρχική το κουμπί εγγραφής της κεφαλίδας θα ήταν δεύτερο ίδιο κουμπί
   δίπλα σε αυτό του hero. Εδώ μόνο, κάτω από τα 640, η κεφαλίδα δείχνει τη
   «Σύνδεση» στη θέση του· την εγγραφή την κρατούν το hero και η κολλητή μπάρα. */''}
@media (max-width: 640px) {
  .hm-root .lp-nav-row > a.lp-cta.lp-primary { display: none !important; }
  ${/* Στο κινητό ο υπότιτλος ρέει ελεύθερα: το ρητό σπάσιμο άφηνε ορφανές λέξεις. */''}
  .hm-lede br { display: none; }
  .hm-root .lp-nav-row > a.lp-nav-link[data-xs-elsewhere="/login"] { display: inline-flex !important; }
}
${/* ── ΚΙΝΗΣΗ ─────────────────────────────────────────────────────────── */''}
@keyframes hmIn { from { transform: translateY(48px) rotateX(18deg) rotateY(-14deg) scale(.94); } to { transform: none; } }
@keyframes hmBob { from { transform: translateY(0); } to { transform: translateY(-12px); } }
@keyframes hmRise { from { transform: translateY(8px); } to { transform: none; } }
.hm-rise { animation: hmRise var(--hm-slow) var(--hm-ease) both; }
.hm-rise-2 { animation: hmRise var(--hm-slow) 60ms var(--hm-ease) both; }
${/* ΕΝΑ ΣΥΣΤΗΜΑ ΚΙΝΗΣΗΣ (v5). Είσοδος με κλιμάκωση στο hero, αποκάλυψη στην
   κύλιση με χρονολόγιο προβολής (χωρίς JavaScript) για κάθε στοιχείο των
   ενοτήτων, βάθος στα τηλέφωνα με χρονολόγιο προβολής. Παντού μόνο μετατόπιση: τίποτα
   δεν ξεκινά από μηδενική αδιαφάνεια, άρα ό,τι δεν κινηθεί φαίνεται κανονικά. */''}
@keyframes hmReveal { from { transform: perspective(1000px) translate3d(0, 16px, -24px); } to { transform: none; } }
.hm-root .lp-reveal { animation-name: hmReveal; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    :is(.hm-feat-text, .hm-noa, .hm-final > div) > *, .hm-steps > li, .hm-plan {
      animation: hmReveal linear both; animation-timeline: view(); animation-range: entry 0% cover 22%;
    }
    :is(.hm-feat-text, .hm-noa) > :nth-child(2), .hm-steps > li:nth-child(2) { animation-range: entry 4% cover 26%; }
    :is(.hm-feat-text, .hm-noa) > :nth-child(n+3), .hm-steps > li:nth-child(3) { animation-range: entry 8% cover 30%; }
  }
}
${/* Το βάθος των τηλεφώνων στην κύλιση, μόνο με χρονολόγιο προβολής (v7):
   κανένας ακροατής κύλισης σε JavaScript. */''}
@keyframes hmTilt { from { transform: perspective(1400px) rotateX(10deg) translateY(24px); } 50% { transform: none; } to { transform: perspective(1400px) rotateX(-6deg) translateY(-12px); } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) and (min-width: 641px) {
    .hm-plate .hm-phone { animation: hmTilt linear both; animation-timeline: view(); animation-range: cover 0% cover 100%; }
  }
}
.hm-link svg { transition: transform var(--hm-fast) var(--hm-ease); }
@media (hover: hover) { .hm-link:hover svg { transform: translateX(3px); } }
@media (prefers-reduced-motion: reduce) {
  .hm-phone-bob, .hm-rise, .hm-rise-2 { animation: none; }
  .hm-fade > .hm-for { transition: none; }
}
:root[data-motion="reduce"] :is(.hm-phone-bob, .hm-rise, .hm-rise-2, .lp-reveal, .hm-plate .hm-phone) { animation: none; }

${/* ── ΠΛΑΤΗ ────────────────────────────────────────────────────────────
   Κάτω από τα 960 όλα σε μία στήλη: πρώτα το κείμενο, μετά η οθόνη. Τα πλωτά
   δελτία πλησιάζουν το τηλέφωνο ώστε να μένουν μέσα στην οθόνη. */''}
@media (max-width: 1240px) {
}
${/* 641–960: η μακέτα κάτω από το κείμενο. Οι δύο πάνω κάρτες ανεβαίνουν λίγο
   πάνω από την εικόνα και χρειάζονται χώρο για να μην πατήσουν τη γραμμή
   εμπιστοσύνης. Κάτω από τα 640 οι κάρτες πάνε κάτω από την εικόνα. */''}
@media (min-width: 641px) and (max-width: 960px) { .hm-for-owner .hm-survey { margin-top: 56px; } }
@media (max-width: 960px) {
  .hm-hero-in, .hm-feat, .hm-price { grid-template-columns: minmax(0, 1fr); }
  .hm-feat-flip .hm-feat-text { order: 0; }
  .hm-stage { min-height: 0; padding: 8px 0 24px; }

}
@media (max-width: 640px) {
  .hm-h1 { font-size: clamp(28px, 8.7vw, 46px); }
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
