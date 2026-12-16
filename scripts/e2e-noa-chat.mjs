#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΑ ΣΕ ΟΛΗ ΤΗΝ ΟΘΟΝΗ: ΚΕΝΗ ΣΥΝΟΜΙΛΙΑ ΚΑΙ ΣΥΝΟΜΙΛΙΑ ΜΕ ΠΗΓΕΣ (16/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης: «να ανοίγει full screen, minimal όπως το ChatGPT ή το Claude,
// με πηγές». Ο σαρωτής ανοίγει τη Νόα πάνω από την Επισκόπηση του πάγκου
// (`?noa=1`), στα 320, 390 και 1440 και ελέγχει:
//
//   · ΔΙΑΤΑΞΗ: το πάνελ πιάνει όλο το παράθυρο· στην επιφάνεια εργασίας η στήλη
//     ανάγνωσης είναι ως 760 και κεντραρισμένη· καμία οριζόντια κύλιση· το πεδίο
//     γραφής είναι μέσα στην οθόνη, στο κάτω μέρος.
//   · ΕΤΙΚΕΤΕΣ: το πεδίο λέει «Γράψε μια ερώτηση»· κάθε κουμπί έχει όνομα· οι
//     πηγές είναι αριθμημένες από το 1 και ο νόμος ανοίγει https σε νέα καρτέλα.
//   · ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ: παράθυρο με aria-modal, η εστίαση μένει μέσα με Tab, το
//     Escape κλείνει, το ιστορικό ανακοινώνει τα νέα μηνύματα (aria-live).
//   · Η ΣΦΑΙΡΑ: μεγάλη στην κενή συνομιλία, μικρή στην κεφαλίδα.
//
// Η συνομιλία-δείγμα μπαίνει στο ιστορικό της συσκευής (pa_hist_p1) πριν από
// την πρώτη απόδοση, όπως θα την έβρισκε ο χρήστης που ξαναγυρίζει.
//
//   node scripts/perf-bench/build-mobile.mjs && node scripts/e2e-noa-chat.mjs
//   NOA_SHOTS=φάκελος  → και στιγμιότυπα κάθε κατάστασης
// ═══════════════════════════════════════════════════════════════════════════
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromePath } from './lib/chrome.mjs'
import { benchUrl } from './lib/paths.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')

const WIDTHS = [320, 390, 1440]
const COLUMN_MAX = 760
const MODE = process.env.BENCH_MODE || 'dark'
const SHOTS = process.env.NOA_SHOTS || ''
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

// Η συνομιλία-δείγμα: ερώτηση, απάντηση με λίστα, έντονα, πίνακα και τρεις
// πηγές (νόμος με σύνδεσμο, εγγραφή με φύλλο, ημερολόγιο).
// Τα ποσά της συνομιλίας-δείγμα είναι επινοημένα για τον πάγκο (όχι φόρος ή
// συντελεστής): δύο ακίνητα, ενοίκια, δαπάνες και καθαρά, με το σύνολο.
const SAMPLE = [
  { role: 'user', text: 'Ποιο ακίνητο μου αφήνει περισσότερα φέτος;' },
  {
    role: 'assistant',
    text: 'Το Κουκάκι σου αφήνει περισσότερα φέτος: **6.229,50€** καθαρά, έναντι 5.700,00€ για το Παγκράτι.\n\n'
      + '| Ακίνητο | Ενοίκια | Δαπάνες | Καθαρά |\n|---|---|---|---|\n'
      + '| Κουκάκι | 7.440,00€ | 1.210,50€ | 6.229,50€ |\n'
      + '| Παγκράτι | 6.000,00€ | 300,00€ | 5.700,00€ |\n'
      + '| Σύνολο | 13.440,00€ | 1.510,50€ | 11.929,50€ |\n\n'
      + 'Επόμενο βήμα: άνοιξε τη Σύγκριση για να δεις και τον φόρο ανά ακίνητο.',
    sources: [
      { id: 'renttax:2026', kind: 'record', label: 'Ενοίκια 2026', title: 'Εισόδημα από ενοίκια 2026', fields: [{ label: 'Ακίνητα', value: '2' }], open: { tab: 'accounting', label: 'Άνοιγμα στη Λογιστική' } },
      { id: 'law:rental-brackets', kind: 'law', label: 'Κλίμακα φόρου ενοικίων', title: 'Κλίμακα φόρου εισοδήματος από ακίνητα', href: 'https://www.aade.gr/polites/eisodima' },
      { id: 'deadlines:a:b', kind: 'record', label: 'Φορολογικό ημερολόγιο' },
    ],
  },
]


let pass = 0, fail = 0
const ok = (n, c, d = '') => { if (c) pass++; else { fail++; console.error(`✗ ${n}${d ? `  (${d})` : ''}`) } }

const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] })
try {
  for (const width of WIDTHS) {
    for (const state of ['empty', 'chat']) {
      const tag = `${state}@${width}/${MODE}`
      const page = await browser.newPage({ viewport: { width, height: width < 700 ? 760 : 900 } })
      await page.addInitScript((hist) => {
        try { localStorage.clear(); if (hist) localStorage.setItem('pa_hist_p1', hist) } catch { /* ιδιωτικό παράθυρο */ }
      }, state === 'chat' ? JSON.stringify(SAMPLE) : '')
      await page.goto(`${benchUrl('overview')}&noa=1`)
      await page.waitForTimeout(500)
      // Το άνοιγμα όπως από κάθε σημείο της εφαρμογής (useAssistant: `pos:ask`).
      const opener = await page.evaluate(() => { const b = document.createElement('button'); b.id = 'noa-opener'; b.textContent = 'Νόα'; document.body.appendChild(b); b.focus(); return document.activeElement?.id })
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('pos:ask', { detail: {} })))
      await page.waitForSelector('.pa-panel', { timeout: 5000 })
      await page.waitForTimeout(700)
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `noa-${state}-${width}-${MODE}.png`) })

      const m = await page.evaluate((COLUMN_MAX) => {
        const p = document.querySelector('.pa-panel')
        const r = p.getBoundingClientRect()
        const log = document.querySelector('.pa-panel [role="log"]')
        const input = document.querySelector('.pa-panel input:not([type="file"])')
        const ir = input?.getBoundingClientRect()
        const text = document.querySelector('.pa-answer-text') || document.querySelector('.pa-hello-text')
        const tr = text?.getBoundingClientRect()
        const unnamed = [...p.querySelectorAll('button, a')].filter(b => b.offsetParent && !(b.getAttribute('aria-label') || b.textContent.trim()))
        const cites = [...p.querySelectorAll('.pa-src-n')].map(n => n.textContent)
        const law = p.querySelector('a.pa-src[data-kind="law"]')
        const tds = [...p.querySelectorAll('.pa-md-table tbody td')]
        const tableOk = tds.every(td => getComputedStyle(td).textAlign === 'right' && getComputedStyle(td).whiteSpace === 'nowrap')
        const tbl = p.querySelector('.pa-md-table')
        const tableFits = !tbl || tbl.getBoundingClientRect().right <= p.getBoundingClientRect().right
        const totalBold = [...p.querySelectorAll('.pa-md-table tr[data-total] td')].every(td => Number(getComputedStyle(td).fontWeight) >= 600)
        const x = p.querySelector('.pa-head button[aria-label="Κλείσιμο"]')?.getBoundingClientRect()
        return {
          vw: innerWidth, vh: innerHeight, left: r.left, top: r.top, w: r.width, h: r.height,
          modal: p.getAttribute('aria-modal'), live: log?.getAttribute('aria-live'),
          scrollX: document.documentElement.scrollWidth - innerWidth,
          over: [...p.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0 && !e.closest('.pa-md-table, .noa-orb') && !e.querySelector(':scope > .noa-orb')).length,
          placeholder: input?.getAttribute('placeholder'), inBottom: ir ? ir.bottom <= innerHeight && ir.top > innerHeight * 0.6 : false,
          textW: tr?.width ?? 0, textL: tr?.left ?? 0,
          unnamed: unnamed.length, cites, lawHref: law?.getAttribute('href') || '', lawTarget: law?.getAttribute('target') || '',
          orb: p.querySelectorAll('.noa-orb').length, hero: p.querySelectorAll('.pa-hero-orb .noa-orb').length, maxCol: COLUMN_MAX,
          closeW: x?.width ?? 0, closeH: x?.height ?? 0, tableOk, tableFits, totalBold, tds: tds.length,
          hMd: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--h-md')) || 0,
        }
      }, COLUMN_MAX)
      ok(`${tag}: όλο το παράθυρο`, Math.abs(m.left) < 1 && Math.abs(m.top) < 1 && Math.abs(m.w - m.vw) < 1 && Math.abs(m.h - m.vh) < 1, `${m.left},${m.top} ${m.w}×${m.h}`)
      ok(`${tag}: παράθυρο με aria-modal`, m.modal === 'true')
      ok(`${tag}: το ιστορικό ανακοινώνει (aria-live)`, m.live === 'polite')
      ok(`${tag}: καμία οριζόντια κύλιση`, m.scrollX <= 0 && m.over === 0, `${m.scrollX} / ${m.over}`)
      ok(`${tag}: «Γράψε μια ερώτηση»`, m.placeholder === 'Γράψε μια ερώτηση', String(m.placeholder))
      ok(`${tag}: το πεδίο στο κάτω μέρος`, m.inBottom)
      ok(`${tag}: κάθε κουμπί έχει όνομα`, m.unnamed === 0, String(m.unnamed))
      // Το μέγεθος του token --h-md: 36 με ποντίκι, 44 σε αφή (globals.css)· το 44
      // στην αφή το ελέγχει το scripts/e2e-touch.mjs με αληθινά αγγίγματα.
      ok(`${tag}: κλείσιμο στην κεφαλίδα, στο μέγεθος των χειριστηρίων`, m.closeW >= m.hMd && m.closeH >= m.hMd && m.hMd >= 36, `${m.closeW}×${m.closeH} / ${m.hMd}`)
      // Η σφαίρα μένει (απόφαση ιδιοκτήτη 16/12/2026): μεγάλη στην κενή συνομιλία, μικρή στην κεφαλίδα.
      ok(`${tag}: η σφαίρα της Νόας`, state === 'empty' ? m.hero === 1 : m.orb >= 1, `${m.orb}/${m.hero}`)
      if (width >= 1024) {
        ok(`${tag}: στήλη ανάγνωσης ως ${COLUMN_MAX}`, m.textW > 0 && m.textW <= COLUMN_MAX + 1, String(m.textW))
        ok(`${tag}: στήλη στο κέντρο`, Math.abs((m.textL + m.textW / 2) - m.vw / 2) < 40 || state === 'empty', `${m.textL}+${m.textW}`)
      }
      if (state === 'chat') {
        ok(`${tag}: ποσά δεξιά χωρίς σπάσιμο`, m.tds > 0 && m.tableOk, String(m.tds))
        ok(`${tag}: ο πίνακας χωράει στη στήλη`, m.tableFits)
        ok(`${tag}: η γραμμή του συνόλου έντονη`, m.totalBold)
        ok(`${tag}: πηγές αριθμημένες 1, 2, 3`, m.cites.join(',') === '1,2,3', m.cites.join(','))
        ok(`${tag}: ο νόμος ανοίγει https σε νέα καρτέλα`, m.lawHref.startsWith('https://') && m.lawTarget === '_blank')
      }

      // Η εστίαση μένει μέσα: 30 Tab δεν βγαίνουν από το παράθυρο.
      let out = 0
      for (let k = 0; k < 30; k++) {
        await page.keyboard.press('Tab')
        if (!(await page.evaluate(() => !!document.activeElement?.closest('.pa-panel')))) out++
      }
      ok(`${tag}: η εστίαση μένει μέσα στη Νόα`, out === 0, `${out} φορές έξω`)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(500)
      ok(`${tag}: το Escape κλείνει`, !(await page.$('.pa-panel')))
      ok(`${tag}: η εστίαση γυρίζει εκεί που ήταν`, opener === 'noa-opener' && (await page.evaluate(() => document.activeElement?.id)) === 'noa-opener')
      await page.close()
    }
  }
} finally {
  await browser.close()
}
console.log(fail === 0 ? `✓ e2e-noa-chat (${MODE}): ${pass} έλεγχοι πέρασαν` : `✗ e2e-noa-chat (${MODE}): ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
