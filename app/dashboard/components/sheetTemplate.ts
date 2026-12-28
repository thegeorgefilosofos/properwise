// ΧΩΡΙΣ 'use client': καθαρή συνάρτηση, φορτώνεται μόνο όταν πατηθεί το «Κατέβασε πρότυπο».
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΡΟΤΥΠΟ ΤΗΣ ΕΙΣΑΓΩΓΗΣ: ΕΝΑ ΦΥΛΛΟ ΠΟΥ ΣΥΜΠΛΗΡΩΝΕΤΑΙ ΚΑΙ ΕΝΑ ΠΟΥ ΕΞΗΓΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Κατέβαινε ένα φύλλο με δώδεκα επικεφαλίδες και τίποτα άλλο: ούτε πλαίσιο ούτε μορφή
// κελιού. Το ΑΦΜ που αρχίζει με μηδέν έχανε το μηδέν και η ημερομηνία έπαιρνε ό,τι μορφή
// είχε ο υπολογιστής. Εδώ κάθε στήλη έχει τη μορφή της πριν γραφτεί το πρώτο κελί.
//
// ΤΟ ΠΡΩΤΟ ΦΥΛΛΟ ΔΕΝ ΕΧΕΙ ΠΑΡΑΔΕΙΓΜΑ ΟΥΤΕ ΣΗΜΕΙΩΣΗ ΜΕΣΑ ΣΤΟΝ ΠΙΝΑΚΑ. Η εισαγωγή διαβάζει
// ό,τι βρει εκεί: μια γραμμή παραδείγματος που ξεχάστηκε θα γινόταν ακίνητο. Οι εξηγήσεις
// ζουν στο δεύτερο φύλλο, που η εισαγωγή δεν το ανοίγει.
// ═══════════════════════════════════════════════════════════════════════════
import { XLSX, setCell, bannerRow, sheetFinish, printTitles, downloadWorkbook, type CellRule } from './xlsxStyle';
import { FMT, MARGINS, ROW, S } from './sheetFormat';
import { ATAK_DIGITS } from '@/lib/property/atak';
import { BULK_MAX } from '@/lib/myaade/review';

type TemplateField = 'name' | 'address' | 'number' | 'area' | 'region' | 'postcode' | 'floor' | 'sqm' | 'use' | 'atak' | 'tenant' | 'afm' | 'phone' | 'email' | 'rent' | 'deposit' | 'dueDay' | 'start' | 'end';

export interface TemplateColumn { field: TemplateField; header: string; hint: string; example: string; error?: string }
export interface TemplateWords {
  file: string; sheet: string; title: string; sub: string;
  groups: readonly { title: string; columns: readonly TemplateColumn[] }[];
  uses: readonly string[]; floors: readonly string[]; regions: readonly string[];
  /** Το κρυφό φύλλο με τους νομούς: μια λίστα μέσα στον κανόνα χωρά 255 χαρακτήρες. */
  lists: string;
  titles: { check: string; fixed: string; fixedHint: string };
  guide: { sheet: string; title: string; sub: string; head: readonly [string, string, string] };
}

/** Μορφή, στοίχιση και πλάτος ανά στήλη. Το «@» κρατά το μηδενικό του ΑΦΜ και το + του τηλεφώνου. */
const LOOK: Record<TemplateField, { wch: number; at: 'left' | 'center'; z: string }> = {
  name: { wch: 22, at: 'left', z: '@' }, address: { wch: 26, at: 'left', z: '@' },
  number: { wch: 10, at: 'center', z: '@' }, area: { wch: 20, at: 'center', z: '@' }, region: { wch: 18, at: 'center', z: '@' }, postcode: { wch: 9, at: 'center', z: '@' }, atak: { wch: 15, at: 'center', z: '@' }, dueDay: { wch: 11, at: 'center', z: '0' },
  floor: { wch: 21, at: 'center', z: '@' }, sqm: { wch: 14, at: 'center', z: FMT.dec2 }, use: { wch: 16, at: 'center', z: '@' },
  tenant: { wch: 28, at: 'left', z: '@' }, afm: { wch: 14, at: 'center', z: '@' }, phone: { wch: 16, at: 'center', z: '@' }, email: { wch: 30, at: 'left', z: '@' },
  rent: { wch: 16, at: 'center', z: FMT.eur }, deposit: { wch: 16, at: 'center', z: FMT.eur },
  start: { wch: 14, at: 'center', z: FMT.date }, end: { wch: 14, at: 'center', z: FMT.date },
};

/** Τίτλος, υπότιτλος, κενό, ομάδες, επικεφαλίδες: τα στοιχεία αρχίζουν στην έκτη γραμμή. */
const BAND = 3, HEAD = 4, FIRST = 5;
const BAND_FILL = { fgColor: { rgb: 'D9DEE5' } };
const EDGE = { style: 'medium', color: { rgb: '9CA3AF' } };

export function templateWorkbook(w: TemplateWords): XLSX.WorkBook {
  const cols = w.groups.flatMap(g => g.columns);
  const last = FIRST + BULK_MAX - 1;
  const ws = XLSX.utils.aoa_to_sheet([[w.title], [w.sub], [], [], cols.map(c => c.header)]);
  ws['!cols'] = cols.map(c => ({ wch: LOOK[c.field].wch }));
  ws['!rows'] = [];
  ws['!merges'] = [];
  ws['!margins'] = { ...MARGINS };
  bannerRow(ws, 0, cols.length, S.title);
  bannerRow(ws, 1, cols.length, S.sub);
  ws['!rows'][1] = { hpt: ROW.sub };
  ws['!rows'][2] = { hpt: 8 };
  ws['!rows'][BAND] = { hpt: 22 };
  ws['!rows'][HEAD] = { hpt: ROW.head };

  const starts = new Set<number>();
  let from = 0;
  for (const g of w.groups) {
    starts.add(from);
    const end = from + g.columns.length - 1;
    ws['!merges'].push({ s: { r: BAND, c: from }, e: { r: BAND, c: end } });
    for (let c = from; c <= end; c++) {
      setCell(ws, BAND, c, { v: c === from ? g.title : '', t: 's', s: { ...S.head, fill: BAND_FILL, border: { ...S.head.border, ...(c === from && from > 0 ? { left: EDGE } : {}) } } });
    }
    from = end + 1;
  }
  cols.forEach((c, i) => {
    const edge = starts.has(i) && i > 0 ? { left: EDGE } : {};
    setCell(ws, HEAD, i, { s: { ...S.head, border: { ...S.head.border, ...edge } } });
    const look = LOOK[c.field];
    const alignment = { horizontal: look.at, vertical: 'center', ...(look.at === 'center' ? {} : { indent: 1 }) };
    for (let r = FIRST; r <= last; r++) {
      ws['!rows']![r] = { hpt: 20 };
      setCell(ws, r, i, { v: '', t: 's', z: look.z, s: { ...S.txt, alignment, border: { ...S.txt.border, ...edge } } });
    }
  });
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: last, c: cols.length - 1 } });

  // ── Ο ΕΛΕΓΧΟΣ ΓΙΝΕΤΑΙ ΤΗΝ ΩΡΑ ΠΟΥ ΓΡΑΦΕΤΑΙ ΤΟ ΚΕΛΙ ──
  // `at('rent')` είναι το κελί της πρώτης γραμμής: το Excel το μετακινεί μόνο του στις επόμενες.
  const letter = (f: TemplateField) => XLSX.utils.encode_col(cols.findIndex(c => c.field === f));
  const row = FIRST + 1;
  const at = (f: TemplateField) => `${letter(f)}${row}`;
  const join = (fs: readonly TemplateField[]) => fs.map(f => `$${at(f)}`).join('&');
  const all = `$${letter('name')}$${row}:$${letter('name')}$${last + 1}`;
  const digits = [256, 128, 64, 32, 16, 8, 4, 2].map((k, i) => `${k}*MID(${at('afm')},${i + 1},1)`).join('+');
  const phone = `SUBSTITUTE(SUBSTITUTE(${at('phone')}," ",""),"+","")`;
  const CHECK: Record<TemplateField, Pick<CellRule, 'type' | 'op' | 'f1' | 'f2'>> = {
    name: { type: 'custom', f1: `COUNTIF(${all},${at('name')})=1` },
    // Κανένα ψηφίο στο τέλος: ο αριθμός έχει δική του στήλη. Η «25ης Μαρτίου» περνά.
    address: { type: 'custom', f1: `AND(LEN(TRIM(${at('address')}))>2,ISERROR(VALUE(RIGHT(TRIM(${at('address')}),1))))` },
    number: { type: 'custom', f1: `ISNUMBER(VALUE(LEFT(${at('number')},1)))` },
    area: { type: 'custom', f1: `AND(LEN(TRIM(${at('area')}))>1,ISERROR(VALUE(RIGHT(TRIM(${at('area')}),1))))` },
    region: { type: 'list', f1: `'${w.lists}'!$A$1:$A$${w.regions.length}` },
    postcode: { type: 'custom', f1: `AND(LEN(${at('postcode')})=5,ISNUMBER(VALUE(${at('postcode')})))` },
    atak: { type: 'custom', f1: `AND(LEN(${at('atak')})=${ATAK_DIGITS},ISNUMBER(VALUE(${at('atak')})))` },
    // Ως 28: η εφαρμογή κρατά ημέρα που υπάρχει σε κάθε μήνα (lib/sheetImport/values.ts, dueDay).
    dueDay: { type: 'whole', op: 'between', f1: '1', f2: '28' },
    floor: { type: 'list', f1: `"${w.floors.join(',')}"` },
    sqm: { type: 'decimal', op: 'between', f1: '1', f2: '100000' },
    use: { type: 'list', f1: `"${w.uses.join(',')}"` },
    tenant: { type: 'custom', f1: `AND(LEN(TRIM(${at('tenant')}))>2,ISERROR(VALUE(${at('tenant')})))` },
    // Το ψηφίο ελέγχου του ΑΦΜ, όπως στο lib/core/greek: ένα λάθος ψηφίο δεν περνά.
    afm: { type: 'custom', f1: `AND(LEN(${at('afm')})=9,MOD(MOD(${digits},11),10)=VALUE(RIGHT(${at('afm')},1)))` },
    phone: { type: 'custom', f1: `AND(ISNUMBER(VALUE(${phone})),LEN(${phone})>9)` },
    email: { type: 'custom', f1: `AND(ISNUMBER(FIND(".",${at('email')},FIND("@",${at('email')})+2)),ISERROR(FIND(" ",${at('email')})))` },
    rent: { type: 'decimal', op: 'between', f1: '1', f2: '1000000' },
    deposit: { type: 'decimal', op: 'between', f1: '0', f2: '1000000' },
    // Από 01/01/1950 ως 31/12/2099: μια χρονιά με δύο ψηφία που έγινε 1925 δεν περνά.
    start: { type: 'date', op: 'between', f1: '18264', f2: '73050' },
    end: { type: 'date', op: 'between', f1: `${at('start')}+1`, f2: '73050' },
  };
  const rules: CellRule[] = [
    { ref: `A1:${XLSX.utils.encode_col(cols.length - 1)}${HEAD + 1}`, type: 'custom', f1: 'FALSE', title: w.titles.fixed, error: w.titles.fixedHint },
    ...cols.map((c): CellRule => ({
      ref: `${at(c.field)}:${letter(c.field)}${last + 1}`, ...CHECK[c.field],
      title: w.titles.check, error: c.error ?? c.hint, promptTitle: c.header, prompt: c.hint,
    })),
  ];
  // Κίτρινο όπου λείπει κάτι χωρίς το οποίο η εισαγωγή θα ρωτούσε: όνομα, ενοικιαστής, ποσό, έναρξη.
  const lease: TemplateField[] = ['afm', 'phone', 'email', 'rent', 'deposit', 'dueDay', 'start', 'end'];
  const span = (f: TemplateField) => `${at(f)}:${letter(f)}${last + 1}`;
  const missing = [
    { ref: span('name'), formula: `AND($${at('name')}="",${join(cols.map(c => c.field).filter(f => f !== 'name'))}<>"")` },
    { ref: span('tenant'), formula: `AND($${at('tenant')}="",${join(lease)}<>"")` },
    ...(['rent', 'start'] as const).map(f => ({ ref: span(f), formula: `AND($${at(f)}="",${join(['tenant', ...lease.filter(x => x !== f)])}<>"")` })),
  ];
  sheetFinish(ws, { freezeRows: HEAD + 1, freezeCols: 1, brandMark: true, rules, missing, hideGrid: true });

  const wb = XLSX.utils.book_new();
  wb.Props = { Title: w.title, Author: 'PROPERWISE' };
  XLSX.utils.book_append_sheet(wb, ws, w.sheet);
  printTitles(wb, 0, w.sheet, HEAD + 1);

  const guide = guideSheet(w);
  XLSX.utils.book_append_sheet(wb, guide, w.guide.sheet);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(w.regions.map(r => [r])), w.lists);
  (wb.Workbook ??= {}).Sheets = [{ Hidden: 0 }, { Hidden: 0 }, { Hidden: 1 }];
  return wb;
}

/** Ένας πίνακας με μία επικεφαλίδα και μία ζώνη ανά ομάδα, στη σειρά των στηλών του πρώτου φύλλου. */
function guideSheet(w: TemplateWords): XLSX.WorkSheet {
  const rows: string[][] = [[w.guide.title], [w.guide.sub], [], [...w.guide.head]];
  const bands = new Set<number>();
  for (const g of w.groups) {
    bands.add(rows.length);
    rows.push([g.title], ...g.columns.map(c => [c.header, c.hint, c.example]));
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 66 }, { wch: 28 }];
  ws['!rows'] = [{}, { hpt: ROW.sub }, { hpt: 8 }, { hpt: ROW.head }];
  ws['!margins'] = { ...MARGINS };
  bannerRow(ws, 0, 3, S.title);
  bannerRow(ws, 1, 3, S.sub);
  for (let c = 0; c < 3; c++) setCell(ws, 3, c, { s: S.head });
  const cell = { ...S.txt, alignment: { ...S.txt.alignment, indent: 1 } };
  for (let r = 4; r < rows.length; r++) {
    ws['!rows'][r] = { hpt: 18 };
    if (bands.has(r)) { bannerRow(ws, r, 3, { ...S.head, fill: BAND_FILL }); continue; }
    for (let c = 0; c < 3; c++) setCell(ws, r, c, { s: c === 0 ? { ...cell, font: S.strongTxt.font } : c === 2 ? { ...S.txt, alignment: { horizontal: 'center', vertical: 'center' } } : cell });
  }
  sheetFinish(ws, { freezeRows: 4, brandMark: true, hideGrid: true });
  return ws;
}

export function downloadSheetTemplate(w: TemplateWords): void {
  downloadWorkbook(templateWorkbook(w), w.file);
}
