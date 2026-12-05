import {
  LayoutDashboard,
  Sprout,
  PlusCircle,
  Users,
  TrendingUp,
  Mic,
  Warehouse,
  ShoppingBag,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Award,
  Phone,
  LogOut,
  Menu,
  X,
  ArrowRight,
  Calculator,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { CropImage } from '../components/CropImage.tsx';
import { FloatingAiSaathi } from '../components/FloatingAiSaathi.tsx';
import { PriceComparisonChart } from '../components/PriceComparisonChart.tsx';
import { SellCropForm } from '../components/SellCropForm.tsx';
import { ToastContainer, type ToastItem } from '../components/ToastContainer.tsx';
import { VoiceSaathiPanel, type VoiceListingDraft } from '../components/VoiceSaathiPanel.tsx';
import { api, setAuthToken } from '../lib/api.ts';
import type {
  BuyerMatchRecommendation,
  BuyerOffer,
  CropListing,
  MandiReferencePrice,
  PublicUserProfile,
  StorageAdviceResponse,
} from '../types.ts';

function useAnimatedNumber(target: number, enabled: boolean): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const durationMs = 420;
    const startVal = display;
    const delta = target - startVal;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, enabled]);

  return enabled ? display : 0;
}

export type FarmerNavTab =
  | 'dashboard'
  | 'my-crops'
  | 'sell-crops'
  | 'find-buyers'
  | 'market-prices'
  | 'ai-saathi'
  | 'storage-advice'
  | 'my-orders'
  | 'profile';

interface FarmerDashboardPageProps {
  user: PublicUserProfile | null;
  districts: string[];
  popularCrops: string[];
  initialTab?: FarmerNavTab;
  onUserUpdated?: (user: PublicUserProfile) => void;
  onLogout: () => void;
  onNavigate: (path: string) => void;
}

type PendingConfirm =
  | { type: 'accept-offer'; offer: BuyerOffer }
  | { type: 'reject-offer'; offer: BuyerOffer }
  | { type: 'complete-offer'; offer: BuyerOffer }
  | { type: 'delete-listing'; listing: CropListing }
  | { type: 'mark-sold'; listing: CropListing }
  | { type: 'publish-draft'; listing: CropListing }
  | null;

export function FarmerDashboardPage({
  user,
  districts,
  popularCrops,
  initialTab = 'dashboard',
  onUserUpdated,
  onLogout,
  onNavigate,
}: FarmerDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<FarmerNavTab>(initialTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [floatingAiOpen, setFloatingAiOpen] = useState(false);

  const [listings, setListings] = useState<CropListing[]>([]);
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [mandiPrices, setMandiPrices] = useState<MandiReferencePrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pushToast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Confirmation Dialog
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [shareContactOnAccept, setShareContactOnAccept] = useState(true);

  // My Crops Interactive Filters & Tabs
  const [cropTab, setCropTab] = useState<'all' | 'active' | 'sold' | 'draft'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCrop, setFilterCrop] = useState('all');
  const [filterDistrict, setFilterDistrict] = useState('all');
  const [filterMinQty, setFilterMinQty] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [inspectingListing, setInspectingListing] = useState<CropListing | null>(null);

  // Form Draft & Editing
  const [voiceDraft, setVoiceDraft] = useState<VoiceListingDraft | null>(null);
  const [editingListing, setEditingListing] = useState<CropListing | null>(null);

  // AI Buyer Matching
  const [selectedListingId, setSelectedListingId] = useState('');
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [buyerMatches, setBuyerMatches] = useState<BuyerMatchRecommendation[]>([]);

  // AI Storage Advisor
  const [storageCrop, setStorageCrop] = useState('Wheat');
  const [storageDistrict, setStorageDistrict] = useState(user?.district || 'Gaya');
  const [storageQty, setStorageQty] = useState('50');
  const [storageFacility, setStorageFacility] = useState('Covered brick godown with jute sacks');
  const [storageLoading, setStorageLoading] = useState(false);
  const [storageAdvice, setStorageAdvice] = useState<StorageAdviceResponse | null>(null);

  // Market Price Calculator
  const [calcQty, setCalcQty] = useState(50);
  const [calcRate, setCalcRate] = useState(2515);
  const [calcTransport, setCalcTransport] = useState(2800);
  const [calcOther, setCalcOther] = useState(500);

  // Profile & Settings
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileDistrict, setProfileDistrict] = useState(user?.district || 'Gaya');
  const [profileVillage, setProfileVillage] = useState(user?.villageOrLocality || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    const savedVoiceDraft = sessionStorage.getItem('krishisetu_voice_draft');
    if (savedVoiceDraft) {
      try {
        setVoiceDraft(JSON.parse(savedVoiceDraft) as VoiceListingDraft);
        setActiveTab('sell-crops');
      } catch {
        // ignore invalid draft
      }
      sessionStorage.removeItem('krishisetu_voice_draft');
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileDistrict(user.district);
      setProfileVillage(user.villageOrLocality);
    }
  }, [user]);

  const refreshData = async () => {
    if (!user || user.role !== 'farmer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      const [myListingsRes, offersRes, mandiRes] = await Promise.all([
        api.getMyListings(),
        api.getOffers(),
        api.getMandiPrices(),
      ]);
      setListings(myListingsRes.listings);
      setOffers(offersRes.offers);
      setMandiPrices(mandiRes.mandiPrices);
      if (myListingsRes.listings.length > 0 && !selectedListingId) {
        const firstActive = myListingsRes.listings.find(
          (l) => l.status === 'active' || l.status === 'negotiating',
        );
        setSelectedListingId(firstActive?.id || myListingsRes.listings[0].id);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Derived Statistics & Computations
  const activeListings = useMemo(
    () => listings.filter((l) => l.status === 'active' || l.status === 'negotiating'),
    [listings],
  );
  const readyForSaleListings = useMemo(
    () => listings.filter((l) => l.status === 'active'),
    [listings],
  );
  const soldListings = useMemo(() => listings.filter((l) => l.status === 'sold'), [listings]);
  const draftListings = useMemo(() => listings.filter((l) => l.status === 'draft'), [listings]);

  const enrichedOffers = useMemo(
    () =>
      offers
        .filter((o) => o.status !== 'rejected')
        .map((o) => {
          const grossValue = o.requiredQuantityQuintals * o.offeredPricePerQuintal;
          const estimatedNetEarnings = grossValue - o.estimatedTransportCost - o.otherExpenses;
          return { ...o, grossValue, estimatedNetEarnings };
        })
        .sort((a, b) => b.estimatedNetEarnings - a.estimatedNetEarnings),
    [offers],
  );

  const pendingOffers = useMemo(
    () => enrichedOffers.filter((o) => o.status === 'pending'),
    [enrichedOffers],
  );

  const orderOffers = useMemo(
    () => enrichedOffers.filter((o) => o.status === 'accepted' || o.status === 'completed'),
    [enrichedOffers],
  );

  const expectedEarningsTotal = useMemo(() => {
    if (enrichedOffers.length > 0) {
      return enrichedOffers.reduce((sum, o) => sum + o.estimatedNetEarnings, 0);
    }
    return activeListings.reduce(
      (sum, l) => sum + l.quantityQuintals * l.expectedPricePerQuintal,
      0,
    );
  }, [enrichedOffers, activeListings]);

  const filteredMyCrops = useMemo(() => {
    return listings
      .filter((item) => {
        if (cropTab === 'active') return item.status === 'active' || item.status === 'negotiating';
        if (cropTab === 'sold') return item.status === 'sold';
        if (cropTab === 'draft') return item.status === 'draft';
        return true;
      })
      .filter((item) => {
        if (searchQuery.trim()) {
          const hay = `${item.cropName} ${item.district} ${item.villageOrLocality} ${item.qualityGrade} ${item.description}`.toLowerCase();
          if (!hay.includes(searchQuery.toLowerCase().trim())) return false;
        }
        if (filterCrop !== 'all' && item.cropName.toLowerCase() !== filterCrop.toLowerCase()) {
          return false;
        }
        if (
          filterDistrict !== 'all' &&
          item.district.toLowerCase() !== filterDistrict.toLowerCase()
        ) {
          return false;
        }
        if (filterMinQty && item.quantityQuintals < Number(filterMinQty)) return false;
        if (filterMaxPrice && item.expectedPricePerQuintal > Number(filterMaxPrice)) return false;
        return true;
      });
  }, [listings, cropTab, searchQuery, filterCrop, filterDistrict, filterMinQty, filterMaxPrice]);

  const animActiveCount = useAnimatedNumber(activeListings.length, !loading && Boolean(user));
  const animOffersCount = useAnimatedNumber(offers.length, !loading && Boolean(user));
  const animExpectedEarnings = useAnimatedNumber(
    expectedEarningsTotal,
    !loading && Boolean(user),
  );
  const animReadyCount = useAnimatedNumber(readyForSaleListings.length, !loading && Boolean(user));

  const handleQuickDemoFarmer = async () => {
    setDemoLoading(true);
    setErrorMessage('');
    try {
      const res = await api.demoLogin('farmer');
      setAuthToken(res.token);
      onUserUpdated?.(res.user);
      pushToast(`Signed in as Demo Farmer (${res.user.name})`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start Demo Farmer session.');
    } finally {
      setDemoLoading(false);
    }
  };

  if (!user || user.role !== 'farmer') {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-8 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#EEF3EC] text-[#14452F] flex items-center justify-center mx-auto">
            <Sprout className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#112118]">Protected Farmer Dashboard</h1>
            <p className="text-sm text-[#4E6155] max-w-md mx-auto">
              Sign in with a Farmer account—or open the preloaded Demo Farmer workspace—to manage
              your crops, buyer offers, expected earnings, and AI Saathi.
            </p>
          </div>
          {errorMessage && (
            <div className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-2 max-w-md mx-auto">
              {errorMessage}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={handleQuickDemoFarmer}
              className="px-6 py-3 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {demoLoading ? 'Opening Farmer Hub...' : 'Enter Demo Farmer Dashboard'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/auth')}
              className="px-6 py-3 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] hover:bg-[#EEF3EC] text-[#14452F] font-semibold text-sm transition-colors"
            >
              Farmer Sign In / Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const actionTarget = pendingConfirm;
    setPendingConfirm(null);
    try {
      if (actionTarget.type === 'accept-offer') {
        await api.respondToOffer(actionTarget.offer.id, {
          action: 'accept',
          shareContactConsent: shareContactOnAccept,
        });
        pushToast(
          `Accepted offer from ${actionTarget.offer.buyerOrganization || actionTarget.offer.buyerName}.`,
        );
      } else if (actionTarget.type === 'reject-offer') {
        await api.respondToOffer(actionTarget.offer.id, { action: 'reject' });
        pushToast('Offer declined.');
      } else if (actionTarget.type === 'complete-offer') {
        await api.respondToOffer(actionTarget.offer.id, { action: 'complete' });
        pushToast('Sale marked completed and crop marked as sold.');
      } else if (actionTarget.type === 'delete-listing') {
        await api.deleteListing(actionTarget.listing.id);
        pushToast(`Deleted ${actionTarget.listing.cropName} listing.`);
      } else if (actionTarget.type === 'mark-sold') {
        await api.updateListing(actionTarget.listing.id, { status: 'sold' });
        pushToast(`Marked ${actionTarget.listing.cropName} as sold.`);
      } else if (actionTarget.type === 'publish-draft') {
        await api.updateListing(actionTarget.listing.id, { status: 'active' });
        pushToast(`Published ${actionTarget.listing.cropName} to marketplace.`);
      }
      await refreshData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Action could not be completed.', 'error');
    }
  };

  const handleRunBuyerMatch = async () => {
    if (!selectedListingId) return;
    setMatchingLoading(true);
    setErrorMessage('');
    try {
      const res = await api.matchBuyers(selectedListingId);
      setBuyerMatches(res.matches);
      pushToast(`Found ${res.matches.length} registered buyer matches.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Buyer Matching failed.';
      setErrorMessage(msg);
      pushToast(msg, 'error');
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleRunStorageAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setStorageLoading(true);
    setErrorMessage('');
    try {
      const res = await api.getStorageAdvice({
        cropName: storageCrop,
        district: storageDistrict,
        quantityQuintals: Number(storageQty) || 25,
        currentFacility: storageFacility,
      });
      setStorageAdvice(res);
      pushToast(`Generated Bihar storage advice for ${storageCrop}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Storage Advisor failed.';
      setErrorMessage(msg);
      pushToast(msg, 'error');
    } finally {
      setStorageLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: profileName,
        phone: profilePhone,
        district: profileDistrict,
        villageOrLocality: profileVillage,
      });
      onUserUpdated?.(res.user);
      pushToast('Farmer profile updated successfully.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems: Array<{ id: FarmerNavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'my-crops', label: 'My Crops', icon: Sprout },
    { id: 'sell-crops', label: 'Sell Crops', icon: PlusCircle },
    { id: 'find-buyers', label: 'Find Buyers', icon: Users },
    { id: 'market-prices', label: 'Market Prices', icon: TrendingUp },
    { id: 'ai-saathi', label: 'AI Saathi', icon: Mic },
    { id: 'storage-advice', label: 'Storage Advice', icon: Warehouse },
    { id: 'my-orders', label: 'My Orders', icon: ShoppingBag },
    { id: 'profile', label: 'Profile & Settings', icon: Settings },
  ];

  const selectTab = (tab: FarmerNavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const statusBadgeClass = (status: string) => {
    if (status === 'active') return 'text-[#14452F] bg-[#EEF3EC]';
    if (status === 'negotiating') return 'text-[#92400E] bg-[#FEF3C7]';
    if (status === 'sold') return 'text-[#374151] bg-[#E5E7EB]';
    return 'text-[#4E6155] bg-[#F3F4F6]';
  };

  const highestNetOffer = enrichedOffers[0];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F7F6F1]">
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6">
        {/* Mobile Sidebar Toggle Bar */}
        <div className="lg:hidden mb-4 flex items-center justify-between gap-2 bg-white border border-[#DCE3D8] rounded-xl px-4 py-3 shadow-xs">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#2D7A4D]">Farmer Hub</div>
            <div className="text-sm font-bold text-[#112118] truncate">{user.name}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-xs font-semibold text-[#991B1B]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-xs font-semibold text-[#14452F]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Collapsible Sidebar Navigation */}
          <aside
            className={`${
              mobileMenuOpen ? 'block' : 'hidden'
            } lg:block shrink-0 bg-white border border-[#DCE3D8] rounded-2xl p-3.5 shadow-xs lg:sticky lg:top-20 transition-all duration-200 ${
              sidebarCollapsed ? 'lg:w-[76px]' : 'w-full lg:w-[256px]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-2 pb-3 border-b border-[#EEF2EC]">
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#2D7A4D]">Farmer Account</div>
                  <div className="font-bold text-[#112118] text-sm truncate">{user.name}</div>
                  <div className="text-xs text-[#4E6155] truncate">
                    {user.district}, Bihar
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[#FAF8F3] text-[#4E6155] shrink-0"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            <nav aria-label="Farmer dashboard sidebar" className="mt-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                    } py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#14452F] text-white shadow-xs'
                        : 'text-[#3F5247] hover:bg-[#EEF3EC] hover:text-[#14452F]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-3 border-t border-[#EEF2EC]">
              <button
                type="button"
                title="Sign Out"
                onClick={onLogout}
                className={`w-full flex items-center ${
                  sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                } py-2.5 rounded-xl text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] transition-colors`}
              >
                <LogOut className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>Sign Out</span>}
              </button>
            </div>
          </aside>

          {/* Main Dashboard Viewport */}
          <main className="flex-1 min-w-0 w-full space-y-6">
            {errorMessage && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
              >
                {errorMessage}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                {/* 1. DASHBOARD HOME */}
                {activeTab === 'dashboard' && (
                  <>
                    {/* Welcome Hero Card */}
                    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#14452F] to-[#1E5D40] text-white p-6 sm:p-8 shadow-sm">
                      {/* Decorative Agricultural Harvest Vector */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 220 140"
                        className="pointer-events-none hidden md:block absolute right-4 bottom-0 w-52 h-32 text-white/10"
                        fill="none"
                      >
                        <path
                          d="M10 132 C55 104, 115 98, 210 124"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="165" cy="44" r="22" stroke="currentColor" strokeWidth="2.5" />
                        <path
                          d="M65 130 V58 M65 86 L50 72 M65 74 L80 60 M65 62 L52 48 M98 128 V46 M98 76 L83 62 M98 64 L113 50 M98 52 L85 38"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>

                      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-[#CFE3D6]">
                            {user.villageOrLocality}, {user.district}, Bihar
                          </p>
                          <h1 className="mt-1.5 text-2xl sm:text-4xl font-bold tracking-tight">
                            Namaste, Farmer! Welcome back, {user.name.split(' ')[0]}.
                          </h1>
                          <p className="mt-2 text-sm sm:text-base text-[#E4EFE8] max-w-2xl leading-relaxed">
                            Track your listed crops, review incoming buyer offers, compare net
                            take-home earnings after freight, or speak to AI Saathi for instant help.
                          </p>
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="grid grid-cols-2 gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingListing(null);
                              selectTab('sell-crops');
                            }}
                            className="px-4 py-3 min-h-[46px] rounded-xl bg-white text-[#14452F] hover:bg-[#FAF8F3] font-semibold text-sm whitespace-nowrap transition-colors"
                          >
                            + Sell My Crop
                          </button>
                          <button
                            type="button"
                            onClick={() => selectTab('find-buyers')}
                            className="px-4 py-3 min-h-[46px] rounded-xl bg-[#2D7A4D] hover:bg-[#24663F] text-white font-semibold text-sm whitespace-nowrap transition-colors"
                          >
                            Find Buyers
                          </button>
                          <button
                            type="button"
                            onClick={() => selectTab('market-prices')}
                            className="px-4 py-3 min-h-[46px] rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-sm whitespace-nowrap transition-colors"
                          >
                            Compare Prices
                          </button>
                          <button
                            type="button"
                            onClick={() => setFloatingAiOpen(true)}
                            className="px-4 py-3 min-h-[46px] rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                          >
                            <Mic className="w-4 h-4" />
                            <span>Ask AI Saathi</span>
                          </button>
                        </div>
                      </div>
                    </section>

                    {/* 4 Animated Quick Statistics Cards */}
                    <section aria-label="Farm selling summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      {[
                        {
                          label: 'Active Crop Listings',
                          value: loading ? '—' : String(animActiveCount),
                          sub: `${listings.reduce((s, l) => s + l.quantityQuintals, 0)} qtl total listed`,
                          icon: Sprout,
                          onClick: () => selectTab('my-crops'),
                        },
                        {
                          label: 'Buyer Offers Received',
                          value: loading ? '—' : String(animOffersCount),
                          sub: `${pendingOffers.length} awaiting your reply`,
                          icon: Users,
                          onClick: () => selectTab('market-prices'),
                        },
                        {
                          label: 'Expected Earnings',
                          value: loading ? '—' : `₹${animExpectedEarnings.toLocaleString('en-IN')}`,
                          sub: enrichedOffers.length > 0 ? 'Net after transport' : 'Based on asking rate',
                          icon: TrendingUp,
                          onClick: () => selectTab('market-prices'),
                        },
                        {
                          label: 'Crops Ready for Sale',
                          value: loading ? '—' : String(animReadyCount),
                          sub: `${draftListings.length} saved drafts`,
                          icon: ShoppingBag,
                          onClick: () => selectTab('my-crops'),
                        },
                      ].map((stat, idx) => {
                        const Icon = stat.icon;
                        return (
                          <motion.button
                            key={stat.label}
                            type="button"
                            onClick={stat.onClick}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: idx * 0.04,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="text-left bg-white border border-[#DCE3D8] hover:border-[#2D7A4D] rounded-2xl p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#4E6155]">
                                {stat.label}
                              </span>
                              <div className="w-8 h-8 rounded-lg bg-[#EEF3EC] text-[#14452F] flex items-center justify-center">
                                <Icon className="w-4 h-4" />
                              </div>
                            </div>
                            <div className="mt-2.5 text-2xl sm:text-3xl font-mono tabular-nums font-bold text-[#112118]">
                              {stat.value}
                            </div>
                            <div className="mt-1 text-xs text-[#4E6155]">{stat.sub}</div>
                          </motion.button>
                        );
                      })}
                    </section>

                    {/* My Crops & Recent Buyer Offers Split */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      {/* My Crops Overview */}
                      <section className="xl:col-span-7 bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EEF2EC]">
                          <div>
                            <h2 className="text-xl font-bold text-[#112118]">My Crops</h2>
                            <p className="text-xs text-[#4E6155]">
                              Your harvests listed for Bihar buyers
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectTab('my-crops')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#14452F] hover:underline"
                          >
                            <span>Manage All ({listings.length})</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {loading ? (
                          <div className="mt-4 space-y-3">
                            {[1, 2].map((i) => (
                              <div
                                key={i}
                                className="h-24 rounded-xl bg-[#FAF8F3] border border-[#EEF2EC] animate-pulse"
                              />
                            ))}
                          </div>
                        ) : listings.length === 0 ? (
                          <div className="mt-6 p-8 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] text-center space-y-3">
                            <p className="text-sm font-medium text-[#112118]">
                              You haven&apos;t listed any crops yet.
                            </p>
                            <button
                              type="button"
                              onClick={() => selectTab('sell-crops')}
                              className="px-5 py-2.5 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                            >
                              + List Your First Crop
                            </button>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-3.5">
                            {listings.slice(0, 4).map((crop) => (
                              <article
                                key={crop.id}
                                className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] hover:border-[#2D7A4D] transition-colors flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                              >
                                <div className="w-full sm:w-24 h-20 rounded-lg overflow-hidden shrink-0 bg-[#EEF3EC]">
                                  <CropImage
                                    src={crop.imageUrls[0]}
                                    alt={`${crop.cropName} in ${crop.district}`}
                                    cropName={crop.cropName}
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span
                                      className={`px-2 py-0.5 rounded font-semibold capitalize ${statusBadgeClass(
                                        crop.status,
                                      )}`}
                                    >
                                      {crop.status}
                                    </span>
                                    <span className="text-[#4E6155]">
                                      {crop.district} · {crop.qualityGrade}
                                    </span>
                                  </div>

                                  <h3 className="mt-1 font-bold text-base text-[#112118]">
                                    {crop.cropName} —{' '}
                                    <span className="font-mono tabular-nums">
                                      {crop.quantityQuintals} qtl
                                    </span>
                                  </h3>

                                  <div className="text-xs font-mono tabular-nums font-semibold text-[#14452F] mt-0.5">
                                    Expected ₹{crop.expectedPricePerQuintal.toLocaleString('en-IN')}/qtl
                                  </div>
                                </div>

                                <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingListing(crop)}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-white border border-[#CFD8CE] hover:bg-[#EEF3EC] text-xs font-semibold text-[#112118]"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View Details</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingListing(crop);
                                      selectTab('sell-crops');
                                    }}
                                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-white border border-[#CFD8CE] hover:bg-[#EEF3EC] text-xs font-semibold text-[#14452F]"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit Listing</span>
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* Recent Buyer Offers */}
                      <section className="xl:col-span-5 bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EEF2EC]">
                          <div>
                            <h2 className="text-xl font-bold text-[#112118]">
                              Recent Buyer Offers
                            </h2>
                            <p className="text-xs text-[#4E6155]">
                              Accepting asks for your confirmation &amp; consent
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectTab('market-prices')}
                            className="text-xs font-semibold text-[#14452F] hover:underline"
                          >
                            Compare All
                          </button>
                        </div>

                        {loading ? (
                          <div className="mt-4 space-y-3">
                            {[1, 2].map((i) => (
                              <div
                                key={i}
                                className="h-28 rounded-xl bg-[#FAF8F3] border border-[#EEF2EC] animate-pulse"
                              />
                            ))}
                          </div>
                        ) : offers.length === 0 ? (
                          <div className="mt-6 p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] text-center space-y-3">
                            <p className="text-sm text-[#4E6155]">
                              No buyer offers yet. Run Find Buyers to match with registered Bihar mills.
                            </p>
                            <button
                              type="button"
                              onClick={() => selectTab('find-buyers')}
                              className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                            >
                              Find Buyers Now
                            </button>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-3.5">
                            {enrichedOffers.slice(0, 3).map((offer) => (
                              <article
                                key={offer.id}
                                className="p-4 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="font-bold text-sm text-[#112118]">
                                      {offer.buyerOrganization || offer.buyerName}
                                    </div>
                                    <div className="text-xs text-[#4E6155]">
                                      {offer.cropName} · {offer.requiredQuantityQuintals} qtl ·{' '}
                                      {offer.buyerDistrict}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-mono tabular-nums font-bold text-sm text-[#14452F]">
                                      ₹{offer.offeredPricePerQuintal.toLocaleString('en-IN')}/qtl
                                    </div>
                                    <div className="text-[11px] font-mono tabular-nums text-[#4E6155]">
                                      Net ₹{offer.estimatedNetEarnings.toLocaleString('en-IN')}
                                    </div>
                                  </div>
                                </div>

                                {offer.status === 'pending' ? (
                                  <div className="pt-2 border-t border-[#E2E6DC] flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingConfirm({ type: 'reject-offer', offer })
                                      }
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CFD8CE] bg-white hover:bg-[#FEF2F2] text-xs font-semibold text-[#991B1B]"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      <span>Reject</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setShareContactOnAccept(true);
                                        setPendingConfirm({ type: 'accept-offer', offer });
                                      }}
                                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-xs font-semibold text-white"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Accept</span>
                                    </button>
                                  </div>
                                ) : (
                                  <div className="text-xs font-semibold capitalize text-[#2D7A4D]">
                                    Status: {offer.status}
                                  </div>
                                )}
                              </article>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>

                    {/* Market Price Snapshot & AI Recommendations */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      {/* Market Price Snapshot */}
                      <section className="xl:col-span-7 bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF2EC]">
                          <div>
                            <h2 className="text-lg font-bold text-[#112118]">
                              Market Price Snapshot
                            </h2>
                            <p className="text-xs text-[#4E6155]">
                              Source: Sample Demonstration Reference Rate · Last updated 2026-12-01
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectTab('market-prices')}
                            className="text-xs font-semibold text-[#14452F] hover:underline"
                          >
                            Open Price Charts
                          </button>
                        </div>

                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {mandiPrices.slice(0, 4).map((m) => (
                            <div
                              key={m.id}
                              className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2E6DC] flex items-center justify-between gap-3"
                            >
                              <div>
                                <div className="font-bold text-sm text-[#112118]">
                                  {m.cropName}{' '}
                                  <span className="font-normal text-xs text-[#4E6155]">
                                    · {m.variety}
                                  </span>
                                </div>
                                <div className="text-xs text-[#4E6155] mt-0.5">
                                  {m.district} · Sample Data
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono tabular-nums font-bold text-[#14452F]">
                                  ₹{m.modalPricePerQuintal.toLocaleString('en-IN')}
                                </div>
                                <div className="text-[11px] text-[#4E6155]">modal/qtl</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Personalized AI Recommendations */}
                      <section className="xl:col-span-5 bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-3.5">
                        <div className="flex items-center gap-2 text-[#14452F]">
                          <Sparkles className="w-5 h-5" />
                          <h2 className="text-lg font-bold text-[#112118]">AI Recommendations</h2>
                        </div>

                        <div className="space-y-3 text-sm text-[#3F5247]">
                          {highestNetOffer ? (
                            <div className="p-3.5 rounded-xl bg-[#F3F8F4] border border-[#CBE0CE]">
                              <div className="font-bold text-[#14452F] text-xs">
                                Best Net Earnings Offer
                              </div>
                              <p className="mt-1 leading-relaxed">
                                <strong>{highestNetOffer.buyerOrganization || highestNetOffer.buyerName}</strong>{' '}
                                nets you{' '}
                                <strong className="font-mono">
                                  ₹{highestNetOffer.estimatedNetEarnings.toLocaleString('en-IN')}
                                </strong>{' '}
                                ({highestNetOffer.deliveryPreference === 'farm_pickup'
                                  ? 'zero freight deduction via farm pickup'
                                  : `after ₹${highestNetOffer.estimatedTransportCost.toLocaleString('en-IN')} transport`}
                                ).
                              </p>
                            </div>
                          ) : (
                            <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2E6DC]">
                              <div className="font-bold text-[#14452F] text-xs">
                                Match Your Produce
                              </div>
                              <p className="mt-1">
                                Run <strong>Find Buyers</strong> to evaluate real registered mills in
                                Patna, Nalanda, and Purnia against your asking rate.
                              </p>
                            </div>
                          )}

                          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2E6DC]">
                            <div className="font-bold text-[#14452F] text-xs">
                              Storage &amp; Timing Guidance
                            </div>
                            <p className="mt-1">
                              {activeListings.some((l) => !l.storageAvailable)
                                ? 'One of your active crops lacks covered storage—prioritize farm-gate pickup buyers or check Storage Advice for low-cost hermetic bags.'
                                : `Your crops in ${user.district} have storage noted—hold safely below 12% moisture if waiting for stronger bids.`}
                            </p>
                            <button
                              type="button"
                              onClick={() => selectTab('storage-advice')}
                              className="mt-2 text-xs font-semibold text-[#14452F] hover:underline"
                            >
                              Open Storage Advisor →
                            </button>
                          </div>
                        </div>
                      </section>
                    </div>
                  </>
                )}

                {/* 2. MY CROPS (Tabs + Instant Search + Multi-Filters + Interactive Cards) */}
                {activeTab === 'my-crops' && (
                  <section className="space-y-6">
                    <div className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h1 className="text-2xl font-bold text-[#112118]">My Crops</h1>
                          <p className="text-sm text-[#4E6155]">
                            Manage all active harvests, sold lots, and saved drafts.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingListing(null);
                            selectTab('sell-crops');
                          }}
                          className="px-5 py-2.5 rounded-xl bg-[#14452F] hover:bg-[#1C5B3E] text-white text-sm font-semibold self-start"
                        >
                          + Sell New Crop
                        </button>
                      </div>

                      {/* Status Tabs */}
                      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FAF8F3] border border-[#E2E6DC] rounded-xl w-fit">
                        {(
                          [
                            { id: 'all', label: `All Crops (${listings.length})` },
                            { id: 'active', label: `Active Listings (${activeListings.length})` },
                            { id: 'sold', label: `Sold Crops (${soldListings.length})` },
                            { id: 'draft', label: `Drafts (${draftListings.length})` },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setCropTab(t.id)}
                            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                              cropTab === t.id
                                ? 'bg-[#14452F] text-white'
                                : 'text-[#3F5247] hover:text-[#112118]'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {/* Instant Search & Filters */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="lg:col-span-2 relative">
                          <Search className="w-4 h-4 text-[#4E6155] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search crop, village, grade..."
                            className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                          />
                        </div>

                        <select
                          aria-label="Filter by crop type"
                          value={filterCrop}
                          onChange={(e) => setFilterCrop(e.target.value)}
                          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        >
                          <option value="all">All Crop Types</option>
                          {popularCrops.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter by location district"
                          value={filterDistrict}
                          onChange={(e) => setFilterDistrict(e.target.value)}
                          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        >
                          <option value="all">All Districts</option>
                          {districts.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>

                        <div className="flex gap-2">
                          <input
                            type="number"
                            min="0"
                            value={filterMinQty}
                            onChange={(e) => setFilterMinQty(e.target.value)}
                            placeholder="Min qtl"
                            className="w-1/2 min-h-[42px] px-2.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-xs font-mono tabular-nums"
                          />
                          <input
                            type="number"
                            min="0"
                            value={filterMaxPrice}
                            onChange={(e) => setFilterMaxPrice(e.target.value)}
                            placeholder="Max ₹"
                            className="w-1/2 min-h-[42px] px-2.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-xs font-mono tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Interactive Crop Grid */}
                    {filteredMyCrops.length === 0 ? (
                      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-10 text-center space-y-3">
                        <h2 className="text-lg font-bold text-[#112118]">
                          No crops match your current view
                        </h2>
                        <p className="text-sm text-[#4E6155]">
                          Try switching tabs or resetting filters, or add a new harvest listing.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCropTab('all');
                            setSearchQuery('');
                            setFilterCrop('all');
                            setFilterDistrict('all');
                            setFilterMinQty('');
                            setFilterMaxPrice('');
                          }}
                          className="px-4 py-2 rounded-lg border border-[#CFD8CE] text-xs font-semibold text-[#14452F]"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredMyCrops.map((crop) => (
                          <article
                            key={crop.id}
                            className="bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
                          >
                            <div className="aspect-[16/9] bg-[#EEF3EC] overflow-hidden">
                              <CropImage
                                src={crop.imageUrls[0]}
                                alt={`${crop.cropName} in ${crop.district}`}
                                cropName={crop.cropName}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-5 space-y-4">
                              <div>
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span
                                    className={`px-2 py-0.5 rounded font-semibold capitalize ${statusBadgeClass(
                                      crop.status,
                                    )}`}
                                  >
                                    {crop.status}
                                  </span>
                                  <span className="text-[#4E6155]">
                                    {crop.villageOrLocality}, {crop.district}
                                  </span>
                                </div>
                                <h3 className="mt-2 text-xl font-bold text-[#112118]">
                                  {crop.cropName} —{' '}
                                  <span className="font-mono tabular-nums">
                                    {crop.quantityQuintals} quintals
                                  </span>
                                </h3>
                                <p className="mt-1 text-xs text-[#4E6155]">
                                  {crop.qualityGrade} · Harvested {crop.harvestDate}
                                </p>
                              </div>

                              <div className="pt-3 border-t border-[#EEF2EC] flex items-center justify-between">
                                <span className="text-xs text-[#4E6155]">Expected Rate</span>
                                <span className="text-lg font-mono tabular-nums font-bold text-[#14452F]">
                                  ₹{crop.expectedPricePerQuintal.toLocaleString('en-IN')}/qtl
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => setInspectingListing(crop)}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CFD8CE] hover:bg-[#FAF8F3] text-xs font-semibold text-[#112118]"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingListing(crop);
                                    selectTab('sell-crops');
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CFD8CE] hover:bg-[#EEF3EC] text-xs font-semibold text-[#14452F]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit Listing</span>
                                </button>
                                {crop.status === 'draft' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingConfirm({ type: 'publish-draft', listing: crop })
                                    }
                                    className="px-3 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                                  >
                                    Publish
                                  </button>
                                )}
                                {(crop.status === 'active' || crop.status === 'negotiating') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingConfirm({ type: 'mark-sold', listing: crop })
                                    }
                                    className="px-3 py-2 rounded-lg bg-[#EEF3EC] text-[#14452F] text-xs font-semibold"
                                  >
                                    Mark Sold
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingConfirm({ type: 'delete-listing', listing: crop })
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* 3. SELL CROPS */}
                {activeTab === 'sell-crops' && (
                  <SellCropForm
                    user={user}
                    districts={districts}
                    popularCrops={popularCrops}
                    initialDraft={voiceDraft}
                    editingListing={editingListing}
                    onNavigate={onNavigate}
                    onSuccess={async (saved) => {
                      setVoiceDraft(null);
                      setEditingListing(null);
                      pushToast(
                        saved.status === 'draft'
                          ? `${saved.cropName} saved to Drafts.`
                          : `${saved.cropName} published to Bihar Marketplace!`,
                      );
                      await refreshData();
                      selectTab('my-crops');
                    }}
                  />
                )}

                {/* 4. FIND BUYERS */}
                {activeTab === 'find-buyers' && (
                  <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-5">
                    <div>
                      <h1 className="text-2xl font-bold text-[#112118]">
                        AI-Powered Buyer Matching
                      </h1>
                      <p className="mt-1 text-sm text-[#4E6155]">
                        Matches your crop strictly against actual registered buyers in Bihar and
                        estimates road freight and net take-home earnings.
                      </p>
                    </div>

                    {activeListings.length === 0 ? (
                      <div className="p-6 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] text-sm">
                        Publish an active crop listing first to search matching buyers.
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                        <div className="flex-1">
                          <label
                            htmlFor="match-listing-select"
                            className="block text-xs font-semibold text-[#3F5247] mb-1"
                          >
                            Select Active Harvest
                          </label>
                          <select
                            id="match-listing-select"
                            value={selectedListingId}
                            onChange={(e) => setSelectedListingId(e.target.value)}
                            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                          >
                            {activeListings.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.cropName} · {l.quantityQuintals} qtl · {l.district} (₹
                                {l.expectedPricePerQuintal}/qtl)
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          disabled={matchingLoading}
                          onClick={handleRunBuyerMatch}
                          className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0"
                        >
                          {matchingLoading ? 'Matching Buyers...' : 'Find Matching Buyers'}
                        </button>
                      </div>
                    )}

                    {buyerMatches.length > 0 && (
                      <div className="space-y-4">
                        {buyerMatches.map((m, idx) => (
                          <article
                            key={m.buyerRequirementId}
                            className={`p-5 rounded-xl border ${
                              idx === 0
                                ? 'bg-[#F3F8F4] border-[#2D7A4D]'
                                : 'bg-[#FAF8F3] border-[#DCE3D8]'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-[#2D7A4D]">
                                  {idx === 0 ? 'Best Net Earnings Match · ' : ''}
                                  Match {m.matchScore}/100 · {m.buyerDistrict} (~{m.estimatedDistanceKm} km)
                                </div>
                                <h2 className="text-lg font-bold text-[#112118] mt-0.5">
                                  {m.organization}
                                </h2>
                                <div className="text-xs text-[#4E6155]">
                                  Contact: {m.buyerName} ·{' '}
                                  {m.pickupPreference === 'farm_pickup'
                                    ? 'Farm-Gate Pickup (₹0 freight)'
                                    : 'Mandi / Hub Delivery'}
                                </div>
                              </div>
                              <div className="text-left sm:text-right">
                                <div className="text-xs text-[#4E6155]">Estimated Net Earnings</div>
                                <div className="text-2xl font-mono tabular-nums font-bold text-[#14452F]">
                                  ₹{m.estimatedNetEarnings.toLocaleString('en-IN')}
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#DCE3D8] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                              <div>
                                <span className="block text-[#4E6155]">Offered Rate</span>
                                <span className="font-mono tabular-nums font-bold">
                                  ₹{m.offeredPricePerQuintal.toLocaleString('en-IN')}/qtl
                                </span>
                              </div>
                              <div>
                                <span className="block text-[#4E6155]">Matched Qty</span>
                                <span className="font-mono tabular-nums font-bold">
                                  {m.matchedQuantityQuintals} / {m.requestedQuantityQuintals} qtl
                                </span>
                              </div>
                              <div>
                                <span className="block text-[#4E6155]">Gross Value</span>
                                <span className="font-mono tabular-nums font-semibold">
                                  ₹{m.grossValue.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div>
                                <span className="block text-[#4E6155]">Est. Freight</span>
                                <span className="font-mono tabular-nums font-semibold text-[#991B1B]">
                                  −₹{m.estimatedTransportExpense.toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>

                            <p className="mt-3 text-sm text-[#3F5247]">{m.explanation}</p>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* 5. MARKET PRICES & COMPARISON CHARTS */}
                {activeTab === 'market-prices' && (
                  <div className="space-y-6">
                    <PriceComparisonChart
                      items={enrichedOffers.map((o) => ({
                        id: o.id,
                        label: o.buyerOrganization || o.buyerName,
                        sublabel: `${o.cropName} · ${o.buyerDistrict}`,
                        ratePerQuintal: o.offeredPricePerQuintal,
                        grossValue: o.grossValue,
                        transportAndExpenses: o.estimatedTransportCost + o.otherExpenses,
                        netEarnings: o.estimatedNetEarnings,
                      }))}
                      sampleMandiModal={mandiPrices[0]?.modalPricePerQuintal}
                      sampleMandiLabel={mandiPrices[0]?.mandiName}
                    />

                    {/* Offer Cards with Confirmation Dialogs */}
                    <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-4">
                      <h2 className="text-xl font-bold text-[#112118]">
                        Compare Buyer Offers Side-by-Side
                      </h2>
                      {enrichedOffers.length === 0 ? (
                        <p className="text-sm text-[#4E6155]">
                          No buyer offers received yet.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {enrichedOffers.map((offer, i) => (
                            <article
                              key={offer.id}
                              className={`p-5 rounded-xl border ${
                                i === 0
                                  ? 'bg-[#F3F8F4] border-[#2D7A4D]'
                                  : 'bg-[#FAF8F3] border-[#DCE3D8]'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  {i === 0 && (
                                    <div className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] mb-1">
                                      <Award className="w-4 h-4 text-[#2D7A4D]" />
                                      <span>Highest Estimated Net Earnings</span>
                                    </div>
                                  )}
                                  <h3 className="text-lg font-bold text-[#112118]">
                                    {offer.buyerOrganization || offer.buyerName}
                                  </h3>
                                  <div className="text-xs text-[#4E6155]">
                                    {offer.cropName} · {offer.requiredQuantityQuintals} qtl ·{' '}
                                    {offer.buyerDistrict} ·{' '}
                                    <span className="capitalize font-semibold">{offer.status}</span>
                                  </div>
                                </div>
                                <div className="text-left sm:text-right">
                                  <div className="text-xs text-[#4E6155]">Estimated Net Earnings</div>
                                  <div className="text-2xl font-mono tabular-nums font-bold text-[#14452F]">
                                    ₹{offer.estimatedNetEarnings.toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>

                              <p className="mt-2.5 text-sm text-[#3F5247]">“{offer.message}”</p>

                              {offer.status === 'pending' && (
                                <div className="mt-4 pt-3 border-t border-[#DCE3D8] flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingConfirm({ type: 'reject-offer', offer })
                                    }
                                    className="px-4 py-2 rounded-lg border border-[#CFD8CE] bg-white text-xs font-semibold text-[#991B1B]"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShareContactOnAccept(true);
                                      setPendingConfirm({ type: 'accept-offer', offer });
                                    }}
                                    className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                                  >
                                    Accept Offer
                                  </button>
                                </div>
                              )}
                            </article>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Quick Net Calculator + Sample Mandi Table */}
                    <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Calculator className="w-5 h-5 text-[#14452F]" />
                          <h2 className="text-lg font-bold text-[#112118]">
                            Custom Freight &amp; Net Earnings Calculator
                          </h2>
                        </div>
                        <span className="text-xs font-semibold text-[#7C5A10]">
                          Sample Mandi Reference Data · Updated 2026-12-01
                        </span>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs text-[#4E6155] mb-1">Qty (qtl)</label>
                          <input
                            type="number"
                            value={calcQty}
                            onChange={(e) => setCalcQty(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#4E6155] mb-1">Rate (₹/qtl)</label>
                          <input
                            type="number"
                            value={calcRate}
                            onChange={(e) => setCalcRate(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#4E6155] mb-1">Transport (₹)</label>
                          <input
                            type="number"
                            value={calcTransport}
                            onChange={(e) => setCalcTransport(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#4E6155] mb-1">Other (₹)</label>
                          <input
                            type="number"
                            value={calcOther}
                            onChange={(e) => setCalcOther(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                          />
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2E6DC] flex flex-wrap gap-8 text-sm">
                        <div>
                          <span className="text-xs text-[#4E6155] block">Gross Value</span>
                          <span className="text-xl font-mono tabular-nums font-bold">
                            ₹{(calcQty * calcRate).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-[#4E6155] block">Estimated Net</span>
                          <span className="text-xl font-mono tabular-nums font-bold text-[#14452F]">
                            ₹{(calcQty * calcRate - calcTransport - calcOther).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-[#E2E6DC] text-xs text-[#4E6155]">
                              <th className="py-2.5 px-3">Crop</th>
                              <th className="py-2.5 px-3">Mandi (Sample)</th>
                              <th className="py-2.5 px-3 text-right">Modal ₹/qtl</th>
                              <th className="py-2.5 px-3">Source &amp; Updated</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF2EC]">
                            {mandiPrices.map((row) => (
                              <tr key={row.id}>
                                <td className="py-2.5 px-3 font-semibold">{row.cropName}</td>
                                <td className="py-2.5 px-3 text-[#4E6155]">
                                  {row.mandiName} ({row.district})
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#14452F]">
                                  ₹{row.modalPricePerQuintal.toLocaleString('en-IN')}
                                </td>
                                <td className="py-2.5 px-3 text-xs text-[#4E6155]">
                                  Sample Demo Rate · {row.reportedDate}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                )}

                {/* 6. AI SAATHI */}
                {activeTab === 'ai-saathi' && (
                  <VoiceSaathiPanel
                    onNavigate={onNavigate}
                    onApplyListingDraft={(draft) => {
                      setVoiceDraft(draft);
                      setEditingListing(null);
                      pushToast('AI Saathi filled your crop form. Review details before publishing.');
                      selectTab('sell-crops');
                    }}
                  />
                )}

                {/* 7. STORAGE ADVICE */}
                {activeTab === 'storage-advice' && (
                  <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-5">
                    <div>
                      <h1 className="text-2xl font-bold text-[#112118]">
                        AI Post-Harvest Storage Advisor
                      </h1>
                      <p className="mt-1 text-sm text-[#4E6155]">
                        Protect harvested grains and vegetables against Bihar monsoon moisture and pests.
                      </p>
                    </div>

                    <form
                      onSubmit={handleRunStorageAdvisor}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      <div>
                        <label htmlFor="st-crop" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Crop
                        </label>
                        <select
                          id="st-crop"
                          value={storageCrop}
                          onChange={(e) => setStorageCrop(e.target.value)}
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
                        <label htmlFor="st-dist" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          District
                        </label>
                        <select
                          id="st-dist"
                          value={storageDistrict}
                          onChange={(e) => setStorageDistrict(e.target.value)}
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
                        <label htmlFor="st-qty" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Quantity (Quintals)
                        </label>
                        <input
                          id="st-qty"
                          type="number"
                          min="1"
                          value={storageQty}
                          onChange={(e) => setStorageQty(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] font-mono tabular-nums text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="st-fac" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Storage Setup
                        </label>
                        <input
                          id="st-fac"
                          type="text"
                          value={storageFacility}
                          onChange={(e) => setStorageFacility(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={storageLoading}
                          className="px-6 py-3 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white text-sm font-semibold"
                        >
                          {storageLoading ? 'Generating Plan...' : 'Get Storage Guidance'}
                        </button>
                      </div>
                    </form>

                    {storageAdvice && (
                      <div className="p-5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] space-y-4 text-sm">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-3.5 rounded-lg bg-white border border-[#E2E6DC]">
                            <div className="text-xs text-[#4E6155]">Optimal Moisture</div>
                            <div className="font-bold text-[#14452F] mt-0.5">
                              {storageAdvice.optimalMoisturePercent}
                            </div>
                          </div>
                          <div className="p-3.5 rounded-lg bg-white border border-[#E2E6DC]">
                            <div className="text-xs text-[#4E6155]">Temperature Range</div>
                            <div className="font-bold text-[#14452F] mt-0.5">
                              {storageAdvice.optimalTemperatureRange}
                            </div>
                          </div>
                        </div>
                        <div>
                          <h3 className="font-bold text-[#112118]">Recommended Structures</h3>
                          <ul className="mt-1 list-disc list-inside text-[#3F5247]">
                            {storageAdvice.recommendedStructures.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <h3 className="font-bold text-[#112118]">Moisture Prevention</h3>
                            <ul className="mt-1 list-disc list-inside text-[#3F5247]">
                              {storageAdvice.moisturePreventionSteps.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3 className="font-bold text-[#112118]">Pest Prevention</h3>
                            <ul className="mt-1 list-disc list-inside text-[#3F5247]">
                              {storageAdvice.pestPreventionSteps.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <p className="text-[#3F5247]">{storageAdvice.biharSeasonalNotes}</p>
                      </div>
                    )}
                  </section>
                )}

                {/* 8. MY ORDERS */}
                {activeTab === 'my-orders' && (
                  <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-4">
                    <div>
                      <h1 className="text-2xl font-bold text-[#112118]">My Orders &amp; Confirmed Sales</h1>
                      <p className="text-sm text-[#4E6155]">
                        Track accepted buyer offers, consented phone contacts, and completed deliveries.
                      </p>
                    </div>

                    {orderOffers.length === 0 ? (
                      <div className="p-8 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] text-center space-y-3">
                        <p className="text-sm text-[#4E6155]">
                          No accepted or completed orders yet. Review pending buyer offers under Market Prices.
                        </p>
                        <button
                          type="button"
                          onClick={() => selectTab('market-prices')}
                          className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                        >
                          Review Buyer Offers
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {orderOffers.map((order) => (
                          <article
                            key={order.id}
                            className="p-5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="text-xs font-semibold capitalize text-[#2D7A4D]">
                                {order.status} · {order.deliveryPreference === 'farm_pickup' ? 'Farm Pickup' : 'Delivery'}
                              </div>
                              <h2 className="text-lg font-bold text-[#112118]">
                                {order.cropName} — {order.requiredQuantityQuintals} qtl to{' '}
                                {order.buyerOrganization || order.buyerName}
                              </h2>
                              <div className="text-xs text-[#4E6155] flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5" />
                                <span>
                                  {order.farmerContactConsent
                                    ? `Consented Buyer Phone: ${order.buyerConsentedPhone || 'Available'}`
                                    : 'Contact sharing not enabled'}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col items-start sm:items-end gap-2">
                              <div className="text-xl font-mono tabular-nums font-bold text-[#14452F]">
                                Net ₹{order.estimatedNetEarnings.toLocaleString('en-IN')}
                              </div>
                              {order.status === 'accepted' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingConfirm({ type: 'complete-offer', offer: order })
                                  }
                                  className="px-4 py-2 rounded-lg bg-[#2D7A4D] text-white text-xs font-semibold"
                                >
                                  Mark Sale Completed
                                </button>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* 9. PROFILE & SETTINGS */}
                {activeTab === 'profile' && (
                  <section className="bg-white border border-[#DCE3D8] rounded-2xl p-6 shadow-xs space-y-5">
                    <div>
                      <h1 className="text-2xl font-bold text-[#112118]">Profile &amp; Settings</h1>
                      <p className="text-sm text-[#4E6155]">
                        Keep your Bihar district and village accurate so nearby buyers receive accurate distance estimates.
                      </p>
                    </div>

                    <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="prof-name" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Full Name
                        </label>
                        <input
                          id="prof-name"
                          type="text"
                          required
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Update Mobile Number (Optional)
                        </label>
                        <input
                          id="prof-phone"
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="+91 98350 XXXXX"
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="prof-dist" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Bihar District
                        </label>
                        <select
                          id="prof-dist"
                          value={profileDistrict}
                          onChange={(e) => setProfileDistrict(e.target.value)}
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
                        <label htmlFor="prof-vill" className="block text-xs font-semibold text-[#3F5247] mb-1">
                          Village / Block
                        </label>
                        <input
                          id="prof-vill"
                          type="text"
                          required
                          value={profileVillage}
                          onChange={(e) => setProfileVillage(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2EC]">
                        <button
                          type="button"
                          onClick={onLogout}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-xs font-semibold text-[#991B1B]"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out of Account</span>
                        </button>
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="px-6 py-2.5 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white text-sm font-semibold"
                        >
                          {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                        </button>
                      </div>
                    </form>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Crop Details Inspection Modal */}
      <AnimatePresence>
        {inspectingListing && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Crop Listing Details"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden shadow-xl"
            >
              <div className="aspect-[16/9] bg-[#EEF3EC] relative">
                <CropImage
                  src={inspectingListing.imageUrls[0]}
                  alt={inspectingListing.cropName}
                  cropName={inspectingListing.cropName}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setInspectingListing(null)}
                  aria-label="Close details"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#112118] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-3">
                <div className="text-xs font-semibold text-[#2D7A4D] capitalize">
                  {inspectingListing.status} · {inspectingListing.district}, Bihar
                </div>
                <h2 className="text-2xl font-bold text-[#112118]">
                  {inspectingListing.cropName} — {inspectingListing.quantityQuintals} qtl
                </h2>
                <p className="text-sm text-[#3F5247]">{inspectingListing.description}</p>
                <div className="text-sm font-mono tabular-nums font-bold text-[#14452F]">
                  Expected ₹{inspectingListing.expectedPricePerQuintal.toLocaleString('en-IN')}/qtl
                </div>
                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingListing(null)}
                    className="px-4 py-2 rounded-lg border border-[#CFD8CE] text-xs font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectingListing;
                      setInspectingListing(null);
                      setEditingListing(target);
                      selectTab('sell-crops');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#14452F] text-white text-xs font-semibold"
                  >
                    Edit Listing
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.type === 'accept-offer'
            ? 'Accept Buyer Offer?'
            : pendingConfirm?.type === 'reject-offer'
              ? 'Decline Buyer Offer?'
              : pendingConfirm?.type === 'complete-offer'
                ? 'Mark Sale Completed?'
                : pendingConfirm?.type === 'delete-listing'
                  ? 'Delete Crop Listing?'
                  : pendingConfirm?.type === 'mark-sold'
                    ? 'Mark Crop as Sold?'
                    : 'Publish Draft Listing?'
        }
        description={
          pendingConfirm?.type === 'accept-offer'
            ? `Confirm accepting ₹${pendingConfirm.offer.offeredPricePerQuintal}/qtl for ${pendingConfirm.offer.requiredQuantityQuintals} qtl from ${pendingConfirm.offer.buyerOrganization || pendingConfirm.offer.buyerName}.`
            : pendingConfirm?.type === 'reject-offer'
              ? `Are you sure you want to decline this offer from ${pendingConfirm.offer.buyerOrganization || pendingConfirm.offer.buyerName}?`
              : pendingConfirm?.type === 'complete-offer'
                ? 'Confirm that payment and crop delivery/pickup have finished. This will mark your crop as sold.'
                : pendingConfirm?.type === 'delete-listing'
                  ? `Delete ${pendingConfirm.listing.cropName} (${pendingConfirm.listing.quantityQuintals} qtl)? Any linked offers will also be removed.`
                  : pendingConfirm?.type === 'mark-sold'
                    ? `Mark ${pendingConfirm.listing.cropName} as sold so buyers stop sending new bids?`
                    : pendingConfirm?.type === 'publish-draft'
                      ? `Publish ${pendingConfirm.listing.cropName} (${pendingConfirm.listing.quantityQuintals} qtl) to the live Bihar Marketplace?`
                      : ''
        }
        tone={
          pendingConfirm?.type === 'delete-listing' || pendingConfirm?.type === 'reject-offer'
            ? 'danger'
            : 'primary'
        }
        confirmLabel={
          pendingConfirm?.type === 'accept-offer'
            ? 'Confirm & Accept'
            : pendingConfirm?.type === 'reject-offer'
              ? 'Confirm Reject'
              : pendingConfirm?.type === 'delete-listing'
                ? 'Delete Crop'
                : 'Confirm'
        }
        onConfirm={executeConfirmedAction}
        onCancel={() => setPendingConfirm(null)}
      >
        {pendingConfirm?.type === 'accept-offer' && (
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8] text-xs text-[#112118] cursor-pointer">
            <input
              type="checkbox"
              checked={shareContactOnAccept}
              onChange={(e) => setShareContactOnAccept(e.target.checked)}
              className="w-4 h-4 accent-[#14452F] mt-0.5"
            />
            <span>
              I consent to share my phone number and email with this buyer to coordinate pickup and
              payment.
            </span>
          </label>
        )}
      </ConfirmDialog>

      {/* Floating AI Saathi Button & Interactive Drawer */}
      <FloatingAiSaathi
        open={floatingAiOpen}
        onToggle={setFloatingAiOpen}
        onNavigate={onNavigate}
        onApplyListingDraft={(draft) => {
          setVoiceDraft(draft);
          setEditingListing(null);
          pushToast('AI Saathi prepared your crop listing draft. Please review before publishing.');
          selectTab('sell-crops');
        }}
      />
    </div>
  );
}
