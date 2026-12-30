// Οι προθεσμίες στο ημερολόγιο του κινητού, χωρίς εγγραφή (lib/calendar/publicFeed.ts).
import { T } from '@/components/tokens';
import { publicFeedLinks } from '@/lib/calendar/publicFeed';

const BTN = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 18px',
  borderRadius: T.radius.pill, border: '1px solid var(--border-default)', background: 'var(--bg-surface)',
  color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
} as const;

export function CalendarSubscribe({ en = false }: { en?: boolean }) {
  const l = publicFeedLinks();
  return (
    <section aria-label={en ? 'Add the deadlines to your calendar' : 'Οι προθεσμίες στο ημερολόγιό σου'} className="po-noprint" style={{ marginTop: 20 }}>
      <p style={{ margin: '0 0 10px', fontSize: 15, lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
        {en ? 'Every owner’s deadlines in your phone’s calendar, no sign-up. Titles are in Greek.' : 'Οι προθεσμίες κάθε ιδιοκτήτη στο ημερολόγιο του κινητού σου, χωρίς εγγραφή.'}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <a href={l.apple} style={BTN}>{en ? 'iPhone or Mac' : 'iPhone ή Mac'}</a>
        <a href={l.google} target="_blank" rel="noopener noreferrer" style={BTN}>Google Calendar</a>
      </div>
    </section>
  );
}
