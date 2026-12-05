export type UserRole = 'farmer' | 'buyer' | 'admin';

export type CropCategory =
  | 'Cereals'
  | 'Pulses'
  | 'Oilseeds'
  | 'Vegetables'
  | 'Cash Crops';

export type ListingStatus = 'active' | 'negotiating' | 'sold' | 'draft' | 'removed';

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  district: string;
  villageOrLocality: string;
  organization?: string;
  passwordHash: string;
  passwordSalt: string;
  isDemo?: boolean;
  suspended?: boolean;
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  role: UserRole;
  district: string;
  villageOrLocality: string;
  organization?: string;
  isDemo?: boolean;
  suspended?: boolean;
  createdAt: string;
}

export interface CropListing {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerPhoneMasked?: string;
  cropName: string;
  category: CropCategory;
  quantityQuintals: number;
  harvestDate: string;
  state: string;
  district: string;
  villageOrLocality: string;
  expectedPricePerQuintal: number;
  qualityGrade: string;
  imageUrls: string[];
  storageAvailable: boolean;
  storageDetails?: string;
  description: string;
  status: ListingStatus;
  isSampleData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerRequirement {
  id: string;
  buyerId: string;
  buyerName: string;
  organization: string;
  cropName: string;
  category: CropCategory;
  requiredQuantityQuintals: number;
  offeredPricePerQuintal: number;
  district: string;
  pickupPreference: 'farm_pickup' | 'mandi_delivery' | 'either';
  qualityPreference: string;
  notes: string;
  verifiedBusiness: boolean;
  isSampleData?: boolean;
  createdAt: string;
}

export interface BuyerOffer {
  id: string;
  listingId: string;
  cropName: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  buyerOrganization?: string;
  buyerDistrict: string;
  offeredPricePerQuintal: number;
  requiredQuantityQuintals: number;
  deliveryPreference: 'farm_pickup' | 'farmer_delivery';
  estimatedTransportCost: number;
  otherExpenses: number;
  message: string;
  status: OfferStatus;
  farmerContactConsent: boolean;
  consentedPhone?: string;
  consentedEmail?: string;
  buyerConsentedPhone?: string;
  isSampleData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  cropName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface MandiReferencePrice {
  id: string;
  cropName: string;
  variety: string;
  mandiName: string;
  district: string;
  minPricePerQuintal: number;
  maxPricePerQuintal: number;
  modalPricePerQuintal: number;
  sourceLabel: string;
  reportedDate: string;
  isSampleData: boolean;
}

export interface BuyerMatchRecommendation {
  buyerRequirementId: string;
  buyerId: string;
  buyerName: string;
  organization: string;
  buyerDistrict: string;
  offeredPricePerQuintal: number;
  requestedQuantityQuintals: number;
  matchedQuantityQuintals: number;
  estimatedDistanceKm: number;
  estimatedTransportExpense: number;
  grossValue: number;
  estimatedNetEarnings: number;
  pickupPreference: string;
  matchScore: number;
  explanation: string;
}

export interface VoiceSaathiResponse {
  intent:
    | 'create_listing'
    | 'find_buyers'
    | 'compare_prices'
    | 'general_advice'
    | 'clarify';
  spokenReply: string;
  language: 'hi-IN' | 'en-IN' | 'bho';
  extractedListing?: {
    cropName?: string;
    category?: CropCategory;
    quantityQuintals?: number;
    district?: string;
    villageOrLocality?: string;
    expectedPricePerQuintal?: number;
    qualityGrade?: string;
    storageAvailable?: boolean;
    description?: string;
  };
  missingFields: string[];
  requiresConfirmation: boolean;
  matchedBuyersSummary?: Array<{
    buyerName: string;
    organization: string;
    district: string;
    offeredPricePerQuintal: number;
    requiredQuantityQuintals: number;
  }>;
  bestOfferSummary?: {
    buyerName: string;
    offeredPricePerQuintal: number;
    estimatedNetEarnings: number;
    grossValue: number;
    transportCost: number;
  };
}

export interface StorageAdviceResponse {
  cropName: string;
  optimalMoisturePercent: string;
  optimalTemperatureRange: string;
  recommendedStructures: string[];
  moisturePreventionSteps: string[];
  pestPreventionSteps: string[];
  lossReductionSummary: string;
  biharSeasonalNotes: string;
}

export interface CropQualityResponse {
  cropName: string;
  visibleObservations: string[];
  possibleDamageOrDefects: string[];
  moistureOrDiscolorationConcerns: string[];
  recommendationsForInspection: string[];
  advisoryDisclaimer: string;
}
