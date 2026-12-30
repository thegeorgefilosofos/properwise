# Το χωνί της εγγραφής

Η σελίδα `/signup` μετρά ανώνυμα οκτώ βήματα στον πίνακα
`public.signup_funnel`. Κάθε γραμμή είναι ένας μετρητής ανά ημέρα, βήμα,
κατηγορία πηγής, «μέσα σε εφαρμογή» και «από κινητό». Δεν υπάρχει γραμμή ανά
επισκέπτη, cookie, διεύθυνση IP ή User-Agent.

| Βήμα | Τι σημαίνει |
|---|---|
| `view` | άνοιξε η σελίδα εγγραφής |
| `app_note` | είδε την οδηγία της εφαρμογής (Instagram κ.ά.) αντί για το κουμπί της Google |
| `chrome` | πάτησε «Άνοιγμα στον Chrome» |
| `google` | πάτησε «Συνέχισε με Google» |
| `invalid` | η φόρμα τον σταμάτησε: Όροι, κωδικός (μετριέται κάθε φορά) |
| `submit` | η φόρμα email έφυγε προς τη βάση |
| `sent` | η βάση δέχτηκε την εγγραφή και έστειλε το email επιβεβαίωσης |
| `error` | η βάση απέρριψε την εγγραφή (μετριέται κάθε φορά) |

Τα υπόλοιπα βήματα μετριούνται μία φορά ανά φόρτωση σελίδας. Η επιβεβαίωση του
email δεν είναι εδώ: φαίνεται στο `auth.users.email_confirmed_at`.

## Η ανάγνωση

Μόνο ανάγνωση, από το SQL editor της Supabase ή με `service_role`:

```sql
select step, source, in_app, mobile, sum(n) as n
from public.signup_funnel
where day >= current_date - 7
group by 1, 2, 3, 4
order by array_position(
  array['view','app_note','chrome','google','invalid','submit','sent','error'], step),
  n desc;
```

Ανά ημέρα, μόνο τα κύρια βήματα:

```sql
select day,
  sum(n) filter (where step = 'view')   as view,
  sum(n) filter (where step = 'google') as google,
  sum(n) filter (where step = 'submit') as submit,
  sum(n) filter (where step = 'sent')   as sent
from public.signup_funnel
group by day order by day desc;
```

## Ποιο κοινό φέρνει εγγραφές (πρώτη σελίδα, 22/12/2026)

Η στήλη `page` είναι η ομάδα της πρώτης σελίδας της επίσκεψης
(`lib/analytics/signupPage.ts`): `home`, `owner` (υπολογιστές, πακέτα),
`accountant` (`/logistes`, `/en/for-accountants`), `tenant` (επιστροφή ενοικίου,
κόμβος ενοικιαστών), `guide` (οδηγοί, κόμβοι, προθεσμίες), `en`, `other`. Μόνο η
λέξη: καμία διαδρομή, κανένας referrer, τίποτα στη συσκευή ή στον λογαριασμό.
Σελίδες με μυστικό στη διεύθυνση (σύνδεσμος λογιστή, πύλη ενοικιαστή) μετρούν
`other`. Ο διαχειριστής τη βλέπει στις Ρυθμίσεις → Μετρήσεις, «Ποιο κοινό τους
έφερε». Το ίδιο σε SQL, τελευταίες 30 ημέρες:

```sql
select page,
  sum(n) filter (where step = 'view')   as view,
  sum(n) filter (where step = 'google') as google,
  sum(n) filter (where step = 'sent')   as sent,
  sum(n) filter (where step in ('google', 'sent')) as reached
from public.signup_funnel
where day >= current_date - 30
group by page
order by reached desc, view desc;
```

Οι εγγραφές με email που επιβεβαιώνονται στον διακομιστή (`confirmed`,
`elsewhere`) γράφονται `other`: εκεί η πρώτη σελίδα δεν είναι γνωστή. Για
σύγκριση κοινών μετρά το `sent` και το `google`.

## Το κανάλι των λογιστών (30 ημέρες)

`public.metrics_accountant_channel(30)` (20261222170100), με την πόρτα της
`metrics_admin`. Ορισμοί στο σχόλιο της μετανάστευσης· στην οθόνη του
διαχειριστή η ενότητα «Κανάλι λογιστών».

```sql
select jsonb_pretty(public.metrics_accountant_channel(30));
```

Από τον SQL editor (ρόλος υπηρεσίας, χωρίς την πόρτα), το ίδιο για έναν
λογιστή: ποιους κάλεσε και πόσοι δέχτηκαν.

```sql
select accountant_id, count(*) as invites,
       count(*) filter (where status = 'accepted') as accepted,
       count(accepted_owner) as linked_owners
from public.accountant_invites
where sent_at >= now() - interval '30 days'
group by accountant_id
order by invites desc;
```

## Τι να προσέξεις

- Πολλά `view` από `instagram` με `in_app = true` και λίγα `submit`: η
  οδηγία της εφαρμογής δεν αρκεί.
- `invalid` πολύ πάνω από το `submit`: η φόρμα κουράζει (κωδικός ή Όροι).
- `submit` χωρίς `sent`: σφάλμα της βάσης ή του email, δες τα `error`.
- Ταβάνι 1.000 ανά γραμμή και ημέρα, για να μη φουσκώνει από script.
