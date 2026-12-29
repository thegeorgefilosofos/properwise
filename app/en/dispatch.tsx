// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΙΝΗ ΛΟΓΙΚΗ ΤΩΝ ΔΥΟ ΔΙΑΝΟΜΕΩΝ ΤΟΥ /en ΠΟΥ ΠΡΟΑΠΟΔΙΔΟΥΝ
// ─────────────────────────────────────────────────────────────────────────
// app/en/[[...slug]]/page.tsx και app/en/guides/[[...slug]]/page.tsx: μία εγγραφή
// καταλόγου γίνεται σελίδα, όπως την έφτιαχνε ο Next με layout και page.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import type { ComponentType, ReactElement, ReactNode } from 'react';

export type Meta = { metadata?: Metadata; generateMetadata?: () => Metadata | Promise<Metadata> };
type View = Meta & { default: ComponentType };
type Frame = Meta & { default: ComponentType<{ children: ReactNode }> };
export type Entry = { view: View; frame?: Frame };

const metaOf = async (m?: Meta): Promise<Metadata> =>
  (m?.generateMetadata ? await m.generateMetadata() : m?.metadata) ?? {};

/** Ό,τι έκανε ο Next με layout και σελίδα: τα πεδία της σελίδας νικούν. */
export const entryMetadata = async ({ view, frame }: Entry): Promise<Metadata> => ({ ...(await metaOf(frame)), ...(await metaOf(view)) });

export function entryPage({ view, frame }: Entry): ReactElement {
  const V = view.default;
  if (!frame) return <V />;
  const F = frame.default;
  return <F><V /></F>;
}
