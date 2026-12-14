// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΟΡΤΑ ΤΟΥ ΤΑΧΥΔΡΟΜΕΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Εδώ φτάνει το «ήρθε μήνυμα στην ιδιωτική διεύθυνση κάποιου». Η διαδρομή
// είναι δημόσια, όπως κάθε webhook και ο διαμεσολαβητής ΔΕΝ την προστατεύει:
// φυλάει τον εαυτό της με την υπογραφή του παρόχου.
//
// ── ΠΕΝΤΕ ΑΠΟΦΑΣΕΙΣ ──────────────────────────────────────────────────────
//
// ΤΟ ΣΩΜΑ ΔΙΑΒΑΖΕΤΑΙ ΩΜΟ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΑΛΛΟ. Η υπογραφή υπολογίζεται πάνω στα
// ίδια ακριβώς bytes που έστειλε ο πάροχος.
//
// ΤΟ ΚΕΙΜΕΝΟ ΤΟΥ ΜΗΝΥΜΑΤΟΣ ΔΕΝ ΕΡΧΕΤΑΙ ΑΠΟ ΕΔΩ. Το γεγονός δίνει μόνο
// μεταδεδομένα· το σώμα το ζητάμε ΕΜΕΙΣ από τον πάροχο, με το κλειδί μας.
//
// Η ΑΠΑΝΤΗΣΗ ΛΕΕΙ ΤΗΝ ΑΛΗΘΕΙΑ. Γεγονός που δεν μας αφορά παίρνει 200· γεγονός
// παραλαβής που δεν διαβάστηκε παίρνει 422· αποτυχία δική μας παίρνει 5xx,
// ώστε ο πάροχος να ξαναδοκιμάσει και να φανεί στον πίνακά του. Ενα βολικό
// «200 σε όλα» σημαίνει λογαριασμοί που χάνονται χωρίς κανένα ίχνος.
//
// ΤΟ ΙΔΙΟ ΜΗΝΥΜΑ ΔΕΝ ΓΙΝΕΤΑΙ ΔΥΟ ΠΡΟΤΑΣΕΙΣ. Τα webhook επαναλαμβάνονται· το
// `unique (user_id, provider_id)` το κόβει στη βάση, όχι στην καλή μας πρόθεση.
//
// ΤΟ «ΓΙΑΤΙ ΟΧΙ» ΜΕΝΕΙ ΜΕΣΑ. Στα αρχεία καταγραφής γράφεται ονομαστικά τι
// έφταιξε· στην απάντηση πάει μόνο κωδικός. Και ΠΟΤΕ το κουπόνι: η καταγραφή
// είναι το τελευταίο μέρος όπου θέλουμε γραμμένο ένα μυστικό.
// ═══════════════════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import { verifySignature, SECRET_ENV } from '@/lib/inbound/signature';
import { readReceivedEvent } from '@/lib/inbound/event';
import { tokenFromRecipients, INBOUND_DOMAIN, DOMAIN_ENV } from '@/lib/inbound/address';
import { fetchBody, KEY_ENV, SUPPORT_HEADERS_TIMEOUT_MS } from '@/lib/inbound/fetchBody';
import { supportRecipientKind, senderAddress } from '@/lib/inbound/support';
import { automatedSignal, supportDisposition, type AutomatedSignal } from '@/lib/inbound/automated';
import { handleReplyAck, ackLangOf } from '@/lib/inbound/replyAck';
import { supportPriority, forwardSubject } from '@/lib/inbound/priority';
import { forwardOne, type ClaimedRow } from '@/lib/support/forwarder';
import { forwardDeps } from '@/lib/support/forwardDeps';
import { MAIL_DOMAIN } from '@/lib/legal/identity';
import { parseInbound, bodyOf } from '@/lib/inbound/parse';
import { pdfCandidates, fetchAttachment, readPdfAttachments, MYAADE_INBOX_CATEGORY } from '@/lib/inbound/attachments';
import * as inbound from '@/lib/data/inbound';
import * as hintStore from '@/lib/data/categoryHints';
import { categoryWithHints } from '@/lib/expenses/hints';
import { classifyExpense } from '@/lib/expenses/classify';
import { reportRoute, codeOf } from '@/lib/observability/route';
import * as verifications from '@/lib/data/providerVerifications';
import * as properties from '@/lib/data/properties';
import * as expenses from '@/lib/data/expenses';
import { registryWith } from '@/lib/mydata/providers';
import { inboundDecision, propertyForSupply } from '@/lib/inbound/autoFile';
import { expenseTitle } from '@/lib/inbound/parse';
import { BY_SLUG, resolveCategory } from '@/lib/expenses/taxonomy';
import { groupForCategory } from '@/lib/expenses/groups';

const log = (...parts: unknown[]) => console.info('[inbound]', ...parts);

export async function POST(request: Request) {
  const raw = await request.text();

  if (!verifySignature(raw, request.headers, process.env[SECRET_ENV])) {
    // ΔΕΝ ΛΕΕΙ ΑΝ ΕΦΤΑΙΓΕ Η ΥΠΟΓΡΑΦΗ Ή ΤΟ ΜΥΣΤΙΚΟ. Η διαφορά των δύο
    // μηνυμάτων θα έλεγε σε άγνωστο αν έχουμε ρυθμιστεί.
    log('υπογραφή που δεν επαληθεύεται');
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch {
    log('σώμα που δεν είναι JSON');
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const read = readReceivedEvent(payload);
  if (!read.ok) {
    log('γεγονός που δεν εφαρμόστηκε:', read.reason);
    return NextResponse.json({ ok: !read.ours }, { status: read.ours ? 422 : 200 });
  }
  const event = read.event;

  if (!INBOUND_DOMAIN) {
    // ΧΩΡΙΣ ΤΟΜΕΑ ΔΕΝ ΞΕΡΟΥΜΕ ΠΟΙΑ ΔΙΕΥΘΥΝΣΗ ΕΙΝΑΙ ΔΙΚΗ ΜΑΣ. Το 500 είναι
    // σωστό: κάτι δικό μας λείπει και πρέπει να φαίνεται μέχρι να μπει.
    log(`λείπει το ${DOMAIN_ENV}`);
    return NextResponse.json({ error: 'not_configured' }, { status: 500 });
  }

  const token = tokenFromRecipients(event.recipients, INBOUND_DOMAIN);

  // ── Η ΔΙΑΚΛΑΔΩΣΗ ΤΗΣ ΑΥΤΟΜΑΤΗΣ ΕΠΙΒΕΒΑΙΩΣΗΣ (reply_ack) ──────────────────
  // Οταν το μήνυμα ΔΕΝ είναι κουπόνι, μπορεί να είναι μήνυμα προς μία από τις
  // δημόσιες διευθύνσεις μας (support@ / privacy@ / security@) σε οποιονδήποτε
  // από τους δύο τομείς: τον εισερχόμενο και τον κύριο. Τότε στέλνουμε ΜΙΑ
  // επώνυμη επιβεβαίωση.
  //
  // ΤΑ ΦΡΕΝΑ ΤΟΥ ΒΡΟΧΟΥ ΖΟΥΝ ΣΤΟ handleReplyAck: αυτόματος αποστολέας ή δική
  // μας διεύθυνση κόβονται πρώτα· η περίοδος ησυχίας ανά αποστολέα (έξι ώρες)
  // εγγυάται μία απάντηση. Η αναζήτηση του ονόματος ΔΕΝ μπλοκάρει ποτέ την
  // απάντηση: αν αποτύχει, φεύγει με προσφώνηση χωρίς όνομα.
  const kind = token
    ? null
    : supportRecipientKind(event.recipients, [INBOUND_DOMAIN, MAIL_DOMAIN].filter(Boolean));

  if (!token && !kind) {
    // Μήνυμα σε διεύθυνση που δεν είναι ούτε κουπόνι ούτε δημόσια διεύθυνσή μας
    // (π.χ. σε ανθρώπινη διεύθυνση του ίδιου τομέα), ή σε δύο κουπόνια μαζί. Δεν
    // είναι σφάλμα του παρόχου και δεν διορθώνεται με επανάληψη.
    log('κανένας δικός μας παραλήπτης');
    return NextResponse.json({ ok: true, stored: false });
  }

  // ΚΑΙ ΟΙ ΔΥΟ ΔΡΟΜΟΙ ΘΕΛΟΥΝ ΠΕΛΑΤΗ ΥΠΗΡΕΣΙΑΣ, ΕΠΙΚΥΡΩΜΕΝΟ. Ο έλεγχος ρύθμισης
  // γίνεται μία φορά, πριν από τη διακλάδωση.
  const missing = serviceClientError(process.env);
  if (missing) {
    log(SERVICE_CLIENT_LOG, missing);
    return NextResponse.json({ error: 'not_configured' }, { status: 500 });
  }
  const db = createServiceClient();

  if (!token) {
    // ΠΡΟΤΕΡΑΙΟΤΗΤΑ ΣΤΗΝ ΥΠΟΣΤΗΡΙΞΗ (Όροι, «Υποστήριξη»), ΩΣ ΥΠΟΨΙΑ. Το From δεν
    // επαληθεύεται (lib/inbound/priority.ts): το πακέτο του σημαδεύει το μήνυμα
    // «πιθανή προτεραιότητα, μη επαληθευμένη» και η επιβεβαίωση δεν λέει τίποτα.
    const sender = senderAddress(event.from);
    const { data: rankData, error: rankError } = await db.rpc('support_rank_for_email', { p_email: sender });
    if (rankError) log('το επίπεδο του αποστολέα δεν διαβάστηκε:', rankError.message);
    const priority = supportPriority(typeof rankData === 'number' ? rankData : 0);

    // ΜΑΖΙΚΟ Ή ΑΥΤΟΜΑΤΟ ΜΗΝΥΜΑ (lib/inbound/automated.ts). Το είδος ΔΕΝ αλλάζει
    // (από αυτό κρίνει το trigger support_inbox_owner). Με ισχυρό σήμα στο support@
    // η γραμμή γίνεται `skipped` με λόγο στο `forward_error`· privacy@ και
    // security@ προωθούνται πάντα. Κάθε σήμα κόβει την αυτόματη επιβεβαίωση.
    // Ο αποστολέας κρίνεται εδώ, χωρίς δίκτυο· οι κεφαλίδες ΜΕΤΑ την εγγραφή.
    let signal: AutomatedSignal | null = automatedSignal({ from: event.from, headers: null });
    let disposition = supportDisposition(kind ?? 'support', signal);

    // ΠΡΩΤΑ Η ΓΡΑΜΜΗ, ΜΕ ΤΟ ΑΚΡΙΒΕΣ ΣΩΜΑ ΠΟΥ ΘΑ ΣΤΑΛΕΙ. Αν δεν γραφτεί, 5xx: ο
    // πάροχος ξαναστέλνει το γεγονός και το μήνυμα δεν χάνεται σιωπηλά.
    const { error: inboxError } = await db.from('support_inbox').upsert({
      provider_id: event.emailId, from_email: sender, subject: event.subject,
      kind: disposition.kind, plan_rank: priority.rank,
      priority_claimed: priority.claimed, sender_verified: false,
      forward_subject: forwardSubject(event.subject, priority), reply_to: event.from,
      forward_state: disposition.forward ? 'pending' : 'skipped',
      forward_error: disposition.skipReason,
    }, { onConflict: 'provider_id', ignoreDuplicates: true });
    if (inboxError) {
      log('η καταγραφή στο support_inbox απέτυχε:', codeOf(inboxError));
      void reportRoute('api/inbound', 'support inbox write failed', { status: 500, code: codeOf(inboxError) });
      return NextResponse.json({ error: 'write_failed' }, { status: 500 });
    }

    // ΟΙ ΚΕΦΑΛΙΔΕΣ, ΜΕ ΓΡΑΜΜΗ ΗΔΗ ΓΡΑΜΜΕΝΗ. Ως 3″· αν δεν έρθουν, κρίνει μόνο ο
    // αποστολέας: η αποτυχία προωθεί, δεν κρύβει αίτημα ανθρώπου.
    if (!signal) {
      const fetched = await fetchBody(event.emailId, process.env[KEY_ENV], fetch, SUPPORT_HEADERS_TIMEOUT_MS);
      if (fetched.ok) {
        signal = automatedSignal({ from: event.from, headers: fetched.body.headers ?? null });
        disposition = supportDisposition(kind ?? 'support', signal);
      } else {
        log('οι κεφαλίδες δεν ήρθαν, κρίνει μόνο ο αποστολέας:', fetched.reason);
      }
      if (!disposition.forward) {
        // Μόνο γραμμή που ακόμη περιμένει και δεν τη δέσμευσε το cron.
        const { error: skipError } = await db.from('support_inbox')
          .update({ forward_state: 'skipped', forward_error: disposition.skipReason })
          .eq('provider_id', event.emailId).eq('forward_state', 'pending').is('forward_claimed_at', null);
        if (skipError) {
          // Η γραμμή μένει pending και θα την προωθήσει το cron: λάθος προς τον άνθρωπο.
          log('η σημείωση του αυτόματου μηνύματος απέτυχε:', codeOf(skipError));
          void reportRoute('api/inbound', 'support skip mark failed', { status: 200, code: codeOf(skipError) });
        }
      }
    }
    if (signal) log(`αυτόματο μήνυμα (${signal}): ${disposition.forward ? 'προωθείται' : 'χωρίς προώθηση'}, χωρίς απάντηση`);

    // ΜΙΑ ΠΡΟΣΠΑΘΕΙΑ ΤΩΡΑ, ΑΝ Η ΓΡΑΜΜΗ ΕΙΝΑΙ ΔΙΚΗ ΜΑΣ. Ο,τι δεν φύγει το
    // ξαναπιάνει το cron (app/api/support/forward) κάθε 10 λεπτά, ως 7 ημέρες.
    if (disposition.forward) {
      const { data: claimed, error: claimError } = await db.rpc('support_forward_claim', { p_limit: 1, p_provider_id: event.emailId });
      if (claimError) {
        log('η δέσμευση της προώθησης απέτυχε:', codeOf(claimError));
        void reportRoute('api/inbound', 'support forward claim failed', { status: 500, code: codeOf(claimError) });
        return NextResponse.json({ error: 'write_failed' }, { status: 500 });
      }
      const rows = (claimed ?? []) as ClaimedRow[];
      if (rows.length) {
        try {
          const { state, result } = await forwardOne(rows[0], forwardDeps(db));
          if (!result.ok) {
            log('η προώθηση δεν έγινε τώρα:', result.code);
            if (result.kind !== 'retry' || state === 'failed') {
              void reportRoute('api/inbound', `support forward ${state === 'failed' ? 'failed' : result.kind}`, { status: 200, code: result.code });
            }
          }
        } catch {
          log('η σημείωση της προώθησης απέτυχε');
          void reportRoute('api/inbound', 'support forward settle failed', { status: 500 });
          return NextResponse.json({ error: 'write_failed' }, { status: 500 });
        }
      }
    }
    if (priority.claimed) log(`πιθανή προτεραιότητα, μη επαληθευμένη (${priority.plan})`);
    if (!disposition.ack) return NextResponse.json({ ok: true, stored: true, automated: true, skipped: !disposition.forward });

    // Δημόσια διεύθυνσή μας (το `kind` είναι εδώ βέβαιο): αυτόματη επιβεβαίωση,
    // που φεύγει ΑΠΟ την ίδια διεύθυνση που γράφτηκε (support/privacy/security).
    const outcome = await handleReplyAck(db, event.from, process.env[KEY_ENV], { kind, lang: ackLangOf(event.subject) });
    for (const line of outcome.logs) log(line);
    return NextResponse.json(outcome.body, { status: outcome.status });
  }

  const { row: box, error: boxError } = await inbound.mailboxOfToken(db, token);
  if (boxError) {
    log('η αναζήτηση της διεύθυνσης απέτυχε:', boxError.message);
    void reportRoute('api/inbound', 'mailbox lookup failed', { status: 500, code: codeOf(boxError) });
    return NextResponse.json({ error: 'read_failed' }, { status: 500 });
  }
  if (!box || !box.active) {
    // Κουπόνι που δεν υπάρχει ή που περιστράφηκε. Η σιωπή είναι σκόπιμη: μια
    // διαφορετική απάντηση θα έλεγε σε άγνωστο ποια κουπόνια είναι ζωντανά.
    log('διεύθυνση που δεν παραλαμβάνει');
    return NextResponse.json({ ok: true, stored: false });
  }

  const body = await fetchBody(event.emailId, process.env[KEY_ENV]);
  if (!body.ok) {
    // 502 ΚΑΙ ΟΧΙ 200: χωρίς κείμενο δεν υπάρχει πρόταση δαπάνης. Ο πάροχος
    // ξαναδοκιμάζει και η αποτυχία φαίνεται στον πίνακά του.
    log('το σώμα δεν ήρθε:', body.reason);
    // Ούτε αποστολέας, ούτε θέμα, ούτε ο λόγος: μόνο το γεγονός.
    void reportRoute('api/inbound', 'body unavailable', { status: 502 });
    return NextResponse.json({ error: 'body_unavailable' }, { status: 502 });
  }

  // ── ΣΥΝΗΜΜΕΝΑ PDF: ΖΗΤΙΟΥΝΤΑΙ ΟΠΩΣ ΤΟ ΣΩΜΑ, ΔΕΝ ΚΡΑΤΙΟΥΝΤΑΙ ───────────────
  // Ως 5 MB, ως τρία (lib/inbound/attachments.ts). Τα bytes μένουν μόνο στη
  // μνήμη αυτού του αιτήματος. Αποτυχία λήψης δεν ρίχνει το μήνυμα: μένει το σώμα.
  const pdfBytes: Uint8Array[] = [];
  for (const att of pdfCandidates(event.files)) {
    const got = await fetchAttachment(event.emailId, att, process.env[KEY_ENV]);
    if (got.ok) pdfBytes.push(got.bytes); else log('το συνημμένο δεν ήρθε:', got.reason);
  }
  const pdf = readPdfAttachments(pdfBytes);
  pdfBytes.length = 0;

  if (pdf.myaade) {
    // Ε9 Ή ΠΡΑΞΗ ΕΝΦΙΑ: ΣΤΟΙΧΕΙΟ ΤΩΝ ΕΙΣΕΡΧΟΜΕΝΩΝ, ΟΧΙ ΔΑΠΑΝΗ. Ανοίγει τη
    // μαζική εισαγωγή, που κάνει τους δικούς της ελέγχους στο αρχείο.
    const { error: docError } = await inbound.record(db, {
      userId: box.user_id, providerId: event.emailId, from: event.from, subject: event.subject,
      vendor: 'myAADE', amount: null, dueDate: null, issueDate: null,
      category: MYAADE_INBOX_CATEGORY[pdf.myaade], expenseGroup: null, attachments: event.attachments, issuerAfm: null,
    });
    if (docError && !inbound.isDuplicate(docError)) {
      log('η εγγραφή του εγγράφου myAADE απέτυχε:', docError.message);
      void reportRoute('api/inbound', 'write failed', { status: 502, code: codeOf(docError) });
      return NextResponse.json({ error: 'write_failed' }, { status: 502 });
    }
    log(`έγγραφο myAADE από συνημμένο: ${pdf.myaade}`);
    return NextResponse.json({ ok: true, stored: !docError });
  }

  // Σώμα ΚΑΙ κείμενο των PDF στον ίδιο αναγνώστη: πολλοί πάροχοι γράφουν το
  // ποσό μόνο στο συνημμένο.
  const mailText = bodyOf({ from: event.from, subject: event.subject, text: body.body.text, html: body.body.html });
  const parsed = parseInbound({
    from: event.from, subject: event.subject,
    text: pdf.text ? `${mailText}\n\n${pdf.text}` : mailText, html: null,
  });
  if (pdf.read) log(`διαβάστηκαν ${pdf.read} συνημμένα PDF`);

  // Ο ΚΑΝΟΝΑΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΝΙΚΑ ΤΗΝ ΤΑΞΙΝΟΜΙΑ. Οποιος διόρθωσε μία φορά την
  // κατηγορία αυτού του παρόχου δεν τη διορθώνει ξανά: το λεξικό είναι καλό και
  // δεν μπορεί να ξέρει ότι ο «Ζαχαρόπουλος» είναι υδραυλικός.
  //
  // Η ΑΠΟΤΥΧΙΑ ΤΗΣ ΑΝΑΓΝΩΣΗΣ ΔΕΝ ΡΙΧΝΕΙ ΤΟ ΜΗΝΥΜΑ. Χωρίς κανόνες μένει η
  // πρόταση της ταξινομίας, που είναι ό,τι ίσχυε ούτως ή άλλως πριν.
  const { rows: hints, error: hintError } = await hintStore.forUser(db, box.user_id);
  if (hintError) log('οι κανόνες κατηγοριών δεν διαβάστηκαν:', hintError.message);
  const chosen = categoryWithHints(hintStore.asHints(hints), parsed.vendor, parsed.category);
  // ΟΜΑΔΑ ΚΑΙ ΕΚΠΕΣΙΜΟΤΗΤΑ ΑΚΟΛΟΥΘΟΥΝ ΤΗΝ ΚΑΤΗΓΟΡΙΑ, ΠΑΝΤΑ. Μια κατηγορία που
  // αλλάζει χωρίς την ομάδα της δίνει δαπάνη που φαίνεται εκπεστέα σε μία οθόνη
  // και μη εκπεστέα στην άλλη.
  const learnedCls = chosen.learned ? classifyExpense(chosen.category) : null;

  // ── Γ1: ΕΠΑΛΗΘΕΥΜΕΝΟΣ ΠΑΡΟΧΟΣ ΜΕ ΕΝΑ ΕΙΔΟΣ ΜΠΑΙΝΕΙ ΜΟΝΟΣ ΤΟΥ ──────────────────
  // Ο κανόνας ζει στο lib/inbound/autoFile.ts. Οποια ανάγνωση αποτύχει, το
  // μήνυμα πάει για έλεγχο όπως πριν: η αποτυχία δεν χαλαρώνει τίποτα.
  const { rows: verified, error: verifiedError } = await verifications.verifiedSet(db);
  if (verifiedError) log('οι επαληθευμένοι πάροχοι δεν διαβάστηκαν:', verifiedError.message);
  const { rows: props, error: propsError } = await properties.listWithError<{ id: string; power_supply_no: string | null }>(db, box.user_id, { columns: 'id,power_supply_no' });
  if (propsError) log('τα ακίνητα δεν διαβάστηκαν:', propsError.message);
  const registry = registryWith(verified);
  const date = parsed.dueDate ?? parsed.issueDate;
  // Το ΑΦΜ του ΜΟΝΟΥ παρόχου του μητρώου στο μήνυμα· με κανέναν ή πολλούς, κανένα.
  const issuers = [...new Set(parsed.afms.map(a => registry(a)?.afm).filter((a): a is string => !!a))];
  const issuerAfm = issuers.length === 1 ? issuers[0] : null;
  const { rows: before, error: beforeError } = issuerAfm ? await inbound.issuerFiled(db, box.user_id, issuerAfm) : { rows: [], error: null };
  if (beforeError) log('το ιστορικό του παρόχου δεν διαβάστηκε:', beforeError.message);
  const byHand = before.filter(r => !r.auto_filed && r.amount !== null).map(r => Number(r.amount));
  const decision = inboundDecision({
    afms: parsed.afms, amount: parsed.amount, date,
    propertyIds: propsError ? [] : props.map(p => p.id),
    learnedSlug: learnedCls ? resolveCategory(learnedCls.category) : null,
    parsedSlug: resolveCategory(parsed.category),
    history: beforeError || !byHand.length ? null : { n: byHand.length, avg: byHand.reduce((a, b) => a + b, 0) / byHand.length },
    supplyPropertyId: propsError ? null : propertyForSupply(parsed.supplyNo, props),
    duplicate: before.some(r => r.amount !== null && Math.abs(Number(r.amount) - (parsed.amount ?? -1)) < 0.005 && (r.due_date ?? r.issue_date) === date),
  }, registry);
  const known = decision.slug ? BY_SLUG[decision.slug] : null;
  // ΟΜΑΔΑ ΚΑΙ ΕΚΠΕΣΙΜΟΤΗΤΑ ΑΚΟΛΟΥΘΟΥΝ ΤΗΝ ΚΑΤΗΓΟΡΙΑ, ΠΑΝΤΑ.
  const cls = known ? { category: known.label, group: groupForCategory(known) } : learnedCls ?? parsed;

  const { id: messageId, error } = await inbound.record(db, {
    userId: box.user_id,
    providerId: event.emailId,
    from: event.from,
    subject: event.subject,
    vendor: parsed.vendor,
    amount: parsed.amount,
    dueDate: parsed.dueDate,
    issueDate: parsed.issueDate,
    category: cls.category,
    expenseGroup: cls.group,
    attachments: event.attachments,
    issuerAfm,
  });

  if (error) {
    // ΤΟ ΔΙΠΛΟ ΔΕΝ ΕΙΝΑΙ ΑΠΟΤΥΧΙΑ. Το ίδιο μήνυμα ξαναήρθε· η πρόταση υπάρχει
    // ήδη και ο πάροχος δεν έχει τίποτα να ξανακάνει.
    if (inbound.isDuplicate(error)) {
      log('το ίδιο μήνυμα ξαναήρθε, η πρόταση υπάρχει');
      return NextResponse.json({ ok: true, stored: false });
    }
    log('η εγγραφή του εισερχομένου απέτυχε:', error.message);
    void reportRoute('api/inbound', 'write failed', { status: 502, code: codeOf(error) });
    return NextResponse.json({ error: 'write_failed' }, { status: 502 });
  }

  if (decision.auto && decision.propertyId && messageId && parsed.amount !== null) {
    const filed = await inbound.fileAsExpense(db, messageId, {
      propertyId: decision.propertyId, userId: box.user_id,
      description: expenseTitle(parsed.vendor, event.subject || '', cls.category),
      amount: parsed.amount, date: (parsed.dueDate ?? parsed.issueDate)!,
      category: cls.category, expenseGroup: cls.group, vendor: parsed.vendor, auto: true,
    });
    // Η ΑΠΟΤΥΧΙΑ ΑΦΗΝΕΙ ΤΟ ΜΗΝΥΜΑ ΓΙΑ ΕΛΕΓΧΟ, ΚΑΘΑΡΑ. Αν η δαπάνη γράφτηκε αλλά
    // το σημάδι όχι, η δαπάνη σβήνει: αλλιώς ο χρήστης θα έβλεπε εκκρεμή
    // πρόταση δίπλα σε ζωντανή δαπάνη και θα την καταχωρούσε δεύτερη φορά.
    if (filed.orphaned && filed.expenseId) {
      const { error: undoError } = await expenses.remove(db, filed.expenseId);
      if (undoError) log('η μισή αυτόματη δαπάνη δεν σβήστηκε');
    }
    if (filed.error) {
      log(filed.orphaned ? 'η αυτόματη δαπάνη γράφτηκε, το σημάδι όχι' : 'η αυτόματη καταχώρηση δεν έγινε, μένει για έλεγχο');
      void reportRoute('api/inbound', filed.orphaned ? 'auto file orphaned' : 'auto file failed', { status: 200, code: codeOf(filed.error) });
    } else {
      log(`αυτόματη καταχώρηση: ${cls.category}`);
      return NextResponse.json({ ok: true, stored: true, filed: true });
    }
  }

  log(`νέα πρόταση δαπάνης: ${cls.category}${chosen.learned ? ' (κανόνας του ιδιοκτήτη)' : ''}${parsed.amount === null ? ', χωρίς ποσό' : ''}${parsed.missing.length ? `, λείπουν ${parsed.missing.join(' και ')}` : ''}`);
  return NextResponse.json({ ok: true, stored: true });
}
