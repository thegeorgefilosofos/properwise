-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΡΕΙΣ ΔΙΟΡΘΩΣΕΙΣ ΥΠΟΛΟΓΙΣΜΩΝ, ΣΤΗΝ ΕΦΑΡΜΟΓΗ, ΧΩΡΙΣ EMAIL
-- ─────────────────────────────────────────────────────────────────────────
-- Βρέθηκαν στις 01/01/2027, με ανεξάρτητο υπολογισμό από τα κείμενα των ΦΕΚ:
--   1. Μονοκατοικία: 1,02 αντί για συντελεστή ορόφου (άρθρο 11 Ενότητα Α΄ παρ. 2
--      περ. δ΄ και ε΄ ν. 5219/2025). 100 τ.μ. ισόγειο: 282,80€ αντί για 288,46€.
--   2. Ενοίκια του 2025 στην Επισκόπηση και στη Νόα: έπαιρναν την κλίμακα του 2026.
--      20.000€ φορολογητέο: 3.550€ αντί για 4.250€ (άρθρο 40 ΚΦΕ).
--   3. Πρώτη τριετία ατομικής: ο μισός συντελεστής θέλει ακαθάριστα έως 10.000€
--      (άρθρο 29 παρ. 2 ΚΦΕ) και το ελάχιστο εισόδημα δεν εφαρμόζεται (άρθρο 28Γ παρ. 1).
-- send_email = false, όπως κάθε διόρθωση (απόφαση ιδιοκτήτη, 27/12/2026).
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.corrections (id, area, summary_el, summary_en, source, source_en, source_url, created_by, send_email) values
  ('d1a70000-2701-4000-8000-000000000002', 'enfia',
   'Αφορά μονοκατοικίες. Η εκτίμηση του ΕΝΦΙΑ έπαιρνε συντελεστή ορόφου, ενώ ο νόμος ορίζει για τη μονοκατοικία σταθερό συντελεστή 1,02. Σε ισόγειο η εκτίμηση ήταν 2% χαμηλότερη.',
   'This concerns detached houses. Our ENFIA estimate used a floor coefficient, but the law sets a fixed coefficient of 1.02 for a detached house. For a ground-floor house the estimate was 2% too low.',
   'Άρθρο 11 ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025)', 'Article 11 of Law 5219/2025 (Government Gazette A 130/18.07.2025)',
   'https://api.et.gr/apiFEK/1/2025/130/pdf#page=21', 'PROPERWISE', false),
  ('d1a70000-2701-4000-8000-000000000003', 'rent_tax',
   'Αφορά τα ενοίκια του 2025. Στην Επισκόπηση και στις απαντήσεις της Νόας ο φόρος τους έβγαινε με την κλίμακα του 2026 και ήταν χαμηλότερος για εισόδημα πάνω από 12.000€. Η Λογιστική τον έδειχνε σωστά.',
   'This concerns 2025 rents. The Overview and Noa’s answers worked out the tax with the 2026 brackets, so it was too low for income above €12,000. Accounting showed it correctly.',
   'Άρθρο 40 ΚΦΕ (ν. 4172/2013), ν. 5246/2025 (ΦΕΚ Α΄ 198/11.11.2025)', 'Article 40 of the Income Tax Code (Law 4172/2013), Law 5246/2025 (Government Gazette A 198/11.11.2025)',
   'https://api.et.gr/apiFEK/1/2025/198/pdf', 'PROPERWISE', false),
  ('d1a70000-2701-4000-8000-000000000004', 'income_tax',
   'Αφορά ατομικές επιχειρήσεις στην πρώτη τριετία. Ο μισός συντελεστής του πρώτου κλιμακίου ισχύει μόνο με ακαθάριστα έως 10.000€ τον χρόνο και το τεκμαρτό ελάχιστο εισόδημα δεν εφαρμόζεται. Τα υπολογίζαμε και τα δύο διαφορετικά.',
   'This concerns sole proprietors in their first three years. The halved first-bracket rate applies only with gross income up to €10,000 a year, and the minimum deemed income does not apply. We had both wrong.',
   'Άρθρο 29 παρ. 2 και άρθρο 28Γ ΚΦΕ (ΦΕΚ Α΄ 167/2013, ΦΕΚ Α΄ 204/2023)', 'Article 29(2) and Article 28C of the Income Tax Code (Government Gazette A 167/2013, A 204/2023)',
   'https://api.et.gr/apiFEK/1/2023/204/pdf', 'PROPERWISE', false)
on conflict (id) do nothing;
