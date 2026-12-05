import { GoogleGenAI, Type } from '@google/genai';
import type {
  BuyerMatchRecommendation,
  BuyerOffer,
  BuyerRequirement,
  CropListing,
  CropQualityResponse,
  StorageAdviceResponse,
  VoiceSaathiResponse,
} from '../src/types.ts';
import { estimateDistanceKm, estimateTransportCost } from './store.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function matchBuyersWithGemini(
  listing: CropListing,
  buyerRequirements: BuyerRequirement[],
): Promise<BuyerMatchRecommendation[]> {
  const relevantBuyers = buyerRequirements.filter(
    (req) =>
      req.cropName.toLowerCase() === listing.cropName.toLowerCase() ||
      req.category.toLowerCase() === listing.category.toLowerCase(),
  );

  if (relevantBuyers.length === 0) {
    return [];
  }

  const enrichedCandidates = relevantBuyers.map((req) => {
    const distanceKm = estimateDistanceKm(listing.district, req.district);
    const matchedQty = Math.min(listing.quantityQuintals, req.requiredQuantityQuintals);
    const transportCost =
      req.pickupPreference === 'farm_pickup'
        ? 0
        : estimateTransportCost(distanceKm, matchedQty);
    const grossValue = Math.round(matchedQty * req.offeredPricePerQuintal);
    const estimatedNetEarnings = grossValue - transportCost;
    return {
      buyerRequirementId: req.id,
      buyerId: req.buyerId,
      buyerName: req.buyerName,
      organization: req.organization,
      buyerDistrict: req.district,
      offeredPricePerQuintal: req.offeredPricePerQuintal,
      requestedQuantityQuintals: req.requiredQuantityQuintals,
      matchedQuantityQuintals: matchedQty,
      estimatedDistanceKm: distanceKm,
      estimatedTransportExpense: transportCost,
      grossValue,
      estimatedNetEarnings,
      pickupPreference: req.pickupPreference,
      qualityPreference: req.qualityPreference,
      notes: req.notes,
    };
  });

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this Bihar farmer's crop listing and rank ONLY the real registered buyer candidates provided below.
Do NOT invent any new buyers or alter numeric values.

Farmer Listing:
- Crop: ${listing.cropName} (${listing.category})
- Quantity: ${listing.quantityQuintals} quintals
- Location: ${listing.villageOrLocality}, ${listing.district}, Bihar
- Expected Price: ₹${listing.expectedPricePerQuintal}/quintal
- Quality: ${listing.qualityGrade}

Registered Buyer Candidates (JSON):
${JSON.stringify(enrichedCandidates, null, 2)}

For each candidate, assign a matchScore (1 to 100) based on net earnings, crop fit, quantity coverage, and pickup convenience, and write a clear 1-2 sentence explanation for the farmer.`,
    config: {
      systemInstruction:
        'You are an agricultural marketplace matching analyst for Bihar farmers. Rank only the actual buyers provided in the input JSON. Never fabricate buyers or numbers.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            buyerRequirementId: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['buyerRequirementId', 'matchScore', 'explanation'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text || '[]').trim()) as Array<{
    buyerRequirementId: string;
    matchScore: number;
    explanation: string;
  }>;

  const scoreMap = new Map(parsed.map((item) => [item.buyerRequirementId, item]));

  return enrichedCandidates
    .map((candidate) => {
      const aiInsight = scoreMap.get(candidate.buyerRequirementId);
      return {
        buyerRequirementId: candidate.buyerRequirementId,
        buyerId: candidate.buyerId,
        buyerName: candidate.buyerName,
        organization: candidate.organization,
        buyerDistrict: candidate.buyerDistrict,
        offeredPricePerQuintal: candidate.offeredPricePerQuintal,
        requestedQuantityQuintals: candidate.requestedQuantityQuintals,
        matchedQuantityQuintals: candidate.matchedQuantityQuintals,
        estimatedDistanceKm: candidate.estimatedDistanceKm,
        estimatedTransportExpense: candidate.estimatedTransportExpense,
        grossValue: candidate.grossValue,
        estimatedNetEarnings: candidate.estimatedNetEarnings,
        pickupPreference: candidate.pickupPreference,
        matchScore: aiInsight?.matchScore ?? 75,
        explanation:
          aiInsight?.explanation ||
          `Matches ${candidate.matchedQuantityQuintals} quintals at ₹${candidate.offeredPricePerQuintal}/qtl from ${candidate.buyerDistrict}.`,
      };
    })
    .sort((a, b) => b.estimatedNetEarnings - a.estimatedNetEarnings);
}

export async function runVoiceSaathiWithGemini(params: {
  transcript: string;
  language: 'hi-IN' | 'en-IN' | 'bho';
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  activeListings: CropListing[];
  buyerRequirements: BuyerRequirement[];
  farmerOffers: BuyerOffer[];
}): Promise<VoiceSaathiResponse> {
  const ai = getGeminiClient();

  const buyerSummary = params.buyerRequirements.slice(0, 12).map((b) => ({
    buyerName: b.buyerName,
    organization: b.organization,
    cropName: b.cropName,
    district: b.district,
    offeredPricePerQuintal: b.offeredPricePerQuintal,
    requiredQuantityQuintals: b.requiredQuantityQuintals,
    pickupPreference: b.pickupPreference,
  }));

  const offersSummary = params.farmerOffers.slice(0, 10).map((o) => {
    const grossValue = o.requiredQuantityQuintals * o.offeredPricePerQuintal;
    const estimatedNetEarnings = grossValue - o.estimatedTransportCost - o.otherExpenses;
    return {
      buyerName: o.buyerName,
      cropName: o.cropName,
      offeredPricePerQuintal: o.offeredPricePerQuintal,
      requiredQuantityQuintals: o.requiredQuantityQuintals,
      grossValue,
      transportCost: o.estimatedTransportCost,
      estimatedNetEarnings,
    };
  });

  const languageName =
    params.language === 'hi-IN'
      ? 'Hindi (simple, warm Devanagari or clear Hindustani spoken style)'
      : params.language === 'bho'
        ? 'Bhojpuri (natural, respectful rural Bihar Bhojpuri)'
        : 'English (simple, farmer-friendly Indian English)';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Farmer said: "${params.transcript}"

Recent Conversation:
${params.history.map((m) => `${m.role}: ${m.text}`).join('\n')}

Farmer's Current Listings:
${JSON.stringify(
  params.activeListings.map((l) => ({
    cropName: l.cropName,
    quantityQuintals: l.quantityQuintals,
    district: l.district,
    expectedPricePerQuintal: l.expectedPricePerQuintal,
  })),
)}

Real Registered Buyers in Database:
${JSON.stringify(buyerSummary)}

Real Offers Received by Farmer:
${JSON.stringify(offersSummary)}

Respond in ${languageName}.
Rules:
1. If farmer wants to sell/list a crop (e.g., "Mere paas 50 quintal gehun hai, Gaya mein bechna hai"), set intent="create_listing", extract cropName in English ("Wheat", "Rice", "Maize", "Pulses", "Potato", "Onion", "Mustard", "Vegetables"), category ("Cereals", "Pulses", "Oilseeds", "Vegetables", "Cash Crops"), quantityQuintals, district, expectedPricePerQuintal if stated, villageOrLocality if stated. List missingFields (e.g., "expectedPricePerQuintal", "villageOrLocality", "harvestDate"), set requiresConfirmation=true, and politely ask for missing details and confirmation before publishing.
2. If farmer asks to find buyers, set intent="find_buyers", match ONLY against the real registered buyers above (never invent buyers!), and populate matchedBuyersSummary.
3. If farmer asks who gives the best price/net earnings, set intent="compare_prices", compare the real offers above using Net Earnings (Gross - Transport - Expenses), and populate bestOfferSummary if offers exist.
4. For storage, transport, negotiation, or selling questions, set intent="general_advice".
5. Keep spokenReply concise (2-4 short sentences), clear, and easy to hear via text-to-speech.`,
    config: {
      systemInstruction:
        'You are KrishiSetu Voice Saathi, a trustworthy multilingual agricultural assistant for farmers in Bihar. Never invent buyers, offers, or publish listings automatically. Always ask for confirmation.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: {
            type: Type.STRING,
            description: 'One of: create_listing, find_buyers, compare_prices, general_advice, clarify',
          },
          spokenReply: { type: Type.STRING },
          extractedListing: {
            type: Type.OBJECT,
            properties: {
              cropName: { type: Type.STRING },
              category: { type: Type.STRING },
              quantityQuintals: { type: Type.NUMBER },
              district: { type: Type.STRING },
              villageOrLocality: { type: Type.STRING },
              expectedPricePerQuintal: { type: Type.NUMBER },
              qualityGrade: { type: Type.STRING },
              storageAvailable: { type: Type.BOOLEAN },
              description: { type: Type.STRING },
            },
          },
          missingFields: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          requiresConfirmation: { type: Type.BOOLEAN },
          matchedBuyersSummary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                buyerName: { type: Type.STRING },
                organization: { type: Type.STRING },
                district: { type: Type.STRING },
                offeredPricePerQuintal: { type: Type.NUMBER },
                requiredQuantityQuintals: { type: Type.NUMBER },
              },
            },
          },
          bestOfferSummary: {
            type: Type.OBJECT,
            properties: {
              buyerName: { type: Type.STRING },
              offeredPricePerQuintal: { type: Type.NUMBER },
              estimatedNetEarnings: { type: Type.NUMBER },
              grossValue: { type: Type.NUMBER },
              transportCost: { type: Type.NUMBER },
            },
          },
        },
        required: ['intent', 'spokenReply', 'missingFields', 'requiresConfirmation'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as Omit<VoiceSaathiResponse, 'language'>;
  return {
    ...parsed,
    language: params.language,
  };
}

export async function getStorageAdviceWithGemini(params: {
  cropName: string;
  district: string;
  quantityQuintals: number;
  currentFacility: string;
}): Promise<StorageAdviceResponse> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Provide practical, Bihar-specific post-harvest storage guidance for:
- Crop: ${params.cropName}
- District: ${params.district}, Bihar
- Quantity: ${params.quantityQuintals} quintals
- Available storage setup: ${params.currentFacility}`,
    config: {
      systemInstruction:
        'You are a post-harvest agricultural storage specialist advising farmers in Bihar, India. Focus on affordable, practical moisture control, pest prevention, and reducing post-harvest losses.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          cropName: { type: Type.STRING },
          optimalMoisturePercent: { type: Type.STRING },
          optimalTemperatureRange: { type: Type.STRING },
          recommendedStructures: { type: Type.ARRAY, items: { type: Type.STRING } },
          moisturePreventionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          pestPreventionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          lossReductionSummary: { type: Type.STRING },
          biharSeasonalNotes: { type: Type.STRING },
        },
        required: [
          'cropName',
          'optimalMoisturePercent',
          'optimalTemperatureRange',
          'recommendedStructures',
          'moisturePreventionSteps',
          'pestPreventionSteps',
          'lossReductionSummary',
          'biharSeasonalNotes',
        ],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim()) as StorageAdviceResponse;
}

export async function analyzeCropQualityWithGemini(params: {
  cropName: string;
  imageBase64: string;
  mimeType: string;
}): Promise<CropQualityResponse> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        {
          text: `Inspect this photograph of harvested ${params.cropName} for visible physical characteristics only.
Do NOT claim certified or official AGMARK/FCI grading from a photo alone.
Provide clear, farmer-friendly observations covering visible quality, any possible physical/insect damage, visible moisture/discoloration, and practical steps for physical/moisture-meter inspection.`,
        },
      ],
    },
    config: {
      systemInstruction:
        'You are an agricultural visual inspection assistant. Never claim certified grading from photographs alone; always state that physical and moisture-meter testing at sale is required.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          cropName: { type: Type.STRING },
          visibleObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
          possibleDamageOrDefects: { type: Type.ARRAY, items: { type: Type.STRING } },
          moistureOrDiscolorationConcerns: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendationsForInspection: { type: Type.ARRAY, items: { type: Type.STRING } },
          advisoryDisclaimer: { type: Type.STRING },
        },
        required: [
          'cropName',
          'visibleObservations',
          'possibleDamageOrDefects',
          'moistureOrDiscolorationConcerns',
          'recommendationsForInspection',
          'advisoryDisclaimer',
        ],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim()) as CropQualityResponse;
}
