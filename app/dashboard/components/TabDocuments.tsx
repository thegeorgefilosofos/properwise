'use client';

import { useNarrow } from '@/components/useNarrow';
import { ActionMenu } from '@/components/ActionMenu';
import { Fragment, useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as expenses from '@/lib/data/expenses';
import * as billStore from '@/lib/data/bills';
import { T, fd, fe, fn, Modal, Skeleton, EmptyState, InfoBanner, SelectBox, Chip, Btn, IconBtn, Segmented, ABSENT_DATE, pressable, CloseButton, RuntimeImg } from '@/components/Theme';
import { useCoarsePointer } from '@/components/useCoarsePointer';
import { showTool } from '@/lib/ui/thresholds';
import { fmtBytes } from '@/lib/core/bytes';
import { SearchX, FolderOpen } from 'lucide-react';
import { confirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect, TextInput, DatePicker, Textarea, NumberInput } from './UIComponents';
import { downloadTableXlsx } from './exportCsv';
import { saved } from '@/components/dbWrite';
import { createKeptStore, isWorking } from './keptDrafts';
import { downloadInTurn } from './downloadInTurn';
import { notify, notifyError, notifyOk } from '@/components/Toast';
import { money } from './sheetFormat';
import { useAppPreferences } from './useAppPreferences';
// Τα σχήματα των τριών πινάκων που διαβάζει το Αρχείο δίπλα στα δικά του αρχεία.
// Και οι τρεις ερωτήσεις κάνουν `select('*')`, άρα η γραμμή επιστρέφεται ολόκληρη.
import type { BillsRow, ExpensesRow, InventoryItemsRow } from '@/lib/supabase/tables';
// Η απογραφή έχει ένα σπίτι: lib/data/inventory.
import * as inventory from '@/lib/data/inventory';
// Το Αρχείο έχει ένα σπίτι: lib/data/documents.
import * as documents from '@/lib/data/documents';
// Η ΜΙΑ μηχανή σάρωσης/καταχώρησης. Το Αρχείο δεν έχει δική του λογική OCR, δικό
// του prompt, ούτε δική του απόφαση για το ράφι: όλα ζουν στο scanDoc.ts και στο
// lib/billing (δοκιμασμένα). Ό,τι φαίνεται εδώ είναι μόνο οθόνη.
import { ARCHIVE_CATEGORIES, validateDoc, DOC_FIELD_LABELS, DOC_TYPE_LABELS, docForm, fieldOptions, fieldValue, kindOf, planDocSave, renamePatch, amountFromInput, type ScannedDoc } from '@/lib/billing/documents';
// Οι οκτώ φάκελοι και τα ράφια κάτω από αυτούς: ίδια λίστα με τη σάρωση και το δέντρο.
import { folderLabel, folderOfKind, folderOfExpense, splitPaper, fillFromRecord, amountMismatch, mismatchText, type ArchiveFolder, type RecordSource } from '@/lib/archive/folders';
import { shelfChoices, shelfPathOf, shelfForKind } from '@/lib/archive/shelves';
import { MonthGroups, Segs, type MissingEntry } from './archive/MonthGroups';
import { askForPhoto } from '@/lib/inventory/photoRequest';
import { formatNavHash } from '@/lib/nav/history';
import {
  scanFile, commitScannedDoc, archiveScannedFile, archiveCategoryFor, archiveInputFrom,
  withAnswer, failedNotice, openQuestion, notForFolder, FOLDER_ACCEPT,
  PHOTO_CATEGORIES, MAX_SCAN_MB,
  type ScanError, type ReconcileQuestion, type CommitAnswers,
} from './scanDoc';
import { isValidAfm } from '@/lib/billing/parse';
import { navLabel } from '@/lib/nav/labels';
import { monthShort } from '@/lib/core/months';
import { applyFilters, facetOptions, toggleValue, clearAll, clearFacet, groupByMonth, sumValues, isSelectionEmpty, FACET_KEYS, FACET_LABEL, type Selection, type TimeGroup, type FacetKey } from '@/lib/archive/facets';
import { archiveFileName, cleanProvider, defaultProvider, extOf, firstDate, nameDateOf, kindOfShelf, kindOfExpense, refineKind, providerNames, resolveProvider, uniqueNames, BILL_KIND } from '@/lib/archive/naming';
import { folderTree, type TreeNode } from '@/lib/archive/tree';
import { useRemembered } from '@/components/useRememberedFlag';
import { FolderBrowser } from './archive/FolderBrowser';
import { Paper, PaperHead, Section } from '@/components/Paper';
import { ArchiveFilters, ActiveFilterTags } from './archive/ArchiveFilters';
import { ARCHIVE_CSS } from './archive/styles';
import { useArchiveShow, useArchiveChoices } from './archive/useArchiveShow';
import type { ArchiveEn } from '@/lib/i18n/en/app/archive';
import { SAY } from '@/lib/core/dbError';
import { useLoad } from '@/app/hooks/useLoad';
import { toggleIn } from '@/lib/core/toggleSet';
import { athensToday } from '@/lib/core/time';
import { signInventoryPhotos } from '@/lib/storage/inventoryPhotos';
import { useAppEn } from '@/lib/i18n/appEn';

/** Η διαφορά ποσού δεν είναι επιτυχία ούτε σφάλμα: ουδέτερη, όσο να διαβαστούν δύο ποσά. */
const MISMATCH_MS = 8000;

/** Ουδέτερη φωνή (απόφαση ιδιοκτήτη 11/12/2026): η αποτυχία λέει ότι η πράξη
 *  επαναλαμβάνεται, χωρίς προστακτική και χωρίς να υπονοεί αυτόματη επανάληψη. */
const RETRY = 'Δοκίμασε ξανά.';

/* ════════════════════════════════════════════════════════════════════════
   ΑΡΧΕΙΟ — μία επίπεδη λίστα με όψεις, ΧΩΡΙΣ φακέλους.
   Συγκεντρώνει σε ΕΝΑ σημείο χαρτιά από τέσσερις πηγές. Κάθε χαρτί κρατά τις
   ιδιότητές του (κατηγορία, πάροχος, χρονιά, προέλευση) και ο χρήστης τις
   συνδυάζει — δεν κατεβαίνει σε δέντρο. Το γιατί και η λογική με τα τεστ της,
   ζουν στο lib/archive/facets.ts.
   Πηγές δεδομένων:
     • property_documents  — τα ανεβασμένα αρχεία/φωτογραφίες (μοναδική εγγράψιμη πηγή)
     • expenses.attachment_url — αποδείξεις/τιμολόγια που επισυνάφθηκαν στα Έξοδα
     • bills               — λογαριασμοί (χωρίς αρχείο· εικονική καρτέλα ανά πάροχο/ημ/αξία)
     • inventory_items     — εγγυήσεις εξοπλισμού (με φωτογραφία προϊόντος όπου υπάρχει)
   ════════════════════════════════════════════════════════════════════════ */

interface Props { propertyId: string; userId: string; }

// Η γραμμή του Αρχείου. Τα πέντε νέα πεδία (ποσό, ΑΦΜ παρόχου, περίοδος από–έως,
// ημ. έκδοσης) είναι προαιρετικά στον τύπο επειδή σε βάση όπου δεν έχει τρέξει
// ακόμη το migration 20260730090000 απλώς δεν επιστρέφονται.
interface DocRow {
  id: string; property_id: string; kind: 'photo' | 'document';
  category: string | null; supplier: string | null; title: string | null; notes: string | null;
  doc_date: string | null; file_path: string; file_name: string | null;
  mime: string | null; size_bytes: number | null; created_at: string;
  amount?: number | string | null; provider_afm?: string | null;
  period_from?: string | null; period_to?: string | null; issue_date?: string | null;
  /** Η σάρωση σημάδεψε το ποσό ως σύνολο εκκαθαριστικού ΕΝΦΙΑ (20261021120000). */
  statement_total?: boolean | null;
  signedUrl?: string;
}

// Ο ΦΑΚΕΛΟΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΕΙΔΟΣ (lib/archive/folders.ts), ΜΙΑ ΦΟΡΑ, ΣΤΟ enrich·
// μόνο οι δαπάνες δανείου και τράπεζας ορίζουν δικό τους (folderOfExpense).
// Ομαδοποίηση λογαριασμών «ανά πάροχο»: κατηγορία → σταθερή ετικέτα (όχι το μοναδικό
// όνομα κάθε λογαριασμού, που θα δημιουργούσε έναν υποφάκελο ανά λογαριασμό).
// Η ίδια λέξη είναι και το είδος του φακέλου (lib/archive/naming.ts): μία πηγή.
const BILL_PROVIDER_LABEL = BILL_KIND;

/** «Σεπ 2026» από ημερομηνία ISO· κενό όταν δεν υπάρχει. */
const monthLabel = (iso?: string | null): string =>
  iso && /^\d{4}-\d{2}/.test(iso) ? `${monthShort(Number(iso.slice(5, 7)) - 1)} ${iso.slice(0, 4)}` : '';

/* ── Ενοποιημένο μοντέλο αρχείου ─────────────────────────────────────────── */
type Source = 'document' | 'expense' | 'bill' | 'inventory';
interface Item {
  id: string;
  source: Source;
  /** Ένας από τους οκτώ φακέλους, από το είδος (folders.ts). */
  folder: ArchiveFolder;
  title: string;
  provider: string | null;
  date: string | null;   // ISO
  value: number | null;  // €
  url: string | null;    // openable (signed ή external)
  isImage: boolean;
  sizeBytes: number | null;
  note: string | null;
  /** Το όνομα της εγγραφής χωρίς τον μήνα της (λογαριασμός με δικό του όνομα). */
  label?: string | null;
  /** Λογαριασμός που δεν πληρώθηκε: τελεία χρώματος, όχι οι λέξεις «Σε εκκρεμότητα». */
  pending?: boolean;
  category: string | null;
  raw?: DocRow;          // μόνο για διαγραφή property_documents
  // Τα τρία πεδία των όψεων. Παράγονται σε ΕΝΑ σημείο (enrich, πριν το setItems)
  // αντί να γράφονται σε καθεμία από τις τέσσερις πηγές — έτσι η ετικέτα
  // κατηγορίας δεν μπορεί να διαφωνήσει ανάμεσα σε έγγραφο, έξοδο και λογαριασμό.
  categoryLabel: string;
  sourceLabel: string;
  afm: string | null;
  // ── ΤΟ ΚΟΙΝΟ ΟΝΟΜΑ ΚΑΙ Ο ΦΑΚΕΛΟΣ (lib/archive/naming.ts, tree.ts) ──────
  /** Είδος: ο φάκελος πρώτου επιπέδου (Ρεύμα, Ε9, Μισθωτήριο…). */
  kind: string;
  /** Ο πάροχος του υποφακέλου, καθαρισμένος· null ⇒ «Χωρίς πάροχο». */
  folderProvider: string | null;
  /** Η ημερομηνία του ονόματος και του έτους: περίοδος → έκδοση → ημερομηνία. */
  nameDate: string | null;
  isPhoto: boolean;
  /** Είδος_Πάροχος_Έτος_Μήνας_Ποσό.ext */
  fileName: string;
  /** Το όνομα με το οποίο ανέβηκε, όταν διαφέρει. */
  originalName: string | null;
  /** Ο σύνδεσμος λήψης με το κοινό όνομα (μόνο αρχεία του χώρου αρχείων). */
  downloadUrl: string | null;
}
// Τα ονόματα προέλευσης ΔΕΝ ξαναγράφονται εδώ: είναι τα ίδια ονόματα καρτελών
// που βλέπει ο χρήστης στο μενού. Γραμμένα με το χέρι, έλεγαν «Έξοδα» ενώ το
// μενού λέει «Δαπάνες» και «Απογραφή» ενώ το μενού λέει «Έπιπλα και εξοπλισμός».
const ORIGIN_LABEL: Record<Source, string | null> = { document: null, expense: navLabel('finances'), bill: 'Λογαριασμοί', inventory: navLabel('inventory') };

// Οι τέσσερις πηγές χτίζουν το κοινό σχήμα ΧΩΡΙΣ τα πεδία των όψεων· τα
// συμπληρώνει το enrich παρακάτω, μία φορά για όλες.
type RawItem = Omit<Item, 'folder' | 'categoryLabel' | 'sourceLabel' | 'afm' | 'fileName' | 'originalName' | 'downloadUrl'> & { folder?: ArchiveFolder };
const enrich = (raw: RawItem): Item => {
  // Τα έντυπα της ΑΑΔΕ χωρίς πάροχο στο χαρτί: πάροχος η ΑΑΔΕ, όχι «Χωρίς πάροχο».
  const i = raw.isPhoto ? raw : { ...raw, folderProvider: raw.folderProvider ?? defaultProvider(raw.kind) };
  const fileName = archiveFileName({
    kind: i.kind, provider: i.folderProvider, date: i.nameDate,
    amount: i.isPhoto ? null : i.value, ext: extOf(i.raw?.mime, i.raw?.file_name || i.url),
  });
  const original = i.raw?.file_name?.trim() || null;
  // Ο σύνδεσμος του χώρου αρχείων δέχεται `download=<όνομα>`: η λήψη φεύγει με
  // το κοινό όνομα αντί για το «IMG_4412.jpg» ή το τυχαίο όνομα αποθήκευσης.
  const downloadUrl = i.raw && i.url && /[?&]token=/.test(i.url)
    ? `${i.url}&download=${encodeURIComponent(fileName)}` : null;
  return {
    ...i,
    folder: i.folder ?? folderOfKind(i.kind, i.isPhoto),
    // ΤΟ ΕΙΔΟΣ ΚΑΙ Ο ΠΑΡΟΧΟΣ ΤΟΥ ΦΑΚΕΛΟΥ ΕΙΝΑΙ ΚΑΙ ΤΑ ΦΙΛΤΡΑ. Το φίλτρο «Πάροχος»
    // έδειχνε «Ρεύμα 5» και «Νερό 5»: η ετικέτα είδους των λογαριασμών χωρίς
    // πάροχο έπεφτε στη θέση του παρόχου. Τώρα όψεις, φάκελοι και όνομα
    // αρχείου διαβάζουν τα ίδια δύο πεδία.
    categoryLabel: i.isPhoto ? 'Φωτογραφίες' : i.kind,
    provider: i.isPhoto ? null : i.folderProvider,
    sourceLabel: ORIGIN_LABEL[i.source] ?? navLabel('documents'),
    afm: i.raw?.provider_afm ?? null,
    fileName,
    originalName: original && original !== fileName ? original : null,
    downloadUrl,
  };
};
/** Οι σύνδεσμοι κάτω από την προεπισκόπηση (Άνοιγμα, Λήψη): ένα σχήμα για δύο. */
const LB_LINK: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: T.sp.sm, height: T.h.sm, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--on-media)', textDecoration: 'none', padding: `0 ${T.sp.lg}px`, borderRadius: T.radius.pill, background: 'rgba(255,255,255,0.14)' };
const parseLayout = (raw: string | null): 'columns' | 'list' => (raw === 'list' ? 'list' : 'columns');
/** Το όνομα που βλέπει ο χρήστης: το κοινό για όσα είναι αρχεία, ο τίτλος για τα υπόλοιπα. */
const shownName = (i: Item) => (i.raw || i.url ? i.fileName : i.title);

/* ── Η ουρά σάρωσης → επιβεβαίωσης → καταχώρησης ──────────────────────────
   ΔΕΝ υπάρχει ποσοστό. Το προηγούμενο «pct = done ? 100 : uploading ? 70 : ocr
   ? 35 : 12» ήταν τέσσερις σταθερές που δεν μέτραγαν τίποτα, παρουσιασμένες ως
   πρόοδος: μια σάρωση 40 δευτερολέπτων έδειχνε ακίνητο 35%. Τώρα λέμε ποιο
   στάδιο τρέχει, με λέξεις. */
type DraftStatus = 'pending' | 'scanning' | 'ready' | 'failed' | 'saving' | 'saved' | 'error';
interface Draft {
  id: string;
  file: File;
  status: DraftStatus;
  /** Το AI αποφασίζει αν είναι παραστατικό ή φωτογραφία χώρου — όχι διακόπτης. */
  kind: 'document' | 'photo';
  doc?: ScannedDoc;                 // kind === 'document'
  category: string;                 // ράφι Αρχείου, προσυμπληρωμένο & διορθώσιμο
  photoTitle?: string;              // kind === 'photo'
  scanError?: ScanError;
  /** Το κείμενο που έγραψε ο διακομιστής για το σφάλμα, όταν ξέρει περισσότερα. */
  scanErrorText?: string;
  /** Ερώτηση: ποιον λογαριασμό εξοφλεί η απόδειξη ή ποιον ενοικιαστή αφορά το μισθωτήριο. */
  ask?: ReconcileQuestion;
  /**
   * Πιθανή διπλοεγγραφή, με το κείμενο της μηχανής. Διαβαζόταν ως αποτυχία:
   * «Δεν αποθηκεύτηκε. Δοκίμασε ξανά.» σε κάθε προσπάθεια, χωρίς τρόπο να πει
   * ο χρήστης «ούτως ή άλλως» και χωρίς να αρχειοθετηθεί ούτε το πρωτότυπο.
   */
  duplicate?: string;
  /** Οι απαντήσεις ως τώρα: η επόμενη ερώτηση δεν σβήνει την προηγούμενη. */
  answers?: CommitAnswers;
  /** Τι ενημερώθηκε πραγματικά (ειλικρινής αναφορά, όχι υπόσχεση). */
  saved?: string[];
  /** Τι ΔΕΝ γράφτηκε, ενώ τα υπόλοιπα γράφτηκαν. */
  failed?: string[];
  errorText?: string;
  open: boolean;
  /** Το χαρτί ανέβηκε από το «Ανέβασμα» μιας εγγραφής χωρίς χαρτί: αρχειοθετείται ΜΟΝΟ. */
  target?: PaperTarget;
}
/**
 * Η εγγραφή που περιμένει το χαρτί της. ΔΕΝ ΥΠΑΡΧΕΙ ΣΤΗΛΗ ΠΟΥ ΝΑ ΤΑ ΔΕΝΕΙ (και
 * δεν προστίθεται): το χαρτί γράφεται στο Αρχείο στο ράφι του είδους της
 * εγγραφής, με ό,τι διάβασε η σάρωση και τα κενά της από την εγγραφή. Ο κανόνας
 * ταιριάσματος (folders.ts `paperDistance`) σβήνει τότε τη γραμμή «Λείπει το
 * χαρτί»· αν το χαρτί λέει άλλο ποσό, η γραμμή μένει. Δεύτερος λογαριασμός δεν
 * γράφεται: η καταχώρηση θα έφτιαχνε διπλότυπο αυτού που ήδη υπάρχει.
 */
interface PaperTarget { kind: string; value: number | null; date: string | null; source: RecordSource }


// Το `amount` του παραστατικού μπορεί να επιστραφεί ως string (numeric της PG) ή
// να λείπει τελείως (βάση χωρίς το migration). null σημαίνει «δεν ξέρω», όχι 0.
const numOrNull = (v: unknown): number | null => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim()) { const n = parseFloat(v); return isFinite(n) ? n : null; }
  return null;
};
// ΜΗΔΕΝ ΣΗΜΑΙΝΕΙ «ΔΕΝ ΓΡΑΦΤΗΚΕ». Η απογραφή αποθηκεύει 0 όταν ο χρήστης δεν
// έδωσε τιμή (και το βασικό σετ επίπλωσης γράφει 0 σε όλα) και ο λογαριασμός
// που δεν διαβάστηκε γράφεται με ποσό 0: το «Φωτιστικό δαπέδου · 0,00€» δεν
// ήταν ποσό, ήταν κενό πεδίο.
const amountOrNull = (v: unknown): number | null => { const n = numOrNull(v); return n != null && n > 0 ? n : null; };
// Η περίοδος δαπάνης, όπως διαβάζεται από τον άνθρωπο.
const periodLabel = (r: { period_from?: string | null; period_to?: string | null }, AR?: ArchiveEn | null): string => {
  if (AR) return AR.period(r.period_from ? fd(r.period_from) : null, r.period_to ? fd(r.period_to) : null);
  if (r.period_from && r.period_to) return `Περίοδος ${fd(r.period_from)} – ${fd(r.period_to)}`;
  if (r.period_from) return `Περίοδος από ${fd(r.period_from)}`;
  if (r.period_to) return `Περίοδος έως ${fd(r.period_to)}`;
  return '';
};

/* ── Εικονίδια (inline SVG, stroke=currentColor) ─────────────────────────── */
const S = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
// Σταθερό «×» (κλείσιμο/διαγραφή) — αντικαθιστά τα επαναλαμβανόμενα inline SVG.
const IconX = ({ size = 13 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
);
const IconPencil = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden="true" {...S} width={size} height={size}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
);
const IconMoveFolder = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden="true" {...S} width={size} height={size}><path d="M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v3"/><path d="M14 17h7M18 14l3 3-3 3"/></svg>
);
const IconTrash = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden="true" {...S} width={size} height={size}><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
);
const IconDownload = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden="true" {...S} width={size} height={size}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>
);

// Premium custom checkbox (ίδια γλώσσα με τις Επαφές): στρογγυλό τετράγωνο,
// accent γέμισμα, tick, προσβάσιμο με πληκτρολόγιο.
// Κουμπί μαζικής ενέργειας: εικονίδιο συν λεκτικό, με ήρεμο περίγραμμα.
// ΓΙΑΤΙ secondary. Η όψη ηρεμίας ήταν ακριβώς αυτή — περίγραμμα σε ήσυχη
// επιφάνεια — ενώ ο τόνος (accent ή κόκκινο για τη διαγραφή) ερχόταν μόνο από
// χειροκίνητη αιώρηση, που δεν ήξερε ούτε από πληκτρολόγιο ούτε από αφή.
// ΤΙ ΧΑΝΕΤΑΙ: το `Btn` δεν έχει καταστροφικό ρόλο, οπότε η «Διαγραφή» αιωρείται
// πλέον ουδέτερη όπως οι διπλανές της. Το προειδοποιητικό βάρος το σηκώνουν το
// λεκτικό της συν η επιβεβαίωση που ακολουθεί.
function BulkBtn({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return <Btn variant="secondary" onClick={onClick} disabled={disabled}>{icon}{label}</Btn>;
}

// Τα προσχέδια σάρωσης ανά ακίνητο, έξω από την καρτέλα (βλ. keptDrafts.ts).
const draftStore = createKeptStore<Draft>();
const NO_DRAFTS: Draft[] = [];

// ΤΟ `profileType` ΕΦΥΓΕ ΑΠΟ ΤΗΝ ΥΠΟΓΡΑΦΗ. Το ταμπλό το περνούσε σε κάθε
// απόδοση και εδώ δεν το διάβαζε τίποτα: το Αρχείο εγγράφων δεν κλειδώνει
// τίποτα ανά προφίλ. Μια παράμετρος που δεν διαβάζεται δεν είναι αθώα — λέει
// στον επόμενο ότι η οθόνη ΕΧΕΙ συμπεριφορά ανά προφίλ και τον βάζει να ψάχνει.
export default function TabDocuments({
  propertyId, userId, embedded,
}: Props & { embedded?: boolean }) {
  const AR = useAppEn('archive');
  const SH = useAppEn('shell');
  // Το σφάλμα εγγραφής στα αγγλικά, με τον λόγο του (lib/i18n/en/app/errors.ts).
  const X = useAppEn('errors');
  const onFail = (msg?: string) => (msg && X ? (e: unknown) => X.failed(msg, e) : undefined);
  const supabase = createClient();
  const { prefs } = useAppPreferences(propertyId);
  // Το κλειδί των προσχεδίων: χρήστης ΚΑΙ ακίνητο, ώστε δύο λογαριασμοί στην
  // ίδια καρτέλα περιηγητή να μη βλέπουν ποτέ ο ένας τα χαρτιά του άλλου.
  const draftKey = `${userId}:${propertyId}`;

  const [items, setItems] = useState<Item[]>([]);
  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΔΕΝ ΕΙΝΑΙ ΞΕΧΩΡΙΣΤΗ ΚΑΤΑΣΤΑΣΗ, ΕΙΝΑΙ ΕΡΩΤΗΣΗ. Ηταν
  // `setLoading(true)` στην πρώτη γραμμή της φόρτωσης: σύγχρονη γραφή μέσα σε
  // effect, δηλαδή δεύτερη απόδοση πριν καν φύγει το αίτημα. Η ερώτηση που ΟΝΤΩΣ
  // απαντά είναι «τα δεδομένα που κρατώ είναι αυτού του ακινήτου;» και απαντιέται
  // κατά την απόδοση, χωρίς καμία γραφή. Με την αλλαγή ακινήτου γίνεται αληθής
  // ΑΜΕΣΩΣ, οπότε δεν υπάρχει καρέ με τα νούμερα του προηγούμενου.
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const loading = loadedFor !== propertyId
  // ΟΤΑΝ ΔΕΝ ΕΤΟΙΜΑΣΤΗΚΑΝ ΟΙ ΣΥΝΔΕΣΜΟΙ ΤΩΝ ΑΝΕΒΑΣΜΕΝΩΝ ΑΡΧΕΙΩΝ. Χωρίς αυτή τη
  // σημαία η αποτυχία ήταν αόρατη: η καρτέλα του σαρωμένου μισθωτηρίου έμενε στη
  // θέση της χωρίς «Άνοιγμα», ίδια στην όψη με έναν λογαριασμό που ΔΕΝ έχει
  // αρχείο. Ο ιδιοκτήτης που ζητούσε το χαρτί του συμπέραινε ότι χάθηκε.
  const [linksWarn, setLinksWarn] = useState(false);

  // ── ΟΨΕΙΣ ΑΝΤΙ ΓΙΑ ΦΑΚΕΛΟΥΣ ──────────────────────────────────────────────
  // Πριν εδώ ζούσε πλοήγηση τριών επιπέδων: folderKey → subKey → αρχεία. Κάθε
  // χαρτί ήταν αναγκασμένο να διαλέξει ΕΝΑ σπίτι, ενώ ένα μισθωτήριο είναι
  // ταυτόχρονα συμβόλαιο, φορολογικό και χαρτί του ενοικιαστή. Οι ερωτήσεις που
  // κάνει πραγματικά ο ιδιοκτήτης («όλα του 2025 για τον λογιστή», «όλα της ΔΕΗ»)
  // κόβουν κάθετα σε κάθε φάκελο, οπότε με δέντρο απαιτούσαν άνοιγμα-κλείσιμο σε
  // δέκα σημεία. Τώρα: μία επίπεδη λίστα και ιδιότητες που συνδυάζονται.
  // Η λογική ζει στο lib/archive/facets.ts, με τα δικά της τεστ.
  const [sel, setSel] = useState<Selection>({});
  const [query, setQuery] = useState('');
  // ΛΙΣΤΑ ΣΤΟ ΤΗΛΕΦΩΝΟ (Χ5, 23/11/2026). Το πλέγμα έδινε σε κάθε λογαριασμό
  // κάρτα 170 εικονοστοιχείων με ένα γενικό εικονίδιο αρχείου: δύο χαρτιά ανά
  // οθόνη. Κάτω από τα 600 η προεπιλογή είναι η λίστα· ό,τι διαλέξει ο χρήστης
  // κρατιέται όσο μένει στην καρτέλα.
  const narrow = useNarrow();
  const [viewPick, setView] = useState<'grid' | 'list' | null>(null);
  const view = viewPick ?? (narrow ? 'list' : 'grid');
  // ΜΗΝΕΣ Ή ΦΑΚΕΛΟΙ. Δύο προβολές του ΙΔΙΟΥ φιλτραρισμένου συνόλου· η επιλογή
  // μένει στη συσκευή, ώστε όποιος δουλεύει με φακέλους να τους βρίσκει ξανά.
  const [fbLayout, setFbLayout] = useRemembered<'columns' | 'list'>('pw.archive.layout', parseLayout, v => v, 'columns');
  const [arrange, setArrange] = useRemembered<'month' | 'folder'>('pw.archive.arrange',
    raw => (raw === 'folder' ? 'folder' : 'month'), v => v, 'month');
  const [lightbox, setLightbox] = useState<Item | null>(null);

  // Διαχείριση αρχείων (μόνο για ανεβασμένα property_documents)
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [fixItems, setFixItems] = useState<Item[] | null>(null);     // «διόρθωση αναγνώρισης»
  const [renameItem, setRenameItem] = useState<Item | null>(null);   // ανοιχτό modal μετονομασίας

  // Σάρωση → επιβεβαίωση → καταχώρηση. Καμία χειροκίνητη φόρμα, κανένας διακόπτης.
  // Ανοιχτή από την αρχή όταν περιμένουν προσχέδια από προηγούμενη επίσκεψη:
  // μη αποθηκευμένα, ή σαρώσεις που απέτυχαν και ο χρήστης πρέπει να τις δει.
  // Τα αποθηκευμένα καθαρίζονται παρακάτω.
  const [showUpload, setShowUpload] = useState(() => draftStore.get(draftKey).some(d => d.status !== 'saved'));
  // ΤΟ `uploadMin` ΕΦΥΓΕ. Ηταν ΤΡΙΤΗ κατάσταση της ίδιας κάρτας —ανοιχτή,
  // ελαχιστοποιημένη, κλειστή— και το «×» οδηγούσε στη μεσαία: ο χρήστης
  // πατούσε το σύμβολο που παντού σημαίνει «κλείσε» και έμενε με μια κεφαλίδα
  // πάνω από ένα άδειο κουτί, χωρίς κείμενο, χωρίς περιεχόμενο, να πιάνει
  // ύψος και να μη λέει τίποτα. Δύο καταστάσεις αρκούν και το «×» κάνει αυτό
  // που δηλώνει.
  const [busyHere, setBusy] = useState(false);         // σάρωση ή καταχώρηση σε εξέλιξη
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  // ΣΤΟ ΚΑΤΑΣΤΗΜΑ, ΟΧΙ ΣΕ useState: η καρτέλα ξαναστήνεται σε κάθε αλλαγή
  // καρτέλας ή ακινήτου και οι σαρώσεις είναι ήδη πληρωμένες.
  const drafts = useSyncExternalStore(
    useCallback((cb: () => void) => draftStore.subscribe(draftKey, cb), [draftKey]),
    () => draftStore.get(draftKey),
    () => NO_DRAFTS,
  );
  const setDrafts = useCallback((next: Draft[] | ((prev: Draft[]) => Draft[])) => draftStore.set(draftKey, next), [draftKey]);
  // Οσα αποθηκεύτηκαν δεν ξαναεμφανίζονται στην επόμενη επίσκεψη. Οσα ΑΠΕΤΥΧΑΝ
  // μένουν, με τον λόγο τους, ώσπου να τα βγάλει ο χρήστης: αλλιώς μια σάρωση
  // που δεν διαβάστηκε θα εξαφανιζόταν χωρίς να το μάθει ποτέ. Η ερώτηση πριν
  // από ανανέωση ζει στο ίδιο το κατάστημα και δεν μετρά τα αποτυχημένα.
  useEffect(() => { draftStore.prune(draftKey, d => d.status !== 'saved'); }, [draftKey]);
  // Το τοπικό `busy` χάνεται με την καρτέλα· η σάρωση που τρέχει ακόμη όχι.
  const busy = busyHere || isWorking(drafts);
  const fileRef = useRef<HTMLInputElement>(null);
  // ΤΟ «ΑΝΕΒΑΣΜΑ» ΜΙΑΣ ΕΓΓΡΑΦΗΣ ΕΧΕΙ ΔΙΚΟ ΤΟΥ ΠΕΔΙΟ ΑΡΧΕΙΟΥ. Αν μοιραζόταν το
  // `fileRef`, ένα ακυρωμένο παράθυρο επιλογής θα άφηνε τον στόχο να κολλήσει
  // στο επόμενο κανονικό ανέβασμα. Εδώ ο στόχος διαβάζεται μόνο από το δικό του.
  const paperRef = useRef<HTMLInputElement>(null);
  const paperTarget = useRef<PaperTarget | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const fetchAll = useCallback(async () => {
    if (!propertyId) return;
    const [docsRes, expRes, billsRes, invRes] = await Promise.all([
      documents.ofProperty<DocRow>(supabase, propertyId, '*', userId),
      expenses.ledger(supabase, propertyId, { columns: '*' }),
      billStore.ofProperty<BillsRow>(supabase, propertyId, '*', userId),
      inventory.ofProperty<InventoryItemsRow>(supabase, propertyId, '*', userId),
    ]);

    const docs = docsRes;
    // Υπογεγραμμένα URL για τα ανεβασμένα αρχεία (bucket property-files)
    const paths = docs.map(r => r.file_path).filter(Boolean);
    const signedMap: Record<string, string> = {};
    // ΤΟ `error` ΠΕΤΑΓΟΤΑΝ ΚΙ Η ΑΠΟΤΥΧΙΑ ΓΙΝΟΤΑΝ «ΔΕΝ ΕΧΕΙ ΑΡΧΕΙΟ». Οταν η
    // υπογραφή των συνδέσμων αποτύγχανε, το `signed` ερχόταν null: κάθε
    // ανεβασμένο χαρτί έχανε το `url` του κι η οθόνη το εμφάνιζε χωρίς κουμπί
    // «Άνοιγμα», χωρίς μικρογραφία, με τη «Λήψη» σβηστή. Ολα αυτά είναι ακριβώς
    // η όψη ενός στοιχείου που δεν έχει αρχείο, οπότε ο ιδιοκτήτης διάβαζε «το
    // σαρωμένο μου συμβόλαιο δεν είναι εδώ». Τώρα η τρίτη κατάσταση δηλώνεται.
    let linksFailed = false;
    if (paths.length) {
      const { data: signed, error: signErr } = await supabase.storage.from('property-files').createSignedUrls(paths, 60 * 60 * 24);
      linksFailed = !!signErr || !signed;
      signed?.forEach((s, i) => { if (s?.signedUrl) signedMap[paths[i]] = s.signedUrl; });
    }
    // Οι φωτογραφίες εξοπλισμού ζουν στο ιδιωτικό inventory-photos: ίδια υπογραφή
    // με την απογραφή (lib/storage/inventoryPhotos) και ίδια δήλωση αποτυχίας.
    const invPhotos = await signInventoryPhotos(supabase, invRes.map(i => i.photo_url || (Array.isArray(i.photos) ? i.photos[0] : '') || ''));
    if (invPhotos.error) linksFailed = true;
    setLinksWarn(linksFailed);

    const out: RawItem[] = [];

    // 1) property_documents — πρωτογενή αρχεία & φωτογραφίες
    const names = providerNames(docs.map(r => ({ provider: r.supplier, afm: r.provider_afm, createdAt: r.created_at })));
    docs.forEach(r => {
      const img = (r.mime || '').startsWith('image/');
      const isPhoto = r.kind === 'photo';
      out.push({
        id: `doc:${r.id}`, source: 'document',
        title: r.title || r.file_name || (AR ? AR.document : 'Έγγραφο'),
        // Ο καθαρισμένος πάροχος: «ΔΕΗ» και όχι «ΔΕΗ Α.Ε.» ή η εσωτερική
        // ετικέτα «tenant:<id>» που γράφει η καρτέλα του μισθωτή.
        // Το ίδιο ΑΦΜ δίνει το ίδιο όνομα σε όλα τα χαρτιά του ακινήτου.
        provider: resolveProvider(names, r.supplier, r.provider_afm),
        // Οι φωτογραφίες έχουν το δικό τους σταθερό λεξιλόγιο (PHOTO_CATEGORIES).
        kind: isPhoto ? (PHOTO_CATEGORIES.includes(r.category || '') ? r.category! : 'Άλλο') : kindOfShelf(r.category, r.title, r.supplier),
        folderProvider: isPhoto ? null : resolveProvider(names, r.supplier, r.provider_afm),
        nameDate: nameDateOf(r),
        isPhoto,
        // Ημερομηνία ταξινόμησης: έκδοση → doc_date → λήψη. Η έκδοση είναι το
        // πραγματικό γεγονός του παραστατικού και προηγείται.
        date: r.issue_date || r.doc_date || r.created_at,
        // ΤΟ ΠΟΣΟ ΤΟΥ ΧΑΡΤΙΟΥ. Μέχρι σήμερα εδώ έγραφε σταθερά `null` για ΚΑΘΕ
        // σαρωμένο έγγραφο, οπότε η «Καταγεγραμμένη αξία» άθροιζε μόνο κάτοπτρα.
        value: numOrNull(r.amount),
        url: signedMap[r.file_path] ?? null, isImage: img, sizeBytes: r.size_bytes,
        note: [r.notes, periodLabel(r, AR), r.provider_afm ? (AR ? AR.afm(r.provider_afm) : `ΑΦΜ ${r.provider_afm}`) : ''].filter(Boolean).join(' · ') || null,
        category: r.category, raw: { ...r, signedUrl: signedMap[r.file_path] },
      });
    });

    // 2) expenses με επισυναπτόμενο αρχείο (πραγματικές αποδείξεις/τιμολόγια)
    const exp = expRes as ExpensesRow[];
    exp.forEach(e => {
      const url = e.attachment_url;
      if (!url) return; // προτίμηση σε πραγματικά συνημμένα
      out.push({
        id: `exp:${e.id}`, source: 'expense',
        title: e.description || (AR ? AR.receipt : 'Απόδειξη'), provider: e.store_vendor || null,
        kind: refineKind(kindOfExpense(e.category), e.store_vendor, e.description), folderProvider: cleanProvider(e.store_vendor),
        // Δόση δανείου και τραπεζικά: στο Ακίνητο, όχι στις Δαπάνες.
        folder: folderOfExpense(refineKind(kindOfExpense(e.category), e.store_vendor, e.description), e.category, e.description, e.expense_group),
        nameDate: firstDate(e.date), isPhoto: false,
        // Το ίδιο `numOrNull` που χρησιμοποιούν και τα σαρωμένα παραστατικά. Με
        // `any` ο κλάδος `parseFloat(e.amount)` ήταν αόρατα νεκρός: το `amount`
        // είναι `numeric NOT NULL` και έρχεται πάντα ως αριθμός.
        date: e.date || e.created_at || null, value: numOrNull(e.amount),
        url, isImage: /\.(png|jpe?g|webp|gif|heic)$/i.test(url), sizeBytes: null,
        note: e.notes || null, category: e.category || null,
      });
    });

    // 3) bills — εικονικές καρτέλες λογαριασμών (χωρίς αρχείο· ανά πάροχο/ημ/αξία)
    const bills: BillsRow[] = billsRes;
    bills.forEach(b => {
      // Η ΣΤΗΛΗ `category` ΤΩΝ ΛΟΓΑΡΙΑΣΜΩΝ ΔΕΧΕΤΑΙ NULL. Με `any` τα δύο ευρετήρια
      // παρακάτω δέχονταν σιωπηλά `null` ως κλειδί — στην JS αυτό γίνεται η
      // συμβολοσειρά "null", που δεν υπάρχει σε κανέναν από τους δύο χάρτες. Ένας
      // λογαριασμός χωρίς κατηγορία έπεφτε λοιπόν στον φάκελο «Λογαριασμοί» με
      // πάροχο «Λοιποί λογαριασμοί» — σωστό αποτέλεσμα από λάθος δρόμο. Τώρα η
      // απουσία δηλώνεται ρητά και ο μεταγλωττιστής βλέπει το κλειδί.
      const cat = b.category ?? '';
      out.push({
        id: `bill:${b.id}`, source: 'bill',
        // Χωρίς όνομα, ο λογαριασμός παίρνει τον μήνα του: δέκα κάρτες που
        // έγραφαν όλες σκέτο «Λογαριασμός» δεν ξεχώριζαν η μία από την άλλη.
        title: b.name || [(AR ? AR.bill : 'Λογαριασμός'), monthLabel(b.due_date)].filter(Boolean).join(', '),
        label: b.name || null,
        provider: BILL_PROVIDER_LABEL[cat] || (AR ? AR.otherBills : 'Λοιποί λογαριασμοί'),
        // Ο λογαριασμός δεν κρατά πάροχο, μόνο είδος: μπαίνει στον φάκελο του
        // είδους του, στον υποφάκελο «Χωρίς πάροχο».
        kind: BILL_KIND[cat] || 'Λοιπά', folderProvider: null,
        nameDate: firstDate(b.due_date), isPhoto: false,
        date: b.due_date || b.created_at || null,
        value: amountOrNull(b.amount),
        url: null, isImage: false, sizeBytes: null,
        // «ΣΕ ΕΚΚΡΕΜΟΤΗΤΑ» ΓΙΝΕΤΑΙ ΤΕΛΕΙΑ («πιο απλό», 29/11/2026). Η λέξη σε κάθε
        // γραμμή ήταν ο μισός θόρυβος του αρχείου· το «Πληρωμένος» δεν λέγεται.
        note: b.period || null,
        pending: !b.paid,
        category: b.category || null,
      });
    });

    // 4) inventory_items — εγγυήσεις εξοπλισμού
    const inv = invRes;
    inv.forEach(i => {
      if (!i.warranty_expiry && !i.photo_url) return;
      const stored = i.photo_url || (Array.isArray(i.photos) ? i.photos[0] : null) || null;
      const photo = stored ? invPhotos.urls[stored] || null : null;
      out.push({
        id: `inv:${i.id}`, source: 'inventory',
        title: [i.name, i.brand].filter(Boolean).join(' · ') || (AR ? AR.equipment : 'Εξοπλισμός'),
        provider: i.store_vendor || i.brand || null,
        kind: 'Εξοπλισμός', folderProvider: cleanProvider(i.store_vendor || i.brand),
        nameDate: firstDate(i.purchase_date), isPhoto: false,
        date: i.purchase_date || null,
        value: amountOrNull(i.purchase_value),
        url: photo, isImage: !!photo, sizeBytes: null,
        note: [i.warranty_expiry ? (AR ? AR.warrantyUntil(fd(i.warranty_expiry)) : `Εγγύηση έως ${fd(i.warranty_expiry)}`) : null, i.receipt_number ? (AR ? AR.receipt2(i.receipt_number) : `Απόδειξη ${i.receipt_number}`) : null].filter(Boolean).join(' · ') || null,
        category: i.category || null,
      });
    });

    // ΙΔΙΟ ΟΝΟΜΑ ΔΥΟ ΦΟΡΕΣ: _2, _3, κατά σειρά καταχώρησης, σε ΟΛΟ το ακίνητο
    // και όχι στο φιλτραρισμένο σύνολο: ένα φίλτρο δεν αλλάζει όνομα σε αρχείο.
    const enriched = out.map(enrich);
    const unique = uniqueNames(enriched.filter(i => i.raw || i.url)
      .map(i => ({ id: i.id, name: i.fileName, createdAt: i.raw?.created_at ?? i.date })));
    setItems(enriched.map(i => {
      const fileName = unique.get(i.id) ?? i.fileName;
      if (fileName === i.fileName) return i;
      return { ...i, fileName,
        originalName: i.raw?.file_name && i.raw.file_name !== fileName ? i.raw.file_name : null,
        downloadUrl: i.downloadUrl ? i.downloadUrl.replace(/download=[^&]*$/, `download=${encodeURIComponent(fileName)}`) : null };
    }));
    setLoadedFor(propertyId);
  }, [propertyId, supabase, userId, AR]);

  useLoad(fetchAll);
  // Καθάρισε την επιλογή όταν αλλάζει το πλαίσιο πλοήγησης (φάκελος, αναζήτηση).
  // Ήταν effect, άρα έτρεχε και στη φόρτωση — καθαρίζοντας ένα σύνολο που ήταν
  // ήδη άδειο — και σε κάθε αλλαγή φακέλου απέδιδε τη λίστα δύο φορές: μία με
  // τα νέα αρχεία και τις παλιές επιλογές, μία καθαρή.
  const ctx = `${sel}\u0000${query}`;
  const [lastCtx, setLastCtx] = useState(ctx);
  if (ctx !== lastCtx) { setLastCtx(ctx); setSelected(new Set()); }
  // Esc: κλείσιμο lightbox.
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  /* ══════════════════════════════════════════════════════════════════════
     Η ΡΟΗ: φωτογραφία → αναγνώριση → επιβεβαίωση → καταχώρηση παντού.
     Τι έφυγε από εδώ και γιατί:
       • Ο διακόπτης «Αυτόματη αναγνώριση (AI)» — δεν είναι επιλογή, είναι η ροή.
       • Ο διακόπτης Έγγραφο/Φωτογραφία — το AI τα ξεχωρίζει (scanFile).
       • Τα πέντε πεδία χειροκίνητης καταχώρησης — η αναγνώριση τα γράφει και ο
         χρήστης τα διορθώνει στην οθόνη επιβεβαίωσης, όπου φαίνεται και τι λείπει.
       • Οι ~90 σταθεροί πάροχοι και τα 13 regex: υπήρχαν αποκλειστικά για το
         datalist της πληκτρολόγησης. Ο πάροχος διαβάζεται από το χαρτί και η
         κατηγορία προκύπτει από τους MATCHERS του lib/billing/parse.ts.
     ══════════════════════════════════════════════════════════════════════ */

  const patch = (id: string, p: Partial<Draft>) =>
    setDrafts(ds => ds.map(d => (d.id === id ? { ...d, ...p } : d)));
  const patchDoc = (id: string, p: Partial<ScannedDoc>) =>
    setDrafts(ds => ds.map(d => (d.id === id && d.doc ? { ...d, doc: { ...d.doc, ...p } } : d)));

  // Σάρωση παρτίδας. Ακολουθιακά (concurrency 1) ώστε να μη φουσκώνει το κόστος
  // των AI κλήσεων ούτε να πιέζεται η βάση.
  const handleFiles = async (fileList: FileList | File[], target?: PaperTarget) => {
    const files = Array.from(fileList);
    if (!files.length || !propertyId || busy) return;
    setMsg(null); setShowUpload(true); setBusy(true);
    const fresh: Draft[] = files.map((f, i) => ({
      id: `${Date.now()}_${i}_${f.name}`, file: f, status: 'pending',
      kind: 'document', category: target ? shelfForKind(target.kind) : 'Άλλο Έγγραφο', open: false, target,
    }));
    // Προσθήκη, όχι αντικατάσταση: το «Πρόσθεσε κι άλλα» δεν σβήνει όσα ήδη
    // περιμένουν επιβεβαίωση ή απάντηση συμφωνίας.
    setDrafts(ds => [...ds, ...fresh]);

    for (const d of fresh) {
      if (d.file.size > MAX_SCAN_MB * 1024 * 1024) {
        patch(d.id, { status: 'failed', scanError: 'big' });
        continue;
      }
      // Ο,ΤΙ ΔΕΝ ΧΩΡΑΕΙ ΣΤΟΝ ΦΑΚΕΛΟ ΣΤΑΜΑΤΑ ΕΔΩ, πριν από ανάγνωση που μετρά
      // σάρωση και πριν από ανέβασμα που ο κάδος θα απέρριπτε (Word, Excel,
      // CSV, όταν φτάνουν με μεταφορά και όχι από το πεδίο).
      const noFolder = notForFolder(d.file);
      if (noFolder) {
        patch(d.id, { status: 'failed', scanError: 'format', scanErrorText: noFolder });
        continue;
      }
      patch(d.id, { status: 'scanning' });
      let r: Awaited<ReturnType<typeof scanFile>>;
      try { r = await scanFile(d.file); } catch { patch(d.id, { status: 'failed', scanError: 'unreadable' }); continue; }
      // Το σφάλμα που πετιέται δεν αφήνει προσχέδιο «σε εξέλιξη» για πάντα:
      // τα προσχέδια ζουν πια πέρα από την καρτέλα και θα κλείδωναν τα κουμπιά.
      if (r.kind === 'photo' && r.photo && !d.target) {
        patch(d.id, { status: 'ready', kind: 'photo', category: r.photo.category, photoTitle: r.photo.title || '', open: !r.photo.title });
      } else if (r.error === 'format') {
        // ΤΟ ΑΡΧΕΙΟ ΚΡΑΤΑ ΚΑΙ Ο,ΤΙ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ. Η φωτογραφία HEIC έφευγε
        // προς ανάγνωση, γύριζε «η υπηρεσία δεν απάντησε» και δεν
        // αρχειοθετούνταν ποτέ, ενώ ο κάδος τη δέχεται. Μπαίνει στον Φάκελο,
        // στο ράφι που θα διαλέξει ο χρήστης, χωρίς ανάγνωση.
        patch(d.id, { status: 'ready', kind: 'document', doc: undefined, scanError: 'format', scanErrorText: r.errorText, open: false });
      } else if (r.doc) {
        const cat = archiveCategoryFor(r.doc);
        const v = validateDoc(r.doc);
        // Ανοίγουμε αυτόματα όσα έχουν έλλειψη ή άκυρη τιμή: ο χρήστης βλέπει
        // αμέσως τι δεν διαβάστηκε, χωρίς να ψάξει.
        patch(d.id, { status: 'ready', kind: 'document', doc: r.doc, category: d.target ? d.category : cat, open: v.blocking.length + v.invalid.length + v.recommended.length > 0 });
      } else if (d.target) {
        // Το χαρτί μιας εγγραφής αρχειοθετείται και χωρίς ανάγνωση.
        patch(d.id, { status: 'ready', kind: 'document', doc: undefined, open: false });
      } else {
        patch(d.id, { status: 'failed', scanError: r.error || 'unreadable', scanErrorText: r.errorText });
      }
    }
    setBusy(false);
  };

  // Μόνο το πρωτότυπο, στον Φάκελο. Για ό,τι δεν διαβάζεται αλλά αποθηκεύεται
  // (HEIC) και για την απόδειξη που ο χρήστης κρίνει ότι υπάρχει ήδη: το χαρτί
  // μένει, η δεύτερη δαπάνη όχι. Με τα στοιχεία της ανάγνωσης όταν υπάρχουν.
  const archiveOnly = async (d: Draft) => {
    patch(d.id, { status: 'saving', errorText: undefined });
    const plan = d.doc ? planDocSave(d.doc, athensToday()).archive : undefined;
    const input = plan
      ? archiveInputFrom({ ...plan, category: d.category }, d.file, propertyId, userId, plan.title || d.doc?.provider)
      : { file: d.file, propertyId, userId, kind: d.kind, category: d.category, title: (d.photoTitle || '').trim() || d.file.name };
    // Ό,τι διαβάστηκε από το χαρτί μένει· τα κενά από την εγγραφή (folders.ts `fillFromRecord`).
    const t = d.target;
    const r = await archiveScannedFile(t ? { ...input, kind: 'document', ...fillFromRecord(input, t) } : input)
      .catch(() => ({ ok: false as const }));
    patch(d.id, r.ok
      ? { status: 'saved', saved: [navLabel('documents')], open: false, ask: undefined, duplicate: undefined }
      : { status: 'error', errorText: (AR ? AR.notSavedTryAgain : `Δεν αποθηκεύτηκε. ${RETRY}`) });
    // Το χαρτί γράφει άλλο ποσό από τον λογαριασμό: η γραμμή μένει στο «Λείπει
    // το χαρτί» και ο χρήστης μαθαίνει γιατί, με τα δύο ποσά.
    const diff = r.ok && t ? amountMismatch(input, t) : null;
    if (diff) notify((AR ? AR.paperSaysBillSays : mismatchText)(fe(diff.paper), fe(diff.record), t!.source), { duration: MISMATCH_MS });
    return r.ok;
  };

  // Καταχώρηση ενός σχεδίου. Για παραστατικό περνά από τη ΜΙΑ μηχανή (γράφει
  // Αρχείο + Λογαριασμούς + Δαπάνες + Ημερολόγιο…). Για φωτογραφία, μόνο Αρχείο.
  // `next`: οι απαντήσεις ως τώρα· κενό σε νέα καταχώρηση.
  const commitDraft = async (d: Draft, next: CommitAnswers = {}) => {
    if (d.kind === 'photo' || !d.doc || d.target) return archiveOnly(d);
    patch(d.id, { status: 'saving', errorText: undefined });
    let r: Awaited<ReturnType<typeof commitScannedDoc>>;
    try {
      r = await commitScannedDoc({
        doc: d.doc, file: d.file, propertyId, userId, archiveCategory: d.category, ...next,
      });
    } catch {
      patch(d.id, { status: 'error', errorText: (AR ? AR.notSavedTryAgain : `Δεν αποθηκεύτηκε. ${RETRY}`) });
      return false;
    }
    // Ερώτηση ή πιθανή διπλοεγγραφή: τίποτα δεν γράφτηκε, ρωτάμε. ΔΕΝ είναι
    // αποτυχία και δεν λέγεται «δοκίμασε ξανά».
    const q = openQuestion(r);
    if (q.ask || q.duplicate) {
      patch(d.id, { status: 'ready', ask: q.ask ?? undefined, duplicate: q.duplicate || undefined, answers: next, open: true });
      return false;
    }
    if (r.error || !r.saved.length) {
      patch(d.id, { status: 'error', errorText: (AR ? AR.notSavedTryAgain : `Δεν αποθηκεύτηκε. ${RETRY}`) });
      return false;
    }
    patch(d.id, { status: 'saved', saved: r.saved, failed: r.failed, open: false, ask: undefined, duplicate: undefined });
    return true;
  };

  // «Καταχώρηση όλων»: σταματά σε όποιο χρειάζεται απάντηση, δεν μαντεύει.
  const commitAll = async () => {
    setBusy(true); setMsg(null);
    let ok = 0, pending = 0;
    for (const d of drafts) {
      if (d.status === 'saved' || d.status === 'failed') continue;
      // Όσα περιμένουν απάντηση συμφωνίας ΔΕΝ τα κρίνουμε εμείς εκ νέου: ο χρήστης
      // ρωτήθηκε και δεν έχει απαντήσει. Το «καταχώρηση όλων» δεν απαντά για αυτόν.
      if (d.ask || d.duplicate) { pending++; continue; }
      const done = await commitDraft(d);
      if (done) ok++; else pending++;
    }
    setBusy(false);
    fetchAll();
    setMsg(ok === 0 && pending === 0
      ? { text: (AR ? AR.nothingWasRecorded : 'Τίποτα δεν καταχωρήθηκε'), error: true }
      : pending
        ? { text: (AR ? AR.recordedNeedAnAnswer(ok, pending) : `${ok} καταχωρήθηκαν · ${pending} χρειάζονται απάντηση ή διόρθωση`), error: false }
        : { text: ok === 1 ? (AR ? AR.recorded : 'Καταχωρήθηκε') : (AR ? AR.recorded2(ok) : `${ok} καταχωρήθηκαν`), error: false });
  };

  const clearDrafts = () => { setDrafts([]); setMsg(null); };

  const del = async (it: Item) => {
    if (!it.raw) return;
    // Ο έλεγχος της σημαίας ΠΡΕΠΕΙ να μείνει ΠΡΙΝ το await: αν ο διάλογος καλούνταν
    // πρώτος και ελεγχόταν μετά, θα εμφανιζόταν και σε όσους τον έχουν απενεργοποιήσει
    // στις προτιμήσεις — λειτουργικά «σωστό», σιωπηλά λάθος ως προς την επιλογή τους.
    if (prefs.confirmBeforeDelete && !(await confirmDialog((AR ? AR.deleteThisFilePermanently : 'Να διαγραφεί οριστικά αυτό το αρχείο;'), { tone: 'negative', confirmLabel: (AR ? AR.delete : 'Διαγραφή') }))) return;
    // Η ΓΡΑΜΜΗ ΠΡΩΤΑ, ΤΟ ΑΡΧΕΙΟ ΜΕΤΑ. Ηταν ανάποδα: το αντικείμενο έφευγε από
    // την αποθήκευση και ΜΟΝΟ ΜΕΤΑ διαγραφόταν η γραμμή. Οταν αποτύγχανε το
    // δεύτερο βήμα, ο χρήστης διάβαζε «Το αρχείο δεν διαγράφηκε», έβλεπε τη
    // γραμμή στη θέση της και θεωρούσε το σαρωμένο μισθωτήριο ασφαλές. Ηταν
    // ήδη χαμένο, οριστικά.
    //
    // Ανάποδα, η αποτυχία αφήνει γραμμή ΚΑΙ αρχείο σύμφωνα: το μήνυμα λέει την
    // αλήθεια και η επόμενη προσπάθεια βρίσκει τα δύο στη θέση τους.
    if (!await saved('Το αρχείο δεν διαγράφηκε', documents.remove(supabase, it.raw.id), onFail(AR?.theFileWasnT))) return;
    // Και το αντικείμενο φεύγει τώρα. Αν αποτύχει ΑΥΤΟ, μένει ορφανό στην
    // αποθήκευση: ο χρήστης δεν το βλέπει πουθενά και δεν του λέμε ψέματα.
    const { error: gone } = await supabase.storage.from('property-files').remove([it.raw.file_path]);
    if (gone) notifyError((AR ? AR.theRowIsGone : 'Η γραμμή αφαιρέθηκε. Το αρχείο της δεν σβήστηκε.'));
    if (lightbox?.id === it.id) setLightbox(null);
    fetchAll();
  };

  // ── Διαχείριση (μετονομασία / διόρθωση αναγνώρισης / μαζικές ενέργειες) ──
  // Ενημερώνει μόνο ανεβασμένα αρχεία (property_documents)· τα κατοπτρικά
  // στοιχεία (Έξοδα/Λογαριασμοί/Απογραφή) διαχειρίζονται στην πηγή τους.
  // Η άμυνα για στήλη που δεν υπάρχει ακόμη στη βάση ζει στο στρώμα, μαζί με τη
  // λίστα των προαιρετικών στηλών — ήταν γραμμένη εδώ και άλλες τρεις φορές αλλού.
  // ΤΟ ΣΦΑΛΜΑ ΔΕΝ ΚΑΤΑΠΙΝΕΤΑΙ. Η απάντηση της βάσης αγνοούνταν και το παράθυρο
  // έκλεινε σαν να έγινε η αλλαγή· ο χρήστης έβλεπε τον παλιό τίτλο χωρίς
  // εξήγηση. Τώρα λέγεται και το παράθυρο μένει ανοιχτό με ό,τι έγραψε.
  const updateDocs = async (its: Item[], p: Record<string, unknown>): Promise<boolean> => {
    const ok = await saved('Η αλλαγή δεν αποθηκεύτηκε', documents.update(supabase, its.filter(i => i.raw).map(i => i.raw!.id), p), onFail(AR?.theChangeWasnT));
    if (ok) fetchAll();
    return ok;
  };
  // Το σήμα του συνόλου ΕΝΦΙΑ φεύγει όταν ο τίτλος αλλάξει έτος (renamePatch).
  const applyRename = async (title: string) => {
    if (!renameItem || !title.trim()) { setRenameItem(null); return; }
    if (await updateDocs([renameItem], renamePatch(renameItem.raw?.title, title, renameItem.raw?.statement_total))) setRenameItem(null);
  };
  const applyFix = async (p: Record<string, unknown>) => {
    if (fixItems?.length && !await updateDocs(fixItems, p)) return;
    setFixItems(null); setSelected(new Set());
  };

  const toggleSel = (id: string) => setSelected(p => { return toggleIn(p, id); });
  const selItems = useMemo(() => items.filter(i => selected.has(i.id)), [items, selected]);
  const selDocs = useMemo(() => selItems.filter(i => i.raw && i.raw.kind === 'document'), [selItems]);
  const selRaw = useMemo(() => selItems.filter(i => i.raw), [selItems]);
  const bulkDelete = async () => {
    if (!selRaw.length) return;
    // Το `selRaw` είναι const αυτού του render, άρα το closure το έχει ήδη «παγώσει»:
    // ό,τι διαγραφεί μετά το await είναι ακριβώς όσα μέτρησε το μήνυμα. Επιπλέον ο
    // διάλογος έχει δικό του scrim, οπότε η επιλογή δεν αλλάζει όσο ρωτάει.
    if (prefs.confirmBeforeDelete && !(await confirmDialog((AR ? AR.deleteFiles(selRaw.length) : `Να διαγραφούν οριστικά ${selRaw.length} ${selRaw.length === 1 ? 'αρχείο' : 'αρχεία'};`), { tone: 'negative', confirmLabel: (AR ? AR.delete : 'Διαγραφή') }))) return;
    // Η ΙΔΙΑ ΣΕΙΡΑ ΜΕ ΤΗ ΜΟΝΑΔΙΚΗ ΔΙΑΓΡΑΦΗ: γραμμές πρώτα, αρχεία μετά.
    if (!await saved('Τα αρχεία δεν διαγράφηκαν',
      documents.removeMany(supabase, selRaw.map(i => i.raw!.id)), onFail(AR?.theFilesWerenT))) return;
    const { error: gone } = await supabase.storage.from('property-files').remove(selRaw.map(i => i.raw!.file_path));
    if (gone) notifyError((AR ? AR.theRowsAreGone : 'Οι γραμμές αφαιρέθηκαν. Κάποια αρχεία τους δεν σβήστηκαν.'));
    setSelected(new Set()); fetchAll();
  };
  // ΕΝΑ ΕΝΑ, ΟΧΙ ΠΑΡΑΘΥΡΟ ΑΝΑ ΑΡΧΕΙΟ. Το `window.open` ανά αρχείο περνούσε
  // μόνο το πρώτο από τον φραγμό αναδυόμενων· τα υπόλοιπα χάνονταν σιωπηλά. Και
  // αυτή είναι η διαδρομή που δείχνουν η εξαγωγή και η διαγραφή λογαριασμού.
  const [downloading, setDownloading] = useState(false);
  const bulkDownload = async () => {
    if (downloading) return;
    const files = selItems.filter(i => i.url).map(i => {
      const path = i.raw?.file_path;
      return {
        url: i.url!, name: i.fileName,
        // Μόνο τα αρχεία του Φακέλου ξέρουμε να τα ξαναϋπογράψουμε.
        resign: path ? async () => (await supabase.storage.from('property-files').createSignedUrl(path, 60 * 10)).data?.signedUrl ?? null : undefined,
      };
    });
    if (!files.length) return;
    setDownloading(true);
    const r = await downloadInTurn(files);
    setDownloading(false);
    if (r.failed.length) notifyError(r.failed.length === 1 ? (AR ? AR.didnTDownloadTry(r.failed[0]) : `Το «${r.failed[0]}» δεν κατέβηκε. ${RETRY}`) : (AR ? AR.filesDidnTDownload(r.failed.length) : `${r.failed.length} αρχεία δεν κατέβηκαν. ${RETRY}`));
    // «Ξεκίνησε», όχι «κατέβηκαν»: ο περιηγητής μπορεί να ζητήσει άδεια για
    // πολλές λήψεις και η εφαρμογή δεν μαθαίνει την απάντηση.
    else notifyOk(r.ok === 1 ? (AR ? AR.theFileDownloadStarted : 'Η λήψη του αρχείου ξεκίνησε') : (AR ? AR.downloadOfFilesStarted(r.ok) : `Η λήψη ${r.ok} αρχείων ξεκίνησε`));
  };

  /* ── Παράγωγα δεδομένα ─────────────────────────────────────────────────── */

  // ── Η ΑΝΕΞΑΡΤΗΤΗ ΑΠΟΔΕΙΞΗ: πόσα λένε ΤΑ ΔΙΚΑ ΜΟΥ ΧΑΡΤΙΑ ────────────────────
  // Αθροίζει ΜΟΝΟ σαρωμένα/ανεβασμένα παραστατικά (source 'document'), όχι τα
  // κάτοπτρα Εξόδων/Λογαριασμών — αλλιώς δεν θα ήταν ανεξάρτητη απόδειξη αλλά
  // επανάληψη των ίδιων καταχωρήσεων. Λέει επίσης πόσα χαρτιά ΔΕΝ έχουν ποσό,
  // ώστε το σύνολο να μη διαβάζεται ως πλήρες όταν δεν είναι.


  const q = query.trim().toLowerCase();

  // Το ΕΝΑ φιλτραρισμένο σύνολο. Αναζήτηση και όψεις μαζί — δεν υπάρχει πια
  // ξεχωριστή «κατάσταση αναζήτησης» που παρέκαμπτε τα φίλτρα.
  // ΕΝΑΣ ΜΕΤΡΗΤΗΣ ΣΕ ΜΗΝΕΣ ΚΑΙ ΦΑΚΕΛΟΥΣ. Ηταν «20 αρχεία» στους Μήνες και «6»
  // στους Φακέλους: οι Μήνες μετρούσαν και τους λογαριασμούς χωρίς χαρτί.
  // Μετρούν πια μόνο τα αρχεία (folders.ts `splitPaper`), σε σύνοψη, φίλτρα,
  // μήνες, δέντρο και Excel: ένα σύνολο (`pool`), ένα φιλτραρισμένο (`visible`).
  //
  // ΟΙ ΕΓΓΡΑΦΕΣ ΧΩΡΙΣ ΧΑΡΤΙ ΔΕΝ ΦΙΛΤΡΑΡΟΝΤΑΙ. Είναι μία κλειστή ομάδα «Λείπει το
  // χαρτί» στο τέλος των μηνών, χωρίς τις εγγραφές που το χαρτί τους ήδη
  // ανέβηκε. Με ενεργό φίλτρο ή αναζήτηση η ομάδα δεν φαίνεται: το αποτέλεσμα
  // είναι αρχεία και ο αριθμός των φίλτρων (`resultCount`) μετρά αυτά.
  const paper = useMemo(() => splitPaper(items), [items]);
  const pool = paper.files;
  const visible = useMemo(() => applyFilters(pool, sel, query), [pool, sel, query]);

  // Ομαδοποίηση στον χρόνο: ο μόνος άξονας που ο ιδιοκτήτης έχει πάντα στο μυαλό
  // του. Ξέρει περίπου πότε ήρθε ένα χαρτί, ακόμη κι όταν δεν θυμάται πώς το είπε.
  // Το `now` παράγεται εδώ και όχι μέσα στη συνάρτηση, ώστε εκείνη να είναι καθαρή.
  const groups = useMemo(() => groupByMonth(visible, new Date()), [visible]);
  // Το δέντρο διαβάζει τον πάροχο του ΦΑΚΕΛΟΥ (με ΑΦΜ και ΑΑΔΕ), όχι την
  // ετικέτα του chip· και τον φάκελο που όρισε η πηγή (δάνεια στο Ακίνητο).
  const tree = useMemo(() => folderTree(visible.map(i => ({
    ...i, provider: i.folderProvider, periodLabel: i.raw ? periodLabel(i.raw, AR) || null : null,
  }))), [visible, AR]);

  // Οι διαθέσιμες επιλογές κάθε όψης, με μετρητές. Κρύβουμε όψη που δεν προσφέρει
  // πραγματική επιλογή: με μία μόνη τιμή, το φίλτρο δεν φιλτράρει τίποτα και θα
  // ήταν κουμπί που δεν κάνει τίποτα. Το ίδιο και η «Προέλευση» όταν χωρίζει
  // τα αρχεία ακριβώς όπως η «Κατηγορία»: δύο φίλτρα με ένα αποτέλεσμα.
  const facets = useMemo(() => FACET_KEYS
    .filter(key => key !== 'source')
    .map(key => ({ key, options: facetOptions(pool, key, sel, query) }))
    // Η «Προέλευση» δεν είναι πια φίλτρο της γραμμής: τρία dropdown, είδος,
    // πάροχος, έτος. Η πηγή φαίνεται ακόμη πάνω σε κάθε αρχείο.
    // Και τα τρία φαίνονται πάντα, ώστε η γραμμή να μην αλλάζει σχήμα με κάθε
    // φίλτρο· ένα φίλτρο χωρίς επιλογές μένει ανενεργό.
    ,
    [pool, sel, query]);

  // ΕΝΑ ΣΥΝΟΛΟ, ΟΧΙ ΔΥΟ. Η σελίδα έδειχνε «Ανεβασμένα παραστατικά 944,40€»
  // σε κάρτα και «σύνολο ποσών στη λίστα 2.947,40€» δύο γραμμές πιο κάτω. Το
  // δεύτερο πρόσθετε μαζί τα χαρτιά ΚΑΙ τα κάτοπτρά τους (λογαριασμοί,
  // δαπάνες), δηλαδή μετρούσε τη ΔΕΗ δύο φορές όταν υπήρχε και το χαρτί της.
  // Μένει το πρώτο, που ακολουθεί πλέον τα φίλτρα.
  const papers = useMemo(() => {
    const docs = visible.filter(i => i.source === 'document');
    const withAmount = docs.filter(i => i.value != null);
    return { sum: sumValues(withAmount), withAmount: withAmount.length, missing: docs.length - withAmount.length };
  }, [visible]);
  const filterFacets = facets.map(f => ({ key: f.key, label: AR ? AR.facets[f.key] : FACET_LABEL[f.key], options: f.options }));
  const filtering = !isSelectionEmpty(sel) || !!q;
  const showValue = useArchiveShow();
  // Οι γραμμές «Λείπει το χαρτί»: το όνομα χωρίς τον μήνα (η ημερομηνία γράφεται
  // δίπλα), ο λογαριασμός χωρίς δικό του όνομα με το είδος του («Ρεύμα»).
  const missing: MissingEntry[] = useMemo(() => (filtering ? [] : paper.missing.slice().sort(byDateDesc).map(i => ({
    id: i.id, value: i.value, date: i.date,
    name: i.source === 'bill' ? (i.label || showValue(i.kind)) : i.title,
  }))), [filtering, paper.missing, showValue]);
  // «Ανέβασμα»: ο εξοπλισμός ανοίγει το αντικείμενό του στην καρτέλα του, με το
  // πεδίο της φωτογραφίας· ο λογαριασμός διαλέγει αρχείο που μπαίνει στο Αρχείο
  // με το είδος, το ποσό και την ημερομηνία του (PaperTarget).
  const uploadFor = (id: string) => {
    const it = items.find(x => x.id === id); if (!it || busy) return;
    if (it.source === 'inventory') {
      askForPhoto(propertyId, id.replace(/^inv:/, ''));
      window.location.hash = formatNavHash({ tab: 'inventory', propertyId });
      return;
    }
    // Εδώ φτάνει μόνο λογαριασμός: ο εξοπλισμός ανεβάζει το χαρτί του στην καρτέλα του.
    paperTarget.current = { kind: it.kind, value: it.value, date: it.date, source: 'bill' };
    paperRef.current?.click();
  };

  /* ── UI helpers ────────────────────────────────────────────────────────── */


  // Η αξία φεύγει ως ΑΡΙΘΜΟΣ: το φύλλο αθροίζεται στα χέρια του λογιστή. Ως
  // κείμενο «1.234,56€» έδειχνε σωστά και έβγαζε άθροισμα μηδέν.
  const exportCsv = () => downloadTableXlsx('Αρχείο εγγράφων', {
    title: 'Αρχείο εγγράφων',
    headers: ['Όνομα αρχείου', 'Περιγραφή', 'Φάκελος', 'Πάροχος', 'ΑΦΜ παρόχου', 'Ημερομηνία', 'Περίοδος από', 'Περίοδος έως', 'Αξία (€)', 'Πηγή'],
    // ΜΟΝΟ ΑΡΧΕΙΑ, όπως ο μετρητής: «6 αρχεία» στην οθόνη, έξι γραμμές στο φύλλο.
    // Οι λογαριασμοί χωρίς χαρτί έβγαιναν με επινοημένο «όνομα αρχείου».
    rows: pool.slice().sort(byDateDesc).map(i => [
      i.fileName, i.title, folderLabel(i.folder), i.provider || '', i.raw?.provider_afm || '',
      i.date ? fd(i.date) : '', i.raw?.period_from || '', i.raw?.period_to || '',
      i.value ?? '', ORIGIN_LABEL[i.source] || navLabel('documents'),
    ]),
  });

  // Ενιαίο σημείο ανεβάσματος — ζει στο PageTitle (ή στη γραμμή εργαλείων όταν embedded).
  // «ΝΕΟ ΑΡΧΕΙΟ», ΟΠΩΣ «ΝΕΟΣ ΕΝΟΙΚΙΑΣΤΗΣ» ΚΑΙ «ΝΕΑ ΔΑΠΑΝΗ». Το «Καταχώρηση
  // αρχείου» ήταν το μόνο κύριο κουμπί κεφαλίδας με άλλο ρήμα και στα 390 δεν
  // χωρούσε στο μισό πλάτος: έσπαγε σε δύο σειρές δίπλα στο «Εξαγωγή Excel».
  const uploadBtn = (
    <Btn variant="primary" className="ds-cta" onClick={() => setShowUpload(s => !s)}>
      <svg aria-hidden="true" {...S} width={15} height={15}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>{AR ? AR.newFile : 'Νέο αρχείο'}</Btn>
  );
  // Όταν το αρχείο είναι κενό, το κουμπί ζει ΜΟΝΟ στην κενή κατάσταση
  // (κεντρικό CTA) — αποφεύγουμε διπλότυπο κουμπί στην κεφαλίδα.
  // ΧΩΡΙΣ ΠΕΡΙΤΥΛΙΓΜΑ. Το PageTitle δίνει ήδη flex, κενό 8 και αναδίπλωση στις
  // ενέργειές του· σε τηλέφωνο τις στήνει σε πλέγμα δύο στηλών. Ενα δεύτερο
  // flex από μέσα ακύρωνε το πλέγμα, γιατί τα κουμπιά έπαυαν να είναι παιδιά του.
  // ΕΝΑ ΚΥΡΙΟ, ΤΑ ΥΠΟΛΟΙΠΑ ΣΤΟ «⋯» (αξιολόγηση σχεδίασης 3). «Εξαγωγή Excel» και
  // «Νέο αρχείο» είχαν το ίδιο πλάτος, μισό μισό στα 390: η εξαγωγή διαβαζόταν
  // ως ισότιμη επιλογή με την καταχώρηση. Μαζί της πάει και η εναλλαγή πλέγμα
  // ή λίστα, που ήταν τρίτη ράγα με εικονίδια στη σειρά των εργαλείων.
  const moreItems = [
    { key: 'xlsx', label: (AR ? AR.exportToExcelIn : 'Εξαγωγή σε Excel'), onClick: exportCsv },
    ...(showTool('view', items.length) && arrange === 'month'
      ? [{ key: 'view', label: view === 'grid' ? (AR ? AR.viewAsList : 'Προβολή σε λίστα') : (AR ? AR.viewAsGrid : 'Προβολή σε πλέγμα'), onClick: () => setView(view === 'grid' ? 'list' : 'grid') }]
      : []),
  ];
  const headerActions = items.length > 0 ? (
    <>
      <ActionMenu iconOnly label={AR ? AR.more : 'Περισσότερα'} items={moreItems} />
      {uploadBtn}
    </>
  ) : null;
  const fileActions = (showFolder: boolean): FileActions => ({
    view, showFolder, selected,
    onToggleSel: toggleSel, onOpenLightbox: setLightbox,
    onDelete: del, onRename: setRenameItem, onFix: it => setFixItems([it]),
  });

  // Η ΓΡΑΜΜΗ ΣΥΝΟΨΗΣ ΕΓΙΝΕ ΥΠΟΤΙΤΛΟΣ ΤΗΣ ΣΕΛΙΔΑΣ (σύστημα «Χαρτί», 11/12/2026):
  // πλήθος αρχείων και άθροισμα παραστατικών, κάτω από τον τίτλο που αφορούν.
  const summary = !loading && items.length > 0 ? (
    <span className="ad-summary" title={AR ? AR.paperSum(fn(papers.withAmount), papers.missing ? fn(papers.missing) : null) : `Άθροισμα των ανεβασμένων παραστατικών που φαίνονται: ${fn(papers.withAmount)} με ποσό${papers.missing ? `, ${fn(papers.missing)} χωρίς` : ''}.`}>
      <span className="ad-summary-count">
        {visible.length === pool.length
          ? (AR ? AR.filesCount(fn(pool.length), pool.length === 1) : `${fn(pool.length)} ${pool.length === 1 ? 'αρχείο' : 'αρχεία'}`)
          : (AR ? AR.ofFiles(fn(visible.length), fn(pool.length)) : `${fn(visible.length)} από ${fn(pool.length)} αρχεία`)}
      </span>
      {papers.sum > 0 && <>{AR ? AR.documents : ' · παραστατικά '}<span className="ad-summary-num">{money(papers.sum)}</span></>}
    </span>
  ) : undefined;

  return (
    <Paper>
      {/* Τα στυλ του Αρχείου: μόνο εδώ, όχι σε κάθε σελίδα (archive/styles.ts). */}
      <style>{ARCHIVE_CSS}</style>
      <input ref={paperRef} type="file" accept={FOLDER_ACCEPT} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1}
        onChange={e => { if (e.target.files?.length) handleFiles(e.target.files, paperTarget.current ?? undefined); paperTarget.current = null; e.target.value = ''; }}/>
      {/* ΤΟ ΟΝΟΜΑ ΕΛΕΓΕ ΤΟ ΕΝΑ ΤΡΙΤΟ. Η καρτέλα λεγόταν «Αρχείο» και κάτω από
          τα χαρτιά στέκουν οι επαφές του ακινήτου και ο εξοπλισμός του: ο
          συνεργάτης που άλλαξε τον λέβητα, η εγγύηση του πλυντηρίου, το
          πρωτόκολλο παράδοσης. Κανένα από τα δύο δεν είναι «αρχείο».
          Ο φάκελος του ακινήτου είναι ο όρος που χρησιμοποιεί ήδη η αγορά για
          ακριβώς αυτό: τα χαρτιά, οι άνθρωποι και τα πράγματά του. */}
      {!embedded && (
        <PaperHead title={SH ? SH.nav.documents : navLabel('documents')} sub={summary}
          actions={headerActions}/>
      )}

      {/* ΔΕΝ ΥΠΑΡΧΕΙ ΣΕΙΡΑ ΠΛΑΚΙΔΙΩΝ ΕΔΩ ΚΑΙ ΕΙΝΑΙ ΣΚΟΠΙΜΟ.
          Τύπωνε «Σύνολο αρχείων · Έγγραφα · Φωτογραφίες · Κατηγορίες» — και τα
          τέσσερα απαντιούνται ήδη παρακάτω, καλύτερα: η γραμμή εργαλείων λέει
          το πλήθος ΑΚΟΛΟΥΘΩΝΤΑΣ τα φίλτρα και οι όψεις δίνουν το πλήθος κάθε
          κατηγορίας πάνω στο ίδιο το κουμπί που τη φιλτράρει. Το πλακίδιο έλεγε
          τον ίδιο αριθμό ακίνητο, δίπλα σε έναν ζωντανό — και σε άδειο ακίνητο
          τέσσερα μηδενικά πάνω από ένα «δεν έχεις κανένα χαρτί».
          Το μόνο που ΔΕΝ λεγόταν αλλού, η αξία των παραστατικών, ζει τώρα στην
          κάρτα «ανά έτος» — δίπλα στην ανάλυσή της, όχι μακριά της. */}

      {/* Η ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΠΟΥ ΕΛΕΙΠΕ. Στην αποτυχία υπογραφής των συνδέσμων η
          οθόνη δεν έλεγε τίποτα: τα ανεβασμένα χαρτιά έδειχναν σκέτα, χωρίς
          «Άνοιγμα» κι με τη «Λήψη» ανενεργή, σαν να μην είχαν ποτέ αρχείο.
          Τώρα ο χρήστης ξέρει ότι φταίει η στιγμή, όχι το αρχείο του. */}
      {linksWarn && <InfoBanner tone="warning">{AR ? AR.uploadedFilesCanT : 'Τα ανεβασμένα αρχεία δεν μπορούν να ανοίξουν αυτή τη στιγμή: η προετοιμασία των συνδέσμων δεν ολοκληρώθηκε. Όπου λείπει το «Άνοιγμα», δεν σημαίνει ότι λείπει το αρχείο· ανοίγει ξανά σε λίγο.'}</InfoBanner>}

      {/* ══ Η ΜΙΑ ΕΠΙΦΑΝΕΙΑ: «Φωτογράφισε ή σύρε» ══════════════════════════ */}
      {showUpload && (
        <Section label={AR ? AR.addFiles : 'Καταχώρηση αρχείων'}
          aside={<CloseButton onClose={() => setShowUpload(false)} />}
          hint={AR ? AR.aBillReceiptLease : 'Λογαριασμός, απόδειξη, μισθωτήριο, ασφαλιστήριο, ΕΝΦΙΑ ή φωτογραφία χώρου. Αναγνωρίζεται, παρουσιάζεται προς έλεγχο και καταχωρείται όπου ανήκει.'}>

          {(<>
          {drafts.length === 0 && (
            <>
              <div
                onClick={() => { if (!busy) fileRef.current?.click(); }}
                onDragOver={e => { e.preventDefault(); if (!busy && !dragOver) setDragOver(true); }}
                onDragLeave={e => { e.preventDefault(); setDragOver(false); }}
                onDrop={e => { e.preventDefault(); setDragOver(false); if (!busy && e.dataTransfer?.files?.length) handleFiles(e.dataTransfer.files); }}
                style={{ border: `1.5px dashed ${dragOver ? 'var(--accent)' : 'var(--border-default)'}`, background: dragOver ? 'var(--accent-soft)' : 'var(--bg-elevated)', borderRadius: T.radius.card, padding: '30px 20px', textAlign: 'center', cursor: busy ? 'default' : 'pointer', transition: `all 0.18s ${T.ease.standard}` }}>
                <div style={{ color: dragOver ? 'var(--accent)' : 'var(--text-tertiary)', marginBottom: 10, display: 'flex', justifyContent: 'center' }}>
                  <svg aria-hidden="true" {...S} width={28} height={28}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {dragOver ? (AR ? AR.dropThemHere : 'Απόθεση εδώ') : (AR ? AR.dragFilesHereOr : 'Μεταφορά αρχείων ή επιλογή από τη συσκευή')}
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 4, lineHeight: 1.5 }}>
                  {/* Ο,ΤΙ ΚΡΑΤΑ Ο ΚΑΔΟΣ (scanDoc.ts: FOLDER_TYPES). Υποσχόταν «Word ή
                      Excel» που η αποθήκευση απέρριπτε σε κάθε προσπάθεια. */}
                  {AR ? AR.photoOrPdfSeveral : 'Φωτογραφία ή PDF · πολλαπλά αρχεία · έως '}{MAX_SCAN_MB}{AR ? AR.mbPerFile : ' MB ανά αρχείο'}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <Btn variant="primary" onClick={() => cameraRef.current?.click()} disabled={busy}>
                  <svg aria-hidden="true" {...S} width={15} height={15}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  {AR ? AR.takeAPhoto : 'Λήψη φωτογραφίας'}</Btn>
                <Btn variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>{AR ? AR.chooseFiles : 'Επιλογή αρχείων'}</Btn>
              </div>
            </>
          )}
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
            onChange={e => { if (e.target.files?.length) handleFiles(e.target.files); e.target.value = ''; }}/>
          <input ref={fileRef} type="file" multiple accept={FOLDER_ACCEPT} style={{ display: 'none' }}
            onChange={e => { if (e.target.files?.length) handleFiles(e.target.files); e.target.value = ''; }}/>

          {/* Οθόνη επιβεβαίωσης: ένα σχέδιο ανά αρχείο, προσυμπληρωμένο. */}
          {drafts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {drafts.map(d => (
                <DraftCard key={d.id} d={d}
                  onToggle={() => patch(d.id, { open: !d.open })}
                  onPatch={p => patch(d.id, p)}
                  onPatchDoc={p => patchDoc(d.id, p)}
                  onAnswer={(q, choice) => { commitDraft(d, withAnswer(d.answers || {}, q, choice)).then(ok => { if (ok) fetchAll(); }); }}
                  onArchiveOnly={() => { archiveOnly(d).then(ok => { if (ok) fetchAll(); }); }}
                  onRemove={() => setDrafts(ds => ds.filter(x => x.id !== d.id))}/>
              ))}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
                <Btn variant="primary" onClick={commitAll} disabled={busy || drafts.every(d => d.status === 'saved' || d.status === 'failed')}>
                  {busy ? (AR ? AR.inProgress : 'Σε εξέλιξη…') : (AR ? AR.record : 'Καταχώρηση')}
                </Btn>
                <Btn variant="ghost" onClick={clearDrafts} disabled={busy}>{AR ? AR.discard : 'Απόρριψη'}</Btn>
                <Btn variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>{AR ? AR.addFiles : 'Προσθήκη αρχείων'}</Btn>
              </div>
            </div>
          )}

          {msg && <div style={{ marginTop: 12, fontSize: 'var(--fs-xs)', fontWeight: 600, color: msg.error ? 'var(--negative)' : 'var(--positive)' }}>{msg.text}</div>}
          </>)}
        </Section>
      )}

      {/* ── Σύνοψη και ΜΙΑ γραμμή εργαλείων (04/11/2026) ──────────────────
          Ηταν κάρτα συνόλου, γραμμή «20 αρχεία», αναζήτηση και τρεις σειρές
          chips: στο κινητό δέκα σειρές πριν από τον πρώτο φάκελο. Τώρα μία
          διακριτική γραμμή σύνοψης και μία γραμμή εργαλείων: αναζήτηση, τρία
          φίλτρα σε dropdown, οι διακόπτες. Τα ενεργά φίλτρα ως ετικέτες. */}
      {/* Η ΓΡΑΜΜΗ ΕΡΓΑΛΕΙΩΝ ΚΑΙ Η ΛΙΣΤΑ ΕΙΝΑΙ ΜΙΑ ΕΝΟΤΗΤΑ: ένας κανόνας από πάνω, τα
          φίλτρα, οι μήνες. Η κάρτα γύρω από τους μήνες έφυγε (σύστημα «Χαρτί»). */}
      <Section className="ad-list">
      {!loading && items.length > 0 && (<>
      {embedded && summary && <p className="ad-summary">{summary}</p>}
      <div className="ad-toolbar">
        {showTool('search', items.length) && (
        <div className="ad-search">
          <svg aria-hidden="true" {...S} width={15} height={15} className="ad-search-icon"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={AR ? AR.nameProviderOrAmount : 'Όνομα, πάροχος ή ποσό'} aria-label={AR ? AR.searchTheFileBy : 'Αναζήτηση στο αρχείο, με όνομα, πάροχο, ποσό ή έτος'}
            className="ad-search-input"/>
          {query && <span className="ad-search-clear"><IconBtn label={AR ? AR.clearSearch : 'Εκκαθάριση αναζήτησης'} onClick={() => setQuery('')}><IconX/></IconBtn></span>}
        </div>
        )}
        {facets.length > 0 && (
          <ArchiveFilters facets={filterFacets} resultCount={visible.length}
            onToggle={(k, v) => setSel(s => toggleValue(s, k as FacetKey, v))}
            onClear={k => setSel(s => (k ? clearFacet(s, k as FacetKey) : clearAll()))}/>
        )}
        <div className="ad-toggles">
          {/* ΤΟ ΕΝΙΑΙΟ `Segmented` (αξιολόγηση σχεδίασης 3). Ηταν δύο ράγες χαπιού
              δίπλα δίπλα, η μία με εικονίδια, σε τρία πλάτη. Το πλέγμα ή η λίστα
              ζει πια στο «⋯» της κεφαλίδας. */}
          {showTool('view', items.length) && (
          <Segmented label={AR ? AR.fileOrganisation : 'Οργάνωση αρχείων'} value={arrange} onChange={setArrange}
            options={[{ value: 'month', label: (AR ? AR.months : 'Μήνες') }, { value: 'folder', label: (AR ? AR.foldersTitle : 'Φάκελοι') }]} />
          )}
          {/* Στήλες ή λίστα: μόνο στους φακέλους και μόνο όπου χωρούν στήλες (≥1280). */}
          {showTool('view', items.length) && arrange === 'folder' && (
          <Segmented label={AR ? AR.folderView : 'Προβολή φακέλων'} className="ad-wide-only" value={fbLayout} onChange={setFbLayout}
            options={[{ value: 'columns', label: (AR ? AR.columns : 'Στήλες') }, { value: 'list', label: (AR ? AR.list : 'Λίστα') }]} />
          )}
        </div>
        {embedded && headerActions}
      </div>
      <ActiveFilterTags facets={filterFacets}
        onToggle={(k, v) => setSel(s => toggleValue(s, k as FacetKey, v))}
        onClear={k => setSel(s => (k ? clearFacet(s, k as FacetKey) : clearAll()))}/>
      </>)}

      {/* ── Μπάρα μαζικών ενεργειών (όταν υπάρχει επιλογή) ───────────────── */}
      {selected.size > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: '8px 16px', marginBottom: 16, flexWrap: 'wrap', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, whiteSpace: 'nowrap' }}>{selected.size} {selected.size === 1 ? (AR ? AR.selected : 'επιλεγμένο') : (AR ? AR.selected : 'επιλεγμένα')}</span>
          <div style={{ width: 1, height: 20, background: 'var(--border-subtle)', flexShrink: 0 }}/>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <BulkBtn icon={<IconDownload/>} label={downloading ? (AR ? AR.downloading : 'Λήψη…') : (AR ? AR.download : 'Λήψη')} onClick={() => void bulkDownload()} disabled={downloading || !selItems.some(i => i.url)}/>
            <BulkBtn icon={<IconMoveFolder/>} label={AR ? AR.fixRecognition : 'Διόρθωση αναγνώρισης'} onClick={() => selDocs.length && setFixItems(selDocs)} disabled={!selDocs.length}/>
            <BulkBtn icon={<IconTrash/>} label={AR ? AR.delete : 'Διαγραφή'} onClick={bulkDelete} disabled={!selRaw.length}/>
          </div>
          {/* Το `marginLeft: auto` είναι θέση μέσα στη μπάρα, όχι όψη κουμπιού: μένει στο περιτύλιγμα. */}
          <div style={{ marginLeft: 'auto' }}><Btn variant="ghost" onClick={() => setSelected(new Set())}><IconX/>{AR ? AR.cancel : 'Ακύρωση'}</Btn></div>
        </div>
      )}

      {/* ── Περιεχόμενο ──────────────────────────────────────────────────────
          ΕΝΑ επίπεδο. Πριν εδώ υπήρχαν τρία (φάκελοι → υποφάκελοι → αρχεία) και
          μια τέταρτη, ξεχωριστή διαδρομή για την αναζήτηση που παρέκαμπτε τα
          φίλτρα. Τώρα υπάρχει ένα φιλτραρισμένο σύνολο, ομαδοποιημένο στον
          χρόνο και οι όψεις από πάνω το στενεύουν. */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
          {[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} h={120} r={12}/>)}
        </div>
      ) : items.length === 0 ? (
        /* ΧΩΡΙΣ ΚΑΡΤΑ ΓΥΡΩ ΑΠΟ ΤΟ ΤΙΠΟΤΑ. Δύο από τις σαράντα πέντε κενές
           καταστάσεις της εφαρμογής τυλίγονταν σε κάρτα, οι σαράντα τρεις όχι:
           ο χρήστης έβλεπε την ίδια κατάσταση με δύο διαφορετικά βάρη ανάλογα
           με την καρτέλα. Ένα περίγραμμα γύρω από την απουσία της δίνει σώμα
           που δεν έχει. */
        <EmptyState icon={<FolderOpen size={20}/>} title={AR ? AR.noDocumentsYet : 'Κανένα έγγραφο ακόμη'}
          hint={AR ? AR.fromEveryBillReceipt : 'Από κάθε χαρτί διαβάζονται πάροχος, ΑΦΜ, ποσό και ημερομηνία· μπαίνει μόνο του στον φάκελό του.'}
          action={showUpload ? undefined : <Btn variant="primary" onClick={() => setShowUpload(true)}>{AR ? AR.addYourFirstFile : 'Καταχώρηση πρώτου αρχείου'}</Btn>}/>
      ) : (
        <FileList items={visible} groups={arrange === 'month' ? groups : undefined} missing={missing} onUploadFor={uploadFor} busy={busy}
          tree={arrange === 'folder' ? tree : undefined} openAll={filtering} a={fileActions(arrange === 'month')}
          onUpload={() => setShowUpload(true)}
          empty={<EmptyState icon={<SearchX size={20}/>}
            title={AR ? AR.noDocumentsFound : 'Δεν βρέθηκαν έγγραφα'}
            hint={q ? (AR ? AR.nothingMatchesSearchCovers(query) : `Καμία αντιστοιχία για «${query}». Η αναζήτηση καλύπτει πάροχο, ποσό και ΑΦΜ.`)
                    : (AR ? AR.theActiveFiltersLeave : 'Ο συνδυασμός των ενεργών φίλτρων δεν αφήνει κανένα αρχείο.')}
            action={<Btn variant="secondary" onClick={() => { setSel(clearAll()); setQuery(''); }}>{AR ? AR.clearFilters : 'Εκκαθάριση φίλτρων'}</Btn>}/>}/>
      )}
      </Section>

      {/* ── Lightbox (εικόνα ή προεπισκόπηση PDF) ─────────────────────────
          ΔΕΝ ΕΙΝΑΙ Modal ΚΑΙ ΔΕΝ ΓΙΝΕΤΑΙ. Το Modal είναι πλαίσιο με κεφαλίδα,
          σώμα σε στήλη και υποσέλιδο ενεργειών, πάνω σε επιφάνεια
          `--bg-surface` με maxHeight 92dvh. Εδώ δεν υπάρχει τίποτα από αυτά:
          το περιεχόμενο είναι ΤΟ ΙΔΙΟ ΤΟ ΧΑΡΤΙ σε όσο χώρο πάρει (εικόνα έως
          92%/82% ή iframe PDF 900×82%), χωρίς πλαίσιο και χωρίς κάρτα, γιατί
          κάθε ορατό πλαίσιο γύρω του θα ανταγωνιζόταν το ίδιο το έγγραφο.
          Δεν έχει ούτε ερώτηση ναι/όχι (confirmDialog) ούτε ντοσιέ (SideSheet).
          Ευθυγραμμίστηκαν μόνο τα tokens: κενά από την κλίμακα T.sp, ο στόχος
          του «×» από την κλίμακα ύψους T.h.md (36px στο ποντίκι, 44 στο δάχτυλο
          — ήταν καρφωτό 38, δηλαδή κάτω από τον στόχο αφής σε κινητό).
          ΤΟ ΜΕΛΑΝΙ ΕΙΝΑΙ `--on-media`, ΟΧΙ `--on-tone` ΚΑΙ ΟΧΙ ΚΑΡΦΩΤΟ #fff:
          το `--on-tone` αλλάζει ανά θέμα (#ffffff στο ανοιχτό, #0c1116 στο
          σκούρο), ενώ αυτό το φόντο είναι το T.scrim — σκούρο ΚΑΙ ΣΤΑ ΔΥΟ
          θέματα. Με `--on-tone` ο τίτλος και το «×» θα γίνονταν σχεδόν μαύρα
          πάνω σε μαύρο στο σκούρο θέμα. Το `--on-media` ορίζεται μία φορά
          στη βάση (globals.css) και είναι λευκό και στα δύο θέματα: ίδια
          εικόνα με το παλιό #fff, αλλά με όνομα και ρόλο. */}
      {lightbox && lightbox.url && (
        <div {...pressable(() => setLightbox(null))}
          style={{ position: 'fixed', inset: 0, background: T.scrim, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: T.sp.xxl, flexDirection: 'column', gap: T.sp.md }}>
          <CloseButton onClose={() => setLightbox(null)} tone="onMedia" style={{ position: 'absolute', top: T.sp.lg, right: T.sp.lg, borderRadius: T.radius.pill }} />
          {/* Η ΑΚΤΙΝΑ ΜΕΝΕΙ T.radius.inner (10), ΟΧΙ T.radius.modal (18). Είχε γίνει
              «modal» στο πέρασμα των tokens, αλλά αυτό ακριβώς λέει το σχόλιο από
              πάνω ότι ΔΕΝ είναι: δεν υπάρχει επιφάνεια παραθύρου εδώ. Η ακτίνα δεν
              κόβει πλαίσιο — κόβει ΤΟ ΙΔΙΟ ΤΟ ΧΑΡΤΙ, γιατί με objectFit contain το
              κουτί εφαρμόζει στην εικόνα: στα 18 τρώει ορατά τις γωνίες ενός
              σαρωμένου εγγράφου. Και η παλιά τιμή ήταν ήδη token, άρα δεν υπήρχε
              λόγος ευθυγράμμισης. Το λευκό του iframe είναι το χαρτί του PDF, όχι
              χρώμα διεπαφής — δεν γίνεται token. */}
          {isPdfItem(lightbox)
            ? <iframe title={lightbox.title} src={lightbox.url} onClick={e => e.stopPropagation()} style={{ width: 'min(100%, 900px)', height: '82%', border: 'none', borderRadius: T.radius.inner, background: '#fff' }}/>
            : <RuntimeImg src={lightbox.url} alt={lightbox.title} onClick={e => e.stopPropagation()} style={{ maxWidth: '92%', maxHeight: '82%', objectFit: 'contain', borderRadius: T.radius.inner }}/>}
          <div style={{ color: 'var(--on-media)', fontSize: 12, fontFamily: T.font.sans, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 700 }}>{shownName(lightbox)}</div>
            <div style={{ opacity: 0.7, marginTop: 2 }}><Segs parts={[lightbox.title !== shownName(lightbox) ? lightbox.title : null, lightbox.provider, lightbox.date ? fd(lightbox.date) : null]}/></div>
            {/* Ήταν padding 7/14, δηλαδή ~29px ύψος: κάτω από τον στόχο αφής. Με
                T.h.sm γίνεται 32 στο ποντίκι και 40 στο δάχτυλο, χωρίς άλλη αλλαγή. */}
            <a href={lightbox.url} target="_blank" rel="noopener noreferrer" style={LB_LINK}><IconDownload size={13}/>{AR ? AR.openInANew : 'Άνοιγμα σε νέα καρτέλα'}</a>
            {lightbox.downloadUrl && <a href={lightbox.downloadUrl} target="_blank" rel="noopener noreferrer" style={{ ...LB_LINK, marginLeft: T.sp.sm }}><IconDownload size={13}/>{AR ? AR.download : 'Λήψη'}</a>}
          </div>
        </div>
      )}

      {/* ── Μετονομασία ──────────────────────────────────────────────────── */}
      {renameItem && <RenameModal initial={renameItem.title} onCancel={() => setRenameItem(null)} onSave={applyRename}/>}

      {/* ── Διόρθωση αναγνώρισης (ό,τι διάβασε λάθος η σάρωση) ───────────── */}
      {fixItems && fixItems.length > 0 && <FixModal items={fixItems} onCancel={() => setFixItems(null)} onSave={applyFix}/>}
    </Paper>
  );
}

/* ── Ταξινόμηση κατά ημερομηνία (φθίνουσα) ──────────────────────────────── */
function byDateDesc(a: Item, b: Item) {
  const ad = a.date ? new Date(a.date).getTime() : 0;
  const bd = b.date ? new Date(b.date).getTime() : 0;
  return bd - ad;
}

/* ── Κάρτα φακέλου (πλέγμα) ── εμφανίζονται μόνο φάκελοι με περιεχόμενο ──────── */

/* ── Υποφάκελος (πάροχος ή έτος) ─────────────────────────────────────────── */

/* ── Λίστα αρχείων ───────────────────────────────────────────────────────── */
interface FileActions {
  view: 'grid' | 'list'; showFolder?: boolean; selected: Set<string>;
  onToggleSel: (id: string) => void; onOpenLightbox: (i: Item) => void;
  onDelete: (i: Item) => void; onRename: (i: Item) => void; onFix: (i: Item) => void;
}
const isPdfItem = (i: Item) => /pdf/i.test(i.raw?.mime || '') || /\.pdf($|\?)/i.test(i.url || '');
const canPreview = (i: Item) => !!i.url && (i.isImage || isPdfItem(i));

// Οι ομάδες ΔΕΝ υπολογίζονται εδώ. Έρχονται έτοιμες από το lib/archive/facets.ts,
// που είναι καθαρή λογική με τεστ — πριν, η ομαδοποίηση ανά μήνα ήταν γραμμένη
// και εδώ, με δικό της τρόπο ονομασίας. Δύο υλοποιήσεις του ίδιου πράγματος
// σημαίνει ότι μια διόρθωση σε μία δεν φτάνει ποτέ στην άλλη.
function FileList({ items, groups, missing = [], onUploadFor, busy = false, tree, openAll = false, empty, a, onUpload }: { items: Item[]; groups?: TimeGroup<Item>[]; missing?: readonly MissingEntry[]; onUploadFor?: (id: string) => void; busy?: boolean; tree?: TreeNode<Item & { periodLabel: string | null }>[]; openAll?: boolean; empty: React.ReactNode; a: FileActions; onUpload?: () => void }) {
  const AR = useAppEn('archive');
  if (items.length === 0 && !(groups && missing.length)) return <div className="card">{empty}</div>;
  if (tree) {
    // Ανοίγει την προεπισκόπηση της εφαρμογής όπου γίνεται, αλλιώς τον σύνδεσμο.
    const open = (f: { id: string }) => {
      const it = items.find(x => x.id === f.id); if (!it) return;
      if (canPreview(it)) a.onOpenLightbox(it); else if (it.url) window.open(it.url, '_blank', 'noopener');
    };
    return <FolderBrowser nodes={tree} focused={openAll} rootLabel={AR ? AR.foldersTitle : 'Φάκελοι'} onOpen={open} onUpload={onUpload ?? (() => {})}/>;
  }
  if (groups) {
    return <MonthGroups groups={groups} missing={missing} onUpload={onUploadFor ?? (() => {})} busy={busy}
      renderFiles={its => <FileInner items={its} a={a}/>}/>;
  }
  return <div className="card"><FileInner items={items} a={a}/></div>;
}

/* Οι μήνες και η ομάδα «Λείπει το χαρτί» ζουν στο archive/MonthGroups.tsx. */

/** Το ελάχιστο πλάτος πλακιδίου αρχείου και το κενό ανάμεσα στα πλακίδια. */
const TILE_MIN = 200, TILE_GAP = 12;

function FileInner({ items, a }: { items: Item[]; a: FileActions }) {
  if (a.view === 'grid') {
    return (
      // `data-list`: τα πλακίδια είναι αρχεία του χρήστη· πέντε λογαριασμοί σε
      // σειρά των τεσσάρων δίνουν 4+1 και καμία διάταξη δεν το αποφεύγει.
      <div data-list style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${TILE_MIN}px), 1fr))`, gap: TILE_GAP }}>
        {items.map(i => <FileCard key={i.id} i={i} a={a}/>)}
      </div>
    );
  }
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{items.map(i => <FileRow key={i.id} i={i} a={a}/>)}</div>;
}

// Στρογγυλό κουμπί ενέργειας πάνω από thumbnail (grid) — σκουρόχρωμο για αντίθεση.
// ΜΕΝΕΙ ΧΕΙΡΟΓΡΑΦΟ, ΓΙΑ ΑΛΛΟ ΛΟΓΟ ΑΠΟ ΟΤΙ ΕΛΕΓΕ ΕΔΩ. Ο τόνος «πάνω σε μέσο»
// ΥΠΑΡΧΕΙ πλέον στο `IconBtn` (`tone="media"`), οπότε το μελάνι δεν εμποδίζει.
// Εμποδίζει το ΚΟΥΤΙ: το `IconBtn` έχει μόνο sm=32 · md=36 ενώ το σχήμα εδώ
// είναι 26. Και δεν φοράει `po-box`, άρα στο δάχτυλο το δάπεδο αφής θα το
// τέντωνε σε 44 × 44 πάνω σε μικρογραφία 4/3. Διαφέρει κι το πέπλο: ο τόνος
// media βάφει λευκό 0,14 χωρίς θόλωμα, εδώ είναι το σκίαστρο 0,55 με blur(2px).
const OverlayBtn = ({ title, onClick, children }: { title: string; onClick: (e: React.MouseEvent) => void; children: React.ReactNode }) => (
  <button onClick={onClick} title={title} className="po-box"
    style={{ width: 26, height: 26, borderRadius: T.radius.pill, border: 'none', background: 'var(--scrim-media)', color: 'var(--on-media)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</button>
);

function FileCard({ i, a }: { i: Item; a: FileActions }) {
  const AR = useAppEn('archive');
  const [hov, setHov] = useState(false);
  // Σε οθόνη αφής δεν υπάρχει hover: οι ενέργειες μένουν μόνιμα ορατές, αλλιώς
  // η μετονομασία και η διαγραφή αρχείου είναι απλώς απρόσιτες.
  const coarse = useCoarsePointer();
  const shown = hov || coarse;
  const sel = a.selected.has(i.id);
  const preview = canPreview(i);
  const canFix = !!i.raw && i.raw.kind === 'document';
  const selectable = !!i.raw || !!i.url;   // τα «εικονικά» στοιχεία (π.χ. λογαριασμοί χωρίς αρχείο) δεν επιλέγονται
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ borderRadius: T.radius.inner, overflow: 'hidden', border: `1.5px solid ${sel ? 'var(--accent)' : 'var(--border-subtle)'}`, background: 'var(--bg-elevated)', boxShadow: sel ? '0 0 0 3px var(--accent-soft)' : 'none', transition: `border-color 0.14s ${T.ease.standard}, box-shadow 0.14s ${T.ease.standard}` }}>
      {/* ΧΩΡΙΣ ΕΙΚΟΝΑ, ΧΩΡΙΣ ΤΕΣΣΕΡΑ ΤΡΙΤΑ. Στο τηλέφωνο η στήλη είναι μία και
          ένα άδειο πλαίσιο 4:3 με ένα εικονίδιο έπιανε 250 εικονοστοιχεία πριν
          από το όνομα. Εκεί κρατά χαμηλή λωρίδα (`.file-thumb`, globals.css). */}
      <div className="file-thumb" data-empty={!(i.isImage && i.url) || undefined} style={{ position: 'relative', background: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: preview ? 'pointer' : 'default' }}
        onClick={() => { if (preview) a.onOpenLightbox(i); }}>
        {i.isImage && i.url
          ? <RuntimeImg src={i.url} alt={i.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
          : <span style={{ color: 'var(--text-tertiary)' }}><svg aria-hidden="true" {...S} width={30} height={30}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>}
        {isPdfItem(i) && <span style={{ position: 'absolute', bottom: 6, left: 6, fontSize: 'var(--fs-xs)', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--on-media)', background: 'var(--scrim-media)', padding: '2px 6px', borderRadius: T.radius.xs }}>PDF</span>}
        {selectable && (shown || sel) && <div style={{ position: 'absolute', top: 6, left: 6 }} onClick={e => e.stopPropagation()}><SelectBox checked={sel} onChange={() => a.onToggleSel(i.id)} label={(AR ? AR.select(i.title) : `Επιλογή ${i.title}`)}/></div>}
        {shown && i.raw && (
          <div style={{ position: 'absolute', top: 6, right: 6, display: 'flex', gap: 4 }}>
            {i.downloadUrl && <OverlayBtn title={(AR ? AR.downloadAs(i.fileName) : `Λήψη ως ${i.fileName}`)} onClick={e => { e.stopPropagation(); window.open(i.downloadUrl!, '_blank', 'noopener'); }}><IconDownload size={13}/></OverlayBtn>}
            <OverlayBtn title={AR ? AR.rename : 'Μετονομασία'} onClick={e => { e.stopPropagation(); a.onRename(i); }}><IconPencil size={13}/></OverlayBtn>
            {canFix && <OverlayBtn title={AR ? AR.fixRecognition : 'Διόρθωση αναγνώρισης'} onClick={e => { e.stopPropagation(); a.onFix(i); }}><IconMoveFolder size={13}/></OverlayBtn>}
            <OverlayBtn title={AR ? AR.delete : 'Διαγραφή'} onClick={e => { e.stopPropagation(); a.onDelete(i); }}><IconX/></OverlayBtn>
          </div>
        )}
      </div>
      <div style={{ padding: '9px 11px' }}>
        <div className="arc-filename" title={i.title} style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-primary)' }}>{shownName(i).split('_').map((s, k) => <Fragment key={k}>{k > 0 && <>_<wbr /></>}{s}</Fragment>)}</div>
        {i.originalName && <div className="po-elide" title={i.originalName} style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{AR ? AR.original : 'Αρχικό: '}{i.originalName}</div>}
        {/* Προέλευση σε δική της γραμμή, κάτω από τον τίτλο· ποσό και ημερομηνία
            στην επόμενη, με ίσα ψηφία και χωρίς αλλαγή γραμμής. Ετσι κανένα από
            τα τρία δεν διεκδικεί τον χώρο του άλλου σε στενή κάρτα. */}
        {(i.provider || ORIGIN_LABEL[i.source]) && <div style={{ display: 'flex', marginTop: 6 }}><OriginTag i={i}/></div>}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
          {i.value != null && <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--text-secondary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fe(i.value)}</span>}
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', marginLeft: 'auto' }}>{i.date ? fd(i.date) : ABSENT_DATE}</span>
        </div>
        {/* ═══ ΤΟ ΔΑΠΕΔΟ ΤΩΝ 44 ΔΕΝ ΠΙΑΝΕΙ ΤΟΥΣ ΣΥΝΔΕΣΜΟΥΣ ═══════════════════
            Ο κανόνας του globals.css τεντώνει `button`, `select` και `input`.
            Αυτό είναι `a`, δηλαδή έμενε στο φυσικό του ύψος: μετρήθηκε 17
            εικονοστοιχεία, σε ΕΝΤΕΚΑ οθόνες και σε κάθε συσκευή αφής.
            Παίρνει το σχήμα του διπλανού του «Άνοιγμα» της γραμμής λίστας, ώστε
            τα δύο να είναι το ίδιο πράγμα, συν το `po-box` που δίνει αόρατη
            ζώνη γύρω γύρω χωρίς να μεγαλώσει το σχήμα. */}
        {i.url && <a className="po-box" href={i.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: 8, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', padding: '6px 12px', border: '1px solid var(--accent-border)', borderRadius: T.radius.badge }}>{AR ? AR.open : 'Άνοιγμα'}</a>}
      </div>
    </div>
  );
}

// Μικρό κουμπί ενέργειας σε γραμμή λίστας (εμφανίζεται στο hover).
// Το `title` γίνεται ΚΑΙ aria-label: πριν, ο αναγνώστης οθόνης άκουγε «κουμπί»
// και τίποτε άλλο σε τρεις ενέργειες ανά γραμμή.
const RowBtn = ({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) => (
  <IconBtn label={title} title={title} onClick={onClick}>{children}</IconBtn>
);

function FileRow({ i, a }: { i: Item; a: FileActions }) {
  const AR = useAppEn('archive');
  const show = useArchiveShow();
  const [hov, setHov] = useState(false);
  const coarse = useCoarsePointer();
  // ΣΤΟ ΤΗΛΕΦΩΝΟ ΟΙ ΕΝΕΡΓΕΙΕΣ ΣΕ ΕΝΑ «⋯» (Χ5, 23/11/2026). Με τη λίστα ως
  // προεπιλογή κάτω από τα 600, τα κουμπιά των 44 στη σειρά άφηναν στο όνομα
  // του αρχείου στήλη μίας λέξης ανά γραμμή (σαρωτής διάταξης, 320 ως 440).
  // Μένουν το εικονίδιο και το «⋯»· το ποσό πάει στη γραμμή κάτω από το όνομα.
  const compact = useNarrow();
  const shown = (hov || coarse) && !compact;
  const sel = a.selected.has(i.id);
  const canFix = !!i.raw && i.raw.kind === 'document';
  const selectable = !!i.raw || !!i.url;
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'flex', alignItems: 'center', gap: 12, background: sel ? 'var(--accent-soft)' : 'var(--bg-elevated)', border: `1px solid ${sel ? 'var(--accent-border)' : 'var(--border-subtle)'}`, borderRadius: T.radius.inner, padding: '10px 14px', transition: `background 0.14s ${T.ease.standard}` }}>
      {(!compact || sel) && <div style={{ width: 18, display: 'flex', flexShrink: 0 }}>{selectable && (shown || sel) && <SelectBox checked={sel} onChange={() => a.onToggleSel(i.id)} label={(AR ? AR.select2(i.title) : `Επιλογή ${i.title}`)}/>}</div>}
      {i.isImage && i.url
        ? <RuntimeImg src={i.url} alt="" onClick={() => a.onOpenLightbox(i)} style={{ width: 44, height: 44, borderRadius: T.radius.badge, objectFit: 'cover', flexShrink: 0, cursor: 'pointer', border: '1px solid var(--border-subtle)' }}/>
        : <div {...pressable(() => { if (canPreview(i)) a.onOpenLightbox(i); })} style={{ width: 44, height: 44, borderRadius: T.radius.badge, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'var(--text-secondary)', cursor: canPreview(i) ? 'pointer' : 'default' }}>
            <svg aria-hidden="true" {...S} width={17} height={17}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="po-elide" title={i.title} style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', maxWidth: 360 }}>{shownName(i)}</span>
          {i.pending && <span role="img" aria-label={AR ? AR.pending : 'Σε εκκρεμότητα'} title={AR ? AR.pending : 'Σε εκκρεμότητα'} style={{ width: 8, height: 8, borderRadius: T.radius.pill, background: 'var(--warning)', flexShrink: 0 }} />}
          <OriginTag i={i} hide={a.showFolder ? folderLabel(i.folder) : undefined}/>
          {a.showFolder && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>{show(folderLabel(i.folder))}</span>}
        </div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>
          {/* Κομμάτια που δεν σπάνε, τελείες που δεν μένουν στην άκρη (MonthGroups.tsx Segs). */}
          <Segs parts={[compact && i.value != null ? fe(i.value) : null, i.date ? fd(i.date) : null, i.sizeBytes ? fmtBytes(i.sizeBytes) : null, ...(i.note ? i.note.split(' · ') : [])]}/>
          {/* Το αρχικό όνομα σε δική του γραμμή, κομμένο, όπως στα πλακίδια. */}
          {i.originalName && <div className="po-elide" title={i.originalName}>{AR ? AR.original2(i.originalName) : `Αρχικό: ${i.originalName}`}</div>}
        </div>
      </div>
      {i.value != null && !compact && <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fe(i.value)}</span>}
      {shown && i.raw && (
        <>
          {i.downloadUrl && <RowBtn title={(AR ? AR.downloadAs2(i.fileName) : `Λήψη ως ${i.fileName}`)} onClick={() => window.open(i.downloadUrl!, '_blank', 'noopener')}><IconDownload size={14}/></RowBtn>}
          <RowBtn title={AR ? AR.rename : 'Μετονομασία'} onClick={() => a.onRename(i)}><IconPencil size={14}/></RowBtn>
          {canFix && <RowBtn title={AR ? AR.fixRecognition : 'Διόρθωση αναγνώρισης'} onClick={() => a.onFix(i)}><IconMoveFolder size={14}/></RowBtn>}
        </>
      )}
      {i.url && !compact && <a className="po-box" href={i.url} target="_blank" rel="noopener noreferrer"
        style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', padding: '6px 12px', border: '1px solid var(--accent-border)', borderRadius: T.radius.badge, whiteSpace: 'nowrap' }}>{AR ? AR.open : 'Άνοιγμα'}</a>}
      {i.raw && !compact && <RowBtn title={AR ? AR.delete : 'Διαγραφή'} onClick={() => a.onDelete(i)}><IconX/></RowBtn>}
      {(i.raw || i.url) && compact && (
        <ActionMenu iconOnly label={(AR ? AR.actionsFor(shownName(i)) : `Ενέργειες για ${shownName(i)}`)} items={[
          ...(i.url ? [{ key: 'open', label: (AR ? AR.open : 'Άνοιγμα'), onClick: () => { window.open(i.url!, '_blank', 'noopener'); } }] : []),
          ...(i.downloadUrl ? [{ key: 'dl', label: (AR ? AR.downloadAs3(i.fileName) : `Λήψη ως ${i.fileName}`), icon: <IconDownload size={15}/>, onClick: () => { window.open(i.downloadUrl!, '_blank', 'noopener'); } }] : []),
          ...(i.raw ? [
            { key: 'rename', label: (AR ? AR.rename : 'Μετονομασία'), icon: <IconPencil size={15}/>, onClick: () => a.onRename(i) },
            ...(canFix ? [{ key: 'fix', label: (AR ? AR.fixRecognition : 'Διόρθωση αναγνώρισης'), icon: <IconMoveFolder size={15}/>, onClick: () => a.onFix(i) }] : []),
            { key: 'del', label: (AR ? AR.delete : 'Διαγραφή'), danger: true, icon: <IconX size={15}/>, onClick: () => a.onDelete(i) },
          ] : []),
        ]}/>
      )}
    </div>
  );
}

/* ── Σήματα προέλευσης: πάροχος (αν υπάρχει) + πηγή αρχειοθέτησης ─────────
   ΓΙΑΤΙ Chip ΚΑΙ ΟΧΙ Badge. Το Badge είναι ετικέτα ΚΑΤΑΣΤΑΣΗΣ: γράφει με
   κεφαλαία και αραιό γράμμα, σχήμα φτιαγμένο για μία λέξη σαν «Πληρώθηκε».
   Εδώ όμως δεν λέμε κατάσταση, λέμε ΟΝΟΜΑ: το όνομα του παρόχου και το όνομα
   της καρτέλας. Ένα όνομα σε κεφαλαία χάνει τους τόνους του και πλαταίνει.

   ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ, ΣΤΟ ΠΛΕΓΜΑ ΤΩΝ ΜΙΚΡΟΓΡΑΦΙΩΝ: το «από Έπιπλα και
   εξοπλισμός» έβγαινε 219 εικονοστοιχεία μέσα σε γραμμή 192, δηλαδή έβγαινε
   26 έξω από την κάρτα, σε 1024 και σε 1440. Το ίδιο κείμενο ως Chip χωράει.

   ΚΑΙ ΤΑ ΕΙΣΑΓΩΓΙΚΑ ΔΙΟΡΘΩΝΟΥΝ ΤΑ ΕΛΛΗΝΙΚΑ. Το «από» ζητά αιτιατική, οπότε
   το «από Λογαριασμοί» ήταν λάθος. Τα ονόματα των καρτελών ΔΕΝ κλίνονται εδώ,
   γιατί πρέπει να λένε ό,τι ακριβώς λέει και το μενού· μπαίνουν λοιπόν σε
   εισαγωγικά, όπως ήδη γίνεται στους Πελάτες και στον Βοηθό. Έτσι το όνομα
   μένει αυτούσιο και η πρόταση στέκει. */
// Η ΠΗΓΗ ΜΙΑ ΦΟΡΑ (αξιολόγηση σχεδίασης 3). Στη λίστα με φακέλους το chip
// «από «Λογαριασμοί»» καθόταν ακριβώς πριν από τον φάκελο «Λογαριασμοί»: η ίδια
// λέξη δύο φορές. Οταν το λέει ήδη ο φάκελος (`hide`), το chip δεν μπαίνει.
function OriginTag({ i, hide }: { i: Item; hide?: string }) {
  const AR = useAppEn('archive');
  const show = useArchiveShow();
  const origin = ORIGIN_LABEL[i.source];
  const shown = origin && origin !== hide ? origin : undefined;
  // Η σύγκριση με τον φάκελο γίνεται στα ελληνικά· φαίνεται η ονομασία της γλώσσας.
  const label = shown ? show(shown) : undefined;
  if (!i.provider && !label) return null;
  // ΤΟ CHIP ΔΕΝ ΣΥΜΠΙΕΖΕΤΑΙ, ΑΛΛΑΖΕΙ ΓΡΑΜΜΗ (29/10/2026). Ως απλό στοιχείο
  // γραμμής που τυλίγεται, το chip μίκραινε για να χωρέσει δίπλα στο ποσό και
  // στην ημερομηνία· με το «οπουδήποτε» του Chip, το «Λογαριασμοί» έσπαγε στη
  // μέση στα 320. Τώρα το περίβλημα κρατά το φυσικό του πλάτος (`flex: none`)
  // και, αν δεν χωρά, κατεβαίνει ολόκληρο στην επόμενη γραμμή. Το `maxWidth`
  // κρατά το «οπουδήποτε» μόνο για όνομα μακρύτερο από όλη την κάρτα.
  return (
    <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6, flex: 'none', maxWidth: '100%', minWidth: 0 }}>
      {i.provider && <Chip tone="neutral">{i.provider}</Chip>}
      {/* Σε κάρτα στενότερη από ολόκληρο το chip (118 εικονοστοιχεία στα 320,
          όσο περίπου και το «Λογαριασμοί» μόνο του) το όνομα δεν σπάει: κόβεται
          με αποσιωπητικά και ολόκληρο μένει στο `title`. Μία γραμμή, ποτέ
          γράμματα σε δύο γραμμές, ποτέ πάνω στο διπλανό ποσό. */}
      {label && (
        <Chip tone="neutral" title={(AR ? AR.from(label) : `από «${label}»`)}>
          <span className="po-elide" style={{ display: 'block', minWidth: 0 }}>{(AR ? AR.from2(label) : `από «${label}»`)}</span>
        </Chip>
      )}
    </span>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   ΚΑΡΤΑ ΕΠΙΒΕΒΑΙΩΣΗΣ ΕΝΟΣ ΑΡΧΕΙΟΥ
   Δείχνει τι διάβασε η σάρωση, ΣΗΜΑΙΝΕΙ τι δεν διάβασε και αφήνει τον χρήστη να
   διορθώσει. Καμία ψεύτικη πρόοδος: στάδιο με λέξεις και σπίνερ, όχι ποσοστό που
   δεν μετρά τίποτα.
   ══════════════════════════════════════════════════════════════════════════ */

// Μικρός σπίνερ γραμμής (ίδια γλώσσα με το Spinner του Theme, χωρίς το padding του).
const RowSpinner = () => (
  <span style={{ width: 13, height: 13, borderRadius: T.radius.pill, border: '2px solid var(--border-subtle)', borderTopColor: 'var(--accent)', animation: 'spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }}/>
);

/** Το σφάλμα ανάγνωσης στα αγγλικά. Το κείμενο του διακομιστή είναι ελληνικό· εδώ λέγεται το είδος του. */
const scanErrorEn = (AR: ArchiveEn, e: ScanError): string => (e === 'big' ? AR.scanErrors.big(MAX_SCAN_MB) : AR.scanErrors[e]);

const STAGE_TEXT: Record<DraftStatus, string> = {
  pending: 'Σε αναμονή', scanning: 'Ανάγνωση εγγράφου…', ready: '',
  failed: 'Δεν διαβάστηκε', saving: 'Καταχώρηση…', saved: '', error: 'Δεν αποθηκεύτηκε',
};

const SCAN_ERROR_TEXT: Record<ScanError, string> = {
  big: `Πολύ μεγάλο αρχείο (όριο ${MAX_SCAN_MB} MB).`,
  service: `Η υπηρεσία ανάγνωσης δεν απάντησε. ${RETRY}`,
  unreadable: 'Το έγγραφο δεν διαβάστηκε καθαρά. Χρειάζεται φωτογραφία με καλό φως, ίσια και ολόκληρη, ή το PDF του παρόχου.',
  key_missing: 'Η αυτόματη ανάγνωση δεν είναι ενεργή ακόμη σε αυτόν τον λογαριασμό.',
  // Το κείμενο έρχεται από το scanDoc.ts (unreadableFormat), που ξέρει αν είναι HEIC.
  format: 'Αυτός ο τύπος αρχείου δεν διαβάζεται αυτόματα.',
  // Εφεδρεία: κανονικά το κείμενο έρχεται από τον διακομιστή, που ξέρει ποιο
  // όριο χτύπησε και ποιο πακέτο έχει ο χρήστης (scanDoc.ts).
  quota: SAY.scanQuotaSpent,
};

// Ποια πεδία δείχνει η κάρτα ανά τύπο. Τα πέντε του ταιριάσματος εμφανίζονται
// για ό,τι έχει ποσό (λογαριασμός, απόδειξη, φόρος, ασφαλιστήριο).
const hasMoney = (t?: string) => t === 'bill' || t === 'payment' || t === 'tax' || t === 'insurance';

function DraftCard({ d, onToggle, onPatch, onPatchDoc, onAnswer, onArchiveOnly, onRemove }: {
  d: Draft;
  onToggle: () => void;
  onPatch: (p: Partial<Draft>) => void;
  onPatchDoc: (p: Partial<ScannedDoc>) => void;
  /** Απάντηση σε ερώτηση: επιλογή υποψηφίου, «κανέναν» (null) ή «ούτως ή άλλως». */
  onAnswer: (q: ReconcileQuestion | 'duplicate', choice?: string | null) => void;
  onArchiveOnly: () => void;
  onRemove: () => void;
}) {
  const AR = useAppEn('archive');
  const show = useArchiveShow();
  const choices = useArchiveChoices();
  const doc = d.doc;
  const raw = doc ? validateDoc(doc) : { blocking: [], recommended: [], invalid: [] };
  // ΤΟΝ ΤΥΠΟ ΔΕΝ ΤΟΝ ΔΙΑΛΕΓΕΙΣ ΕΔΩ. Σε PDF που η ανάγνωση βρήκε «όχι έγγραφο»
  // ο έλεγχος ζητά Τύπο, η κάρτα όμως δεν έχει επιλογέα τύπου (εκεί είναι η
  // σάρωση ενός εγγράφου) και η καταχώρηση δεν μπλοκάρεται: το «Χρειάζεται:
  // Τύπος εγγράφου» ζητούσε κάτι αδύνατο. Αρχειοθετείται στο ράφι που φαίνεται.
  const v = { ...raw, blocking: raw.blocking.filter(k => k !== 'kind') };
  const miss = (k: string) => v.blocking.includes(k) || v.recommended.includes(k)
    || (k === 'period_to' && v.recommended.includes('period_from'));
  const bad = (k: string) => v.invalid.includes(k) || (k === 'period_to' && v.invalid.includes('period_from'));
  const mark = (labelText: string, k: string) => (AR ? `${labelText}${bad(k) ? AR.invalid : miss(k) ? AR.missingMark : ''}` : `${labelText}${bad(k) ? ' · άκυρο' : miss(k) ? ' · λείπει' : ''}`);
  // ΣΤΟΝ ΕΝΦΙΑ ΤΟ ΠΟΣΟ ΠΟΥ ΓΙΝΕΤΑΙ ΔΑΠΑΝΗ ΕΙΝΑΙ ΑΥΤΟΥ ΤΟΥ ΑΚΙΝΗΤΟΥ. Η κάρτα
  // διόρθωνε το σύνολο του εκκαθαριστικού, που δεν γράφεται ποτέ ως δαπάνη· ο
  // ΕΝΦΙΑ χωρίς ποσό ακινήτου έμενε μόνο στον Φάκελο χωρίς καμία εξήγηση.
  const amountKey: 'amount' | 'premium' | 'property_amount' = doc?.doc_type === 'insurance' ? 'premium'
    : doc && kindOf(doc)?.value === 'enfia' ? 'property_amount' : 'amount';
  const amountLabel = amountKey === 'property_amount' ? (AR ? AR.fields.property_amount : DOC_FIELD_LABELS.property_amount) : (AR ? AR.amount : 'Ποσό');
  const formInfo = doc ? docForm(doc)?.info : undefined;
  const busyRow = d.status === 'scanning' || d.status === 'saving' || d.status === 'pending';
  const yearField = doc ? (docForm(doc)?.groups || []).flatMap(g => g.rows.flat()).find(f => f.key === 'tax_year') : undefined;

  return (
    <div style={{ border: `1px solid ${d.status === 'saved' ? 'var(--positive-border)' : d.status === 'failed' || d.status === 'error' ? 'var(--warning-border)' : 'var(--border-subtle)'}`, borderRadius: T.radius.inner, background: 'var(--bg-elevated)', padding: '10px 12px' }}>
      {/* Κεφαλίδα γραμμής */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {busyRow ? <RowSpinner/> : (
          <svg aria-hidden="true" {...S} width={15} height={15} style={{ color: d.status === 'saved' ? 'var(--positive)' : 'var(--text-tertiary)', flexShrink: 0 }}>
            {d.kind === 'photo'
              ? <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-4 4 3 3-2 4 3"/></>
              : <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></>}
          </svg>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="po-elide" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{d.file.name}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>
            {(AR ? AR.stage[d.status] : STAGE_TEXT[d.status]) || (d.kind === 'photo'
              ? (AR ? AR.photoOfARoom(show(d.category)) : `Φωτογραφία χώρου · ${d.category}`)
              : AR ? `${AR.docTypes[doc?.doc_type || 'other']} · ${show(d.category)}` : `${DOC_TYPE_LABELS[doc?.doc_type || 'other']} · ${shelfPathOf(d.category)}`)}
          </div>
        </div>
        {d.status === 'saved' && (d.saved || []).map(t => (
          <span key={t} style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--positive)', background: 'var(--positive-soft)', border: '1px solid var(--positive-border)', borderRadius: T.radius.pill, padding: '2px 8px', whiteSpace: 'nowrap' }}>{t}</span>
        ))}
        {d.status === 'ready' && (v.blocking.length > 0 || v.invalid.length > 0) && (
          <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--warning)', background: 'var(--warning-soft)', border: '1px solid var(--warning-border)', borderRadius: T.radius.pill, padding: '2px 8px', whiteSpace: 'nowrap' }}>
            {v.blocking.length ? (AR ? AR.needsFillingIn : 'Χρειάζεται συμπλήρωση') : (AR ? AR.checkTheDetails : 'Έλεγχος στοιχείων')}
          </span>
        )}
        {/* ΜΕΝΕΙ ΧΕΙΡΟΓΡΑΦΟ ΓΙΑ ΤΗ ΓΕΩΜΕΤΡΙΑ ΤΗΣ ΣΕΙΡΑΣ. Είναι ~22 ψηλό (fs-xs,
            γέμισμα 4×9) μέσα σε πυκνή κεφαλίδα γραμμής ανεβάσματος: το ελάχιστο
            ύψος 36 του `Btn` —44 στο δάχτυλο— θα ψήλωνε κάθε γραμμή της λίστας. */}
        {d.status === 'ready' && (
          <button onClick={onToggle} style={{ background: 'none', border: '1px solid var(--border-subtle)', borderRadius: T.radius.badge, color: 'var(--text-secondary)', fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '4px 9px', cursor: 'pointer', fontFamily: T.font.sans, whiteSpace: 'nowrap' }}>
            {d.open ? (AR ? AR.collapse : 'Σύμπτυξη') : (AR ? AR.fix : 'Διόρθωση')}
          </button>
        )}
        {(d.status === 'ready' || d.status === 'failed' || d.status === 'error') && (
          <IconBtn label={AR ? AR.removeFromTheList : 'Αφαίρεση από τη λίστα'} title={AR ? AR.removeFromTheList : 'Αφαίρεση από τη λίστα'} onClick={onRemove}><IconX/></IconBtn>
        )}
      </div>

      {/* Δεν διαβάστηκε: λέμε γιατί και τι να κάνει. */}
      {d.status === 'failed' && d.scanError && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 8 }}>{AR ? scanErrorEn(AR, d.scanError) : d.scanErrorText || SCAN_ERROR_TEXT[d.scanError]}</div>
      )}
      {d.status === 'error' && d.errorText && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warning)', marginTop: 8 }}>{d.errorText}</div>
      )}
      {/* Καταχωρήθηκε, αλλά όχι παντού: λέμε πού λείπει. */}
      {d.status === 'saved' && (d.failed?.length ?? 0) > 0 && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warning)', marginTop: 8 }}>{failedNotice(d.failed)}</div>
      )}
      {/* Δεν διαβάζεται: λέμε γιατί και ότι μπαίνει μόνο στον Φάκελο. */}
      {d.status === 'ready' && d.scanError === 'format' && (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 8 }}>
          {AR ? AR.scanErrors.format : d.scanErrorText || SCAN_ERROR_TEXT.format}{AR ? AR.itWillOnlyGo : ' Θα μπει μόνο στον Φάκελο.'}</div>
      )}

      {/* Πιθανή διπλοεγγραφή — πριν γραφτεί οτιδήποτε. Ιδια κάρτα με τη σάρωση. */}
      {d.duplicate && (
        <div style={{ marginTop: 10, background: 'var(--bg-base)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: '10px 12px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{AR ? AR.haveYouAlreadyRecorded : 'Πιθανή διπλή καταχώρηση'}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 8 }}>{d.duplicate}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn variant="primary" onClick={() => onAnswer('duplicate')}>{AR ? AR.recordItAnyway : 'Καταχώρηση ούτως ή άλλως'}</Btn>
            <Btn variant="secondary" onClick={onArchiveOnly}>{AR ? AR.onlyInTheFile : 'Μόνο στον Φάκελο'}</Btn>
          </div>
        </div>
      )}

      {/* Ερώτηση συμφωνίας — πριν γραφτεί οτιδήποτε. */}
      {d.ask && (
        <div lang={AR ? 'el' : undefined} title={AR ? AR.askGreek : undefined} style={{ marginTop: 10, background: 'var(--bg-base)', border: '1px solid var(--accent-border)', borderRadius: T.radius.inner, padding: '10px 12px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{d.ask.question}</div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 8 }}>{d.ask.note}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {d.ask.options.map(o => (
              <button key={o.id} onClick={() => onAnswer(d.ask!, o.id)}
                style={{ textAlign: 'left', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: T.radius.badge, padding: '8px 11px', cursor: 'pointer', fontFamily: T.font.sans }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{o.label}</div>
                {o.reasons.length > 0 && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{o.reasons.join(' · ')}</div>}
              </button>
            ))}
            <button onClick={() => onAnswer(d.ask!, null)}
              style={{ textAlign: 'left', background: 'transparent', border: '1px dashed var(--border-default)', borderRadius: T.radius.badge, padding: '8px 11px', cursor: 'pointer', fontFamily: T.font.sans }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{d.ask.none.label}</div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{d.ask.none.hint}</div>
            </button>
          </div>
        </div>
      )}

      {/* Τα πεδία, προσυμπληρωμένα. */}
      {d.status === 'ready' && d.open && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {d.kind === 'photo' ? (
            <div style={g2x}>
              <CustomSelect label={AR ? AR.photoCategory : 'Κατηγορία φωτογραφίας'} value={d.category} onChange={c => onPatch({ category: c })}
                options={PHOTO_CATEGORIES.map(c => ({ value: c, label: show(c) }))}/>
              <TextInput label={AR ? AR.whatItShows : 'Τι δείχνει'} value={d.photoTitle || ''} onChange={t => onPatch({ photoTitle: t })} placeholder={AR ? AR.livingRoomNorthWall : 'Σαλόνι, βόρειος τοίχος'}/>
            </div>
          ) : doc ? (<>
            {(v.blocking.length > 0 || v.invalid.length > 0 || v.recommended.length > 0) && (
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {v.blocking.length > 0 && <>{AR ? AR.needed : 'Χρειάζεται: '}<strong>{v.blocking.map(f => DOC_FIELD_LABELS[f] || f).join(', ')}</strong>. </>}
                {v.invalid.length > 0 && <>{AR ? AR.notValid : 'Δεν είναι έγκυρο: '}<strong>{v.invalid.map(f => DOC_FIELD_LABELS[f] || f).join(', ')}</strong>. </>}
                {v.recommended.length > 0 && <>{v.recommended.length === 1 ? (AR ? AR.couldnTBeRead : 'Δεν διαβάστηκε') : (AR ? AR.couldnTBeRead : 'Δεν διαβάστηκαν')}: <strong>{v.recommended.map(f => DOC_FIELD_LABELS[f] || f).join(', ')}</strong>.</>}
              </div>
            )}
            <div style={g2x}>
              <CustomSelect label={AR ? AR.categoryFolder : 'Κατηγορία (φάκελος)'} value={d.category} onChange={c => onPatch({ category: c })}
                options={choices(shelfChoices(d.category))}/>
              <TextInput label={AR ? AR.title : 'Τίτλος'} value={doc.title || ''} onChange={t => onPatchDoc({ title: t })} placeholder={AR ? AR.shortDescription : 'Σύντομη περιγραφή'}/>
            </div>
            <div style={g2x}>
              <TextInput label={mark((AR ? AR.providerOrIssuer : 'Πάροχος ή εκδότης'), 'provider')} value={doc.provider || ''} onChange={t => onPatchDoc({ provider: t })} placeholder={AR ? AR.asWrittenOnThe : 'Όπως γράφεται στο χαρτί'}/>
              {hasMoney(doc.doc_type) && (
                <TextInput label={mark((AR ? AR.providerSAfm : 'ΑΦΜ παρόχου'), 'provider_afm')} value={doc.provider_afm || ''} onChange={t => onPatchDoc({ provider_afm: t.replace(/\D/g, '') })} placeholder={AR ? AR.n9Digits : '9 ψηφία'}/>
              )}
            </div>
            {hasMoney(doc.doc_type) && (
              <div style={g2x}>
                <NumberInput label={mark(`${amountLabel} (€)`, amountKey)} value={doc[amountKey] != null ? String(doc[amountKey]) : ''}
                  onChange={t => onPatchDoc({ [amountKey]: amountFromInput(t, kindOf(doc)) } as Partial<ScannedDoc>)} placeholder=""/>
                <DatePicker label={mark((AR ? AR.issueDate : 'Ημερομηνία έκδοσης'), 'issue_date')} value={doc.issue_date || ''} onChange={t => onPatchDoc({ issue_date: t })}/>
              </div>
            )}
            {(doc.doc_type === 'bill' || doc.doc_type === 'tax') && (
              <div style={g2x}>
                <DatePicker label={mark((AR ? AR.paymentDueDate : 'Ημερομηνία λήξης πληρωμής'), 'due_date')} value={doc.due_date || ''} onChange={t => onPatchDoc({ due_date: t })}/>
                {/* Το έτος είναι υποχρεωτικό σε κάθε φορολογικό (σχήμα του είδους):
                    χωρίς πεδίο εδώ, το «Χρειάζεται: Έτος» δεν θα είχε πού να γραφτεί. */}
                {yearField && (
                  <CustomSelect label={mark(AR ? AR.fields.tax_year : yearField.label, 'tax_year')} value={fieldValue(doc, yearField)}
                    onChange={t => onPatchDoc({ tax_year: Number(t) || undefined })} options={fieldOptions(yearField, doc, athensToday())}/>
                )}
              </div>
            )}
            {hasMoney(doc.doc_type) && (
              <>
                <div style={g2x}>
                  <DatePicker label={mark((AR ? AR.periodFrom : 'Περίοδος από'), 'period_from')} value={doc.period_from || ''} onChange={t => onPatchDoc({ period_from: t, period: undefined })}/>
                  <DatePicker label={mark((AR ? AR.periodTo : 'Περίοδος έως'), 'period_to')} value={doc.period_to || ''} onChange={t => onPatchDoc({ period_to: t, period: undefined })}/>
                </div>
                {doc.period && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>{AR ? AR.onThePaper : 'Στο χαρτί: '}{doc.period}</div>}
              </>
            )}
            {!hasMoney(doc.doc_type) && (
              <div style={g2x}>
                <DatePicker label={AR ? AR.date : 'Ημερομηνία'} value={doc.issue_date || ''} onChange={t => onPatchDoc({ issue_date: t })}/>
              </div>
            )}
            {formInfo && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{formInfo}</div>}
            <Textarea dictation label={AR ? AR.notes : 'Σημειώσεις'} value={doc.notes || ''} onChange={t => onPatchDoc({ notes: t })} placeholder={AR ? AR.optional : 'Προαιρετικά'}/>
          </>) : (
            // Χωρίς ανάγνωση μένει μία επιλογή: σε ποιο ράφι του Φακέλου μπαίνει.
            <CustomSelect label={AR ? AR.categoryFolder : 'Κατηγορία (φάκελος)'} value={d.category} onChange={c => onPatch({ category: c })}
              options={choices(shelfChoices(d.category))}/>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Παράθυρα (μετονομασία / διόρθωση αναγνώρισης) ────────────────────────
   ΤΙ ΕΣΠΑΣΕ ΤΟ ΧΕΙΡΟΓΡΑΦΟ ΚΕΛΥΦΟΣ. Ζούσε εδώ ένα `ModalShell` 15 γραμμών:
   δικό του scrim με zIndex 1100 (ενώ κάθε άλλο παράθυρο της εφαρμογής έχει
   1000), κάρτα 440 και δύο κουμπιά. Έλειπαν ΤΡΙΑ πράγματα που το Modal τα
   δίνει: Escape δεν έκλεινε (η μετονομασία απαιτούσε κλικ στο φόντο ή στην
   «Ακύρωση»), η εστίαση δεν έμπαινε μέσα ούτε γύριζε πίσω στο κουμπί που το
   άνοιξε — ο χρήστης πληκτρολογίου έπεφτε στην κορυφή της σελίδας — και το
   φόντο κυλούσε από κάτω, οπότε το κλείσιμο επέστρεφε σε άλλο σημείο της
   λίστας. Επίσης το aria-label ήταν σταθερά «Στοιχεία εγγράφου» ΚΑΙ στα δύο
   παράθυρα· τώρα ο αναγνώστης οθόνης ακούει τον πραγματικό τίτλο.
   ─────────────────────────────────────────────────────────────────────────── */

function RenameModal({ initial, onCancel, onSave }: { initial: string; onCancel: () => void; onSave: (v: string) => void }) {
  const AR = useAppEn('archive');
  const [val, setVal] = useState(initial);
  return (
    <Modal open onClose={onCancel} title={AR ? AR.rename : 'Μετονομασία'} size="sm"
      footer={<>
        <Btn variant="ghost" onClick={onCancel}>{AR ? AR.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" onClick={() => val.trim() && onSave(val)} disabled={!val.trim()}>{AR ? AR.save : 'Αποθήκευση'}</Btn>
      </>}>
      <TextInput label={AR ? AR.newName : 'Νέο όνομα'} value={val} onChange={setVal} placeholder={AR ? AR.fileName : 'Όνομα αρχείου'}/>
    </Modal>
  );
}

/**
 * ΔΙΟΡΘΩΣΗ ΑΝΑΓΝΩΡΙΣΗΣ — αντικαθιστά το παλιό «Μετακίνηση σε φάκελο».
 * Ο φάκελος δεν είναι πια χειροκίνητη επιλογή αλλά ΑΠΟΤΕΛΕΣΜΑ της αναγνώρισης:
 * αν θέλει να αλλάξει, αυτό που διορθώνεται είναι τι διάβασε η σάρωση. Γι' αυτό
 * εδώ διορθώνονται και τα πεδία που κάνουν τον έλεγχο «πληρώθηκε» να δουλεύει:
 * πάροχος, ΑΦΜ, ποσό, ημ. έκδοσης, περίοδος από–έως. Σε πολλαπλή επιλογή αλλάζει
 * μόνο το ράφι — δεν βάζουμε το ίδιο ποσό σε δέκα διαφορετικά χαρτιά.
 */
function FixModal({ items, onCancel, onSave }: { items: Item[]; onCancel: () => void; onSave: (p: Record<string, unknown>) => void }) {
  const AR = useAppEn('archive');
  const choices = useArchiveChoices();
  const one = items.length === 1 ? items[0].raw : null;
  // Και το ράφι-είδος ενός χαρτιού λογαριασμού («Κλιματισμός», shelves.ts `shelfForKind`):
  // η διόρθωση δεν το μετακινεί σιωπηλά στο πρώτο ράφι της λίστας.
  const [cat, setCat] = useState<string>(one?.category && ((ARCHIVE_CATEGORIES as readonly string[]).includes(one.category) || kindOfShelf(one.category) === one.category) ? one.category : ARCHIVE_CATEGORIES[0]);
  const [supplier, setSupplier] = useState(one?.supplier || '');
  const [afm, setAfm] = useState(one?.provider_afm || '');
  const [amount, setAmount] = useState(one?.amount != null ? String(numOrNull(one.amount) ?? '') : '');
  const [issue, setIssue] = useState(one?.issue_date || '');
  const [from, setFrom] = useState(one?.period_from || '');
  const [to, setTo] = useState(one?.period_to || '');
  const afmDigitsOnly = afm.replace(/\D/g, '');
  const afmBad = afmDigitsOnly.length > 0 && !isValidAfm(afmDigitsOnly);

  const submit = () => {
    if (!one) { onSave({ category: cat }); return; }
    // ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΣΤΟ ΧΕΡΙ ΔΕΝ ΕΙΝΑΙ ΣΥΝΟΛΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ. Αν αλλάξει, το σήμα
    // της σάρωσης φεύγει και ο ΕΝΦΙΑ μετρά πάλι δώδεκα δόσεις (20261021120000).
    const typed = amount.trim() ? numOrNull(amount.trim()) : null;
    const changed = typed !== (one.amount != null ? numOrNull(one.amount) : null);
    onSave({
      category: cat,
      supplier: supplier.trim() || null,
      provider_afm: afmDigitsOnly || null,
      amount: typed,
      ...(changed && one.statement_total ? { statement_total: false } : {}),
      issue_date: issue || null,
      period_from: from || null,
      period_to: to || null,
    });
  };

  return (
    <Modal open onClose={onCancel} size="sm"
      title={items.length > 1 ? (AR ? AR.fixFiles(items.length) : `Διόρθωση ${items.length} αρχείων`) : (AR ? AR.fixRecognition : 'Διόρθωση αναγνώρισης')}
      subtitle={items.length > 1
        ? (AR ? AR.forSeveralFilesAt : 'Σε πολλά αρχεία μαζί αλλάζει μόνο η κατηγορία· ο φάκελος ενημερώνεται αυτόματα.')
        : (AR ? AR.correctWhatTheScan : 'Διόρθωσε ό,τι διάβασε λάθος η σάρωση. Ο φάκελος προκύπτει από την κατηγορία.')}
      footer={<>
        <Btn variant="ghost" onClick={onCancel}>{AR ? AR.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" onClick={submit} disabled={afmBad}>{AR ? AR.save : 'Αποθήκευση'}</Btn>
      </>}>
      {/* Χωρίς δικό μας flex wrapper: το Modal βάζει ήδη τα παιδιά σε στήλη με κενό. */}
      <CustomSelect label={AR ? AR.category : 'Κατηγορία'} value={cat} onChange={setCat}
        options={choices(shelfChoices(cat))}/>
      {one && (<>
        <div style={g2x}>
          <TextInput label={AR ? AR.providerOrIssuer : 'Πάροχος ή εκδότης'} value={supplier} onChange={setSupplier} placeholder={AR ? AR.asWrittenOnThe2 : 'Όπως γράφεται στο παραστατικό'}/>
          <TextInput label={AR ? AR.providerSAfm : 'ΑΦΜ παρόχου'} value={afm} onChange={setAfm} placeholder={AR ? AR.n9Digits : '9 ψηφία'}/>
        </div>
        {afmBad && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--negative)', fontFamily: T.font.sans }}>{AR ? AR.theAfmDoesnT : 'Το ΑΦΜ δεν περνά τον έλεγχο της ΑΑΔΕ. Διόρθωσέ το ή άφησέ το κενό.'}</div>}
        <div style={g2x}>
          <NumberInput label={AR ? AR.amount : 'Ποσό'} suffix="€" value={amount} onChange={setAmount} placeholder=""/>
          <DatePicker label={AR ? AR.issueDate : 'Ημερομηνία έκδοσης'} value={issue} onChange={setIssue}/>
        </div>
        <div style={g2x}>
          <DatePicker label={AR ? AR.periodFrom : 'Περίοδος από'} value={from} onChange={setFrom}/>
          <DatePicker label={AR ? AR.periodTo : 'Περίοδος έως'} value={to} onChange={setTo}/>
        </div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.5, fontFamily: T.font.sans }}>
          {AR ? AR.theProviderAfmAmount : 'Ο πάροχος, το ΑΦΜ, το ποσό, η ημερομηνία και η περίοδος είναι τα πέντε πεδία με τα οποία η εφαρμογή διαπιστώνει ότι ένας λογαριασμός πληρώθηκε.'}</div>
      </>)}
    </Modal>
  );
}

const g2x: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 12 };
