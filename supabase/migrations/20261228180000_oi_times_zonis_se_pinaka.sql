-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΤΙΜΕΣ ΖΩΝΗΣ ΟΛΗΣ ΤΗΣ ΧΩΡΑΣ, ΣΕ ΔΥΟ ΠΙΝΑΚΕΣ ΚΑΙ ΔΥΟ ΣΥΝΑΡΤΗΣΕΙΣ ΑΝΑΓΝΩΣΗΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Ο υπολογιστής ΕΝΦΙΑ ζητά την τιμή ζώνης και έστελνε τον επισκέπτη σε άλλη
-- ιστοσελίδα για να τη βρει. Εδώ γράφει την περιοχή του και διαλέγει ζώνη.
--
-- ΠΗΓΗ. Παράρτημα Α της απόφασης 57732 ΕΞ 2021 (ΦΕΚ Β΄ 2375/07.06.2021), με τις
-- διορθώσεις της 19033 ΕΞ 2022 (ΦΕΚ Β΄ 771/21.02.2022) και τον Μητροπολιτικό Πόλο
-- Ελληνικού (ΦΕΚ Β΄ 4212/09.08.2022 και 7130/30.12.2024). Τα όρια των ζωνών: Παράρτημα Β
-- της ίδιας απόφασης και οι πίνακες της ΠΟΛ.1034/2007 (ΦΕΚ Β΄ 269/28.02.2007), που
-- μένουν σε ισχύ κατά το άρθρο 1 παρ. 2.
--
-- ΑΣΦΑΛΕΙΑ. Δημόσια δεδομένα, κλειστοί πίνακες: RLS χωρίς πολιτική και κανένα δικαίωμα
-- σε ρόλο πελάτη. Η ανάγνωση περνά μόνο από τις zone_search και zone_area, που
-- επιστρέφουν λίγες γραμμές τη φορά. Τίποτα δεν γράφεται από τον περιηγητή.
--
-- ΑΝΑΝΕΩΣΗ. Νέα απόφαση σημαίνει νέα μετανάστευση δεδομένων, από το
-- scripts/zones/README.md. Οι κωδικοί ζώνης είναι του Υπουργείου και δεν αλλάζουν.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.zone_areas (
  id            integer primary key,
  name          text not null,
  municipality  text not null,
  community     text not null default '',
  hint          text not null default '',
  name_key      text not null,
  search        text not null
);

create table if not exists public.zone_prices (
  code         integer primary key,
  area_id      integer not null references public.zone_areas (id) on delete cascade,
  letter       text not null,
  is_linear    boolean not null,
  position     smallint not null,
  eur_per_sqm  integer not null check (eur_per_sqm between 100 and 50000),
  bounds       text
);

create index if not exists zone_prices_area_idx on public.zone_prices (area_id, position);

comment on table public.zone_areas is
  'Οικισμοί με τιμή ζώνης. id: ο μικρότερος κωδικός ζώνης του οικισμού. search: κεφαλαία χωρίς τόνους.';
comment on table public.zone_prices is
  'Τιμές ζώνης ανά τ.μ. code: ο κωδικός ζώνης του Υπουργείου. bounds: οι δρόμοι που ορίζουν τη ζώνη, όπως τους γράφει το ΦΕΚ.';

alter table public.zone_areas enable row level security;
alter table public.zone_prices enable row level security;
revoke all on public.zone_areas, public.zone_prices from public, anon, authenticated;

-- Έως οκτώ οικισμοί για ό,τι έγραψε ο επισκέπτης. Κάθε λέξη αρχίζει μια λέξη του
-- ονόματος, του δήμου ή της γειτονιάς. Πρώτα οι μεγαλύτεροι, στην ισοπαλία όσοι
-- αρχίζουν από αυτό που γράφτηκε. Τα % και _ αφαιρούνται: δεν είναι χαρακτήρες ονόματος.
create or replace function public.zone_search(p_query text)
returns table (id integer, name text, municipality text, community text, hint text, zones integer, min_eur integer, max_eur integer)
language sql stable security definer set search_path = ''
as $$
  with w as (
    select regexp_split_to_array(btrim(regexp_replace(left(coalesce(p_query, ''), 60), '[^Α-Ω0-9]+', ' ', 'g')), ' ') as words
  ), hit as (
    select a.*
      from public.zone_areas a, w
     where length(w.words[1]) >= 2
       and not exists (
         select 1 from unnest(w.words[1:5]) as x(word)
          where ' ' || a.search not like '% ' || x.word || '%')
  )
  select h.id, h.name, h.municipality, h.community, h.hint,
         count(z.code)::integer, min(z.eur_per_sqm), max(z.eur_per_sqm)
    from hit h
    join public.zone_prices z on z.area_id = h.id, w
   group by h.id, h.name, h.municipality, h.community, h.hint, h.name_key, w.words
   order by count(z.code) desc, (h.name_key like w.words[1] || '%') desc, h.name
   limit 8
$$;

-- Οι ζώνες ενός οικισμού, με τη σειρά των γραμμάτων του ΦΕΚ.
create or replace function public.zone_area(p_id integer)
returns table (code integer, letter text, is_linear boolean, eur_per_sqm integer, bounds text)
language sql stable security definer set search_path = ''
as $$
  select z.code, z.letter, z.is_linear, z.eur_per_sqm, z.bounds
    from public.zone_prices z
   where z.area_id = p_id
   order by z.position
$$;

comment on function public.zone_search(text) is 'Δημόσια αναζήτηση οικισμού για την τιμή ζώνης. Έως οκτώ αποτελέσματα.';
comment on function public.zone_area(integer) is 'Οι ζώνες ενός οικισμού με την τιμή και τα όριά τους.';

revoke all on function public.zone_search(text) from public;
revoke all on function public.zone_area(integer) from public;
grant execute on function public.zone_search(text) to anon, authenticated;
grant execute on function public.zone_area(integer) to anon, authenticated;
