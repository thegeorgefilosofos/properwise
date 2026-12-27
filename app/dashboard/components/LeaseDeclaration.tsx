'use client';

// ═══════════════════════════════════════════════════════════════════════════
// LeaseDeclaration — «Δήλωση μίσθωσης», ο φάκελος που δεν σε αφήνει να κάνεις
// λάθος.
//
// Ο ιδιοκτήτης δεν χάνει χρόνο στο κλικ της υποβολής· χάνει χρόνο επειδή φτάνει
// στη φόρμα της ΑΑΔΕ και του λείπει το ΑΤΑΚ, ή γράφει λάθος ΑΦΜ και η δήλωση
// απορρίπτεται, ή ξεχνά την προθεσμία και πληρώνει πρόστιμο.
//
// Εδώ: όλα ελέγχονται ΠΡΙΝ, με τους πραγματικούς κανόνες (ΑΦΜ mod 11, ΑΤΑΚ 11
// ψηφία, ημερομηνίες), κάθε πεδίο αντιγράφεται με ένα κλικ στη σειρά της φόρμας,
// και η κατάσταση υποβολής καταγράφεται ώστε να υπάρχει ιστορικό.
//
// ΔΕΝ ζητάμε ποτέ κωδικούς Taxisnet και δεν υποβάλλουμε εκ μέρους του χρήστη.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as tenantStore from '@/lib/data/tenants';
import { T, TT, Btn, IconBtn, Modal, fd, Skeleton } from '@/components/Theme';
import { Copy, Check, ExternalLink, Printer, AlertTriangle, Clock } from 'lucide-react';
import { notifyError } from '@/components/Toast';
import { must } from '@/lib/supabase/must';
import { logActivity } from '@/lib/activity';
import { INK } from '@/lib/print/ink';
import { aadePath } from '@/lib/tax/aade';
import { failed } from '@/lib/core/dbError';
import { navLabel } from '@/lib/nav/labels';
import { cleanDigits } from '@/lib/property/powerSupply';
import {
  buildLeaseDeclaration, declarationSheet, RULES,
  type LeaseDeclarationInput, type DeclField,
} from '@/lib/tax/leaseDeclaration';
import { declaredForLease, declRecordOf, type DeclRecord } from './leaseFlow';
import { closeLeaseDeclaration } from './leaseReminders';
import { PeaLeaseNotice } from './PeaLeaseNotice';
import { peaDeclField, declProgressText } from '@/lib/property/peaExpiry';

const TAB_LABEL: Record<NonNullable<DeclField['fixIn']>, string> = {
  property: 'Ακίνητο', tenant: navLabel('tenant'), settings: navLabel('settings'),
};

// Ενα κλειδί, τρεις χρήσεις: γράψιμο, ανάγνωση πίσω, περιγραφή στο ιστορικό
// (lib/activity.ts). Γραμμένο δεύτερη φορά στο χέρι, οι τρεις θα απέκλιναν.
const DECL_ACTION = 'lease_declaration_submitted';

// Η ΚΑΤΑΣΤΑΣΗ ΥΠΟΒΟΛΗΣ ΖΟΥΣΕ ΜΟΝΟ ΣΕ REACT STATE ΚΑΙ ΔΕΝ ΔΙΑΒΑΖΟΤΑΝ ΠΟΤΕ ΠΙΣΩ.
//
// Κλείσιμο και άνοιγμα του παραθύρου έσβηνε το «Καταγράφηκε» και τον αριθμό
// δήλωσης και η φόρμα ξαναζητούσε «Την υπέβαλα» για δήλωση ήδη υποβληθείσα:
// ο ιδιοκτήτης μπορούσε να καταγράψει την ίδια δήλωση δέκα φορές, με δέκα
// γραμμές στο ιστορικό και καμία ένδειξη ποια ίσχυε.
//
// Πηγή αλήθειας είναι η τελευταία γραμμή του activity_log για ΑΥΤΟ το ακίνητο.
// Το activity_log έχει πολιτική SELECT (baseline.sql:4207), όχι INSERT, οπότε
// η ανάγνωση περνά απευθείας ενώ το γράψιμο μόνο μέσω RPC.
//
// ΚΑΙ ΑΦΟΡΑ ΜΙΑ ΜΙΣΘΩΣΗ, ΟΧΙ ΤΟ ΑΚΙΝΗΤΟ. Η γραμμή διαβαζόταν μόνο με το
// `entity_id`: μία καταγραφή έδειχνε «Καταγράφηκε» για πάντα ακόμη και για τον
// επόμενο ενοικιαστή, ενώ η Επισκόπηση ζητούσε νέα δήλωση για τη νέα μίσθωση.
// Αν ισχύει για την τρέχουσα μίσθωση το κρίνει το `declaredForLease`
// (leaseFlow.ts), ο ίδιος κανόνας με την Επισκόπηση. Νέες καταγραφές κρατούν
// και το αναγνωριστικό του ενοικιαστή.
type Submitted = DeclRecord & { ref: string };
async function readSubmitted(supabase: SupabaseClient, userId: string, propertyId: string):
  Promise<Submitted | null> {
  const row = await must(supabase.from('activity_log')
    .select('created_at,metadata')
    .eq('user_id', userId).eq('action', DECL_ACTION).eq('entity_id', propertyId)
    .order('created_at', { ascending: false }).limit(1).maybeSingle());
  const rec = declRecordOf(row);
  if (!row || !rec) return null;
  const meta = (row.metadata ?? {}) as Record<string, unknown>;
  return { ...rec, ref: typeof meta.reference === 'string' ? meta.reference : '' };
}

export default function LeaseDeclaration({ open, onClose, propertyId, userId, supabase }: {
  open: boolean; onClose: () => void; propertyId: string; userId: string; supabase: SupabaseClient;
}) {
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState<LeaseDeclarationInput>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  // Διόρθωση του αριθμού ή νέα καταγραφή πάνω σε υπάρχουσα.
  const [editing, setEditing] = useState(false);
  const [refInput, setRefInput] = useState('');
  const [saving, setSaving] = useState(false);
  // Η μίσθωση που δηλώνεται: ο αριθμός της δήλωσης γράφεται και στη γραμμή της
  // (`tenants.aade_lease_decl_ref`, στήλη 19 του Ε2), όχι μόνο στο ιστορικό.
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [leaseStart, setLeaseStart] = useState<string | null>(null);
  // ΤΟ ΠΕΑ ΤΟΥ ΑΚΙΝΗΤΟΥ. Ο αριθμός πρωτοκόλλου του μπαίνει υποχρεωτικά στη
  // δήλωση μίσθωσης (ν. 4122/2013, άρθρο 12 παρ. 8) και η λήξη κρίνει την
  // ειδοποίηση «Χρειάζεται ΠΕΑ σε ισχύ».
  const [pea, setPea] = useState<{ number: string | null; expiry: string | null; propType: string | null }>({ number: null, expiry: null, propType: null });

  useEffect(() => {
    if (!open) return;
    let alive = true;
    // Το setLoading μπαίνει ΜΕΣΑ στο async, ώστε να μη γίνεται σύγχρονο setState
    // στο σώμα του effect (cascading renders).
    (async () => {
      if (alive) setLoading(true);
      try {
        const [prop, tenants, settings, prior] = await Promise.all([
          // ΤΑ ΟΝΟΜΑΤΑ ΤΩΝ ΣΤΗΛΩΝ ΟΠΩΣ ΤΑ ΕΧΕΙ Η ΒΑΣΗ, ΟΧΙ ΟΠΩΣ ΤΑ ΛΕΜΕ ΕΜΕΙΣ.
          //
          // Εδώ ζητούσε στήλη `type`. Ο πίνακας έχει `prop_type` — `type` δεν υπάρχει.
          // Το PostgREST δεν αγνοεί την άγνωστη στήλη: απορρίπτει ΟΛΟΚΛΗΡΟ το ερώτημα
          // (42703). Δηλαδή δεν χανόταν ο τύπος του ακινήτου· χάνονταν ΜΑΖΙ ΤΟΥ το
          // ΑΤΑΚ, η διεύθυνση, ο ΤΚ και τα τετραγωνικά.
          //
          // Τι έβλεπε ο ιδιοκτήτης: ανοίγει τη Δήλωση μίσθωσης —διαδικασία με νομική
          // προθεσμία και πρόστιμο— και ΟΛΑ τα πεδία του ακινήτου έγραφαν «λείπει»,
          // με οδηγία να πάει να τα συμπληρώσει στην καρτέλα Ακίνητο. Ήταν ήδη
          // συμπληρωμένα. Ξανάβρισκε το 11ψήφιο ΑΤΑΚ από το Ε9 για να ξεμπλοκάρει
          // κάτι που δεν ήταν ποτέ κενό.
          properties.one(supabase, propertyId, 'name,atak,address,postal_code,sqm,floor,prop_type,ownership,pea_number,pea_expiry', userId),
          // Ίδιο σφάλμα, δεύτερο σκέλος: ο πίνακας `tenants` ΔΕΝ έχει `created_at`,
          // έχει `updated_at`. Η ταξινόμηση σε ανύπαρκτη στήλη ρίχνει το ερώτημα
          // ακριβώς όπως η ανύπαρκτη στήλη στο select, οπότε «έλειπαν» και το
          // ονοματεπώνυμο και το ΑΦΜ του μισθωτή και οι ημερομηνίες και το μίσθωμα —
          // δηλαδή η μισή δήλωση. Το `updated_at` είναι ό,τι ζητούν ήδη οι υπόλοιπες
          // οθόνες για «τον τρέχοντα μισθωτή» (π.χ. ObligationsPanel).
          tenantStore.currentAll(supabase, propertyId, 'id,full_name,afm,id_doc_type,id_doc_number,email,phone,lease_start,lease_end,monthly_rent'),
          // ΚΛΕΙΔΙ ΑΚΙΝΗΤΟΥ, ΟΧΙ ΧΡΗΣΤΗ.
          //
          // Εδώ έγραφε `.eq('user_id', userId).maybeSingle()`. Ο πίνακας όμως έχει
          // `UNIQUE (property_id)`: μία γραμμή ανά ΑΚΙΝΗΤΟ. Ιδιοκτήτης με δύο ακίνητα
          // έχει δύο γραμμές και το `.maybeSingle()` πάνω σε δύο γραμμές ΔΕΝ γυρίζει
          // την πρώτη — γυρίζει σφάλμα. Το σφάλμα δεν διαβαζόταν (μόνο το `data`),
          // άρα `settings` γινόταν null σιωπηλά.
          //
          // Τι έβλεπε ο χρήστης: ανοίγει τη δήλωση μισθωτηρίου και του λέει ότι
          // λείπουν το ονοματεπώνυμο και το ΑΦΜ εκμισθωτή — ενώ τα έχει συμπληρώσει
          // και στα δύο ακίνητα. Ο έλεγχος του lib/tax/leaseDeclaration.ts ζητά το ΑΦΜ
          // ως υποχρεωτικό, οπότε μια νόμιμη δήλωση μπλόκαρε από ένα λάθος φίλτρο.
          // Και με ΕΝΑ ακίνητο δούλευε, άρα δεν φαινόταν ποτέ στη δοκιμή.
          must(supabase.from('property_settings').select('owner_name,owner_afm').eq('property_id', propertyId).maybeSingle()),
          // Η προηγούμενη υποβολή, αν υπάρχει. Φορτώνεται μαζί με τα υπόλοιπα
          // ώστε το παράθυρο να ανοίγει ήδη γνωρίζοντας τι έχει καταγραφεί.
          readSubmitted(supabase, userId, propertyId),
        ]);
        const t = (tenants || [])[0] as Record<string, unknown> | undefined;
        const p = prop as Record<string, unknown> | null;
        const s = settings as Record<string, unknown> | null;
        if (!alive) return;
        const tid = typeof t?.id === 'string' ? t.id : null;
        const start = typeof t?.lease_start === 'string' ? t.lease_start : null;
        setSubmitted(prior);
        setTenantId(tid);
        setPea({ number: (p?.pea_number as string) ?? null, expiry: (p?.pea_expiry as string) ?? null, propType: (p?.prop_type as string) ?? null });
        setLeaseStart(start);
        setEditing(false);
        // Ο αριθμός προηγούμενης μίσθωσης δεν προσυμπληρώνεται στη νέα.
        setRefInput(declaredForLease(prior, { tenantId: tid, leaseStart: start }) ? prior?.ref ?? '' : '');
        setInput({
          owner: { name: (s?.owner_name as string) ?? null, afm: (s?.owner_afm as string) ?? null },
          property: { name: (p?.name as string) ?? null, atak: (p?.atak as string) ?? null, address: (p?.address as string) ?? null,
                      postalCode: (p?.postal_code as string) ?? null, sqm: (p?.sqm as number) ?? null,
                      floor: (p?.floor as string) ?? null, type: (p?.prop_type as string) ?? null,
                      ownershipPct: (p?.ownership as number) ?? null },
          tenant: { fullName: (t?.full_name as string) ?? null, afm: (t?.afm as string) ?? null,
                    idDocType: (t?.id_doc_type as string) ?? null, idDocNumber: (t?.id_doc_number as string) ?? null,
                    email: (t?.email as string) ?? null, phone: (t?.phone as string) ?? null },
          lease: { start: (t?.lease_start as string) ?? null, end: (t?.lease_end as string) ?? null,
                   monthlyRent: (t?.monthly_rent as number) ?? null },
        });
      } catch (e) {
        // ΤΟ ΣΦΑΛΜΑ ΤΗΣ ΑΝΑΓΝΩΣΗΣ ΠΡΕΠΕΙ ΝΑ ΑΚΟΥΓΕΤΑΙ.
        //
        // Πριν διαβαζόταν μόνο το `data` και το `error` πεταγόταν. Γι' αυτό οι δύο
        // λάθος στήλες παραπάνω έζησαν τόσο: η οθόνη δεν χάλαγε, απλώς έλεγε
        // «λείπει» σε όλα. Ο ιδιοκτήτης νόμιζε ότι φταίει η δική του καταχώρηση και
        // πήγαινε να την ξαναγράψει. Αν ξαναμετονομαστεί στήλη, τώρα θα φανεί ως
        // σφάλμα αντί για ψεύτικα κενά πεδία.
        if (alive) notifyError(failed('Δεν φορτώθηκαν τα στοιχεία της δήλωσης', e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [open, propertyId, userId, supabase]);

  // Ο ΑΡΙΘΜΟΣ ΤΟΥ ΠΕΑ ΕΙΝΑΙ ΠΕΔΙΟ ΤΗΣ ΔΗΛΩΣΗΣ, ΟΧΙ ΣΗΜΕΙΩΣΗ ΔΙΠΛΑ ΤΗΣ: έτσι τον
  // έχουν η λίστα, η αντιγραφή και το φύλλο εκτύπωσης (lib/property/peaExpiry.ts).
  const decl = useMemo(() => {
    const base = buildLeaseDeclaration(input);
    const peaField = peaDeclField(pea.number, pea.propType);
    return peaField ? { ...base, fields: [...base.fields, peaField] } : base;
  }, [input, pea.number, pea.propType]);
  const lease = { tenantId, leaseStart };
  const current = declaredForLease(submitted, lease) ? submitted : null;

  const copy = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1400); } catch { /* αγνόησε */ }
  };

  const printSheet = () => {
    const w = window.open('', '_blank');
    if (!w) { notifyError('Ο περιηγητής μπλόκαρε την εκτύπωση. Επίτρεψε τα αναδυόμενα παράθυρα και πάτα ξανά.'); return; }
    const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] || c));
    w.document.write(`<!doctype html><html lang="el"><head><meta charset="utf-8"><title>Δήλωση μίσθωσης</title><style>body{font-family:'Inter',system-ui,sans-serif;padding:40px;max-width:760px;margin:0 auto;color:${INK}}pre{font-family:'Roboto Mono',monospace;font-size:13px;line-height:1.9;white-space:pre-wrap}@media print{body{padding:0}@page{margin:16mm}}</style></head><body><pre>${esc(declarationSheet(decl))}</pre><script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`);
    w.document.close();
  };

  const markSubmitted = async () => {
    const ref = cleanDigits(refInput);
    if (ref.error) { notifyError(`Αριθμός δήλωσης: ${ref.error}`); return; }
    setSaving(true);
    try {
      // ΤΟ ΓΡΑΨΙΜΟ ΠΕΡΝΑ ΜΟΝΟ ΑΠΟ ΤΟ RPC. Εδώ γινόταν απευθείας insert στο
      // activity_log, που έχει πολιτική SELECT και καμία INSERT: η RLS το
      // έκοβε με 42501 και καμία δήλωση δεν μπήκε ποτέ στο ιστορικό.
      await logActivity(supabase, DECL_ACTION, 'property', propertyId,
        { reference: ref.value, deadline: decl.deadline.due, tenant_id: tenantId, lease_start: leaseStart });
      // Ο ΑΡΙΘΜΟΣ ΤΗΣ ΑΑΔΕ ΑΝΗΚΕΙ ΣΤΗ ΜΙΣΘΩΣΗ. Από εδώ τον διαβάζει το Ε2 (στ. 19)
      // και η σύγκριση με το προσυμπληρωμένο, ανά μίσθωση.
      if (ref.value && tenantId) {
        const { error: tErr } = await tenantStore.update(supabase, tenantId, { aade_lease_decl_ref: ref.value });
        if (tErr) notifyError(failed('Ο αριθμός δήλωσης δεν γράφτηκε στον ενοικιαστή', tErr));
      }
      // Η ΕΠΙΒΕΒΑΙΩΣΗ ΕΡΧΕΤΑΙ ΑΠΟ ΤΗ ΒΑΣΗ, ΟΧΙ ΑΠΟ ΤΗΝ ΠΡΟΘΕΣΗ. Το logActivity
      // σωπαίνει σε αποτυχία, οπότε το «Καταγράφηκε» πριν την ανάγνωση ήταν
      // ακριβώς το ψέμα που έβλεπε ο ιδιοκτήτης δίπλα στο κόκκινο μήνυμα.
      const now = await readSubmitted(supabase, userId, propertyId);
      if (now && declaredForLease(now, lease)) {
        setSubmitted(now); setEditing(false);
        // Η υπενθύμιση στο ημερολόγιο και η εκκρεμότητα κλείνουν μαζί της.
        if (tenantId) {
          const { error: cErr } = await closeLeaseDeclaration(supabase, tenantId, { propertyId, userId });
          if (cErr) notifyError(failed('Η υπενθύμιση της δήλωσης δεν έκλεισε', cErr));
        }
      }
      else notifyError(failed('Η δήλωση δεν καταγράφηκε στο ιστορικό'));
    } catch (e) {
      notifyError(failed('Η δήλωση δεν καταγράφηκε στο ιστορικό', e));
    } finally {
      setSaving(false);
    }
  };

  const tone = decl.readiness === 'ready' ? (decl.deadline.state === 'overdue' ? 'warning' : 'positive')
             : decl.readiness === 'invalid' ? 'negative' : 'warning';
  const toneVar = tone === 'positive' ? 'var(--positive)' : tone === 'warning' ? 'var(--warning)' : 'var(--negative)';

  const row = (f: DeclField) => {
    const bad = f.status !== 'ok';
    const c = f.status === 'invalid' ? 'var(--negative)' : f.status === 'missing' ? 'var(--warning)' : 'var(--positive)';
    return (
      <div key={f.key} style={{ display: 'grid', gridTemplateColumns: '3px 1fr auto', gap: 12, alignItems: 'center', padding: '10px 14px', borderTop: '1px solid var(--border-subtle)' }}>
        <span style={{ alignSelf: 'stretch', background: c, borderRadius: 3, opacity: bad ? 0.9 : 0.5 }} />
        <span style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{f.label}</div>
          {f.value
            ? <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', marginTop: 1 }}>{f.value}</div>
            : <div style={{ fontSize: 'var(--fs-base)', color: c, fontWeight: 600, marginTop: 1, fontFamily: T.font.sans }}>Λείπει</div>}
          {f.hint && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, lineHeight: 1.45 }}>
            {f.hint}{f.fixIn && <> <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Συμπληρώνεται στην καρτέλα {TAB_LABEL[f.fixIn]}</span></>}
          </div>}
        </span>
        {/* Το πράσινο της επιβεβαίωσης ταξιδεύει με το ίδιο το εικονίδιο: το κουτί
            κρατά την ήσυχη όψη της `.po-ico` και δεν ξαναγράφει χρώμα. */}
        {f.value && f.status === 'ok' && (
          <IconBtn onClick={() => copy(f.key, f.value)} label={`Αντιγραφή ${f.label}`} title="Αντιγραφή">
            {copied === f.key ? <Check size={14} color="var(--positive)" /> : <Copy size={13} />}
          </IconBtn>
        )}
      </div>
    );
  };

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title="Δήλωση μίσθωσης"
      subtitle="Έλεγχος πληρότητας πριν από την υποβολή στο myAADE"
      icon={<svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15l2 2 4-4"/></svg>}
      footerInfo={<>{declProgressText(decl.fields)}</>}
      footer={<>
        <Btn variant="secondary" onClick={printSheet}><Printer size={14} />Εκτύπωση φύλλου</Btn>
        <Btn variant="primary" onClick={() => window.open(RULES.portalUrl, '_blank', 'noopener,noreferrer')}>
          Άνοιξε το myAADE<ExternalLink size={14} />
        </Btn>
      </>}>

      {loading ? <Skeleton rows={3} h={44} r={T.radius.inner} /> : <>

        {/* Ετυμηγορία */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '13px 15px', borderRadius: T.radius.inner,
                      background: `color-mix(in srgb, ${toneVar} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${toneVar} 28%, transparent)` }}>
          <span className="po-lead-ico" style={{ width: 22, height: 22, borderRadius: T.radius.pill, background: toneVar, color: 'var(--on-tone)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
            {decl.readiness === 'ready' ? '✓' : decl.readiness === 'invalid' ? '✕' : '!'}
          </span>
          <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', lineHeight: 1.5 }}>{decl.summary}</span>
        </div>

        {/* Προθεσμία */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 15px', borderRadius: T.radius.inner,
                      border: `1px solid ${decl.deadline.state === 'overdue' ? 'var(--negative-border)' : 'var(--border-subtle)'}`,
                      background: decl.deadline.state === 'overdue' ? 'var(--negative-soft)' : 'var(--bg-elevated)' }}>
          {decl.deadline.state === 'overdue' ? <AlertTriangle size={15} style={{ color: 'var(--negative)', flexShrink: 0 }} />
                                             : <Clock size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />}
          <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', lineHeight: 1.5 }}>{decl.deadline.label}</span>
        </div>

        {/* Πεδία στη σειρά της φόρμας */}
        <div>
          <div style={{ ...TT.label, marginBottom: 8 }}>Στοιχεία δήλωσης</div>
          <div style={{ ...TT.caption, marginBottom: 10, lineHeight: 1.5 }}>
            Με τη σειρά που τα ζητά η φόρμα. Πάτα το εικονίδιο για αντιγραφή και επικόλλησέ τα ένα-ένα.
          </div>
          {/* ΠΟΥ ΠΑΕΙ ΤΟ ΚΟΥΜΠΙ. Το «Άνοιξε το myAADE» άνοιγε την αρχική της
              πύλης και ο χρήστης έψαχνε μόνος του το μενού — με έτοιμα όλα τα
              πεδία στο χέρι. Η διαδρομή γράφεται σε λέξεις γιατί οι διευθύνσεις
              της ΑΑΔΕ αλλάζουν, τα ονόματα των υπηρεσιών της όχι. */}
          <div style={{ ...TT.caption, marginBottom: 10, lineHeight: 1.5, padding: '8px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
            Μέσα στην πύλη: {aadePath('lease')}
          </div>
          <div style={{ border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, overflow: 'hidden' }}>
            {decl.fields.map(row)}
          </div>
          <div style={{ marginTop: 10 }}><PeaLeaseNotice peaExpiry={pea.expiry} propType={pea.propType} leaseStart={input.lease?.start} /></div>
        </div>

        {/* Καταγραφή υποβολής */}
        <div>
          <div style={{ ...TT.label, marginBottom: 8 }}>Μετά την υποβολή</div>
          {current && !editing ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 15px', borderRadius: T.radius.inner, background: 'var(--positive-soft)', border: '1px solid var(--positive-border)' }}>
              <Check size={15} style={{ color: 'var(--positive)', flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0, fontSize: 'var(--fs-base)', color: 'var(--text-primary)' }}>
                Καταγράφηκε στις {fd(current.at)}
                {current.ref && <> · αρ. δήλωσης <strong style={{ fontFamily: T.font.num }}>{current.ref}</strong></>}
              </span>
              <Btn variant="secondary" onClick={() => { setRefInput(current.ref); setEditing(true); }}>Διόρθωση</Btn>
            </div>
          ) : (
            <>
              {submitted && !current && (
                <div style={{ ...TT.caption, marginBottom: 8, lineHeight: 1.5 }}>
                  Η καταγραφή της {fd(submitted.at)} αφορά προηγούμενη μίσθωση. Η τρέχουσα θέλει νέα δήλωση.
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input aria-label="Αριθμός δήλωσης μίσθωσης" value={refInput} onChange={e => setRefInput(e.target.value)} placeholder="Αριθμός δήλωσης (προαιρετικό)"
                  style={{ flex: 1, minWidth: 200, height: T.h.lg, padding: '0 13px', borderRadius: 10, border: '1px solid var(--border-default)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans, outline: 'none' }} />
                {editing && <Btn variant="secondary" onClick={() => setEditing(false)} disabled={saving}>Ακύρωση</Btn>}
                <Btn variant="secondary" onClick={markSubmitted} disabled={saving}>{saving ? 'Αποθήκευση…' : editing ? 'Αποθήκευση' : 'Την υπέβαλα'}</Btn>
              </div>
            </>
          )}
          <div style={{ ...TT.caption, marginTop: 8, lineHeight: 1.5 }}>
            Ο μισθωτής πρέπει να αποδεχθεί τη δήλωση από τον δικό του λογαριασμό στο myAADE.
            {' '}Πηγή: {RULES.source}. Επιβεβαίωσε πάντα την τρέχουσα διαδικασία στην ΑΑΔΕ.
          </div>
        </div>
      </>}
    </Modal>
  );
}
