// npx tsx app/logistes/invitePreview.test.ts
//
// ΤΟ ΣΤΙΓΜΙΟΤΥΠΟ ΤΗΣ ΜΑΖΙΚΗΣ ΠΡΟΣΚΛΗΣΗΣ ΣΤΟ /logistes ΛΕΕΙ Ο,ΤΙ Η ΟΘΟΝΗ.
// Το μοντέλο της σελίδας δεν φορτώνει τον κώδικα της οθόνης (βάρος, Supabase)·
// εδώ ελέγχεται ότι κάθε λέξη του είναι λέξη της πραγματικής οθόνης, ότι το
// κουμπί μετρά όσες διευθύνσεις μετρά ο πραγματικός αναλυτής και ότι η πρόοδος
// της ανταμοιβής βγαίνει από το firmReward.ts.
import { readFileSync } from 'node:fs'
import { INVITE_PREVIEW, INVITE_WORDS_EL } from './invitePreview'
import { INVITE_WORDS_EN } from '../en/for-accountants/inviteWords'
import { parseEmailList, uniqueCount, INVITE_STATUS_LABEL, INVITE_BATCH } from '@/lib/data/accountantInvites'
import { INVITE_BATCH as BATCH_ONLY } from '@/lib/data/inviteBatch'
import { FIRM_REWARD_PROGRESS, FIRM_REWARD_PROGRESS_EN } from '@/lib/legal/billingWords'
import { ACCOUNTANT_EN } from '@/lib/i18n/en/app/accountant'
import { FIRM_REWARD_CLIENTS } from '@/lib/billing/firmReward'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const bulk = readFileSync('app/accountant/workspace/BulkInvite.tsx', 'utf8')
const EL = INVITE_WORDS_EL, EN = INVITE_WORDS_EN

// ── Οι λέξεις είναι της οθόνης ─────────────────────────────────────────────
ok('ελληνικά: τίτλος, πεδίο και CSV όπως στην οθόνη', [EL.title, EL.emails, EL.csv].every(w => bulk.includes(`'${w}'`)))
// κυριολεκτικό-πρότυπο: ψάχνουμε το κείμενο του κώδικα της οθόνης, όχι τιμή.
ok('ελληνικά: το κουμπί όπως στην οθόνη', bulk.includes('`Αποστολή σε ${count}`') && EL.sendTo(3) === 'Αποστολή σε 3')
// κυριολεκτικό-πρότυπο
ok('ελληνικά: «Στάλθηκαν Ν από Μ» όπως στην οθόνη', bulk.includes('`Στάλθηκαν ${sentCount}`') && EL.sentOf(2, 3) === 'Στάλθηκαν 2 από 3')
ok('ελληνικά: οι καταστάσεις της βάσης', INVITE_PREVIEW.rows.every(r => EL.status[r.status] === INVITE_STATUS_LABEL[r.status]))
const A = ACCOUNTANT_EN as unknown as Record<string, unknown> & { inviteStatus: Record<string, string>; sendTo: (n: number) => string; sentOf: (a: number, b: number) => string }
ok('αγγλικά: τίτλος, πεδίο και CSV του λεξικού', EN.title === A.inviteClients && EN.emails === A.emails && EN.csv === A.fromCsv)
ok('αγγλικά: κουμπί και αποτέλεσμα του λεξικού', EN.sendTo(3) === A.sendTo(3) && EN.sentOf(2, 3) === A.sentOf(2, 3))
ok('αγγλικά: οι καταστάσεις του λεξικού', INVITE_PREVIEW.rows.every(r => EN.status[r.status] === A.inviteStatus[r.status]))

// ── Τα δεδομένα του παραδείγματος ─────────────────────────────────────────
for (const lang of ['el', 'en'] as const) {
  const lines = INVITE_PREVIEW.lines[lang]
  const parsed = parseEmailList(lines.join('\n'))
  ok(`${lang}: ο αναλυτής της οθόνης βρίσκει όσες γραμμές έχει το παράδειγμα`, uniqueCount(parsed) === INVITE_PREVIEW.rows.length)
  ok(`${lang}: και ακριβώς τις διευθύνσεις των αποτελεσμάτων`, parsed.join() === INVITE_PREVIEW.rows.map(r => r.email).join())
}
ok('μόνο διευθύνσεις example: κανένα πραγματικό πρόσωπο', INVITE_PREVIEW.rows.every(r => r.email.endsWith('@example.gr')))
ok('το παράδειγμα δεν φτάνει τον στόχο: δείχνει πόσοι λείπουν', INVITE_PREVIEW.linked > 0 && INVITE_PREVIEW.linked < FIRM_REWARD_CLIENTS)

// ── Το όριο της μίας φοράς ζει σε αρχείο χωρίς εξαρτήσεις ─────────────────
ok('το όριο της μίας φοράς ζει στο inviteBatch.ts', INVITE_BATCH === BATCH_ONLY && BATCH_ONLY === 100)

// ── Η κάρτα της ανταμοιβής λέει ό,τι η οθόνη του γραφείου (FirmReward.tsx) ──
ok('ελληνικά: τίτλος, πρόοδος και κανόνας της οθόνης', EL.reward.title === FIRM_REWARD_PROGRESS.title
  && EL.reward.count(3) === FIRM_REWARD_PROGRESS.count.replace('{n}', '3') && EL.reward.rule === FIRM_REWARD_PROGRESS.rule)
ok('αγγλικά: τίτλος, πρόοδος και κανόνας της οθόνης', EN.reward.title === FIRM_REWARD_PROGRESS_EN.title
  && EN.reward.count(3) === FIRM_REWARD_PROGRESS_EN.count.replace('{n}', '3') && EN.reward.rule === FIRM_REWARD_PROGRESS_EN.rule)

console.log(`${fail ? '✗' : '✓'} στιγμιότυπο πρόσκλησης: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
