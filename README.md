# KrishiSetu AI

**Tagline:** *Your Harvest, Your Market, Your Fair Price.*

KrishiSetu AI is a full-stack agricultural marketplace and AI-assisted selling platform built for farmers and buyers in **Bihar, India**.

---

## Core Features

1. **Direct Farmer-to-Buyer Marketplace (`/marketplace`, `/marketplace/:id`)**
   - Browse Rice, Wheat, Maize, Pulses, Potato, Onion, Mustard, and Vegetables across 25+ Bihar districts.
   - Filter by crop type, district, minimum quantity (quintals), maximum price, and harvest date.
   - Buyers submit transparent purchase offers with delivery preference (`farm_pickup` vs `farmer_delivery`).

2. **AI-Powered Registered Buyer Matching (`/api/ai/match-buyers`)**
   - Uses `@google/genai` (`gemini-4-hydrogen`) strictly on the server side to match farmer listings against **actual registered buyer requirements** in the database.
   - Calculates district-to-district distance, estimated transport expenses, gross value, and estimated net earnings (`Gross − Transport − Expenses`). Never invents fake buyers.

3. **Smart Net Price Comparison**
   - Compares real buyer offers side-by-side and highlights the offer delivering the **highest estimated net earnings**, not merely the highest per-quintal headline rate.
   - Includes clearly labeled **Sample Demonstration Reference Rates** on `/mandi-prices` with an interactive net earnings calculator.

4. **KrishiSetu Voice Saathi (Hindi, Bhojpuri, English)**
   - Uses Browser `SpeechRecognition` and `SpeechSynthesis` combined with server-side Gemini structured extraction (`/api/ai/voice-saathi`).
   - Supports listing extraction (with editable transcription and mandatory farmer confirmation), real buyer search, price comparison, and post-harvest Q&A.

5. **AI Post-Harvest Storage Advisor & Crop Visual Inspection**
   - `/api/ai/storage-advisor`: Crop- and Bihar-district-specific moisture thresholds, Pusa bin / hermetic storage structures, and pest prevention.
   - `/api/ai/crop-quality`: Multimodal Gemini vision inspection for visible grain/produce observations with an explicit disclaimer that photo checks do not replace physical/moisture-meter grading.

6. **Privacy, Consent & Moderation**
   - Farmer phone numbers and emails remain masked until the farmer explicitly grants consent when accepting an offer.
   - Moderation console (`/admin`) supports first-run passcode claim or `ADMIN_PASSCODE` environment variable authentication to review reports, suspend users, or remove listings.

7. **SEO & Server-Side Head Injection**
   - Server-side `<title>`, `<meta name="description">`, canonical URLs, OpenGraph, Twitter cards, and Schema.org JSON-LD injected per route in `server/seo.ts`.
   - Serves `/sitemap.xml` and `/robots.txt` (disallowing private dashboards `/dashboard`, `/buyer-dashboard`, `/admin`, `/api/`).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js + Express (`server.ts`) with Vite dev middleware
- **AI SDK:** `@google/genai` (`gemini-4-hydrogen`, server-side only)
- **Persistence:** Atomic server-side datastore (`.data/krishisetu-db.json`) with `crypto.scryptSync` password hashing and HMAC-SHA256 `Authorization: Bearer` sessions (Firebase setup can be added anytime if desired; this build uses local server persistence because Firebase provisioning was declined during setup)

---

## Environment Variables

Configure via `.env` or deployment environment secrets (see `.env.example`):

- `GEMINI_API_KEY`: Required for server-side Gemini AI endpoints.
- `APP_URL`: Public URL of the deployed application (used for canonical tags and `sitemap.xml`).
- `ADMIN_PASSCODE`: Optional passcode for `/admin`. If left unset, `/admin` presents an inline first-run claim form.
- `SESSION_SECRET`: Optional 32+ char HMAC signing secret (falls back to an ephemeral runtime secret if unset).

---

## Local Development & Production Build

```bash
# Install dependencies
npm install

# Run full-stack Express + Vite dev server on port 3000
npm run dev

# Type-check and build frontend bundle
npm run lint
npm run build

# Run production server on port 3000
NODE_ENV=production npm start
```
