'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ActivityLog, «Δραστηριότητα». Πρόσφατα ευαίσθητα γεγονότα λογαριασμού και
// ενέργειες ομάδας (audit log). Αποδίδεται ΓΥΜΝΟ μέσα σε υπάρχουσα ενότητα.
// Premium/minimal timeline· χωρίς color noise. Read-only.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, Skeleton, EmptyState, InfoBanner, fd } from '@/components/Theme';
import { failed } from '@/lib/core/dbError';
import { History } from 'lucide-react';
import { activityLabel, type ActivityRow } from '@/lib/activity';
import { useAppEn } from '@/lib/i18n/appEn';
import type { SettingsEn } from '@/lib/i18n/en/app/settings';

type ActEn = SettingsEn['activity'];

function relTime(iso: string, S?: ActEn | null): string {
  const d = new Date(iso).getTime();
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return S ? S.now : 'μόλις τώρα';
  const m = Math.floor(s / 60); if (m < 60) return S ? S.ago(m, 'minute') : `πριν ${m} ${m === 1 ? 'λεπτό' : 'λεπτά'}`;
  const h = Math.floor(m / 60); if (h < 24) return S ? S.ago(h, 'hour') : `πριν ${h} ${h === 1 ? 'ώρα' : 'ώρες'}`;
  const dd = Math.floor(h / 24); if (dd < 30) return S ? S.ago(dd, 'day') : `πριν ${dd} ${dd === 1 ? 'ημέρα' : 'ημέρες'}`;
  // ΧΡΟΝΟΣΗΜΑΝΣΗ, ΟΧΙ ΗΜΕΡΟΛΟΓΙΑΚΗ ΗΜΕΡΑ: το `iso` κουβαλά ώρα (η ίδια
  // συνάρτηση μετράει «πριν 3 ώρες» από πάνω). Η τοπική ώρα ΕΙΝΑΙ το ζητούμενο·
  // το `fd` τη γράφει ηη/μμ/εεεε, όπως κάθε ημερομηνία της εφαρμογής (ήταν «2/11/2026»).
  return fd(iso);
}

/** Ό,τι λέει το `activityLabel`, στα αγγλικά. Άγνωστη ενέργεια: γενική φράση, ποτέ το κλειδί. */
export function activityEn(S: ActEn, row: ActivityRow): string {
  const m = row.metadata || {};
  const email = typeof m.email === 'string' ? m.email : '';
  const role = m.role === 'admin' ? S.admin : m.role === 'member' ? S.member : '';
  const reference = typeof m.reference === 'string' ? m.reference : typeof m.name === 'string' ? m.name : '';
  const say = S.actions[row.action];
  return say ? say(email, role, reference) : S.unknown;
}

export default function ActivityLog() {
  const S = useAppEn('settings')?.activity;
  const X = useAppEn('errors');
  const supabase = createClient();
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  // ═══ ΕΔΩ Η ΣΙΩΠΗ ΔΕΝ ΕΙΝΑΙ ΑΠΛΩΣ ΑΝΑΚΡΙΒΕΙΑ ═══════════════════════════════
  // Το μητρώο δραστηριότητας το ανοίγει κάποιος ΑΚΡΙΒΩΣ όταν υποψιάζεται ότι
  // κάτι έγινε στον λογαριασμό του. Μια αποτυχία ανάγνωσης έδινε κενό πίνακα
  // και η οθόνη απαντούσε «Καμία δραστηριότητα ακόμη» — δηλαδή τον καθησύχαζε
  // για κάτι που ΔΕΝ ΕΛΕΓΞΕ. Κενό μητρώο και άγνωστο μητρώο δεν λέγονται με
  // την ίδια πρόταση.
  // Το σφάλμα κρατιέται ωμό· η πρόταση βγαίνει στην απόδοση, στη γλώσσα της οθόνης.
  const [error, setError] = useState<{ e: unknown } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error: err } = await supabase.rpc('my_activity', { p_limit: 30 });
        if (!alive) return;
        if (err) { setError({ e: err }); return; }
        setRows((data as ActivityRow[] | null) ?? []);
      } catch (err) {
        if (alive) setError({ e: err });
      }
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <InfoBanner tone="negative">{S && X ? `${X.failed(S.failed, error.e)} ${S.retry}` : <>{failed('Η δραστηριότητα δεν διαβάστηκε', error.e)} Δοκίμασε ξανά σε λίγο· ώσπου να διαβαστεί, δεν ξέρουμε αν το μητρώο είναι κενό.</>}</InfoBanner>;

  if (rows === null) {
    // Το σχήμα είναι γνωστό (γραμμές timeline), οπότε δείχνουμε το σχήμα και όχι
    // γυμνό «Φόρτωση…»: η ενότητα δεν αλλάζει ύψος όταν φτάσουν τα δεδομένα.
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '8px 0' }}>
        {[0, 1, 2].map(i => <Skeleton key={i} h={34} r={10} />)}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<History size={20} />}
        title={S ? S.emptyTitle : 'Καμία δραστηριότητα ακόμη'}
        hint={S ? S.emptyHint : 'Εδώ θα βλέπεις σημαντικές ενέργειες στον λογαριασμό και στην ομάδα.'}
      />
    );
  }

  return (
    <div>
      {rows.map((r, i) => (
        <div key={r.id} style={{
          display: 'flex', alignItems: 'flex-start', gap: 12, padding: '11px 0',
          borderBottom: i < rows.length - 1 ? '1px solid var(--border-subtle)' : 'none',
        }}>
          <span aria-hidden style={{ width: 7, height: 7, borderRadius: T.radius.pill, background: 'var(--border-raised)', flexShrink: 0, marginTop: 6 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.4 }}>
              {S ? activityEn(S, r) : activityLabel(r)}
            </div>
            {r.actor_email && (
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {r.actor_email}
              </div>
            )}
          </div>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, flexShrink: 0, whiteSpace: 'nowrap' }} title={new Date(r.created_at).toLocaleString(S ? 'en-GB' : 'el-GR')}>
            {relTime(r.created_at, S)}
          </span>
        </div>
      ))}
    </div>
  );
}
