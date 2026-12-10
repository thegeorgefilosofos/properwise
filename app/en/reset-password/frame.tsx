import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { noindexPage } from '@/lib/seo/noindex';
import { AUTH_EN, RESET_NOTE_EN } from '@/lib/i18n/en/auth';
import AuthFrame from '../../AuthFrame';
import AuthEnProvider from '../AuthEnProvider';

// Η επαναφορά κωδικού στα αγγλικά: ίδια οθόνη, ίδιο noindex με το ελληνικό.
export const metadata: Metadata = noindexPage(AUTH_EN.reset.metaTitle, AUTH_EN.reset.metaDescription);

export default function ResetLayoutEn({ children }: { children: ReactNode }) {
  return <AuthFrame locale="en" note={RESET_NOTE_EN}><AuthEnProvider>{children}</AuthEnProvider></AuthFrame>;
}
