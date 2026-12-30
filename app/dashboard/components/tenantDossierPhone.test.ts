// npx tsx app/dashboard/components/tenantDossierPhone.test.ts
//
// Ο ΦΑΚΕΛΟΣ ΤΟΥ ΕΝΟΙΚΙΑΣΤΗ ΣΤΑ 390 (27/12/2026). «Λείπουν 1 στοιχεία», τελεία
// «·» στην αρχή γραμμής στο «Πώς πληρώνει» και το «Αποχώρησε» έξω από την οθόνη.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MissingCriticalBar } from './TabTenantParts'
import { DashboardView } from './TabTenantCare'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }
/** Μόνο το κείμενο: ό,τι βρίσκεται έξω από ετικέτες (δική μας απόδοση, όχι είσοδος χρήστη). */
const text = (html: string) => html.split('<').map((part, i) => (i ? part.slice(part.indexOf('>') + 1) : part)).join('').split('&nbsp;').join(' ')

const field = (id: string, label: string) => ({ id, label }) as never
const one = text(renderToStaticMarkup(createElement(MissingCriticalBar, { missing: [field('tenant.afm', 'ΑΦΜ')] })))
const two = text(renderToStaticMarkup(createElement(MissingCriticalBar, { missing: [field('tenant.afm', 'ΑΦΜ'), field('tenant.lease_end', 'Λήξη')] })))
ok(`ενικός: ${one}`, one.startsWith('Λείπει 1 στοιχείο που χρειάζεται η δήλωση:'))
ok(`πληθυντικός: ${two}`, two.startsWith('Λείπουν 2 στοιχεία που χρειάζεται η δήλωση:'))
ok('τα ονόματα χωρίζονται με κόμμα, όχι με τελεία που μένει σε άκρη γραμμής', two.endsWith('ΑΦΜ, Λήξη'))

const pay = (id: string, paid: boolean, days_late: number, due_date = '2026-01-05') => ({ id, tenant_id: 't1', amount: 450, paid, days_late, period_year: 2026, period_month: 1, due_date })
const view = (payments: unknown[]) => {
  const html = text(renderToStaticMarkup(createElement(DashboardView, { tenant: { id: 't1', full_name: 'Μ', monthly_rent: 450 } as never, payments: payments as never, propertyCount: 1 })))
  return html.slice(html.indexOf('Πώς πληρώνει') + 12, html.indexOf('Ιστορικό πληρωμών'))
}
const clean = view([pay('a', true, 0), pay('b', false, 0, '2099-01-05')])
ok(`«Πώς πληρώνει» χωρίς τελείες: ${clean}`, clean.length > 0 && !clean.includes('·') && clean.startsWith('1 από 2 δόσεις πληρωμένες, καμία καθυστέρηση, εκκρεμεί 450'))
// Οι απλήρωτες που πέρασαν δεν είναι «καμία καθυστέρηση»: το `days_late` γράφεται μόνο με την πληρωμή.
const unpaid = view(Array.from({ length: 12 }, (_, i) => pay(`u${i}`, false, 0)))
ok(`δώδεκα απλήρωτες: ${unpaid}`, unpaid.startsWith('0 από 12 δόσεις πληρωμένες, 12 ληξιπρόθεσμες, εκκρεμεί') && !unpaid.includes('καμία'))
const future = view([pay('f', false, 0, '2099-01-05')])
ok(`καμία πληρωμή ακόμη: ούτε έπαινος ούτε ληξιπρόθεσμο: ${future}`, !future.includes('καθυστέρηση') && !future.includes('ληξιπρόθεσμ'))
const late = view([pay('a', true, 1)])
ok(`μία ημέρα στον ενικό: ${late}`, late === '1 από 1 δόση πληρωμένη, 1 με καθυστέρηση, μέση καθυστέρηση 1 ημέρα')

const tab = readFileSync(join(__dirname, 'TabTenant.tsx'), 'utf8')
const row = tab.slice(0, tab.indexOf('onClick={()=>openEditForm(dc)}')).split('\n').at(-2) ?? ''
ok('οι τρεις ενέργειες του φακέλου σε μία γραμμή, με ίσο πλάτος στο κινητό (.tn-acts)', /className="tn-acts tn-acts-head"/.test(row) && /\.tn-acts \{ flex: 1 1 100%; display: grid; grid-auto-flow: column/.test(readFileSync(join(__dirname, '../../globals.css'), 'utf8')))

ok('η αποχώρηση και η φόρμα αποδίδονται μετά την καρτέλα, άρα από πάνω της',
  tab.indexOf('<MoveOutModal') > tab.indexOf('</SideSheet>') && tab.indexOf('{isForm&&(') > tab.indexOf('</SideSheet>'))
ok('η πλήρης φόρμα ρωτά για τα περασμένα με τον κανόνα της σύντομης', /!instErr&&tenantPreview\(/.test(tab))

console.log(`tenantDossierPhone: ${pass} ✓ · ${fail} ✗`)
if (fail) process.exit(1)
