import { fe, grDate } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { e9Summary, enfiaStep, reminderStep } from '@/lib/home/stepFigures';
import type { HomeCopy } from './homeCopy';

// ═══════════════════════════════════════════════════════════════════════════
// ΠΩΣ ΔΟΥΛΕΥΕΙ: ΕΝΑ ΑΚΙΝΗΤΟ, ΤΡΙΑ ΣΤΑΔΙΑ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η ΙΔΕΑ. Η καρτέλα του ίδιου ακινήτου δείχνεται τρεις φορές, ίδια σε μέγεθος,
// γραμματοσειρά και κενά. Κάθε βήμα προσθέτει ΜΙΑ γραμμή: (1) το ακίνητο από
// το Ε9, (2) ο ΕΝΦΙΑ του με την πηγή, (3) η επόμενη προθεσμία με το «Πλήρωσα».
// Ό,τι δεν έχει έρθει ακόμη είναι κενό πεδίο εντύπου, μια γραμμή στη θέση της
// τιμής. Ό,τι ήρθε σε προηγούμενο βήμα μένει, πιο αχνό. Το μάτι βλέπει μόνο
// τη διαφορά.
//
// Ήταν τρία διαφορετικά είδη κάρτας (έντυπο, απόδειξη, email) πάνω σε χαρτί
// σχεδίου, με μονόσπαστα ψηφία και «01/02/03» σαν ετικέτες αποσφαλμάτωσης.
// Τώρα μία κάρτα, μία γραμματοσειρά με ψηφία ίσου πλάτους και η αρίθμηση
// πάνω σε έναν άξονα που διασχίζει και τις τρεις στήλες.
//
// ΚΑΝΕΝΑ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ: lib/home/stepFigures.ts (με δοκιμή απέναντι στη
// μηχανή του ΕΝΦΙΑ και στο πραγματικό email). Οι καρτέλες είναι εικονογράφηση
// (`aria-hidden`)· ο αριθμός, ο τίτλος και η λεζάντα μένουν κείμενο.
// ═══════════════════════════════════════════════════════════════════════════

type Row = { cap: string; val: string; aux: string; act?: string };

export function HomeSteps({ c, year, gl }: { c: HomeCopy; year: number; gl: (t: string) => React.ReactNode }) {
  const lang = c.locale === 'en' ? 'en' : 'el';
  const due = reminderStep(athensToday());
  const rows: Row[] = [
    { cap: c.chips.e9, val: c.property.name, aux: e9Summary(lang) },
    { cap: c.enfia(year), val: fe(enfiaStep(year).annual), aux: c.chips.law },
    due
      ? { cap: c.next, val: grDate(due.date), aux: `${due.title[lang]} · ${due.amount != null ? fe(due.amount) : c.steps.art.mail.noAmount}`, act: c.steps.art.mail.paid }
      : { cap: c.next, val: '', aux: '' },
  ];

  return (
    <ol className="hm-steps hs">
      {c.steps.items.map((x, i) => (
        <li key={x.t} className="hs-step">
          <span className="hs-n">{String(i + 1).padStart(2, '0')}</span>
          <div className="hs-rec" aria-hidden="true">
            {rows.map((r, j) => (
              <div key={j} className="hs-row" data-s={j < i ? 'set' : j === i ? 'new' : 'off'}>
                <span className="hs-cap">{r.cap}</span>
                <span className="hs-val">{r.val}</span>
                {r.act ? <span className="hs-act">{r.act}</span> : null}
                <span className="hs-aux">{r.aux}</span>
              </div>
            ))}
          </div>
          <h3 className="hm-step-t">{gl(x.t)}</h3>
          <p className="hm-step-d">{gl(x.d)}</p>
        </li>
      ))}
    </ol>
  );
}
