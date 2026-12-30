import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { IDENTITY, POLICY_VERSION, POLICY_DATE, versionSuffix } from '@/lib/legal/identity';
import { DISCLOSURE } from '@/lib/legal/disclosure';
import { subprocessors, ANTHROPIC_CONTRACT, BACKUP_RETENTION_DAYS } from '@/lib/legal/subprocessors';
import { billingWordsEn } from '@/lib/legal/billingWords';
import { siteUrl, SITE } from '@/lib/core/site';
import { BRAND_ABOUT, BRAND_ALT_NAMES, organizationNode, ORG_REF } from '@/lib/seo/organization';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { subprocessorRowEn, TRANSFER_SAFEGUARDS_EN, identityPendingEn } from '@/lib/i18n/en/legal/common';
import { LEGAL_UI_EN, monthYearEn } from '@/lib/i18n/en/legal/ui';
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';
import { LegalLayout, MailLink, type LegalBlock } from '../../legal-shell';
import { JsonLd } from '../../PublicChrome';
import { LINK_STYLE } from '../../linkStyle';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';

// ═══════════════════════════════════════════════════════════════════════════
// «ΠΟΙΟΙ ΕΙΜΑΣΤΕ» ΣΤΑ ΑΓΓΛΙΚΑ (/en/trust, ζεύγος του /trust)
// ─────────────────────────────────────────────────────────────────────────
// Ιδιο κέλυφος (LegalLayout με locale), ίδιες ενότητες, ίδιες πηγές: η
// ταυτότητα από το lib/legal/identity.ts, οι πάροχοι από το μητρώο με την
// αγγλική τους διατύπωση (lib/i18n/en/legal/common.ts), η χρέωση από το
// billingWordsEn και οι προθεσμίες γνωστοποίησης από το DISCLOSURE.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/trust';
const URL = siteUrl(PATH);
const TITLE = 'About us';
const DESC = 'Who we are, where property data is stored, who can see it, how it is exported or deleted '
  + 'and what is never done with it.';
// Πώς διαβάζεται, μία φορά (ίδιος λόγος με το /trust, skill seo-onoma).
const BRAND_SPOKEN = `The name is pronounced “proper wise”; in Greek it is written ${BRAND_ALT_NAMES[3]}.`;
const UPDATED = monthYearEn(POLICY_DATE.slice(0, 7));

export const metadata: Metadata = publicMetadata({ title: `${TITLE} and where data is kept · PROPERWISE`, description: DESC, url: URL, image: shareImage('en-trust') });

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const P = { color: 'var(--text-primary)' } as const;
const STACK: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 };

function DataTable({ caption, rows }: { caption: string; rows: { label: string; value: string }[] }) {
  return (
    <div className="po-table-box" style={{ marginTop: 14 }}>
      <table className="po-table lg-kv" style={{ '--tbl-fs': '14px' }}>
        <caption>{caption}</caption>
        <tbody>
          {rows.map(r => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td className="po-kv-val" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {MAIL.test(r.value) ? <MailLink to={r.value} /> : r.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 4 }} aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
      <div style={{ maxWidth: '72ch' }}>
        <div className="lg-point-t" style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
        <div>{children}</div>
      </div>
    </div>
  );
}

function Never({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 4 }} aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
      <div>{children}</div>
    </div>
  );
}

type Row = ReturnType<typeof subprocessorRowEn>;

function SubprocessorCard({ s }: { s: Row }) {
  return (
    <li className="lg-sp-card">
      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.name}</div>
      {s.entity && <div className="lg-sp-entity">{s.entity}</div>}
      <dl><dt>What it does</dt><dd>{s.what}</dd><dt>Where</dt><dd>{s.where}</dd></dl>
    </li>
  );
}

export default function TrustPageEn() {
  const words = billingWordsEn();
  const rows = subprocessors().map(subprocessorRowEn);
  const fields: { label: string; value: string | null }[] = [
    { label: IDENTITY.kind === 'natural' ? 'Full name' : 'Company name', value: IDENTITY.legalName },
    { label: 'Trade name', value: IDENTITY.tradeName },
    { label: IDENTITY.kind === 'natural' ? 'Address' : 'Registered office', value: IDENTITY.address },
    { label: 'Tax number (AFM)', value: IDENTITY.afm },
    { label: 'Tax office (DOY)', value: IDENTITY.doy },
    ...(IDENTITY.kind === 'company' || IDENTITY.gemi ? [{ label: 'Business registry (GEMI)', value: IDENTITY.gemi }] : []),
    { label: 'Phone', value: IDENTITY.phone },
    { label: 'Support', value: IDENTITY.supportEmail },
  ];
  const known = fields.filter(f => f.value && f.value.trim());
  const pending = fields.filter(f => !f.value || !f.value.trim());

  const blocks: LegalBlock[] = [
    {
      part: 'A. Who we are',
      h: 'Our details',
      body: (
        <>
          {/* Πρώτα τι είναι: η ίδια πρόταση με την ελληνική σελίδα (BRAND_ABOUT). */}
          <p className="lg-p">{BRAND_ABOUT.en} {BRAND_SPOKEN} Logos, colours and facts for journalists are on the <Link href="/en/press" className="lp-link" style={LINK_STYLE}>press page</Link>.</p>
          <DataTable caption="Operator details" rows={known.map(r => ({ label: r.label, value: r.value as string }))} />
          {pending.length > 0 && (
            <p className="lg-note">
              {identityPendingEn()} They will be added here once finalized. Until then, write to <MailLink to={IDENTITY.supportEmail} /> about anything.
            </p>
          )}
          {words.saleClosedReason && <p className="lg-note">{words.saleClosedReason}</p>}
        </>
      ),
    },
    {
      part: 'B. Where it goes, how it is protected, who touches it',
      h: 'Where data is stored',
      body: (
        <>
          <p className="lg-p">
            The system of record (the database, sign-in credentials and uploaded files) sits on servers <strong>in the
            European Union, in Frankfurt</strong>. Traffic to and from the app is encrypted with TLS. Encryption at rest is provided by
            the hosting provider’s infrastructure (Supabase): we don’t control it and don’t present it as our own guarantee.
          </p>
          <p className="lg-p">
            One exception to TLS, chosen by the user: when a booking calendar (iCal) is connected that its provider serves over{' '}
            <code style={{ fontSize: 13 }}>http://</code>, syncing happens as that provider serves it, unencrypted. And not everything
            stays in the EU, and we would rather state it here than have it discovered later:
          </p>
          <ul className="lg-ul">
            <li><strong>The backup key</strong> is kept on US infrastructure, in GitHub Secrets. The backup itself is encrypted with AES-256 and kept in a private Supabase storage space, in Frankfurt like the database. Retention is {BACKUP_RETENTION_DAYS} days, with the exceptions set out in the Privacy Policy. It can’t be read without the key.</li>
            <li><strong>{`Questions to ${ASSISTANT_NAME_EN}`}</strong>{`, together with a summary of the property, tenant, client and contact data (names and history, without phone numbers or tax numbers), and any document or photo uploaded to be read (Anthropic: contract with ${ANTHROPIC_CONTRACT}, processing in the US).`}</li>
            <li><strong>The emails the service sends</strong> (reminders, notifications, monthly statements). They contain tenant names and amounts and pass through the sending provider (Resend, US).</li>
            <li><strong>The app itself</strong> is served from a global network (Vercel, US), so each request passes through it on the way to the database.</li>
          </ul>
        </>
      ),
    },
    {
      h: 'How it is protected',
      body: (
        <div className="lg-stack" style={STACK}>
          <Point title="Each user sees their own data, and only what is shared with them">
            Every row in the database is governed by access rules at the level of the database itself (Row Level Security), not only by
            the app. Even if someone sent a request by hand, the database would return only what belongs to them. An account’s data is
            accessible only to people its owner chooses: team members, where there is a team, and anyone with a portal link the owner created.
          </Point>
          <Point title="Documents in a private space, with one stated exception">
            Uploaded leases, documents and receipts sit in a private, isolated space per user. The exception: the avatar, logo and
            inventory photos are stored in a public space; only the account owner can upload or delete them, but anyone with the link can
            view them without signing in. Nothing goes there that shouldn’t be public.
          </Point>
          <Point title="Daily backup">
            The process runs every day and encrypts the backup with AES-256 before it is stored. It is designed to <strong style={P}>fail
            rather than upload an unencrypted file</strong>: an encrypted backup or none. A second automated check confirms every day
            that the backup really happened and really is encrypted, because a backup that stopped silently is as good as none.
          </Point>
          <Point title="Two-step verification">
            Two-step verification (TOTP) can be turned on from the Account, with any authenticator app.
          </Point>
          <Point title="Security activity log">
            Actions that affect account security (password change, turning two-step verification on or off, signing out of all
            devices, team membership changes) are logged and shown in the Account.
          </Point>
        </div>
      ),
    },
    {
      h: 'Who else is involved',
      body: (
        <>
          <p className="lg-p">
            These providers process data with us. “Processors” act on our behalf; “independent controllers” decide for themselves about
            the data they receive. Each one’s role is set out in the <Link href="/en/privacy" className="lp-link" style={LINK_STYLE}>Privacy Policy</Link>.
          </p>
          <p className="lg-note">{TRANSFER_SAFEGUARDS_EN}</p>
          <p className="lg-p" style={{ marginTop: 12 }}>Before we add a new provider, we notify every user by email.</p>
          <div className="po-table-box lg-sp-table" style={{ marginTop: 16 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table tbl-fixed" style={{ '--tbl-fs': '14px', '--tbl-min': '660px' }}>
                <caption className="sr-only">Providers that process data</caption>
                <colgroup>
                  <col style={{ width: '22%' }} />
                  <col style={{ width: '56%' }} />
                  <col style={{ width: '22%' }} />
                </colgroup>
                <thead><tr><th scope="col">Provider</th><th scope="col">What it does</th><th scope="col">Where</th></tr></thead>
                {[false, true].map(planned => (
                  <tbody key={String(planned)} className={planned ? 'lg-sp-planned' : undefined}>
                    {planned && rows.some(s => s.planned) && (
                      <tr className="lg-sp-group"><th scope="rowgroup" colSpan={3}>Planned, not active today</th></tr>
                    )}
                    {rows.filter(s => s.planned === planned).map(s => (
                      <tr key={s.name}>
                        <th scope="row">
                          <span className="lg-sp-name">{s.name}</span>
                          {s.entity && <span className="lg-sp-entity">{s.entity}</span>}
                        </th>
                        <td className="lg-cell-prose">{s.what}</td>
                        <td className="lg-place">{s.where}</td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          </div>
          <div className="lg-sp-cards">
            <ul className="lg-sp-list">{rows.filter(s => !s.planned).map(s => <SubprocessorCard key={s.name} s={s} />)}</ul>
            {rows.some(s => s.planned) && (
              <details className="lg-sp-more">
                <summary>{`Planned, not active today (${rows.filter(s => s.planned).length})`}</summary>
                <ul className="lg-sp-list">{rows.filter(s => s.planned).map(s => <SubprocessorCard key={s.name} s={s} />)}</ul>
              </details>
            )}
          </div>
        </>
      ),
    },
    {
      part: 'C. What we don’t do, user rights, contact',
      h: 'What we never do',
      body: (
        <div className="lg-stack" style={STACK}>
          <Never><strong style={P}>We don’t sell data.</strong> We don’t rent it out or give it to advertising networks. {words.howWeArePaid}</Never>
          <Never><strong style={P}>We don’t store card details.</strong> {words.cardData}</Never>
          <Never><strong style={P}>We don’t open user files.</strong> There is no internal tool for browsing customer data. Access happens only at the user’s own support request or where the law requires it.</Never>
          <Never><strong style={P}>{`We don’t send the whole database to ${ASSISTANT_NAME_EN}.`}</strong>{` We do send quite a lot, and we say so openly: a summary of the properties, tenant, clients and contacts (names and history; phone numbers and tax numbers stay in our database and are not sent to the AI provider, unless the user types them into a question), and any document or photo uploaded to be read. This is also other people’s data; anyone who doesn’t want that can leave ${ASSISTANT_NAME_EN} and document scanning unused.`}</Never>
          <Never><strong style={P}>We don’t train models on user data.</strong> The AI provider is contractually bound not to train models on it.</Never>
          <Never><strong style={P}>No lock-in.</strong> All records download as one JSON file with a single button, uploaded files download separately from the Property File, and the account can be deleted without writing to us.</Never>
        </div>
      ),
    },
    {
      h: 'User rights, in practice',
      body: (
        <>
          <p className="lg-p">
            Most GDPR rights are exercised directly from <strong>Account · Data and privacy</strong>; for the rest, write to{' '}
            <MailLink to={IDENTITY.privacyEmail} />.
          </p>
          <ul className="lg-ul">
            <li><strong>Access and portability:</strong> all records download as a JSON file any program can read. Uploaded documents download from the Property File.</li>
            <li><strong>Correction:</strong> every field can be corrected directly, without a request. The only exception is the full name, which can change once a month for security reasons; for an earlier correction, a message is enough and we make it without delay.</li>
            <li><strong>Erasure:</strong> permanent deletion of the account and data, from the app itself.</li>
            <li><strong>Withdrawing consent:</strong> “Contribute to community data” is off by default; only the user turns it on, with one switch, and it turns off at any time.</li>
            <li><strong>Objection and restriction:</strong> write to us and we reply within one month at the latest.</li>
          </ul>
          <p className="lg-p">
            There is also the right to lodge a complaint with the Hellenic Data Protection Authority (
            <a href="https://www.dpa.gr" target="_blank" rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>dpa.gr</a>).
          </p>
        </>
      ),
    },
    {
      id: 'epikoinonia',
      h: 'How to reach us',
      body: (
        <>
          <p className="lg-p">A person reads and answers every message, about anything that doesn’t work or anything here that seems unclear.</p>
          <DataTable caption="Contact addresses" rows={[
            { label: 'Support', value: IDENTITY.supportEmail },
            { label: 'Personal data', value: IDENTITY.privacyEmail },
            { label: 'Security vulnerability reports', value: IDENTITY.securityEmail },
          ]} />
          <p className="lg-note">
            {`For a security gap, we ask for notice and ${DISCLOSURE.embargoDays} days before public disclosure. We confirm receipt within ${DISCLOSURE.ackBusinessDays} business days, reply with an assessment within ${DISCLOSURE.triageBusinessDays}, keep the researcher updated every ${DISCLOSURE.updateEveryDays} days while it is open and credit them by name once it is fixed, if they wish. We commit not to take legal action against a researcher who acts in good faith and doesn’t access other people’s data. The full terms, including what is in and out of scope, are in our `}
            <a href="/.well-known/security.txt" className="lp-link" style={LINK_STYLE}>vulnerability disclosure policy</a>.
          </p>
        </>
      ),
    },
  ];

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          { '@type': 'AboutPage', '@id': `${URL}#webpage`, url: URL, name: TITLE, description: DESC, inLanguage: 'en',
            dateModified: POLICY_DATE, isPartOf: { '@id': `${SITE}/#website` }, about: ORG_REF, publisher: ORG_REF },
          breadcrumbJsonLd([{ name: TITLE, path: PATH }], HOME_CRUMB_EN),
        ],
      }} />
      <LegalLayout
        locale="en"
        guideHeads
        self={PATH}
        eyebrow="Trust"
        title={TITLE}
        meta={LEGAL_UI_EN.updated(UPDATED)}
        version={LEGAL_UI_EN.versionOnly(POLICY_DATE, versionSuffix(POLICY_VERSION))}
        intro="The app asks for tax numbers, leases and income. Trust depends on knowing who we are, where the data goes and what we don’t do with it. This page states it as openly as possible, with no small print, including the exceptions."
        blocks={blocks}
      />
    </>
  );
}
