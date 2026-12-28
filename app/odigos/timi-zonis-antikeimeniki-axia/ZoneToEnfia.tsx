'use client';
// Η αναζήτηση ζώνης μέσα στον οδηγό: η τιμή που βρέθηκε ανοίγει έτοιμη στον υπολογιστή ΕΝΦΙΑ.
import Link from 'next/link';
import { ZoneFinder } from '@/components/ZoneFinder';

export function ZoneToEnfia() {
  return <ZoneFinder action={eur => <Link href={`/ypologismos-enfia?zoni=${eur}`}>Υπολογισμός ΕΝΦΙΑ με αυτή την τιμή</Link>}/>;
}
