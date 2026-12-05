import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  extractBearerAuth,
  requireAuth,
  requireRole,
  signSessionToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  analyzeCropQualityWithGemini,
  getStorageAdviceWithGemini,
  matchBuyersWithGemini,
  runVoiceSaathiWithGemini,
} from './server/gemini.ts';
import {
  generateRobotsTxt,
  generateSitemapXml,
  injectSeoIntoHtml,
} from './server/seo.ts';
import {
  BIHAR_DISTRICTS,
  estimateDistanceKm,
  estimateTransportCost,
  hashPassword,
  loadDb,
  maskPhone,
  saveDb,
  toPublicUser,
  verifyPassword,
} from './server/store.ts';
import type {
  BuyerOffer,
  BuyerRequirement,
  CropCategory,
  CropListing,
  ListingReport,
  UserAccount,
  UserRole,
} from './src/types.ts';

const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), '.data', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const VALID_CATEGORIES: CropCategory[] = [
  'Cereals',
  'Pulses',
  'Oilseeds',
  'Vegetables',
  'Cash Crops',
];

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeImageUrls(urls: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .filter((u): u is string => typeof u === 'string')
    .map((u) => u.trim())
    .filter((u) => u.startsWith('/src/assets/images/') || u.startsWith('/uploads/'))
    .slice(0, 4);
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // SEO endpoints
  app.get('/sitemap.xml', (req, res) => {
    res.type('application/xml').send(generateSitemapXml(getBaseUrl(req)));
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(generateRobotsTxt(getBaseUrl(req)));
  });

  // Safe uploaded crop image serving with path traversal guard
  app.get('/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }
    res.sendFile(resolvedPath);
  });

  // Upload crop image (authenticated farmers/buyers)
  app.post('/api/uploads/crop-image', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
      };
      if (typeof imageBase64 !== 'string' || typeof mimeType !== 'string') {
        res.status(400).json({ error: 'Image data and mimeType are required.' });
        return;
      }
      const extMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const ext = extMap[mimeType.toLowerCase()];
      if (!ext) {
        res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are allowed.' });
        return;
      }
      const cleanB64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const buf = Buffer.from(cleanB64, 'base64');
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be between 1 byte and 5 MB.' });
        return;
      }
      const filename = `crop_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }
      await fs.promises.writeFile(targetPath, buf);
      res.json({ url: `/uploads/${filename}` });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Upload failed.' });
    }
  });

  // Reference metadata
  app.get('/api/meta', (_req, res) => {
    res.json({
      districts: BIHAR_DISTRICTS,
      categories: VALID_CATEGORIES,
      popularCrops: ['Rice', 'Wheat', 'Maize', 'Pulses', 'Potato', 'Onion', 'Mustard', 'Vegetables'],
    });
  });

  // Auth: Register (Farmer or Buyer)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = sanitizeText(body.name, 80);
      const email = sanitizeText(body.email, 120).toLowerCase();
      const phone = sanitizeText(body.phone, 20);
      const password = typeof body.password === 'string' ? body.password : '';
      const role = body.role === 'buyer' ? 'buyer' : body.role === 'farmer' ? 'farmer' : null;
      const district = sanitizeText(body.district, 60);
      const villageOrLocality = sanitizeText(body.villageOrLocality, 120);
      const organization = sanitizeText(body.organization, 120);

      if (!name || !email || !phone || !role || !district) {
        res.status(400).json({ error: 'Name, email, phone, role, and Bihar district are required.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const db = loadDb();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const newUser: UserAccount = {
        id: `${role}-${crypto.randomUUID().slice(0, 12)}`,
        name,
        email,
        phone,
        role,
        district,
        villageOrLocality: villageOrLocality || district,
        organization: role === 'buyer' ? organization || name : undefined,
        passwordHash: hash,
        passwordSalt: salt,
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      await saveDb(db);

      const token = signSessionToken({
        userId: newUser.id,
        role: newUser.role,
        name: newUser.name,
      });

      res.status(201).json({ token, user: toPublicUser(newUser) });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Registration failed.' });
    }
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = sanitizeText(body.email, 120).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.suspended) {
      res.status(403).json({ error: 'This account has been suspended by moderation.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      name: user.name,
    });
    res.json({ token, user: toPublicUser(user) });
  });

  // Auth: Explicit Demo Account Sign-In (for hackathon walkthroughs)
  app.post('/api/auth/demo-login', (req, res) => {
    const { role } = req.body as { role?: unknown };
    const targetId = role === 'buyer' ? 'buyer-nalanda-fpo' : 'farmer-ramprasad';
    const db = loadDb();
    const user = db.users.find((u) => u.id === targetId && u.isDemo);
    if (!user) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      name: user.name,
    });
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    if (auth.role === 'admin') {
      res.json({
        user: {
          id: auth.userId,
          name: auth.name,
          role: 'admin' as UserRole,
          district: 'Patna',
          villageOrLocality: 'State Operations Desk',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === auth.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    if (auth.role === 'admin') {
      res.status(400).json({ error: 'Admin profile is managed via configuration.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === auth.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const name = sanitizeText(body.name, 80);
    const phone = sanitizeText(body.phone, 20);
    const district = sanitizeText(body.district, 60);
    const villageOrLocality = sanitizeText(body.villageOrLocality, 120);
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (district) user.district = district;
    if (villageOrLocality) user.villageOrLocality = villageOrLocality;
    await saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  // Admin status & first-run claim / login (per securecoder-persona)
  app.get('/api/admin/status', (_req, res) => {
    const db = loadDb();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      configured: envConfigured || Boolean(db.adminCredential),
      mode: envConfigured ? 'env' : db.adminCredential ? 'claimed' : 'unclaimed',
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    const db = loadDb();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (envConfigured || db.adminCredential) {
      res.status(409).json({ error: 'Admin access is already configured.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const email = sanitizeText(body.email, 120).toLowerCase() || 'admin@krishisetu.in';
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.adminCredential = {
      email,
      passwordHash: hash,
      passwordSalt: salt,
      claimedAt: new Date().toISOString(),
    };
    await saveDb(db);

    const token = signSessionToken({
      userId: 'admin-root',
      role: 'admin',
      name: 'KrishiSetu Admin',
    });
    res.status(201).json({
      token,
      user: {
        id: 'admin-root',
        name: 'KrishiSetu Admin',
        role: 'admin',
        district: 'Patna',
        villageOrLocality: 'Bihar Admin Desk',
        createdAt: db.adminCredential.claimedAt,
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const db = loadDb();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envPass = process.env.ADMIN_PASSCODE?.trim();

    let authorized = false;
    if (envPass && envPass.length > 0) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPass);
      authorized = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminCredential) {
      authorized = verifyPassword(
        password,
        db.adminCredential.passwordHash,
        db.adminCredential.passwordSalt,
      );
    }

    if (!authorized) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = signSessionToken({
      userId: 'admin-root',
      role: 'admin',
      name: 'KrishiSetu Admin',
    });
    res.json({
      token,
      user: {
        id: 'admin-root',
        name: 'KrishiSetu Admin',
        role: 'admin',
        district: 'Patna',
        villageOrLocality: 'Bihar Admin Desk',
        createdAt: new Date().toISOString(),
      },
    });
  });

  // Public Marketplace Listings (with filters)
  app.get('/api/listings', (req, res) => {
    const db = loadDb();
    const q = sanitizeText(req.query.q, 80).toLowerCase();
    const crop = sanitizeText(req.query.crop, 40).toLowerCase();
    const district = sanitizeText(req.query.district, 60).toLowerCase();
    const minQty = Number(req.query.minQty) || 0;
    const maxPrice = Number(req.query.maxPrice) || Number.MAX_SAFE_INTEGER;
    const harvestAfter = sanitizeText(req.query.harvestAfter, 20);

    const results = db.listings
      .filter((item) => item.status === 'active' || item.status === 'negotiating')
      .filter((item) => {
        if (q) {
          const hay = `${item.cropName} ${item.district} ${item.villageOrLocality} ${item.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (crop && crop !== 'all' && item.cropName.toLowerCase() !== crop) return false;
        if (district && district !== 'all' && item.district.toLowerCase() !== district) return false;
        if (item.quantityQuintals < minQty) return false;
        if (item.expectedPricePerQuintal > maxPrice) return false;
        if (harvestAfter && item.harvestDate < harvestAfter) return false;
        return true;
      })
      .map((item) => {
        const farmer = db.users.find((u) => u.id === item.farmerId);
        return {
          ...item,
          farmerPhoneMasked: farmer ? maskPhone(farmer.phone) : undefined,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ listings: results });
  });

  // Farmer's own listings
  app.get('/api/listings/mine', requireRole('farmer', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const items = db.listings
      .filter((l) => (auth.role === 'admin' ? true : l.farmerId === auth.userId) && l.status !== 'removed')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ listings: items });
  });

  // Single listing details
  app.get('/api/listings/:id', (req, res) => {
    const db = loadDb();
    const listing = db.listings.find((l) => l.id === req.params.id && l.status !== 'removed');
    if (!listing) {
      res.status(404).json({ error: 'Crop listing not found.' });
      return;
    }
    const farmer = db.users.find((u) => u.id === listing.farmerId);
    res.json({
      listing: {
        ...listing,
        farmerPhoneMasked: farmer ? maskPhone(farmer.phone) : undefined,
      },
    });
  });

  // Create crop listing (farmer only)
  app.post('/api/listings', requireRole('farmer'), async (req: AuthenticatedRequest, res) => {
    try {
      const db = loadDb();
      const auth = req.auth!;
      const farmer = db.users.find((u) => u.id === auth.userId);
      if (!farmer) {
        res.status(404).json({ error: 'Farmer profile not found.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const cropName = sanitizeText(body.cropName, 50);
      const category = VALID_CATEGORIES.includes(body.category as CropCategory)
        ? (body.category as CropCategory)
        : 'Cereals';
      const quantityQuintals = Number(body.quantityQuintals);
      const harvestDate = sanitizeText(body.harvestDate, 20);
      const state = sanitizeText(body.state, 40) || 'Bihar';
      const district = sanitizeText(body.district, 60);
      const villageOrLocality = sanitizeText(body.villageOrLocality, 120);
      const expectedPricePerQuintal = Number(body.expectedPricePerQuintal);
      const qualityGrade = sanitizeText(body.qualityGrade, 100) || 'Standard Fair Average Quality';
      const storageAvailable = Boolean(body.storageAvailable);
      const storageDetails = sanitizeText(body.storageDetails, 160);
      const description = sanitizeText(body.description, 800);
      const imageUrls = sanitizeImageUrls(body.imageUrls);

      if (
        !cropName ||
        !district ||
        !villageOrLocality ||
        !harvestDate ||
        !Number.isFinite(quantityQuintals) ||
        quantityQuintals <= 0 ||
        !Number.isFinite(expectedPricePerQuintal) ||
        expectedPricePerQuintal <= 0
      ) {
        res.status(400).json({
          error:
            'Please provide crop name, positive quantity (quintals), harvest date, district, village, and expected price per quintal.',
        });
        return;
      }

      const defaultImageByCrop: Record<string, string> = {
        rice: '/src/assets/images/crop_rice_paddy_1796451235923.jpg',
        wheat: '/src/assets/images/crop_wheat_grain_1796451236671.jpg',
        maize: '/src/assets/images/crop_maize_corn_1796451237655.jpg',
        potato: '/src/assets/images/crop_potato_onion_1796451237744.jpg',
        onion: '/src/assets/images/crop_potato_onion_1796451237744.jpg',
        pulses: '/src/assets/images/crop_pulses_mustard_1796451238125.jpg',
        mustard: '/src/assets/images/crop_pulses_mustard_1796451238125.jpg',
      };

      const resolvedImages =
        imageUrls.length > 0
          ? imageUrls
          : [defaultImageByCrop[cropName.toLowerCase()] || '/src/assets/images/crop_wheat_grain_1796451236671.jpg'];

      const now = new Date().toISOString();
      const newListing: CropListing = {
        id: `crop-${crypto.randomUUID().slice(0, 10)}`,
        farmerId: farmer.id,
        farmerName: farmer.name,
        cropName,
        category,
        quantityQuintals: Math.round(quantityQuintals * 100) / 100,
        harvestDate,
        state,
        district,
        villageOrLocality,
        expectedPricePerQuintal: Math.round(expectedPricePerQuintal),
        qualityGrade,
        imageUrls: resolvedImages,
        storageAvailable,
        storageDetails: storageAvailable ? storageDetails : undefined,
        description:
          description || `${quantityQuintals} quintals of ${cropName} harvested in ${villageOrLocality}, ${district}.`,
        status: body.status === 'draft' ? 'draft' : 'active',
        isSampleData: false,
        createdAt: now,
        updatedAt: now,
      };

      db.listings.unshift(newListing);
      await saveDb(db);
      res.status(201).json({ listing: newListing });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create listing.' });
    }
  });

  // Update crop listing (farmer owns it, or admin)
  app.patch('/api/listings/:id', requireRole('farmer', 'admin'), async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const idx = db.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const existing = db.listings[idx];
    if (auth.role !== 'admin' && existing.farmerId !== auth.userId) {
      res.status(403).json({ error: 'You can only edit your own crop listings.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const updated: CropListing = {
      ...existing,
      cropName: sanitizeText(body.cropName, 50) || existing.cropName,
      quantityQuintals:
        typeof body.quantityQuintals === 'number' && body.quantityQuintals > 0
          ? body.quantityQuintals
          : existing.quantityQuintals,
      expectedPricePerQuintal:
        typeof body.expectedPricePerQuintal === 'number' && body.expectedPricePerQuintal > 0
          ? Math.round(body.expectedPricePerQuintal)
          : existing.expectedPricePerQuintal,
      district: sanitizeText(body.district, 60) || existing.district,
      villageOrLocality: sanitizeText(body.villageOrLocality, 120) || existing.villageOrLocality,
      qualityGrade: sanitizeText(body.qualityGrade, 100) || existing.qualityGrade,
      description: sanitizeText(body.description, 800) || existing.description,
      storageAvailable:
        typeof body.storageAvailable === 'boolean' ? body.storageAvailable : existing.storageAvailable,
      status:
        body.status === 'active' ||
        body.status === 'negotiating' ||
        body.status === 'sold' ||
        body.status === 'draft'
          ? body.status
          : existing.status,
      updatedAt: new Date().toISOString(),
    };

    db.listings[idx] = updated;
    await saveDb(db);
    res.json({ listing: updated });
  });

  // Delete crop listing (owner or admin)
  app.delete('/api/listings/:id', requireRole('farmer', 'admin'), async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const idx = db.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (auth.role !== 'admin' && db.listings[idx].farmerId !== auth.userId) {
      res.status(403).json({ error: 'You can only delete your own listings.' });
      return;
    }
    db.listings.splice(idx, 1);
    db.offers = db.offers.filter((o) => o.listingId !== req.params.id);
    await saveDb(db);
    res.json({ deleted: true });
  });

  // Buyer Requirements (real registered buyers' active procurement demands)
  app.get('/api/buyers/requirements', (_req, res) => {
    const db = loadDb();
    res.json({ requirements: db.buyerRequirements });
  });

  app.post('/api/buyers/requirements', requireRole('buyer'), async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const buyer = db.users.find((u) => u.id === auth.userId);
    if (!buyer) {
      res.status(404).json({ error: 'Buyer account not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const cropName = sanitizeText(body.cropName, 50);
    const category = VALID_CATEGORIES.includes(body.category as CropCategory)
      ? (body.category as CropCategory)
      : 'Cereals';
    const requiredQuantityQuintals = Number(body.requiredQuantityQuintals);
    const offeredPricePerQuintal = Number(body.offeredPricePerQuintal);
    const district = sanitizeText(body.district, 60) || buyer.district;
    const pickupPreference =
      body.pickupPreference === 'farm_pickup' ||
      body.pickupPreference === 'mandi_delivery' ||
      body.pickupPreference === 'either'
        ? body.pickupPreference
        : 'either';
    const qualityPreference = sanitizeText(body.qualityPreference, 140) || 'Fair Average Quality';
    const notes = sanitizeText(body.notes, 400);

    if (
      !cropName ||
      !Number.isFinite(requiredQuantityQuintals) ||
      requiredQuantityQuintals <= 0 ||
      !Number.isFinite(offeredPricePerQuintal) ||
      offeredPricePerQuintal <= 0
    ) {
      res.status(400).json({ error: 'Crop name, positive quantity, and offered price are required.' });
      return;
    }

    const reqItem: BuyerRequirement = {
      id: `req-${crypto.randomUUID().slice(0, 10)}`,
      buyerId: buyer.id,
      buyerName: buyer.name,
      organization: buyer.organization || buyer.name,
      cropName,
      category,
      requiredQuantityQuintals,
      offeredPricePerQuintal: Math.round(offeredPricePerQuintal),
      district,
      pickupPreference,
      qualityPreference,
      notes,
      verifiedBusiness: true,
      isSampleData: false,
      createdAt: new Date().toISOString(),
    };

    db.buyerRequirements.unshift(reqItem);
    await saveDb(db);
    res.status(201).json({ requirement: reqItem });
  });

  // Offers (scoped strictly to authenticated farmer or buyer)
  app.get('/api/offers', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const offers = db.offers
      .filter((o) => {
        if (auth.role === 'admin') return true;
        if (auth.role === 'farmer') return o.farmerId === auth.userId;
        return o.buyerId === auth.userId;
      })
      .map((offer) => {
        // Privacy enforcement: hide raw phone/email unless farmer explicitly granted consent
        if (offer.farmerContactConsent && (auth.userId === offer.farmerId || auth.userId === offer.buyerId)) {
          const farmer = db.users.find((u) => u.id === offer.farmerId);
          const buyer = db.users.find((u) => u.id === offer.buyerId);
          return {
            ...offer,
            consentedPhone: farmer?.phone,
            consentedEmail: farmer?.email,
            buyerConsentedPhone: buyer?.phone,
          };
        }
        return {
          ...offer,
          consentedPhone: undefined,
          consentedEmail: undefined,
          buyerConsentedPhone: undefined,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ offers });
  });

  // Buyer submits an offer on a listing
  app.post('/api/offers', requireRole('buyer'), async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const buyer = db.users.find((u) => u.id === auth.userId);
    if (!buyer) {
      res.status(404).json({ error: 'Buyer account not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const listingId = sanitizeText(body.listingId, 60);
    const offeredPricePerQuintal = Number(body.offeredPricePerQuintal);
    const requiredQuantityQuintals = Number(body.requiredQuantityQuintals);
    const deliveryPreference =
      body.deliveryPreference === 'farm_pickup' ? 'farm_pickup' : 'farmer_delivery';
    const message = sanitizeText(body.message, 500);
    const otherExpenses = Math.max(0, Number(body.otherExpenses) || 0);

    const listing = db.listings.find((l) => l.id === listingId && l.status !== 'removed');
    if (!listing) {
      res.status(404).json({ error: 'Crop listing not found.' });
      return;
    }
    if (listing.status === 'sold') {
      res.status(400).json({ error: 'This crop listing has already been marked as sold.' });
      return;
    }
    if (
      !Number.isFinite(offeredPricePerQuintal) ||
      offeredPricePerQuintal <= 0 ||
      !Number.isFinite(requiredQuantityQuintals) ||
      requiredQuantityQuintals <= 0 ||
      requiredQuantityQuintals > listing.quantityQuintals
    ) {
      res.status(400).json({
        error: `Please provide a valid offered price and quantity up to ${listing.quantityQuintals} quintals.`,
      });
      return;
    }

    const dist = estimateDistanceKm(listing.district, buyer.district);
    const transportCost =
      deliveryPreference === 'farm_pickup'
        ? 0
        : estimateTransportCost(dist, requiredQuantityQuintals);

    const now = new Date().toISOString();
    const newOffer: BuyerOffer = {
      id: `offer-${crypto.randomUUID().slice(0, 10)}`,
      listingId: listing.id,
      cropName: listing.cropName,
      farmerId: listing.farmerId,
      farmerName: listing.farmerName,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerOrganization: buyer.organization || buyer.name,
      buyerDistrict: buyer.district,
      offeredPricePerQuintal: Math.round(offeredPricePerQuintal),
      requiredQuantityQuintals,
      deliveryPreference,
      estimatedTransportCost: transportCost,
      otherExpenses: Math.round(otherExpenses),
      message: message || `Offer for ${requiredQuantityQuintals} quintals at ₹${offeredPricePerQuintal}/qtl.`,
      status: 'pending',
      farmerContactConsent: false,
      isSampleData: false,
      createdAt: now,
      updatedAt: now,
    };

    db.offers.unshift(newOffer);
    if (listing.status === 'active') {
      listing.status = 'negotiating';
      listing.updatedAt = now;
    }
    await saveDb(db);
    res.status(201).json({ offer: newOffer });
  });

  // Farmer responds to an offer (accept + explicit contact consent / reject / complete)
  app.patch('/api/offers/:id/respond', requireRole('farmer', 'buyer'), async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const idx = db.offers.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }
    const offer = db.offers[idx];
    const body = req.body as Record<string, unknown>;
    const action = sanitizeText(body.action, 30);

    if (auth.role === 'farmer') {
      if (offer.farmerId !== auth.userId) {
        res.status(403).json({ error: 'Only the listing farmer can respond to this offer.' });
        return;
      }
      if (action === 'accept') {
        const consent = Boolean(body.shareContactConsent);
        offer.status = 'accepted';
        offer.farmerContactConsent = consent;
        offer.updatedAt = new Date().toISOString();
        const listing = db.listings.find((l) => l.id === offer.listingId);
        if (listing) {
          listing.status = 'negotiating';
          listing.updatedAt = offer.updatedAt;
        }
      } else if (action === 'reject') {
        offer.status = 'rejected';
        offer.updatedAt = new Date().toISOString();
      } else if (action === 'complete') {
        offer.status = 'completed';
        offer.updatedAt = new Date().toISOString();
        const listing = db.listings.find((l) => l.id === offer.listingId);
        if (listing) {
          listing.status = 'sold';
          listing.updatedAt = offer.updatedAt;
        }
      } else if (action === 'grant_consent') {
        offer.farmerContactConsent = true;
        offer.updatedAt = new Date().toISOString();
      } else {
        res.status(400).json({ error: 'Invalid farmer action.' });
        return;
      }
    } else if (auth.role === 'buyer') {
      if (offer.buyerId !== auth.userId) {
        res.status(403).json({ error: 'You can only manage your own purchase offers.' });
        return;
      }
      if (action === 'complete' && offer.status === 'accepted') {
        offer.status = 'completed';
        offer.updatedAt = new Date().toISOString();
        const listing = db.listings.find((l) => l.id === offer.listingId);
        if (listing) {
          listing.status = 'sold';
          listing.updatedAt = offer.updatedAt;
        }
      } else {
        res.status(400).json({ error: 'Buyers can only mark accepted offers as completed.' });
        return;
      }
    }

    await saveDb(db);
    const farmer = db.users.find((u) => u.id === offer.farmerId);
    const buyer = db.users.find((u) => u.id === offer.buyerId);
    res.json({
      offer:
        offer.farmerContactConsent
          ? {
              ...offer,
              consentedPhone: farmer?.phone,
              consentedEmail: farmer?.email,
              buyerConsentedPhone: buyer?.phone,
            }
          : offer,
    });
  });

  // Report listing
  app.post('/api/reports', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = loadDb();
    const auth = req.auth!;
    const listingId = sanitizeText(req.body?.listingId, 60);
    const reason = sanitizeText(req.body?.reason, 300);
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing || !reason) {
      res.status(400).json({ error: 'Valid listing and reason are required.' });
      return;
    }
    const report: ListingReport = {
      id: `rep-${crypto.randomUUID().slice(0, 10)}`,
      listingId: listing.id,
      cropName: listing.cropName,
      reporterId: auth.userId,
      reporterName: auth.name,
      reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(report);
    await saveDb(db);
    res.status(201).json({ report });
  });

  // Sample Mandi Reference Prices (explicitly labeled as sample data)
  app.get('/api/mandi-prices', (_req, res) => {
    const db = loadDb();
    res.json({ mandiPrices: db.mandiPrices });
  });

  // Gemini AI: Intelligent Buyer Matching (uses ONLY real registered buyers)
  app.post('/api/ai/match-buyers', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const db = loadDb();
      const listingId = sanitizeText(req.body?.listingId, 60);
      const listing = db.listings.find((l) => l.id === listingId && l.status !== 'removed');
      if (!listing) {
        res.status(404).json({ error: 'Crop listing not found.' });
        return;
      }
      const matches = await matchBuyersWithGemini(listing, db.buyerRequirements);
      res.json({ listing, matches });
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'AI Buyer Matching failed.',
      });
    }
  });

  // Gemini AI: Voice Saathi
  app.post('/api/ai/voice-saathi', async (req, res) => {
    try {
      const db = loadDb();
      const auth = extractBearerAuth(req);
      const transcript = sanitizeText(req.body?.transcript, 600);
      const language =
        req.body?.language === 'en-IN' || req.body?.language === 'bho' ? req.body.language : 'hi-IN';
      const history = Array.isArray(req.body?.history)
        ? (req.body.history as Array<{ role: 'user' | 'assistant'; text: string }>).slice(-6)
        : [];

      if (!transcript) {
        res.status(400).json({ error: 'Please speak or type a message for Voice Saathi.' });
        return;
      }

      const activeListings = auth
        ? db.listings.filter((l) => l.farmerId === auth.userId && l.status !== 'removed')
        : db.listings.slice(0, 3);
      const farmerOffers = auth
        ? db.offers.filter((o) => o.farmerId === auth.userId)
        : [];

      const result = await runVoiceSaathiWithGemini({
        transcript,
        language,
        history,
        activeListings,
        buyerRequirements: db.buyerRequirements,
        farmerOffers,
      });
      res.json(result);
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Voice Saathi request failed.',
      });
    }
  });

  // Gemini AI: Post-Harvest Storage Advisor
  app.post('/api/ai/storage-advisor', async (req, res) => {
    try {
      const cropName = sanitizeText(req.body?.cropName, 50);
      const district = sanitizeText(req.body?.district, 60) || 'Patna';
      const quantityQuintals = Number(req.body?.quantityQuintals) || 25;
      const currentFacility =
        sanitizeText(req.body?.currentFacility, 120) || 'Household dry room / jute sacks';

      if (!cropName) {
        res.status(400).json({ error: 'Crop name is required.' });
        return;
      }

      const advice = await getStorageAdviceWithGemini({
        cropName,
        district,
        quantityQuintals,
        currentFacility,
      });
      res.json(advice);
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Storage Advisor request failed.',
      });
    }
  });

  // Gemini AI: Crop Quality Vision Assistant
  app.post('/api/ai/crop-quality', async (req, res) => {
    try {
      const cropName = sanitizeText(req.body?.cropName, 50) || 'Harvested Grain';
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
      const mimeType = sanitizeText(req.body?.mimeType, 40) || 'image/jpeg';

      if (!imageBase64) {
        res.status(400).json({ error: 'Please upload a crop photograph for visual inspection.' });
        return;
      }
      const cleanB64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      if (cleanB64.length > 7_000_000) {
        res.status(400).json({ error: 'Image size too large (max 5 MB).' });
        return;
      }

      const analysis = await analyzeCropQualityWithGemini({
        cropName,
        imageBase64: cleanB64,
        mimeType,
      });
      res.json(analysis);
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Crop quality analysis failed.',
      });
    }
  });

  // Admin Console Routes
  app.get('/api/admin/overview', requireRole('admin'), (_req, res) => {
    const db = loadDb();
    res.json({
      users: db.users.map(toPublicUser),
      listings: db.listings,
      offers: db.offers,
      reports: db.reports,
      buyerRequirements: db.buyerRequirements,
    });
  });

  app.patch('/api/admin/users/:id/toggle-suspend', requireRole('admin'), async (req, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.suspended = !user.suspended;
    await saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/admin/reports/:id', requireRole('admin'), async (req, res) => {
    const db = loadDb();
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    const status = req.body?.status;
    if (status === 'resolved' || status === 'dismissed' || status === 'open') {
      report.status = status;
    }
    if (req.body?.removeListing) {
      const listing = db.listings.find((l) => l.id === report.listingId);
      if (listing) {
        listing.status = 'removed';
        listing.updatedAt = new Date().toISOString();
      }
    }
    await saveDb(db);
    res.json({ report });
  });

  // Vite Dev Middleware or Production Dist Serving with SSR SEO Head Injection
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve('dist/index.html'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        next();
        return;
      }
      try {
        const rawHtml = await fs.promises.readFile(path.resolve('index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoHtml = injectSeoIntoHtml(transformed, req.path, getBaseUrl(req));
        res.status(200).set({ 'Content-Type': 'text/html' }).end(seoHtml);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir, { index: false }));
    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        next();
        return;
      }
      try {
        const rawHtml = await fs.promises.readFile(path.join(distDir, 'index.html'), 'utf8');
        const seoHtml = injectSeoIntoHtml(rawHtml, req.path, getBaseUrl(req));
        res.status(200).set({ 'Content-Type': 'text/html' }).end(seoHtml);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KrishiSetu AI server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start KrishiSetu AI server:', err);
  process.exit(1);
});
