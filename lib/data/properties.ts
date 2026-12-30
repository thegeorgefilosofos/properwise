// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΑΚΙΝΗΤΑ: ΕΝΑ ΣΠΙΤΙ ΚΑΙ ΔΕΥΤΕΡΗ ΚΛΕΙΔΑΡΙΑ ΣΤΗΝ ΠΟΡΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Σαράντα εννέα κλήσεις στον πίνακα `user_properties` από τριάντα αρχεία και
// σχεδόν όλες με το ίδιο σχήμα: `.select('τρεις στήλες').eq('id', propertyId)`.
// Δεκαπέντε διαφορετικοί συνδυασμοί στηλών, γραμμένοι ο καθένας από την αρχή.
//
// ΤΟ ΣΟΒΑΡΟ ΔΕΝ ΕΙΝΑΙ Η ΕΠΑΝΑΛΗΨΗ. Είναι ότι καμία από αυτές τις αναγνώσεις δεν
// φιλτράρει με `user_id`: ζητούν ένα ακίνητο ΜΕ ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΟΥ και
// βασίζονται αποκλειστικά στην πολιτική RLS για να μη γυρίσει ξένη γραμμή.
//
// Η RLS είναι σωστή και πρέπει να μείνει η κύρια άμυνα. Αλλά είναι ΜΙΑ άμυνα,
// γραμμένη σε άλλο αρχείο, σε άλλη γλώσσα, από άλλο πέρασμα: μια λάθος
// μετανάστευση, ένας πίνακας που ξεχάστηκε, ένα `USING (true)` που έμεινε από
// δοκιμή και σαράντα εννέα σημεία διαρρέουν ταυτόχρονα, σιωπηλά.
//
// Όπου ο καλών ΞΕΡΕΙ τον χρήστη, το στρώμα προσθέτει `.eq('user_id', userId)`.
// Δεν αντικαθιστά την RLS· στέκεται μπροστά της. Αν κάποτε πέσει η μία, η άλλη
// κρατάει — και αν πέσουν και οι δύο, τουλάχιστον το ξέρουμε από ένα σημείο.
//
// ΟΙ ΣΤΗΛΕΣ ΕΧΟΥΝ ΟΝΟΜΑΤΑ. Τρεις οθόνες ζητούσαν «id,name,address», δύο
// «id,name», μία «id,name,address,sqm,atak». Οι συνηθισμένες ομάδες γράφονται
// μία φορά και λέγονται με τη λέξη τους.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserPropertiesRow } from '@/lib/supabase/tables';
// ΤΟ `row` ΠΑΙΡΝΕΙ ΨΕΥΔΩΝΥΜΟ: το αρχείο έχει ήδη παραμέτρους με το όνομα `row`
// στις εγγραφές (`add`).
import { shortTermCountOf, type TaxpayerProperty } from '@/lib/accounting/taxpayer';
import { taxpayerScope } from '@/lib/facts/taxpayer';
import type { StatusRow } from '@/lib/property/status';
import { read, readOne, row as readRow, type ReadResult, type ReadOneResult } from './read';
import { forInsert, forInsertMany } from './notNull';

const TABLE = 'user_properties';

export type Db = SupabaseClient;
export type PropertyRow = UserPropertiesRow;

/** Ό,τι χρειάζεται ένας επιλογέας ακινήτου: όνομα και διεύθυνση. */
export const CARD_COLUMNS = 'id,name,address';

/** Ό,τι χρειάζεται μια λίστα με στοιχεία μεγέθους και μητρώου. */
export const LIST_COLUMNS = 'id,name,address,sqm,atak';

export type PropertyCard = Pick<UserPropertiesRow, 'id' | 'name' | 'address'>;

export interface Outcome { data: null; error: { message?: string; code?: string } | null }

/**
 * Ό,τι γράφεται σε ακίνητο.
 *
 * ΔΕΝ είναι `Partial<UserPropertiesRow>`: εκεί το «προαιρετικό» σημαίνει «ή
 * undefined», ενώ η βάση δέχεται ρητό NULL σε κάθε στήλη που το επιτρέπει — και
 * το «καθάρισε αυτό το πεδίο» γράφεται ακριβώς έτσι. Με το `Partial` ο
 * μεταγλωττιστής απέρριπτε το σβήσιμο τιμής.
 */
export type PropertyPatch = { [K in keyof UserPropertiesRow]?: UserPropertiesRow[K] | null };

// ── ΑΝΑΓΝΩΣΗ ───────────────────────────────────────────────────────────────

/**
 * Ένα ακίνητο, με τις στήλες που ζητά ο καλών.
 *
 * Το `userId` είναι προαιρετικό μόνο επειδή δεν το έχουν όλες οι οθόνες στο
 * χέρι· όπου υπάρχει, ΔΙΝΕΤΑΙ. Δεύτερη κλειδαριά, όχι διακοσμητικό.
 */
export async function one<T = Partial<UserPropertiesRow>>(
  db: Db, propertyId: string, columns: string, userId?: string,
): Promise<T | null> {
  let q = db.from(TABLE).select(columns).eq('id', propertyId);
  if (userId) q = q.eq('user_id', userId);
  return readRow<T>(q.maybeSingle());
}

/**
 * Το ένα ακίνητο ΜΑΖΙ με το σφάλμα. Το χρειάζεται η Λογιστική: χωρίς την
 * καρτέλα του ακινήτου η εκτίμηση ΕΝΦΙΑ και οι αποσβέσεις πέφτουν σε
 * προεπιλογές και το αποτέλεσμα εμφανίζεται ως υπολογισμός.
 */
export async function oneWithError<T = Partial<UserPropertiesRow>>(
  db: Db, propertyId: string, columns: string, userId?: string,
): Promise<ReadOneResult<T>> {
  let q = db.from(TABLE).select(columns).eq('id', propertyId);
  if (userId) q = q.eq('user_id', userId);
  return readOne<T>(q.maybeSingle());
}

/**
 * Ο ΙΔΙΟΚΤΗΤΗΣ ΤΟΥ ΑΚΙΝΗΤΟΥ: ΟΝΟΜΑ ΚΑΙ ΑΦΜ.
 *
 * Ζει σε άλλο πίνακα (`property_settings`) και τον διάβαζαν τέσσερα αρχεία, το
 * καθένα με δικό του `from('property_settings').select(...)`. Ενα από αυτά δεν
 * τον διάβαζε καθόλου: ο φάκελος του λογιστή έγραφε στο πεδίο
 * «Φορολογούμενος» το ΟΝΟΜΑ ΤΟΥ ΑΚΙΝΗΤΟΥ.
 */
export async function ownerOf(
  db: Db, propertyId: string, userId?: string,
): Promise<{ owner_name: string | null; owner_afm: string | null } | null> {
  let q = db.from('property_settings').select('owner_name,owner_afm').eq('property_id', propertyId);
  if (userId) q = q.eq('user_id', userId);
  return readRow<{ owner_name: string | null; owner_afm: string | null }>(q.maybeSingle());
}

/** Τα ακίνητα ενός χρήστη. */
export async function list<T = PropertyCard>(
  db: Db, userId: string,
  opts: { columns?: string; orderBy?: string; ascending?: boolean } = {},
): Promise<T[]> {
  // ΕΝΑ ΜΟΝΟΠΑΤΙ: η απλή εκδοχή είναι η ίδια ανάγνωση, χωρίς το σφάλμα της.
  return (await listWithError<T>(db, userId, opts)).rows;
}

/**
 * Τα ακίνητα ΜΑΖΙ με το σφάλμα.
 *
 * Η Επισκόπηση πρέπει να ξεχωρίζει το «δεν έχεις ακίνητα» από το «δεν μπόρεσα
 * να τα διαβάσω»: το πρώτο δείχνει καλωσόρισμα, το δεύτερο πρέπει να πει ότι τα
 * δεδομένα υπάρχουν και φταίει η σύνδεση. Με σκέτη λίστα τα δύο γίνονται ένα,
 * και ο χρήστης νομίζει ότι έχασε τα ακίνητά του.
 */
export async function listWithError<T = PropertyCard>(
  db: Db, userId: string,
  opts: { columns?: string; orderBy?: string; ascending?: boolean } = {},
): Promise<ReadResult<T>> {
  let q = db.from(TABLE).select(opts.columns ?? CARD_COLUMNS).eq('user_id', userId);
  if (opts.orderBy) q = q.order(opts.orderBy, { ascending: opts.ascending !== false });
  return read<T>(q);
}

/**
 * Τα ακίνητά μου και, από κάτω, όσα μου δείχνουν οι ομάδες μου (lib/data/team.ts).
 *
 * Οι κάτοχοι γράφονται ρητά και η RLS κόβει όσα δεν μου ανατέθηκαν: δύο κλειδαριές,
 * όπως στην κορυφή. Αν δεν διαβαστούν τα ξένα, τα δικά μου δείχνονται κανονικά.
 */
export async function visibleWithError<T extends { user_id: string }>(
  db: Db, userId: string, ownerIds: PromiseLike<string[]>,
  opts: { columns?: string; orderBy?: string } = {},
): Promise<ReadResult<T>> {
  const [mine, owners] = await Promise.all([listWithError<T>(db, userId, opts), ownerIds]);
  const others = owners.filter(id => id !== userId);
  if (mine.error || others.length === 0) return mine;
  let q = db.from(TABLE).select(opts.columns ?? CARD_COLUMNS).in('user_id', others);
  if (opts.orderBy) q = q.order(opts.orderBy, { ascending: true });
  const shared = await read<T>(q);
  return { rows: [...mine.rows, ...shared.rows], error: null };
}

/**
 * ΟΛΑ τα ακίνητα, σε σελίδες ταξινομημένες κατά αναγνωριστικό. ΜΟΝΟ για τον
 * πελάτη υπηρεσίας του πρωινού προγράμματος (app/api/push): ο πελάτης
 * του περιηγητή βλέπει ούτως ή άλλως μόνο τα δικά του. Με σελίδα από το
 * τελευταίο αναγνωριστικό και όχι με μετατόπιση, ώστε ένα ακίνητο που
 * προστέθηκε στο μεταξύ να μη μετακινεί τα υπόλοιπα.
 */
export async function pageAfter<T = { id: string; user_id: string }>(
  db: Db, columns: string, afterId: string | null, limit: number,
): Promise<ReadResult<T>> {
  let q = db.from(TABLE).select(columns).order('id', { ascending: true }).limit(limit);
  if (afterId) q = q.gt('id', afterId);
  return read<T>(q);
}

/**
 * Ερώτημα με την εμβέλεια δεμένη, για τη ΜΙΑ οθόνη που χτίζει το φίλτρο της
 * δυναμικά (η λωρίδα ΑΜΑ δείχνει είτε όλα τα ακίνητα είτε ένα). Παντού αλλού
 * χρησιμοποιείται η `list`: ένας γενικός κατασκευαστής σε κάθε οθόνη θα ήταν
 * ακριβώς η σκόρπια γνώση που το στρώμα ήρθε να μαζέψει.
 */
export function query<T = Record<string, unknown>>(db: Db, userId: string, columns: string) {
  return db.from(TABLE).select<string, T>(columns).eq('user_id', userId);
}

/**
 * Πόσα βραχυχρόνια έχει ο φορολογούμενος αυτού του ακινήτου, με την ίδια μέτρηση
 * παντού (`shortTermCountOf`). Ηταν ερώτημα στο `rental_mode = 'short_term'` όλου
 * του λογαριασμού: έχανε όσα κρατούν σκέτο `status_detail = 'seasonal'` και
 * ένωνε ιδιοκτήτες-πελάτες. Σε σφάλμα ανάγνωσης 0, όπως πριν.
 */
export async function shortTermCountFor(
  db: Db, userId: string, propertyId: string, profileType: 'individual' | 'professional' | undefined,
): Promise<number> {
  const [props, owners] = await Promise.all([
    read<TaxpayerProperty & StatusRow>(db.from(TABLE).select('id,rental_mode,status_detail,client_id').eq('user_id', userId)),
    profileType === 'professional'
      ? db.from('clients').select('id').eq('user_id', userId).eq('type', 'owner') : Promise.resolve({ data: null, error: null }),
  ]);
  const ownerIds = owners.data ? new Set((owners.data as { id: string }[]).map(r => r.id)) : null;
  return shortTermCountOf(props.rows, propertyId, taxpayerScope(profileType, ownerIds));
}

/**
 * Πόσα ακίνητα έχει ο χρήστης.
 *
 * Με `head: true` δεν κατεβαίνει καμία γραμμή: το πλήθος έρχεται από κεφαλίδα.
 * Τρεις οθόνες το έγραφαν σωστά και καμία δεν το είχε ονομάσει.
 */
export async function count(db: Db, userId: string): Promise<number> {
  const { count: n } = await db.from(TABLE).select('id', { count: 'exact', head: true }).eq('user_id', userId);
  return n ?? 0;
}

/**
 * Πόσα ακίνητα έχει ο χρήστης, ή `null` όταν η βάση δεν απάντησε.
 *
 * Η `count` γυρίζει 0 σε σφάλμα, που για μια οθόνη είναι ακίνδυνο. Για τον
 * μετρητή χρέωσης του εμπόρου δεν είναι: ένα 0 στη θέση του «δεν ξέρω» θα ήταν
 * ψεύτικη μέτρηση. Ιδιο ερώτημα με το όριο του πακέτου (`enforce_property_limit`).
 */
export async function countOrNull(db: Db, userId: string): Promise<number | null> {
  const { count: n, error } = await db.from(TABLE).select('id', { count: 'exact', head: true }).eq('user_id', userId);
  return error || typeof n !== 'number' ? null : n;
}

// ── ΓΡΑΨΙΜΟ ────────────────────────────────────────────────────────────────

// ΤΟ ΚΕΝΟ ΕΜΒΑΔΟΝ ΔΕΝ ΕΙΝΑΙ null (PROPERWISE-9). Τα `sqm`, `ownership` και
// `prop_type` είναι NOT NULL με προεπιλογή και το PostgREST δεν τη βάζει όταν
// του στέλνεις null. Ο οδηγός έστελνε `sqm: null` όταν το πεδίο έμενε κενό,
// ενώ η οθόνη το λέει προαιρετικό: «Το ακίνητο δεν αποθηκεύτηκε» στη
// δημιουργία και στην επεξεργασία. Το κενό γράφεται πλέον 0, όπως θα το έγραφε
// η ίδια η βάση· όλες οι αναγνώσεις διαβάζουν το 0 ως «δεν δόθηκε» (ΕΝΦΙΑ,
// τέλος ανθεκτικότητας, συμφωνητικό, δήλωση μίσθωσης, σύγκριση).

/** Ενημέρωση ακινήτου, δεμένη στον χρήστη όπου τον ξέρουμε. */
export function update(
  db: Db, propertyId: string, patch: PropertyPatch, userId?: string,
): PromiseLike<{ error: { message?: string; code?: string } | null }> {
  // ΜΟΝΟ το εμβαδόν: «κενό = 0» είναι η συμφωνημένη ανάγνωση. Ενα null στο
  // ποσοστό ή στον τύπο ΔΕΝ γίνεται 100% ή «Κατοικία»: ένα ποσοστό που δεν
  // δήλωσε κανείς αλλάζει τον φόρο, οπότε εκεί προτιμάται η φανερή αποτυχία.
  const safe = patch.sqm === null ? { ...patch, sqm: 0 } : patch;
  const q = db.from(TABLE).update(safe).eq('id', propertyId);
  return userId ? q.eq('user_id', userId) : q;
}

/** Ο ιδιοκτήτης-πελάτης σε ένα ή περισσότερα ακίνητα, με ένα αίτημα. `null` = δικά μου. */
export function setOwner(
  db: Db, userId: string, ids: string[], clientId: string | null,
): PromiseLike<{ error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).update({ client_id: clientId }).in('id', ids).eq('user_id', userId);
}

/** Νέο ακίνητο, με το αναγνωριστικό του πίσω. */
export function add(
  db: Db, row: PropertyPatch,
): PromiseLike<{ data: { id: string } | null; error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).insert(forInsert(TABLE, row)).select('id').single();
}

/** Πολλά νέα ακίνητα με ένα αίτημα. Τα `id` τα δίνει ο καλών, ώστε μια επανάληψη να μη γράψει δεύτερα. */
export function addMany(db: Db, rows: PropertyPatch[]): PromiseLike<{ error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).insert(forInsertMany(TABLE, rows), { defaultToNull: false });
}

/** Διαγραφή ακινήτου. Ο χρήστης δίνεται πάντα: εδώ δεν υπάρχει «δεν τον ξέρω». */
export function remove(db: Db, propertyId: string, userId: string): PromiseLike<{ error: { message?: string; code?: string } | null }> {
  return db.from(TABLE).delete().eq('id', propertyId).eq('user_id', userId);
}
