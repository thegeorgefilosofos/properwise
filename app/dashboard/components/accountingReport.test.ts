// npx tsx app/dashboard/components/accountingReport.test.ts
// Ένα έγγραφο, μία βάση: σε συνιδιοκτησία η αναφορά έγραφε έσοδα στο μερίδιο και
// εισπράξεις όλου του ακινήτου, χωρίς όνομα ιδιοκτήτη (30/12/2026).
import { onOwnShare, reportSubtitle, type AccountingReportCtx } from './accountingReport'
import { fpRate } from '@/lib/core/format'
import { buildWorkbook } from './accountantExport'

let n = 0, fail = 0
const ok = (name: string, c: boolean) => { n++; if (!c) { fail++; console.error('✗ ' + name) } }

const ctx = { propName: 'Ακίνητο 01', year: 2026, regimeLabel: 'Μακροχρόνια μίσθωση', reconciliation: [{ label: 'Φεβ 2026', paid: 425.5, expected: 425.5, statusLabel: 'Πληρώθηκε', statusColor: '' }],
  expectedTotal: 4680.5, collectedTotal: 4680.5, outstanding: 0, ownerName: 'Ι. Δοκιμής', ownershipPct: 50 } as unknown as AccountingReportCtx
const half = onOwnShare(ctx)
ok('εισπράξεις στο μερίδιο', half.collectedTotal === 2340.25 && half.expectedTotal === 2340.25 && half.reconciliation[0].paid === 212.75)
ok('όνομα και ποσοστό στην κεφαλίδα', reportSubtitle(half).slice(0, 2).join('|') === `Ι. Δοκιμής|μερίδιο ${fpRate(50)}`)
const whole = { ...ctx, ownershipPct: 100 }
ok('στο 100% τίποτα δεν αλλάζει και κανένα ποσοστό', onOwnShare(whole) === whole && !reportSubtitle(whole).some(x => x.includes('μερίδιο')))

// Το βιβλίο εργασίας γράφει το ποσοστό μία φορά.
const text = (pct: number) => JSON.stringify(buildWorkbook({ year: 2026, propName: 'Α', ownershipPct: pct, statementLines: [], provisionMonthly: 0, book: [{ date: '2026-02-01', type: 'income', category: 'Ενοίκιο', description: 'Ενοίκιο Φεβ 2026', amount: 212.75, full: 425.5 }] }).Sheets)
ok('βιβλίο εργασίας: «Ποσά στο μερίδιο 50,00%», μία φορά', text(50).split('Ποσά στο μερίδιο 50,00%').length === 2)
ok('βιβλίο εργασίας στο 100%: καμία σημείωση', !text(100).includes('μερίδιο'))

console.log(`accountingReport: ${n - fail} ok, ${fail} λάθος`)
if (fail) process.exit(1)
