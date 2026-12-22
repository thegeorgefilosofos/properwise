-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΒΛΕΠΕΙ ΤΗΝ ΑΝΤΑΜΟΙΒΗ ΤΟΥ ΓΡΑΦΕΙΟΥ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: Απόφαση ιδιοκτήτη 22/12/2026: «Εβδομαδιαίο email: δεν βλέπει ακόμη
-- την ανταμοιβή του γραφείου». Συνέχεια της 20261221170000 (απόφαση
-- ιδιοκτήτη 21/12/2026, πρόγραμμα για λογιστές).
--
-- ΤΙ ΗΤΑΝ. Η ανταμοιβή (`private.firm_reward_earned`) φτάνει στον πίνακα από
-- τη `public.my_firm_reward()`, που διαβάζει το `auth.uid()`. Η εβδομαδιαία
-- σύνοψη (lib/digest/weeklyLoad.ts) τρέχει με τον ρόλο υπηρεσίας, χωρίς
-- `auth.uid()`: μέλος γραφείου με την ανταμοιβή που έχει και δικά του ακίνητα
-- έβλεπε στο email χαμηλότερο πακέτο από την οθόνη.
--
-- ΤΙ ΑΛΛΑΖΕΙ. Νέα `public.firm_reward_for(uuid)`: η ίδια απάντηση με το
-- `earned` της `my_firm_reward`, για ρητό χρήστη. ΜΟΝΟ ρόλος υπηρεσίας: από
-- τον περιηγητή θα έλεγε για οποιονδήποτε αν είναι μέλος γραφείου με δέκα
-- ενεργούς πελάτες. Στο `public` γιατί εκεί φτάνει η κλήση `rpc` του πελάτη
-- υπηρεσίας· το σώμα δεν κάνει τίποτα άλλο από την κλήση της ιδιωτικής.
--
-- ΤΙ ΔΕΝ ΑΛΛΑΖΕΙ. Ο κανόνας της ανταμοιβής, η `user_plan_rank`, η
-- `my_firm_reward` και ό,τι βλέπει ο πελάτης. Η συμπεριφορά:
-- scripts/db/firm-free-probe.sql §8.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.firm_reward_for(p_uid uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select coalesce(private.firm_reward_earned(p_uid), false);
$$;

alter function public.firm_reward_for(uuid) owner to postgres;
revoke all     on function public.firm_reward_for(uuid) from public, anon, authenticated;
grant  execute on function public.firm_reward_for(uuid) to service_role;

comment on function public.firm_reward_for(uuid) is
  'Η ανταμοιβή του λογιστικού γραφείου για ρητό χρήστη. Μόνο service_role (εβδομαδιαία σύνοψη): για τον πελάτη θα ήταν απαρίθμηση μελών γραφείου.';
