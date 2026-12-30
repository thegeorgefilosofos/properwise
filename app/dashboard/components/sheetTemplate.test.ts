// npx tsx app/dashboard/components/sheetTemplate.test.ts
//
// ΤΟ ΠΡΟΤΥΠΟ ΣΥΜΠΛΗΡΩΝΕΤΑΙ ΚΑΙ ΞΑΝΑΔΙΑΒΑΖΕΤΑΙ ΑΠΟ ΤΗΝ ΙΔΙΑ ΤΗΝ ΕΙΣΑΓΩΓΗ, ελληνικά και αγγλικά.
import { unzipSync, strFromU8 } from 'fflate';
import { templateWorkbook, type TemplateWords } from './sheetTemplate';
import { XLSX, workbookBytes } from './xlsxStyle';
import { SHEET_EL } from './sheetImportWords';
import { MYAADE_EN } from '@/lib/i18n/en/app/myaade';
import { readSheetAsCsv } from '@/lib/core/readSheet';
import { toTable } from '@/lib/sheetImport/table';
import { readSheet } from '@/lib/sheetImport/columns';
import { buildSheetDrafts } from '@/lib/sheetImport/rows';
import { fakeAtak } from '@/lib/myaade/fixtures';
import { FLOORS } from '@/lib/property/floors';
import { NOMOI } from '@/lib/property/nomoi';
import { FLOORS_EN, NOMOI_EN } from '@/lib/i18n/en/app/places';
import { BULK_MAX } from '@/lib/myaade/review';

/** Έγκυρο ΑΦΜ που φτιάχνεται τη στιγμή της δοκιμής (guard-fixture-identities). */
const AFM = (() => { const b = '09000004'; return b + String((([...b].reduce((a, c, i) => a + Number(c) * 2 ** (8 - i), 0)) % 11) % 10); })();
let pass = 0, fail = 0;
const eq = (n: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.error(`✗ ${n}\n  πήρα  ${JSON.stringify(got)}\n  ήθελα ${JSON.stringify(want)}`); }
};
const open = (bytes: Uint8Array) => XLSX.read(bytes, { type: 'array', cellNF: true, cellDates: true, cellStyles: true });
const asFile = (bytes: Uint8Array) => new File([bytes.slice().buffer], 'protypo.xlsx');

void (async () => {
  for (const [lang, w] of [['el', SHEET_EL.template], ['en', MYAADE_EN.sheet.template]] as [string, TemplateWords][]) {
    const cols = w.groups.flatMap(g => g.columns);
    const bytes = workbookBytes(templateWorkbook(w));

    // Άδειο πρότυπο: καμία γραμμή, άρα κανένα ακίνητο από τίτλο ή ομάδα.
    eq(`${lang}: άδειο`, readSheet(toTable(await readSheetAsCsv(asFile(bytes)))).body.length, 0);

    // Συμπληρωμένο, όπως το αφήνει ο χρήστης: πρώτη και τελευταία γραμμή του πίνακα.
    const wb = open(bytes);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const put = (r: number, field: string, cell: XLSX.CellObject) => {
      const a = XLSX.utils.encode_cell({ r, c: cols.findIndex(c => c.field === field) });
      ws[a] = { ...cell, z: (ws[a] as XLSX.CellObject | undefined)?.z ?? cell.z };
    };
    const day = (y: number, m: number, d: number) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000;
    const fill = (r: number, name: string, use: string) => {
      put(r, 'name', { t: 's', v: name }); put(r, 'address', { t: 's', v: 'Ερμού' }); put(r, 'number', { t: 's', v: '3β' }); put(r, 'area', { t: 's', v: 'Αθήνα' }); put(r, 'region', { t: 's', v: w.regions[4] }); put(r, 'postcode', { t: 's', v: '10563' }); put(r, 'atak', { t: 's', v: fakeAtak(r) }); put(r, 'dueDay', { t: 'n', v: 5 }); put(r, 'floor', { t: 's', v: w.floors[7] });
      put(r, 'sqm', { t: 'n', v: 85.5 }); put(r, 'use', { t: 's', v: use }); put(r, 'tenant', { t: 's', v: 'Μαρία Παπαδοπούλου' });
      put(r, 'afm', { t: 's', v: AFM }); put(r, 'phone', { t: 's', v: '6900000000' }); put(r, 'email', { t: 's', v: 'maria@example.com' });
      put(r, 'rent', { t: 'n', v: 1250.5 }); put(r, 'deposit', { t: 'n', v: 2501 });
      put(r, 'start', { t: 'n', v: day(2025, 9, 1), z: 'dd/mm/yyyy' }); put(r, 'end', { t: 'n', v: day(2028, 8, 31), z: 'dd/mm/yyyy' });
    };
    fill(5, 'Διαμέρισμα στο Κουκάκι', w.uses[0]);
    fill(4 + BULK_MAX, 'Κατάστημα στο κέντρο', w.uses[1]);
    const table = toTable(await readSheetAsCsv(asFile(new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer))));
    const sheet = readSheet(table);
    eq(`${lang}: κάθε στήλη στο πεδίο της`, sheet.columns.map(c => c.field), cols.map(c => c.field));
    eq(`${lang}: καμία ερώτηση`, sheet.columns.filter(c => !c.sure).length, 0);
    const res = buildSheetDrafts(sheet, [], BULK_MAX);
    eq(`${lang}: δύο ακίνητα`, res.drafts.map(d => [d.name, d.commercial]), [['Διαμέρισμα στο Κουκάκι', false], ['Κατάστημα στο κέντρο', true]]);
    const d = res.drafts[0];
    eq(`${lang}: στοιχεία`, [d.address, d.postcode, d.atak, d.floor, d.sqm, d.unread.length], [`Ερμού 3β, Αθήνα, ${w.regions[4]}`, '10563', fakeAtak(5), '3ος', 85.5, 0]);
    eq(`${lang}: ενοικιαστής`, d.tenant, { name: 'Μαρία Παπαδοπούλου', afm: AFM, phone: '6900000000', email: 'maria@example.com' });
    eq(`${lang}: μίσθωση`, [d.lease.rent, d.lease.deposit, d.lease.dueDay, d.lease.start, d.lease.end], [1250.5, 2501, 5, '2025-09-01', '2028-08-31']);

    // Το ίδιο το αρχείο: σήμα, πάγωμα, κανόνες και σειρά στοιχείων που δέχεται το Excel.
    const xml = strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);
    const order = ['<sheetPr', '<sheetViews', '<cols', '<sheetData', '<mergeCells', '<conditionalFormatting', '<dataValidations', '<pageMargins', '<pageSetup', '<drawing'].map(t => xml.indexOf(t));
    eq(`${lang}: σειρά στοιχείων`, order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), true);
    eq(`${lang}: πάγωμα`, /<pane xSplit="1" ySplit="5" topLeftCell="B6"/.test(xml), true);
    eq(`${lang}: κανόνες`, (xml.match(/<dataValidation /g) ?? []).length, cols.length + 1);
    // Τα όρια του Excel: αρχείο που τα ξεπερνά ανοίγει με «βρέθηκε πρόβλημα» και χάνει τους κανόνες.
    eq(`${lang}: όρια κειμένων`, [...xml.matchAll(/(promptTitle|errorTitle|prompt|error)="([^"]*)"/g)].filter(m => m[2].length > (m[1].endsWith('Title') ? 32 : 255)).length, 0);
    eq(`${lang}: όρια τύπων`, [...xml.matchAll(/<formula1>([^<]*)</g)].filter(m => m[1].replace(/&(amp|lt|gt|quot);/g, '_').length > 255).length, 0);
    eq(`${lang}: φύλλα`, wb.SheetNames, [w.sheet, w.guide.sheet, w.lists]);
    eq(`${lang}: οι νομοί`, [w.regions.length, new Set(w.regions).size, wb.Workbook?.Sheets?.map(s => s.Hidden)], [51, 51, [0, 0, 1]]);
  }
  eq('ελληνικά και αγγλικά στην ίδια σειρά', [FLOORS.length, NOMOI[4], NOMOI_EN[4], NOMOI[6], NOMOI_EN[6], NOMOI[50], NOMOI_EN[50]], [FLOORS_EN.length, 'Αττική', 'Attica', 'Βοιωτία', 'Boeotia', 'Χίος', 'Chios']);
  console.log(`sheetTemplate: ${pass} πέρασαν, ${fail} απέτυχαν`);
  if (fail) process.exit(1);
})();
