// «Press» (/en/press), ζεύγος του /typos: ίδια σύνθεση και ίδιες πηγές (app/typos/PressView.tsx).
import type { Metadata } from 'next';
import { publicMetadata } from '../../publicMetadata';
import { PressView, pressMeta, pressH1, H1_STYLE } from '../../typos/PressView';

export const metadata: Metadata = publicMetadata(pressMeta('en'));

export default function Page() {
  return <PressView locale="en" heading={<h1 style={H1_STYLE}>{pressH1('en')}</h1>} />;
}
