'use server';
// Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ ως ενέργεια διακομιστή, όχι διαδρομή API:
// τρέχει μέσα στη συνάρτηση που ήδη αποδίδει τη σελίδα, άρα καμία νέα συνάρτηση
// σε κάθε ανάπτυξη (το σκεπτικό και οι φυλάξεις: lib/erevna/serve.ts).
import { headers } from 'next/headers';
import { serveErevna } from '@/lib/erevna/serve';
import type { SubmitBody } from '@/lib/erevna/submit';

export async function submitErevna(body: unknown): Promise<SubmitBody> {
  return serveErevna(await headers(), body);
}
