-- ═══════════════════════════════════════════════════════════════════════════
-- ΔΥΟ ΑΠΑΝΤΗΣΕΙΣ ΠΟΥ Ο ΙΔΙΟΚΤΗΤΗΣ ΔΙΝΕΙ ΜΙΑ ΦΟΡΑ
-- ─────────────────────────────────────────────────────────────────────────
-- 1. `stay_listing_links`: ποια καταχώρηση του Airbnb ή του Booking.com είναι
--    ποιο ακίνητο. Το φύλλο CSV της πλατφόρμας γράφει το όνομα της καταχώρησης,
--    όχι το ακίνητο της εφαρμογής. Όταν η αντιστοίχιση δεν είναι προφανής
--    ρωτάμε ΜΙΑ φορά (lib/stays/listingMatch.ts) και η απάντηση μένει εδώ, ώστε
--    η επόμενη εισαγωγή να είναι τρία πατήματα.
--
-- 2. `reminder_dismissals`: ο ιδιοκτήτης πάτησε «Έγινε» σε υπενθύμιση που
--    ξαναέρχεται κάθε χρόνο (η αίτηση έκπτωσης ΕΝΦΙΑ για ασφαλισμένη κατοικία,
--    lib/home/enfiaInsurance.ts). Μία γραμμή ανά είδος και έτος.
--
-- ΓΙΑΤΙ ΝΕΟΙ ΠΙΝΑΚΕΣ. Το `bills_settings` είναι ανά ακίνητο και γράφεται
-- ολόκληρο (διάβασε-άλλαξε-γράψε): μια εισαγωγή που αποθηκεύει αντιστοίχιση
-- θα μπορούσε να σβήσει ρύθμιση που μόλις άλλαξε άλλη οθόνη. Εδώ κάθε
-- απάντηση είναι δική της γραμμή, με μοναδικό κλειδί.
--
-- ΤΙ ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ. Κανένα όνομα επισκέπτη, κανένα ποσό, κανένα αρχείο. Το
-- CSV διαβάζεται στον περιηγητή· στη βάση φτάνουν οι διαμονές (`client_stays`,
-- όπως και από το iCal) και αυτές οι δύο μικρές απαντήσεις.
--
-- ΜΟΝΟ ΠΡΟΣΘΕΤΙΚΟ. Κανένας υπάρχων πίνακας ή συνάρτηση δεν αλλάζει.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.stay_listing_links (
  user_id     uuid not null references auth.users (id) on delete cascade,
  channel     text not null,
  -- Το όνομα της καταχώρησης κανονικοποιημένο: πεζά, χωρίς τόνους και διπλά κενά.
  listing_key text not null,
  property_id uuid not null references public.user_properties (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, channel, listing_key)
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'stay_listing_links_channel_chk') then
    alter table public.stay_listing_links
      add constraint stay_listing_links_channel_chk check (channel in ('airbnb', 'booking'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stay_listing_links_key_len_chk') then
    alter table public.stay_listing_links
      add constraint stay_listing_links_key_len_chk check (char_length(listing_key) between 1 and 200);
  end if;
end $$;

create index if not exists idx_stay_listing_links_property on public.stay_listing_links (property_id);

alter table public.stay_listing_links enable row level security;

drop policy if exists own_stay_listing_links on public.stay_listing_links;
create policy own_stay_listing_links on public.stay_listing_links
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── ΚΑΜΙΑ ΓΡΑΜΜΗ ΣΕ ΞΕΝΟ ΑΚΙΝΗΤΟ ────────────────────────────────────────
-- Ο κανόνας του 20260810060000: η εγγραφή δένει και τον γονέα, όχι μόνο τον
-- χρήστη. Ο πίνακας γεννήθηκε μετά τη λίστα εκείνης της μετανάστευσης, οπότε
-- φέρνει μόνος του τις δύο πολιτικές (το δέχεται ο φύλακας `rls-parent-scope`).
drop policy if exists parent_ins_stay_listing_links on public.stay_listing_links;
create policy parent_ins_stay_listing_links on public.stay_listing_links as restrictive for insert
  with check (private.owns_parent_property(property_id));

drop policy if exists parent_upd_stay_listing_links on public.stay_listing_links;
create policy parent_upd_stay_listing_links on public.stay_listing_links as restrictive for update
  with check (private.owns_parent_property(property_id));

drop policy if exists mfa_stay_listing_links on public.stay_listing_links;
create policy mfa_stay_listing_links on public.stay_listing_links as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.stay_listing_links from anon, authenticated;
grant select, insert, update, delete on public.stay_listing_links to authenticated;

comment on table public.stay_listing_links is
  'Ποια καταχώρηση πλατφόρμας (Airbnb, Booking.com) αντιστοιχεί σε ποιο ακίνητο. Η απάντηση του ιδιοκτήτη στην πρώτη εισαγωγή CSV.';

create table if not exists public.reminder_dismissals (
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null,
  year       integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, year)
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reminder_dismissals_kind_chk') then
    alter table public.reminder_dismissals
      add constraint reminder_dismissals_kind_chk check (kind in ('enfia_insurance'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'reminder_dismissals_year_chk') then
    alter table public.reminder_dismissals
      add constraint reminder_dismissals_year_chk check (year between 2020 and 2100);
  end if;
end $$;

alter table public.reminder_dismissals enable row level security;

drop policy if exists own_reminder_dismissals on public.reminder_dismissals;
create policy own_reminder_dismissals on public.reminder_dismissals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists mfa_reminder_dismissals on public.reminder_dismissals;
create policy mfa_reminder_dismissals on public.reminder_dismissals as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.reminder_dismissals from anon, authenticated;
grant select, insert, delete on public.reminder_dismissals to authenticated;

comment on table public.reminder_dismissals is
  'Υπενθυμίσεις που ο ιδιοκτήτης έκλεισε με «Έγινε» για ένα έτος (π.χ. αίτηση έκπτωσης ΕΝΦΙΑ για ασφαλισμένη κατοικία).';
