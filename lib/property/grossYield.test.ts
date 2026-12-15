import { grossYieldOf } from './grossYield';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) { pass++ } else { fail++; console.error('✗', name) } };
const near = (a: number | undefined, b: number) => a != null && Math.abs(a - b) < 1e-9;

// Η απόδοση ζητά μόνο μίσθωμα και αξία: καμία κατάσταση, κανένας φόρος. Ετσι η
// γραμμή της φαίνεται και όταν η κάρτα του φόρου δεν βγαίνει.
const m = grossYieldOf({ rent: 400, value: 185000, objValue: 96000 });
ok('εμπορική αξία πρώτη', m?.basis === 'market' && near(m?.pct, 400 * 12 / 185000 * 100));
const o = grossYieldOf({ rent: 400, value: null, objValue: 96000 });
ok('χωρίς εμπορική, η αντικειμενική', o?.basis === 'objective' && near(o?.pct, 400 * 12 / 96000 * 100));
ok('χωρίς μίσθωμα, τίποτα', grossYieldOf({ rent: null, value: 185000, objValue: null }) === null);
ok('χωρίς αξία, τίποτα', grossYieldOf({ rent: 400, value: null, objValue: null }) === null);
ok('μηδενική αξία, τίποτα', grossYieldOf({ rent: 400, value: 0, objValue: null }) === null);

console.log(`grossYield: ✓ ${pass} · ✗ ${fail}`);
if (fail) process.exit(1);
