// ═══════════════════════════════════════════════════════════════════════════
// «ΣΠΙΤΙ ΜΟΥ ΙΙΙ»: ΚΑΤΑΛΟΓΟΣ ΚΑΙ ΝΟΑ ΛΕΝΕ ΤΟΥΣ ΟΡΟΥΣ ΤΗΣ ΚΥΑ, ΑΠΟ ΜΙΑ ΣΤΑΘΕΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Ως τις 22/12/2026 η κάρτα και η Νόα έλεγαν μόνο την ανακοίνωση της ΕΑΤ, με
// σήμα «ανακοίνωση, όχι ακόμη ΦΕΚ». Η ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄
// 7749/21.12.2026) όρισε τους όρους: τώρα βγαίνουν από το SPITI_MOU_3_TERMS. Η
// έναρξη των αιτήσεων και τα επιτόκια των τραπεζών δεν υπάρχουν ακόμη, άρα
// κανένα «δέχεται αιτήσεις» και καμία δόση.
// ═══════════════════════════════════════════════════════════════════════════
import { SPITI_MOU_3, spitiMou3Line } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K, spitiMou3TermLines } from '@/lib/loans/spitiMou3';
import { programStatus } from '@/lib/loans/programStatus';
import { PROGRAMS_NORM } from './TabLoanData';
import { KNOWLEDGE_PACKS, NAV_MAP } from './assistantPersona';

let pass = 0; const fail: string[] = [];
const ok = (what: string, cond: boolean) => { if (cond) pass++; else fail.push(what); };

// ── Ο κατάλογος ──
const card = PROGRAMS_NORM.find(p => p.id === 'spiti_mou_3');
ok('ο κατάλογος έχει κάρτα για το ΙΙΙ', !!card);
if (card) {
  const fields = [card.type, card.desc, card.howItWorks, card.extra, card.savingsExample, card.deadline,
    card.totalBudget, card.duration, ...card.criteria];
  const text = fields.join(' ');
  ok('όνομα «Σπίτι μου ΙΙΙ» από τη σταθερά', card.name === SPITI_MOU_3.name);
  ok('η περιγραφή είναι η πρόταση που λένε όλες οι οθόνες', card.desc === spitiMou3Line());
  ok('ο τύπος λέει την ΚΥΑ', card.type.includes(SPITI_MOU_3_KYA.number));
  ok('καμία «ανακοίνωση, όχι ακόμη ΦΕΚ»', !/όχι ακόμη ΦΕΚ|Αναμένεται ΚΥΑ|χωρίς επίσημους όρους/.test(text));
  ok('τα αριθμητικά πεδία από τη σταθερά', card.maxAmount === K.maxAmount.value && card.maxLtv === K.maxLtvPct.value
    && card.maxSqm === K.maxSqm.value && card.ageMin === K.ageMin.value && card.ageMax === K.ageMax.value);
  ok('τα κριτήρια είναι οι γραμμές της ΚΥΑ', card.criteria.length >= 5
    && card.criteria.every(c => spitiMou3TermLines().some(l => c === `${l.label}: ${l.text}`)));
  ok('πηγή το ΦΕΚ', card.url === SPITI_MOU_3_KYA.url);
  ok('επερχόμενο, δεν δέχεται αιτήσεις', !programStatus(card, new Date('2026-12-22T12:00:00')).acceptsApplications);
  ok('κανένα παράδειγμα δόσης', !/€\s*τον μήνα|δόση από/.test(card.savingsExample ?? ''));
}

// ── Η Νόα ──
const loans = KNOWLEDGE_PACKS.loans;
ok('η Νόα έχει την πρόταση κατάστασης', loans.includes(spitiMou3Line()));
ok('...τους όρους της ΚΥΑ με το άρθρο τους', spitiMou3TermLines().every(l => loans.includes(`${l.label}: ${l.text} (${l.ref})`)));
ok('...ρητή εντολή να μην υπολογίζει δόση', /ΔΕΝ υπολογίζεις δόση/.test(loans));
ok('...και να μη λέει ότι δέχεται αιτήσεις', /ΔΕΝ λες ότι δέχεται αιτήσεις/.test(loans));
ok('...καμία «ανακοίνωση, όχι ακόμη ΦΕΚ»', !/όχι ακόμη ΦΕΚ/.test(loans));
ok('ο χάρτης της Νόας ξέρει ότι το ΙΙΙ είναι στο Δάνειο',
  /ΙΙΙ/.test(NAV_MAP.find(n => n.id === 'loan')?.what ?? ''));

if (fail.length) { console.error(`\n✗ spitiMou3: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ' + f); process.exit(1); }
console.log(`✓ spitiMou3: ${pass} έλεγχοι πέρασαν`);
