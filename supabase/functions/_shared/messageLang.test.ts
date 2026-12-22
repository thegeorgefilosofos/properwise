// npx tsx supabase/functions/_shared/messageLang.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΗΝΥΜΑΤΑ ΣΕ ΔΥΟ ΓΛΩΣΣΕΣ: ΤΑ ΕΛΛΗΝΙΚΑ ΜΕΝΟΥΝ ΙΔΙΑ ΩΣ ΤΟ BYTE
// ─────────────────────────────────────────────────────────────────────────
// Κάθε πρότυπο αποδίδεται με σταθερά δεδομένα δύο φορές:
//   · στα ελληνικά το αποτύπωμα (sha256) πρέπει να είναι ΑΚΡΙΒΩΣ αυτό που
//     έδινε ο κώδικας πριν μπουν τα αγγλικά (καταγράφηκε πάνω στο main πριν
//     αλλάξει γραμμή)·
//   · στα αγγλικά το ορατό κείμενο δεν έχει ελληνικό γράμμα, εκτός από τα
//     κύρια ονόματα που εξηγούνται δίπλα τους (ΕΝΦΙΑ κ.λπ.) και ό,τι έγραψε ο
//     ίδιος ο χρήστης (τίτλος γεγονότος, όνομα ακινήτου).
// Αν αλλάξει σκόπιμα ελληνικό κείμενο, το αποτύπωμα ξαναγράφεται στο ίδιο PR
// και η αλλαγή φαίνεται στη διαφορά.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto'
import { FIXTURES } from './messageFixtures.ts'
import { emailShell, button } from './emailTemplates.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }
const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 16)

/** Τα αποτυπώματα των ελληνικών, από τον κώδικα πριν από τα αγγλικά. */
const EL_SHA: Record<string, string> = {
  'shell-default': '2ff8015c1e785bf9',
  'shell-unsub': '73e2aaaadf71f46b',
  'shell-footer': '8ce90d3eddc4374b',
  'reminder-7days-1': '19fa3e2c2d76a941',
  'reminder-7days-3': '4b39d5efbe2f59ea',
  'reminder-3days-1': 'efbb71367ffaa948',
  'reminder-3days-3': '713bdd8197da3537',
  'reminder-1day-1': '63f25df7e294c71e',
  'reminder-1day-3': 'af80a77aab339a37',
  'reminder-today-1': 'd0ede43d080ec4ec',
  'reminder-today-3': '552a1ae90e376393',
  'reminder-overdue-1': '1f7675339383fc45',
  'reminder-overdue-3': '5f8cd32be00d09d8',
  'dunning-1': '1944f1e8b4f3c20a',
  'dunning-2': '6e817fea05617442',
  'dunning-3': 'c86e846e363c5645',
  'welcome-free': 'e288746f4e0bcac8',
  'welcome-individual': 'bb50a6344fab2b16',
  'welcome-professional': '66f78d0feefa26ee',
  'upgraded-solo': '9ed9cc9ce0f533fa',
  'upgraded-owner': 'fb8b4dec76153cc3',
  'upgraded-agency': '590cce412974be04',
  'upgraded-office': '792f91134f775f0e',
  'downgraded-free': 'a9a92719cab8f441',
  'downgraded-owner': 'a34b119c5ff73d5f',
  'new-property': 'cd1ccdf4a3b36895',
  'feedback': '44e74c165cd78533',
  'mobile-launch': '3cb04099475ec895',
  'referral': 'd5e44722290b4a38',
  'upsell': '673fa2db1584c69d',
  'upsell-disc': 'df07d4b3afda88ea',
  'legislation': '54851d957b284ce7',
  'seasonal': 'ad036aaa75061ad8',
  'client-message': 'f098f6635df4730f',
  'client-message-anon': '3a805c5833e40e23',
  // PR 2: οι υπόλοιπες συναρτήσεις άκρης και ο κατάλογος (από τον κώδικα πριν από τα αγγλικά).
  'welcome-free-en': 'e288746f4e0bcac8',
  'welcome-individual-en': 'bb50a6344fab2b16',
  'welcome-professional-en': '66f78d0feefa26ee',
  'upgraded-solo-en': '9ed9cc9ce0f533fa',
  'upgraded-owner-en': 'fb8b4dec76153cc3',
  'upgraded-agency-en': '590cce412974be04',
  'upgraded-office-en': '792f91134f775f0e',
  'downgraded-free-en': 'afe5eb3412365bc1',
  'downgraded-owner-en': 'a34b119c5ff73d5f',
  'new-property-en': '18e2e67557a37ebf',
  'feedback-en': '6b5cd57a78950658',
  'mobile-launch-en': '3cb04099475ec895',
  'referral-en': '20b94144c988a202',
  'upsell-en': 'ac02c0b9f5d0e038',
  'upsell-disc-en': '23e26e300c4ee702',
  'legislation-en': 'edd61d9739824c01',
  'seasonal-en': '4c1929547714a555',
  'client-message-en': '0aa57c27a9107409',
  'catalog-account_lapse_warning': '2b47233f450b1dd2',
  'catalog-account_lapse_warning-bare': '1623eb656dff14b2',
  'catalog-accountant_invite': '08f33cd603280dc0',
  'catalog-accountant_invite-bare': '6077afed29f9e8ac',
  'catalog-accountant_request_answered': '19e691f967d711e7',
  'catalog-accountant_request_answered-bare': '8c03e2b031c635bc',
  'catalog-add_first_property': '93e9941b7a72304c',
  'catalog-add_first_property-bare': '1fadbad54c9915df',
  'catalog-anniversary': 'dcba39a236da50df',
  'catalog-anniversary-bare': '18d18264f8164139',
  'catalog-annual_discount': '18c088e76421a033',
  'catalog-annual_discount-bare': '6a9e0ee8e93765cd',
  'catalog-appointment_missed': 'b77db44cb17c5842',
  'catalog-appointment_missed-bare': '37e2bb14ebb42969',
  'catalog-appointment_reminder': 'f62b1090f5b97798',
  'catalog-appointment_reminder-bare': '280f93fccd283d9f',
  'catalog-assistant_showcase': '137b2acf48878b3b',
  'catalog-assistant_showcase-bare': '5e22a45e054b3e9b',
  'catalog-assistant_upgraded': '91a461df68bcff8d',
  'catalog-assistant_upgraded-bare': '74234e98afe7498f',
  'catalog-best_practice_tip': 'a2843556bc3b1ee2',
  'catalog-best_practice_tip-bare': 'd529b052827886e1',
  'catalog-black_friday': 'df05f08dbd1c737e',
  'catalog-black_friday-bare': '74234e98afe7498f',
  'catalog-card_expiring': '8904fc9e60b1c765',
  'catalog-card_expiring-bare': 'eb0f68567a9aa74c',
  'catalog-certificate_expiring': 'd245bc5e4b33de8a',
  'catalog-certificate_expiring-bare': '54c58ca340fb7614',
  'catalog-changelog_monthly': '47b89706a3efa67b',
  'catalog-changelog_monthly-bare': 'f287133aebb8b2f6',
  'catalog-charge_upcoming': 'ae931964af732dc4',
  'catalog-charge_upcoming-bare': 'ddd4ff68fbe3038d',
  'catalog-checkin_today': 'aa52dcc1ed4567ec',
  'catalog-checkin_today-bare': '6467582162e84103',
  'catalog-checkout_today': '3c8c66c922f25158',
  'catalog-checkout_today-bare': '469cd81725c3e374',
  'catalog-christmas': '4821d8520bc0a011',
  'catalog-christmas-bare': 'fe5a9169cb39123f',
  'catalog-churn_survey': '9b59493ae39cb605',
  'catalog-churn_survey-bare': '32e8dc4adf26a61d',
  'catalog-cleaning_scheduled': '8b62beb9e09f4890',
  'catalog-cleaning_scheduled-bare': '289228ca5f1ae41c',
  'catalog-connect_bank': 'c3c99729b3fdd1c9',
  'catalog-connect_bank-bare': 'c3c32a25e30f13c2',
  'catalog-connect_calendar': '19baf6390ca72158',
  'catalog-connect_calendar-bare': 'b06531a532f41461',
  'catalog-coowner_statement': '3cc6da770cc8b366',
  'catalog-coowner_statement-bare': '429c3405a1835594',
  'catalog-cyber_monday': 'a07d62160d001f2d',
  'catalog-cyber_monday-bare': '74234e98afe7498f',
  // Νέο μήνυμα (22/12/2026): το αποτύπωμα γράφτηκε με την πρώτη του μορφή.
  'catalog-correction_notice': '892c4b9eca25f49f',
  'catalog-correction_notice-bare': '74234e98afe7498f',
  'catalog-data_retention_notice': '1d95bc042c6530a7',
  'catalog-data_retention_notice-bare': '1fc92fd7c69ab134',
  'catalog-deposit_reminder': '689cca3713b93198',
  'catalog-deposit_reminder-bare': 'ec5c4e2a3fa56d09',
  'catalog-digest_obligations': 'daacfcb986830101',
  'catalog-digest_obligations-bare': '02547a2c0a89bda8',
  'catalog-digest_str_today': 'cc6a246d7a095b6d',
  'catalog-digest_str_today-bare': '00c9fc92d2bb7de7',
  'catalog-digest_tax': 'caa50d86b6f6505c',
  'catalog-digest_tax-bare': '0803e614ee607dbd',
  // Νέο μήνυμα (εβδομαδιαία σύνοψη, 30/11/2026): το αποτύπωμα γράφτηκε μαζί του.
  'catalog-digest_weekly': '3d1937e6eadcd39b',
  'catalog-digest_weekly-bare': 'f7e80a84f2534958',
  'catalog-document_pack': 'e12d09ae734d3b9d',
  'catalog-document_pack-bare': 'c01a70503c9de8d2',
  'catalog-dunning_1': 'c8a7737a814dcf17',
  'catalog-dunning_1-bare': '62074ce9fef1cc08',
  'catalog-dunning_2': 'a1bf3af66ce76175',
  'catalog-dunning_2-bare': '6dcf1b88f937bf57',
  'catalog-dunning_final': '6784ea15a4ba6d90',
  'catalog-dunning_final-bare': '2566c63da0d9243f',
  'catalog-energy_pulse': 'cc4271238c3dc903',
  'catalog-energy_pulse-bare': '338b178b37f90683',
  'catalog-energy_savings': '7a615a0bb601e070',
  'catalog-energy_savings-bare': 'aa814b498a2f181d',
  'catalog-enfia_installment_reminder': '4237137bc138d9ca',
  'catalog-enfia_installment_reminder-bare': '9aa030d1a0b3ebef',
  'catalog-feature_launch': 'adf532fad5e810b5',
  'catalog-feature_launch-bare': 'df4c10b168bef251',
  'catalog-feedback_lottery': '9374a34e2246c12a',
  'catalog-feedback_lottery-bare': 'fb66b3f43fa285c1',
  'catalog-feedback_prize_won': '75dc6ba90df99f26',
  'catalog-feedback_prize_won-bare': '74234e98afe7498f',
  'catalog-feedback_week1': '0cc65d13c58fbe82',
  'catalog-feedback_week1-bare': 'c24879af104a9b4d',
  'catalog-first_property_success': '8e799629f0ab1162',
  'catalog-first_property_success-bare': 'b044d2bb1931c676',
  'catalog-free_month_upgrade': '841a285bd547d967',
  'catalog-free_month_upgrade-bare': 'a432d4b92f580bb4',
  'catalog-inactive_30': '772c5f8cf70d65dd',
  'catalog-inactive_30-bare': 'e2926230164c6307',
  'catalog-inactive_60': '259eb9729ac48a57',
  'catalog-inactive_60-bare': 'f3708b1e209a9142',
  'catalog-inspection_due': '460204e6f71f347a',
  'catalog-inspection_due-bare': '2ff15f0e582368ca',
  'catalog-insurance_enfia': '3db5ddeefa640b58',
  'catalog-insurance_enfia-bare': '4647427b699959d1',
  'catalog-insurance_expiring': '40749ba2ef327dd8',
  'catalog-insurance_expiring-bare': 'f65f6ab3f8f1863d',
  'catalog-lease_declaration_reminder': '012400448977f7aa',
  'catalog-lease_declaration_reminder-bare': '3ede3b7ddfa64ab0',
  'catalog-lease_ending': '890eddbac06f32c6',
  'catalog-lease_ending-bare': 'a361b1bd57690ab3',
  'catalog-lease_renewal_prompt': '9a4b7c052e98dd80',
  'catalog-lease_renewal_prompt-bare': '976f361676311fcd',
  'catalog-legislation_update': '5a82bd3053408bcf',
  'catalog-legislation_update-bare': '8363802feb3cbf76',
  'catalog-limit_reached': '26b6bf5885c3ad84',
  'catalog-limit_reached-bare': 'd163bb6538e7d2c0',
  'catalog-loan_costs': '6a0ccc46b472d478',
  'catalog-loan_costs-bare': '7a037784730da4d4',
  'catalog-loan_first_scenario': '97c68b3acc3c30c6',
  'catalog-loan_first_scenario-bare': 'bfd54745edd6a9a2',
  'catalog-maintenance_completed': '7ed1ac7f25185093',
  'catalog-maintenance_completed-bare': 'd8dd5df7a4d3b3d6',
  'catalog-maintenance_requested': '1059ec3bbcdb030e',
  'catalog-maintenance_requested-bare': '9e61c8d37115a3b0',
  'catalog-maintenance_scheduled': 'a2670838d6f0d719',
  'catalog-maintenance_scheduled-bare': 'aa71043f9a5cc81d',
  'catalog-market_digest': '2faa524fe37e9ee6',
  'catalog-market_digest-bare': 'bd0111779e93b9a7',
  'catalog-milestone_reached': '5e3d717b83b3bddb',
  'catalog-milestone_reached-bare': '5613a720572b1388',
  'catalog-mobile_launch': 'fd860226da7f34bf',
  'catalog-mobile_launch-bare': '57a6ad180a747611',
  'catalog-monthly_statement': 'adb7b14005ae0c54',
  'catalog-monthly_statement-bare': 'e7dd849e37afef33',
  'catalog-new_year': 'ba74430e03b7bcdf',
  'catalog-new_year-bare': '74234e98afe7498f',
  'catalog-news_insurance_risk': '2646b6f40cf34ca7',
  'catalog-news_insurance_risk-bare': 'cd8e18e3ba142ced',
  'catalog-news_market': '77a55b8c8680f1bc',
  'catalog-news_market-bare': '12be3c2c04a3c8f4',
  'catalog-news_rate_move': '90ddd17f3f8f94c9',
  'catalog-news_rate_move-bare': '0b18a364c36f8b4f',
  'catalog-news_tax_change': '35881cea0576da85',
  'catalog-news_tax_change-bare': '37f7403d9e51dfbc',
  'catalog-news_utility_prices': '46b56cad88321b34',
  'catalog-news_utility_prices-bare': '36a7ba12ffbc5d85',
  'catalog-nps_survey': 'c4d94755c1f49482',
  'catalog-nps_survey-bare': 'f56d4b916e4ac404',
  'catalog-occupancy_gap': '4c779a325ca14800',
  'catalog-occupancy_gap-bare': '207ac2c9183babb7',
  'catalog-payment_failed': 'c28f45b1b24df9ec',
  'catalog-payment_failed-bare': '8db4f1e9d4b16923',
  'catalog-payout_received': '5326adef8d44ad24',
  'catalog-payout_received-bare': '6043604949d03bda',
  'catalog-plan_changed': '4d5dba44e97fd984',
  'catalog-plan_changed-bare': 'd0403bd00a8d4e30',
  'catalog-plan_comparison': 'b68667b318c8dcc8',
  'catalog-plan_comparison-bare': '3454d16e299dac13',
  'catalog-portfolio_digest_nudge': '38da9f645f31920b',
  'catalog-portfolio_digest_nudge-bare': '41284717f4cb6b34',
  'catalog-product_update': '8fdd27740305d5da',
  'catalog-product_update-bare': 'b920de29387b58fd',
  'catalog-quarterly_review': 'a85d222d7e5f4de6',
  'catalog-quarterly_review-bare': '174ad9d95d769572',
  'catalog-rate_alert': '50c1058f53f4bc44',
  'catalog-rate_alert-bare': '2a5b8d7e216efc28',
  'catalog-reactivation_offer': 'b9491f38f85888d3',
  'catalog-reactivation_offer-bare': '74234e98afe7498f',
  'catalog-recap_week2': '363c208a6553ad73',
  'catalog-recap_week2-bare': 'f73a2e6e09942ce2',
  'catalog-referral_friend_activated': '3b94c04e91fcfd2c',
  'catalog-referral_friend_activated-bare': '5047bce27ec94213',
  'catalog-referral_invite': 'c30cce82e097d3af',
  'catalog-referral_invite-bare': '850d45684ef2e7cb',
  'catalog-referral_reminder': '6333eb16817db3f2',
  'catalog-referral_reminder-bare': 'd9b226dd919b0adc',
  'catalog-referral_reward': 'e3a4073c98adb46c',
  'catalog-referral_reward-bare': '5f34c6482a2f6884',
  'catalog-rent_benchmark_alert': 'b3a0d9fe86e749ee',
  'catalog-rent_benchmark_alert-bare': '0ef846e217888029',
  'catalog-rent_pending': 'b0051966b579dd3f',
  'catalog-rent_pending-bare': '5f4bd15f80e9be33',
  'catalog-reply_ack': '6c4c2e34c1f170e9',
  'catalog-reply_ack-bare': '7297b4b69662cf38',
  'catalog-review_request': '2b8126725e92c2e7',
  'catalog-review_request-bare': 'fc6eb8e02a0db5f4',
  'catalog-roadmap_preview': 'd5319c5d3d9439a4',
  'catalog-roadmap_preview-bare': 'c63364f9f6f02c75',
  'catalog-roi_proof': '097109f805150677',
  'catalog-roi_proof-bare': 'ffb949351e5be280',
  'catalog-security_login': '2b75c71ff63a7dcb',
  'catalog-security_login-bare': '070f7e7d5fc15e5b',
  'catalog-social_proof': '9309af0cc3878da9',
  'catalog-social_proof-bare': '4bcf0dac88f12f9e',
  'catalog-str_registration_reminder': '673b66ce9f2b436c',
  'catalog-str_registration_reminder-bare': '1daf4a68533d0b13',
  'catalog-str_season_recap': 'ec1b0889cd5efe83',
  'catalog-str_season_recap-bare': '6f1bd3d22194db65',
  'catalog-str_stay_tax': 'a2009dce1ff0b3e3',
  'catalog-str_stay_tax-bare': 'b6cabc410d66ab57',
  'catalog-subscription_receipt': '61bcbae4fe924d6b',
  'catalog-subscription_receipt-bare': '23aa79d29e8a662c',
  'catalog-summer_str': 'a16790b9d6d75797',
  'catalog-summer_str-bare': '74234e98afe7498f',
  'catalog-takk_seasonal_rate_switch': '74c4fa1cba4350e4',
  'catalog-takk_seasonal_rate_switch-bare': '9dc0113caf91470a',
  'catalog-tax_e2': '10bd7e829f389f3b',
  'catalog-tax_e2-bare': '1bbe9491d14af338',
  'catalog-tax_enfia': 'a2ba8ec474f5ef98',
  'catalog-tax_enfia-bare': '673b11735d0d9a85',
  'catalog-tax_installment': '4d50ae927a0e88fd',
  'catalog-tax_installment-bare': '7072be1a3b9ea34c',
  'catalog-tax_season': 'e9cd2b67e33f0ff0',
  'catalog-tax_season-bare': 'f0e0a2432841c58f',
  'catalog-tenant_rent_receipt': 'c7319a9dbff49a68',
  'catalog-tenant_rent_receipt-bare': 'b33a8a0cbf4c35da',
  'catalog-tip_assistant': '4c43b8e580267805',
  'catalog-tip_assistant-bare': '35cbdaa606508f97',
  'catalog-tip_reports': 'dead63dfa39b2cc8',
  'catalog-tip_reports-bare': '9c1e62b0e693ba55',
  'catalog-trial_ending': 'baaabbddde4fa586',
  'catalog-trial_ending-bare': '1395dc29b7daf386',
  'catalog-trial_started': '389a3b25199941c6',
  'catalog-trial_started-bare': '1f3efe777cac6ae4',
  'catalog-upsell_to_individual': '92dd2cf3f46f4f45',
  'catalog-upsell_to_individual-bare': '0a6acbc7f5f36ac3',
  'catalog-upsell_to_professional': '5a3e6c37a368d546',
  'catalog-upsell_to_professional-bare': '0d6bbf4928af99da',
  'catalog-utility_bill_due': 'f9c60dc0dfa4bd33',
  'catalog-utility_bill_due-bare': 'c0adfaba5676cee9',
  'catalog-value_left': 'a90d836e759b33e9',
  'catalog-value_left-bare': '881ed5469ca334ac',
  'catalog-voice_entry': '54e6b5768fc86bf0',
  'catalog-voice_entry-bare': '9f40376aec904573',
  'catalog-webinar_invite': '94435a09614cf6c4',
  'catalog-webinar_invite-bare': '74234e98afe7498f',
  'catalog-welcome_free': '57ae66edc5cae020',
  'catalog-welcome_free-bare': '11484babb97e4713',
  'catalog-welcome_individual': 'e1ad588536ebaf80',
  'catalog-welcome_individual-bare': '98b6a0ba546b09aa',
  'catalog-welcome_professional': '32f3a021dc9e3526',
  'catalog-welcome_professional-bare': 'e6d768c13ce4d63b',
  'catalog-winback_downgrade': '7db44a960aeb0400',
  'catalog-winback_downgrade-bare': 'a31dbb54e3c37fd2',
  'catalog-winback_offer': 'b34ac246a6c2c331',
  'catalog-winback_offer-bare': '74234e98afe7498f',
  'catalog-year_end': '27b29ce1336a6eb4',
  'catalog-year_end-bare': '6f120e9b67b7b159',
  'catalog-yield_boost': '02f631347aacf10e',
  'catalog-yield_boost-bare': 'd73fe6d9e1df1f69',
  'firm-invite': '05d23ad7da9b0776',
  'firm-invite-anon': 'ed2d6d8407665b67',
  'org-invite': '1720aa4d7402fa8d',
  'org-invite-anon': 'ec227edc1fa08770',
  'test-notification': '6093d50e1a184e3c',
  'confirm-address': '3dab69354b2bf1cb',
  'mobile-app-out': '72cb8cd4d1cdd19a',
  'newsletter': '39b6dec8283ba152',
  'statement': '3e9b772332d9ef29',
  'market-digest': '13ca706aae6b4d1b',
}

if (process.argv.includes('--print')) {
  for (const f of FIXTURES) console.log(`  '${f.name}': '${sha(f.el())}',`)
  process.exit(0)
}

for (const f of FIXTURES) ok(`ελληνικά ίδια: ${f.name}`, EL_SHA[f.name] === sha(f.el()))

// ── Τα αγγλικά: ορατό κείμενο χωρίς ελληνικό γράμμα ──────────────────────
// Ορατό = ό,τι μένει χωρίς <style>, σχόλια (υποθετικά του Outlook) και ετικέτες.
// Σάρωση με θέσεις, όχι με regex που κόβει ετικέτες (CodeQL).
const GREEK = /[\p{Script=Greek}]/u
const cut = (html: string, open: string, close: string) => {
  let res = '', i = 0
  for (;;) {
    const a = html.indexOf(open, i)
    if (a < 0) return res + html.slice(i)
    const b = html.indexOf(close, a + open.length)
    res += html.slice(i, a) + ' '
    if (b < 0) return res
    i = b + close.length
  }
}
const visible = (html: string) => cut(cut(cut(html, '<style', '</style>'), '<!--', '-->'), '<', '>')
/** Κύρια ονόματα που μένουν ελληνικά και εξηγούνται δίπλα τους. Κανένα ακόμη στα πρότυπα αυτά. */
const GLOSSED: string[] = []
const english = FIXTURES.filter(f => f.en)
ok('υπάρχουν αγγλικά πρότυπα', english.length >= 250)
// ΚΑΘΕ ΜΗΝΥΜΑ ΤΟΥ ΚΑΤΑΛΟΓΟΥ ΕΧΕΙ ΑΓΓΛΙΚΟ ΔΙΔΥΜΟ: νέο ελληνικό χωρίς αγγλικό δεν περνά.
for (const f of FIXTURES) if (f.name.startsWith('catalog-')) ok(`αγγλικό δίδυμο: ${f.name}`, !!f.en)
for (const f of english) {
  const en = f.en!()
  let text = visible(en)
  for (const g of GLOSSED) text = text.split(g).join('')
  const m = GREEK.exec(text)
  ok(`αγγλικά χωρίς ελληνικό γράμμα: ${f.name}${m ? ` («${text.slice(Math.max(0, m.index - 30), m.index + 30).trim()}»)` : ''}`, !m)
  // Μήνυμα που δεν στέλνεται χωρίς τα δεδομένα του (`null`) είναι `null` και στις δύο.
  if (en !== 'null') ok(`αγγλικά διαφέρουν: ${f.name}`, en !== f.el())
  else ok(`και τα αγγλικά δεν στέλνονται: ${f.name}`, f.el() === 'null')
  // Ολόκληρο έγγραφο (το κέλυφος, με τα xmlns του Outlook): δηλώνει τη γλώσσα του.
  if (en.includes('xmlns:v=')) ok(`lang="en": ${f.name}`, en.includes('lang="en" dir="ltr"'))
}

// ── Τα γεγονότα μένουν ίδια: ποσά και ημερομηνίες σε ελληνική μορφή ───────
const r3 = FIXTURES.find(f => f.name === 'reminder-7days-3')!
ok('ίδια ποσά και στις δύο γλώσσες', ['123,45€', '1.234,50€', '1.357,95€', '30/11/2026', '01/12/2026'].every(x => r3.el().includes(x) && r3.en!().includes(x)))
ok('η φορολογική προθεσμία παίρνει τίτλο από το είδος της', r3.en!().includes('ENFIA: 4th installment'))
ok('ο τίτλος του χρήστη μένει όπως τον έγραψε', r3.en!().includes('Boiler service'))
const d2 = FIXTURES.find(f => f.name === 'dunning-2')!.en!()
ok('η όχληση λέει τη σειρά της', d2.includes('Second reminder') && d2.includes('notice no. 2') && d2.includes('1.650,50€'))

// ── Τιμή σε ιδιότητα: κανένα εισαγωγικό δεν σπάει το href (CodeQL) ─────
const evil = emailShell({ bodyHtml: button('x', 'https://a.example/"onmouseover="x'), unsubUrl: 'https://a.example/u"><script>' })
ok('το εισαγωγικό στο href διαφεύγεται', !evil.includes('"onmouseover') && evil.includes('&quot;onmouseover') && !evil.includes('<script>'))
ok('απεγγραφή μόνο https/mailto', !emailShell({ bodyHtml: '', unsubUrl: 'javascript:alert(1)' }).includes('javascript:'))

console.log(`messageLang: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
