// «What’s new» (/en/whats-new), ζεύγος του /nea: ίδια σύνθεση, ίδιες ανακοινώσεις
// (app/nea/view.tsx, app/nea/entries.ts). Εδώ μόνο οι λέξεις και τα μεταδεδομένα.
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { whatsNewWords } from '@/lib/i18n/en/whatsNew';
import { NeaPage, VERIFIED } from '../../nea/view';
import { publicMetadata } from '../../publicMetadata';

const WORDS = whatsNewWords(VERIFIED);

export const metadata: Metadata = publicMetadata({ title: WORDS.title, description: WORDS.desc, url: siteUrl(WORDS.path) });

export default function Page() {
  return <NeaPage w={WORDS} />;
}
