import { eyebrow, h, p, bullets, button, note, type Personal } from '../../emailTemplates.ts'
import { dash, esc, type CopyFn } from '../kit.ts'
import { weeklyList } from '../digests.ts'
import { WEEKLY_HORIZON_DAYS } from '../../../../../lib/digest/weeklyPref.ts'
import { EMAIL_LIGHT as C } from '../../emailPalette.ts'
import { shell, hi, NOTE } from './kit.ts'

// ── Digests (twin of ../digests.ts) ────────────────────────────────────────
const digestList = (items?: Personal['digestItems']) =>
  bullets((items && items.length ? items : [{ title: 'See the details in your dashboard' }])
    .map(it => `<b>${esc(it.title)}</b>${it.detail ? ` <span class="mu" style="color:${C.mute};">${esc(it.detail)}</span>` : ''}`))

export const DIGESTS: Record<string, CopyFn> = {

  digest_weekly: (c) => {
    const n = c.digestItems?.length || 0
    return { subject: n === 1 ? 'Your week: 1 thing pending' : `Your week: ${n} things pending`, html: shell({
      preheader: 'What is pending for your properties, in one message on Monday.',
      unsubUrl: c.unsubUrl,
      bodyHtml: eyebrow('Weekly summary') + h('What is pending this week') + hi(c)
        + p(`Steps for your year, this month’s rent, deadlines in the next ${WEEKLY_HORIZON_DAYS} days and your Inbox. Tap a line to open the right screen.`)
        + weeklyList(c)
        + button('Open your dashboard', dash(c))
        + note('You turned this summary on in Settings. Turn it off there or with the link below.'),
    }) }
  },

  digest_obligations: (c) => {
    const n = c.digestItems?.length || 0
    return { subject: n > 1 ? `${n} items need your attention` : 'One item needs your attention', html: shell({
      preheader: 'Everything due today, gathered in one message.',
      bodyHtml: eyebrow('Reminder') + h('What needs your attention') + hi(c)
        + p('So your inbox doesn’t fill up, we gathered it all here:')
        + digestList(c.digestItems)
        + button('Open your dashboard', dash(c))
        + note('One message a day for whatever falls due. Your data is yours.'),
    }) }
  },

  digest_tax: (c) => ({
    subject: 'Your tax deadlines', html: shell({
      preheader: 'Form E2, ENFIA and installments, at a glance.',
      bodyHtml: eyebrow('Tax calendar') + h('Your deadlines, gathered') + hi(c)
        + p('The tax obligations coming up, in one message:')
        + digestList(c.digestItems)
        + button('See the calendar', dash(c))
        + note(NOTE.aade),
    }),
  }),

  digest_str_today: (c) => ({
    subject: 'Today’s schedule', html: shell({
      preheader: 'Arrivals, departures and cleanings for today.',
      bodyHtml: eyebrow('Short-term rentals') + h('Your day today') + hi(c)
        + p('What is happening today at your rentals:')
        + digestList(c.digestItems)
        + button('Open the calendar', dash(c))
        + note('One message in the morning for the whole day, with no interruptions.'),
    }),
  }),
}
