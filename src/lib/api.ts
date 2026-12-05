import type {
  BuyerMatchRecommendation,
  BuyerOffer,
  BuyerRequirement,
  CropListing,
  CropQualityResponse,
  ListingReport,
  MandiReferencePrice,
  PublicUserProfile,
  StorageAdviceResponse,
  VoiceSaathiResponse,
} from '../types.ts';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }
  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = { error: text || `Request failed with status ${response.status}` };
  }
  if (!response.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`,
    );
  }
  return data as T;
}

export const api = {
  getMeta: () =>
    apiFetch<{ districts: string[]; categories: string[]; popularCrops: string[] }>('/api/meta'),

  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'farmer' | 'buyer';
    district: string;
    villageOrLocality: string;
    organization?: string;
  }) =>
    apiFetch<{ token: string; user: PublicUserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: PublicUserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: (role: 'farmer' | 'buyer') =>
    apiFetch<{ token: string; user: PublicUserProfile }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  getMe: () => apiFetch<{ user: PublicUserProfile }>('/api/auth/me'),

  updateProfile: (payload: {
    name: string;
    phone: string;
    district: string;
    villageOrLocality: string;
  }) =>
    apiFetch<{ user: PublicUserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAdminStatus: () =>
    apiFetch<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }>('/api/admin/status'),

  claimAdmin: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: PublicUserProfile }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (password: string) =>
    apiFetch<{ token: string; user: PublicUserProfile }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  getListings: (filters?: {
    q?: string;
    crop?: string;
    district?: string;
    minQty?: string;
    maxPrice?: string;
    harvestAfter?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.crop && filters.crop !== 'all') params.set('crop', filters.crop);
    if (filters?.district && filters.district !== 'all') params.set('district', filters.district);
    if (filters?.minQty) params.set('minQty', filters.minQty);
    if (filters?.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters?.harvestAfter) params.set('harvestAfter', filters.harvestAfter);
    const qs = params.toString();
    return apiFetch<{ listings: CropListing[] }>(`/api/listings${qs ? `?${qs}` : ''}`);
  },

  getMyListings: () => apiFetch<{ listings: CropListing[] }>('/api/listings/mine'),

  getListingById: (id: string) => apiFetch<{ listing: CropListing }>(`/api/listings/${id}`),

  createListing: (payload: Record<string, unknown>) =>
    apiFetch<{ listing: CropListing }>('/api/listings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateListing: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ listing: CropListing }>(`/api/listings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteListing: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/listings/${id}`, {
      method: 'DELETE',
    }),

  uploadCropImage: (imageBase64: string, mimeType: string) =>
    apiFetch<{ url: string }>('/api/uploads/crop-image', {
      method: 'POST',
      body: JSON.stringify({ imageBase64, mimeType }),
    }),

  getBuyerRequirements: () =>
    apiFetch<{ requirements: BuyerRequirement[] }>('/api/buyers/requirements'),

  createBuyerRequirement: (payload: Record<string, unknown>) =>
    apiFetch<{ requirement: BuyerRequirement }>('/api/buyers/requirements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOffers: () => apiFetch<{ offers: BuyerOffer[] }>('/api/offers'),

  submitOffer: (payload: {
    listingId: string;
    offeredPricePerQuintal: number;
    requiredQuantityQuintals: number;
    deliveryPreference: 'farm_pickup' | 'farmer_delivery';
    otherExpenses?: number;
    message: string;
  }) =>
    apiFetch<{ offer: BuyerOffer }>('/api/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  respondToOffer: (
    offerId: string,
    payload: { action: 'accept' | 'reject' | 'complete' | 'grant_consent'; shareContactConsent?: boolean },
  ) =>
    apiFetch<{ offer: BuyerOffer }>(`/api/offers/${offerId}/respond`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reportListing: (listingId: string, reason: string) =>
    apiFetch<{ report: ListingReport }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ listingId, reason }),
    }),

  getMandiPrices: () => apiFetch<{ mandiPrices: MandiReferencePrice[] }>('/api/mandi-prices'),

  matchBuyers: (listingId: string) =>
    apiFetch<{ listing: CropListing; matches: BuyerMatchRecommendation[] }>('/api/ai/match-buyers', {
      method: 'POST',
      body: JSON.stringify({ listingId }),
    }),

  voiceSaathi: (payload: {
    transcript: string;
    language: 'hi-IN' | 'en-IN' | 'bho';
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
  }) =>
    apiFetch<VoiceSaathiResponse>('/api/ai/voice-saathi', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getStorageAdvice: (payload: {
    cropName: string;
    district: string;
    quantityQuintals: number;
    currentFacility: string;
  }) =>
    apiFetch<StorageAdviceResponse>('/api/ai/storage-advisor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  analyzeCropQuality: (payload: { cropName: string; imageBase64: string; mimeType: string }) =>
    apiFetch<CropQualityResponse>('/api/ai/crop-quality', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminOverview: () =>
    apiFetch<{
      users: PublicUserProfile[];
      listings: CropListing[];
      offers: BuyerOffer[];
      reports: ListingReport[];
      buyerRequirements: BuyerRequirement[];
    }>('/api/admin/overview'),

  toggleSuspendUser: (userId: string) =>
    apiFetch<{ user: PublicUserProfile }>(`/api/admin/users/${userId}/toggle-suspend`, {
      method: 'PATCH',
    }),

  resolveReport: (reportId: string, status: 'resolved' | 'dismissed', removeListing: boolean) =>
    apiFetch<{ report: ListingReport }>(`/api/admin/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, removeListing }),
    }),
};
