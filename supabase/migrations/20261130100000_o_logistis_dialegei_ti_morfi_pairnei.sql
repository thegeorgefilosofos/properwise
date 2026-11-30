-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΛΟΓΙΣΤΗΣ ΔΙΑΛΕΓΕΙ ΜΙΑ ΦΟΡΑ ΤΗ ΜΟΡΦΗ ΤΟΥ ΑΡΧΕΙΟΥ ΤΩΝ ΠΕΛΑΤΩΝ ΤΟΥ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Ο ιδιοκτήτης δεν ξέρει αν ο λογιστής του δουλεύει Pylon ή κάτι άλλο
-- και δεν πρέπει να το μάθει. Ο λογιστής το ξέρει και το λέει ΜΙΑ φορά στον
-- χώρο του· κάθε αρχείο που κατεβάζει κάθε πελάτης του ακολουθεί μόνο του.
--
-- ΓΙΑΤΙ ΝΕΟΣ ΠΙΝΑΚΑΣ ΚΑΙ ΟΧΙ ΣΤΗΛΗ ΣΕ ΥΠΑΡΧΟΝΤΑ. Το `firms` καλύπτει μόνο τα
-- γραφεία, όχι τον λογιστή που δουλεύει μόνος. Το `user_metadata` δεν το
-- διαβάζει ο ιδιοκτήτης. Κανένας πίνακας του λογιστή δεν έχει στήλη ρυθμίσεων
-- (jsonb) που να τη διαβάζει και ο πελάτης του.
--
-- ΠΟΙΟΣ ΒΛΕΠΕΙ ΤΙ.
--   · Ο λογιστής διαβάζει και γράφει μόνο τη δική του γραμμή.
--   · Ο ιδιοκτήτης διαβάζει τη γραμμή ΜΟΝΟ του λογιστή που τον βλέπει τώρα
--     (`accountant_clients.active`). Η ανάκληση κόβει και αυτό.
--   · Καμία άλλη στήλη: ούτε όνομα, ούτε email, ούτε πελάτες. Μόνο μια λέξη.
--
-- Η ΛΕΞΗ ΕΙΝΑΙ ΚΛΕΙΔΙ ΤΟΥ ΚΑΤΑΛΟΓΟΥ `lib/accounting/exportFormats.ts`. Ο
-- έλεγχος εδώ δέχεται μόνο όσες μορφές είναι έτοιμες· μορφή «σύντομα» δεν
-- γράφεται, ώστε κανένας πελάτης να μην πάρει αρχείο που δεν υπάρχει.
--
-- ΜΟΝΟ ΠΡΟΣΘΕΤΙΚΟ. Κανένας υπάρχων πίνακας ή συνάρτηση δεν αλλάζει.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.accountant_export_prefs (
  accountant_id uuid primary key references auth.users (id) on delete cascade,
  format        text not null,
  updated_at    timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'accountant_export_prefs_format_chk') then
    alter table public.accountant_export_prefs
      add constraint accountant_export_prefs_format_chk check (format in ('pylon_kiniseis', 'neutral_csv'));
  end if;
end $$;

alter table public.accountant_export_prefs enable row level security;

drop trigger if exists accountant_export_prefs_updated_at on public.accountant_export_prefs;
create trigger accountant_export_prefs_updated_at before update on public.accountant_export_prefs
  for each row execute function public.update_updated_at_column();

-- Ο λογιστής: η δική του γραμμή.
drop policy if exists accountant_export_prefs_own on public.accountant_export_prefs;
create policy accountant_export_prefs_own on public.accountant_export_prefs
  for all to authenticated
  using (accountant_id = (select auth.uid()))
  with check (accountant_id = (select auth.uid()));

-- Ο ιδιοκτήτης: μόνο του λογιστή που τον βλέπει τώρα.
drop policy if exists accountant_export_prefs_client_read on public.accountant_export_prefs;
create policy accountant_export_prefs_client_read on public.accountant_export_prefs
  for select to authenticated
  using (exists (
    select 1 from public.accountant_clients ac
    where ac.accountant_id = accountant_export_prefs.accountant_id
      and ac.owner_id = (select auth.uid())
      and ac.active
  ));

-- Το δεύτερο βήμα (20261003120000): restrictive, όπως σε κάθε πίνακα χρήστη.
drop policy if exists mfa_accountant_export_prefs on public.accountant_export_prefs;
create policy mfa_accountant_export_prefs on public.accountant_export_prefs as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.accountant_export_prefs from anon, authenticated;
grant select, insert, update on public.accountant_export_prefs to authenticated;

comment on table public.accountant_export_prefs is
  'Η μορφή αρχείου που διάλεξε ο λογιστής για όλους τους πελάτες του. Μία λέξη ανά λογιστή· τη διαβάζει και ο ενεργός πελάτης του.';
