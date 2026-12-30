import { teamRefusal, withTeamGuard, teamRight, isTeamProperty, setTeamScope, EDITOR_TABLES, type TeamScope } from './teamGuard';
import { must } from './must';
import { syncInstalments, movesInstalments } from '../../app/dashboard/components/rentInstalments';
import { scopeOf, type TeamOrg } from '../data/team';
import { dbReason, failed, teamSay } from '../core/dbError';
import { dbReasonEn } from '../i18n/en/app/errors';
import { readFileSync, readdirSync } from 'node:fs';

let pass = 0, fail = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; return; }
  fail++; console.log(`✗ ${what}\n   βγήκε ${JSON.stringify(got)}\n   ήθελε ${JSON.stringify(want)}`);
};
const URL_ = 'https://x.supabase.co/rest/v1/';
const ro: TeamScope = { me: 'me', foreign: new Map([['p-read', false], ['p-edit', true]]), active: { canEdit: false } };
const ed: TeamScope = { ...ro, active: { canEdit: true } };
const own: TeamScope = { ...ro, active: null };
const r = (s: TeamScope | null, m: string, path: string, body?: unknown) => teamRefusal(s, m, URL_ + path, body === undefined ? undefined : JSON.stringify(body));

eq('χωρίς ομάδα δεν υπάρχει φύλακας', r(null, 'PATCH', 'expenses?property_id=eq.p-read'), null);
eq('ανάγνωση περνά πάντα', r(ro, 'GET', 'expenses?property_id=eq.p-read'), null);
eq('μόνο ανάγνωση: η αλλαγή αρνείται', r(ro, 'PATCH', 'expenses?property_id=eq.p-read&user_id=eq.o'), 'team_read_only');
eq('μόνο ανάγνωση, μόνο με id γραμμής', r(ro, 'DELETE', 'expenses?id=eq.42'), 'team_read_only');
eq('μόνο ανάγνωση: το ίδιο το ακίνητο', r(ro, 'PATCH', 'user_properties?id=eq.p-read'), 'team_read_only');
eq('δικό μου ακίνητο με ξένο ανοιχτό περνά', r(ro, 'PATCH', 'user_properties?id=eq.p-mine&user_id=eq.me'), null);
eq('δική μου γραμμή με ξένο ανοιχτό περνά', r(ro, 'PATCH', 'tenants?id=eq.7&user_id=eq.me'), null);
eq('επεξεργασία: υπάρχουσα δαπάνη περνά', r(ed, 'PATCH', 'expenses?property_id=eq.p-edit'), null);
eq('επεξεργασία: το ημερολόγιο είναι του ιδιοκτήτη', r(ed, 'PATCH', 'calendar_events?id=eq.9'), 'team_owner_only');
eq('νέα γραμμή με το δικό μου όνομα σε ξένο ακίνητο', r(own, 'POST', 'expenses', { user_id: 'me', property_id: 'p-edit' }), 'team_no_insert');
eq('δέσμη με μία ξένη γραμμή', r(own, 'POST', 'expenses?columns=a', [{ property_id: 'p-mine' }, { property_id: 'p-read' }]), 'team_no_insert');
eq('νέα γραμμή σε δικό μου', r(ed, 'POST', 'expenses', { user_id: 'me', property_id: 'p-mine' }), null);
eq('οι προτιμήσεις μου δεν αγγίζονται', r(ro, 'POST', 'onboarding_progress?on_conflict=user_id', { user_id: 'me' }), null);

// Οι πίνακες του συνεργάτη είναι ακριβώς όσοι έχουν πολιτική αλλαγής στη βάση.
{
  const dir = 'supabase/migrations/';
  const sql = readFileSync(dir + readdirSync(dir).find(f => f.startsWith('20261030110000'))!, 'utf8');
  const upd = [...sql.matchAll(/create policy upd_(\w+)[\s\S]*?;/gi)].filter(x => x[0].includes('org_editor_owner_ids')).map(x => x[1]).sort();
  eq('EDITOR_TABLES = πολιτικές upd_* με org_editor_owner_ids', [...EDITOR_TABLES].sort(), upd);
}

for (const code of ['team_read_only', 'team_no_insert', 'team_owner_only']) {
  const e = { code: '42501', message: code };
  eq(`${code}: λέει τον δικό του λόγο`, dbReason(e) !== dbReason({ code: '42501' }) && dbReasonEn(e) !== dbReasonEn({ code: '42501' }), true);
}

const team = { org_id: 'g', org_name: 'Γραφείο', owner_user_id: 'o', can_edit: true } as TeamOrg;
const props = [{ id: 'a', user_id: 'me' }, { id: 'b', user_id: 'o' }, { id: 'c', user_id: 'o' }];
eq('δικό μου: ο κάτοχος είμαι εγώ, χωρίς ομάδα', scopeOf(props[0], 'me', props, [team]), { ownerId: 'me', team: null, props: [props[0]] });
eq('της ομάδας: κάτοχος ο ιδιοκτήτης, μόνο τα δικά του', scopeOf(props[1], 'me', props, [team]), { ownerId: 'o', team, props: [props[1], props[2]] });
eq('χωρίς επιλογή: τα δικά μου', scopeOf(null, 'me', props, [team]).ownerId, 'me');

void (async () => {
  let sent = 0;
  const f = withTeamGuard((async () => { sent++; return new Response('[]'); }) as typeof fetch, () => ro);
  const res = await f(URL_ + 'expenses?id=eq.1', { method: 'PATCH', body: '{}' });
  eq('η άρνηση δεν φεύγει στο δίκτυο', [sent, res.status, (await res.json() as { code: string }).code], [0, 403, '42501']);
  // Η άρνηση όπως φτάνει στην οθόνη: φράση, ποτέ κωδικός, ακόμη και αν τυπωθεί αυτούσια.
  const said = await (await f(URL_ + 'expenses?id=eq.1', { method: 'PATCH', body: '{}' })).json() as { code: string; message: string; details: string };
  eq('το μήνυμα είναι φράση', [said.message, said.details], ['Στο ακίνητο της ομάδας έχεις μόνο ανάγνωση.', 'team_read_only']);
  eq('failed: ο λόγος, όχι «Δοκίμασε ξανά»', failed('Δεν αποθηκεύτηκε', said), 'Δεν αποθηκεύτηκε. Στο ακίνητο της ομάδας έχεις μόνο ανάγνωση.');
  eq('teamSay: φράση ή τίποτα', [teamSay(said), teamSay({ code: '42501', message: 'x' })], [said.message, null]);
  const thrown = await must(Promise.resolve({ data: null, error: said })).catch((e: unknown) => e);
  eq('και μέσα από το must', teamSay(thrown), said.message);
  const en = withTeamGuard((async () => new Response('[]')) as typeof fetch, () => ({ ...ro, say: { team_read_only: 'You can only view this team property.' } }));
  eq('στη γλώσσα της εφαρμογής', teamSay(await (await en(URL_ + 'expenses?id=eq.1', { method: 'PATCH', body: '{}' })).json()), 'You can only view this team property.');

  // Σε ακίνητο της ομάδας οι δόσεις δεν ζητούνται καν: η αποθήκευση του συνεργάτη δεν «αποτυγχάνει».
  let asked = 0;
  const db = { from: () => { asked++; return { upsert: async () => ({ error: { message: 'όχι' } }) }; } } as never;
  const lease = { id: 't', lease_start: '2026-01-01', lease_end: '2026-12-31', monthly_rent: 500, rent_due_day: 1 } as never;
  eq('δικαίωμα στο ανοιχτό ακίνητο', [teamRight(null), teamRight(own), teamRight(ed), teamRight(ro)], ['own', 'own', 'edit', 'read']);
  setTeamScope(ed);
  eq('ακίνητο της ομάδας', [isTeamProperty('p-edit'), isTeamProperty('p-mine')], [true, false]);
  eq('δόσεις σε ακίνητο της ομάδας: καμία εγγραφή, κανένα σφάλμα', [await syncInstalments(db, lease, 'p-edit', 'o'), asked], [{ requested: 0, error: '' }, 0]);
  eq('δόσεις σε δικό μου: ζητούνται', (await syncInstalments(db, lease, 'p-mine', 'me')).requested > 0, true);
  setTeamScope(null);
  const was = { monthly_rent: 500, lease_start: '2026-01-01', lease_end: null, rent_due_day: 1 } as never;
  eq('τηλέφωνο: οι δόσεις δεν αφορούν', movesInstalments(was, { ...(was as object), phone: '69' } as never), false);
  eq('ενοίκιο ή λήξη: το λέμε', [movesInstalments(was, { ...(was as object), monthly_rent: 520 } as never), movesInstalments(was, { ...(was as object), lease_end: '2027-01-01' } as never)], [true, true]);
  await f(URL_ + 'expenses?id=eq.1');
  eq('η ανάγνωση φεύγει', sent, 1);
  console.log(fail ? `✗ teamGuard: ${fail} απέτυχαν από ${pass + fail}` : `✓ teamGuard: ${pass} έλεγχοι πέρασαν`);
  if (fail) process.exit(1);
})();
