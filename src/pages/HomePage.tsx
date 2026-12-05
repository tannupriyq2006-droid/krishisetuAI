import { ArrowRight, Mic, Search, ShieldCheck, Calculator, Warehouse, Camera } from 'lucide-react';
import { useState } from 'react';
import { CropCard } from '../components/CropCard.tsx';
import { VoiceSaathiPanel } from '../components/VoiceSaathiPanel.tsx';
import type { CropListing } from '../types.ts';

interface HomePageProps {
  listings: CropListing[];
  onNavigate: (path: string) => void;
  onSearchMarketplace: (query: string) => void;
}

export function HomePage({ listings, onNavigate, onSearchMarketplace }: HomePageProps) {
  const [searchInput, setSearchInput] = useState('');

  const featuredListings = listings.slice(0, 3);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchMarketplace(searchInput.trim());
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-[#2D7A4D]">
                Bihar Direct Harvest Marketplace · Your Harvest, Your Market, Your Fair Price
              </p>
              <h1 className="mt-3 text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-[#112118] text-balance">
                Sell Smarter. Earn Better.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#3F5247] leading-relaxed max-w-xl">
                KrishiSetu AI connects farmers in Patna, Gaya, Bhagalpur, Nalanda, and Purnia
                directly with verified agricultural buyers—comparing true net earnings after
                transportation expenses.
              </p>

              {/* Crop Search Bar */}
              <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="hero-crop-search" className="sr-only">
                  Search crops or Bihar districts
                </label>
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#4E6155] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-crop-search"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search Wheat, Rice, Maize, Gaya, Bhagalpur..."
                    className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-lg bg-white border border-[#CFD8CE] text-sm sm:text-base text-[#112118] focus:outline-2 focus:outline-[#14452F]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 min-h-[48px] rounded-lg bg-[#2D7A4D] hover:bg-[#23633D] text-white font-semibold text-sm whitespace-nowrap shrink-0 transition-colors"
                >
                  Search Crops
                </button>
              </form>

              {/* Primary Dual CTAs */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="/sell-crops"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/sell-crops');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white font-semibold text-base transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Sell Your Crop</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/marketplace"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/marketplace');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-lg bg-white hover:bg-[#EEF3EC] text-[#14452F] border border-[#CFD8CE] font-semibold text-base transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Find Crops</span>
                </a>
                <a
                  href="#voice-saathi"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-lg bg-[#EEF3EC] hover:bg-[#DCE7DA] text-[#14452F] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <Mic className="w-4 h-4" />
                  <span>Voice Saathi</span>
                </a>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E2E6DC] grid grid-cols-3 gap-4">
              <div>
                <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#14452F]">
                  25+
                </div>
                <div className="text-xs text-[#4E6155] mt-0.5">Bihar Districts Covered</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#14452F]">
                  3 Languages
                </div>
                <div className="text-xs text-[#4E6155] mt-0.5">Hindi · Bhojpuri · English</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#14452F]">
                  Consent-First
                </div>
                <div className="text-xs text-[#4E6155] mt-0.5">Protected Phone Privacy</div>
              </div>
            </div>
          </div>

          {/* Hero Photography */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#DCE3D8] min-h-[300px]">
            <img
              src="/src/assets/images/hero_bihar_harvest_1796451237232.jpg"
              alt="Bihar farmer standing beside harvested wheat sacks at golden hour sunrise across green paddy fields"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-6">
              <div className="text-white">
                <p className="text-xs font-medium text-white/85">
                  Direct Post-Harvest Trade · Bihar State
                </p>
                <p className="text-base sm:text-lg font-semibold mt-1">
                  Compare net take-home earnings after tractor &amp; truck freight before saying yes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How KrishiSetu AI Works */}
      <section className="bg-white border-y border-[#E2E6DC] py-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#112118]">
              How KrishiSetu AI Works
            </h2>
            <p className="mt-2 text-base text-[#4E6155]">
              Built for farmers who prefer clear numbers, spoken guidance, and direct control over every sale.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01. List Your Harvest',
                body: 'Speak to Voice Saathi in Hindi, Bhojpuri, or English—or fill the simple crop form with quintals and expected price.',
              },
              {
                step: '02. Match Registered Buyers',
                body: 'Gemini AI checks actual registered mills, FPOs, and buyers in our database for crop fit and distance.',
              },
              {
                step: '03. Compare Net Earnings',
                body: 'See Gross Value minus transport and loading expenses side by side—highlighting true net take-home income.',
              },
              {
                step: '04. Consent & Complete Sale',
                body: 'Only you decide which offer to accept. Your phone number stays private until you explicitly grant consent.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8]"
              >
                <h3 className="text-base font-bold text-[#14452F]">{item.step}</h3>
                <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Agricultural Listings */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#112118]">
              Featured Bihar Harvest Listings
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#4E6155]">
              Active produce listings across Bihar districts. Sample demonstration listings are clearly labeled.
            </p>
          </div>
          <a
            href="/marketplace"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/marketplace');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14452F] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Browse All Listings</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredListings.map((listing) => (
            <CropCard
              key={listing.id}
              listing={listing}
              onSelect={(id) => onNavigate(`/marketplace/${id}`)}
            />
          ))}
        </div>
      </section>

      {/* Voice Saathi Interactive Introduction */}
      <section id="voice-saathi" className="max-w-[1240px] mx-auto px-4 sm:px-6 pb-16">
        <VoiceSaathiPanel onNavigate={onNavigate} />
      </section>

      {/* AI-Powered Features & Farmer Benefits */}
      <section className="bg-white border-y border-[#E2E6DC] py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#112118]">
              Practical Tools for Every Stage After Harvest
            </h2>
            <p className="mt-2 text-base text-[#4E6155]">
              Designed to reduce distress selling, freight surprises, and post-harvest grain spoilage.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex gap-4">
              <Calculator className="w-6 h-6 text-[#14452F] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-[#112118]">
                  Smart Net Earnings Comparison
                </h3>
                <p className="mt-1.5 text-sm text-[#3F5247] leading-relaxed">
                  A higher per-quintal mandi quote can still pay less after distant tractor hire. We
                  compute <span className="font-mono">Gross − Transport − Expenses</span> so the
                  most profitable offer stands out clearly.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex gap-4">
              <Warehouse className="w-6 h-6 text-[#14452F] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-[#112118]">
                  AI Post-Harvest Storage Advisor
                </h3>
                <p className="mt-1.5 text-sm text-[#3F5247] leading-relaxed">
                  Wait safely for better market rates with crop-specific moisture thresholds, Pusa
                  bin and hermetic bag advice, and monsoon humidity precautions for Bihar.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex gap-4">
              <Camera className="w-6 h-6 text-[#14452F] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-[#112118]">
                  AI Crop Photo Inspection Assistant
                </h3>
                <p className="mt-1.5 text-sm text-[#3F5247] leading-relaxed">
                  Upload harvest photos for immediate visual feedback on discoloration, broken
                  grains, or visible moisture concerns before buyers arrive—always advising physical
                  moisture-meter verification.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex gap-4">
              <ShieldCheck className="w-6 h-6 text-[#14452F] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-[#112118]">
                  Farmer-Controlled Privacy &amp; Confirmation
                </h3>
                <p className="mt-1.5 text-sm text-[#3F5247] leading-relaxed">
                  Voice Saathi and AI matching never publish listings or accept buyer offers without
                  your explicit confirmation. Phone numbers remain masked until you consent.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-16">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#112118]">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              q: 'How does KrishiSetu AI calculate Estimated Net Earnings?',
              a: 'We multiply Quantity × Offered Price per Quintal to get Gross Value, then subtract estimated district-to-district freight and any loading/mandi expenses. Offers with farm-gate pickup have zero farmer freight deduction.',
            },
            {
              q: 'Are the buyers shown in AI Matching real?',
              a: 'Yes. AI Matching analyzes only actual registered buyer procurement profiles stored in our database. It never invents imaginary buyers or simulated purchase offers.',
            },
            {
              q: 'Can Voice Saathi publish my crop without asking me?',
              a: 'No. Voice Saathi extracts your crop, quantity, and district into the listing form and reads it back to you. You must review and confirm before anything is published.',
            },
            {
              q: 'Is my phone number visible to everyone on the marketplace?',
              a: 'No. Public listings mask contact details. Your phone and email are shared with a specific buyer only after you click Accept & Grant Contact Consent on their offer.',
            },
          ].map((faq) => (
            <details
              key={faq.q}
              className="p-5 rounded-xl bg-white border border-[#DCE3D8] group"
            >
              <summary className="font-semibold text-[#112118] cursor-pointer list-none flex items-center justify-between gap-3">
                <span>{faq.q}</span>
                <span className="text-[#14452F] font-mono text-lg group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-[#3F5247] leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
