// npx tsx lib/data/portal.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΥΝΔΕΣΜΟΣ ΤΗΣ ΠΥΛΗΣ ΠΕΘΑΙΝΕ ΣΤΟΝ ΔΩΔΕΚΑΤΟ ΜΗΝΑ ΜΙΑΣ ΤΡΙΕΤΟΥΣ ΜΙΣΘΩΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ. Η `expires_at` γεννιέται `now() + 365 ημέρες` κι όλες οι
// συναρτήσεις της βάσης αρνούνται ληγμένο κουπόνι — σωστά. Καμία όμως διαδρομή
// της εφαρμογής δεν το ανανέωνε. Η ελληνική μίσθωση κατοικίας είναι τριετής
// κατ' ελάχιστο: στον δωδέκατο μήνα ο μισθωτής πατούσε ό,τι είχε στο κινητό
// του κι έβλεπε κενή σελίδα, χωρίς τίποτα να το πει στον ιδιοκτήτη.
//
// ΓΙΑΤΙ ΔΟΚΙΜΗ ΚΑΙ ΟΧΙ ΜΟΝΟ ΔΙΟΡΘΩΣΗ. Το `null` σημαίνει ΔΕΝ ΛΗΓΕΙ, όχι
// «έληξε» — οι συναρτήσεις της βάσης το δέχονται ρητά (`expires_at is null`).
// Μια μελλοντική «αυστηροποίηση» που θα το γύριζε σε «έληξε» θα έκοβε κάθε
// παλιά γραμμή, σιωπηλά, από την πλευρά του μισθωτή. Εδώ σπάει.
// ═══════════════════════════════════════════════════════════════════════════
import { daysLeft, needsRenewal, renew, rotate, reissue, LIFETIME_DAYS, RENEW_UNDER_DAYS, newPin, PIN_DIGITS, writePin, isMfaDenied, MFA_PIN_SAY, normalPayLink } from './portal';
import { REVOKE_PHOTOS_SAY } from './portal';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const fails: string[] = [];
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; fails.push(n); } };

const NOW = new Date('2026-09-10T12:00:00Z');
const inDays = (n: number) => new Date(NOW.getTime() + n * 86_400_000).toISOString();


// ── Ο ΣΥΝΔΕΣΜΟΣ ΠΛΗΡΩΜΗΣ (30/12/2026): το «abc» έβγαζε κουμπί «Πληρωμή τώρα» ──
ok('χωρίς https συμπληρώνεται', normalPayLink(' viva.gr/pay/x ') === 'https://viva.gr/pay/x' && normalPayLink('http://viva.gr/a') === 'https://viva.gr/a');
ok('κενό σβήνει τον σύνδεσμο', normalPayLink('  ') === null);
for (const bad of ['abc', 'javascript:alert(1)', 'https://localhost/x', 'ftp://viva.gr/x', 'https://a@viva.gr', 'https://10.0.0.1/x', 'viva gr'])
  ok(`απορρίπτεται: ${bad}`, normalPayLink(bad) === null);

// ── PIN ΑΠΟ ΠΡΟΕΠΙΛΟΓΗ (απόφαση ιδιοκτήτη 10/11/2026) ──────────────────────
{
  const p = newPin();
  ok('το PIN έχει PIN_DIGITS ψηφία', p.length === PIN_DIGITS && /^\d+$/.test(p));
  ok('έξι ψηφία, όχι τέσσερα', PIN_DIGITS === 6);
  // Οι τιμές ≥ 250 απορρίπτονται: με πηγή που δίνει μόνο 255 και μετά 3,
  // το αποτέλεσμα είναι μόνο τριάρια.
  let calls = 0;
  const skewed = (b: Uint8Array) => { b.fill(calls++ === 0 ? 255 : 3); return b; };
  ok('η απόρριψη κρατά τα ψηφία ισοπίθανα', newPin(skewed) === '333333' && calls === 2);
  const seen = new Set(Array.from({ length: 200 }, () => newPin()));
  ok('δεν επαναλαμβάνεται το ίδιο PIN', seen.size > 190);
  const ui = readFileSync('app/dashboard/components/PortalShare.tsx', 'utf8');
  ok('η πύλη γεννιέται με PIN από προεπιλογή', ui.includes('const [withPin, setWithPin] = useState(true);') && ui.includes('if (withPin) await addRandomPin(data.token)'));
  ok('το «Χωρίς κωδικό» λέει τι εκτίθεται', ui.includes('όποιος έχει τον σύνδεσμο βλέπει το IBAN πληρωμής και τα στοιχεία της μίσθωσης'));
  ok('ο παλιός σύνδεσμος χωρίς PIN παίρνει σύσταση με κουμπί', ui.includes('>Πρόσθεσε PIN</Btn>'));
  const data = readFileSync('lib/data/portal.ts', 'utf8');
  ok('το καθαρό PIN πάει μόνο στη set_portal_pin', !/pin_hash\s*:/.test(ui) && data.includes("db.rpc('set_portal_pin'"));
  ok('«Αντιγράφηκε» μόνο αφού το δεχτεί το πρόχειρο', ui.includes('await navigator.clipboard.writeText(freshPin)') && ui.includes("setPinCopy('failed')") && ui.includes('Δεν αντιγράφηκε, σημείωσέ το.'));
  ok('το PIN μένει επιλέξιμο ως κείμενο', ui.includes("userSelect: 'all'"));
  ok('νέος ενοικιαστής, νέο PIN', /if \(pinSet\) \{\s*if \(await addRandomPin\(t\)\)/.test(ui));
  ok('χωρίς δεύτερο βήμα, το μήνυμα λέει πού ανοίγει', ui.includes('notifyError(portalStore.MFA_PIN_SAY)') && MFA_PIN_SAY.includes('«Ασφάλεια»'));
  ok('42501 είναι άρνηση δεύτερου βήματος', isMfaDenied({ code: '42501', message: 'x' }) && isMfaDenied({ message: 'mfa_required' }) && !isMfaDenied({ code: '23505' }) && !isMfaDenied(null));
}


// ── ΠΟΣΕΣ ΗΜΕΡΕΣ ΜΕΝΟΥΝ ────────────────────────────────────────────────────
ok('εκατό ημέρες μπροστά', daysLeft(inDays(100), NOW) === 100);
ok('μία ημέρα μπροστά', daysLeft(inDays(1), NOW) === 1);
ok('περασμένη λήξη δίνει αρνητικό', (daysLeft(inDays(-5), NOW) ?? 0) < 0);
ok('ΧΩΡΙΣ ΛΗΞΗ ΔΕΝ ΣΗΜΑΙΝΕΙ ΕΛΗΞΕ', daysLeft(null, NOW) === null);
ok('ούτε το κενό κείμενο', daysLeft('', NOW) === null);
ok('ούτε σκουπίδι σε ημερομηνία', daysLeft('χθες', NOW) === null);

// ── ΠΟΤΕ ΑΝΑΝΕΩΝΕΤΑΙ ───────────────────────────────────────────────────────
ok('φρέσκος σύνδεσμος δεν αγγίζεται', !needsRenewal(inDays(LIFETIME_DAYS), NOW));
ok('ακριβώς στο κατώφλι δεν αγγίζεται', !needsRenewal(inDays(RENEW_UNDER_DAYS), NOW));
ok('μία ημέρα κάτω από το κατώφλι ανανεώνεται', needsRenewal(inDays(RENEW_UNDER_DAYS - 1), NOW));
ok('ΚΑΙ Ο ΗΔΗ ΛΗΓΜΕΝΟΣ ΞΑΝΑΖΩΝΤΑΝΕΥΕΙ', needsRenewal(inDays(-30), NOW));
ok('γραμμή χωρίς λήξη μένει ήσυχη', !needsRenewal(null, NOW));

// ── ΤΙ ΓΡΑΦΕΤΑΙ ────────────────────────────────────────────────────────────
void (async () => {
  let wrote: Record<string, unknown> | null = null;
  const where: string[] = [];
  const db = {
    from: () => ({
      update(patch: Record<string, unknown>) {
        wrote = patch;
        const chain = { eq: (_c: string, v: string) => { where.push(v); return chain } };
        return chain as unknown as { eq: (c: string, v: string) => unknown };
      },
    }),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await renew(db as any, 'prop-1', 'user-1', NOW);
  const patch = wrote as { expires_at?: string } | null;
  ok('γράφεται ΜΟΝΟ η λήξη', !!patch && Object.keys(patch).length === 1 && 'expires_at' in patch);
  ok('κι το παράθυρο ξαναγεμίζει ολόκληρο', daysLeft(patch?.expires_at ?? null, NOW) === LIFETIME_DAYS);
  ok('η γραφή δένεται σε ακίνητο ΚΑΙ χρήστη', where.includes('prop-1') && where.includes('user-1'));

  // ── Η ΑΝΑΚΛΗΣΗ: ΝΕΟ ΚΟΥΠΟΝΙ, ΙΔΙΟΣ ΜΙΣΘΩΤΗΣ ─────────────────────────────
  // Ο σύνδεσμος που διέρρευσε (προωθημένο μήνυμα, χαμένο κινητό) σταματά να
  // ανοίγει χωρίς να αλλάξει μισθωτής. Γράφεται ΜΟΝΟ το κουπόνι.
  {
    let rot: Record<string, unknown> | null = null;
    const rw: string[] = [];
    const rdb = {
      from: () => ({
        update(p: Record<string, unknown>) {
          rot = p;
          const chain = { eq: (_c: string, v: string) => { rw.push(v); return chain }, select: () => ({ single: async () => ({ data: { token: 'x' }, error: null }) }) };
          return chain as unknown as { eq: (c: string, v: string) => unknown };
        },
      }),
    };
    await rotate(rdb as unknown as Parameters<typeof rotate>[0], 'prop-1', 'user-1', 'new-token-1234567890');
    const rp = rot as Record<string, unknown> | null;
    ok('η ανάκληση γράφει ΜΟΝΟ το κουπόνι', !!rp && Object.keys(rp).length === 1 && rp.token === 'new-token-1234567890');
    ok('η ανάκληση δένεται σε ακίνητο ΚΑΙ χρήστη', rw.includes('prop-1') && rw.includes('user-1'));
    // ── ΜΗΔΕΝ ΓΡΑΜΜΕΣ ΔΕΝ ΕΙΝΑΙ «ΑΝΑΚΛΗΘΗΚΕ» ──────────────────────────────
    // Το update χωρίς select γυρίζει error: null κι όταν δεν άγγιξε τίποτα
    // (RLS, λάθος ακίνητο). Η οθόνη έλεγε «ανακλήθηκε» ενώ ο παλιός σύνδεσμος
    // άνοιγε κανονικά. Τώρα ζητείται η γραμμή πίσω και η απουσία της είναι σφάλμα.
    const rowsDb = (data: unknown, error: unknown = null) => ({
      from: () => ({
        update() {
          const chain = {
            eq: () => chain,
            select: () => ({ single: async () => ({ data, error }) }),
          };
          return chain;
        },
      }),
    }) as unknown as Parameters<typeof rotate>[0];
    const r0 = await rotate(rowsDb(null, { code: 'PGRST116', message: 'no rows' }), 'p', 'u', 'tok-aaaaaaaaaaaaaaaa');
    ok('ανάκληση χωρίς γραμμή: σφάλμα', !!r0.error);
    const r0b = await rotate(rowsDb(null, null), 'p', 'u', 'tok-aaaaaaaaaaaaaaaa');
    ok('ανάκληση χωρίς δεδομένα και χωρίς σφάλμα: πάλι σφάλμα', !!r0b.error);
    const r1 = await rotate(rowsDb({ token: 'tok-aaaaaaaaaaaaaaaa' }), 'p', 'u', 'tok-aaaaaaaaaaaaaaaa');
    ok('ανάκληση με γραμμή: χωρίς σφάλμα', r1.error === null);
    const i0 = await reissue(rowsDb(null, null) as unknown as Parameters<typeof reissue>[0], 'p', 'u', 't', 'tok-bbbbbbbbbbbbbbbb');
    ok('νέα έκδοση χωρίς γραμμή: σφάλμα', !!i0.error);
    const i1 = await reissue(rowsDb({ token: 'tok-bbbbbbbbbbbbbbbb' }) as unknown as Parameters<typeof reissue>[0], 'p', 'u', 't', 'tok-bbbbbbbbbbbbbbbb');
    ok('νέα έκδοση με γραμμή: χωρίς σφάλμα', i1.error === null);

    const ui = readFileSync('app/dashboard/components/PortalShare.tsx', 'utf8');
    ok('η επιβεβαίωση δεν υπόσχεται αποστολή', !ui.includes('στέλνεται ξανά'));
    ok('η επιβεβαίωση λέει για τις φωτογραφίες από μία σταθερά', ui.includes('REVOKE_CONFIRM_SAY'));
    // Με το ιστορικό κουπονιών (20261211160000) οι φωτογραφίες του παλιού
    // συνδέσμου μένουν ορατές· η επιβεβαίωση το λέει χωρίς υπόσχεση για «επόμενη ενημέρωση».
    ok('η ανάκληση δεν κρύβει τις φωτογραφίες', !/επόμενη ενημέρωση|παύουν να φαίνονται/.test(REVOKE_PHOTOS_SAY) && /μένουν/.test(REVOKE_PHOTOS_SAY));
    ok('η οθόνη της πύλης έχει ανάκληση', ui.includes('portalStore.rotate('));
  }

  const fake = (res: { data?: unknown; error?: unknown }, thrown = false) => ({
    rpc: async () => { if (thrown) throw new Error('δίκτυο'); return res; },
  });
  const w = (f: unknown) => writePin(f as Parameters<typeof writePin>[0], 't', '123456');
  ok('PIN γράφτηκε', (await w(fake({ data: true, error: null }))).result === 'ok');
  ok('καμία δική σου γραμμή', (await w(fake({ data: false, error: null }))).result === 'none');
  ok('χωρίς δεύτερο βήμα', (await w(fake({ data: null, error: { code: '42501', message: 'mfa_required' } }))).result === 'mfa');
  ok('άλλο σφάλμα', (await w(fake({ data: null, error: { code: '23505', message: 'x' } }))).result === 'error');
  ok('δίκτυο που πέφτει', (await w(fake({}, true))).result === 'error');
  console.log(fail === 0 ? `✓ portal: ${pass} έλεγχοι πέρασαν` : `✗ portal: ${fail} απέτυχαν από ${pass + fail}\n  ${fails.join('\n  ')}`);
  if (fail > 0) process.exit(1);
})();
