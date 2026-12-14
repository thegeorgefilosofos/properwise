// npx tsx app/annualWording.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΤΗΣΙΑ ΛΕΓΕΤΑΙ «ΛΙΓΟΤΕΡΟ» ΚΑΙ ΠΟΤΕ «ΔΩΡΕΑΝ»· Η ΦΡΑΣΗ ΕΙΝΑΙ ΑΚΡΙΒΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ανάθεση ιδιοκτήτη 14/12/2026 (έκθεση ιδρυτή, Τ5). Η αρχική, το /paketa και
// η κάρτα πακέτου έλεγαν «2 μήνες λιγότερο»· οι εικόνες και οι περιγραφές
// του εμπόρου «2 μήνες δωρεάν» και η Νόα δεν ήξερε τίποτα για την ετήσια.
//
// Η φράση στέκει μόνο αν κάθε πακέτο που πουλιέται έχει ετήσια ΑΚΡΙΒΩΣ
// ANNUAL_PAID_MONTHS × μηνιαία, στο λεπτό. Αν αλλάξει μία τιμή χωρίς την
// άλλη, η δοκιμή κοκκινίζει πριν η σελίδα πει κάτι ανακριβές.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { PLANS, SOLD_PAID_PLANS } from '@/lib/billing/plans';
import { ANNUAL_PAID_MONTHS } from '@/lib/billing/pricing';
import { ANNUAL_PILL, ANNUAL_PILL_EN, ANNUAL_AS_MONTHS } from '@/lib/legal/billingWords';
import { ANNUAL_EXACT_PLANS } from '@/lib/billing/pricing';
import { PLAN_ORDER } from '@/lib/billing/plans';
import { FAQ, FAQ_PRICE_Q } from './landingContent';
import { STABLE_KNOWLEDGE, KNOWLEDGE_PACKS } from './dashboard/components/assistantPersona';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('  ✗ ' + name); } };
const cents = (n: number) => Math.round(n * 100);
const SAVED = 12 - ANNUAL_PAID_MONTHS;

// ── Η αριθμητική: ετήσια = ANNUAL_PAID_MONTHS × μηνιαία, στο λεπτό ─────────
for (const id of SOLD_PAID_PLANS) {
  const p = PLANS[id];
  ok(`«${id}»: ετήσια ${p.priceAnnual} = ${ANNUAL_PAID_MONTHS} × ${p.priceMonthly}`,
    cents(p.priceAnnual) === cents(p.priceMonthly * ANNUAL_PAID_MONTHS));
  ok(`«${id}»: 12 μηνιαίες μείον την ετήσια = ${SAVED} μηνιαίες`,
    cents(p.priceMonthly * 12 - p.priceAnnual) === cents(p.priceMonthly * SAVED));
}

// ── Η φράση ─────────────────────────────────────────────────────────────────
const pill = ANNUAL_PILL(SAVED);
ok('η φράση λέει «λιγότερο»', /λιγότερο/.test(pill) && !/δωρεάν|δώρο/i.test(pill));
ok('η αγγλική λέει «less»', /less/.test(ANNUAL_PILL_EN(SAVED)) && !/free/i.test(ANNUAL_PILL_EN(SAVED)));

// ── Αρχική: ίδια φράση στη συχνή ερώτηση της τιμής ─────────────────────────
const faq = FAQ.find(f => f.q === FAQ_PRICE_Q)?.a ?? '';
ok('αρχική: η ερώτηση της τιμής λέει «λιγότερο»', faq.includes(`${SAVED} μήνες λιγότερο`) && !/μήνες δωρεάν|δωρεάν μήνες/.test(faq));

// ── Νόα: ξέρει την ετήσια και τη λέει με τα λόγια των Όρων ─────────────────
const noa = [STABLE_KNOWLEDGE, ...Object.values(KNOWLEDGE_PACKS ?? {})].join('\n');
// Η Νόα ζει και στον περιηγητή: δεν εισάγει το billingWords (θα έσερνε το
// `node:crypto` του εμπόρου). Λέει την ετήσια με τα λόγια των Όρων.
ok('Νόα: «χρεώνει λιγότερους», όχι δώρο', noa.includes('δεν χαρίζει μήνες, χρεώνει λιγότερους'));
ok('Νόα: η ετήσια ως πολλαπλάσιο του μηνιαίου', noa.includes(`κοστίζει ${ANNUAL_PAID_MONTHS} φορές το μηνιαίο ποσό`));
// Μόνο για τα πακέτα όπου είναι ακριβές: το «solo» (54,90 € ≠ 11 × 4,99 €) δεν ονομάζεται.
const annualLine = noa.split('\n').find(l => l.includes('ΕΤΗΣΙΑ ΧΡΕΩΣΗ')) ?? '';
ok('Νόα: η γραμμή της ετήσιας ονομάζει κάθε πακέτο που πουλιέται', SOLD_PAID_PLANS.every(id => annualLine.includes(`«${PLANS[id].name}»`)));
ok('Νόα: η γραμμή της ετήσιας δεν ονομάζει το «solo»', !annualLine.includes(`«${PLANS.solo.name}»`));

// ── Κατάστημα του εμπόρου: η γεννήτρια και τα κείμενά της ──────────────────
const gen = readFileSync('scripts/brand/store.ts', 'utf8');
ok('κατάστημα: η γεννήτρια παίρνει τη φράση από το billingWords', /ANNUAL_PILL\(/.test(gen) && !/\}\s*δωρεάν`/.test(gen));
const readme = readFileSync('docs/marketing/store/README.md', 'utf8');
ok('κατάστημα: καμία περιγραφή δεν λέει «μήνες δωρεάν»', !/μήνες δωρεάν|μήνας δωρεάν/.test(readme));
for (const id of SOLD_PAID_PLANS) {
  ok(`κατάστημα: «${id}» με την ετήσια τιμή του κώδικα`, readme.includes(`\`${PLANS[id].priceAnnual.toFixed(2)}\``));
}

// ── Η ΠΡΟΤΑΣΗ ΤΗΣ ΕΤΗΣΙΑΣ ΟΝΟΜΑΖΕΙ ΑΚΡΙΒΩΣ ΤΑ ΠΑΚΕΤΑ ΟΠΟΥ ΙΣΧΥΕΙ (έλεγχος SEO 14/12/2026) ──
// Το /llms.txt έλεγε «2 μήνες λιγότερο» για όλα, ενώ το «solo» έχει ετήσια 11 μηνών.
const exact = PLAN_ORDER.filter(id => id !== 'free' && SOLD_PAID_PLANS.includes(id)
  && cents(PLANS[id].priceAnnual) === cents(PLANS[id].priceMonthly * ANNUAL_PAID_MONTHS));
ok('ANNUAL_EXACT_PLANS = τα πακέτα που πουλιούνται με ετήσια 10 × μηνιαία', JSON.stringify([...ANNUAL_EXACT_PLANS].sort()) === JSON.stringify([...exact].sort()));
for (const id of PLAN_ORDER) {
  const named = ANNUAL_AS_MONTHS.includes(`«${PLANS[id].name}»`);
  ok(`ANNUAL_AS_MONTHS: «${id}» ${exact.includes(id) ? 'ονομάζεται' : 'δεν ονομάζεται'}`, named === exact.includes(id));
}
ok('ANNUAL_AS_MONTHS λέει τους μήνες από το ANNUAL_PAID_MONTHS', ANNUAL_AS_MONTHS.includes(`ως ${ANNUAL_PAID_MONTHS} μήνες`));
ok('ANNUAL_AS_MONTHS χωρίς κόμμα πριν από το «και»', !ANNUAL_AS_MONTHS.includes(',' + ' και'));
// Το «solo» έχει ετήσια άλλων μηνών: δεν επιτρέπεται να ονομαστεί.
ok('το «solo» δεν είναι 10 × μηνιαία', cents(PLANS.solo.priceAnnual) !== cents(PLANS.solo.priceMonthly * ANNUAL_PAID_MONTHS) && !ANNUAL_AS_MONTHS.includes(`«${PLANS.solo.name}»`));

console.log(`annualWording.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
