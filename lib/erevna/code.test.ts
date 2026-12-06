// npx tsx lib/erevna/code.test.ts
// Ο κωδικός της έρευνας: τυχαίος, 256 bit· στη βάση μόνο το SHA-256 του.
import { isSurveyCode, SURVEY_CODE_DAYS, SURVEY_CODE_PARAM } from './code';
import { mintSurveyCode, surveyCodeHash } from './mint';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

// SHA-256 του «abc», από το παράρτημα του FIPS 180-2.
ok(surveyCodeHash('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA-256 σε δεκαεξαδικό, όπως το encode(sha256(..),\'hex\') της βάσης');

const a = mintSurveyCode(), b = mintSurveyCode();
ok(a.code.length === 43, `43 χαρακτήρες base64url (${a.code.length})`);
ok(/^[A-Za-z0-9_-]+$/.test(a.code), 'μόνο χαρακτήρες base64url, χωρίς =');
ok(a.code !== b.code, 'δύο κωδικοί δεν βγαίνουν ίδιοι');
ok(a.hash === surveyCodeHash(a.code), 'το hash είναι του ίδιου του κωδικού');
ok(/^[0-9a-f]{64}$/.test(a.hash), 'το hash ταιριάζει στον έλεγχο της στήλης');
ok(a.hash !== a.code, 'ο κωδικός δεν αποθηκεύεται αυτούσιος');

ok(isSurveyCode(a.code), 'ο κωδικός που βγήκε περνά τον έλεγχο σχήματος');
ok(!isSurveyCode(a.code.slice(1)), '42 χαρακτήρες δεν περνούν');
ok(!isSurveyCode(`${a.code}x`), '44 χαρακτήρες δεν περνούν');
ok(!isSurveyCode('1'), 'μαντεψιά δεν περνά');
ok(!isSurveyCode(`${a.code.slice(0, 42)}=`), 'χαρακτήρας εκτός base64url δεν περνά');
ok(!isSurveyCode(null) && !isSurveyCode(undefined) && !isSurveyCode(42), 'μη κείμενο δεν περνά');

ok(SURVEY_CODE_PARAM === 'erevna', 'η παράμετρος της εγγραφής λέγεται erevna');
ok(SURVEY_CODE_DAYS === 30, 'ο σύνδεσμος ισχύει 30 ημέρες');

console.log(`\nerevna/code — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
