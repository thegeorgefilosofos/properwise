// Ο κωδικός της έρευνας και το SHA-256 του. Μόνο στον διακομιστή.
import { createHash, randomBytes } from 'node:crypto';

/** SHA-256 σε δεκαεξαδικό, ίδιο με το `encode(sha256(convert_to(c, 'UTF8')), 'hex')` της βάσης. */
export const surveyCodeHash = (code: string): string => createHash('sha256').update(code, 'utf8').digest('hex');

/** Νέος κωδικός (32 τυχαία byte σε base64url) μαζί με το hash που αποθηκεύεται. */
export function mintSurveyCode(): { code: string; hash: string } {
  const code = randomBytes(32).toString('base64url');
  return { code, hash: surveyCodeHash(code) };
}
