-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΕΠΙΣΚΟΠΗΣΗ ΑΝΑΝΕΩΝΕΤΑΙ ΜΟΝΗ ΤΗΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- ΕΝΑΣ ΠΙΝΑΚΑΣ ΠΟΥ ΛΕΙΠΕΙ ΡΙΧΝΕΙ ΟΛΟΚΛΗΡΟ ΤΟ ΚΑΝΑΛΙ. Η Επισκόπηση ακούει έντεκα πίνακες
-- και οι πέντε δεν ήταν στη δημοσίευση: η συνδρομή απορριπτόταν («Unable to subscribe…
-- rent_payments») και δεν ανανεωνόταν ούτε για όσους υπήρχαν. Το ίδιο οι Επισκέπτες και
-- ο ΑΜΑ με το user_properties. Μετρημένο στην παραγωγή, 30/12/2026.
--
-- ΚΑΜΙΑ ΝΕΑ ΠΡΟΣΒΑΣΗ: κάθε συνδρομή περνά από την ίδια RLS με το select.
-- Φύλακας: scripts/guard-realtime-tables.mjs.
-- ═══════════════════════════════════════════════════════════════════════════
do $r$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array['rent_payments', 'loans', 'inventory_items', 'contacts', 'property_documents', 'user_properties'] loop
    if not (select c.relrowsecurity from pg_class c where c.oid = format('public.%I', t)::regclass) then
      raise exception 'ζωντανή ενημέρωση χωρίς RLS: %', t;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $r$;
