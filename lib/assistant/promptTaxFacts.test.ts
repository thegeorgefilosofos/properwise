// npx tsx lib/assistant/promptTaxFacts.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΝΩΣΗ ΤΗΣ ΝΟΑΣ ΔΕΝ ΕΧΕΙ ΣΥΝΤΕΛΕΣΤΕΣ ΚΑΙ ΚΛΙΜΑΚΕΣ ΦΟΡΟΥ (10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ως τότε το τεστ αυτό έλεγχε ότι οι κλίμακες και τα «επαληθευμένα
// παραδείγματα» του πακέτου φόρου συμφωνούσαν με τη μηχανή. Συμφωνούσαν, αλλά
// έδιναν στο μοντέλο τα υλικά για να κάνει πράξεις μόνο του. Τώρα τα ποσά τα
// δίνουν τα εργαλεία (lib/assistant/tools.ts) και ελέγχεται το ΑΝΤΙΘΕΤΟ: στο
// κείμενο που φτάνει στο μοντέλο δεν υπάρχει κανένας συντελεστής της μηχανής
// δίπλα σε λέξη φόρου, ούτε όριο κλιμακίου. Το scripts/guard-persona-tax-digits.mjs
// φυλά την πηγή από ψηφία με το χέρι· εδώ φυλάγονται και όσα θα έμπαιναν από
// τον κώδικα (`${…}`).
//
// Μένει ο κανόνας των μετρητών: κάθε πρόταση που λέει ότι τα μετρητά χάνουν
// την έκπτωση λέει και από πότε (Α.1187/2026, ΦΕΚ Β΄ 5590/17.09.2026).
// ═══════════════════════════════════════════════════════════════════════════
import { bracketsSentence } from '@/lib/facts/taxLimits';
import { KNOWLEDGE_PACKS, STABLE_KNOWLEDGE, packsFor } from '../../app/dashboard/components/assistantPersona';
import {
  RENTAL_TAX_BRACKETS_2026, RENTAL_TAX_BRACKETS_2025, BUSINESS_INCOME_BRACKETS_2026, BUSINESS_INCOME_BRACKETS_2025,
  CORPORATE_TAX_RATE_2026, ADVANCE_TAX_RATE_SOLE, ADVANCE_TAX_RATE_COMPANY, YOUTH_UP_TO_25_BRACKETS_2026,
  YOUTH_26_30_BRACKETS_2026, NEW_PROFESSIONAL_BRACKETS_2026, MUNICIPAL_ACCOM_TAX_RATE,
  FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT,
} from '../billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '../billing/presumptive';
import { fn, grDateOf } from '../core/format';
import { roundHalfUp } from '../core/money';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } };

const p = KNOWLEDGE_PACKS.tax;
// Η ΜΙΑ ΕΞΑΙΡΕΣΗ (#745): η κλίμακα ενοικίων ως πρόταση του `bracketsSentence`,
// από τα ίδια κλιμάκια που υπολογίζουν τον φόρο. Ελέγχεται στο 2 ότι είναι
// ακριβώς αυτή· οι έλεγχοι «κανένας συντελεστής» τρέχουν στο υπόλοιπο κείμενο.
const prose = bracketsSentence(RENTAL_TAX_BRACKETS_2026);
const withoutScale = (t: string) => t.split(prose).join('');
const flat = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sentencesOf = (pack: string) => pack.split(/(?<=[.·;])\s+/);
const TAX_WORD = /φορ|συντελεστ|κλιμακ|ενφια|φπα|τεκμαρτ|προκαταβολ|αφορολογητ|χαρτοσημ/;

// ── 1. ΚΑΝΕΝΑΣ ΣΥΝΤΕΛΕΣΤΗΣ ΤΗΣ ΜΗΧΑΝΗΣ ΔΙΠΛΑ ΣΕ ΛΕΞΗ ΦΟΡΟΥ ───────────────────
// Κάθε συντελεστής της greekTax, γραμμένος όπως θα τον έγραφε η πρόζα
// («15%», «15 %», «0,15»), δεν βρίσκεται σε καμία πρόταση φόρου της γνώσης.
{
  const rates = new Set<number>();
  for (const b of [RENTAL_TAX_BRACKETS_2026, RENTAL_TAX_BRACKETS_2025, BUSINESS_INCOME_BRACKETS_2026, BUSINESS_INCOME_BRACKETS_2025,
    YOUTH_UP_TO_25_BRACKETS_2026, YOUTH_26_30_BRACKETS_2026, NEW_PROFESSIONAL_BRACKETS_2026]) for (const x of b) rates.add(x.rate);
  for (const r of [CORPORATE_TAX_RATE_2026, ADVANCE_TAX_RATE_SOLE, ADVANCE_TAX_RATE_COMPANY, PRESUMPTIVE_DEDUCTION_RATE, MUNICIPAL_ACCOM_TAX_RATE]) rates.add(r);
  const taxSentences = sentencesOf(withoutScale(STABLE_KNOWLEDGE)).filter(s => TAX_WORD.test(flat(s)));
  ok('βρέθηκαν προτάσεις φόρου για έλεγχο', taxSentences.length > 20);
  const found: string[] = [];
  for (const r of rates) {
    const v = fn(roundHalfUp(r * 100, 2), Number.isInteger(roundHalfUp(r * 100, 2)) ? 0 : 2).replace(/,?0+$/, '');
    const re = new RegExp(`(?<![\\d.,])${v.replace(/[.,]/g, '[.,]')}\\s?%`);
    for (const s of taxSentences) if (re.test(s)) found.push(`${v}% στο «${s.slice(0, 70)}…»`);
  }
  ok(`κανένας συντελεστής φόρου στη γνώση${found.length ? `: ${found.slice(0, 5).join(' | ')}` : ''}`, found.length === 0);
}

// ── 2. ΚΑΝΕΝΑ ΟΡΙΟ ΚΛΙΜΑΚΙΟΥ ΜΕ ΕΥΡΩ ────────────────────────────────────────
{
  // Από τις 10/12/2026 η πρόταση βγαίνει από το `bracketsSentence` (guard-rental-brackets-prose).
  // ΜΙΑ ΑΝΑΜΕΝΟΜΕΝΗ ΤΙΜΗ ΓΡΑΜΜΕΝΗ ΜΕ ΤΟ ΧΕΡΙ (αξιολόγηση #745): αλλιώς η δοκιμή
  // ελέγχει τη συνάρτηση με τον εαυτό της. Πηγή: ν. 5246/2025, κλίμακα άρθρου 40
  // για εισοδήματα από 1/1/2026 (RENTAL_TAX_BRACKETS_2026).
  ok('η πρόταση της κλίμακας, όπως τη διαβάζει ο χρήστης', prose === '15% έως 12.000€, 25% έως 24.000€, 35% έως 36.000€ και 45% πάνω από αυτά');
  ok(`κλίμακα ενοικίων 2026: ${prose}`, p.includes(prose));
  const bounds = new Set<number>();
  for (const b of [RENTAL_TAX_BRACKETS_2026, RENTAL_TAX_BRACKETS_2025, BUSINESS_INCOME_BRACKETS_2026])
    for (const x of b) { if (x.from > 0) bounds.add(x.from); if (Number.isFinite(x.to)) bounds.add(x.to); }
  // Μόνο σε προτάσεις φόρου: το «≥10.000€» του νόμου για το ξέπλυμα δεν είναι κλιμάκιο.
  const taxText = sentencesOf(withoutScale(p)).filter(s => TAX_WORD.test(flat(s))).join(' ');
  const hits = [...bounds].filter(n => new RegExp(`(?<![\\d.])${fn(n).replace('.', '\\.')}\\s?€`).test(taxText));
  ok(`κανένα όριο κλιμακίου στο πακέτο φόρου${hits.length ? `: ${hits.join(', ')}` : ''}`, hits.length === 0);
}

// ── 3. ΤΑ ΕΡΓΑΛΕΙΑ ΣΤΗ ΘΕΣΗ ΤΩΝ ΑΡΙΘΜΩΝ ─────────────────────────────────────
ok('ο κανόνας των αριθμών είναι στη γνώση', /ΑΡΙΘΜΟΙ ΜΟΝΟ ΑΠΟ ΤΑ ΕΡΓΑΛΕΙΑ/.test(STABLE_KNOWLEDGE));
for (const t of ['get_enfia', 'get_rent_tax', 'list_deadlines', 'find_records', 'cite_law', 'propose_action'])
  ok(`η γνώση ονομάζει το ${t}`, STABLE_KNOWLEDGE.includes(t));
ok('το πακέτο φόρου στέλνει τον φόρο του χρήστη στο get_rent_tax', p.includes('get_rent_tax'));
ok('το πακέτο φόρου στέλνει τον ΕΝΦΙΑ στο get_enfia', p.includes('get_enfia'));

// ── 4. ΟΙ ΕΡΩΤΗΣΕΙΣ ΦΟΡΟΥ ΦΟΡΤΩΝΟΥΝ ΑΥΤΟ ΤΟ ΠΑΚΕΤΟ ────────────────────────
for (const q of [
  'Πόσο φόρο θα πληρώσω για ενοίκια 15.000€ τον χρόνο;',
  'Τι ΕΝΦΙΑ πληρώνει διαμέρισμα 80 τ.μ.;',
  'Έχω ατομική επιχείρηση με κέρδος 45.000€, πόσος είναι ο φόρος;',
  'Εισέπραξα 20.000€ ενοίκια το 2025, πόσο φόρο;',
]) ok(`«${q}» φορτώνει τον φόρο`, packsFor(q).includes('tax'));

// ── 5. ΜΕΤΡΗΤΑ: Η ΚΥΡΩΣΗ ΕΧΕΙ ΗΜΕΡΟΜΗΝΙΑ ──────────────────────────────────
{
  const from = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);
  const loses = (t: string) => /(100%|χωρις( την)?( τεκμαρτη)? εκπτωσ|χαν(ετ|ει|ουν)|δεν (της )?δινεται|σε ολο το|ολοκληρο το)/.test(t);
  const cashLoses = sentencesOf(p).filter(x => /μετρητ/.test(flat(x)) && loses(flat(x)));
  ok('βρέθηκε πρόταση που λέει ότι τα μετρητά χάνουν την έκπτωση', cashLoses.length >= 1);
  const undated = cashLoses.filter(x => !x.includes(from));
  ok(`κάθε τέτοια πρόταση λέει από πότε (${from})${undated.length ? `: ${undated.map(x => x.slice(0, 60)).join(' | ')}` : ''}`, undated.length === 0);
  ok('η μέθοδος των ενοικίων λέει από πότε μετρά ο τρόπος είσπραξης', sentencesOf(p).some(x => /φορολογητέο = ακαθάριστο/.test(x) && x.includes(from)));
}

console.log(fail === 0 ? `✓ promptTaxFacts: ${pass} έλεγχοι πέρασαν` : `✗ promptTaxFacts: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
