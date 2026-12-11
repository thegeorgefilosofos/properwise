'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΤΩ ΜΠΑΡΑ ΤΟΥ ΚΙΝΗΤΟΥ: ΠΕΝΤΕ ΘΕΣΕΙΣ, Η ΣΑΡΩΣΗ ΣΤΗ ΜΕΣΗ (10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Επισκόπηση · Ημερολόγιο · Σάρωση · ο άνθρωπος του ακινήτου · Περισσότερα.
// Ποια καρτέλα παίρνει την τέταρτη θέση το λέει το `peopleTab` (shell/nav.tsx).
//
// ΤΑ «ΠΕΡΙΣΣΟΤΕΡΑ» ΕΙΝΑΙ ΕΝΕΡΓΑ ΟΤΑΝ Η ΚΑΡΤΕΛΑ ΔΕΝ ΕΧΕΙ ΘΕΣΗ ΕΔΩ. Αλλιώς, στη
// Λογιστική η μπάρα δεν θα έδειχνε καμία θέση και ο χρήστης δεν θα ήξερε από
// πού μπήκε. Το σήμα των εκκρεμοτήτων (Απογραφή, Λίστα) έρχεται εδώ από το
// χάμπουργκερ, που κάτω από τα 768 δεν φαίνεται.
// ═══════════════════════════════════════════════════════════════════════════
import { bottomItem, ic, SCAN_ICON, MORE_ICON } from './nav'

export function BottomNav({ ids, nav, label, tabName, onNav, onScan, onMore, scanLabel, moreLabel, moreBadge, moreTitle, moreOpen, short }: {
  /** Οι σύντομες ετικέτες κάτω από τα 360 («Αρχική», «Μενού»), ανά κωδικό ή `more`. */
  short?: Record<string, string>;
  /** Οι τέσσερις καρτέλες, με τη σειρά: δύο πριν τη σάρωση, μία μετά. */
  ids: [string, string, string];
  nav: string;
  label: string;
  tabName: (id: string) => string;
  onNav: (id: string) => void;
  onScan: () => void;
  onMore: () => void;
  scanLabel: string;
  moreLabel: string;
  /** Ο αναγνώστης οθόνης ακούει και τις εκκρεμότητες. */
  moreTitle: string;
  moreBadge: boolean;
  moreOpen: boolean;
}) {
  const tab = (id: string) => {
    const it = bottomItem(id)
    const on = nav === id
    return (
      <button key={id} type="button" className={`bottom-nav-item ${on ? 'active' : ''}`} onClick={() => onNav(id)}
        aria-current={on ? 'page' : undefined}>
        {it.icon}
        {short?.[id] ? <><span className="bn-long">{tabName(id)}</span><span className="bn-short">{short[id]}</span></> : <span>{tabName(id)}</span>}
      </button>
    )
  }
  const elsewhere = !ids.includes(nav)
  return (
    <nav className="bottom-nav" aria-label={label}>
      {tab(ids[0])}
      {tab(ids[1])}
      <button type="button" className="bottom-nav-item bottom-nav-scan" onClick={onScan} data-scan>
        <span className="bottom-nav-scan-disc" aria-hidden="true">{ic(SCAN_ICON)}</span>
        <span>{scanLabel}</span>
      </button>
      {tab(ids[2])}
      <button type="button" className={`bottom-nav-item ${elsewhere ? 'active' : ''}`} onClick={onMore} data-more
        aria-expanded={moreOpen} aria-controls="app-nav-sheet">
        {moreBadge && <span className="bottom-nav-badge" aria-hidden="true" />}
        {ic(MORE_ICON)}
        {/* Το όνομα είναι η ορατή ετικέτα (μακριά ή σύντομη)· οι εκκρεμότητες
            ακούγονται από τον αναγνώστη οθόνης μετά από αυτήν. */}
        <span className={short?.more ? 'bn-long' : undefined}>{moreLabel}</span>
        {short?.more && <span className="bn-short">{short.more}</span>}
        {moreTitle.startsWith(moreLabel) && moreTitle.length > moreLabel.length && <span className="sr-only">{moreTitle.slice(moreLabel.length)}</span>}
      </button>
    </nav>
  )
}
