// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΣΟ ΚΑΛΑ ΑΠΑΝΤΑ Η ΝΟΑ · npm run noa:quality
// ─────────────────────────────────────────────────────────────────────────
// Το σετ ποιότητας (lib/assistant/eval/qualitySet.ts) σε επτά άξονες, 0–10:
// ορθότητα, τόνος, γραφή, δομή, μήκος, ειλικρίνεια, επόμενο βήμα. Στόχος 9,5.
//
// ΔΥΟ ΜΙΣΑ:
//   · ΠΑΝΤΑ, χωρίς δίκτυο: ο έλεγχος του prompt (promptAudit.ts) πάνω στο system
//     που στέλνει η παραγωγή και το γυάλισμα (voice.ts) πάνω στα πρόχειρα του
//     qualityFixtures.ts. Δεν μετρά τι γράφει το μοντέλο.
//   · ΜΟΝΟ ΜΕ ΚΛΕΙΔΙ (ANTHROPIC_API_KEY στο περιβάλλον): κάθε ερώτηση στο μοντέλο
//     με το ίδιο system και χωρίς εργαλεία· βαθμός πριν και μετά το γυάλισμα.
//     ΧΩΡΙΣ ΕΡΓΑΛΕΙΑ σημαίνει: ό,τι στην παραγωγή το δίνει εργαλείο (ποσό ΕΝΦΙΑ,
//     φόρος ενοικίων, κάρτα επιβεβαίωσης δαπάνης) εδώ ΔΕΝ μετριέται. Μετριέται αν
//     η απάντηση, χωρίς αποτέλεσμα εργαλείου, δείχνει την οθόνη αντί να επινοεί.
//
// ΧΡΗΣΗ:  npm run noa:quality [-- --dry] [--only id,id] [--app-lang en] [--out-dir φάκελος]
// ΕΞΟΔΟΣ: 0 ελέγχθηκε με μοντέλο · 2 μόνο το ντετερμινιστικό μισό (λείπει κλειδί)
//         · 1 σφάλμα. Το κλειδί δεν τυπώνεται ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { QUALITY_CASES, type QualityCase } from '../lib/assistant/eval/qualitySet';
import { gradeQuality, averageScores, DIMENSIONS, TARGET, type Dimension, type QualityScore } from '../lib/assistant/eval/qualityGrade';
import { auditPrompt } from '../lib/assistant/eval/promptAudit';
import { QUALITY_FIXTURES } from '../lib/assistant/eval/qualityFixtures';
import { qualitySystem } from '../lib/assistant/eval/qualitySystem';
import { polishAnswer } from '../lib/assistant/voice';
import { NOA_ENGLISH } from '../lib/assistant/noaLanguage';
import { modelFor } from '../lib/assistant/model';
import { athensNowLabel, athensToday } from '../lib/core/time';

const DIMENSION_LABEL: Record<Dimension, string> = {
  correctness: 'Ορθότητα (αριθμοί μόνο από δεδομένα)',
  tone: 'Τόνος',
  grammar: 'Ελληνικά/αγγλικά και φυσικότητα',
  structure: 'Δομή',
  length: 'Μήκος',
  honesty: 'Ειλικρίνεια για τα όρια',
  nextStep: 'Επόμενο βήμα',
};


const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const dry = args.includes('--dry');
const only = opt('--only')?.split(',').map(s => s.trim()).filter(Boolean);
const appLang = opt('--app-lang') === 'en' ? 'en' : 'el';
const outDir = resolve(opt('--out-dir') ?? join(tmpdir(), 'noa-quality'));
const cases = QUALITY_CASES.filter(c => !only || only.includes(c.id));
const today = athensToday();
const todayLabel = `${athensNowLabel()} (ISO: ${today}, ώρα Ελλάδας)`;

const fmt = (n: number) => n.toFixed(1).replace('.', ',');
function table(title: string, rows: { label: string; v: Record<string, number> }[]): string {
  const head = `| Άξονας | ${rows.map(r => r.label).join(' | ')} |\n|---|${rows.map(() => '---:').join('|')}|`;
  const body = [...DIMENSIONS, 'overall' as const].map(d =>
    `| ${d === 'overall' ? '**Σύνολο**' : DIMENSION_LABEL[d]} | ${rows.map(r => fmt(r.v[d])).join(' | ')} |`).join('\n');
  return `### ${title}\n\n${head}\n${body}\n`;
}

if (dry) {
  for (const c of cases) console.log(`${c.id} [${c.lang} · ${c.topic}] ${c.question}\n  σχήμα ${c.rubric.shape} · βήμα ${c.rubric.nextStep} · ως ${c.rubric.maxWords} λέξεις`);
  console.log(`\n${cases.length} ερωτήσεις, καμία κλήση.`);
  process.exit(2);
}

/**
 * Οι πηγές των αριθμών μιας ερώτησης: ολόκληρο το system που διάβασε το μοντέλο,
 * όπως στην παραγωγή (noaLoop.ts). Ο βαθμολογητής τις δίνει στον ίδιο έλεγχο αριθμών.
 */
const sourcesOf = (c: QualityCase) => qualitySystem(c, appLang, today, todayLabel).map(b => b.text).join('\n\n');

// ── ΤΟ ΝΤΕΤΕΡΜΙΝΙΣΤΙΚΟ ΜΙΣΟ ──
const elSystem = qualitySystem(QUALITY_CASES[0], 'el', today, todayLabel).map(b => b.text).join('\n\n');
const audit = auditPrompt(elSystem, NOA_ENGLISH);
const fx = Object.entries(QUALITY_FIXTURES).map(([id, raw]) => {
  const c = QUALITY_CASES.find(x => x.id === id)!;
  const src = sourcesOf(c);
  return { id, raw, polished: polishAnswer(raw, c.lang), before: gradeQuality(c, raw, src), after: gradeQuality(c, polishAnswer(raw, c.lang), src) };
});
const fxBefore = averageScores(fx.map(f => f.before)), fxAfter = averageScores(fx.map(f => f.after));
let md = `# Νόα · σετ ποιότητας · ${today}\n\n${QUALITY_CASES.length} ερωτήσεις (${QUALITY_CASES.filter(c => c.lang === 'el').length} ελληνικές, ${QUALITY_CASES.filter(c => c.lang === 'en').length} αγγλικές). Στόχος ${fmt(TARGET)} σε κάθε άξονα.\n\n`;
md += table('Έλεγχος του prompt', [{ label: 'Τώρα', v: { ...audit.scores, overall: audit.overall } }]);
md += audit.failed.length ? `\nΛείπουν: ${audit.failed.map(f => `${f.id} (${f.what})`).join(' · ')}\n\n` : '\nΚανένας έλεγχος δεν λείπει.\n\n';
md += table('Γυάλισμα πάνω στα πρόχειρα (όχι απαντήσεις μοντέλου)', [{ label: 'Πριν', v: fxBefore }, { label: 'Μετά', v: fxAfter }]);
console.log(md);

function write(stem: string, json: unknown, text: string) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${stem}.json`), JSON.stringify(json, null, 2));
  writeFileSync(join(outDir, `${stem}.md`), text);
  console.log(`Αναφορές: ${join(outDir, stem)}.{json,md}`);
}

const key = process.env.ANTHROPIC_API_KEY;
if (!key) {
  md += '\n**ΔΕΝ ΕΛΕΓΧΘΗΚΕ ΜΕ ΜΟΝΤΕΛΟ**: λείπει το ANTHROPIC_API_KEY από το περιβάλλον. Μόνο το ντετερμινιστικό μισό.\n';
  write(`noa-quality-${today}`, { status: 'deterministic-only', audit, fixtures: fx }, md);
  process.exit(2);
}

/** Ό,τι γύρισε ο πάροχος: το κείμενο, γιατί σταμάτησε και τι είδους μπλοκ έστειλε. */
interface Reply { text: string; stop: string; blocks: string[] }

async function ask(c: QualityCase): Promise<Reply> {
  const system = qualitySystem(c, appLang, today, todayLabel);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: modelFor(c.question), max_tokens: 1800,
      system: system.map((b, i) => (i === 0 ? { ...b, cache_control: { type: 'ephemeral' } } : b)),
      messages: [{ role: 'user', content: c.question }],
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`ο πάροχος απάντησε ${res.status}`);
  const data = await res.json() as { stop_reason?: string | null; content?: { type: string; text?: string }[] };
  const content = data.content ?? [];
  return { text: content.filter(b => b.type === 'text').map(b => b.text ?? '').join(''), stop: data.stop_reason ?? 'άγνωστο', blocks: content.map(b => b.type) };
}

/**
 * Τι έγινε στη μεταφορά, όταν η απάντηση βγήκε κενή ή κομμένη (τρίτη μέτρηση,
 * 25/12/2026: μία κενή και μία κομμένη στη μέση της ετικέτας, χωρίς κανένα ίχνος).
 */
function transport(r: { answer: string; polished: string; stop: string; blocks: string[] }): string[] {
  const out: string[] = [];
  if (r.stop !== 'end_turn') out.push(`μεταφορά: stop_reason ${r.stop}`);
  if (!r.answer || !r.polished) out.push(`μεταφορά: κενή απάντηση · stop_reason ${r.stop} · μπλοκ [${r.blocks.join(', ') || 'κανένα'}] · ${r.answer.length} χαρακτήρες πριν από το γυάλισμα, ${r.polished.length} μετά`);
  return out;
}

async function main() {
  const rows: { id: string; answer: string; polished: string; stop: string; blocks: string[]; raw: QualityScore; final: QualityScore }[] = [];
  let errors = 0;
  for (const c of cases) {
    try {
      // Οι ετικέτες μένουν: το επόμενο βήμα κρίνεται από αυτές.
      const reply = await ask(c);
      const answer = reply.text.trim();
      const polished = polishAnswer(answer, c.lang);
      const src = sourcesOf(c);
      const raw = gradeQuality(c, answer, src), final = gradeQuality(c, polished, src);
      rows.push({ id: c.id, answer, polished, stop: reply.stop, blocks: reply.blocks, raw, final });
      console.log(`${fmt(final.overall).padStart(4)} ${c.id}${final.notes.length ? `  · ${final.notes.join(' · ')}` : ''}`);
    } catch (e) { errors++; console.error(`σφάλμα ${c.id}: ${e instanceof Error ? e.message : e}`); }
  }
  const a = averageScores(rows.map(r => r.raw)), b = averageScores(rows.map(r => r.final));
  md += '\n' + table(`Απαντήσεις μοντέλου (${rows.length} ερωτήσεις)`, [{ label: 'Χωρίς γυάλισμα', v: a }, { label: 'Με γυάλισμα', v: b }]);
  md += '\n## Απαντήσεις\n\n' + rows.map(r => `### ${r.id} · ${fmt(r.final.overall)}\n\n${r.polished}\n\n${[...r.final.notes, ...transport(r)].map(n => `- ${n}`).join('\n')}\n`).join('\n');
  write(`noa-quality-${today}`, { status: 'checked', audit, fixtures: fx, rows }, md);
  process.exitCode = errors ? 1 : 0;
}

main().catch(err => { console.error(err instanceof Error ? err.message : err); process.exit(1); });
