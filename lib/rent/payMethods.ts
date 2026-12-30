/** Τρόποι πληρωμής ενοικίου, με σταθερή σειρά: η σειρά δένει τις μεταφράσεις (Ενοικιαστές, πύλη). */
export const PAY_METHODS = ['Μετρητά', 'Τραπεζική κατάθεση', 'Ηλεκτρονική πληρωμή', 'Κάρτα', 'IRIS'] as const;
export type PayMethod = typeof PAY_METHODS[number];

/** Ο τρόπος σε άλλη γλώσσα, από παράλληλο πίνακα· άγνωστος ή παλιός μένει όπως γράφτηκε. */
export const payMethodIn = (method: string, names?: readonly string[]): string => {
  const i = (PAY_METHODS as readonly string[]).indexOf(method);
  return i >= 0 && names?.[i] ? names[i] : method;
};
