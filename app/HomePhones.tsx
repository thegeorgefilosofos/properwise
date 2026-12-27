// Η μία οθόνη της εφαρμογής ως εικόνα (app/homePhones.ts). Server Component.
import type { ReactNode } from 'react';
import { RuntimeImg } from '@/components/RuntimeImg';
import { HOME_PHONE_SIZE, homePhoneSrc, type HomePhoneName } from './homePhones';

/**
 * ΔΥΟ <img>, ΜΙΑ ΑΝΑ ΘΕΜΑ. Το θέμα της δημόσιας σελίδας το διαλέγει ο επισκέπτης
 * (`data-pub`), όχι το σύστημα, άρα το `<picture>` με `prefers-color-scheme` θα
 * έδειχνε λάθος εικόνα. Η κρυμμένη έχει `display: none` και `loading="lazy"`:
 * ο περιηγητής δεν την κατεβάζει. Το `alt` το λέει μόνο η φωτεινή· η σκούρα είναι
 * η ίδια οθόνη και δεν ανακοινώνεται δεύτερη φορά.
 */
export function HomePhone({ name, alt, children }: { name: HomePhoneName; alt: string; children?: ReactNode }) {
  const img = (dark: boolean) => (
    <RuntimeImg className={dark ? 'hp-img hp-dark' : 'hp-img hp-light'} src={homePhoneSrc(name, dark, false)}
      srcSet={`${homePhoneSrc(name, dark, false)} 1x, ${homePhoneSrc(name, dark, true)} 2x`}
      width={HOME_PHONE_SIZE.w} height={HOME_PHONE_SIZE.h} alt={dark ? '' : alt} hidden={dark} />
  );
  return (
    <figure className="hp-shot">
      {img(false)}{img(true)}
      {children ? <figcaption className="hp-cap">{children}</figcaption> : null}
    </figure>
  );
}
