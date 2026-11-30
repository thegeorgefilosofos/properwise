// ═══════════════════════════════════════════════════════════════════════════
// «N ΝΕΑ»: ΤΙ ΜΕΤΡΑ ΩΣ ΝΕΟ ΚΑΙ ΤΙ ΟΧΙ
// ═══════════════════════════════════════════════════════════════════════════
import { unseenNews, markSeen, newsLabel, pushNews, pushedNews, onNews, SEEN_CAP, type NewsItem } from './news';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const mail = (id: string): NewsItem => ({ key: `email:${id}`, kind: 'email', label: `Email ${id}`, tab: 'finances' });
const update: NewsItem = { key: 'update:abc', kind: 'update', label: 'Νέα έκδοση', run: () => {} };

// ── ΠΡΩΤΗ ΦΟΡΑ: ΤΙΠΟΤΑ ΝΕΟ ──────────────────────────────────────────────────
{
  const r = unseenNews([mail('1'), mail('2')], null);
  ok('πρώτη φορά: κανένα νέο', r.fresh.length === 0);
  ok('πρώτη φορά: όλα στη μνήμη', r.seen.join() === 'email:1,email:2');
}
{
  const r = unseenNews([mail('1'), update], null);
  ok('πρώτη φορά: η νέα έκδοση μετρά', r.fresh.length === 1 && r.fresh[0].kind === 'update');
  ok('πρώτη φορά: η νέα έκδοση δεν μπαίνει στη μνήμη', !r.seen.includes('update:abc'));
}

// ── ΜΕΤΑ: ΜΟΝΟ ΟΣΑ ΔΕΝ ΕΙΔΕ ─────────────────────────────────────────────────
{
  const r = unseenNews([mail('1'), mail('2'), mail('3')], ['email:1', 'email:2']);
  ok('ένα νέο', r.fresh.length === 1 && r.fresh[0].key === 'email:3');
  ok('η μνήμη δεν αλλάζει πριν ανοίξει η λίστα', r.seen.length === 2);
}
{
  const r = unseenNews([mail('1'), mail('1')], []);
  ok('διπλό κλειδί μετρά μία φορά', r.fresh.length === 1);
}

// ── ΤΟ ΑΝΟΙΓΜΑ ΤΑ ΣΗΜΕΙΩΝΕΙ ─────────────────────────────────────────────────
{
  const seen = markSeen(['email:1'], [mail('2'), update]);
  ok('άνοιγμα: το νέο γίνεται γνωστό', seen.includes('email:2'));
  ok('άνοιγμα: η νέα έκδοση μένει ώσπου να πατηθεί', !seen.includes('update:abc'));
  ok('άνοιγμα: μετά δεν είναι νέο', unseenNews([mail('1'), mail('2')], seen).fresh.length === 0);
}
{
  const many = Array.from({ length: SEEN_CAP + 10 }, (_, i) => `email:${i}`);
  const seen = markSeen(many, [mail('x')]);
  ok('η μνήμη έχει όριο', seen.length === SEEN_CAP && seen[seen.length - 1] === 'email:x');
}

// ── ΛΕΞΗ ────────────────────────────────────────────────────────────────────
ok('ενικός', newsLabel(1) === '1 νέο');
ok('πληθυντικός', newsLabel(3) === '3 νέα');

// ── Ο ΔΙΑΥΛΟΣ ───────────────────────────────────────────────────────────────
{
  let heard = 0;
  const off = onNews(() => { heard++; });
  pushNews(update);
  pushNews(update);
  off();
  pushNews({ ...update, key: 'update:def' });
  ok('ο διαυλος ειδοποιεί', heard === 2);
  ok('ίδιο κλειδί κρατιέται μία φορά', pushedNews().filter(i => i.key === 'update:abc').length === 1);
}

console.log(`home/news.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
