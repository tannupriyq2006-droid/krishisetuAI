import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { CropCard } from '../components/CropCard.tsx';
import { api } from '../lib/api.ts';
import type { BuyerRequirement, CropListing } from '../types.ts';

interface MarketplacePageProps {
  initialQuery?: string;
  districts: string[];
  popularCrops: string[];
  onNavigate: (path: string) => void;
}

export function MarketplacePage({
  initialQuery = '',
  districts,
  popularCrops,
  onNavigate,
}: MarketplacePageProps) {
  const [tab, setTab] = useState<'crops' | 'buyers'>('crops');
  const [q, setQ] = useState(initialQuery);
  const [crop, setCrop] = useState('all');
  const [district, setDistrict] = useState('all');
  const [minQty, setMinQty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [harvestAfter, setHarvestAfter] = useState('');

  const [listings, setListings] = useState<CropListing[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMarketplace = async () => {
    setLoading(true);
    setError('');
    try {
      const [listingsRes, reqsRes] = await Promise.all([
        api.getListings({ q, crop, district, minQty, maxPrice, harvestAfter }),
        api.getBuyerRequirements(),
      ]);
      setListings(listingsRes.listings);
      setRequirements(reqsRes.requirements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load marketplace data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketplace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crop, district, harvestAfter]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMarketplace();
  };

  const resetFilters = () => {
    setQ('');
    setCrop('all');
    setDistrict('all');
    setMinQty('');
    setMaxPrice('');
    setHarvestAfter('');
    setTimeout(() => {
      api
        .getListings({})
        .then((res) => setListings(res.listings))
        .catch(() => {});
    }, 0);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs items={[{ label: 'Marketplace' }]} onNavigate={onNavigate} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E6DC]">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">
            Bihar Agricultural Marketplace
          </h1>
          <p className="mt-2 text-base text-[#4E6155]">
            Browse farmer-listed harvests across Bihar or inspect active buyer procurement needs.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#DCE3D8] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('crops')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'crops'
                ? 'bg-[#14452F] text-white'
                : 'text-[#3F5247] hover:text-[#112118]'
            }`}
          >
            Harvest Listings ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('buyers')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'buyers'
                ? 'bg-[#14452F] text-white'
                : 'text-[#3F5247] hover:text-[#112118]'
            }`}
          >
            Buyer Demand ({requirements.length})
          </button>
        </div>
      </div>

      {tab === 'crops' ? (
        <>
          {/* Filter Bar */}
          <form
            onSubmit={handleApplyFilters}
            className="mt-6 bg-white border border-[#DCE3D8] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#14452F]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter Crop Listings</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-[#4E6155] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search crop, village, description..."
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>

              <select
                aria-label="Filter by crop type"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
              >
                <option value="all">All Crops</option>
                {popularCrops.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Bihar district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
              >
                <option value="all">All Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="0"
                aria-label="Minimum quantity in quintals"
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                placeholder="Min Qty (qtl)"
                className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />

              <input
                type="number"
                min="0"
                aria-label="Max price per quintal"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max ₹/qtl"
                className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm font-mono tabular-nums"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[#4E6155]">
                <label htmlFor="harvest-after-date">Harvested on or after:</label>
                <input
                  id="harvest-after-date"
                  type="date"
                  value={harvestAfter}
                  onChange={(e) => setHarvestAfter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-[#CFD8CE] bg-[#FAF8F3] text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-lg border border-[#CFD8CE] text-xs font-semibold text-[#3F5247] hover:bg-[#FAF8F3]"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold hover:bg-[#1C5B3E]"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </form>

          {/* Listings Grid */}
          {loading ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-xl bg-white border border-[#DCE3D8] animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 p-6 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]">
              {error}
            </div>
          ) : listings.length === 0 ? (
            <div className="mt-8 p-10 rounded-xl bg-white border border-[#DCE3D8] text-center">
              <h2 className="text-lg font-bold text-[#112118]">No matching crop listings found</h2>
              <p className="mt-1.5 text-sm text-[#4E6155]">
                Try clearing one of the district or price filters, or list a new harvest.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold"
              >
                Show All Listings
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {listings.map((item) => (
                <CropCard
                  key={item.id}
                  listing={item}
                  onSelect={(id) => onNavigate(`/marketplace/${id}`)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {requirements.map((req) => (
            <article
              key={req.id}
              className="bg-white border border-[#DCE3D8] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-[#4E6155] flex flex-wrap items-center gap-1.5">
                  <span>{req.district}, Bihar</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {req.pickupPreference === 'farm_pickup'
                      ? 'Farm-Gate Pickup'
                      : req.pickupPreference === 'mandi_delivery'
                        ? 'Mandi Delivery'
                        : 'Pickup or Delivery'}
                  </span>
                  {req.isSampleData && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7C5A10]">Sample Demo Buyer</span>
                    </>
                  )}
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-[#112118]">{req.organization}</h2>
                <p className="text-sm text-[#4E6155]">Buyer Contact: {req.buyerName}</p>
                <p className="mt-3 text-sm text-[#3F5247] leading-relaxed">{req.notes}</p>
                <p className="mt-2 text-xs text-[#4E6155]">
                  Quality Preference: {req.qualityPreference}
                </p>
              </div>

              <div className="pt-4 border-t border-[#EEF2EC] flex items-center justify-between gap-4">
                <div>
                  <span className="block text-xs text-[#4E6155]">Buying Crop</span>
                  <span className="text-base font-bold text-[#112118]">
                    {req.cropName} ({req.requiredQuantityQuintals} qtl)
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-xs text-[#4E6155]">Target Offer</span>
                  <span className="text-lg font-mono tabular-nums font-bold text-[#14452F]">
                    ₹{req.offeredPricePerQuintal.toLocaleString('en-IN')}/qtl
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
