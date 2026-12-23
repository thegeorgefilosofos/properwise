// Η μία διαδρομή που αποδίδει κάθε κάρτα κοινοποίησης (βλ. app/og/share.ts).
// Στατική: οι κάρτες χτίζονται στο build και σερβίρονται ως αρχεία. Η
// παράμετρος `?v=` της διεύθυνσης (app/og/version.ts) δεν διαβάζεται: υπάρχει
// μόνο για να αλλάζει η διεύθυνση όταν αλλάζει η εικόνα.
import { ogFrame } from '../frame';
import { ogHome, homeProof } from '../homeFrame';
import { SHARE_CARDS } from '../shareCards';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return Object.keys(SHARE_CARDS).map(slug => ({ slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = SHARE_CARDS[slug];
  if (!c) return new Response('Not found', { status: 404 });
  if (c.home && c.year) return ogHome(c.home, homeProof(c.year));
  return ogFrame({ kicker: c.over || undefined, title: c.title, chips: c.chips, path: c.path });
}
