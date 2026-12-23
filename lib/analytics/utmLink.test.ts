// npx tsx lib/analytics/utmLink.test.ts
//
// ΚΑΘΕ ΣΥΝΔΕΣΜΟΣ ΠΟΥ ΒΓΑΙΝΕΙ ΑΠΟ ΕΜΑΣ ΛΕΕΙ ΑΠΟ ΠΟΥ ΗΡΘΕ (23/12/2026). Οι
// αναρτήσεις του «Σπίτι μου ΙΙΙ» δεν είχαν utm: η επίσκεψη από τη στόρι και
// από το πρώτο σχόλιο έπεφταν στο ίδιο «instagram» κι ό,τι άνοιγε σε Safari
// από το YouTube μετρούσε «direct». Εδώ κλειδώνει ότι ο σύνδεσμος:
//   1. βγάζει την πηγή που διαβάζει η εγγραφή (lib/analytics/signupFunnel.ts),
//   2. φτάνει ολόκληρος στη μέτρηση (lib/analytics/pageUrl.ts),
//   3. κρατά τη διαδρομή και το #, χωρίς διπλό «?».
import { utmLink, postLinks, SHARE_UTM } from './utmLink';
import { signupSource } from './signupFunnel';
import { analyticsUrl } from './pageUrl';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) pass++; else { fail++; console.error(`✗ ${name}${extra ? ` (${extra})` : ''}`); }
};
const O = 'https://properwise.gr';
const UA = 'Mozilla/5.0 (Macintosh)';

{
  const u = utmLink(`${O}/spiti-mou-3`, { source: 'instagram', medium: 'story', campaign: 'spiti-mou-3', content: 'sticker' });
  ok('η σειρά των κλειδιών: source, medium, campaign, content', u === `${O}/spiti-mou-3?utm_source=instagram&utm_medium=story&utm_campaign=spiti-mou-3&utm_content=sticker`, u);
  ok('φτάνει ολόκληρος στη μέτρηση', analyticsUrl(u) === u);
}
{
  const u = utmLink(`${O}/ypologismos-stegastikou-daneiou#spiti-mou-3`, { source: 'facebook', medium: 'post', campaign: 'spiti-mou-3' });
  ok('το # μένει στο τέλος, μετά το query', u === `${O}/ypologismos-stegastikou-daneiou?utm_source=facebook&utm_medium=post&utm_campaign=spiti-mou-3#spiti-mou-3`, u);
}
{
  const u = utmLink(`${O}/ypologismos-stegastikou-daneiou?poso=180000`, { source: 'linkedin', medium: 'post', campaign: 'spiti-mou-3' });
  ok('υπάρχον query: κρατιέται, χωρίς δεύτερο «?»', u === `${O}/ypologismos-stegastikou-daneiou?poso=180000&utm_source=linkedin&utm_medium=post&utm_campaign=spiti-mou-3`, u);
}
{
  const u = utmLink('/spiti-mou-3', { source: 'youtube', medium: 'description', campaign: 'spiti-mou-3' });
  ok('σχετική διαδρομή μένει σχετική', u === '/spiti-mou-3?utm_source=youtube&utm_medium=description&utm_campaign=spiti-mou-3', u);
}
{
  const u = utmLink(`${O}/spiti-mou-3?utm_source=old&utm_medium=x`, { source: 'instagram', medium: 'comment', campaign: 'spiti-mou-3' });
  ok('παλιά utm αντικαθίστανται, δεν διπλασιάζονται', u === `${O}/spiti-mou-3?utm_source=instagram&utm_medium=comment&utm_campaign=spiti-mou-3`, u);
}

// Η πηγή που γράφει η εγγραφή, για κάθε κανάλι: καμία δεν πέφτει στο «other».
for (const src of ['instagram', 'facebook', 'linkedin', 'youtube', 'tiktok', 'x'] as const) {
  const u = utmLink(`${O}/spiti-mou-3`, { source: src, medium: 'post', campaign: 'spiti-mou-3' });
  const got = signupSource(UA, new URL(u).search, '', 'properwise.gr');
  ok(`utm_source=${src}: η εγγραφή γράφει «${src}»`, got === src, got);
}

// Οι σύνδεσμοι μιας ανάρτησης σε όλα τα κανάλια, από μία διαδρομή.
{
  const L = postLinks(`${O}/spiti-mou-3`, 'spiti-mou-3');
  const all = Object.values(L);
  ok('ένας σύνδεσμος ανά θέση ανάρτησης', all.length >= 7);
  ok('όλοι διαφορετικοί', new Set(all).size === all.length);
  ok('όλοι με την ίδια καμπάνια', all.every(u => new URL(u).searchParams.get('utm_campaign') === 'spiti-mou-3'));
  ok('στόρι Instagram: sticker', new URL(L.instagramStory).searchParams.get('utm_medium') === 'story');
  ok('πρώτο σχόλιο: comment', new URL(L.instagramComment).searchParams.get('utm_medium') === 'comment');
  ok('YouTube: description', new URL(L.youtubeDescription).searchParams.get('utm_medium') === 'description');
}

// Ο σύνδεσμος του κουμπιού «Κοινοποίηση»: δεν τον μπερδεύουμε με ανάρτηση.
ok('κοινοποίηση από τη σελίδα: utm_medium=share', SHARE_UTM.medium === 'share');

if (fail) { console.error(`\n✗ utmLink: ${fail} αποτυχίες`); process.exit(1); }
console.log(`✓ utmLink: ${pass} έλεγχοι πέρασαν`);
