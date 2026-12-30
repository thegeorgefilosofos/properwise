// Η ελληνική αρχική για όποιον κουβαλά cookie συνεδρίας: ίδια σελίδα και ίδια
// μεταδεδομένα με το app/page.tsx, αποδομένη ανά αίτημα (lib/security/staticCsp.ts).
import { HOME_TAB_TITLE } from '@/lib/core/site';
import { HOME_DESCRIPTION } from '../homeDescription';
import HomeLanding from '../HomeLanding';
import { homeLoggedIn } from './loggedIn';

export { metadata } from '../page';

export default async function HomeWithSession() {
  return <HomeLanding locale="el" description={HOME_DESCRIPTION} pageName={HOME_TAB_TITLE} loggedIn={await homeLoggedIn()} />;
}
