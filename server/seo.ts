export interface SeoRouteMeta {
  path: string;
  title: string;
  description: string;
  noIndex?: boolean;
  schemaType?: 'WebApplication' | 'CollectionPage' | 'Article' | 'Product' | 'FAQPage' | 'ContactPage';
}

export const PUBLIC_SEO_ROUTES: Record<string, SeoRouteMeta> = {
  '/': {
    path: '/',
    title: 'KrishiSetu AI – Bihar Direct Crop Marketplace & Fair Price',
    description:
      'Connect directly with verified Bihar crop buyers, compare net mandi earnings after transport, and list harvests by voice in Hindi, Bhojpuri, or English.',
    schemaType: 'WebApplication',
  },
  '/marketplace': {
    path: '/marketplace',
    title: 'Bihar Crop Marketplace – Browse Fresh Harvests | KrishiSetu AI',
    description:
      'Browse Rice, Wheat, Maize, Pulses, Potato, and Mustard directly from Bihar farmers across Patna, Gaya, Bhagalpur, Nalanda, and Purnia.',
    schemaType: 'CollectionPage',
  },
  '/sell-crops': {
    path: '/sell-crops',
    title: 'Sell Your Crop in Bihar – Direct Buyer Matching | KrishiSetu AI',
    description:
      'List your harvested crops in minutes by form or voice, compare buyer offers after freight costs, and receive fair farm-gate prices across Bihar.',
    schemaType: 'WebApplication',
  },
  '/buyer-registration': {
    path: '/buyer-registration',
    title: 'Buyer Registration – Source Crops in Bihar | KrishiSetu AI',
    description:
      'Register as an agricultural mill, FPO, or wholesale buyer to discover verified Bihar grain and vegetable harvests and submit transparent purchase offers.',
    schemaType: 'WebApplication',
  },
  '/crops': {
    path: '/crops',
    title: 'Bihar Major Crops Directory & Market Guides | KrishiSetu AI',
    description:
      'Explore harvest seasons, quality parameters, storage best practices, and buyer demand for Rice, Wheat, Maize, Pulses, and Oilseeds in Bihar.',
    schemaType: 'CollectionPage',
  },
  '/crops/rice': {
    path: '/crops/rice',
    title: 'Sell Rice & Katarni Paddy in Bihar | KrishiSetu AI',
    description:
      'Market guide for Bihar Rice farmers including Katarni, Sonam, and Samba Mahsuri varieties, moisture norms, storage care, and direct mill buyers.',
    schemaType: 'Product',
  },
  '/crops/wheat': {
    path: '/crops/wheat',
    title: 'Sell Wheat in Bihar – Buyers & Price Guide | KrishiSetu AI',
    description:
      'Direct selling guide for Bihar Lokwan and HD-2967 wheat growers. Compare net earnings after tractor freight and connect with verified flour mills.',
    schemaType: 'Product',
  },
  '/crops/maize': {
    path: '/crops/maize',
    title: 'Sell Bihar Rabi Maize – Gulabbagh & Feed Buyers | KrishiSetu AI',
    description:
      'Connect Bihar maize farmers in Purnia, Khagaria, Begusarai, and Katihar directly with poultry feed mills and bulk exporters.',
    schemaType: 'Product',
  },
  '/mandi-prices': {
    path: '/mandi-prices',
    title: 'Bihar Mandi Reference Rates & Net Earnings Guide | KrishiSetu AI',
    description:
      'Compare sample Bihar mandi reference prices and calculate true net farm earnings after subtracting transportation and loading expenses.',
    schemaType: 'CollectionPage',
  },
  '/farming-guides': {
    path: '/farming-guides',
    title: 'Post-Harvest Storage & Selling Guides for Bihar | KrishiSetu AI',
    description:
      'Practical post-harvest grain drying, Pusa bin storage, moisture prevention, and buyer negotiation guides tailored for Bihar farmers.',
    schemaType: 'Article',
  },
  '/about': {
    path: '/about',
    title: 'About KrishiSetu AI – Empowering Bihar Farmers',
    description:
      'Learn how KrishiSetu AI bridges rural Bihar farmers and buyers with transparent net-price comparison, Voice Saathi, and post-harvest intelligence.',
    schemaType: 'Article',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact KrishiSetu AI – Support for Farmers & Buyers',
    description:
      'Reach the KrishiSetu AI team in Patna for farmer onboarding, FPO partnerships, buyer verification, and technical support.',
    schemaType: 'ContactPage',
  },
};

export const PRIVATE_NOINDEX_PREFIXES = ['/dashboard', '/buyer-dashboard', '/admin', '/auth'];

export function getSeoMetaForPath(pathname: string): SeoRouteMeta {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (PUBLIC_SEO_ROUTES[cleanPath]) {
    return PUBLIC_SEO_ROUTES[cleanPath];
  }
  if (cleanPath.startsWith('/marketplace/')) {
    return {
      path: cleanPath,
      title: 'Crop Listing Details & Buyer Offers | KrishiSetu AI',
      description:
        'Inspect harvest quality, quantity in quintals, Bihar district location, and submit a transparent purchase offer on KrishiSetu AI.',
      schemaType: 'Product',
    };
  }
  const isPrivate = PRIVATE_NOINDEX_PREFIXES.some((prefix) => cleanPath.startsWith(prefix));
  if (isPrivate) {
    return {
      path: cleanPath,
      title: 'Workspace | KrishiSetu AI',
      description: 'Private KrishiSetu AI user workspace.',
      noIndex: true,
    };
  }
  return PUBLIC_SEO_ROUTES['/'];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectSeoIntoHtml(html: string, pathname: string, baseUrl: string): string {
  const meta = getSeoMetaForPath(pathname);
  const canonicalUrl = `${baseUrl.replace(/\/+$/, '')}${meta.path}`;
  const robotsTag = meta.noIndex
    ? '<meta name="robots" content="noindex, nofollow" />'
    : '<meta name="robots" content="index, follow" />';

  const jsonLd = meta.noIndex
    ? ''
    : `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@type': meta.schemaType || 'WebApplication',
        name: 'KrishiSetu AI',
        url: canonicalUrl,
        description: meta.description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        areaServed: {
          '@type': 'State',
          name: 'Bihar, India',
        },
      })}</script>`;

  const seoHeadBlock = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    robotsTag,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="KrishiSetu AI" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    jsonLd,
  ]
    .filter(Boolean)
    .join('\n    ');

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace(/<meta\s+property="og:title"[^>]*>/i, '')
    .replace(/<meta\s+property="og:description"[^>]*>/i, '')
    .replace('</head>', `    ${seoHeadBlock}\n  </head>`);
}

export function generateSitemapXml(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const today = new Date().toISOString().split('T')[0];
  const urls = Object.values(PUBLIC_SEO_ROUTES)
    .filter((r) => !r.noIndex)
    .map(
      (r) => `  <url>
    <loc>${cleanBase}${r.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.path === '/' || r.path === '/marketplace' ? 'daily' : 'weekly'}</changefreq>
    <priority>${r.path === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

export function generateRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `User-agent: *
Allow: /
Disallow: /dashboard
Disallow: /buyer-dashboard
Disallow: /admin
Disallow: /auth
Disallow: /api/

Sitemap: ${cleanBase}/sitemap.xml
`;
}
