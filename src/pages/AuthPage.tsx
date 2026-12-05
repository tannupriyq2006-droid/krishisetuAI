import { Sprout, ShoppingBag, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { api, setAuthToken } from '../lib/api.ts';
import type { PublicUserProfile } from '../types.ts';

interface AuthPageProps {
  defaultMode?: 'login' | 'register';
  defaultRole?: 'farmer' | 'buyer';
  districts: string[];
  onAuthenticated: (user: PublicUserProfile, targetPath: string) => void;
  onNavigate: (path: string) => void;
}

export function AuthPage({
  defaultMode = 'login',
  defaultRole = 'farmer',
  districts,
  onAuthenticated,
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [role, setRole] = useState<'farmer' | 'buyer'>(defaultRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState(districts[0] || 'Patna');
  const [villageOrLocality, setVillageOrLocality] = useState('');
  const [organization, setOrganization] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({
              name,
              email,
              phone,
              password,
              role,
              district,
              villageOrLocality,
              organization: role === 'buyer' ? organization : undefined,
            })
          : await api.login({ email, password });

      setAuthToken(res.token);
      const target =
        res.user.role === 'farmer'
          ? '/dashboard'
          : res.user.role === 'buyer'
            ? '/buyer-dashboard'
            : '/admin';
      onAuthenticated(res.user, target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (demoRole: 'farmer' | 'buyer') => {
    setError('');
    setLoading(true);
    try {
      const res = await api.demoLogin(demoRole);
      setAuthToken(res.token);
      onAuthenticated(res.user, demoRole === 'farmer' ? '/dashboard' : '/buyer-dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#DCE3D8] rounded-xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#EEF2EC]">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#112118]">
                {mode === 'register' ? 'Create Your Account' : 'Sign In to KrishiSetu AI'}
              </h1>
              <p className="text-sm text-[#4E6155] mt-1">
                {mode === 'register'
                  ? 'Select whether you are selling harvests or buying agricultural produce in Bihar.'
                  : 'Access your Farmer Desk or Buyer Marketplace Desk.'}
              </p>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="mt-5 inline-flex items-center gap-1 p-1 bg-[#FAF8F3] border border-[#E2E6DC] rounded-lg">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
                mode === 'login' ? 'bg-[#14452F] text-white' : 'text-[#3F5247]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${
                mode === 'register' ? 'bg-[#14452F] text-white' : 'text-[#3F5247]'
              }`}
            >
              New Registration
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Role Selection Screen during Registration */}
            {mode === 'register' && (
              <div>
                <span className="block text-xs font-semibold text-[#3F5247] mb-2">
                  Select Your Role
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('farmer')}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      role === 'farmer'
                        ? 'border-[#14452F] bg-[#EEF3EC]'
                        : 'border-[#DCE3D8] bg-[#FAF8F3] hover:bg-white'
                    }`}
                  >
                    <Sprout className="w-5 h-5 text-[#14452F]" />
                    <div className="mt-2 font-bold text-[#112118]">I am a Farmer</div>
                    <div className="text-xs text-[#4E6155] mt-0.5">
                      List crops, use Voice Saathi, compare net offers
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      role === 'buyer'
                        ? 'border-[#14452F] bg-[#EEF3EC]'
                        : 'border-[#DCE3D8] bg-[#FAF8F3] hover:bg-white'
                    }`}
                  >
                    <ShoppingBag className="w-5 h-5 text-[#14452F]" />
                    <div className="mt-2 font-bold text-[#112118]">I am a Buyer</div>
                    <div className="text-xs text-[#4E6155] mt-0.5">
                      Browse Bihar crops, post demand, submit offers
                    </div>
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#3F5247] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Mahendra Prasad"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#3F5247] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98350 XXXXX"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-pass" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="auth-district" className="block text-xs font-semibold text-[#3F5247] mb-1">
                      Bihar District
                    </label>
                    <select
                      id="auth-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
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
                    <label htmlFor="auth-village" className="block text-xs font-semibold text-[#3F5247] mb-1">
                      Village / Block / Locality
                    </label>
                    <input
                      id="auth-village"
                      type="text"
                      required
                      value={villageOrLocality}
                      onChange={(e) => setVillageOrLocality(e.target.value)}
                      placeholder="e.g., Cherki, Bodh Gaya"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                    />
                  </div>
                </div>

                {role === 'buyer' && (
                  <div>
                    <label htmlFor="auth-org" className="block text-xs font-semibold text-[#3F5247] mb-1">
                      Mill / FPO / Business Name
                    </label>
                    <input
                      id="auth-org"
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g., Magadh Grain & Flour Mills"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] disabled:opacity-60 text-white font-semibold text-base transition-colors"
            >
              {loading
                ? 'Please wait...'
                : mode === 'register'
                  ? `Register as ${role === 'farmer' ? 'Farmer' : 'Buyer'}`
                  : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Instant Demonstration Access */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#DCE3D8] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#112118]">
              Quick Demonstration Accounts
            </h2>
            <p className="mt-1.5 text-sm text-[#4E6155] leading-relaxed">
              Test the complete Bihar farmer-to-buyer selling journey using clearly labeled
              demonstration accounts:
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('farmer')}
                className="w-full p-4 rounded-xl border border-[#DCE3D8] bg-[#FAF8F3] hover:bg-[#EEF3EC] text-left flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-bold text-[#14452F]">Demo Farmer · Ramprasad Yadav</div>
                  <div className="text-xs text-[#4E6155] mt-0.5">
                    Gaya, Bihar · Active Wheat, Maize &amp; Pulses listings
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#14452F] shrink-0" />
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('buyer')}
                className="w-full p-4 rounded-xl border border-[#DCE3D8] bg-[#FAF8F3] hover:bg-[#EEF3EC] text-left flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-bold text-[#14452F]">Demo Buyer · Nalanda Produce Co-op</div>
                  <div className="text-xs text-[#4E6155] mt-0.5">
                    Nalanda, Bihar · Browse crops &amp; submit offers
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#14452F] shrink-0" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-xl p-5 text-xs text-[#4E6155] space-y-2">
            <div className="font-semibold text-[#112118]">Platform Moderation</div>
            <p>
              Administrators can monitor users, listings, and reported activity via the{' '}
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/admin');
                }}
                className="text-[#14452F] font-semibold underline"
              >
                Admin Console
              </a>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
