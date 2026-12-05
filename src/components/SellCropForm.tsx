import { Camera, CheckCircle2, Save, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import type { VoiceListingDraft } from './VoiceSaathiPanel.tsx';
import { api } from '../lib/api.ts';
import type { CropCategory, CropListing, CropQualityResponse, PublicUserProfile } from '../types.ts';

interface SellCropFormProps {
  user: PublicUserProfile | null;
  districts: string[];
  popularCrops: string[];
  initialDraft?: VoiceListingDraft | null;
  editingListing?: CropListing | null;
  onSuccess: (listing: CropListing) => void;
  onNavigate: (path: string) => void;
}

export function SellCropForm({
  user,
  districts,
  popularCrops,
  initialDraft,
  editingListing,
  onSuccess,
  onNavigate,
}: SellCropFormProps) {
  const [cropName, setCropName] = useState(editingListing?.cropName || initialDraft?.cropName || 'Wheat');
  const [category, setCategory] = useState<CropCategory>(
    editingListing?.category || initialDraft?.category || 'Cereals',
  );
  const [quantityQuintals, setQuantityQuintals] = useState(
    editingListing
      ? String(editingListing.quantityQuintals)
      : initialDraft?.quantityQuintals
        ? String(initialDraft.quantityQuintals)
        : '',
  );
  const [harvestDate, setHarvestDate] = useState(
    editingListing?.harvestDate || new Date().toISOString().split('T')[0],
  );
  const [stateName, setStateName] = useState(editingListing?.state || 'Bihar');
  const [district, setDistrict] = useState(
    editingListing?.district || initialDraft?.district || user?.district || 'Gaya',
  );
  const [villageOrLocality, setVillageOrLocality] = useState(
    editingListing?.villageOrLocality ||
      initialDraft?.villageOrLocality ||
      user?.villageOrLocality ||
      '',
  );
  const [expectedPrice, setExpectedPrice] = useState(
    editingListing
      ? String(editingListing.expectedPricePerQuintal)
      : initialDraft?.expectedPricePerQuintal
        ? String(initialDraft.expectedPricePerQuintal)
        : '',
  );
  const [qualityGrade, setQualityGrade] = useState(
    editingListing?.qualityGrade || initialDraft?.qualityGrade || 'Grade A · Sun-dried',
  );
  const [storageAvailable, setStorageAvailable] = useState(
    editingListing?.storageAvailable ?? initialDraft?.storageAvailable ?? true,
  );
  const [storageDetails, setStorageDetails] = useState(editingListing?.storageDetails || '');
  const [description, setDescription] = useState(
    editingListing?.description || initialDraft?.description || '',
  );

  const [imageUrls, setImageUrls] = useState<string[]>(editingListing?.imageUrls || []);
  const [localImageDataUrl, setLocalImageDataUrl] = useState<string>('');
  const [localImageMime, setLocalImageMime] = useState<string>('image/jpeg');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [qualityAnalysis, setQualityAnalysis] = useState<CropQualityResponse | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialDraft) {
      if (initialDraft.cropName) setCropName(initialDraft.cropName);
      if (initialDraft.category) setCategory(initialDraft.category);
      if (initialDraft.quantityQuintals) setQuantityQuintals(String(initialDraft.quantityQuintals));
      if (initialDraft.district) setDistrict(initialDraft.district);
      if (initialDraft.villageOrLocality) setVillageOrLocality(initialDraft.villageOrLocality);
      if (initialDraft.expectedPricePerQuintal)
        setExpectedPrice(String(initialDraft.expectedPricePerQuintal));
      if (initialDraft.qualityGrade) setQualityGrade(initialDraft.qualityGrade);
      if (typeof initialDraft.storageAvailable === 'boolean')
        setStorageAvailable(initialDraft.storageAvailable);
      if (initialDraft.description) setDescription(initialDraft.description);
    }
  }, [initialDraft]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setLocalImageDataUrl(dataUrl);
      setLocalImageMime(file.type || 'image/jpeg');

      if (user) {
        setUploadingPhoto(true);
        try {
          const uploaded = await api.uploadCropImage(dataUrl, file.type || 'image/jpeg');
          setImageUrls([uploaded.url]);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Photo upload failed.');
        } finally {
          setUploadingPhoto(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiQualityCheck = async () => {
    if (!localImageDataUrl) {
      setError('Upload a crop photograph first to run the AI Visual Quality Check.');
      return;
    }
    setAnalyzingPhoto(true);
    setError('');
    try {
      const result = await api.analyzeCropQuality({
        cropName,
        imageBase64: localImageDataUrl,
        mimeType: localImageMime,
      });
      setQualityAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Visual Inspection failed.');
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  const executeSave = async (targetStatus: 'active' | 'draft') => {
    if (!user) {
      onNavigate('/auth');
      return;
    }
    setError('');
    setSubmitting(true);
    setConfirmPublishOpen(false);
    try {
      const payload = {
        cropName,
        category,
        quantityQuintals: Number(quantityQuintals),
        harvestDate,
        state: stateName,
        district,
        villageOrLocality,
        expectedPricePerQuintal: Number(expectedPrice),
        qualityGrade,
        imageUrls,
        storageAvailable,
        storageDetails,
        description,
        status: targetStatus,
      };
      const res = editingListing
        ? await api.updateListing(editingListing.id, payload)
        : await api.createListing(payload);
      onSuccess(res.listing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save crop listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('/auth');
      return;
    }
    setConfirmPublishOpen(true);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#DCE3D8] rounded-xl p-6 space-y-5">
      <div className="pb-4 border-b border-[#EEF2EC]">
        <h2 className="text-xl font-bold text-[#112118]">
          {editingListing ? `Edit Listing: ${editingListing.cropName}` : 'Sell Your Crop'}
        </h2>
        <p className="text-sm text-[#4E6155] mt-1">
          Enter your harvest details carefully. Buyers use quantity, location, and grade to send accurate offers.
        </p>
      </div>

      {!user && (
        <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-sm text-[#112118]">
            Please sign in as a Farmer (or try the Demo Farmer account) to publish listings.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('/auth')}
            className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sign In / Register
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="crop-name" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Crop Name *
          </label>
          <select
            id="crop-name"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          >
            {popularCrops.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="crop-category" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Crop Category *
          </label>
          <select
            id="crop-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as CropCategory)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          >
            <option value="Cereals">Cereals (Rice, Wheat, Maize)</option>
            <option value="Pulses">Pulses (Masoor, Moong, Gram)</option>
            <option value="Oilseeds">Oilseeds (Mustard, Linseed)</option>
            <option value="Vegetables">Vegetables (Potato, Onion)</option>
            <option value="Cash Crops">Cash Crops</option>
          </select>
        </div>

        <div>
          <label htmlFor="crop-qty" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Quantity Available (Quintals) *
          </label>
          <input
            id="crop-qty"
            type="number"
            min="0.5"
            step="0.5"
            required
            value={quantityQuintals}
            onChange={(e) => setQuantityQuintals(e.target.value)}
            placeholder="e.g., 50"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
          />
        </div>

        <div>
          <label htmlFor="crop-price" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Expected Selling Price (₹ / Quintal) *
          </label>
          <input
            id="crop-price"
            type="number"
            min="100"
            required
            value={expectedPrice}
            onChange={(e) => setExpectedPrice(e.target.value)}
            placeholder="e.g., 2480"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
          />
        </div>

        <div>
          <label htmlFor="harvest-date" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Harvest Date *
          </label>
          <input
            id="harvest-date"
            type="date"
            required
            value={harvestDate}
            onChange={(e) => setHarvestDate(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          />
        </div>

        <div>
          <label htmlFor="crop-grade" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Crop Quality &amp; Grade (if known)
          </label>
          <input
            id="crop-grade"
            type="text"
            value={qualityGrade}
            onChange={(e) => setQualityGrade(e.target.value)}
            placeholder="e.g., Grade A · 12% moisture"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          />
        </div>

        <div>
          <label htmlFor="crop-state" className="block text-xs font-semibold text-[#3F5247] mb-1">
            State *
          </label>
          <input
            id="crop-state"
            type="text"
            required
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          />
        </div>

        <div>
          <label htmlFor="crop-district" className="block text-xs font-semibold text-[#3F5247] mb-1">
            District (Bihar) *
          </label>
          <select
            id="crop-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          >
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="crop-village" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Village or Locality *
          </label>
          <input
            id="crop-village"
            type="text"
            required
            value={villageOrLocality}
            onChange={(e) => setVillageOrLocality(e.target.value)}
            placeholder="e.g., Cherki, Bodh Gaya"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          />
        </div>
      </div>

      {/* Crop Photograph Upload + AI Vision Inspection */}
      <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#112118]">
              Crop Photograph &amp; AI Visual Check
            </div>
            <p className="text-xs text-[#4E6155]">
              Upload a clear daylight photograph of your grain/produce (JPEG, PNG, WebP up to 5 MB).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#CFD8CE] hover:bg-[#EEF3EC] text-xs font-semibold text-[#14452F] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>

            {localImageDataUrl && (
              <button
                type="button"
                disabled={analyzingPhoto}
                onClick={handleRunAiQualityCheck}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2D7A4D] hover:bg-[#23633D] disabled:opacity-60 text-white text-xs font-semibold"
              >
                <Camera className="w-4 h-4" />
                <span>{analyzingPhoto ? 'Inspecting...' : 'AI Quality Check'}</span>
              </button>
            )}
          </div>
        </div>

        {(localImageDataUrl || imageUrls[0]) && (
          <div className="flex items-center gap-4">
            <img
              src={localImageDataUrl || imageUrls[0]}
              alt="Uploaded crop sample preview"
              referrerPolicy="no-referrer"
              className="w-24 h-20 object-cover rounded-lg border border-[#DCE3D8]"
            />
            <span className="text-xs text-[#2D7A4D] font-medium">
              Photo ready for listing{imageUrls[0] ? ' (saved to server)' : ''}.
            </span>
          </div>
        )}

        {qualityAnalysis && (
          <div className="p-4 rounded-lg bg-white border border-[#DCE3D8] space-y-2 text-xs">
            <div className="font-bold text-[#14452F] text-sm">
              AI Visual Inspection Summary ({qualityAnalysis.cropName})
            </div>
            <div>
              <strong>Visible Observations:</strong> {qualityAnalysis.visibleObservations.join(' · ')}
            </div>
            <div>
              <strong>Possible Damage:</strong> {qualityAnalysis.possibleDamageOrDefects.join(' · ')}
            </div>
            <div>
              <strong>Moisture / Discoloration:</strong>{' '}
              {qualityAnalysis.moistureOrDiscolorationConcerns.join(' · ')}
            </div>
            <div>
              <strong>Inspection Next Steps:</strong>{' '}
              {qualityAnalysis.recommendationsForInspection.join(' · ')}
            </div>
            <p className="text-[#7C5A10] font-medium pt-1">{qualityAnalysis.advisoryDisclaimer}</p>
          </div>
        )}
      </div>

      {/* Storage & Description */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8]">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-[#112118] cursor-pointer">
            <input
              type="checkbox"
              checked={storageAvailable}
              onChange={(e) => setStorageAvailable(e.target.checked)}
              className="w-4 h-4 accent-[#14452F]"
            />
            <span>Safe storage available while waiting for best offer</span>
          </label>
          {storageAvailable && (
            <input
              type="text"
              value={storageDetails}
              onChange={(e) => setStorageDetails(e.target.value)}
              placeholder="e.g., Covered brick room on wooden pallets"
              className="mt-3 w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-white text-xs"
            />
          )}
        </div>

        <div>
          <label htmlFor="crop-desc" className="block text-xs font-semibold text-[#3F5247] mb-1">
            Additional Description
          </label>
          <textarea
            id="crop-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mention variety, cleaning, moisture condition, or pickup access..."
            className="w-full p-3 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={submitting || !user || user.role !== 'farmer'}
          onClick={() => executeSave('draft')}
          className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] hover:bg-[#EEF3EC] disabled:opacity-50 text-[#14452F] font-semibold text-sm transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>Save as Draft</span>
        </button>

        <button
          type="submit"
          disabled={submitting || !user || user.role !== 'farmer'}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] disabled:opacity-50 text-white font-semibold text-base transition-colors"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>
            {submitting
              ? 'Saving...'
              : editingListing
                ? 'Review & Save Changes'
                : 'Review & Publish Crop'}
          </span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmPublishOpen}
        title={editingListing ? 'Save Listing Updates?' : 'Publish Crop to Marketplace?'}
        description={`Confirm publishing ${quantityQuintals || 0} quintals of ${cropName} in ${district}, Bihar at ₹${expectedPrice || 0}/quintal. Buyers will be able to submit purchase offers.`}
        confirmLabel={editingListing ? 'Save & Publish' : 'Confirm & Publish'}
        onConfirm={() => executeSave('active')}
        onCancel={() => setConfirmPublishOpen(false)}
      />
    </form>
  );
}
