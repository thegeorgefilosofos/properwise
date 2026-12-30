// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ ΣΤΑ ΑΓΓΛΙΚΑ: ΚΑΤΑΛΟΓΟΣ (/en/topics/…)
// ─────────────────────────────────────────────────────────────────────────
// Ένα όνομα, ένας τίτλος και μία περιγραφή για κάθε κόμβο του app/thema/hubs.ts.
// Μέλη, κανόνες και ημερομηνία δεν ξαναγράφονται: τα δίνει ο ελληνικός κατάλογος
// και οι διευθύνσεις βγαίνουν από το lib/i18n/paths.ts. Ελαφρύ επίτηδες, όπως κι
// εκείνος: το διαβάζουν ο χάρτης και το /llms.txt.
// ═══════════════════════════════════════════════════════════════════════════
import { enPathFor } from '@/lib/i18n/paths';

export interface TopicCopyEn { label: string; title: string; desc: string }

/** Κλειδί: το slug του ελληνικού κόμβου. */
const TOPICS_EN: Readonly<Record<string, TopicCopyEn>> = {
  'forologia-enoikion': {
    label: 'Tax on rent',
    title: 'Tax on rent in Greece 2026: rates, deduction and form E2',
    desc: 'How rent is taxed in Greece in 2026: the brackets, the standard deduction and the bank rule, form E2 and rent increases, with guides and calculators.',
  },
  enfia: {
    label: 'ENFIA and deadlines',
    title: 'ENFIA 2026: calculation, installments and deadlines',
    desc: 'How Greece’s annual property tax is worked out, when each installment is due, how to get the certificate and which other deadlines an owner has.',
  },
  'vraxyxronia-misthosi': {
    label: 'Short-term rental',
    title: 'Short-term rental in Greece 2026: AMA, fees and tax',
    desc: 'What a short-term rental needs in Greece in 2026: the AMA number, the property requirements, the resilience fee per night and income tax, with sources.',
  },
  enoikiastes: {
    label: 'For tenants',
    title: 'Renting a home in Greece: increases, rebate and electricity',
    desc: 'For anyone who rents a home in Greece: how much the rent can go up, who gets the yearly rent rebate and which electricity tariff costs less.',
  },
};

/** Το αγγλικό όνομα ενός κόμβου μαζί με τη διεύθυνσή του. Κόμβος χωρίς αγγλικά σταματά το χτίσιμο. */
export function topicEn(slug: string): TopicCopyEn & { href: string } {
  const copy = TOPICS_EN[slug];
  const href = enPathFor(`/thema/${slug}`);
  if (!copy || !href) throw new Error(`/thema/${slug}: topic hub without an English page`);
  return { ...copy, href };
}
