// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ ΤΗΣ ΑΡΧΙΚΗΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα του properwise.gr έδειχνε το πρώτο σχέδιο: ναυτικό φόντο, μισός
// τίτλος στο μπλε και τέσσερις γενικές ετικέτες. Τώρα φορά τη γλώσσα του hero:
// φωτεινό χαρτί σχεδίου, ο τίτλος ολόκληρος στο μελάνι, το αξονομετρικό
// κτίριο (app/og/paper.tsx, axo.ts) και ένα αποδεικτικό ποσό από τον κώδικα: ο ΕΝΦΙΑ του
// παραδείγματος του ζωντανού υπολογισμού (lib/tools/homeDemo.ts).
//
// ΟΛΑ ΣΤΟ ΚΕΝΤΡΙΚΟ ΤΕΤΡΑΓΩΝΟ (απόφαση ιδιοκτήτη, 22/12/2026). Η συμπαγής
// προεπισκόπηση του WhatsApp κόβει το κέντρο της εικόνας σε τετράγωνο
// (x 285–915) και το δείχνει στα ~100 px. Η πρώτη εκδοχή, αριστερά στοιχισμένη
// όπως το hero, έχανε εκεί την αρχή του τίτλου. Σήμα, τίτλος, ποσό και
// διεύθυνση μένουν κεντραρισμένα μέσα σε 560 px· τα κτίρια ζουν στα πλάγια
// περιθώρια, ήσυχα· το τετράγωνο δεν τα χρειάζεται. Κανένα κουμπί: στη
// συνομιλία ο ίδιος ο σύνδεσμος είναι η ενέργεια· το μπλε δεν μπαίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { ImageResponse } from 'next/og';
import { HOME_HERO } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { OG_LIGHT } from '@/lib/core/ogColors';
import { homeDemo, HOME_DEMO_SPEC } from '@/lib/tools/homeDemo';
import { ENFIA_LAW, HOME_DEMO_WORDS, nb } from '../homeDemoWords';
import { T } from '@/components/tokens';
import { assets, SIZE } from './frame';
import { paper, TEXT_W } from './paper';

const c = OG_LIGHT;
/** Το αποδεικτικό ποσό: ο ΕΝΦΙΑ του παραδείγματος, με τη συνάρτηση και τα πεδία της αρχικής. */
export type HomeProof = { year: number; enfia: number | null };
export const homeProof = (year: number): HomeProof => ({ year, enfia: homeDemo({ ...HOME_DEMO_SPEC }, year).enfia });

/** Οι λέξεις της κάρτας, από τις ίδιες πηγές με την κάρτα της αρχικής (app/homeDemoWords.ts). */
export function homeWords(locale: 'el' | 'en', proof: HomeProof) {
  const words = HOME_DEMO_WORDS[locale];
  const { fe, fn } = fmtFor(locale);
  return {
    lines: HOME_HERO[locale].h1,
    label: words.enfia(proof.year),
    amount: proof.enfia === null ? '' : fe(proof.enfia),
    // Μία σύντομη γραμμή: ότι είναι παράδειγμα, τα τετραγωνικά του και ο νόμος.
    source: `${words.example} ${fn(Number(HOME_DEMO_SPEC.tm), 0)}\u00A0${words.fields.tm[1]} · ${nb(ENFIA_LAW[locale])}`,
  };
}

export function ogHome(locale: 'el' | 'en', proof: HomeProof) {
  const { fonts } = assets();
  const w = homeWords(locale, proof);
  const a = (hex: string, alpha: string) => `${hex}${alpha}`;

  return new ImageResponse(
    paper(
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: TEXT_W }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 52, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.04em', textAlign: 'center', whiteSpace: 'nowrap' }}>
          {w.lines.map(l => <div key={l} style={{ display: 'flex' }}>{l}</div>)}
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 20, marginTop: 40, padding: '16px 28px',
          backgroundColor: c.surface, border: `1px solid ${c.border}`, borderRadius: T.radius.card,
          boxShadow: `0 1px 2px ${a(c.ink, '0f')}, 0 10px 28px ${a(c.ink, '12')}`,
        }}>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: c.muted }}>{w.label}</div>
          <div style={{ display: 'flex', paddingLeft: 20, borderLeft: `1px solid ${c.border}`, fontSize: 40, fontWeight: 700, letterSpacing: '-0.03em' }}>{w.amount}</div>
        </div>
        <div style={{ display: 'flex', marginTop: 14, fontSize: 19, fontWeight: 500, color: c.faint }}>{w.source}</div>
      </div>,
    ),
    { ...SIZE, fonts },
  );
}
