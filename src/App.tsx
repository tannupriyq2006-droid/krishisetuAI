import { useEffect, useState } from 'react';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { api, setAuthToken } from './lib/api.ts';
import { syncClientSeo } from './lib/seoClient.ts';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage.tsx';
import { FarmerDashboardPage } from './pages/FarmerDashboardPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ListingDetailPage } from './pages/ListingDetailPage.tsx';
import { MarketplacePage } from './pages/MarketplacePage.tsx';
import {
  AboutPage,
  ContactPage,
  CropsDirectoryPage,
  FarmingGuidesPage,
  MandiPricesPage,
  SingleCropGuidePage,
} from './pages/PublicSeoPages.tsx';
import { SellCropsPublicPage } from './pages/SellCropsPublicPage.tsx';
import type { CropListing, PublicUserProfile } from './types.ts';

const DEFAULT_DISTRICTS = [
  'Patna',
  'Gaya',
  'Nalanda',
  'Bhagalpur',
  'Muzaffarpur',
  'Darbhanga',
  'Purnia',
  'Begusarai',
  'Rohtas',
  'Bhojpur',
  'Samastipur',
];

const DEFAULT_CROPS = [
  'Rice',
  'Wheat',
  'Maize',
  'Pulses',
  'Potato',
  'Onion',
  'Mustard',
  'Vegetables',
];

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname || '/',
  );
  const [user, setUser] = useState<PublicUserProfile | null>(null);
  const [listings, setListings] = useState<CropListing[]>([]);
  const [districts, setDistricts] = useState<string[]>(DEFAULT_DISTRICTS);
  const [popularCrops, setPopularCrops] = useState<string[]>(DEFAULT_CROPS);
  const [marketplaceQuery, setMarketplaceQuery] = useState('');

  const navigate = (path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (normalized !== window.location.pathname) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(normalized);
    syncClientSeo(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    syncClientSeo(currentPath);
    const onPop = () => {
      const next = window.location.pathname || '/';
      setCurrentPath(next);
      syncClientSeo(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshPublicListings = () => {
    api
      .getListings()
      .then((res) => setListings(res.listings))
      .catch(() => {});
  };

  useEffect(() => {
    api
      .getMeta()
      .then((meta) => {
        if (meta.districts.length) setDistricts(meta.districts);
        if (meta.popularCrops.length) setPopularCrops(meta.popularCrops);
      })
      .catch(() => {});
    refreshPublicListings();
  }, []);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    navigate('/');
  };

  const cleanPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

  const renderPage = () => {
    if (cleanPath === '/') {
      return (
        <HomePage
          listings={listings}
          onNavigate={navigate}
          onSearchMarketplace={(q) => {
            setMarketplaceQuery(q);
            navigate('/marketplace');
          }}
        />
      );
    }

    if (cleanPath === '/marketplace') {
      return (
        <MarketplacePage
          initialQuery={marketplaceQuery}
          districts={districts}
          popularCrops={popularCrops}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPath.startsWith('/marketplace/')) {
      const listingId = cleanPath.slice('/marketplace/'.length);
      return <ListingDetailPage listingId={listingId} user={user} onNavigate={navigate} />;
    }

    if (cleanPath === '/sell-crops') {
      return (
        <SellCropsPublicPage
          user={user}
          districts={districts}
          popularCrops={popularCrops}
          onNavigate={navigate}
          onListingCreated={() => refreshPublicListings()}
        />
      );
    }

    if (cleanPath === '/buyer-registration') {
      return (
        <AuthPage
          key="buyer-reg"
          defaultMode="register"
          defaultRole="buyer"
          districts={districts}
          onAuthenticated={(u, target) => {
            setUser(u);
            navigate(target);
          }}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPath === '/auth') {
      return (
        <AuthPage
          key="auth-login"
          defaultMode="login"
          defaultRole="farmer"
          districts={districts}
          onAuthenticated={(u, target) => {
            setUser(u);
            navigate(target);
          }}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPath === '/crops') {
      return <CropsDirectoryPage onNavigate={navigate} />;
    }
    if (cleanPath === '/crops/rice') {
      return <SingleCropGuidePage cropKey="rice" onNavigate={navigate} />;
    }
    if (cleanPath === '/crops/wheat') {
      return <SingleCropGuidePage cropKey="wheat" onNavigate={navigate} />;
    }
    if (cleanPath === '/crops/maize') {
      return <SingleCropGuidePage cropKey="maize" onNavigate={navigate} />;
    }
    if (cleanPath === '/mandi-prices') {
      return <MandiPricesPage onNavigate={navigate} />;
    }
    if (cleanPath === '/farming-guides') {
      return <FarmingGuidesPage onNavigate={navigate} />;
    }
    if (cleanPath === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }
    if (cleanPath === '/contact') {
      return <ContactPage onNavigate={navigate} />;
    }

    if (cleanPath === '/dashboard') {
      return (
        <FarmerDashboardPage
          user={user}
          districts={districts}
          popularCrops={popularCrops}
          onUserUpdated={(updatedUser) => setUser(updatedUser)}
          onLogout={handleLogout}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPath === '/buyer-dashboard') {
      return (
        <BuyerDashboardPage
          user={user}
          districts={districts}
          popularCrops={popularCrops}
          onLogout={handleLogout}
          onNavigate={navigate}
        />
      );
    }

    if (cleanPath === '/admin') {
      return (
        <AdminDashboardPage
          user={user}
          onAuthenticated={(u) => setUser(u)}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <HomePage
        listings={listings}
        onNavigate={navigate}
        onSearchMarketplace={(q) => {
          setMarketplaceQuery(q);
          navigate('/marketplace');
        }}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#112118]">
      <Navbar currentPath={cleanPath} user={user} onNavigate={navigate} onLogout={handleLogout} />
      <main className="flex-1">{renderPage()}</main>
      <Footer onNavigate={navigate} />
    </div>
  );
}
