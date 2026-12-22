// ═══════════════════════════════════════════════════════════════════════════
// Ο ΖΩΝΤΑΝΟΣ ΥΠΟΛΟΓΙΣΜΟΣ ΤΗΣ ΑΡΧΙΚΗΣ (αισθητική, κύμα 2, 22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο επισκέπτης γράφει τετραγωνικά, τιμή ζώνης και ενοίκιο και βλέπει αμέσως
// ΕΝΦΙΑ, φόρο ενοικίων και καθαρά τον χρόνο, πριν από την εγγραφή.
//
// ΚΑΝΕΝΑΣ ΝΕΟΣ ΤΥΠΟΣ ΕΔΩ. Κάθε αριθμός έρχεται από τη συνάρτηση της σελίδας
// στην οποία οδηγεί η γραμμή του:
//   ΕΝΦΙΑ      enfiaInputs + enfiaPublicEstimate   (/ypologismos-enfia)
//   φόρος      rentTaxFigures                      (/ypologismos-forou-enoikion)
//   καθαρά     propertyYield                       (/kathari-apodosi)
// Ο όροφος και η παλαιότητα είναι το παράδειγμα του υπολογιστή ΕΝΦΙΑ
// (lib/tools/enfiaSpec.ts) και η κάρτα τα γράφει στη γραμμή της πηγής. Η
// δοκιμή (homeDemo.test.ts) ελέγχει ότι τα τρία ποσά ταυτίζονται στο λεπτό.
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount } from '@/lib/core/greek';
import { enfiaInputs, enfiaPublicEstimate } from './enfiaCarry';
import { SPEC as ENFIA_SPEC } from './enfiaSpec';
import { rentTaxFigures, RENT_MAX_MONTHS } from './rentTax';
import { propertyYield } from './apodosi';
import { toolQuery } from './permalink';

/** Τα τρία πεδία της κάρτας και το παράδειγμα που δείχνει στο πρώτο άνοιγμα. */
export const HOME_DEMO_SPEC = { tm: ENFIA_SPEC.tm, zoni: ENFIA_SPEC.zoni, enoikio: '600' } as const;
export type HomeDemoValues = { [K in keyof typeof HOME_DEMO_SPEC]: string };

const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);

export interface HomeDemoFigures {
  /** Ετήσιος ΕΝΦΙΑ· `null` χωρίς τετραγωνικά ή ζώνη. */
  enfia: number | null;
  /** Ενοίκια της χρονιάς (12 μήνες). */
  gross: number;
  /** Φόρος ενοικίων· `null` όταν δεν έχει γραφτεί ενοίκιο. */
  tax: number | null;
  /** Ενοίκια μείον φόρος μείον ΕΝΦΙΑ· `null` όταν λείπει ο ΕΝΦΙΑ. */
  net: number | null;
}

/** Οι τρεις αριθμοί της κάρτας, για ένα έτος εισοδήματος. */
export function homeDemo(v: HomeDemoValues, year: number): HomeDemoFigures {
  const e = enfiaInputs({ ...ENFIA_SPEC, tm: v.tm, zoni: v.zoni });
  const enfia = e ? enfiaPublicEstimate(e)?.annual ?? null : null;
  const monthly = amount(v.enoikio);
  const r = rentTaxFigures(monthly, RENT_MAX_MONTHS, year, true);
  const tax = v.enoikio.trim() ? r.tax : 0;
  const net = enfia === null ? null : propertyYield({
    value: 0, monthlyRent: monthly, monthsRented: RENT_MAX_MONTHS, enfia, expenses: 0,
    otherRentalIncome: 0, year, viaBank: true,
  }).net;
  return { enfia, gross: r.gross, tax, net };
}

/** Γραφή ποσού όπως τη διαβάζει το `parseAmount` των υπολογιστών. */
const plain = (n: number): string => n.toFixed(2).replace('.', ',');

/** Οι σύνδεσμοι κάθε γραμμής: ο ίδιος υπολογισμός, με τα ίδια πεδία, στη σελίδα του. */
export function homeDemoLinks(raw: HomeDemoValues, year: number) {
  // Η διεύθυνση γράφει τον αριθμό, όχι τη γραφή του πεδίου («3200», όχι «3.200»).
  const num = (s: string) => { const n = amount(s); return Number.isInteger(n) ? String(n) : plain(n); };
  const v: HomeDemoValues = { tm: num(raw.tm), zoni: num(raw.zoni), enoikio: raw.enoikio.trim() ? num(raw.enoikio) : '' };
  const d = homeDemo(v, year);
  const q = (path: string, spec: Readonly<Record<string, string>>, values: Record<string, string>) => {
    const s = new URLSearchParams(toolQuery(spec, values));
    return s.size ? `${path}?${s.toString()}` : path;
  };
  return {
    enfia: q('/ypologismos-enfia', ENFIA_SPEC, { ...ENFIA_SPEC, tm: v.tm, zoni: v.zoni }),
    // Το έτος γράφεται πάντα: ο σύνδεσμος λέει ποια κλίμακα μέτρησε η κάρτα.
    tax: `/ypologismos-forou-enoikion?${new URLSearchParams({ enoikio: v.enoikio.trim() || '0', etos: String(year) }).toString()}`,
    net: `/kathari-apodosi?${new URLSearchParams({ enoikio: v.enoikio.trim() || '0', enfia: plain(d.enfia ?? 0) }).toString()}`,
  };
}
