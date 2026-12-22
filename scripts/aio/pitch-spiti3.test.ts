// npx tsx scripts/aio/pitch-spiti3.test.ts
// Το δελτίο του «Σπίτι μου ΙΙΙ» είναι ίδιο με ό,τι βγάζει ο κώδικας σήμερα: αν
// αλλάξει όριο ή άρθρο στο lib/loans/spitiMou3.ts, το αρχείο ξαναγράφεται.
import { readFileSync } from 'node:fs';
import { pitchText, PITCH_FILE } from './pitch-spiti3';
import { SPITI_MOU_3_KYA } from '@/lib/loans/spitiMou3';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const text = pitchText();
ok(`${PITCH_FILE}: ίδιο με τον κώδικα (npx tsx scripts/aio/pitch-spiti3.ts)`, readFileSync(PITCH_FILE, 'utf8') === text);
ok('η ΚΥΑ με το ΦΕΚ της', text.includes(SPITI_MOU_3_KYA.label) && text.includes(SPITI_MOU_3_KYA.url));
ok('χωρίς «δωρεάν»', !/δωρεάν/i.test(text));
ok('χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(text));
ok('χωρίς υπερθετικά και ρητορικές ερωτήσεις στην αρχή', !/(επαναστατ|μοναδικ|εντυπωσιακ|κορυφαί|Ξέρατε)/i.test(text));

console.log(fail ? `✗ pitch-spiti3: ${fail} απέτυχαν από ${pass + fail}` : `✓ pitch-spiti3: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
