interface ClientSeoMeta {
  title: string;
  description: string;
  noIndex?: boolean;
}

const ROUTE_SEO_MAP: Record<string, ClientSeoMeta> = {
  '/': {
    title: 'KrishiSetu AI – Bihar Direct Crop Marketplace & Fair Price',
    description:
      'Connect directly with verified Bihar crop buyers, compare net mandi earnings after transport, and list harvests by voice in Hindi, Bhojpuri, or English.',
  },
  '/marketplace': {
    title: 'Bihar Crop Marketplace – Browse Fresh Harvests | KrishiSetu AI',
    description:
      'Browse Rice, Wheat, Maize, Pulses, Potato, and Mustard directly from Bihar farmers across Patna, Gaya, Bhagalpur, Nalanda, and Purnia.',
  },
  '/sell-crops': {
    title: 'Sell Your Crop in Bihar – Direct Buyer Matching | KrishiSetu AI',
    description:
      'List your harvested crops in minutes by form or voice, compare buyer offers after freight costs, and receive fair farm-gate prices across Bihar.',
  },
  '/buyer-registration': {
    title: 'Buyer Registration – Source Crops in Bihar | KrishiSetu AI',
    description:
      'Register as an agricultural mill, FPO, or wholesale buyer to discover verified Bihar grain and vegetable harvests and submit transparent purchase offers.',
  },
  '/crops': {
    title: 'Bihar Major Crops Directory & Market Guides | KrishiSetu AI',
    description:
      'Explore harvest seasons, quality parameters, storage best practices, and buyer demand for Rice, Wheat, Maize, Pulses, and Oilseeds in Bihar.',
  },
  '/crops/rice': {
    title: 'Sell Rice & Katarni Paddy in Bihar | KrishiSetu AI',
    description:
      'Market guide for Bihar Rice farmers including Katarni, Sonam, and Samba Mahsuri varieties, moisture norms, storage care, and direct mill buyers.',
  },
  '/crops/wheat': {
    title: 'Sell Wheat in Bihar – Buyers & Price Guide | KrishiSetu AI',
    description:
      'Direct selling guide for Bihar Lokwan and HD-2967 wheat growers. Compare net earnings after tractor freight and connect with verified flour mills.',
  },
  '/crops/maize': {
    title: 'Sell Bihar Rabi Maize – Gulabbagh & Feed Buyers | KrishiSetu AI',
    description:
      'Connect Bihar maize farmers in Purnia, Khagaria, Begusarai, and Katihar directly with poultry feed mills and bulk exporters.',
  },
  '/mandi-prices': {
    title: 'Bihar Mandi Reference Rates & Net Earnings Guide | KrishiSetu AI',
    description:
      'Compare sample Bihar mandi reference prices and calculate true net farm earnings after subtracting transportation and loading expenses.',
  },
  '/farming-guides': {
    title: 'Post-Harvest Storage & Selling Guides for Bihar | KrishiSetu AI',
    description:
      'Practical post-harvest grain drying, Pusa bin storage, moisture prevention, and buyer negotiation guides tailored for Bihar farmers.',
  },
  '/about': {
    title: 'About KrishiSetu AI – Empowering Bihar Farmers',
    description:
      'Learn how KrishiSetu AI bridges rural Bihar farmers and buyers with transparent net-price comparison, Voice Saathi, and post-harvest intelligence.',
  },
  '/contact': {
    title: 'Contact KrishiSetu AI – Support for Farmers & Buyers',
    description:
      'Reach the KrishiSetu AI team in Patna for farmer onboarding, FPO partnerships, buyer verification, and technical support.',
  },
};

export function syncClientSeo(pathname: string): void {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const isPrivate =
    clean.startsWith('/dashboard') ||
    clean.startsWith('/buyer-dashboard') ||
    clean.startsWith('/admin') ||
    clean.startsWith('/auth');

  let meta: ClientSeoMeta = ROUTE_SEO_MAP[clean] || ROUTE_SEO_MAP['/'];
  if (clean.startsWith('/marketplace/')) {
    meta = {
      title: 'Crop Listing Details & Buyer Offers | KrishiSetu AI',
      description:
        'Inspect harvest quality, quantity in quintals, Bihar district location, and submit a transparent purchase offer on KrishiSetu AI.',
    };
  } else if (isPrivate) {
    meta = {
      title: 'Workspace | KrishiSetu AI',
      description: 'Private KrishiSetu AI workspace.',
      noIndex: true,
    };
  }

  document.title = meta.title;

  const updateMeta = (selector: string, attr: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, content);
  };

  updateMeta('meta[name="description"]', 'content', meta.description);
  updateMeta('meta[property="og:title"]', 'content', meta.title);
  updateMeta('meta[property="og:description"]', 'content', meta.description);

  let robotsEl = document.querySelector('meta[name="robots"]');
  if (!robotsEl) {
    robotsEl = document.createElement('meta');
    robotsEl.setAttribute('name', 'robots');
    document.head.appendChild(robotsEl);
  }
  robotsEl.setAttribute('content', meta.noIndex ? 'noindex, nofollow' : 'index, follow');

  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', `${window.location.origin}${clean}`);
}
