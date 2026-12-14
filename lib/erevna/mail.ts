// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ EMAIL ΜΕ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΗΣ ΔΟΚΙΜΗΣ (έρευνα ιδιοκτητών)
// ─────────────────────────────────────────────────────────────────────────
// Συναλλακτικό, όχι ενημερωτικό: φεύγει μία φορά, επειδή ο ίδιος έγραψε το
// email του για να πάρει τον σύνδεσμο. Δεν μπαίνει σε λίστα και δεν έχει
// απεγγραφή, γιατί δεν υπάρχει δεύτερο μήνυμα.
//
// Τα λόγια για τη δοκιμή έρχονται από το billingWords (`SURVEY_TRIAL_WORDS`),
// όπως κάθε φράση για τη δοκιμή. Ιδιο κέλυφος με την επιβεβαίωση παραλαβής
// (lib/email/ack.ts): πίνακας, χρώματα inline, πλάτος 600.
// ═══════════════════════════════════════════════════════════════════════════
import { IDENTITY } from '@/lib/legal/identity';
import { siteUrl } from '@/lib/core/site';
import { SURVEY_TRIAL_WORDS as W } from '@/lib/legal/billingWords';
import { SEND_URL } from '@/lib/inbound/sendAck';
import { EMAIL_LIGHT as C, EMAIL_BRAND_INK } from '@/supabase/functions/_shared/emailPalette';

const esc = (v: string): string =>
  String(v ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const WORDMARK = siteUrl('/brand/properwise-logotypo-skouro.png');

/** Θέμα, απλό κείμενο και HTML του email. */
export function surveyMail(link: string): { subject: string; text: string; html: string } {
  const subject = W.mailSubject;
  const text = `${W.mailLead}\n\n${link}\n\n${W.once}\n\nΗ ομάδα του PROPERWISE\n${IDENTITY.supportEmail}`;
  const p = (s: string) => `<p style="margin:0 0 16px;font-size:15px;color:${C.text};line-height:25px;">${s}</p>`;
  const html = `<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.canvas};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${C.canvas};">
<tr><td align="center" style="padding:24px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;max-width:600px;background:${C.page};border:1px solid ${C.rule};border-radius:12px;overflow:hidden;">
<tr><td style="padding:24px 32px;border-bottom:1px solid ${C.rule};">
<a href="${esc(siteUrl(''))}" style="text-decoration:none;color:${EMAIL_BRAND_INK};font-size:20px;font-weight:700;letter-spacing:0.14em;"><img src="${WORDMARK}" alt="PROPERWISE" height="26" style="display:block;border:0;height:26px;"></a>
</td></tr>
<tr><td style="padding:32px 32px 28px;">
${p(esc(W.mailLead))}
<p style="margin:8px 0 20px;"><a href="${esc(link)}" style="display:inline-block;background:${C.accent};color:${C.onAccent};font-size:15px;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:10px;">${esc(W.cta)}</a></p>
${p(esc(W.once))}
<p style="margin:24px 0 0;font-size:15px;color:${C.text};line-height:25px;">Η ομάδα του PROPERWISE</p>
</td></tr>
<tr><td style="padding:18px 32px 24px;border-top:1px solid ${C.rule};">
<p style="margin:0;font-size:12px;color:${C.mute};line-height:18px;">Το λαμβάνεις επειδή έγραψες το email σου στην έρευνα ιδιοκτητών. Δεν θα σου ξαναστείλουμε άλλο.</p>
<p style="margin:8px 0 0;font-size:12px;color:${C.mute};line-height:18px;"><a href="mailto:${esc(IDENTITY.supportEmail)}" style="color:${C.accent};text-decoration:none;">${esc(IDENTITY.supportEmail)}</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  return { subject, text, html };
}

export interface SurveyMailInput {
  to: string;
  link: string;
  apiKey: string | undefined;
  /** Κλειδί επανάληψης στον πάροχο: το ίδιο αίτημα δεν στέλνει δεύτερο email. */
  key?: string;
}

/**
 * Στέλνει το email. Δεν πετά ποτέ: ο σύνδεσμος φαίνεται ήδη στην οθόνη, οπότε
 * ένα email που δεν έφυγε δεν είναι αποτυχία της έρευνας.
 */
export async function sendSurveyMail(input: SurveyMailInput, fetcher: typeof fetch = fetch): Promise<{ ok: boolean }> {
  const apiKey = (input.apiKey || '').trim();
  if (!apiKey || !input.to) return { ok: false };
  const { subject, text, html } = surveyMail(input.link);
  try {
    const res = await fetcher(SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(input.key ? { 'Idempotency-Key': input.key } : {}),
      },
      body: JSON.stringify({ from: `PROPERWISE <${IDENTITY.supportEmail}>`, to: [input.to], subject, text, html }),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
