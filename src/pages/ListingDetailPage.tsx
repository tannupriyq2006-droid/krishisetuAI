import { ArrowLeft, CheckCircle2, Flag, ShieldAlert, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { CropImage } from '../components/CropImage.tsx';
import { api } from '../lib/api.ts';
import type { CropListing, PublicUserProfile } from '../types.ts';

interface ListingDetailPageProps {
  listingId: string;
  user: PublicUserProfile | null;
  onNavigate: (path: string) => void;
}

export function ListingDetailPage({ listingId, user, onNavigate }: ListingDetailPageProps) {
  const [listing, setListing] = useState<CropListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Buyer offer form
  const [offeredPrice, setOfferedPrice] = useState('');
  const [requiredQty, setRequiredQty] = useState('');
  const [deliveryPref, setDeliveryPref] = useState<'farm_pickup' | 'farmer_delivery'>('farm_pickup');
  const [otherExpenses, setOtherExpenses] = useState('0');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState('');
  const [offerError, setOfferError] = useState('');

  // Report modal/inline
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getListingById(listingId)
      .then((res) => {
        setListing(res.listing);
        setOfferedPrice(String(res.listing.expectedPricePerQuintal));
        setRequiredQty(String(res.listing.quantityQuintals));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load listing.'))
      .finally(() => setLoading(false));
  }, [listingId]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setSubmitting(true);
    setOfferError('');
    setOfferSuccess('');
    try {
      await api.submitOffer({
        listingId: listing.id,
        offeredPricePerQuintal: Number(offeredPrice),
        requiredQuantityQuintals: Number(requiredQty),
        deliveryPreference: deliveryPref,
        otherExpenses: Number(otherExpenses) || 0,
        message,
      });
      setOfferSuccess(
        'Your purchase offer has been sent to the farmer! Track status and contact consent inside your Buyer Desk.',
      );
      setMessage('');
    } catch (err) {
      setOfferError(err instanceof Error ? err.message : 'Failed to submit offer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing || !reportReason.trim()) return;
    try {
      await api.reportListing(listing.id, reportReason);
      setReportDone(true);
      setReportOpen(false);
    } catch (err) {
      setOfferError(err instanceof Error ? err.message : 'Please sign in to report a listing.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 rounded-xl bg-white border border-[#DCE3D8] animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <div className="p-8 rounded-xl bg-white border border-[#DCE3D8]">
          <h1 className="text-xl font-bold text-[#112118]">Listing Unavailable</h1>
          <p className="mt-2 text-sm text-[#4E6155]">{error || 'Crop listing could not be found.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/marketplace')}
            className="mt-4 px-5 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold"
          >
            Back to Marketplace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
      <Breadcrumbs
        items={[
          { label: 'Marketplace', path: '/marketplace' },
          { label: `${listing.cropName} · ${listing.district}` },
        ]}
        onNavigate={onNavigate}
      />

      <button
        type="button"
        onClick={() => onNavigate('/marketplace')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14452F] hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to all crop listings</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Crop Photos & Full Specifications */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE3D8] rounded-xl overflow-hidden">
            <div className="aspect-[4/3] bg-[#EEF3EC]">
              <CropImage
                src={listing.imageUrls[0]}
                alt={`${listing.cropName} in ${listing.villageOrLocality}, ${listing.district}`}
                cropName={listing.cropName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6">
              <div className="text-xs font-medium text-[#4E6155] flex flex-wrap items-center gap-2">
                <span>{listing.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {listing.villageOrLocality}, {listing.district}, {listing.state}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#2D7A4D] font-semibold capitalize">{listing.status}</span>
                {listing.isSampleData && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#7C5A10]">Sample Demonstration Data</span>
                  </>
                )}
              </div>

              <h1 className="mt-2 text-3xl font-bold text-[#112118]">
                {listing.cropName} — {listing.quantityQuintals} Quintals
              </h1>

              <p className="mt-4 text-base text-[#3F5247] leading-relaxed">{listing.description}</p>

              <dl className="mt-6 pt-6 border-t border-[#EEF2EC] grid grid-cols-2 sm:grid-cols-3 gap-5 text-sm">
                <div>
                  <dt className="text-xs text-[#4E6155]">Farmer</dt>
                  <dd className="font-semibold text-[#112118] mt-0.5">{listing.farmerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E6155]">Expected Price</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#14452F] mt-0.5">
                    ₹{listing.expectedPricePerQuintal.toLocaleString('en-IN')}/qtl
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E6155]">Harvest Date</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#112118] mt-0.5">
                    {listing.harvestDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E6155]">Quality / Grade</dt>
                  <dd className="font-semibold text-[#112118] mt-0.5">{listing.qualityGrade}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E6155]">Storage Availability</dt>
                  <dd className="font-semibold text-[#112118] mt-0.5">
                    {listing.storageAvailable
                      ? listing.storageDetails || 'Storage available'
                      : 'Immediate sale preferred'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4E6155]">Contact Privacy</dt>
                  <dd className="text-xs text-[#3F5247] mt-0.5">
                    {listing.farmerPhoneMasked || 'Protected'} (Shared only on farmer consent)
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Report button */}
          <div className="flex items-center justify-between text-xs text-[#4E6155]">
            <span>Listing ID: {listing.id}</span>
            {reportDone ? (
              <span className="text-[#2D7A4D] font-medium">
                Report recorded for moderation review.
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setReportOpen((p) => !p)}
                className="inline-flex items-center gap-1.5 hover:text-[#991B1B]"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report suspicious listing</span>
              </button>
            )}
          </div>

          {reportOpen && (
            <form
              onSubmit={handleReport}
              className="p-4 rounded-xl bg-white border border-[#DCE3D8] space-y-3"
            >
              <label htmlFor="report-reason" className="block text-sm font-semibold text-[#112118]">
                Reason for reporting
              </label>
              <textarea
                id="report-reason"
                rows={2}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe misleading quantity, duplicate post, or pricing concern..."
                className="w-full p-3 rounded-lg border border-[#CFD8CE] text-sm"
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#CFD8CE] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-semibold"
                >
                  Submit Report
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Contiguous Purchase Offer Module */}
        <div className="lg:col-span-5 bg-white border border-[#DCE3D8] rounded-xl p-6 sticky top-24">
          <h2 className="text-xl font-bold text-[#112118]">Submit Purchase Offer</h2>
          <p className="mt-1 text-sm text-[#4E6155]">
            Your offer goes directly to {listing.farmerName}. Contact details are shared only if the
            farmer accepts and consents.
          </p>

          {listing.status === 'sold' ? (
            <div className="mt-5 p-4 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8] text-sm text-[#3F5247]">
              This harvest has already been marked as sold by the farmer.
            </div>
          ) : !user ? (
            <div className="mt-5 p-5 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8] space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-[#112118]">
                <ShieldAlert className="w-5 h-5 text-[#14452F] shrink-0 mt-0.5" />
                <span>
                  Sign in as a registered <strong>Buyer</strong> to submit a purchase offer and
                  track responses.
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/auth')}
                  className="px-4 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold"
                >
                  Sign In / Register as Buyer
                </button>
              </div>
            </div>
          ) : user.role !== 'buyer' ? (
            <div className="mt-5 p-4 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8] text-sm text-[#3F5247]">
              You are currently signed in as a <strong>{user.role}</strong>. Switch to a Buyer
              account to submit purchase offers.
            </div>
          ) : (
            <form onSubmit={handleSubmitOffer} className="mt-5 space-y-4">
              <div>
                <label htmlFor="offer-price" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Offered Price (₹ per Quintal)
                </label>
                <input
                  id="offer-price"
                  type="number"
                  min="1"
                  required
                  value={offeredPrice}
                  onChange={(e) => setOfferedPrice(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-base"
                />
              </div>

              <div>
                <label htmlFor="offer-qty" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Required Quantity (max {listing.quantityQuintals} quintals)
                </label>
                <input
                  id="offer-qty"
                  type="number"
                  min="1"
                  max={listing.quantityQuintals}
                  step="0.5"
                  required
                  value={requiredQty}
                  onChange={(e) => setRequiredQty(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-base"
                />
              </div>

              <div>
                <label htmlFor="delivery-pref" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Pickup / Delivery Preference
                </label>
                <select
                  id="delivery-pref"
                  value={deliveryPref}
                  onChange={(e) =>
                    setDeliveryPref(
                      e.target.value === 'farmer_delivery' ? 'farmer_delivery' : 'farm_pickup',
                    )
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                >
                  <option value="farm_pickup">Buyer Farm-Gate Pickup (₹0 freight to farmer)</option>
                  <option value="farmer_delivery">Farmer Delivers to Buyer Hub</option>
                </select>
              </div>

              <div>
                <label htmlFor="other-exp" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Expected Loading / Weighing Fee (₹ total, if any)
                </label>
                <input
                  id="other-exp"
                  type="number"
                  min="0"
                  value={otherExpenses}
                  onChange={(e) => setOtherExpenses(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                />
              </div>

              <div>
                <label htmlFor="offer-msg" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Message to Farmer
                </label>
                <textarea
                  id="offer-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Mention weighbridge terms, payment timeline, and pickup date..."
                  className="w-full p-3 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>

              {/* Estimated Gross Summary */}
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] border border-[#E2E6DC] flex items-center justify-between text-sm">
                <span className="text-[#4E6155] inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#2D7A4D]" />
                  <span>Estimated Gross Offer</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#14452F]">
                  ₹{((Number(offeredPrice) || 0) * (Number(requiredQty) || 0)).toLocaleString('en-IN')}
                </span>
              </div>

              {offerError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                  {offerError}
                </div>
              )}

              {offerSuccess && (
                <div className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{offerSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] disabled:opacity-60 text-white font-semibold text-base transition-colors"
              >
                {submitting ? 'Submitting Offer...' : 'Send Purchase Offer'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
