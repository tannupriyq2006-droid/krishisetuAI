import { CheckCircle2, LogOut, Phone, PlusCircle, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import type { BuyerOffer, BuyerRequirement, CropCategory, PublicUserProfile } from '../types.ts';

interface BuyerDashboardPageProps {
  user: PublicUserProfile | null;
  districts: string[];
  popularCrops: string[];
  onLogout: () => void;
  onNavigate: (path: string) => void;
}

export function BuyerDashboardPage({
  user,
  districts,
  popularCrops,
  onLogout,
  onNavigate,
}: BuyerDashboardPageProps) {
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // New buyer requirement form
  const [cropName, setCropName] = useState('Wheat');
  const [category, setCategory] = useState<CropCategory>('Cereals');
  const [requiredQty, setRequiredQty] = useState('50');
  const [offeredPrice, setOfferedPrice] = useState('2540');
  const [district, setDistrict] = useState(user?.district || 'Patna');
  const [pickupPref, setPickupPref] = useState<'farm_pickup' | 'mandi_delivery' | 'either'>('farm_pickup');
  const [qualityPref, setQualityPref] = useState('Clean FAQ grade, below 12% moisture');
  const [notes, setNotes] = useState('');
  const [savingReq, setSavingReq] = useState(false);

  const loadBuyerData = async () => {
    if (!user || user.role !== 'buyer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [offersRes, reqRes] = await Promise.all([
        api.getOffers(),
        api.getBuyerRequirements(),
      ]);
      setOffers(offersRes.offers);
      setRequirements(reqRes.requirements.filter((r) => r.buyerId === user.id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load buyer workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuyerData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user || user.role !== 'buyer') {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#112118]">Buyer Procurement Desk</h1>
          <p className="text-sm text-[#4E6155]">
            Sign in with a Buyer account (or try our Demo Buyer account) to manage purchase offers
            and post crop procurement needs.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/auth')}
            className="px-6 py-3 rounded-lg bg-[#14452F] text-white font-semibold text-sm"
          >
            Go to Buyer Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReq(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await api.createBuyerRequirement({
        cropName,
        category,
        requiredQuantityQuintals: Number(requiredQty),
        offeredPricePerQuintal: Number(offeredPrice),
        district,
        pickupPreference: pickupPref,
        qualityPreference: qualityPref,
        notes,
      });
      setStatusMsg('Procurement demand published! Farmers can now match with you via AI Buyer Matching.');
      setNotes('');
      await loadBuyerData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish requirement.');
    } finally {
      setSavingReq(false);
    }
  };

  const handleCompleteDeal = async (offerId: string) => {
    try {
      await api.respondToOffer(offerId, { action: 'complete' });
      setStatusMsg('Purchase deal marked completed.');
      await loadBuyerData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete deal.');
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white border border-[#DCE3D8] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#2D7A4D]">Buyer Procurement Workspace</div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#112118]">
            {user.organization || user.name}
          </h1>
          <p className="text-sm text-[#4E6155] mt-0.5">
            {user.name} · {user.villageOrLocality}, {user.district}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/marketplace')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Browse Crops to Bid</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submitted Purchase Offers */}
        <section className="lg:col-span-7 bg-white border border-[#DCE3D8] rounded-xl p-6">
          <h2 className="text-xl font-bold text-[#112118]">
            My Purchase Offers ({loading ? '—' : offers.length})
          </h2>
          <p className="text-xs text-[#4E6155] mt-1">
            Farmer phone and email appear only after the farmer explicitly accepts and consents.
          </p>

          {offers.length === 0 ? (
            <div className="mt-5 p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] text-sm text-[#4E6155]">
              You have not sent any purchase offers yet. Browse the{' '}
              <button
                type="button"
                onClick={() => onNavigate('/marketplace')}
                className="text-[#14452F] font-semibold underline"
              >
                Marketplace
              </button>{' '}
              to make an offer.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {offers.map((o) => (
                <article
                  key={o.id}
                  className="p-4 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#4E6155]">
                        Farmer: {o.farmerName} ·{' '}
                        <span className="font-semibold capitalize text-[#14452F]">{o.status}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#112118]">
                        {o.cropName} — {o.requiredQuantityQuintals} quintals
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums font-bold text-[#14452F]">
                      ₹{o.offeredPricePerQuintal.toLocaleString('en-IN')}/qtl
                    </div>
                  </div>

                  <p className="text-xs text-[#3F5247]">“{o.message}”</p>

                  {o.farmerContactConsent && o.consentedPhone && (
                    <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Phone className="w-3.5 h-3.5" />
                        <span>
                          Consented Contact: {o.consentedPhone} ({o.consentedEmail})
                        </span>
                      </span>
                      {o.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => handleCompleteDeal(o.id)}
                          className="px-3 py-1.5 rounded bg-[#14452F] text-white font-semibold"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Post Buyer Procurement Requirement */}
        <section className="lg:col-span-5 bg-white border border-[#DCE3D8] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-[#14452F]" />
            <h2 className="text-xl font-bold text-[#112118]">Post Crop Buying Need</h2>
          </div>
          <p className="text-xs text-[#4E6155]">
            Active buying requirements appear in farmers&apos; Gemini AI Buyer Matching results.
          </p>

          <form onSubmit={handleCreateRequirement} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="req-crop" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Crop
                </label>
                <select
                  id="req-crop"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  {popularCrops.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="req-cat" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Category
                </label>
                <select
                  id="req-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CropCategory)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  <option value="Cereals">Cereals</option>
                  <option value="Pulses">Pulses</option>
                  <option value="Oilseeds">Oilseeds</option>
                  <option value="Vegetables">Vegetables</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="req-qty" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Qty Needed (qtl)
                </label>
                <input
                  id="req-qty"
                  type="number"
                  min="1"
                  required
                  value={requiredQty}
                  onChange={(e) => setRequiredQty(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                />
              </div>
              <div>
                <label htmlFor="req-rate" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Offer Rate (₹/qtl)
                </label>
                <input
                  id="req-rate"
                  type="number"
                  min="100"
                  required
                  value={offeredPrice}
                  onChange={(e) => setOfferedPrice(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="req-dist" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Hub District
                </label>
                <select
                  id="req-dist"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="req-pickup" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Logistics
                </label>
                <select
                  id="req-pickup"
                  value={pickupPref}
                  onChange={(e) =>
                    setPickupPref(e.target.value as 'farm_pickup' | 'mandi_delivery' | 'either')
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  <option value="farm_pickup">Farm-Gate Pickup</option>
                  <option value="mandi_delivery">Hub Delivery</option>
                  <option value="either">Either</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="req-qual" className="block text-xs font-semibold text-[#3F5247] mb-1">
                Quality Spec
              </label>
              <input
                id="req-qual"
                type="text"
                value={qualityPref}
                onChange={(e) => setQualityPref(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
              />
            </div>

            <div>
              <label htmlFor="req-notes" className="block text-xs font-semibold text-[#3F5247] mb-1">
                Payment &amp; Pickup Notes
              </label>
              <textarea
                id="req-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Digital payment on weighbridge slip within 24 hours"
                className="w-full p-3 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingReq}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white text-sm font-semibold"
            >
              {savingReq ? 'Publishing...' : 'Publish Buying Requirement'}
            </button>
          </form>

          {requirements.length > 0 && (
            <div className="pt-4 border-t border-[#EEF2EC] space-y-2">
              <div className="text-xs font-semibold text-[#4E6155]">Your Active Requirements</div>
              {requirements.map((r) => (
                <div key={r.id} className="text-xs p-2.5 rounded bg-[#FAF8F3] border border-[#E2E6DC]">
                  <strong>{r.cropName}</strong> · {r.requiredQuantityQuintals} qtl at ₹
                  {r.offeredPricePerQuintal}/qtl ({r.district})
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
