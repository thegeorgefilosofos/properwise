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
  'shell-default': '6d145c62af74a1a3',
  'shell-unsub': '61acdc6fc819a183',
  'shell-footer': '28f5857d28347d7f',
  'reminder-7days-1': '9b832d5f7dcfdebe',
  'reminder-7days-3': 'a35221c8879dcff2',
  'reminder-3days-1': 'b18d9827e6e75176',
  'reminder-3days-3': 'cb505433c4c75bae',
  'reminder-1day-1': 'a6f99bc7ea7392ab',
  'reminder-1day-3': '8841f693839cb86d',
  'reminder-today-1': 'fa3da46294430a72',
  'reminder-today-3': 'c97d2d624c48ee3d',
  'reminder-overdue-1': '50e68a91afc563ad',
  'reminder-overdue-3': 'c379104c0cec9f1b',
  'dunning-1': '552493de8d00411e',
  'dunning-2': '005be57cc6d9248b',
  'dunning-3': 'e30c5b08723704b2',
  'welcome-free': 'ebab52ecb5bf2a66',
  'welcome-individual': '26f1e982a82079a7',
  'welcome-professional': 'd534086e9755a0c8',
  'upgraded-solo': '80221d92a0b341bf',
  'upgraded-owner': '8bccf1a4b85f9a89',
  'upgraded-agency': '373c9f8f1cff6cc9',
  'upgraded-office': '949bbee2dce1972f',
  'downgraded-free': 'dfb19072e23c19d5',
  'downgraded-owner': 'ac75ed9f8dd70e3d',
  'new-property': '9a15d74856d138da',
  'feedback': '27e01e26c371e134',
  'mobile-launch': 'a4486c3b68600e28',
  'referral': 'bf596a46c8fa1114',
  'upsell': '8a3a9ffe8f563c61',
  'upsell-disc': 'b42d79a1691be602',
  'legislation': 'b0d3b2cabd440755',
  'seasonal': 'a0f43244833a7a9f',
  'client-message': 'b024f2670dfbbb90',
  'client-message-anon': 'fa9e2b3e2b26a344',
  // PR 2: οι υπόλοιπες συναρτήσεις άκρης και ο κατάλογος (από τον κώδικα πριν από τα αγγλικά).
  'welcome-free-en': 'ebab52ecb5bf2a66',
  'welcome-individual-en': '26f1e982a82079a7',
  'welcome-professional-en': 'd534086e9755a0c8',
  'upgraded-solo-en': '80221d92a0b341bf',
  'upgraded-owner-en': '8bccf1a4b85f9a89',
  'upgraded-agency-en': '373c9f8f1cff6cc9',
  'upgraded-office-en': '949bbee2dce1972f',
  'downgraded-free-en': 'd5599226e4077f74',
  'downgraded-owner-en': 'ac75ed9f8dd70e3d',
  'new-property-en': '28759b1ac037b4d8',
  'feedback-en': '3e33bbe63f93299b',
  'mobile-launch-en': 'a4486c3b68600e28',
  'referral-en': '961f055e09bee300',
  'upsell-en': 'cd5ce75d9cc456a8',
  'upsell-disc-en': '3426af8f51c71507',
  'legislation-en': 'a63ca770072b0e11',
  'seasonal-en': '8e56847817fb1065',
  'client-message-en': '5db22ce759381e00',
  'catalog-account_lapse_warning': '425ea5b30a898514',
  'catalog-account_lapse_warning-bare': 'ddfebed117ed2735',
  'catalog-accountant_invite': '13fd47135cd87389',
  'catalog-accountant_invite-bare': '7e6a0b59cda57742',
  'catalog-accountant_request_answered': 'f0037e32499e0072',
  'catalog-accountant_request_answered-bare': '5efc22be2dbf3600',
  'catalog-add_first_property': 'c8dfc4f89169d58d',
  'catalog-add_first_property-bare': '982606193897d35f',
  'catalog-anniversary': '798376b5af75ae68',
  'catalog-anniversary-bare': '8667828dda569ffc',
  'catalog-annual_discount': 'eb7ad7499ace76b3',
  'catalog-annual_discount-bare': '05280382701d8a24',
  'catalog-appointment_missed': 'd83686b123bd41d2',
  'catalog-appointment_missed-bare': '6e8522f1f2a1bd04',
  'catalog-appointment_reminder': 'c250e91a13b040c3',
  'catalog-appointment_reminder-bare': '5670f2361b5cdef4',
  'catalog-assistant_showcase': 'ce7272f2f5d5e2cc',
  'catalog-assistant_showcase-bare': '8431feb5fa827ca4',
  'catalog-assistant_upgraded': 'bb5e8fa3e3f7a04c',
  'catalog-assistant_upgraded-bare': '74234e98afe7498f',
  'catalog-best_practice_tip': 'b2bcad1707250a38',
  'catalog-best_practice_tip-bare': '6a884ff8b7333738',
  'catalog-black_friday': '2a367fff95d60ffe',
  'catalog-black_friday-bare': '74234e98afe7498f',
  'catalog-card_expiring': '65bc3a6fde90a25e',
  'catalog-card_expiring-bare': '4eb9881ade80aff3',
  'catalog-certificate_expiring': 'f87b800ab7028065',
  'catalog-certificate_expiring-bare': 'b0a2221e80062d78',
  'catalog-changelog_monthly': '730995e51d546e6a',
  'catalog-changelog_monthly-bare': 'aba65b2d93162b94',
  'catalog-charge_upcoming': '0ce54cf8becf3216',
  'catalog-charge_upcoming-bare': '497639d583606601',
  'catalog-checkin_today': '5f0d1cd9cd67ff99',
  'catalog-checkin_today-bare': '96a9a9ade98fda57',
  'catalog-checkout_today': '9f58b964dca68650',
  'catalog-checkout_today-bare': 'b88ddf58126e322f',
  'catalog-christmas': '6082664dcee66536',
  'catalog-christmas-bare': '434375da3e7c8b8c',
  'catalog-churn_survey': '97e9f1cebc7e7ab5',
  'catalog-churn_survey-bare': '374934a3b87301f6',
  'catalog-cleaning_scheduled': '45d3ef3bbf99fce1',
  'catalog-cleaning_scheduled-bare': '4f765ee1ec8920bc',
  'catalog-connect_bank': '95a868b94bd303b2',
  'catalog-connect_bank-bare': 'c5f55c2451c0abef',
  'catalog-connect_calendar': '3bcd6295dfc57f67',
  'catalog-connect_calendar-bare': '9ab76c0e2feab9bd',
  'catalog-coowner_statement': 'dc8a71e281425161',
  'catalog-coowner_statement-bare': 'f94f92f08a2eec1b',
  'catalog-cyber_monday': 'aaf77c3b9952b143',
  'catalog-cyber_monday-bare': '74234e98afe7498f',
  'catalog-data_retention_notice': 'cdb38ab806bc62cc',
  'catalog-data_retention_notice-bare': 'b07e39d4d8b85d06',
  'catalog-deposit_reminder': 'ebd257a6ef6939a3',
  'catalog-deposit_reminder-bare': '107aa4e8440db66b',
  'catalog-digest_obligations': '9aa08757c833c4fd',
  'catalog-digest_obligations-bare': 'eaef7189a7884f6d',
  'catalog-digest_str_today': '7494cfbe5663800e',
  'catalog-digest_str_today-bare': 'e1d60887b43b93fa',
  // Νέο μήνυμα (εβδομαδιαία σύνοψη, 30/11/2026): το αποτύπωμα γράφτηκε μαζί του.
  'catalog-digest_weekly': '090f08ce42e1f41a',
  'catalog-digest_weekly-bare': 'f3f18d40ab5af2ac',
  'catalog-digest_tax': 'e3c93ca250449049',
  'catalog-digest_tax-bare': '74499c1a35304866',
  'catalog-document_pack': '1973b5b94c123e4a',
  'catalog-document_pack-bare': 'aba38d3148e97a74',
  'catalog-dunning_1': 'f89d36ee3a35c3ae',
  'catalog-dunning_1-bare': '495256d7b396c6bb',
  'catalog-dunning_2': '711c136d77274923',
  'catalog-dunning_2-bare': '8e439a6e3c344c27',
  'catalog-dunning_final': 'da4cd4175a24c6ec',
  'catalog-dunning_final-bare': 'fc1a30959da77d1f',
  'catalog-energy_pulse': '0f7fdbd76c465c17',
  'catalog-energy_pulse-bare': 'f8dac759c60beb8d',
  'catalog-energy_savings': '1cf08fb0a66dc87c',
  'catalog-energy_savings-bare': '44d56e758ce635a3',
  'catalog-enfia_installment_reminder': '8ea0a25f4deb32fe',
  'catalog-enfia_installment_reminder-bare': '08a7c00154ff67d8',
  'catalog-feature_launch': 'a75831e665f19df1',
  'catalog-feature_launch-bare': '3c407c96b6af315a',
  'catalog-feedback_lottery': '358b0fc64243c43e',
  'catalog-feedback_lottery-bare': '6dc109e116f63de9',
  'catalog-feedback_prize_won': 'da8711c0ddf9fac6',
  'catalog-feedback_prize_won-bare': '74234e98afe7498f',
  'catalog-feedback_week1': 'c84108777434c4a3',
  'catalog-feedback_week1-bare': 'da8a2887706de43d',
  'catalog-first_property_success': 'b0ee07016ccc3de7',
  'catalog-first_property_success-bare': 'acc189d733a8331b',
  'catalog-free_month_upgrade': 'fd691a086c13612e',
  'catalog-free_month_upgrade-bare': 'd03bb55535b9c28a',
  'catalog-inactive_30': '509ffc46364d1ba3',
  'catalog-inactive_30-bare': '06f094651e486d10',
  'catalog-inactive_60': '2c00a07d6cc2c0ad',
  'catalog-inactive_60-bare': '637c1004eff3c02b',
  'catalog-inspection_due': '01dcc96992d4fbf0',
  'catalog-inspection_due-bare': 'cad4ccf8c3f0ed89',
  'catalog-insurance_enfia': 'fa9085971864858d',
  'catalog-insurance_enfia-bare': '8ff668a3fe1c85e7',
  'catalog-insurance_expiring': 'e97cbc905a64363e',
  'catalog-insurance_expiring-bare': 'ca4aa3f4b6e7210a',
  'catalog-lease_declaration_reminder': 'e290c218d671a89b',
  'catalog-lease_declaration_reminder-bare': 'fc563fbdce2176c5',
  'catalog-lease_ending': '93e6fcaeb644b4c4',
  'catalog-lease_ending-bare': 'b2e72113ea7bc8c1',
  'catalog-lease_renewal_prompt': '49bdae60d7c44a20',
  'catalog-lease_renewal_prompt-bare': '05252f73cbad545e',
  'catalog-legislation_update': 'b18049d1a9a3260d',
  'catalog-legislation_update-bare': 'cf6675b099298eac',
  'catalog-limit_reached': '82a894ebd4ed4cfe',
  'catalog-limit_reached-bare': 'ff40fabb46cbd5c3',
  'catalog-loan_costs': '91a6ade40fbe8b01',
  'catalog-loan_costs-bare': 'aa95fb33ac13ccb1',
  'catalog-loan_first_scenario': '00c720009302470f',
  'catalog-loan_first_scenario-bare': 'c84c6d770979a339',
  'catalog-maintenance_completed': '0618621be2a1ac38',
  'catalog-maintenance_completed-bare': '7d1f537e77ccca9f',
  'catalog-maintenance_requested': '7c31e571fdcd54b0',
  'catalog-maintenance_requested-bare': 'b379c8e46ef9f837',
  'catalog-maintenance_scheduled': '78b2ba420c516458',
  'catalog-maintenance_scheduled-bare': '59aac0b3146ca1e5',
  'catalog-market_digest': '6e36fbcca4dd6206',
  'catalog-market_digest-bare': 'e1105ec46cd64ed6',
  'catalog-milestone_reached': '22091eb4bd254899',
  'catalog-milestone_reached-bare': '1ae3d12481091c53',
  'catalog-mobile_launch': 'fa635d66c0f88a84',
  'catalog-mobile_launch-bare': 'bb1d194436fdb52c',
  'catalog-monthly_statement': 'f8a71af80b83fb7b',
  'catalog-monthly_statement-bare': 'cbca2be952f663b8',
  'catalog-new_year': '0e9218716143971a',
  'catalog-new_year-bare': '74234e98afe7498f',
  'catalog-news_insurance_risk': 'ddabd0326f2edb83',
  'catalog-news_insurance_risk-bare': 'f12f2c6ec2ba8db1',
  'catalog-news_market': 'd999c98e367b4862',
  'catalog-news_market-bare': '0c2914ed16fa7c3b',
  'catalog-news_rate_move': '5debfe03edfeea23',
  'catalog-news_rate_move-bare': '6282746bdd2e4b42',
  'catalog-news_tax_change': 'fb14dcfd2a3a9242',
  'catalog-news_tax_change-bare': 'c66b22eed3978529',
  'catalog-news_utility_prices': 'ac88842a2b49f32f',
  'catalog-news_utility_prices-bare': '87637ce2904683e8',
  'catalog-nps_survey': 'a265d12759ae92e6',
  'catalog-nps_survey-bare': '6c5329681f8c58ef',
  'catalog-occupancy_gap': '2b906f718a2f81bf',
  'catalog-occupancy_gap-bare': '3cd6d54b538140c3',
  'catalog-payment_failed': 'dab7272705e5b4e8',
  'catalog-payment_failed-bare': '2c357c29b17cf356',
  'catalog-payout_received': 'b894b63c37ee630f',
  'catalog-payout_received-bare': '99aef292a628600c',
  'catalog-plan_changed': '8785708d118b9e52',
  'catalog-plan_changed-bare': '9ff97a1416217767',
  'catalog-plan_comparison': '9187c776f3587fda',
  'catalog-plan_comparison-bare': '4acb0e825680e746',
  'catalog-portfolio_digest_nudge': '93c56cdaf243532d',
  'catalog-portfolio_digest_nudge-bare': 'fb779d3c0ff121bf',
  'catalog-product_update': '602657e1ba007e27',
  'catalog-product_update-bare': '3143c10abf080d4a',
  'catalog-quarterly_review': '63d97bcf83754acd',
  'catalog-quarterly_review-bare': '17667c5885d53b72',
  'catalog-rate_alert': '607df1d78f5cb060',
  'catalog-rate_alert-bare': '5d19d811d2c07193',
  'catalog-reactivation_offer': '9f6b4b65e0a37d64',
  'catalog-reactivation_offer-bare': '74234e98afe7498f',
  'catalog-recap_week2': '2e7ade2c52fa269b',
  'catalog-recap_week2-bare': 'b87171c3f6ba7c29',
  'catalog-referral_friend_activated': '6f1159b66268916c',
  'catalog-referral_friend_activated-bare': '8de5ec832d750dc1',
  'catalog-referral_invite': '50d9bfbc8d2fff7d',
  'catalog-referral_invite-bare': '2c6e45b9d159bd47',
  'catalog-referral_reminder': '45d87a2cf5236b26',
  'catalog-referral_reminder-bare': '8470d7a4d457394b',
  'catalog-referral_reward': '9c6333a79d5a7892',
  'catalog-referral_reward-bare': '6970e0a3aef7568a',
  'catalog-rent_benchmark_alert': 'a6e6115402b86af5',
  'catalog-rent_benchmark_alert-bare': '7a12679628df0ac2',
  'catalog-rent_pending': '022e3d71a4778fe7',
  'catalog-rent_pending-bare': '5dc1882e18be29c0',
  'catalog-reply_ack': '6cb1e9bbb6fcc16f',
  'catalog-reply_ack-bare': '517e00113baa3f08',
  'catalog-review_request': '673f39acea76fbeb',
  'catalog-review_request-bare': '474d638aa93890aa',
  'catalog-roadmap_preview': '7194850119a137d9',
  'catalog-roadmap_preview-bare': '11a73e081cbf46de',
  'catalog-roi_proof': '44096558f05359fc',
  'catalog-roi_proof-bare': 'cfebce0e839e94a2',
  'catalog-security_login': 'ba1c6d20a3c2b53a',
  'catalog-security_login-bare': '254aa25c82e3e44a',
  'catalog-social_proof': 'e693a32f848fe344',
  'catalog-social_proof-bare': 'f44a54492e87fb98',
  'catalog-str_registration_reminder': 'df87f4a2e080145f',
  'catalog-str_registration_reminder-bare': '59cf504e58158da9',
  'catalog-str_season_recap': '162e5a7245de1f28',
  'catalog-str_season_recap-bare': '66896ef456b64335',
  'catalog-str_stay_tax': '472e25c3c3c3d0b2',
  'catalog-str_stay_tax-bare': '1ef34ccf43e7a70f',
  'catalog-subscription_receipt': '99c4a4422534d6c0',
  'catalog-subscription_receipt-bare': '6b75e990008fdf40',
  'catalog-summer_str': '990cbc21a32165e7',
  'catalog-summer_str-bare': '74234e98afe7498f',
  'catalog-takk_seasonal_rate_switch': 'ba87ff5a20fc91c6',
  'catalog-takk_seasonal_rate_switch-bare': '5ce04e17f7f1554e',
  'catalog-tax_e2': '0492f5514b0d0ab7',
  'catalog-tax_e2-bare': '859ce2c4d7b49304',
  'catalog-tax_enfia': 'a487a9ea356d189e',
  'catalog-tax_enfia-bare': 'ce40511fbc435fec',
  'catalog-tax_installment': '5fb871e5a39fcd23',
  'catalog-tax_installment-bare': '6b476c00f2ffe8dd',
  'catalog-tax_season': '505d2d0b5ab87a76',
  'catalog-tax_season-bare': '09bedb8c3b8cbae1',
  'catalog-tenant_rent_receipt': '623aa4095b5fefb0',
  'catalog-tenant_rent_receipt-bare': 'd2b81a6efa0119a6',
  'catalog-tip_assistant': '1b467981930985ed',
  'catalog-tip_assistant-bare': '9977db2272215307',
  'catalog-tip_reports': '1a66fb60c45597a2',
  'catalog-tip_reports-bare': '993f76226f7158bb',
  'catalog-trial_ending': '5f8e84f274622c2b',
  'catalog-trial_ending-bare': '81a47184b41b694e',
  'catalog-trial_started': '211d3fcdbebba1d7',
  'catalog-trial_started-bare': 'e8d72b3e0692479c',
  'catalog-upsell_to_individual': '3bb2f9ab2edface6',
  'catalog-upsell_to_individual-bare': '4357114d578d665f',
  'catalog-upsell_to_professional': '9fa1b194687d2b96',
  'catalog-upsell_to_professional-bare': '418487c061d3e0c2',
  'catalog-utility_bill_due': '7a05445a91382069',
  'catalog-utility_bill_due-bare': '1087c19ac7d44a96',
  'catalog-value_left': '97c99d2a583f3bf0',
  'catalog-value_left-bare': 'b268afd6a37205ad',
  'catalog-voice_entry': '9b13bd1c68a63819',
  'catalog-voice_entry-bare': 'a91086b1772b8231',
  'catalog-webinar_invite': 'd439798bfde46468',
  'catalog-webinar_invite-bare': '74234e98afe7498f',
  'catalog-welcome_free': 'efb5441388be626f',
  'catalog-welcome_free-bare': 'abf5ae39a9b29618',
  'catalog-welcome_individual': '0650a35f5b8e6d9e',
  'catalog-welcome_individual-bare': '9a7702447a917afc',
  'catalog-welcome_professional': 'efeee1322bd0913b',
  'catalog-welcome_professional-bare': '01e362c5a23eb49c',
  'catalog-winback_downgrade': '2c62f3837ce5ecd5',
  'catalog-winback_downgrade-bare': 'c761725d3dc97774',
  'catalog-winback_offer': 'c590d766667a407d',
  'catalog-winback_offer-bare': '74234e98afe7498f',
  'catalog-year_end': '45ee7a1c53bdc6d5',
  'catalog-year_end-bare': '525212c992870239',
  'catalog-yield_boost': 'c77f0807829346f8',
  'catalog-yield_boost-bare': 'e861181a4d3e8d41',
  'firm-invite': 'e90cd65e7f9b2391',
  'firm-invite-anon': '792937d9e366e150',
  'org-invite': 'bfa302c88ae2dfbf',
  'org-invite-anon': '2edda06422f06115',
  'test-notification': '5ae0894396a5fcda',
  'confirm-address': '00b10755e1a88c74',
  'mobile-app-out': 'c2eb7215ce5b663b',
  'newsletter': 'dbff67626c160b40',
  'statement': '80ece4067ced3b56',
  'market-digest': '8153ee15ba78b9d3',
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
