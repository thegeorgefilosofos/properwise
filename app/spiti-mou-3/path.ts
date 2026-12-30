// Η διεύθυνση, το όνομα και η ημερομηνία του ελέγχου «Δικαιούμαι το Σπίτι μου ΙΙΙ;»,
// σε δικό τους φύλλο όπως το app/typos/path.ts: τα διαβάζουν ο χάρτης, ο
// κατάλογος και η κάρτα κοινοποίησης χωρίς να κουβαλούν τη σελίδα.
import { SITE } from '@/lib/core/site';
import { utmLink, SHARE_UTM } from '@/lib/analytics/utmLink';

/**
 * Ο έλεγχος κριτηρίων σε δική του διεύθυνση (23/12/2026). Οι αναρτήσεις έστελναν
 * στο /ypologismos-stegastikou-daneiou#spiti-mou-3: το # δεν φτάνει στον
 * διακομιστή, οπότε η προεπισκόπηση σε Facebook, LinkedIn και WhatsApp ήταν
 * του υπολογιστή δόσης. Από τον διανομέα του /en, χωρίς δική της συνάρτηση
 * (next.config.ts, rewrites). Με αγγλική από 30/12/2026: το πρόγραμμα το ζητούν και
 * κάτοικοι Ελλάδας που δεν διαβάζουν ελληνικά.
 */
export const SPITI3_PATH = '/spiti-mou-3';
export const SPITI3_INTERNAL = '/en/_spiti-mou-3';
/** Η ερώτηση της ανάρτησης· ίδια με το `Δικαιούμαι το ${SPITI_MOU_3.name};` (το ελέγχει το view.test.ts). */
export const SPITI3_LABEL = 'Δικαιούμαι το Σπίτι μου ΙΙΙ;';
/** Η καμπάνια των συνδέσμων του θέματος (lib/analytics/utmLink.ts). */
const SPITI3_CAMPAIGN = 'spiti-mou-3';
/** Ο σύνδεσμος του κουμπιού «Κοινοποίηση»: η σελίδα χωρίς τα στοιχεία του επισκέπτη, με utm. */
export const SPITI3_SHARE_URL = utmLink(SITE + SPITI3_PATH, { ...SHARE_UTM, campaign: SPITI3_CAMPAIGN });
export const SPITI3_EN_PATH = '/en/spiti-mou-3-eligibility';
export const SPITI3_EN_LABEL = 'Do I qualify for Spiti mou III?';
export const SPITI3_EN_SHARE_URL = utmLink(SITE + SPITI3_EN_PATH, { ...SHARE_UTM, campaign: SPITI3_CAMPAIGN });
