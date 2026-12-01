// npx tsx lib/i18n/langOffer.test.ts
// Η πρόταση γλώσσας της εφαρμογής: μία φορά, μόνο σε αγγλικό περιηγητή, ποτέ αυτόματα.
import { prefersEnglish, shouldOfferEnglish } from './langOffer'
import { APP_LANG_OFFER_EN } from './en/langOffer'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AppLangOffer, { LangOfferCard } from '@/app/dashboard/components/AppLangOffer'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('αγγλικός περιηγητής', prefersEnglish(['en-US', 'en']))
ok('σκέτο en', prefersEnglish(['en']))
ok('ελληνικός περιηγητής: όχι', !prefersEnglish(['el-GR', 'en']))
ok('αγγλικός με ελληνικά δεύτερα: όχι', !prefersEnglish(['en-GB', 'el']))
ok('γερμανικός: όχι', !prefersEnglish(['de-DE', 'en']))
ok('χωρίς γλώσσες: όχι', !prefersEnglish([]))

const base = { locale: 'el' as const, chosen: null, cookie: false, languages: ['en-US'], dismissed: false }
ok('φαίνεται μία φορά', shouldOfferEnglish(base))
ok('όχι αφού έκλεισε', !shouldOfferEnglish({ ...base, dismissed: true }))
ok('όχι με επιλογή λογαριασμού', !shouldOfferEnglish({ ...base, chosen: 'el' }) && !shouldOfferEnglish({ ...base, chosen: 'en' }))
ok('όχι με cookie γλώσσας', !shouldOfferEnglish({ ...base, cookie: true }))
ok('όχι όταν η εφαρμογή είναι ήδη αγγλική', !shouldOfferEnglish({ ...base, locale: 'en' }))
ok('όχι σε ελληνικό περιηγητή', !shouldOfferEnglish({ ...base, languages: ['el'] }))

const GREEK = /[\p{Script=Greek}]/u
ok('η πρόταση είναι αγγλική', Object.values(APP_LANG_OFFER_EN).every(v => !GREEK.test(v)))

const card = renderToStaticMarkup(createElement(LangOfferCard, { busy: false, error: false, onSwitch: () => {}, onKeep: () => {} }))
ok('η κάρτα: αγγλικά, σημειωμένα lang="en"', card.includes('lang="en"') && card.includes(APP_LANG_OFFER_EN.switch) && !GREEK.test(card))
ok('η κάρτα: κλείνει με «Keep Greek»', card.includes(`aria-label="${APP_LANG_OFFER_EN.keep}"`))
// Στον διακομιστή δεν αποδίδεται τίποτα: η ελληνική σελίδα μένει ίδια ως το byte.
ok('στον διακομιστή: τίποτα', renderToStaticMarkup(createElement(AppLangOffer, { locale: 'el', chosen: null })) === '')

console.log(`langOffer: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail) process.exit(1)
