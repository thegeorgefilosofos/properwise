// npx tsx lib/calendar/publicFeed.test.ts
import { publicFeed, publicFeedItems, publicFeedLinks, PUBLIC_FEED, PUBLIC_FEED_PATH } from './publicFeed'
import { GET } from '@/app/imerologio/[token]/route'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

async function main() {
  const items = publicFeedItems('2026-12-30')
  ok('έχει προθεσμίες', items.length > 5)
  ok('καμία περασμένη', items.every(i => i.date >= '2026-12-30'))
  ok('έχει δόση ΕΝΦΙΑ', items.some(i => /ΕΝΦΙΑ/.test(i.title)))
  ok('σταθερά και μοναδικά uid', new Set(items.map(i => i.uid)).size === items.length)
  ok('κάθε γραμμή λέει ποιος την κάνει', items.every(i => /Ποιος το κάνει/.test(i.note ?? '')))
  ok('κανένα ποσό σε ευρώ στον τίτλο', items.every(i => !/€/.test(i.title)))
  const ics = publicFeed('2026-12-30', new Date('2026-12-30T10:00:00Z'))
  ok('έγκυρο ημερολόγιο', ics.startsWith('BEGIN:VCALENDAR') && (ics.match(/BEGIN:VEVENT/g) ?? []).length === items.length)
  ok('η λέξη δεν μοιάζει με κουπόνι', !/^[0-9a-f]{16,64}$/.test(PUBLIC_FEED))
  const l = publicFeedLinks()
  ok('iPhone με webcal', l.apple.startsWith('webcal://') && l.apple.endsWith(PUBLIC_FEED_PATH))
  ok('Google με την ίδια διεύθυνση', decodeURIComponent(l.google).endsWith(l.apple))

  // Η διαδρομή απαντά χωρίς βάση και χωρίς κλειδιά.
  const r = await GET(new Request('https://properwise.gr' + PUBLIC_FEED_PATH), { params: Promise.resolve({ token: `${PUBLIC_FEED}.ics` }) })
  ok('200 και text/calendar', r.status === 200 && /text\/calendar/.test(r.headers.get('content-type') ?? ''))
  ok('noindex', /noindex/.test(r.headers.get('x-robots-tag') ?? ''))
  const bad = await GET(new Request('https://properwise.gr/imerologio/allo.ics'), { params: Promise.resolve({ token: 'allo.ics' }) })
  ok('άλλη λέξη μένει 404', bad.status === 404)
  console.log(`${fail ? '✗' : '✓'} δημόσιο ημερολόγιο: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
  if (fail) process.exit(1)
}
void main()
