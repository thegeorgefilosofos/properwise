'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ: ΟΙ ΡΥΘΜΙΣΕΙΣ ΣΕ ΜΙΑ ΕΝΟΤΗΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Μέγεθος κειμένου, υψηλή αντίθεση, λιγότερη κίνηση, ανάγνωση ποσών και η
// εξήγηση της υπαγόρευσης. Ηταν δύο διακόπτες χαμένοι στο «Εμφάνιση και
// γλώσσα»· όποιος τα ψάχνει ψάχνει τη λέξη «Προσβασιμότητα».
//
// Κάθε αλλαγή ισχύει αμέσως σε όλη την εφαρμογή και τη θυμάται αυτή η
// συσκευή (lib/core/a11yPrefs.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { useSyncExternalStore } from 'react';
import { SetList, SetRow } from './SettingsKit';
import { InfoHint } from './InfoHint';
import { SegmentControl, Toggle } from './UIComponents';
import { useA11yPrefs } from '@/components/useA11yPrefs';
import { useDictationSupported } from '@/components/dictation/useDictation';
import { SpeakAmount } from '@/components/SpeakAmount';
import { ttsSupported } from '@/lib/core/speak';
import type { TextSize } from '@/lib/core/a11yPrefs';
import { useAppEn } from '@/lib/i18n/appEn';

const NEVER = () => () => {};
const REDUCED = '(prefers-reduced-motion: reduce)';
function subscribeMotion(cb: () => void): () => void {
  try {
    const m = window.matchMedia(REDUCED);
    m.addEventListener('change', cb);
    return () => m.removeEventListener('change', cb);
  } catch { return () => {}; }
}
const deviceReduces = (): boolean => {
  try { return window.matchMedia(REDUCED).matches; } catch { return false; }
};

const TEXT_OPTS: { value: TextSize; label: string }[] = [
  { value: 'normal', label: 'Κανονικό' },
  { value: 'large', label: 'Μεγάλο' },
  { value: 'xlarge', label: 'Πολύ μεγάλο' },
];

/** Οι επιλογές δεν απλώνονται σε όλο το πλάτος του υπολογιστή: τρεις λέξεις σε
 *  ράγα 1.700 εικονοστοιχείων δεν διαβάζονται ως μία ερώτηση. */
const SEG_WIDTH = { maxWidth: 440 } as const;

/** Το δείγμα της ανάγνωσης: ένα ποσό με χιλιάδες και λεπτά, ώστε να ακουστούν και τα δύο. */
const SAMPLE = [{ label: 'Παράδειγμα', amount: 1234.56 }];

export function AccessibilitySettings() {
  const A = useAppEn('settings')?.a11y;
  const [prefs, update] = useA11yPrefs();
  const osReduces = useSyncExternalStore(subscribeMotion, deviceReduces, () => false);
  const canSpeak = useSyncExternalStore(NEVER, ttsSupported, () => false);
  const canDictate = useDictationSupported();

  return (
    <SetList>
      <SetRow title={A ? A.text : 'Μέγεθος κειμένου'} desc={A ? A.textDesc : 'Μεγαλώνει κείμενο, εικονίδια και κουμπιά μαζί, σε όλη την εφαρμογή.'}>
        <div style={SEG_WIDTH}>
          <SegmentControl ariaLabel={A ? A.text : 'Μέγεθος κειμένου'} value={prefs.text}
            onChange={v => update({ text: v as TextSize })} options={A ? TEXT_OPTS.map(o => ({ value: o.value, label: A.sizes[o.value] })) : TEXT_OPTS} />
        </div>
      </SetRow>
      <SetRow title={A ? A.contrast : 'Υψηλή αντίθεση'} desc={A ? A.contrastDesc : 'Κείμενο που ξεχωρίζει καθαρά από το φόντο και περιγράμματα που φαίνονται.'}
        control={<Toggle on={prefs.contrast} onChange={v => update({ contrast: v })} ariaLabel={A ? A.contrast : 'Υψηλή αντίθεση'} />} />
      <SetRow title={A ? A.motion : 'Λιγότερη κίνηση'}
        desc={A ? (osReduces ? A.motionOs : A.motionFollow) : osReduces
          ? 'Η συσκευή σου ζητά ήδη λιγότερη κίνηση και η εφαρμογή την ακολουθεί.'
          : 'Ακολουθεί τη συσκευή σου, εκτός αν διαλέξεις «Πάντα λιγότερη».'}>
        <div style={SEG_WIDTH}>
          <SegmentControl ariaLabel={A ? A.motion : 'Λιγότερη κίνηση'} value={prefs.motion}
            onChange={v => update({ motion: v === 'reduce' ? 'reduce' : 'system' })}
            options={[{ value: 'system', label: A ? A.motionSystem : 'Όπως η συσκευή' }, { value: 'reduce', label: A ? A.motionReduce : 'Πάντα λιγότερη' }]} />
        </div>
      </SetRow>
      {canSpeak && (
        <SetRow title={A ? A.speak : 'Ανάγνωση ποσών'} desc={A ? A.speakDesc : 'Ένα ηχείο δίπλα στον τίτλο «Η χρονιά» της Επισκόπησης. Πατάς και ακούς τα βασικά ποσά φωναχτά, ολογράφως.'}
          control={<Toggle on={prefs.speakAmounts} onChange={v => update({ speakAmounts: v })} ariaLabel={A ? A.speak : 'Ανάγνωση ποσών'} />}>
          <SpeakAmount always title="" figures={A ? [{ label: A.sample, amount: SAMPLE[0].amount }] : SAMPLE} label={A ? A.sampleLabel : 'ένα παράδειγμα'} text={A ? A.sampleListen : 'Άκουσε ένα παράδειγμα'} />
        </SetRow>
      )}
      {canDictate && (
        <SetRow title={A ? A.dictation : 'Υπαγόρευση'}
          desc={A ? <>{A.dictationDesc}{' '}<InfoHint label={A.dictationWho}>{A.dictationWhoText}</InfoHint></> : <>
            Πάτα το μικρόφωνο σε ένα πεδίο και μίλα· πες «τελεία» ή «κόμμα» για στίξη. Τη φωνή την αναγνωρίζει ο περιηγητής σου και στην εφαρμογή φτάνει μόνο το κείμενο.{' '}
            <InfoHint label="Ποιος αναγνωρίζει τη φωνή">
              Ο περιηγητής συνήθως στέλνει τον ήχο για αναγνώριση στον πάροχό του: Google στο Chrome, Microsoft στο Edge, Apple στο Safari. Γράφονται ως στίξη και τα «ερωτηματικό», «θαυμαστικό» και «νέα γραμμή».
            </InfoHint>
          </>} />
      )}
    </SetList>
  );
}
