// npx tsx scripts/marketing/syndesmoi.ts /spiti-mou-3 spiti-mou-3
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΣΥΝΔΕΣΜΟΙ ΜΙΑΣ ΑΝΑΡΤΗΣΗΣ, ΕΝΑΣ ΑΝΑ ΘΕΣΗ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Πριν από κάθε ανάρτηση δίνεις τη διαδρομή της σελίδας και την καμπάνια· βγαίνει
// ένας σύνδεσμος για το αυτοκόλλητο της στόρι, το πρώτο σχόλιο, το Facebook,
// το LinkedIn και την περιγραφή του YouTube (lib/analytics/utmLink.ts). Ετσι
// η επίσκεψη και η εγγραφή λένε από ποια θέση ήρθαν.
// ═══════════════════════════════════════════════════════════════════════════
import { SITE } from '@/lib/core/site';
import { postLinks } from '@/lib/analytics/utmLink';

const [path, campaign] = process.argv.slice(2);
if (!path?.startsWith('/') || !campaign || !/^[a-z0-9-]+$/.test(campaign)) {
  console.error('Χρήση: npx tsx scripts/marketing/syndesmoi.ts /διαδρομή καμπάνια (λατινικά πεζά και παύλες)');
  process.exit(1);
}
for (const [slot, url] of Object.entries(postLinks(SITE + path, campaign))) console.log(`${slot.padEnd(20)} ${url}`);
