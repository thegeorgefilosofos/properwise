// Οι κοινές προτάσεις της βραχυχρόνιας στα αγγλικά, ίδιες με το app/odigos/strRules.ts:
// αναστολή, πρόστιμα και ΦΠΑ, με τους αριθμούς από το lib/legal/strRules.ts.
import { fmtFor } from '@/lib/core/format';
import { ATHENS_STR_FREEZE as ATHENS, THESS_STR_FREEZE as THESS } from '@/lib/market/greekMarket';
import { STR_DECLARATION_FINE, STR_FINE, STR_VAT, STR_ZONE_FINE } from '@/lib/legal/strRules';
import { STR_INDIVIDUAL_MAX_PROPERTIES } from '@/lib/billing/greekTax';
import { countEn, gazetteEn, kyaEn } from './cite';

const f = fmtFor('en');
export const ATHENS_AREA_EN = 'the 1st, 2nd and 3rd municipal districts of Athens';
export const THESS_AREA_EN = 'the 1st Municipal Community of Thessaloniki';

export const STR_FREEZE_WHERE_EN = `In ${ATHENS_AREA_EN} until ${f.date(ATHENS.to)}, and in ${THESS_AREA_EN} from ${f.date(THESS.from)} to ${f.date(THESS.to)}, `
  + `a property that was never in the registry cannot be registered (${kyaEn(THESS.extension)}, ${gazetteEn(THESS.extensionFek)}).`;
export const STR_FREEZE_KEPT_EN = 'A property that was already registered can get a new number if you inherit it or if only the manager changes (AADE circular E.2049/2025).';
export const STR_FREEZE_SOLD_EN = 'If you sell it or give it away, it leaves the registry and cannot return while the freeze lasts. Inheritance does not remove it.';

export const STR_FINE_SHORT_EN = `${f.fpRate(STR_FINE.share * 100)} of the year’s gross income, at least ${f.feWhole(STR_FINE.min)}`;
export const STR_ZONE_FINE_EN = `${f.fpRate(STR_ZONE_FINE.share * 100)} of the short-term rental income, at least ${f.feWhole(STR_ZONE_FINE.min)}. `
  + `If a new violation is found in the same year, the fine is all the rent collected since the previous inspection, at least ${f.feWhole(STR_ZONE_FINE.repeatMin)}. `
  + 'It applies whether the booking is made on a platform or not.';
export const STR_DECLARATION_MISSING_EN = `a fine of ${STR_DECLARATION_FINE.times === 2 ? 'twice' : `${countEn(STR_DECLARATION_FINE.times)} times`} the rent the platform shows on the day of the inspection`;
export const STR_DECLARATION_LATE_EN = `${f.feWhole(STR_DECLARATION_FINE.late)}, unless the income is already in that year’s tax return`;

export const STR_VAT_ANSWER_EN = `It depends on how many properties you let. With up to ${countEn(STR_INDIVIDUAL_MAX_PROPERTIES)}, as a private individual and with nothing beyond bed linen, no. `
  + `With ${countEn(STR_INDIVIDUAL_MAX_PROPERTIES + 1)} or more, or if a company is the landlord, the rent is subject to ${f.fpRate(STR_VAT.pct)} VAT even without any services (Article 8(2) of the VAT Code, Law 5144/2024). `
  + `If your income the year before was up to ${f.feWhole(STR_VAT.smallBusinessLimit)}, ask an accountant whether the small-business exemption (Article 44) applies. `
  + 'If you provide services, such as breakfast or cleaning during the stay, the activity is a business.';
