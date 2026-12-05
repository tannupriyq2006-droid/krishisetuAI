import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { PublicUserProfile } from '../types.ts';

interface NavbarProps {
  currentPath: string;
  user: PublicUserProfile | null;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function Navbar({ currentPath, user, onNavigate, onLogout }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Marketplace', path: '/marketplace' },
    { label: 'Sell Crops', path: '/sell-crops' },
    { label: 'Mandi Prices', path: '/mandi-prices' },
    { label: 'Crop Guides', path: '/crops' },
    { label: 'About', path: '/about' },
  ];

  const primaryActionLabel = user
    ? user.role === 'farmer'
      ? 'Farmer Desk'
      : user.role === 'buyer'
        ? 'Buyer Desk'
        : 'Admin Desk'
    : 'Sign In';

  const primaryActionPath = user
    ? user.role === 'farmer'
      ? '/dashboard'
      : user.role === 'buyer'
        ? '/buyer-dashboard'
        : '/admin'
    : '/auth';

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E2E6DC]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#14452F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] rounded"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M4 17C6.5 11.5 11 8 19 6C17.5 13 13 17.5 6 19"
              stroke="#14452F"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 20H20"
              stroke="#2D7A4D"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span>KrishiSetu AI</span>
        </a>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path !== '/' && currentPath.startsWith(item.path));
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
                  active
                    ? 'text-[#14452F] border-[#14452F]'
                    : 'text-[#3F5247] border-transparent hover:text-[#14452F] hover:border-[#2D7A4D]/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + Sign Out when signed in */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={primaryActionPath}
            onClick={(e) => handleLink(e, primaryActionPath)}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#14452F] hover:bg-[#1C5B3E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
          >
            {primaryActionLabel}
          </a>

          {user && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
              aria-label="Sign out"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-[#991B1B] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#991B1B]"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D4DDD3] text-[#14452F] bg-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E2E6DC] bg-white px-4 py-3 space-y-1"
        >
          {navItems.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => handleLink(e, item.path)}
              className="block px-3 py-3 rounded-lg text-base font-medium text-[#112118] hover:bg-[#FAF8F3]"
            >
              {item.label}
            </a>
          ))}
          <a
            href="/buyer-registration"
            onClick={(e) => handleLink(e, '/buyer-registration')}
            className="block px-3 py-3 rounded-lg text-base font-medium text-[#112118] hover:bg-[#FAF8F3]"
          >
            Buyer Registration
          </a>
          {user && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2 px-3 py-3 rounded-lg text-base font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
