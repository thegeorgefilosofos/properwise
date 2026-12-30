// Κάθε ενέργεια που γράφεται στη Δραστηριότητα έχει φράση: η οθόνη τύπωνε «dpa_accepted».
import { execSync } from 'node:child_process';
import { activityLabel } from './activity';

const src = execSync("grep -rhoE \"logActivity\\([^)]*\" app lib components --include=*.ts --include=*.tsx", { encoding: 'utf8' });
const actions = new Set([...src.matchAll(/'([a-z]+_[a-z_]+)'/g)].map(m => m[1]));
actions.add('member_left'); // τη γράφει η leave_org (20261230239800)
const unknown = activityLabel({ action: 'x_y', metadata: {} } as never);
const bad = [...actions].filter(a => activityLabel({ action: a, metadata: {} } as never) === unknown);
if (actions.size < 10 || bad.length || unknown.includes('x_y')) { console.log(`✗ activity: χωρίς φράση ${bad.join(', ') || actions.size}`); process.exit(1); }
console.log(`✓ activity: ${actions.size} ενέργειες με φράση`);
