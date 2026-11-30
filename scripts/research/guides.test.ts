// npx tsx scripts/research/guides.test.ts
//
// Οδηγοί, σταθερές των υπολογιστών και νομικά κείμενα στο πλαίσιο της σάρωσης.
// Χωρίς δίκτυο: μόνο τα μητρώα του αποθετηρίου.
import * as ctx from './context';
import { TOPICS } from './config';
import { GUIDES } from '../../app/odigos/guides';
import { PUBLIC_TOOLS } from '../../lib/core/publicTools';
import { RENO_39B_CAP } from '../../lib/accounting/renovation39b';
import { ETMEAR } from '../../lib/energy/tariff';
import { DSTI_LIMIT } from '../../lib/loans/dstiLimit';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

type ItemsFor = (t: (typeof TOPICS)[keyof typeof TOPICS], read?: undefined, opts?: { day: number }) => ctx.Item[];
const itemsFor = ctx.itemsFor as unknown as ItemsFor;
const guideIds = (items: ctx.Item[]) => items.filter((i) => i.id.startsWith('guides/')).map((i) => i.id);

// ═══ ΟΙ ΟΔΗΓΟΙ ════════════════════════════════════════════════════════════
const slug = (href: string) => `guides/${href.replace('/odigos/', '')}`;
const taxGuides = GUIDES.filter((g) => g.topic !== 'agora').map((g) => slug(g.href));
const loanGuides = GUIDES.filter((g) => g.topic === 'agora').map((g) => slug(g.href));
ok('υπάρχουν φορολογικοί και δανειακοί οδηγοί', taxGuides.length > 0 && loanGuides.length > 0);

const covered = new Set<string>();
for (let day = 1; day <= 31; day++) {
  const ids = guideIds(itemsFor(TOPICS.daily, undefined, { day }));
  ids.forEach((id) => covered.add(id));
  if (day === 1) ok('daily: οδηγοί στο πλαίσιο', ids.length > 0);
  ok(`daily ημέρα ${day}: μόνο φορολογικοί οδηγοί`, ids.every((id) => taxGuides.includes(id)));
  const text = ctx.renderItems(itemsFor(TOPICS.daily, undefined, { day }));
  if (text.length > 12000) ok(`daily ημέρα ${day}: πλαίσιο έως 12.000 (${text.length})`, false);
}
ok('daily: σε έναν μήνα περνούν ΟΛΟΙ οι φορολογικοί οδηγοί', taxGuides.every((id) => covered.has(id)));
const d1 = guideIds(itemsFor(TOPICS.daily, undefined, { day: 1 }));
const d2 = guideIds(itemsFor(TOPICS.daily, undefined, { day: 2 }));
ok('daily: η εναλλαγή αλλάζει μέρα με τη μέρα', JSON.stringify(d1) !== JSON.stringify(d2) || taxGuides.length <= d1.length);
const weekly = guideIds(itemsFor(TOPICS.weekly, undefined, { day: 7 }));
ok('weekly: όλοι οι οδηγοί δανείων και προγραμμάτων', loanGuides.every((id) => weekly.includes(id)));
ok('weekly: κανένας φορολογικός', weekly.every((id) => loanGuides.includes(id)));
const spiti = itemsFor(TOPICS.weekly, undefined, { day: 7 }).find((i) => i.id.startsWith('guides/spiti-mou'));
ok('ο οδηγός φέρει τη δική του περιγραφή με τα ποσά της', !!spiti && spiti.current.length > 20);
ok('ο οδηγός δείχνει στη γραμμή του καταλόγου', !!spiti && /^app\/odigos\/guides\.ts:\d+$/.test(spiti.where));
ok('ο οδηγός έχει τη σελίδα του στα αρχεία', !!spiti && spiti.files.some((f) => f.startsWith('app/odigos/spiti-mou')));

// ═══ ΟΙ ΣΤΑΘΕΡΕΣ ΤΩΝ ΥΠΟΛΟΓΙΣΤΩΝ ═════════════════════════════════════════
const allTools = [...itemsFor(TOPICS.daily, undefined, { day: 1 }), ...itemsFor(TOPICS.weekly, undefined, { day: 1 }), ...itemsFor(TOPICS.tariffs, undefined, { day: 1 })].filter((i) => i.id.startsWith('tools/'));
ok('οι υπολογιστές έχουν τιμές, όχι μόνο όνομα', allTools.length > 0 && allTools.every((i) => i.current.length > 0));
const renoTool = allTools.find((i) => i.id === 'tools/ypologismos-ekptosis-anakainisis');
ok('ανακαίνιση: το όριο από τον κώδικα', !!renoTool && renoTool.current.includes(String(RENO_39B_CAP)));
const power = allTools.find((i) => i.id === 'tools/sygkrisi-timologion-revmatos');
ok('ρεύμα: το ΕΤΜΕΑΡ από τον κώδικα', !!power && power.current.includes(String(ETMEAR)));
const loan = allTools.find((i) => i.id === 'tools/ypologismos-stegastikou-daneiou');
ok('στεγαστικό: το όριο δόσης/εισοδήματος από τον κώδικα', !!loan && loan.current.includes(`${DSTI_LIMIT.firstTimeBuyer * 100}%`));
const facts = (ctx as unknown as Record<string, unknown>).TOOL_FACTS as Record<string, () => string> | undefined;
ok('κάθε δημόσιος υπολογιστής έχει σταθερές', !!facts && PUBLIC_TOOLS.every((t) => typeof facts[t.href] === 'function'));

// ═══ ΝΟΜΙΚΑ ΚΕΙΜΕΝΑ ════════════════════════════════════════════════════════
ok('daily: καταναλωτικό δίκαιο, GDPR/ΑΠΔΠΧ, ηλεκτρονικό εμπόριο', /καταναλωτ/.test(TOPICS.daily.focus) && /GDPR|ΑΠΔΠΧ/.test(TOPICS.daily.focus) && /ηλεκτρονικ/.test(TOPICS.daily.focus));
ok('daily: η ΑΠΔΠΧ στις πηγές', TOPICS.daily.sources.some((d) => d === 'dpa.gr'));
ok('η ΑΠΔΠΧ επίσημη πηγή', ctx.isOfficial('https://www.dpa.gr/el/enimerwtiko/nea', ctx.officialDomains()));

console.log(`\nresearch-guides: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
