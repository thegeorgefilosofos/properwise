// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΣΤΑΘΕΡΕΣ ΚΑΘΕ ΔΗΜΟΣΙΟΥ ΥΠΟΛΟΓΙΣΤΗ, ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Η σάρωση έβλεπε τους υπολογιστές μόνο με το όνομα: δεν είχε τι να συγκρίνει.
// Εδώ κάθε υπολογιστής δηλώνει τις τιμές στις οποίες στηρίζεται, ΕΙΣΑΓΜΕΝΕΣ από
// το lib/. Κανένα ψηφίο δεν γράφεται με το χέρι: αν αλλάξει η τιμή στον κώδικα,
// αλλάζει και εδώ. Νέος υπολογιστής χωρίς εγγραφή κοκκινίζει στο guides.test.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { RENTAL_TAX_BRACKETS_2026 } from '../../lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '../../lib/billing/presumptive';
import { ENFIA_EXTRA_TAX_FREE, ENFIA_EXTRA_WEALTH_THRESHOLD, ENFIA_SURCHARGE_BRACKETS, ENFIA_SURCHARGE_THRESHOLD } from '../../lib/billing/enfia';
import { RENO_39B_CAP, RENO_39B_FROM, RENO_39B_TO, RENO_39B_YEARS } from '../../lib/accounting/renovation39b';
import { COMMERCIAL_RENT_CAP_2026, COMMERCIAL_RENT_CAP_2027 } from '../../lib/documents/rentCap';
import {
  CADASTRE_RATE,
  CAPITAL_GAINS_RATE,
  FIRST_HOME_EXEMPTION_MARRIED,
  FIRST_HOME_EXEMPTION_SINGLE,
  MUNICIPAL_SURCHARGE_RATE,
  NEW_BUILD_VAT_RATE,
  TRANSFER_TAX_MAIN_RATE,
} from '../../lib/accounting/transfer';
import { DSTI_LIMIT } from '../../lib/loans/dstiLimit';
import { fpRate } from '../../lib/core/format';
import { ELECTRICITY_VAT_PCT, ETMEAR } from '../../lib/energy/tariff';

const pct = (x: number): string => fpRate(x * 100);
const scale = (): string =>
  RENTAL_TAX_BRACKETS_2026.map((b) => `${b.from}${Number.isFinite(b.to) ? `-${b.to}` : '+'}: ${pct(b.rate)}`).join(', ');

export const TOOL_FACTS: Record<string, () => string> = {
  '/ypologismos-enfia': () =>
    `προσαύξηση κύριου φόρου πάνω από ${ENFIA_SURCHARGE_THRESHOLD}€: ${ENFIA_SURCHARGE_BRACKETS.map((b) => `${b.pct}%`).join('/')}; πρόσθετος ανά ακίνητο πάνω από ${ENFIA_EXTRA_TAX_FREE}€ αν σύνολο > ${ENFIA_EXTRA_WEALTH_THRESHOLD}€`,
  '/ypologismos-ekptosis-anakainisis': () => `έως ${RENO_39B_CAP}€ σε ${RENO_39B_YEARS} έτη, δαπάνες ${RENO_39B_FROM}-${RENO_39B_TO}`,
  '/ypologismos-forou-enoikion': () => `κλίμακα ${scale()}; τεκμαρτή έκπτωση ${pct(PRESUMPTIVE_DEDUCTION_RATE)}`,
  '/kathari-apodosi': () => `κλίμακα ενοικίων ${scale()}; τεκμαρτή έκπτωση ${pct(PRESUMPTIVE_DEDUCTION_RATE)}`,
  '/vraxyxronia-i-makroxronia': () => `κλίμακα ενοικίων ${scale()}`,
  '/anaprosarmogi-enoikiou': () => `όριο επαγγελματικών μισθώσεων ${COMMERCIAL_RENT_CAP_2026.pct}% (${COMMERCIAL_RENT_CAP_2026.from} ως ${COMMERCIAL_RENT_CAP_2026.to} και ${COMMERCIAL_RENT_CAP_2027.from} ως ${COMMERCIAL_RENT_CAP_2027.to})`,
  '/symplirosi-e2': () => `τεκμαρτή έκπτωση ${pct(PRESUMPTIVE_DEDUCTION_RATE)}`,
  '/exoda-agoras-akinitou': () =>
    `ΦΜΑ ${pct(TRANSFER_TAX_MAIN_RATE)} + δήμος ${pct(MUNICIPAL_SURCHARGE_RATE)} του φόρου; ΦΠΑ νεόδμητων ${pct(NEW_BUILD_VAT_RATE)}; Κτηματολόγιο ${pct(CADASTRE_RATE)}; υπεραξία ${pct(CAPITAL_GAINS_RATE)}; απαλλαγή πρώτης κατοικίας ${FIRST_HOME_EXEMPTION_SINGLE}/${FIRST_HOME_EXEMPTION_MARRIED}€`,
  '/ypologismos-stegastikou-daneiou': () => `όριο δόσης/εισοδήματος ${pct(DSTI_LIMIT.firstTimeBuyer)} πρώτη κατοικία, ${pct(DSTI_LIMIT.other)} λοιποί`,
  '/sygkrisi-timologion-revmatos': () => `ΕΤΜΕΑΡ ${ETMEAR} €/kWh; ΦΠΑ ρεύματος ${ELECTRICITY_VAT_PCT}%`,
};
