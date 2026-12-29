// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΔΗΓΟΙ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Η ίδια λίστα με την ελληνική σελίδα (`guidesForTool`, app/odigos/guides.ts),
// κομμένη στους οδηγούς που έχουν αγγλική σελίδα. Κανένας δεύτερος κατάλογος:
// ο νέος οδηγός εμφανίζεται μόνος του. Χωρίς κανέναν οδηγό δεν γράφεται τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import { TOOL_SHELL_EN } from '@/lib/i18n/en/tools/shell';
import { enGuides } from '@/lib/i18n/en/guides';
import { countEn } from '@/lib/i18n/en/guides/cite';
import { SectionHead } from '../PublicChrome';
import { guidesForTool } from '../odigos/guides';

/** `tool`: η ελληνική διαδρομή του υπολογιστή, όπως στον κατάλογο. */
export function ToolGuidesEn({ tool }: { tool: string }) {
  const en = enGuides();
  const guides = guidesForTool(tool).flatMap(g => en.filter(x => x.el === g.href));
  if (!guides.length) return null;
  const n = countEn(guides.length);
  return (
    <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
      <SectionHead over={TOOL_SHELL_EN.guidesOver} title={guides.length === 1 ? TOOL_SHELL_EN.guideOne : TOOL_SHELL_EN.guidesMany(n)} />
      <ul className="gd-related">
        {guides.map(g => (
          <li key={g.href}>
            <Link href={g.href} className="og-card gd-related-card">
              <span className="gd-related-t">{g.title}</span>
              <span className="gd-related-d">{g.desc}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="lg-p" style={{ marginTop: 12 }}>
        <Link href="/en/guides" className="lp-link po-tap" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{TOOL_SHELL_EN.allGuides(en.length)}</Link>
      </p>
    </section>
  );
}
