import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import {
  LOCAL_LEVY as L, ARTA_2026, TAP_CERTIFICATE_REPEALED, localLevy, oldLevies, perMilleText, diavgeiaSearchUrl,
} from '@/lib/guides/localLevy';
import { LEVY_TOWNS, LEVY_TOWNS_READ_AT } from '@/lib/guides/levyTowns';
import { SOURCES } from '@/lib/guides/sources';
import { longDateEn } from '@/lib/i18n/en/dates';
import { countEn, gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { GuideTable, type GlanceFact } from '../../../odigos/GuideParts';
import { LevyTownFinder } from '../../../odigos/telos-topikis-anaptyxis/LevyTownFinder';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Τέλος Τοπικής Ανάπτυξης» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Συντελεστές, προθεσμίες και ποσά από το lib/guides/localLevy.ts, οι δήμοι και
// οι αποφάσεις τους από το lib/guides/levyTowns.ts, με τα ίδια παραδείγματα του
// ελληνικού οδηγού. Τα άρθρα και οι 23/12/2026, 31/12/2026 είναι γραμμένα με το
// χέρι, όπως και εκεί. Οι δήμοι διαβάζονται με τον κωδικό τους στη Διαύγεια
// (`uid`): το αγγλικό αρχείο δεν γράφει ελληνικά. Τα ονόματά τους στα αγγλικά
// είναι το `TOWN_EN`· δήμος χωρίς αγγλικό όνομα σταματά το χτίσιμο.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/local-development-charge-greece';
const EL = '/odigos/telos-topikis-anaptyxis';
const f = fmtFor('en');

/** «Όνομα|άλλες γραφές»: φαίνεται το πρώτο μέρος, η αναζήτηση διαβάζει και τα δύο. */
const TOWN_EN: Readonly<Record<number, string>> = {
  6001: 'Avdira|Abdera', 6002: 'Agathonisi', 6003: 'Agia', 6004: 'Agia Varvara', 6005: 'Agia Paraskevi', 6006: 'Agios Vasileios',
  6007: 'Agios Dimitrios', 6008: 'Agios Efstratios', 6195: 'Agios Nikolaos', 6009: 'Agioi Anargyroi – Kamatero', 6010: 'Agkistri|Angistri',
  6011: 'Agrafa', 6012: 'Agrinio', 6013: 'Athens|Athina', 6014: 'Aigaleo|Egaleo', 6015: 'Aigialeia|Aigio Egio', 6016: 'Aegina|Aigina Egina',
  6017: 'Aktio – Vonitsa|Actium', 6018: 'Alexandreia', 6019: 'Alexandroupoli', 6020: 'Aliartos', 6021: 'Alimos', 6022: 'Almyros',
  6023: 'Almopia|Aridaia', 6024: 'Alonnisos', 6025: 'Amari', 6026: 'Marousi|Amarousio', 6027: 'Amorgos', 6028: 'Ampelokipoi – Menemeni',
  6029: 'Amyntaio', 6030: 'Amfikleia – Elateia', 6031: 'Amfilochia', 6032: 'Amfipoli', 6033: 'East Mani|Anatoliki Gytheio',
  100049544: 'East Samos|Anatoliki Vathy', 6034: 'Anafi', 6035: 'Andravida – Kyllini', 6036: 'Andritsaina – Krestena', 6037: 'Andros',
  6038: 'Antiparos', 6039: 'Anogeia', 6040: 'Apokoronas', 6041: 'Argithea', 100049102: 'Argostoli|Kefalonia Cephalonia', 6226: 'Argos Orestiko',
  6042: 'Argos – Mycenae|Mykines', 6043: 'Aristotelis|Halkidiki', 6044: 'Arriana', 6045: 'Arta', 6046: 'Ancient Olympia|Archaia',
  6047: 'Archanes – Asterousia', 6048: 'Aspropyrgos', 6049: 'Astypalaia', 6050: 'Acharnes|Menidi', 6051: 'Vari – Voula – Vouliagmeni',
  100048875: 'Velvento', 6052: 'Velo – Vocha', 6053: 'Veria|Veroia', 6054: 'Viannos', 6055: 'Visaltia|Nigrita', 6056: 'Voio|Siatista', 6057: 'Volvi',
  6058: 'Volos', 100049339: 'North Corfu|Voreia Kerkyra', 6059: 'North Kynouria|Voreia Astros', 6060: 'North Tzoumerka|Voreia', 6061: 'Vrilissia',
  6062: 'Vyronas|Byron', 6063: 'Galatsi', 6064: 'Gavdos', 6065: 'Georgios Karaiskakis', 6066: 'Glyfada', 6067: 'Gortyna', 6068: 'Gortynia',
  6069: 'Grevena', 6070: 'Dafni – Ymittos', 6071: 'Delta', 6072: 'Delphi|Delfoi', 6073: 'Deskati', 6074: 'Didymoteicho', 6075: 'Dionysos',
  6076: 'Dion – Olympos|Litochoro', 6077: 'Dirfys – Messapia', 6078: 'Distomo – Arachova – Antikyra', 6079: 'Domokos', 6080: 'Doxato', 6081: 'Drama',
  6082: 'West Achaea|Dytiki Achaia', 100049040: 'West Lesvos|Dytiki Lesbos', 6083: 'West Mani|Dytiki Kardamyli',
  100049554: 'West Samos|Dytiki Karlovasi', 6084: 'Dodoni', 6085: 'Dorida', 6086: 'Edessa', 6087: 'Elassona', 6088: 'Elafonisos',
  6157: 'Eleftherio Kordelio – Evosmos', 6089: 'Elefsina|Eleusis', 6090: 'Elliniko – Argyroupoli', 6091: 'Emmanouil Pappas',
  6092: 'Eordaia|Ptolemaida', 6093: 'Epidaurus|Epidavros', 6094: 'Eretria', 6095: 'Ermionida|Kranidi Porto Heli', 6096: 'Erymanthos',
  6097: 'Evrotas', 6098: 'Zagora – Mouresi|Pelion Pilio', 6099: 'Zagori', 6100: 'Zakynthos|Zante', 6101: 'Zacharo', 6102: 'Ziros', 6103: 'Zitsa',
  6104: 'Zografou', 6105: 'Igoumenitsa', 6106: 'Ilida|Elis Amaliada', 6107: 'Ilioupoli', 6108: 'Irakleia|Serres',
  6109: 'Irakleio (Attica)|Heraklion Neo', 6325: 'Heraklion (Crete)|Irakleio', 6110: 'Thasos', 6111: 'Thermaikos|Peraia', 6112: 'Thermi',
  6113: 'Thermo', 6114: 'Thessaloniki|Salonica', 6115: 'Thiva|Thebes', 6116: 'Santorini|Thira', 6117: 'Iasmos', 6118: 'Ierapetra',
  6119: 'Mesolongi|Messolonghi Iera Poli', 6120: 'Ios', 6121: 'Ithaca|Ithaki', 6122: 'Ikaria', 6123: 'Ilion', 6124: 'Istiaia – Aidipsos',
  6125: 'Ioannina|Giannena', 6126: 'Kavala', 6127: 'Kaisariani', 6128: 'Kalavryta', 6129: 'Kalamaria', 6130: 'Kalamata', 6132: 'Kallithea',
  6133: 'Kalymnos', 6202: 'Kamena Vourla', 6134: 'Kantanos – Selino', 6135: 'Karditsa', 6136: 'Karpathos', 6137: 'Karpenisi', 6138: 'Karystos',
  6139: 'Kasos', 6140: 'Kassandra', 6141: 'Kastoria', 6142: 'Katerini', 6143: 'Kato Nevrokopi', 6144: 'Kea|Tzia',
  100049209: 'Central Corfu and Diapontian Islands|Kentriki Kerkyra', 6145: 'Central Tzoumerka|Kentrika', 6146: 'Keratsini – Drapetsona',
  6149: 'Kifisia', 6150: 'Kileler', 6151: 'Kilkis', 6152: 'Kimolos', 6153: 'Kissamos', 6154: 'Kozani', 6155: 'Komotini', 6156: 'Konitsa',
  6158: 'Corinth|Korinthos', 6159: 'Korydallos', 6160: 'Kropia|Koropi', 6161: 'Kythira|Cythera', 6162: 'Kythnos', 6163: 'Kymi – Aliveri',
  6164: 'Kos', 6165: 'Langadas', 6166: 'Lamia', 6167: 'Larissa|Larisa', 6168: 'Lavreotiki|Lavrio', 6169: 'Livadeia', 6170: 'Leipsoi|Lipsi',
  6171: 'Leros', 6173: 'Lefkada|Lefkas', 6174: 'Limnos|Lemnos', 100049127: 'Lixouri|Kefalonia Cephalonia', 6175: 'Limni Plastira|Lake Plastiras',
  6176: 'Lokroi|Atalanti', 6177: 'Loutraki – Perachora – Agioi Theodoroi', 6178: 'Lykovrysi – Pefki', 6179: 'Makrakomi', 6180: 'Malevizi|Gazi',
  6181: 'Mandra – Eidyllia', 6182: 'Mantoudi – Limni – Agia Anna|Evia', 6183: 'Marathon|Marathonas', 6184: 'Markopoulo Mesogaias',
  6185: 'Maroneia – Sapes', 6186: 'Megalopoli', 6187: 'Meganisi', 6188: 'Megara', 6189: 'Kastellorizo|Megisti', 6190: 'Messini', 6191: 'Metamorfosi',
  100062933: 'Meteora|Kalabaka Kalampaka', 6192: 'Metsovo', 6193: 'Milos', 6194: 'Minoa Pediada', 6196: 'Monemvasia', 6197: 'Moschato – Tavros',
  6198: 'Mouzaki', 6199: 'Myki', 6200: 'Mykonos', 6201: 'Mylopotamos', 100049029: 'Mytilene|Mytilini Lesvos',
  6203: 'Naxos and Small Cyclades|Mikres Kyklades', 6204: 'Naousa', 6205: 'Nafpaktia|Nafpaktos', 6206: 'Nafplio', 6207: 'Neapoli – Sykies',
  6208: 'Nea Zichni', 6209: 'Nea Ionia', 6210: 'Nea Propontida|Moudania', 6211: 'Nea Smyrni', 100035023: 'Nea Filadelfeia – Nea Chalkidona',
  6212: 'Nemea', 6213: 'Nestorio', 6214: 'Nestos', 6215: 'Nikaia – Agios Ioannis Rentis', 6216: 'Nikolaos Skoufas', 6217: 'Nisyros',
  100049235: 'South Corfu|Notia Kerkyra', 6218: 'South Kynouria|Notia Leonidio', 6219: 'South Pelion|Notio Pilio', 6220: 'Xanthi', 6221: 'Xiromero',
  6222: 'Xylokastro – Evrostini', 6223: 'Oinousses', 6224: 'Oichalia', 6225: 'Orestiada', 6227: 'Lasithi Plateau|Oropedio', 6228: 'Orchomenos',
  6229: 'Pangaio', 6230: 'Paiania', 6231: 'Paionia|Polykastro', 6232: 'Palaio Faliro', 6233: 'Palamas', 6234: 'Pallini', 6235: 'Paxos|Paxoi',
  6236: 'Papagou – Cholargos', 6237: 'Paranesti', 6238: 'Parga', 6239: 'Paros', 6240: 'Patmos', 6241: 'Patras', 6242: 'Pavlos Melas|Stavroupoli',
  6243: 'Piraeus|Peiraias Pireas', 6244: 'Pella|Giannitsa', 6245: 'Penteli', 6246: 'Perama', 6247: 'Peristeri', 6248: 'Petroupoli', 6249: 'Pineios',
  6250: 'Platanias', 6251: 'Polygyros', 6252: 'Poros', 6253: 'Preveza', 6254: 'Prespes', 6255: 'Prosotsani', 6256: 'Pydna – Kolindros',
  6257: 'Pylaia – Chortiatis', 6258: 'Pyli', 6259: 'Pylos – Nestor', 6260: 'Pyrgos', 6261: 'Pogoni', 6262: 'Rafina – Pikermi', 6263: 'Rethymno',
  6264: 'Rigas Feraios|Velestino', 6265: 'Rhodes|Rodos', 6266: 'Salamina|Salamis', 100049133: 'Sami|Kefalonia Cephalonia',
  6267: 'Samothrace|Samothraki', 6269: 'Saronikos|Anavyssos Kalyvia', 100048870: 'Servia', 6271: 'Serifos', 6272: 'Serres', 6273: 'Sitia',
  6274: 'Sithonia', 6275: 'Sikinos', 6276: 'Sikyona|Kiato', 6277: 'Sintiki|Sidirokastro', 6278: 'Sifnos', 6279: 'Skiathos', 6280: 'Skopelos',
  6281: 'Skydra', 6282: 'Skyros', 6283: 'Souli|Paramythia', 6284: 'Soufli', 6285: 'Sofades', 6286: 'Sparta|Sparti', 6287: 'Spata – Artemida',
  6288: 'Spetses', 6289: 'Stylida', 6290: 'Symi', 6291: 'Syros – Ermoupoli', 6292: 'Sfakia', 6293: 'Tanagra', 6294: 'Tempi', 6295: 'Tilos',
  6296: 'Tinos', 6297: 'Topeiros', 6298: 'Trikala', 6299: 'Tripoli', 6300: 'Trifylia|Kyparissia', 6301: 'Troizinia – Methana', 6302: 'Tyrnavos',
  6303: 'Hydra|Ydra', 6304: 'Faistos|Phaistos', 6305: 'Farkadona', 6306: 'Farsala', 6308: 'Filiates', 6322: 'Filothei – Psychiko', 6309: 'Florina',
  6310: 'Folegandros', 6311: 'Fournoi Korseon', 6312: 'Fyli', 6313: 'Chaidari', 6314: 'Chalandri', 6315: 'Chalkidona', 6316: 'Chalki',
  6317: 'Chalkida', 6318: 'Chania', 6319: 'Hersonissos|Chersonisos', 6320: 'Chios', 6321: 'Psara', 6323: 'Oraiokastro', 6324: 'Oropos',
};
const townEn = (uid: number): string => {
  const name = TOWN_EN[uid]?.split('|')[0];
  if (!name) throw new Error(`local-development-charge-greece: no English name for municipality ${uid} (TOWN_EN)`);
  return name;
};

const rate = (n: number): string => perMilleText(n).replace(',', '.');
const MIN = rate(L.minPerMille);
const MAX = rate(L.maxPerMille);
const FROM = longDateEn(L.billsIssuedAfter);
const FALLBACK = longDateEn(L.fallbackUntil);
const REPEALED = longDateEn(TAP_CERTIFICATE_REPEALED);
const READ_AT = longDateEn(LEVY_TOWNS_READ_AT);

// Το παράδειγμα της σύντομης απάντησης και ο πίνακας, από τον ίδιο πολλαπλασιασμό.
const EX_VALUE = 100_000;
const EX = { min: localLevy(EX_VALUE, L.minPerMille), max: localLevy(EX_VALUE, L.maxPerMille) };
const VALUES = [30_000, 50_000, 100_000, 150_000, 200_000, 300_000] as const;
const RATES = [L.minPerMille, 0.50, L.maxPerMille] as const;

/** Οι δήμοι των παραδειγμάτων, με τον κωδικό τους. */
const TOWN = { arta: 6045, athens: 6013, lefkada: 6173, chalandri: 6314 } as const;
const rateOf = (uid: number): number => LEVY_TOWNS.find(t => t.uid === uid)!.perMille!;

// ΠΡΙΝ ΚΑΙ ΜΕΤΑ, με τα στοιχεία του Δήμου Αρταίων, όπως στον ελληνικό οδηγό.
const ARTA_RATE = rateOf(TOWN.arta);
const HOME = { sqm: 80, age: 0.60 } as const;
const COMPARE = [600, 1_400].map(zone => {
  const value = HOME.sqm * zone * HOME.age;
  return { zone, before: oldLevies({ value, sqm: HOME.sqm, ...ARTA_2026 }), after: localLevy(value, ARTA_RATE) };
});
const EVEN_ZONE = Math.round(ARTA_2026.fixPerSqm / ((ARTA_RATE - ARTA_2026.tapPerMille) / 1000) / HOME.age);

const caseRow = (what: string, value: number, uid: number, share = 1) => {
  const year = localLevy(value, rateOf(uid)) * share;
  return { what, where: `Value ${f.feWhole(value)}, Municipality of ${townEn(uid)}`, year: f.fe(year), month: f.fe(Math.round(year / 12 * 100) / 100) };
};
const CASES = [
  caseRow('Small flat', 50_000, TOWN.lefkada),
  caseRow('Flat that is let', 150_000, TOWN.athens),
  caseRow('Detached house', 200_000, TOWN.chalandri),
  caseRow('Flat with a 50% share', 100_000, TOWN.athens, 0.5),
  caseRow('Holiday home that stays closed', 30_000, TOWN.lefkada),
];

const RATED = LEVY_TOWNS.filter(t => t.perMille !== null);
const BY_RATE = [...new Set(RATED.map(t => t.perMille as number))].sort((a, b) => a - b)
  .map(r => ({ rate: r, towns: RATED.filter(t => t.perMille === r).map(t => townEn(t.uid)).sort((a, b) => a.localeCompare(b, 'en')) }));
const LOWEST = BY_RATE[0], HIGHEST = BY_RATE[BY_RATE.length - 1];
const AT_MAX = RATED.filter(t => t.perMille === L.maxPerMille).length;
const ABOVE = RATED.filter(t => (t.perMille as number) > L.maxPerMille).length;

const H1 = 'Greece’s Local Development Charge from 2027';
const DESC = `From ${L.billsIssuedAfter.slice(0, 4)}, one municipal charge replaces two on Greek electricity bills. Who owes it when a home is let, how much it is and who is exempt.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-local-charge') });
}

const GLANCE: readonly GlanceFact[] = [
  { k: 'Applies to', v: `bills issued after ${FROM}` },
  { k: 'Who owes it', v: 'the owner' },
  { k: 'Rate', v: `${MIN} to ${MAX}` },
  { k: 'Where it is paid', v: 'on the electricity bill' },
];

const LAW = lawEn(SOURCES.law5314.cite);
const LAW_5371 = lawEn(SOURCES.law5371.cite);
const LAW_5076 = lawEn(SOURCES.law5076.cite);
const LAW_1080 = lawEn(SOURCES.law1080.cite);

const FAQ: EnFaq[] = [
  {
    q: 'Can the tenant deduct the Local Development Charge from the rent?',
    a: `Yes, when the electricity account is in the tenant’s name. The tenant pays it with the electricity and deducts it from the rent, unless the lease says otherwise (Article 395(2) of ${LAW}).`,
  },
  {
    q: 'My lease mentions only “TAP”. What applies?',
    a: 'The law says that references to TAP are read as references to the new charge in laws, administrative acts and court decisions (Article 447(3)). It does not mention private leases. The safe solution is a written agreement between landlord and tenant that names the Local Development Charge (Telos Topikis Anaptyxis).',
  },
  {
    q: 'Why is the new charge on a bill for electricity used in 2026?',
    a: `What counts is the date the bill is issued, not the period of use. The charge applies to bills issued after ${FROM} (Article 448(1), as in force since 23 December 2026).`,
  },
  {
    q: 'The home is closed or has no electricity. Do I owe the charge?',
    a: `Yes. The articles on the charge give no exemption or reduction for a closed property. Where there is no meter from HEDNO (DEDDIE in Greek), the electricity network operator, the municipality charges it in ${countEn(L.noMeterInstalments)} instalments within the year (Article 395(7)).`,
  },
  {
    q: 'Do I need a TAP certificate to sell a property?',
    a: `No. The requirement was abolished on ${REPEALED} (Article 33 of ${LAW_5076}). For the Local Development Charge, the law says that whatever is owed up to the day of the transfer falls on the seller (Article 392(5) of ${LAW}).`,
  },
  {
    q: 'Can my electricity be cut off if I do not pay it?',
    a: 'Not for this amount. The law says that failure to pay the charge is not a reason to cut off the electricity. The supplier notifies the municipality, and the municipality goes on to collect it (Article 395(5)).',
  },
  {
    q: 'I owe old TAP. Is it written off?',
    a: 'No. Debts from TAP and the old floor-area tax that arose up to 31 December 2026 are still assessed and collected as normal (Article 448(3)).',
  },
];

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', hrefLang: 'el', className: 'lp-link', style: LINK } as const;
const lawCite = (cite: string) => `${lawEn(cite)} (${gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? cite)})`;

const QUICK = 'The owner owes the Local Development Charge. If the electricity account is in the tenant’s name, the tenant pays it with the bill '
  + `and deducts it from the rent, unless the lease says otherwise. The charge is ${MIN} to ${MAX} (per thousand) of the property’s value: `
  + `on ${f.feWhole(EX_VALUE)}, from ${f.fe(EX.min)} to ${f.fe(EX.max)} a year.`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'what-it-is', over: '1. What it is', title: 'What is the Local Development Charge, and what does it replace?',
    body: <>
      <p className="lg-p">{`It is a charge that goes to the municipality and is based on the value of the property. In Greek it is called Telos Topikis Anaptyxis. It takes the place of two charges that used to appear on the electricity bill: the municipal property duty (TAP, Telos Akinitis Periousias) and a tax on the floor area of premises supplied with electricity (${LAW}, Articles 392 and 448). This guide calls the second one the old floor-area tax.`}</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>What stays separate.</strong> The cleaning and street lighting charge continues as its own line on the bill (Article 388). ENFIA, the annual property tax, goes to the state and is not affected.</li>
        <li><strong style={STRONG}>Which properties it covers.</strong> Inside a town plan or a settlement, every property, even an unbuilt plot. Outside a town plan, only buildings (Article 392(1)).</li>
      </ul>
    </>,
  },
  {
    id: 'start', over: '2. From when', title: 'Which electricity bill does it start with?',
    body: <>
      <p className="lg-p">{`It starts with electricity bills issued after ${FROM}. What counts is the day of issue: a January bill for electricity used in December already has the new charge. The original law went by the period of use. That was changed on 23 December 2026 by `}<a href={SOURCES.law5371.url} {...EXT}>{LAW_5371}</a>.</p>
      <p className="lg-p">{`Some municipalities may not have decided their rate in time. There, until ${FALLBACK} at the latest, the new charge is only the amount that corresponded to TAP, at the municipality’s last TAP rate (Article 448(1)).`}</p>
    </>,
  },
  {
    id: 'who-pays', over: '3. Who pays', title: 'Does the owner or the tenant pay it?',
    body: <>
      <p className="lg-p">The owner owes it, meaning whoever owns the property on 1 January of the year. Where there is a usufruct (the right to use a property and take its income), the person who holds that right owes it. Co-owners split it according to their shares (Article 394).</p>
      <GuideTable
        min="300px"
        caption="Who pays the charge when a property is let"
        head={['Electricity account', 'What happens']}
        rows={[
          ['In the tenant’s name', 'The tenant deducts it from the rent'],
          ['In the owner’s name', 'The owner pays it'],
          ['The lease says otherwise', 'The lease applies'],
        ]}
      />
      <p className="lg-p" style={{ marginTop: 16 }}><strong style={STRONG}>What changes for the owner.</strong>{` The old floor-area tax, as introduced in 1980, fell on whoever used the premises, so in a let property it fell on the tenant (Article 10 of ${LAW_1080}). The new charge, which replaces it, falls entirely on the owner. The tenant can now deduct the whole amount, not only the old TAP.`}</p>
      <p className="lg-p"><strong style={STRONG}>What to do now.</strong> Check what the lease says. If it does not mention municipal charges at all, the rule in the table applies. If it names only TAP or the old tax, agree in writing who pays the new charge. If you disagree, ask a lawyer. A tenant who deducts the charge should keep the bill, because it shows the exact amount.</p>
    </>,
  },
  {
    id: 'how-much', over: '4. How much', title: 'How much will I pay?',
    body: <>
      <p className="lg-p">{`You multiply the value of the property by the municipality’s rate. The rate is between ${MIN} and ${MAX}, and the municipal council sets it every year. The sign ‰ means per thousand: at ${MAX}, you pay ${f.fe(localLevy(1000, L.maxPerMille))} for every ${f.feWhole(1000)} of value. The value comes from the floor area, the zone price (the state’s reference price per square metre) and an age coefficient (Articles 393 and 395). The guide `}<Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>Zone price and objective value</Link> shows where to find the zone price.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '340px' } as CSSProperties}>
            <caption>The charge per year, by property value</caption>
            <thead>
              <tr>
                <th scope="col">Value</th>
                {RATES.map(r => <th key={r} scope="col" className="num">{`At ${rate(r)}`}</th>)}
              </tr>
            </thead>
            <tbody>
              {VALUES.map(v => (
                <tr key={v}>
                  <th scope="row">{f.feWhole(v)}</th>
                  {RATES.map(r => <td key={r} className="num" data-label={`At ${rate(r)}`}>{f.fe(localLevy(v, r))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>{`The amount is spread equally over the year’s electricity bills. A rate above ${MAX} is allowed only as an exception. The municipality must show that it would otherwise collect less than ${f.fpRate(L.revenueFloorPct)} of what TAP and the old floor-area tax brought in during ${L.revenueBaseYear}.`}</p>
      <div className="po-table-box gd-table" style={{ marginTop: 20 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '340px' } as CSSProperties}>
            <caption>Five examples at the 2027 rates</caption>
            <thead>
              <tr><th scope="col">Property</th><th scope="col" className="num">Per year</th><th scope="col" className="num">Per month</th></tr>
            </thead>
            <tbody>
              {CASES.map(c => (
                <tr key={c.what}>
                  <th scope="row">{c.what}<span style={{ display: 'block', marginTop: 2, fontWeight: 400, color: 'var(--text-secondary)' }}>{c.where}</span></th>
                  <td className="num" data-label="Per year">{c.year}</td>
                  <td className="num" data-label="Per month">{c.month}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>The last column is the yearly amount in twelve equal parts. If your bill comes every two or four months, each bill carries a proportionally larger amount. A holiday home that stays closed pays in full.</p>
    </>,
  },
  {
    id: 'municipality', over: '5. Your municipality', title: 'What rate has my municipality set?',
    body: <>
      <p className="lg-p">Enter your municipality and the value of the property to see the rate and the yearly amount. From there you can open the decision on Diavgeia, the site where Greek public bodies publish their decisions. The decisions are in Greek.</p>
      <LevyTownFinder initialValue={EX_VALUE} lang="en" names={TOWN_EN} />
      <p className="lg-p" style={{ marginTop: 16 }}>{`By ${READ_AT}, a single rate had been found for ${RATED.length} of the ${LEVY_TOWNS.length} municipalities. Of these, ${AT_MAX} have the maximum of ${MAX} and ${ABOVE} go above it under the exception in the law. The lowest rate is ${rate(LOWEST.rate)}. The highest is ${rate(HIGHEST.rate)}, in the Municipality of ${HIGHEST.towns[0]}.`}</p>
      <details className="ltf-all">
        <summary>{`All ${RATED.length} rates`}</summary>
        <dl>
          {BY_RATE.map(r => (
            <div key={r.rate}><dt>{rate(r.rate)}</dt><dd>{r.towns.map(n => n.replace(/ – /g, '\u00a0– ')).join(', ')}</dd></div>
          ))}
        </dl>
      </details>
      <p className="lg-p" style={{ marginTop: 16 }}>A municipality may publish a newer decision. Each one also publishes its rates on its own website (Article 385). See <a href={diavgeiaSearchUrl()} {...EXT}>all the decisions on Diavgeia</a>.</p>
    </>,
  },
  {
    id: 'before-after', over: '6. Before and after', title: 'Will I pay more or less than before?',
    body: <>
      <p className="lg-p">It depends on the value of the property and on the municipality. The old tax counted only square metres. The new charge counts only value. So within the same municipality, properties in low-priced zones may pay less and properties in high-priced zones more.</p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>{`A home of ${HOME.sqm} m² in the Municipality of ${townEn(TOWN.arta)}, amounts per year`}</caption>
            <thead>
              <tr><th scope="col">Zone price</th><th scope="col" className="num">Up to 2026</th><th scope="col" className="num">From 2027</th></tr>
            </thead>
            <tbody>
              {COMPARE.map(c => (
                <tr key={c.zone}>
                  <th scope="row">{f.feWhole(c.zone)}</th>
                  <td className="num" data-label="Up to 2026">{f.fe(c.before)}</td>
                  <td className="num" data-label="From 2027">{f.fe(c.after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>{`The figures come from the municipality’s decision: TAP at ${rate(ARTA_2026.tapPerMille)}, the old tax at ${f.fe(ARTA_2026.fixPerSqm)} per square metre, an age coefficient of ${f.fn(HOME.age, 2)} and the new charge at ${rate(ARTA_RATE)}. The two amounts are equal at a zone price of ${f.feWhole(EVEN_ZONE)}.`}</p>
      <p className="lg-p">For your own property, add up TAP and the old floor-area tax from one year’s electricity bills. Compare the total with the property’s value multiplied by the new rate.</p>
    </>,
  },
  {
    id: 'exemptions', over: '7. Exemptions', title: 'Who does not pay it?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>Shared areas.</strong> The shared areas of a block of flats, whether or not they have electricity.</li>
        <li><strong style={STRONG}>Listed buildings and monuments.</strong> A listed building is exempt if, according to the owner’s tax return, the owner does not use it or it brings in no income.</li>
        <li><strong style={STRONG}>Ban on use.</strong> Property reserved for a road or public space under a town plan, restricted for archaeological reasons or under any other ban on all use, for the part the ban covers.</li>
        <li><strong style={STRONG}>Natural disaster.</strong> Property that was destroyed or became uninhabitable in an area under a state of emergency, for as long as it stays that way (Article 432).</li>
        <li><strong style={STRONG}>Building under construction.</strong>{` The charge starts ${countEn(L.constructionYears)} years after the building permit, or earlier if the building is let or used.`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>The law gives no exemption for a main home, a closed home or a property without electricity. A municipality can, however, decide to reduce or waive municipal charges for some groups: people on low incomes, people with disabilities, families with three or more children, single-parent families and the long-term unemployed (Article 525(6)). Ask your municipality whether it applies this to the new charge.</p>
    </>,
  },
  {
    id: 'buying-selling', over: '8. Buying and selling', title: 'What changes when you sell or buy a property?',
    body: <>
      <ul className="lg-ul">
        <li><strong style={STRONG}>No TAP certificate.</strong>{` Deeds used to require a certificate that no TAP was owed. It was abolished on ${REPEALED}, and the new law does not put another in its place.`}</li>
        <li><strong style={STRONG}>Who owes what.</strong>{` Whatever is owed up to the day of the transfer falls on the seller. The Hellenic Cadastre (the land registry) informs the municipality within ${L.registryNoticeDays} days (Article 392(5)).`}</li>
        <li><strong style={STRONG}>Declaration to the municipality.</strong>{` Anyone who acquires property for the first time files a declaration online within ${countEn(L.firstDeclarationMonths)} month. Changes are declared within ${countEn(L.changeDeclarationMonths)} months (Article 394(3)). If the declaration is missing or inaccurate, the fine is twice the charge (Article 396).`}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>If the floor area on your bill is wrong, you correct it at the municipality with a declaration of change. Form E9, the list of your properties held by the tax authority AADE, is a separate declaration. See <Link href="/en/guides/correct-form-e9" className="lp-link" style={LINK}>Correcting form E9</Link>.</p>
    </>,
  },
];

export default function Page() {
  return (
    <GuideShellEn early={false} share="en-guide-local-charge" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about={`Local Development Charge in Greece (Articles 392 to 396 and 448 of ${LAW})`}
      intro={<p className="lg-p">{`The charge appears on electricity bills issued after ${FROM}, in place of two older municipal charges. This guide explains who pays it when a property is let, how much it comes to for your property, who is exempt and what applies when you sell.`}</p>}
      sections={SECTIONS}
      sources={[
        <>{'Basis, exemptions, rate, who owes it, collection and fine: Articles 392 to 396 of the Local Government Code, '}<a href={SOURCES.law5314.url} {...EXT}>{lawCite(SOURCES.law5314.cite)}</a>{', pages 4759 to 4763. In the same issue of the Gazette, Articles 385, 388, 432, 447(3) and 525(6).'}</>,
        <>{`Which bill it starts with, municipalities without a decision and old debts: Article 448 of ${LAW}, as replaced by Article 39 of `}<a href={SOURCES.law5371.url} {...EXT}>{lawCite(SOURCES.law5371.cite)}</a>{', pages 9864 to 9865.'}</>,
        <>{'End of the certificate that no TAP is owed: Article 33(1) of '}<a href={SOURCES.law5076.url} {...EXT}>{lawCite(SOURCES.law5076.cite)}</a>{', page 6447.'}</>,
        <>{'The two old charges as introduced: Article 10 of '}<a href={SOURCES.law1080.url} {...EXT}>{lawCite(SOURCES.law1080.cite)}</a>{' and Article 24 of '}<a href={SOURCES.law2130.url} {...EXT}>{lawCite(SOURCES.law2130.cite)}</a>{'.'}</>,
        `Rates for 2027: the municipal councils’ decisions on Diavgeia, as they stood on ${READ_AT}. You can open each municipality’s own decision from section 5.`,
        'The examples multiply the value by the rate. The amount you owe is the one on the electricity bill or the one the municipality gives you.',
      ]}
      faq={FAQ} faqTitle="What people ask about the Local Development Charge"
      cta={{ title: 'What is left of the rent after expenses', href: '/en/rental-yield-calculator', action: 'Calculate the net yield',
        body: 'The new charge is an expense for the owner, along with ENFIA, insurance and maintenance. Enter the rent and the year’s expenses to see what you keep after tax.' }} />
  );
}
