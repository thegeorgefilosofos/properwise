#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΙΝΑΚΕΣ ΠΟΥ ΔΕΝ ΑΓΓΙΖΕΙ ΠΟΤΕ Ο ΠΕΛΑΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Εντεκα πίνακες έχουν RLS ενεργό και ΚΑΜΙΑ πολιτική. Δεν είναι παράλειψη: είναι
// η σχεδίαση. Τους γράφει και τους διαβάζει μόνο ο `service_role` (edge
// functions) ή συναρτήσεις SECURITY DEFINER με ιδιοκτήτη `postgres`.
//
// Με τη μετανάστευση `20260808120000_service_only_tables_revoke` οι τέσσερις
// από αυτούς που κρατούσαν ακόμη δικαιώματα για `anon` και `authenticated` τα
// έχασαν, ώστε η άρνηση να μη στηρίζεται σε ΕΝΑ μηχανισμό.
//
// ΤΙ ΠΑΕΙ ΣΤΡΑΒΑ ΧΩΡΙΣ ΑΥΤΟΝ ΤΟΝ ΦΥΛΑΚΑ. Κάποιος γράφει, καλόπιστα,
// `supabase.from('referrals').select(...)` μέσα σε component. Πριν την
// ανάκληση, το ερώτημα γύριζε ΑΘΟΡΥΒΑ μηδέν γραμμές — το RLS αρνιόταν χωρίς
// σφάλμα — και η οθόνη έδειχνε «δεν έχεις προσκλήσεις» σε κάποιον που είχε.
// Μετά την ανάκληση γυρίζει σφάλμα δικαιωμάτων. Και στις δύο περιπτώσεις η
// αιτία είναι ίδια και δυσδιάκριτη από την οθόνη· εδώ πιάνεται στο CI, με
// ονομαστική εξήγηση αντί για μηδενικά αποτελέσματα.
//
// Η ΣΩΣΤΗ ΔΙΑΔΡΟΜΗ: κλήση RPC σε συνάρτηση SECURITY DEFINER που ελέγχει η ίδια
// ποιος ρωτά — έτσι δουλεύουν ήδη οι `get_referral_*` και η `next_invoice_number`.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { findSources } from './lib/find-tests.mjs'

/**
 * Οι πίνακες μόνο-υπηρεσίας: RLS ενεργό, μηδέν πολιτικές, μηδέν δικαιώματα σε
 * ρόλους πελάτη. Η λίστα καθρεφτίζει τον κατάλογο της παραγωγής.
 */
const SERVICE_ONLY = [
  'account_deletion_incidents',
  'ai_budget',
  'ai_usage',
  // Ενα αίτημα AI ή σάρωσης ανά γραμμή (20261005150000). Το γράφουν μόνο οι
  // take_ai_unit, take_scan_unit και refund_ai_unit, με τον ρόλο υπηρεσίας.
  'ai_usage_requests',
  // Το φράγμα ρυθμού του /api/anthropic (20261208120000). Το γράφει μόνο η
  // take_ai_request_slot, με τον ρόλο υπηρεσίας.
  'ai_request_rate',
  'bank_connection_refs',
  'cron_secrets',
  'email_outbox',
  'feedback_campaign_winners',
  // Προσκλήσεις αποδοχής της κλήρωσης (20261116173000): μόνο το SHA-256 του
  // διακριτικού. Ο χρήστης περνά από τις accept_* και τη my_feedback_status.
  'feedback_prize_offers',
  'invoice_counters',
  // Μισθώσεις «ένα τρέξιμο τη φορά» (20261018164200). Τις γράφουν μόνο οι
  // try/release_email_schedule_lock, από την edge function με SERVICE_KEY.
  'job_leases',
  // Η έρευνα ιδιοκτητών (20261206120000): τη γράφει μόνο η survey_submit από
  // το lib/erevna/serve.ts και την εξαργυρώνει η σκανδάλη claim_survey_trial.
  'landlord_survey',
  'portal_pin_attempts',
  // Μέτρηση προϊόντος. Γράφεται ΜΟΝΟ μέσω της RPC log_event, που ορίζει τον
  // χρήστη από το auth.uid(). Ο περιηγητής δεν το αγγίζει ποτέ απευθείας.
  'product_events',
  // Ο εφάπαξ κωδικός έκπτωσης του φίλου (20261217120000): μόνο οι
  // my_friend_discount_code και keep_friend_discount_code.
  'referral_friend_codes',
  'referrals',
  // Μετρητής σαρώσεων ανά μήνα. Γράφεται ΜΟΝΟ μέσω των RPC bump_scan_usage
  // και refund_scan_usage, από τη διαδρομή /api/anthropic.
  'scan_usage',
  'send_quota',
  // Ποιον απαντήσαμε αυτόματα και πότε (reply_ack). Γράφεται ΜΟΝΟ μέσω της RPC
  // try_support_ack· είναι λίστα όσων επικοινώνησαν με την υποστήριξη και
  // κανένας πελάτης δεν πρέπει να τη διαβάζει.
  'support_ack_log',
  // Οι τιμές ζώνης όλης της χώρας (20261228180000). Δημόσια δεδομένα που διαβάζονται
  // μόνο από τις zone_search και zone_area, λίγες γραμμές τη φορά.
  'zone_areas',
  'zone_prices',
]

/**
 * Πού ΕΠΙΤΡΕΠΕΤΑΙ να εμφανίζονται: edge functions (τρέχουν με SERVICE_KEY),
 * migrations (ορίζουν τους πίνακες), τύποι βάσης (παράγονται αυτόματα) και ο
 * ίδιος ο φύλακας.
 */
const ALLOWED = /^(supabase\/functions|supabase\/migrations|scripts\/|lib\/supabase\/tables\.ts)/

const findings = []
for (const file of findSources()) {
  if (ALLOWED.test(file) || file.includes('.test.')) continue
  const src = readFileSync(file, 'utf8')
  src.split('\n').forEach((line, i) => {
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return
    for (const table of SERVICE_ONLY) {
      // Μόνο η μορφή πρόσβασης, όχι η λέξη μέσα σε κείμενο: «referrals» σε
      // ελληνική πρόταση δεν είναι ερώτημα.
      if (!new RegExp(`\\.from\\(\\s*['"\`]${table}['"\`]`).test(line)) continue
      findings.push({ file, line: i + 1, table, code: t.slice(0, 100) })
    }
  })
}

if (findings.length) {
  console.error('✗ Πρόσβαση πελάτη σε πίνακα μόνο-υπηρεσίας:\n')
  for (const f of findings) console.error(`  ${f.file}:${f.line}  [${f.table}]\n    ${f.code}`)
  console.error('\n  Αυτοί οι πίνακες έχουν RLS χωρίς πολιτικές και μηδέν δικαιώματα για anon/authenticated.')
  console.error('  Το ερώτημα δεν θα επιστρέψει δεδομένα — θα αποτύχει ή θα γυρίσει άδειο, αθόρυβα.')
  console.error('  Χρησιμοποίησε RPC σε συνάρτηση SECURITY DEFINER, όπως οι get_referral_* .')
  process.exit(1)
}
console.log(`✓ κανένας από τους ${SERVICE_ONLY.length} πίνακες μόνο-υπηρεσίας δεν διαβάζεται από πελάτη`)
