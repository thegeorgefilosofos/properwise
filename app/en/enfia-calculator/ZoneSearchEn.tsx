'use client';
// Η αναζήτηση τιμής ζώνης στα αγγλικά, με τα αγγλικά ονόματα των δήμων. Φορτώνεται
// μόνο όταν ανοίξει η ενότητα (ZoneToEnfiaEn.tsx). Η τιμή που βρέθηκε μπαίνει στον
// υπολογιστή της ίδιας σελίδας μαζί με όσα έγραψε ήδη ο επισκέπτης: η φόρμα διαβάζει
// τη διεύθυνση μόνο στο άνοιγμα, γι' αυτό η σελίδα ανοίγει ξανά.
import { ZoneFinder } from '@/components/ZoneFinder';
import { PLACE_EN, TOWN_EN } from '@/lib/i18n/en/tools/towns';
import { ENFIA_PAGE_EN } from '@/lib/i18n/en/tools/enfia';

const use = (eur: number) => {
  const p = new URLSearchParams(window.location.search);
  p.set('zoni', String(eur));
  window.location.search = p.toString();
};

export default function ZoneSearchEn() {
  return <ZoneFinder lang="en" names={TOWN_EN} places={PLACE_EN} action={eur => <button type="button" onClick={() => use(eur)}>{ENFIA_PAGE_EN.zoneUse}</button>}/>;
}
