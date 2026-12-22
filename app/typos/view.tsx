// «Για τον Τύπο» (/typos): η ελληνική σελίδα, από τον διανομέα του /en (app/typos/PressView.tsx).
import type { Metadata } from 'next';
import { publicMetadata } from '../publicMetadata';
import { PressView, pressMeta, pressH1, H1_STYLE } from './PressView';

export const metadata: Metadata = publicMetadata(pressMeta('el'));

export default function Page() {
  return <PressView locale="el" heading={<h1 style={H1_STYLE}>{pressH1('el')}</h1>} />;
}
