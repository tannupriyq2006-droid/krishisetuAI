import { ArrowRight, Calculator, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { api } from '../lib/api.ts';
import type { MandiReferencePrice } from '../types.ts';

interface PublicSeoProps {
  onNavigate: (path: string) => void;
}

export function CropsDirectoryPage({ onNavigate }: PublicSeoProps) {
  const crops = [
    {
      name: 'Rice & Katarni Paddy',
      slug: '/crops/rice',
      image: '/src/assets/images/crop_rice_paddy_1796451235923.jpg',
      districts: 'Bhagalpur, Rohtas, Kaimur, Banka, East Champaran',
      summary:
        'Aromatic Katarni, Sonam, and Samba Mahsuri rice varieties grown across Bihar river basins.',
    },
    {
      name: 'Wheat (Lokwan & HD-2967)',
      slug: '/crops/wheat',
      image: '/src/assets/images/crop_wheat_grain_1796451236671.jpg',
      districts: 'Gaya, Patna, Bhojpur, Nalanda, Rohtas',
      summary:
        'High-protein rabi wheat harvested across the Gangetic plains for flour mills and state procurement.',
    },
    {
      name: 'Bihar Rabi Maize',
      slug: '/crops/maize',
      image: '/src/assets/images/crop_maize_corn_1796451237655.jpg',
      districts: 'Purnia, Katihar, Khagaria, Begusarai, Samastipur',
      summary:
        'India’s leading winter maize hub around Gulabbagh corridor serving feed mills and starch buyers.',
    },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Bihar Crops' }]} onNavigate={onNavigate} />
      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">
        Major Agricultural Crops of Bihar
      </h1>
      <p className="mt-2 text-base text-[#4E6155] max-w-2xl">
        Explore Bihar harvest seasons, moisture standards, direct mill demand, and post-harvest
        handling guides by crop.
      </p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        {crops.map((c) => (
          <article
            key={c.slug}
            className="bg-white border border-[#DCE3D8] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <img
                src={c.image}
                alt={c.name}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-5">
                <div className="text-xs font-medium text-[#2D7A4D]">{c.districts}</div>
                <h2 className="mt-1.5 text-xl font-bold text-[#112118]">{c.name}</h2>
                <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">{c.summary}</p>
              </div>
            </div>
            <div className="px-5 pb-5">
              <a
                href={c.slug}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(c.slug);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14452F] hover:underline"
              >
                <span>Read Market &amp; Selling Guide</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function SingleCropGuidePage({
  cropKey,
  onNavigate,
}: {
  cropKey: 'rice' | 'wheat' | 'maize';
  onNavigate: (path: string) => void;
}) {
  const details = {
    rice: {
      title: 'Rice & Katarni Paddy Selling Guide for Bihar',
      image: '/src/assets/images/crop_rice_paddy_1796451235923.jpg',
      alt: 'Freshly harvested aromatic Bihar Katarni rice in bamboo basket',
      belts: 'Bhagalpur, Banka, Rohtas (Rice Bowl of Bihar), Kaimur, and Aurangabad',
      moisture: 'Target 13%–14% grain moisture before bagging to prevent yellowing and fungal odor.',
      buyers: 'Rice millers in Patna, Bhagalpur, and Sasaram; FPO export aggregators.',
      tips: [
        'Keep aromatic Katarni lots separate from coarse paddy to preserve GI-belt premium pricing.',
        'Sun-dry on tarpaulin sheets rather than bare soil to keep foreign matter below 1%.',
        'Compare farm-gate pickup rates against Rohtas/Bhagalpur mandi transport deductions.',
      ],
    },
    wheat: {
      title: 'Wheat (Lokwan & HD-2967) Selling Guide for Bihar',
      image: '/src/assets/images/crop_wheat_grain_1796451236671.jpg',
      alt: 'Golden threshed wheat grains in jute gunny sack',
      belts: 'Gaya, Patna, Bhojpur, Nalanda, Rohtas, and Saran',
      moisture: 'Maintain 11%–12% moisture for safe godown storage and clean roller-mill pricing.',
      buyers: 'Roller flour mills in Patna/Patliputra, cooperative societies, and regional traders.',
      tips: [
        'Clean chaff and broken kernels with a grader sieve before buyer sampling.',
        'Use raised wooden pallets under jute bags to prevent ground dampness.',
        'Check net earnings after subtracting tractor/tempo freight if delivering outside your block.',
      ],
    },
    maize: {
      title: 'Bihar Rabi Maize Selling Guide (Gulabbagh & Feed Corridor)',
      image: '/src/assets/images/crop_maize_corn_1796451237655.jpg',
      alt: 'Bright yellow Bihar rabi maize cobs and dried corn kernels',
      belts: 'Purnia, Katihar, Khagaria, Begusarai, Samastipur, and Araria',
      moisture: 'Dry kernels below 13.5% moisture to avoid aflatoxin rejection at poultry feed plants.',
      buyers: 'Poultry feed manufacturers, starch processors, and Gulabbagh bulk exporters.',
      tips: [
        'Shell cobs only after kernels harden and test below 15% moisture to prevent bruising.',
        'Store in hermetic or double-lined bags if waiting 30–60 days after peak harvest glut.',
        'Get weighbridge and moisture meter readings documented before dispatching trucks.',
      ],
    },
  }[cropKey];

  return (
    <article className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs
        items={[
          { label: 'Bihar Crops', path: '/crops' },
          { label: cropKey.charAt(0).toUpperCase() + cropKey.slice(1) },
        ]}
        onNavigate={onNavigate}
      />

      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">{details.title}</h1>
      <p className="mt-2 text-sm text-[#4E6155]">Primary Bihar Belts: {details.belts}</p>

      <div className="mt-6 rounded-2xl overflow-hidden border border-[#DCE3D8]">
        <img
          src={details.image}
          alt={details.alt}
          referrerPolicy="no-referrer"
          className="w-full max-h-[420px] object-cover"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="p-6 rounded-xl bg-white border border-[#DCE3D8]">
          <h2 className="text-lg font-bold text-[#14452F]">Moisture &amp; Quality Benchmark</h2>
          <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">{details.moisture}</p>
        </section>
        <section className="p-6 rounded-xl bg-white border border-[#DCE3D8]">
          <h2 className="text-lg font-bold text-[#14452F]">Active Buyer Channels</h2>
          <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">{details.buyers}</p>
        </section>
      </div>

      <section className="mt-8 p-6 rounded-xl bg-white border border-[#DCE3D8]">
        <h2 className="text-xl font-bold text-[#112118]">Practical Selling Checklist</h2>
        <ul className="mt-4 space-y-2.5 text-sm text-[#3F5247]">
          {details.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#2D7A4D] shrink-0 mt-0.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 pt-5 border-t border-[#EEF2EC] flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/sell-crops')}
            className="px-5 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold"
          >
            Sell {cropKey.charAt(0).toUpperCase() + cropKey.slice(1)} Now
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/marketplace')}
            className="px-5 py-2.5 rounded-lg border border-[#CFD8CE] text-[#14452F] text-sm font-semibold"
          >
            Browse Live Listings
          </button>
        </div>
      </section>
    </article>
  );
}

export function MandiPricesPage({ onNavigate }: PublicSeoProps) {
  const [prices, setPrices] = useState<MandiReferencePrice[]>([]);
  const [qty, setQty] = useState(50);
  const [offerRate, setOfferRate] = useState(2520);
  const [transportCost, setTransportCost] = useState(3200);
  const [otherExpenses, setOtherExpenses] = useState(600);

  useEffect(() => {
    api
      .getMandiPrices()
      .then((res) => setPrices(res.mandiPrices))
      .catch(() => {});
  }, []);

  const grossValue = qty * offerRate;
  const netEarnings = grossValue - transportCost - otherExpenses;

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Mandi Prices' }]} onNavigate={onNavigate} />

      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">
        Bihar Mandi Reference Rates &amp; Net Earnings Calculator
      </h1>
      <p className="mt-2 text-base text-[#4E6155] max-w-3xl">
        All mandi figures below are clearly labeled <strong>Sample Demonstration Reference Data</strong>{' '}
        for educational planning until an official Agmarknet/e-NAM feed is connected. Never rely on
        gross headline price alone without subtracting freight.
      </p>

      {/* Net Earnings Formula Calculator */}
      <section className="mt-8 bg-white border border-[#DCE3D8] rounded-xl p-6">
        <div className="flex items-center gap-2 text-lg font-bold text-[#14452F]">
          <Calculator className="w-5 h-5" />
          <h2>Net Farm Earnings Calculator</h2>
        </div>
        <p className="mt-1 text-xs text-[#4E6155]">
          Formula: Gross Value = Quantity × Price per Quintal · Estimated Net Earnings = Gross Value −
          Transportation Cost − Other Expenses
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="calc-qty" className="block text-xs font-semibold text-[#3F5247] mb-1">
              Quantity (Quintals)
            </label>
            <input
              id="calc-qty"
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="calc-rate" className="block text-xs font-semibold text-[#3F5247] mb-1">
              Price per Quintal (₹)
            </label>
            <input
              id="calc-rate"
              type="number"
              min="1"
              value={offerRate}
              onChange={(e) => setOfferRate(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="calc-trans" className="block text-xs font-semibold text-[#3F5247] mb-1">
              Transportation Cost (₹)
            </label>
            <input
              id="calc-trans"
              type="number"
              min="0"
              value={transportCost}
              onChange={(e) => setTransportCost(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="calc-other" className="block text-xs font-semibold text-[#3F5247] mb-1">
              Loading / Other Expenses (₹)
            </label>
            <input
              id="calc-other"
              type="number"
              min="0"
              value={otherExpenses}
              onChange={(e) => setOtherExpenses(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[#EEF2EC] flex flex-wrap gap-8">
          <div>
            <span className="block text-xs text-[#4E6155]">Gross Selling Value</span>
            <span className="text-2xl font-mono tabular-nums font-bold text-[#112118]">
              ₹{grossValue.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#4E6155]">Estimated Net Earnings</span>
            <span className="text-2xl font-mono tabular-nums font-bold text-[#14452F]">
              ₹{netEarnings.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>

      {/* Sample Reference Table */}
      <section className="mt-8 bg-white border border-[#DCE3D8] rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#FAF8F3] border-b border-[#DCE3D8] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#112118]">
            Sample Reference Rates by Bihar Market Yard
          </h2>
          <span className="text-xs font-semibold text-[#7C5A10]">
            Sample Demonstration Data · Reference Date: 2026-12-01
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E6DC] text-xs text-[#4E6155]">
                <th className="py-3 px-4 font-semibold">Crop &amp; Variety</th>
                <th className="py-3 px-4 font-semibold">Mandi / District</th>
                <th className="py-3 px-4 font-semibold text-right">Min (₹/qtl)</th>
                <th className="py-3 px-4 font-semibold text-right">Modal (₹/qtl)</th>
                <th className="py-3 px-4 font-semibold text-right">Max (₹/qtl)</th>
                <th className="py-3 px-4 font-semibold">Source &amp; Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EC]">
              {prices.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF8F3]">
                  <td className="py-3 px-4 font-semibold text-[#112118]">
                    {row.cropName} <span className="font-normal text-[#4E6155]">· {row.variety}</span>
                  </td>
                  <td className="py-3 px-4 text-[#3F5247]">
                    {row.mandiName} ({row.district})
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    ₹{row.minPricePerQuintal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#14452F]">
                    ₹{row.modalPricePerQuintal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    ₹{row.maxPricePerQuintal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4E6155]">
                    {row.sourceLabel} ({row.reportedDate})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function FarmingGuidesPage({ onNavigate }: PublicSeoProps) {
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Farming & Storage Guides' }]} onNavigate={onNavigate} />
      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">
        Post-Harvest Storage &amp; Direct Selling Guides
      </h1>
      <p className="mt-2 text-base text-[#4E6155]">
        Reducing post-harvest losses allows Bihar farmers to avoid forced distress sales right after harvest.
      </p>

      <div className="mt-8 space-y-6">
        {[
          {
            title: '01. Sun-Drying & Moisture Testing Before Bagging',
            body: 'Spread harvested wheat, paddy, or maize on clean tarpaulin in thin 3–5 cm layers. Turn every 3 hours and test grain hardness or use a digital moisture meter at your local FPO center before sealing sacks.',
          },
          {
            title: '02. Affordable Hermetic & Pusa Bin Storage',
            body: 'Double-layered hermetic grain bags and traditional Bihar Pusa mud/brick bins cut oxygen availability so storage weevils cannot multiply without chemical fumigation.',
          },
          {
            title: '03. Preparing for Buyer Quality Inspection',
            body: 'Grade produce uniformly, photograph a clean representative sample in bright daylight, and verify the buyer’s weighbridge slip and payment schedule before loading.',
          },
        ].map((guide) => (
          <article key={guide.title} className="p-6 rounded-xl bg-white border border-[#DCE3D8]">
            <h2 className="text-xl font-bold text-[#14452F]">{guide.title}</h2>
            <p className="mt-2 text-sm sm:text-base text-[#3F5247] leading-relaxed">{guide.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AboutPage({ onNavigate }: PublicSeoProps) {
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'About' }]} onNavigate={onNavigate} />
      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">About KrishiSetu AI</h1>
      <p className="mt-3 text-lg text-[#3F5247] leading-relaxed">
        KrishiSetu AI was built to solve a practical post-harvest gap across rural Bihar: farmers
        often sell immediately at the farm gate for low rates because comparing distant mandi quotes,
        estimating truck freight, and contacting verified buyers is slow and opaque.
      </p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white border border-[#DCE3D8]">
          <h2 className="text-lg font-bold text-[#14452F]">Voice-First Accessibility</h2>
          <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">
            With Voice Saathi supporting Hindi, Bhojpuri, and English, farmers who prefer speaking
            over typing can create draft crop listings, search registered buyers, and check net
            earnings in seconds.
          </p>
        </div>
        <div className="p-6 rounded-xl bg-white border border-[#DCE3D8]">
          <h2 className="text-lg font-bold text-[#14452F]">Transparent Net Value Math</h2>
          <p className="mt-2 text-sm text-[#3F5247] leading-relaxed">
            We rank buyer offers by Estimated Net Earnings after freight and handling expenses—not
            just raw headline price—and keep farmer contact details private until consent is granted.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage({ onNavigate }: PublicSeoProps) {
  const [name, setName] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [topic, setTopic] = useState('Farmer Onboarding & Support');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phoneOrEmail.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Contact' }]} onNavigate={onNavigate} />
      <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">Contact KrishiSetu AI</h1>
      <p className="mt-2 text-base text-[#4E6155]">
        Reach our Bihar AgriTech support desk for farmer onboarding, FPO partnerships, or buyer verification.
      </p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 p-6 rounded-xl bg-white border border-[#DCE3D8] space-y-4">
          <h2 className="text-lg font-bold text-[#14452F]">Patna Operations Desk</h2>
          <p className="text-sm text-[#3F5247]">
            Boring Road Agri-Tech Hub, Patna 800001, Bihar, India
          </p>
          <div className="text-sm text-[#3F5247] space-y-1">
            <div>Support Hours: Mon–Sat, 8:00 AM – 7:00 PM IST</div>
            <div>Email: support@krishisetu.in</div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 rounded-xl bg-white border border-[#DCE3D8]">
          {submitted ? (
            <div className="p-5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] space-y-2">
              <div className="font-bold">Thank you, {name}.</div>
              <p className="text-sm">
                Your inquiry regarding <strong>{topic}</strong> has been recorded. Our Patna desk
                will respond via {phoneOrEmail}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-channel" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Phone Number or Email
                </label>
                <input
                  id="contact-channel"
                  type="text"
                  required
                  value={phoneOrEmail}
                  onChange={(e) => setPhoneOrEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Inquiry Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  <option>Farmer Onboarding &amp; Support</option>
                  <option>Buyer / Mill Verification</option>
                  <option>FPO / Cooperative Partnership</option>
                  <option>Technical Feedback</option>
                </select>
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white font-semibold text-sm"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
