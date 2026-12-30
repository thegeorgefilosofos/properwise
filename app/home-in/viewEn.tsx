// Η αγγλική αρχική για όποιον κουβαλά cookie συνεδρίας: ίδια σελίδα και ίδια
// μεταδεδομένα με το app/en/view.tsx, αποδομένη ανά αίτημα (lib/security/staticCsp.ts).
import { LANDING_EN } from '@/lib/i18n/en/landing';
import HomeLanding from '../HomeLanding';
import { homeLoggedIn } from './loggedIn';

export { metadata } from '../en/view';

export default async function HomeEnWithSession() {
  return <HomeLanding locale="en" description={LANDING_EN.description} pageName={LANDING_EN.title} loggedIn={await homeLoggedIn()} />;
}
