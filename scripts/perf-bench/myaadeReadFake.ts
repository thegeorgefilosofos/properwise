// ═══════════════════════════════════════════════════════════════════════════
// Ο ΑΝΑΓΝΩΣΤΗΣ ΤΟΥ Ε9 ΣΤΟΝ ΠΑΓΚΟ ΤΩΝ ΚΛΙΚ
// ─────────────────────────────────────────────────────────────────────────
// Η πρώτη είσοδος (E9Onboard.tsx) διαβάζει το PDF με το pdf.js σε worker. Στον
// πάγκο δεν υπάρχει worker ούτε πραγματικό Ε9, οπότε το build-klik.mjs βάζει
// αυτό το αρχείο στη θέση του `./myaadeRead`. Ο,τι κι αν διαλέξει ο άνθρωπος,
// «διαβάζεται» το συνθετικό Ε9 του e9Fixture.ts με δύο ακίνητα και περνά από
// τον ΠΡΑΓΜΑΤΙΚΟ αναλυτή (`parseE9`). Μετριέται η οθόνη, όχι ο αναγνώστης.
// ═══════════════════════════════════════════════════════════════════════════
import { parseE9 } from '@/lib/myaade/e9';
import { fakeE9Lines } from './e9Fixture';
import { parsePaperReply, type PaperProperty } from '@/lib/myaade/paper';
import type { MyAadeImport } from '@/lib/myaade/types';

export type FailureCode = 'too_big' | 'not_pdf' | 'encrypted' | 'no_text' | 'wrong_doc' | 'quota' | 'format' | 'big_photo';
export type Failure = { title: string; hint: string; info?: string; code?: FailureCode };
export type ReadStage =
  | { stage: 'photo' }
  | { stage: 'open' }
  | { stage: 'page'; page: number; pages: number }
  | { stage: 'parse' };
export type ReadOutcome = { ok: true; doc: MyAadeImport } | { ok: false; failure: Failure };

/** Ο λογαριασμός ρεύματος του πάγκου, όταν το όνομα του αρχείου το λέει. */
export async function readPropertyPaper(f: File, onStage: (s: ReadStage) => void): Promise<ReadOutcome | { ok: true; paper: PaperProperty }> {
  if (!/revma/.test(f.name)) return readMyaadeFile(f, onStage);
  onStage({ stage: 'photo' });
  const r = parsePaperReply({ doc: 'bill', place: { street: 'Οδός Παραδείγματος', no: '12', area: 'Αθήνα', tk: '10000', sqm: 84 } }, 2026);
  return r.status === 'paper' ? { ok: true, paper: r.paper } : { ok: false, failure: { title: 'Δεν βρήκαμε το ακίνητο', hint: '' } };
}

export async function readMyaadeFile(_f: File, onStage: (s: ReadStage) => void): Promise<ReadOutcome> {
  onStage({ stage: 'open' });
  const r = parseE9(fakeE9Lines([
    { n: 1, floor: '2', sqm: '84,20', built: '1978', street: ['ΟΔΟΣ', 'ΠΑΡΑΔΕΙΓΜΑΤΟΣ', ''] },
    { n: 2, floor: '0', sqm: '61,50', built: '1985' },
  ]));
  onStage({ stage: 'parse' });
  return r.status === 'ok' ? { ok: true, doc: r.doc } : { ok: false, failure: { title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' } };
}
