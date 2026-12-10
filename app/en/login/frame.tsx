import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/core/site';
import { AUTH_EN } from '@/lib/i18n/en/auth';
import { publicMetadata } from '../../publicMetadata';
import AuthFrame from '../../AuthFrame';
import AuthEnProvider from '../AuthEnProvider';

// Η είσοδος στα αγγλικά: ίδια οθόνη (app/login/page.tsx), ίδιο noindex.
export const metadata: Metadata = {
  ...publicMetadata({ title: AUTH_EN.login.metaTitle, description: AUTH_EN.login.metaDescription, url: siteUrl('/en/login') }),
  robots: { index: false, follow: true },
};

export default function LoginLayoutEn({ children }: { children: ReactNode }) {
  return <AuthFrame locale="en"><AuthEnProvider>{children}</AuthEnProvider></AuthFrame>;
}
