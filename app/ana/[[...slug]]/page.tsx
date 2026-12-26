import type { Metadata } from 'next';
import type { ComponentType, ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { perRequest } from '@/lib/security/perRequest';
import { isPerRequestPath, sessionHomeInternal } from '@/lib/security/staticCsp';
import * as homeIn from '../../home-in/view';
import * as homeInEn from '../../home-in/viewEn';
import * as erevna from '../../erevna/view';
import * as withdrawal from '../../en/withdrawal/view';
import * as login from '../../en/login/view';
import * as loginFrame from '../../en/login/frame';
import * as signup from '../../en/signup/view';
import * as signupFrame from '../../en/signup/frame';
import * as reset from '../../en/reset-password/view';
import * as resetFrame from '../../en/reset-password/frame';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΕΥΤΕΡΟΣ ΔΙΑΝΟΜΕΑΣ: ΟΙ ΣΕΛΙΔΕΣ ΠΟΥ ΑΠΟΔΙΔΟΝΤΑΙ ΑΝΑ ΑΙΤΗΜΑ (26/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο διανομέας του /en (app/en/[[...slug]]/page.tsx) προαποδίδει πλέον τις
// σελίδες του, ώστε οδηγοί και εργαλεία να μένουν στο CDN. Οσες από τις
// σελίδες του έχουν φόρμα λογαριασμού ή συνεδρία κρατούν τη CSP με nonce, που
// θέλει απόδοση ανά αίτημα. Ο Next δεν αφήνει τα δύο στην ίδια διαδρομή.
// Ζουν λοιπόν εδώ: μία συνάρτηση για όλες, όπως εκεί.
//
// ΚΑΜΙΑ ΔΙΕΥΘΥΝΣΗ ΔΕΝ ΑΛΛΑΞΕ. Το next.config.ts ξαναγράφει εδώ τις φόρμες του
// /en, την αγγλική υπαναχώρηση και την έρευνα (lib/security/staticCsp.ts,
// `PER_REQUEST_DISPATCHED`) και ο διαμεσολαβητής την αρχική όποιου κουβαλά
// cookie συνεδρίας. Το κλειδί του καταλόγου είναι η διεύθυνση του επισκέπτη.
// Οποιος ζητήσει το `/ana/…` απευθείας γυρίζει σε αυτήν (proxy.ts).
//
// Κάθε σελίδα μένει στον φάκελό της (`view.tsx`, `frame.tsx`), όπως εκεί.
// ═══════════════════════════════════════════════════════════════════════════

type Meta = { metadata?: Metadata; generateMetadata?: () => Metadata | Promise<Metadata> };
type View = Meta & { default: ComponentType };
type Frame = Meta & { default: ComponentType<{ children: ReactNode }> };

const PAGES = new Map<string, { view: View; frame?: Frame }>([
  // Η αρχική με συνεδρία, στις δύο γλώσσες (app/home-in).
  ['/', { view: homeIn }],
  ['/en', { view: homeInEn }],
  // Η έρευνα ιδιοκτητών: φόρμα που στέλνει απαντήσεις (app/erevna/view.tsx).
  ['/erevna', { view: erevna }],
  ['/en/withdrawal', { view: withdrawal }],
  ['/en/login', { view: login, frame: loginFrame }],
  ['/en/signup', { view: signup, frame: signupFrame }],
  ['/en/reset-password', { view: reset, frame: resetFrame }],
]);

type Props = { params: Promise<{ slug?: string[] }> };

async function entry(params: Props['params']) {
  const { slug } = await params;
  const key = '/' + (slug ?? []).join('/');
  const page = PAGES.get(key);
  // Μόνο σελίδα ανά αίτημα ή η αρχική με συνεδρία: ό,τι είναι στον στατικό
  // κατάλογο το αποδίδει ο άλλος διανομέας (lib/security/staticCsp.ts).
  if (!page || !(isPerRequestPath(key) || sessionHomeInternal(key))) notFound();
  return page;
}

const metaOf = async (m?: Meta): Promise<Metadata> =>
  (m?.generateMetadata ? await m.generateMetadata() : m?.metadata) ?? {};

// Ο,τι έκανε ο Next με layout και σελίδα: τα πεδία της σελίδας νικούν.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { view, frame } = await entry(params);
  return { ...(await metaOf(frame)), ...(await metaOf(view)) };
}

export default async function Page({ params }: Props) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  const { view, frame } = await entry(params);
  const V = view.default;
  if (!frame) return <V />;
  const F = frame.default;
  return <F><V /></F>;
}
