interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const link = (path: string, label: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
      className="text-sm text-[#D6E2D9] hover:text-white transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#14452F] text-[#FAF8F3] border-t border-[#1D593D] mt-20">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1">
          <div className="text-lg font-bold tracking-tight text-white">KrishiSetu AI</div>
          <p className="mt-3 text-sm text-[#D6E2D9] leading-relaxed">
            Your Harvest, Your Market, Your Fair Price. Direct agricultural marketplace built for
            farmers, FPOs, and grain buyers across Bihar.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Marketplace</h3>
          <ul className="space-y-2.5">
            <li>{link('/marketplace', 'Browse Crop Listings')}</li>
            <li>{link('/sell-crops', 'Sell Your Crop')}</li>
            <li>{link('/buyer-registration', 'Buyer Registration')}</li>
            <li>{link('/mandi-prices', 'Mandi Reference Rates')}</li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Bihar Crop Guides</h3>
          <ul className="space-y-2.5">
            <li>{link('/crops', 'All Bihar Crops')}</li>
            <li>{link('/crops/rice', 'Rice & Katarni Paddy')}</li>
            <li>{link('/crops/wheat', 'Wheat Selling Guide')}</li>
            <li>{link('/crops/maize', 'Bihar Rabi Maize')}</li>
            <li>{link('/farming-guides', 'Storage & Post-Harvest Guides')}</li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Platform &amp; Support</h3>
          <ul className="space-y-2.5">
            <li>{link('/about', 'About KrishiSetu AI')}</li>
            <li>{link('/contact', 'Contact Support')}</li>
            <li>{link('/auth', 'Farmer & Buyer Sign In')}</li>
            <li>{link('/admin', 'Moderation Desk')}</li>
            <li>
              <a
                href="/sitemap.xml"
                className="text-sm text-[#D6E2D9] hover:text-white transition-colors"
              >
                XML Sitemap
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#1D593D]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#C5D5CA]">
          <span>KrishiSetu AI · Bihar Agricultural Marketplace Platform</span>
          <span>Sample mandi rates are labeled clearly. Farmer consent required for contact sharing.</span>
        </div>
      </div>
    </footer>
  );
}
