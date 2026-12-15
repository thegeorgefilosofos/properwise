// Κενό υποκατάστατο για modules του Node που φτάνουν στον πάγκο της σύνδεσης μέσω κοινών εισαγωγών (δεν καλούνται εκεί).
const no = () => { throw new Error('δεν υπάρχει στον πάγκο'); };
export const createHmac = no, timingSafeEqual = no, randomBytes = no, createHash = no;
const stub = {};
export default stub;
