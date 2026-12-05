import { useEffect, useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { SellCropForm } from '../components/SellCropForm.tsx';
import { VoiceSaathiPanel, type VoiceListingDraft } from '../components/VoiceSaathiPanel.tsx';
import type { CropListing, PublicUserProfile } from '../types.ts';

interface SellCropsPublicPageProps {
  user: PublicUserProfile | null;
  districts: string[];
  popularCrops: string[];
  onNavigate: (path: string) => void;
  onListingCreated: (listing: CropListing) => void;
}

export function SellCropsPublicPage({
  user,
  districts,
  popularCrops,
  onNavigate,
  onListingCreated,
}: SellCropsPublicPageProps) {
  const [voiceDraft, setVoiceDraft] = useState<VoiceListingDraft | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('krishisetu_voice_draft');
    if (raw) {
      try {
        setVoiceDraft(JSON.parse(raw) as VoiceListingDraft);
      } catch {
        // ignore invalid json
      }
      sessionStorage.removeItem('krishisetu_voice_draft');
    }
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <Breadcrumbs items={[{ label: 'Sell Your Crop' }]} onNavigate={onNavigate} />
        <h1 className="text-3xl sm:text-4xl font-bold text-[#112118]">
          Sell Your Crop Directly in Bihar
        </h1>
        <p className="mt-2 text-base text-[#4E6155] max-w-2xl">
          Speak to Voice Saathi in Hindi, Bhojpuri, or English to fill out your harvest details, or
          complete the form below and review before publishing.
        </p>
      </div>

      <VoiceSaathiPanel
        compact
        onNavigate={onNavigate}
        onApplyListingDraft={(draft) => setVoiceDraft(draft)}
      />

      <SellCropForm
        user={user}
        districts={districts}
        popularCrops={popularCrops}
        initialDraft={voiceDraft}
        onNavigate={onNavigate}
        onSuccess={(listing) => {
          onListingCreated(listing);
          onNavigate('/dashboard');
        }}
      />
    </div>
  );
}
