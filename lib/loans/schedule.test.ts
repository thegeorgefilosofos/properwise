// Τρέξε: npx tsx lib/loans/schedule.test.ts
import { loanScheduleSource, upcomingInstalments } from './schedule'
import { derivedDeadlines } from '@/lib/home/agenda'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const today = '2026-12-30'
const old = upcomingInstalments('2019-05-10', 25, today)
ok('παλιό δάνειο: καμία περασμένη δόση', old.every(d => d >= today))
ok('παλιό δάνειο: η πρώτη είναι η επόμενη', old[0] === '2027-01-10')
ok('το πολύ 60', old.length === 60)
ok('η σημερινή δόση μετράει', upcomingInstalments('2026-11-30', 1, today)[0] === today)
ok('ληγμένο δάνειο: καμία δόση', upcomingInstalments('2010-01-01', 10, today).length === 0)
ok('τελειώνει με το δάνειο', upcomingInstalments('2017-02-15', 10, today).join() === '2027-01-15,2027-02-15')

ok('χωρίς τράπεζα', loanScheduleSource('') === 'loan_schedule:γενικό' && loanScheduleSource('Μη καθορισμένη') === 'loan_schedule:γενικό')
{
  const d = derivedDeadlines({ today, loans: [{ bank: 'Εθνική Τράπεζα', start_date: '2024-01-10', years: 20, monthly: 500 }] } as unknown as Parameters<typeof derivedDeadlines>[0])
  const loan = d.find(x => x.source.startsWith('loan_schedule:'))
  ok('ίδιο κλειδί με το παράγωγο ημερολόγιο', loan?.source === loanScheduleSource('Εθνική Τράπεζα'))
}

console.log(fail ? `✗ loans/schedule: ${fail} απέτυχαν από ${pass + fail}` : `✓ loans/schedule: ${pass} έλεγχοι πέρασαν`)
if (fail) process.exit(1)
