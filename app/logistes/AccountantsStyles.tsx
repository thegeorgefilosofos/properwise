// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΣΤΥΛ ΤΗΣ ΣΕΛΙΔΑΣ ΤΩΝ ΛΟΓΙΣΤΩΝ (/logistes, /en/for-accountants)
// ─────────────────────────────────────────────────────────────────────────
// Η φιλοσοφία της αρχικής (app/HomeStyles.tsx): ουδέτερες επιφάνειες, λεπτές
// γραμμές, μία σκιά μόνο στο παράθυρο του παραδείγματος, μπλε μόνο στο κύριο
// κουμπί και στους συνδέσμους. Ιδια κλίμακα: 12 οι ετικέτες, 14–16 το σώμα,
// 20 οι τίτλοι στοιχείων, ρευστοί οι τίτλοι ενοτήτων. Ιδιο πλάτος (`--hc-max`)
// και ίδιο κάθετο κενό ανάμεσα στις ενότητες (`--hm-sec`).
//
// ΜΟΝΟ TOKENS: κάθε χρώμα είναι `var(--…)` ή `color-mix` πάνω σε token, οπότε
// το ίδιο φύλλο δίνει το φωτεινό και το σκούρο.
//
// ΤΙΠΟΤΑ ΔΕΝ ΠΕΦΤΕΙ ΠΑΝΩ ΣΕ ΑΛΛΟ: καμία απόλυτη θέση, οι πίνακες με στήλες
// σταθερού πλάτους για τα ποσά και `min-width: 0` σε κάθε στήλη πλέγματος.
// ═══════════════════════════════════════════════════════════════════════════
import { T } from '@/components/tokens';

export function AccountantsStyles() {
  return (
    <style>{`
.ac-wrap { max-width: var(--hc-max); margin: 0 auto; padding: 0 var(--pub-gutter); }
.ac-sec { padding: var(--hm-sec) 0 0; scroll-margin-top: 72px; }
.ac-over { margin: 0 0 14px; font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--text-tertiary); }
.ac-h2 { margin: 0 0 20px; font-size: clamp(28px, 3vw, 40px); font-weight: 600; letter-spacing: -0.042em; line-height: 1.1; color: var(--text-primary); text-wrap: balance; }
.ac-p { margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: var(--text-secondary); max-width: 34em; text-wrap: pretty; }
.ac-fine { margin: 16px 0 0; font-size: 14px; line-height: 1.6; color: var(--text-tertiary); max-width: 46em; text-wrap: pretty; }
.ac-head { margin: 0 0 40px; max-width: 46em; }
.ac-head .ac-h2 { margin: 0; }
.ac-head .ac-p { margin: 16px 0 0; }
${/* Η ΤΙΜΗ ΣΕ ΔΥΟ ΣΤΗΛΕΣ: τίτλος αριστερά, οι γραμμές της δεξιά, πάνω από την κάρτα
   του προγράμματος. Σε μία στήλη άφηνε κενό το δεξί μισό (αξιολόγηση). */''}
.ac-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px clamp(32px, 4vw, 64px); align-items: start; margin: 0 0 40px; }
.ac-split .ac-h2 { margin: 0; }
.ac-split .ac-p:last-child { margin-bottom: 0; }
@media (min-width: 1024px) { .ac-split > div:last-child { padding-top: 30px; } }
@media (max-width: 1023px) { .ac-split { grid-template-columns: minmax(0, 1fr); } }

${/* ── HERO: τίτλος και κουμπί αριστερά, το παράθυρο του παραδείγματος δεξιά ── */''}
.ac-hero { padding: clamp(36px, 5vw, 72px) 0 0; }
.ac-hero-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 4vw, 64px); align-items: center; }
.ac-h1 { margin: 0; font-size: clamp(34px, 3.6vw, 52px); line-height: 1.04; font-weight: 600; letter-spacing: -0.05em; color: var(--text-primary); text-wrap: balance; }
.ac-lede { margin: 24px 0 32px; font-size: 16px; line-height: 1.6; color: var(--text-secondary); max-width: 34em; text-wrap: pretty; }
.ac-ctas { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 24px; }
.ac-cta { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 52px; padding: 0 26px; border-radius: 999px;
  background: var(--accent); color: var(--accent-text); text-decoration: none; font-size: 16px; font-weight: 600; letter-spacing: -0.01em;
  transition: transform var(--hm-fast) var(--hm-ease), filter var(--hm-fast) var(--hm-ease); }
.ac-cta:active { transform: scale(.98); }
@media (hover: hover) { .ac-cta:hover { filter: brightness(1.06); } }
.ac-cta:focus-visible, .ac-link:focus-visible, .ac-cta2:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 3px; }
:root[data-pub="dark"] .ac-cta { background: var(--cta-strong); color: var(--cta-strong-text); }
.ac-cta2 { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 24px; border-radius: 999px; text-decoration: none;
  font-size: 16px; font-weight: 600; color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-default); }
@media (hover: hover) { .ac-cta2:hover { background: color-mix(in srgb, var(--text-primary) 4%, transparent); } }
.ac-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; color: var(--accent); font-size: 15px; font-weight: 600; text-decoration: none; }
@media (hover: hover) { .ac-link:hover { text-decoration: underline; text-underline-offset: 4px; } }
.ac-trust { margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: var(--text-tertiary); }
.ac-trust span { display: inline-block; }

${/* ── ΤΟ ΠΑΡΑΘΥΡΟ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ: η πύλη όπως τη βλέπει ο λογιστής ── */''}
.ac-win { margin: 0; min-width: 0; border-radius: 16px; overflow: hidden; background: var(--bg-surface);
  box-shadow: 0 0 0 1px var(--hm-hair), 0 1px 2px color-mix(in srgb, var(--shadow-ink) 5%, transparent), 0 24px 48px -24px color-mix(in srgb, var(--shadow-ink) 18%, transparent); }
:root[data-pub="dark"] .ac-win { background: var(--bg-elevated); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-primary) 10%, transparent), 0 32px 80px -24px color-mix(in srgb, var(--shadow-ink) 70%, transparent); }
.ac-wbar { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 18px; border-bottom: 1px solid var(--hm-hair); font-size: 13px; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; }
.ac-wbar b { color: var(--text-primary); font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
.ac-wbody { padding: 20px 20px 18px; }
.ac-client { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; }
.ac-client-name { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); }
.ac-chip { display: inline-flex; align-items: center; min-height: 24px; padding: 0 10px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap;
  color: var(--text-primary); background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
.ac-meta { margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
${/* Ο πίνακας: ονομασία αριστερά, ποσά δεξιά σε στήλες σταθερού πλάτους. */''}
.ac-tbl { width: 100%; margin: 16px 0 0; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums; }
.ac-tbl th { padding: 0 0 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-tertiary); text-align: right; border-bottom: 1px solid var(--hm-hair); }
.ac-tbl th:first-child { text-align: left; }
.ac-tbl col.ac-num { width: 96px; }
.ac-tbl td { padding: 10px 0; vertical-align: top; font-size: 14px; line-height: 1.4; color: var(--text-primary); text-align: right; white-space: nowrap; border-bottom: 1px solid var(--hm-hair); }
.ac-tbl td:first-child { text-align: left; white-space: normal; padding-right: 12px; }
.ac-tbl td small { display: block; margin-top: 2px; font-size: 13px; color: var(--text-tertiary); }
.ac-tbl tfoot td { font-weight: 600; border-bottom: 0; padding-top: 12px; }
.ac-gaps { list-style: none; margin: 16px 0 0; padding: 0; }
.ac-gaps li { display: flex; gap: 10px; align-items: baseline; padding: 6px 0; font-size: 14px; line-height: 1.45; color: var(--text-secondary); }
.ac-gaps li::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 2px; transform: translateY(-2px); background: color-mix(in srgb, var(--text-primary) 25%, transparent); }
.ac-gaps li.ac-block { color: var(--text-primary); font-weight: 600; }
.ac-gaps li.ac-block::before { background: var(--text-primary); }
.ac-src { margin: 14px 0 0; font-size: 12px; line-height: 1.5; color: var(--text-tertiary); }

${/* ── ΤΟ ΓΡΑΦΕΙΟ: οι γραμμές σε μία στήλη και το στιγμιότυπο της πρόσκλησης ── */''}
.ac-two.ac-mid { align-items: center; }
.ac-rows.ac-rows1 { margin-top: 24px; }
.ac-rows.ac-rows1 > div { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 16px 0; }
.ac-inv-label { margin: 12px 0 6px; font-size: 13px; line-height: 1.5; color: var(--text-secondary); }
.ac-inv-box { display: grid; gap: 2px; padding: 10px 12px; border-radius: 10px; box-shadow: inset 0 0 0 1px var(--border-default);
  font-size: 14px; line-height: 1.5; color: var(--text-primary); overflow-wrap: anywhere; }
.ac-inv-act { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
.ac-inv-csv { font-size: 14px; font-weight: 600; color: var(--text-secondary); text-decoration: underline; text-underline-offset: 4px; text-decoration-color: var(--border-default); }
.ac-inv-btn { display: inline-flex; align-items: center; min-height: 36px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 600;
  color: var(--bg-surface); background: var(--text-primary); white-space: nowrap; }
.ac-inv-sent { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--hm-hair); }
.ac-inv-res { list-style: none; margin: 4px 0 0; padding: 0; }
.ac-inv-res li { display: flex; justify-content: space-between; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; padding: 8px 0; border-bottom: 1px solid var(--hm-hair); min-width: 0; }
.ac-inv-res li:last-child { border-bottom: 0; }
.ac-inv-res li > span:first-child { font-size: 14px; color: var(--text-primary); overflow-wrap: anywhere; min-width: 0; }
.ac-inv-res li > span:last-child { font-size: 13px; color: var(--text-tertiary); }
.ac-inv-res li > span.ac-inv-ok { color: var(--text-secondary); font-weight: 600; }
.ac-inv-reward { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--hm-hair); }
.ac-inv-count { margin: 6px 0 0; font-size: 16px; line-height: 1.4; font-weight: 600; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.ac-inv-bar { height: 6px; margin: 10px 0 8px; border-radius: 999px; overflow: hidden; background: var(--border-subtle); }
.ac-inv-bar > span { display: block; height: 100%; background: var(--text-primary); }
.ac-inv-togo { margin: 0; font-size: 14px; line-height: 1.5; color: var(--text-secondary); text-wrap: pretty; }

${/* ── Ο ΣΥΝΔΕΣΜΟΣ ΓΙΑ ΠΕΛΑΤΕΣ: η κάρτα του λογιστή και η σελίδα του πελάτη ── */''}
.ac-link-two { align-items: stretch; }
.ac-cl-url { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 0; padding: 8px 12px; border-radius: 10px;
  box-shadow: inset 0 0 0 1px var(--border-default); font-size: 14px; line-height: 1.4; color: var(--text-secondary); }
.ac-cl-url > span { white-space: nowrap; }
.ac-cl-code { padding: 2px 8px; border-radius: 10px; font-family: ${T.font.mono}; font-weight: 600; letter-spacing: .02em; color: var(--text-primary);
  background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
.ac-cl-acts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
.ac-cl-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 12px; border-radius: 999px; font-size: 14px; font-weight: 600;
  color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-default); white-space: nowrap; }
@media (max-width: 1279px) { .ac-cl-acts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.ac-cl-preview { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; margin-top: 4px; font-size: 14px; font-weight: 600; color: var(--accent); }
.ac-cl-qr { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 16px; margin-top: 8px; padding-top: 16px; border-top: 1px solid var(--hm-hair); }
.ac-cl-qr-side { display: grid; justify-items: start; gap: 8px; min-width: 0; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
.ac-cl-msg { margin: 6px 0 0; padding: 12px 14px; border-radius: 10px; background: color-mix(in srgb, var(--text-primary) 4%, transparent);
  font-size: 14px; line-height: 1.55; color: var(--text-secondary); white-space: pre-line; overflow-wrap: anywhere; }
${/* Η σελίδα του πελάτη σε στενό παράθυρο, όπως στο κινητό του. */''}
.ac-phone { max-width: 440px; width: 100%; justify-self: center; }
.ac-phone-body { padding: 24px 22px 20px; }
.ac-phone .iv-h1 { font-size: clamp(28px, 3vw, 34px); }
.ac-phone .iv-from-v { font-size: 16px; }
.ac-phone .ac-lede { font-size: 15px; margin: 16px 0 20px; }
.ac-phone .ac-cta { min-height: 48px; padding: 0 22px; font-size: 15px; }
.ac-phone .ac-trust { font-size: 13px; }
.ac-link-rows { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 32px; margin-top: 40px; border-top: 0; }
.ac-link-rows > div { grid-template-columns: minmax(0, 1fr); gap: 4px; border-bottom: 0; border-top: 1px solid var(--hm-rule); padding: 18px 0 0; }
@media (max-width: 767px) { .ac-link-rows { grid-template-columns: minmax(0, 1fr); } .ac-link-rows > div { padding: 16px 0; } }

${/* ── ΤΑ ΕΞΙ ΠΟΥ ΠΑΙΡΝΕΙ Ο ΛΟΓΙΣΤΗΣ ΚΑΙ ΟΙ ΤΕΣΣΕΡΙΣ ΕΓΓΥΗΣΕΙΣ ─────────────── */''}
.ac-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; }
.ac-grid > li { display: grid; align-content: start; gap: 8px; padding-top: 20px; border-top: 1px solid var(--hm-rule); min-width: 0; }
.ac-grid svg { color: var(--text-primary); margin-bottom: 4px; }
.ac-grid h3 { margin: 0; font-size: 17px; line-height: 1.35; font-weight: 600; letter-spacing: -0.015em; color: var(--text-primary); }
.ac-grid p { margin: 0; font-size: 15px; line-height: 1.55; color: var(--text-secondary); text-wrap: pretty; }
.ac-grid.ac-four { grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 48px; }
@media (max-width: 1023px) { .ac-grid, .ac-grid.ac-four { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 599px) { .ac-grid, .ac-grid.ac-four { grid-template-columns: minmax(0, 1fr); gap: 24px; } }

${/* ── ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ ΤΗΣ ΠΡΟΣΒΑΣΗΣ, όπως το «Πώς δουλεύει» της αρχικής ── */''}
.ac-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; }
.ac-steps > li { display: grid; align-content: start; gap: 10px; padding-top: 20px; border-top: 1px solid var(--text-primary); min-width: 0; }
.ac-step-n { font-size: 13px; font-weight: 600; letter-spacing: .08em; font-variant-numeric: tabular-nums; color: var(--accent); }
.ac-steps h3 { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 600; letter-spacing: -0.02em; color: var(--text-primary); text-wrap: balance; }
.ac-steps p { margin: 0; font-size: 16px; line-height: 1.55; color: var(--text-secondary); text-wrap: pretty; }
@media (max-width: 767px) { .ac-steps { grid-template-columns: minmax(0, 1fr); gap: 28px; } }

${/* ── ΚΕΙΜΕΝΟ ΚΑΙ ΑΝΤΙΚΕΙΜΕΝΟ ΔΙΠΛΑ: ο φάκελος, η τιμή ─────────────────── */''}
.ac-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 4vw, 64px); align-items: start; }
@media (max-width: 1023px) { .ac-hero-in, .ac-two { grid-template-columns: minmax(0, 1fr); } }
.ac-card { margin: 0; padding: clamp(18px, 3vw, 28px); border-radius: 16px; background: var(--bg-surface); box-shadow: inset 0 0 0 1px var(--hm-hair); min-width: 0; }
:root[data-pub="dark"] .ac-card { background: var(--bg-elevated); }
.ac-card-h { margin: 0 0 4px; font-size: 13px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-tertiary); }
.ac-tree { list-style: none; margin: 8px 0 0; padding: 0; }
.ac-tree li { display: grid; gap: 4px; padding: 12px 0; border-top: 1px solid var(--hm-hair); min-width: 0; }
.ac-tree li:first-child { border-top: 0; }
.ac-tree li.ac-sub { padding-left: 20px; }
.ac-tree code { font-family: ${T.font.mono}; font-size: 14px; font-weight: 600; color: var(--text-primary); overflow-wrap: anywhere; }
.ac-tree span { font-size: 14px; line-height: 1.5; color: var(--text-secondary); }

${/* ── ΓΡΑΜΜΕΣ ΕΤΙΚΕΤΑ-ΠΕΡΙΓΡΑΦΗ: τι έχει γίνει πριν φτάσει, το πρόγραμμα ── */''}
.ac-rows { margin: 0; padding: 0; border-top: 1px solid var(--hm-rule); }
.ac-rows > div { display: grid; align-content: start; grid-template-columns: minmax(0, 220px) minmax(0, 1fr); gap: 8px 32px; padding: 18px 0; border-bottom: 1px solid var(--hm-hair); }
.ac-rows dt { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.5; color: var(--text-primary); }
.ac-rows dd { margin: 0; font-size: 16px; line-height: 1.55; color: var(--text-secondary); text-wrap: pretty; }
@media (max-width: 599px) { .ac-rows > div { grid-template-columns: minmax(0, 1fr); gap: 4px; } }
.ac-card .ac-rows { border-top: 0; margin-top: 8px; }
.ac-card .ac-rows > div { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 14px 0; }
.ac-card .ac-rows > div:last-child { border-bottom: 0; }
.ac-card .ac-rows dt, .ac-card .ac-rows dd { font-size: 15px; }
.ac-card .ac-rows.ac-rows3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 32px; }
.ac-card .ac-rows.ac-rows3 > div { border-bottom: 0; border-top: 1px solid var(--hm-hair); padding: 16px 0 0; }
@media (max-width: 767px) { .ac-card .ac-rows.ac-rows3 { grid-template-columns: minmax(0, 1fr); } .ac-card .ac-rows.ac-rows3 > div { padding: 14px 0; } }

${/* ── ΤΟ ΚΛΕΙΣΙΜΟ ───────────────────────────────────────────────────────── */''}
.ac-final { padding: clamp(28px, 4vw, 48px); border-radius: 20px; background: var(--bg-surface); box-shadow: inset 0 0 0 1px var(--hm-hair); }
:root[data-pub="dark"] .ac-final { background: var(--bg-elevated); }
.ac-final { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px 48px; align-items: center; }
.ac-final .ac-h2 { margin-bottom: 12px; }
.ac-final .ac-p { margin: 0; }
.ac-final .ac-ctas { justify-content: flex-end; }
.ac-final-mail { grid-column: 1 / -1; margin: 0; padding-top: 20px; border-top: 1px solid var(--hm-hair); max-width: none; }
@media (max-width: 767px) { .ac-final { grid-template-columns: minmax(0, 1fr); } .ac-final .ac-ctas { justify-content: flex-start; } }
.ac-faq { margin-top: var(--hm-sec); }
`}</style>
  );
}
