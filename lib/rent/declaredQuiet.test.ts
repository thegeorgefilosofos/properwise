// npx tsx lib/rent/declaredQuiet.test.ts
import { DECLARED_QUIET_DAYS, waitsForConfirm } from './declaredQuiet';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const NOW = Date.parse('2026-12-29T06:00:00Z');
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

ok('φρέσκια δήλωση: σωπαίνει', waitsForConfirm({ tenant_declared: true, tenant_declared_at: ago(1) }, NOW));
ok('παλιά δήλωση χωρίς επιβεβαίωση: ξαναθυμίζει', !waitsForConfirm({ tenant_declared: true, tenant_declared_at: ago(DECLARED_QUIET_DAYS) }, NOW));
ok('χωρίς δήλωση: θυμίζει', !waitsForConfirm({ tenant_declared: false, tenant_declared_at: ago(1) }, NOW));
ok('δήλωση χωρίς ώρα: θυμίζει', !waitsForConfirm({ tenant_declared: true, tenant_declared_at: null }, NOW));
console.log(fail === 0 ? `✓ σιωπή μετά τη δήλωση: ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν`);
if (fail) process.exit(1);
