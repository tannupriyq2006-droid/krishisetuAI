import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  BuyerOffer,
  BuyerRequirement,
  CropListing,
  ListingReport,
  MandiReferencePrice,
  PublicUserProfile,
  UserAccount,
} from '../src/types.ts';

export interface AppDatabase {
  users: UserAccount[];
  listings: CropListing[];
  buyerRequirements: BuyerRequirement[];
  offers: BuyerOffer[];
  reports: ListingReport[];
  mandiPrices: MandiReferencePrice[];
  adminCredential?: {
    email: string;
    passwordHash: string;
    passwordSalt: string;
    claimedAt: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'krishisetu-db.json');

export const BIHAR_DISTRICTS: string[] = [
  'Patna',
  'Gaya',
  'Nalanda',
  'Bhagalpur',
  'Muzaffarpur',
  'Darbhanga',
  'Purnia',
  'Begusarai',
  'Rohtas',
  'Bhojpur',
  'Samastipur',
  'Saran',
  'Vaishali',
  'East Champaran',
  'West Champaran',
  'Katihar',
  'Araria',
  'Madhubani',
  'Aurangabad',
  'Nawada',
  'Munger',
  'Saharsa',
  'Khagaria',
  'Siwan',
  'Gopalganj',
];

export const DISTRICT_COORDS: Record<string, [number, number]> = {
  Patna: [25.5941, 85.1376],
  Gaya: [24.7914, 85.0002],
  Nalanda: [25.1365, 85.4437],
  Bhagalpur: [25.2425, 86.9842],
  Muzaffarpur: [26.1197, 85.391],
  Darbhanga: [26.1542, 85.8918],
  Purnia: [25.7771, 87.4753],
  Begusarai: [25.4182, 86.1272],
  Rohtas: [24.951, 84.0168],
  Bhojpur: [25.5542, 84.6615],
  Samastipur: [25.8629, 85.781],
  Saran: [25.7811, 84.7274],
  Vaishali: [25.6858, 85.214],
  'East Champaran': [26.647, 84.909],
  'West Champaran': [26.8065, 84.504],
  Katihar: [25.5394, 87.5678],
  Araria: [26.1489, 87.5153],
  Madhubani: [26.3537, 86.0715],
  Aurangabad: [24.7521, 84.3742],
  Nawada: [24.8866, 85.5435],
  Munger: [25.3708, 86.4734],
  Saharsa: [25.8835, 86.5974],
  Khagaria: [25.5023, 86.47],
  Siwan: [26.2196, 84.3567],
  Gopalganj: [26.4671, 84.4423],
};

export function estimateDistanceKm(fromDistrict: string, toDistrict: string): number {
  if (fromDistrict.toLowerCase() === toDistrict.toLowerCase()) return 14;
  const a = DISTRICT_COORDS[fromDistrict];
  const b = DISTRICT_COORDS[toDistrict];
  if (!a || !b) return 95;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  const straight = 2 * R * Math.asin(Math.sqrt(h));
  return Math.max(15, Math.round(straight * 1.24));
}

export function estimateTransportCost(distanceKm: number, quantityQuintals: number): number {
  const perQuintalKm = 1.65; // Approx Bihar rural tractor/mini-truck freight
  const baseLoading = 35; // ₹ per quintal loading/unloading
  const perQuintal = Math.round(baseLoading + distanceKm * perQuintalKm);
  return Math.round(perQuintal * quantityQuintals);
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const hashBuf = Buffer.from(hash, 'hex');
  const derivedBuf = Buffer.from(derived, 'hex');
  if (hashBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, derivedBuf);
}

function buildSeedDatabase(): AppDatabase {
  const demoFarmerPass = hashPassword('FarmerDemo@2026');
  const demoFarmer2Pass = hashPassword('FarmerDemo@2026');
  const demoBuyer1Pass = hashPassword('BuyerDemo@2026');
  const demoBuyer2Pass = hashPassword('BuyerDemo@2026');
  const demoBuyer3Pass = hashPassword('BuyerDemo@2026');

  const now = '2026-12-01T08:30:00.000Z';

  const users: UserAccount[] = [
    {
      id: 'farmer-ramprasad',
      name: 'Ramprasad Yadav',
      email: 'ramprasad.farmer@demo.krishisetu.in',
      phone: '+91 98350 11204',
      role: 'farmer',
      district: 'Gaya',
      villageOrLocality: 'Bodh Gaya Block, Cherki',
      passwordHash: demoFarmerPass.hash,
      passwordSalt: demoFarmerPass.salt,
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'farmer-suman',
      name: 'Suman Devi',
      email: 'suman.farmer@demo.krishisetu.in',
      phone: '+91 94312 44819',
      role: 'farmer',
      district: 'Bhagalpur',
      villageOrLocality: 'Sultanganj, Tilakpur',
      passwordHash: demoFarmer2Pass.hash,
      passwordSalt: demoFarmer2Pass.salt,
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'buyer-magadh-mills',
      name: 'Rajeev Kumar Sinha',
      email: 'procurement@magadhagro.demo.in',
      phone: '+91 99341 55208',
      role: 'buyer',
      district: 'Patna',
      villageOrLocality: 'Patliputra Industrial Area',
      organization: 'Magadh Grain & Flour Mills Pvt. Ltd.',
      passwordHash: demoBuyer1Pass.hash,
      passwordSalt: demoBuyer1Pass.salt,
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'buyer-kosi-traders',
      name: 'Anil Chaudhary',
      email: 'buying@kosimaize.demo.in',
      phone: '+91 97714 28903',
      role: 'buyer',
      district: 'Purnia',
      villageOrLocality: 'Gulabbagh Mandi Yard',
      organization: 'Kosi Maize & Feed Exports',
      passwordHash: demoBuyer2Pass.hash,
      passwordSalt: demoBuyer2Pass.salt,
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'buyer-nalanda-fpo',
      name: 'Priya Kumari',
      email: 'orders@nalandafresh.demo.in',
      phone: '+91 91220 77341',
      role: 'buyer',
      district: 'Nalanda',
      villageOrLocality: 'Bihar Sharif Cold Chain Hub',
      organization: 'Nalanda Krishi Produce Co-op',
      passwordHash: demoBuyer3Pass.hash,
      passwordSalt: demoBuyer3Pass.salt,
      isDemo: true,
      createdAt: now,
    },
  ];

  const listings: CropListing[] = [
    {
      id: 'crop-gaya-wheat-01',
      farmerId: 'farmer-ramprasad',
      farmerName: 'Ramprasad Yadav',
      cropName: 'Wheat',
      category: 'Cereals',
      quantityQuintals: 50,
      harvestDate: '2026-11-24',
      state: 'Bihar',
      district: 'Gaya',
      villageOrLocality: 'Cherki, Bodh Gaya',
      expectedPricePerQuintal: 2480,
      qualityGrade: 'Grade A · Sun-dried, 11.5% moisture',
      imageUrls: ['/src/assets/images/crop_wheat_grain_1796451236671.jpg'],
      storageAvailable: true,
      storageDetails: 'Covered brick godown with raised wooden pallets',
      description:
        'Clean Lokwan and HD-2967 wheat harvested in Gaya. Machine-cleaned, uniform golden grain, stored dry in clean jute sacks.',
      status: 'negotiating',
      isSampleData: true,
      createdAt: '2026-11-26T07:00:00.000Z',
      updatedAt: '2026-12-01T10:15:00.000Z',
    },
    {
      id: 'crop-bhagalpur-rice-02',
      farmerId: 'farmer-suman',
      farmerName: 'Suman Devi',
      cropName: 'Rice',
      category: 'Cereals',
      quantityQuintals: 65,
      harvestDate: '2026-11-20',
      state: 'Bihar',
      district: 'Bhagalpur',
      villageOrLocality: 'Sultanganj, Tilakpur',
      expectedPricePerQuintal: 3450,
      qualityGrade: 'Katarni Aromatic · GI Belt Produce',
      imageUrls: ['/src/assets/images/crop_rice_paddy_1796451235923.jpg'],
      storageAvailable: true,
      storageDetails: 'Hermetic lined bags in dry household store',
      description:
        'Authentic aromatic Katarni paddy/rice from Sultanganj belt in Bhagalpur. High head-rice recovery and natural fragrance.',
      status: 'active',
      isSampleData: true,
      createdAt: '2026-11-25T09:15:00.000Z',
      updatedAt: '2026-11-25T09:15:00.000Z',
    },
    {
      id: 'crop-purnia-maize-03',
      farmerId: 'farmer-ramprasad',
      farmerName: 'Ramprasad Yadav',
      cropName: 'Maize',
      category: 'Cereals',
      quantityQuintals: 80,
      harvestDate: '2026-11-18',
      state: 'Bihar',
      district: 'Purnia',
      villageOrLocality: 'Kasba Block, Purnia',
      expectedPricePerQuintal: 2180,
      qualityGrade: 'Yellow Feed Grade · 13% moisture',
      imageUrls: ['/src/assets/images/crop_maize_corn_1796451237655.jpg'],
      storageAvailable: false,
      description:
        'Bright golden-yellow Bihar maize kernels ready for immediate farm-gate pickup near Gulabbagh corridor.',
      status: 'active',
      isSampleData: true,
      createdAt: '2026-11-22T11:30:00.000Z',
      updatedAt: '2026-11-22T11:30:00.000Z',
    },
    {
      id: 'crop-nalanda-potato-04',
      farmerId: 'farmer-suman',
      farmerName: 'Suman Devi',
      cropName: 'Potato',
      category: 'Vegetables',
      quantityQuintals: 90,
      harvestDate: '2026-11-28',
      state: 'Bihar',
      district: 'Nalanda',
      villageOrLocality: 'Noorsarai, Nalanda',
      expectedPricePerQuintal: 1420,
      qualityGrade: 'Kufri Jyoti · Medium-Large Uniform',
      imageUrls: ['/src/assets/images/crop_potato_onion_1796451237744.jpg'],
      storageAvailable: true,
      storageDetails: 'Near Noorsarai cold storage chamber',
      description:
        'Freshly dug Kufri table potatoes, soil-brushed and sorted into 50 kg mesh bags. Ready for wholesale buyers.',
      status: 'active',
      isSampleData: true,
      createdAt: '2026-11-29T06:40:00.000Z',
      updatedAt: '2026-11-29T06:40:00.000Z',
    },
    {
      id: 'crop-rohtas-pulses-05',
      farmerId: 'farmer-ramprasad',
      farmerName: 'Ramprasad Yadav',
      cropName: 'Pulses',
      category: 'Pulses',
      quantityQuintals: 28,
      harvestDate: '2026-11-15',
      state: 'Bihar',
      district: 'Rohtas',
      villageOrLocality: 'Sasaram Rural',
      expectedPricePerQuintal: 6450,
      qualityGrade: 'Masoor Whole · Bold Seed',
      imageUrls: ['/src/assets/images/crop_pulses_mustard_1796451238125.jpg'],
      storageAvailable: true,
      storageDetails: 'Pusa metal bin storage',
      description:
        'Clean Rohtas Masoor lentils free from stones and weevil damage. Ideal for dal mills in Patna and Ara.',
      status: 'active',
      isSampleData: true,
      createdAt: '2026-11-21T12:10:00.000Z',
      updatedAt: '2026-11-21T12:10:00.000Z',
    },
  ];

  const buyerRequirements: BuyerRequirement[] = [
    {
      id: 'req-magadh-wheat-01',
      buyerId: 'buyer-magadh-mills',
      buyerName: 'Rajeev Kumar Sinha',
      organization: 'Magadh Grain & Flour Mills Pvt. Ltd.',
      cropName: 'Wheat',
      category: 'Cereals',
      requiredQuantityQuintals: 60,
      offeredPricePerQuintal: 2560,
      district: 'Patna',
      pickupPreference: 'farm_pickup',
      qualityPreference: 'Clean milling grade wheat, max 12% moisture',
      notes: 'Direct digital bank transfer on weighbridge slip within 24 hours.',
      verifiedBusiness: true,
      isSampleData: true,
      createdAt: now,
    },
    {
      id: 'req-nalanda-wheat-02',
      buyerId: 'buyer-nalanda-fpo',
      buyerName: 'Priya Kumari',
      organization: 'Nalanda Krishi Produce Co-op',
      cropName: 'Wheat',
      category: 'Cereals',
      requiredQuantityQuintals: 50,
      offeredPricePerQuintal: 2520,
      district: 'Nalanda',
      pickupPreference: 'farm_pickup',
      qualityPreference: 'Grade A clean grain',
      notes: 'Cooperative pickup truck available twice weekly across Gaya & Nalanda.',
      verifiedBusiness: true,
      isSampleData: true,
      createdAt: now,
    },
    {
      id: 'req-kosi-maize-03',
      buyerId: 'buyer-kosi-traders',
      buyerName: 'Anil Chaudhary',
      organization: 'Kosi Maize & Feed Exports',
      cropName: 'Maize',
      category: 'Cereals',
      requiredQuantityQuintals: 120,
      offeredPricePerQuintal: 2240,
      district: 'Purnia',
      pickupPreference: 'either',
      qualityPreference: 'Dry yellow maize below 14% moisture',
      notes: 'Regular bulk buyer at Gulabbagh corridor with moisture meter testing.',
      verifiedBusiness: true,
      isSampleData: true,
      createdAt: now,
    },
    {
      id: 'req-magadh-rice-04',
      buyerId: 'buyer-magadh-mills',
      buyerName: 'Rajeev Kumar Sinha',
      organization: 'Magadh Grain & Flour Mills Pvt. Ltd.',
      cropName: 'Rice',
      category: 'Cereals',
      requiredQuantityQuintals: 75,
      offeredPricePerQuintal: 3580,
      district: 'Patna',
      pickupPreference: 'mandi_delivery',
      qualityPreference: 'Katarni or Sonam aromatic rice',
      notes: 'Premium rate for Bhagalpur and Banka Katarni lots.',
      verifiedBusiness: true,
      isSampleData: true,
      createdAt: now,
    },
    {
      id: 'req-nalanda-potato-05',
      buyerId: 'buyer-nalanda-fpo',
      buyerName: 'Priya Kumari',
      organization: 'Nalanda Krishi Produce Co-op',
      cropName: 'Potato',
      category: 'Vegetables',
      requiredQuantityQuintals: 100,
      offeredPricePerQuintal: 1480,
      district: 'Nalanda',
      pickupPreference: 'farm_pickup',
      qualityPreference: 'Sorted table potatoes in 50 kg bags',
      notes: 'Farm-gate collection across Nalanda and Patna rural blocks.',
      verifiedBusiness: true,
      isSampleData: true,
      createdAt: now,
    },
  ];

  const offers: BuyerOffer[] = [
    {
      id: 'offer-demo-wheat-1',
      listingId: 'crop-gaya-wheat-01',
      cropName: 'Wheat',
      farmerId: 'farmer-ramprasad',
      farmerName: 'Ramprasad Yadav',
      buyerId: 'buyer-nalanda-fpo',
      buyerName: 'Priya Kumari',
      buyerOrganization: 'Nalanda Krishi Produce Co-op',
      buyerDistrict: 'Nalanda',
      offeredPricePerQuintal: 2515,
      requiredQuantityQuintals: 50,
      deliveryPreference: 'farm_pickup',
      estimatedTransportCost: 0,
      otherExpenses: 500,
      message: 'We can send our cooperative pickup vehicle to Cherki, Gaya tomorrow morning. No freight deduction.',
      status: 'pending',
      farmerContactConsent: false,
      isSampleData: true,
      createdAt: '2026-12-01T11:00:00.000Z',
      updatedAt: '2026-12-01T11:00:00.000Z',
    },
    {
      id: 'offer-demo-wheat-2',
      listingId: 'crop-gaya-wheat-01',
      cropName: 'Wheat',
      farmerId: 'farmer-ramprasad',
      farmerName: 'Ramprasad Yadav',
      buyerId: 'buyer-magadh-mills',
      buyerName: 'Rajeev Kumar Sinha',
      buyerOrganization: 'Magadh Grain & Flour Mills Pvt. Ltd.',
      buyerDistrict: 'Patna',
      offeredPricePerQuintal: 2580,
      requiredQuantityQuintals: 50,
      deliveryPreference: 'farmer_delivery',
      estimatedTransportCost: 9800,
      otherExpenses: 1200,
      message: 'Higher mill-gate price in Patna if delivered to our Patliputra weighbridge.',
      status: 'pending',
      farmerContactConsent: false,
      isSampleData: true,
      createdAt: '2026-12-01T14:20:00.000Z',
      updatedAt: '2026-12-01T14:20:00.000Z',
    },
  ];

  const mandiPrices: MandiReferencePrice[] = [
    {
      id: 'mandi-patna-wheat',
      cropName: 'Wheat',
      variety: 'Lokwan / HD-2967',
      mandiName: 'Patna Musallahpur Hat (Sample)',
      district: 'Patna',
      minPricePerQuintal: 2350,
      maxPricePerQuintal: 2540,
      modalPricePerQuintal: 2450,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-gaya-wheat',
      cropName: 'Wheat',
      variety: 'Dara / FAQ',
      mandiName: 'Gaya APMC Market Yard (Sample)',
      district: 'Gaya',
      minPricePerQuintal: 2310,
      maxPricePerQuintal: 2490,
      modalPricePerQuintal: 2410,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-bhagalpur-rice',
      cropName: 'Rice',
      variety: 'Katarni Aromatic',
      mandiName: 'Bhagalpur Bazar Samiti (Sample)',
      district: 'Bhagalpur',
      minPricePerQuintal: 3200,
      maxPricePerQuintal: 3600,
      modalPricePerQuintal: 3400,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-purnia-maize',
      cropName: 'Maize',
      variety: 'Yellow Rabi Maize',
      mandiName: 'Gulabbagh Mandi, Purnia (Sample)',
      district: 'Purnia',
      minPricePerQuintal: 2050,
      maxPricePerQuintal: 2260,
      modalPricePerQuintal: 2170,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-nalanda-potato',
      cropName: 'Potato',
      variety: 'Kufri Jyoti',
      mandiName: 'Bihar Sharif Mandi (Sample)',
      district: 'Nalanda',
      minPricePerQuintal: 1250,
      maxPricePerQuintal: 1520,
      modalPricePerQuintal: 1390,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-patna-onion',
      cropName: 'Onion',
      variety: 'Patna Red',
      mandiName: 'Patna City Bazar Samiti (Sample)',
      district: 'Patna',
      minPricePerQuintal: 2100,
      maxPricePerQuintal: 2550,
      modalPricePerQuintal: 2350,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-rohtas-pulses',
      cropName: 'Pulses',
      variety: 'Masoor Bold',
      mandiName: 'Sasaram Mandi Yard (Sample)',
      district: 'Rohtas',
      minPricePerQuintal: 6100,
      maxPricePerQuintal: 6600,
      modalPricePerQuintal: 6350,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
    {
      id: 'mandi-begusarai-mustard',
      cropName: 'Mustard',
      variety: 'Yellow Sarson',
      mandiName: 'Begusarai APMC (Sample)',
      district: 'Begusarai',
      minPricePerQuintal: 5450,
      maxPricePerQuintal: 5850,
      modalPricePerQuintal: 5650,
      sourceLabel: 'Sample Demonstration Reference Rate (Connect Agmarknet/e-NAM API for live feed)',
      reportedDate: '2026-12-01',
      isSampleData: true,
    },
  ];

  return {
    users,
    listings,
    buyerRequirements,
    offers,
    reports: [],
    mandiPrices,
  };
}

let cachedDb: AppDatabase | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function loadDb(): AppDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    cachedDb = seed;
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AppDatabase;
    cachedDb = {
      users: parsed.users || [],
      listings: parsed.listings || [],
      buyerRequirements: parsed.buyerRequirements || [],
      offers: parsed.offers || [],
      reports: parsed.reports || [],
      mandiPrices: parsed.mandiPrices || [],
      adminCredential: parsed.adminCredential,
    };
    return cachedDb;
  } catch {
    const seed = buildSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    cachedDb = seed;
    return cachedDb;
  }
}

export function saveDb(db: AppDatabase): Promise<void> {
  cachedDb = db;
  writeQueue = writeQueue.then(async () => {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    await fs.promises.rename(tmpFile, DB_FILE);
  });
  return writeQueue;
}

export function toPublicUser(user: UserAccount): PublicUserProfile {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    district: user.district,
    villageOrLocality: user.villageOrLocality,
    organization: user.organization,
    isDemo: user.isDemo,
    suspended: user.suspended,
    createdAt: user.createdAt,
  };
}

export function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 5)} *****${clean.slice(-2)}`;
}
