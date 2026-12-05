import { ShieldCheck, Trash2, UserX, UserCheck, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api.ts';
import type {
  BuyerOffer,
  CropListing,
  ListingReport,
  PublicUserProfile,
} from '../types.ts';

interface AdminDashboardPageProps {
  user: PublicUserProfile | null;
  onAuthenticated: (user: PublicUserProfile) => void;
  onLogout: () => void;
}

export function AdminDashboardPage({
  user,
  onAuthenticated,
  onLogout,
}: AdminDashboardPageProps) {
  const [adminMode, setAdminMode] = useState<'env' | 'claimed' | 'unclaimed' | 'loading'>('loading');
  const [claimEmail, setClaimEmail] = useState('admin@krishisetu.in');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [overview, setOverview] = useState<{
    users: PublicUserProfile[];
    listings: CropListing[];
    offers: BuyerOffer[];
    reports: ListingReport[];
  } | null>(null);
  const [actionMsg, setActionMsg] = useState('');

  const loadAdminOverview = async () => {
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminOverview();
      return;
    }
    api
      .getAdminStatus()
      .then((res) => setAdminMode(res.mode))
      .catch(() => setAdminMode('claimed'));
  }, [user?.role]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res =
        adminMode === 'unclaimed'
          ? await api.claimAdmin({ email: claimEmail, password })
          : await api.adminLogin(password);
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-[520px] mx-auto px-4 py-12">
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#14452F]">
            <ShieldCheck className="w-6 h-6" />
            <h1 className="text-2xl font-bold text-[#112118]">
              {adminMode === 'unclaimed' ? 'First-Run Admin Setup' : 'Admin Console Sign In'}
            </h1>
          </div>

          <p className="text-sm text-[#4E6155] leading-relaxed">
            {adminMode === 'unclaimed'
              ? 'No admin passcode is configured yet. Create the initial moderator passcode (minimum 8 characters) to claim the KrishiSetu AI Admin Console.'
              : 'Enter your moderator passcode to review users, crop listings, and reported activity.'}
          </p>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {adminMode === 'unclaimed' && (
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#3F5247] mb-1">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#3F5247] mb-1">
                Admin Passcode
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={adminMode === 'unclaimed' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter passcode"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-sm"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#14452F] text-white font-semibold text-sm"
            >
              {adminMode === 'unclaimed' ? 'Claim & Open Admin Console' : 'Unlock Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white border border-[#DCE3D8] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#2D7A4D]">Moderation &amp; Operations</div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#112118]">
            KrishiSetu AI Admin Console
          </h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#991B1B] self-start"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {actionMsg && (
        <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46]">
          {actionMsg}
        </div>
      )}

      {overview && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white border border-[#DCE3D8]">
              <div className="text-xs text-[#4E6155]">Registered Users</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-[#14452F] mt-1">
                {overview.users.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#DCE3D8]">
              <div className="text-xs text-[#4E6155]">Crop Listings</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-[#14452F] mt-1">
                {overview.listings.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#DCE3D8]">
              <div className="text-xs text-[#4E6155]">Buyer Offers</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-[#14452F] mt-1">
                {overview.offers.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#DCE3D8]">
              <div className="text-xs text-[#4E6155]">Open Reports</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-[#991B1B] mt-1">
                {overview.reports.filter((r) => r.status === 'open').length}
              </div>
            </div>
          </div>

          {/* Reported Listings */}
          <section className="bg-white border border-[#DCE3D8] rounded-xl p-6">
            <h2 className="text-xl font-bold text-[#112118]">Reported Listings</h2>
            {overview.reports.length === 0 ? (
              <p className="mt-2 text-sm text-[#4E6155]">No reports filed.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#EEF2EC]">
                {overview.reports.map((r) => (
                  <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-[#112118]">
                        {r.cropName} (Listing {r.listingId}) ·{' '}
                        <span className="capitalize text-[#2D7A4D]">{r.status}</span>
                      </div>
                      <div className="text-xs text-[#4E6155]">
                        Reported by {r.reporterName}: {r.reason}
                      </div>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.resolveReport(r.id, 'dismissed', false);
                            setActionMsg('Report dismissed.');
                            loadAdminOverview();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#CFD8CE] text-xs font-semibold"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.resolveReport(r.id, 'resolved', true);
                            setActionMsg('Listing removed and report resolved.');
                            loadAdminOverview();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-semibold"
                        >
                          Remove Listing
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Users & Listings Moderation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#DCE3D8] rounded-xl p-6">
              <h2 className="text-lg font-bold text-[#112118]">Registered Users</h2>
              <div className="mt-4 divide-y divide-[#EEF2EC]">
                {overview.users.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-semibold text-[#112118]">
                        {u.name} ({u.role})
                      </div>
                      <div className="text-xs text-[#4E6155]">
                        {u.district} · {u.suspended ? 'Suspended' : 'Active'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.toggleSuspendUser(u.id);
                        setActionMsg(`Updated account status for ${u.name}.`);
                        loadAdminOverview();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CFD8CE] text-xs font-semibold"
                    >
                      {u.suspended ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-[#2D7A4D]" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5 text-[#991B1B]" />
                          <span>Suspend</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-[#DCE3D8] rounded-xl p-6">
              <h2 className="text-lg font-bold text-[#112118]">All Crop Listings</h2>
              <div className="mt-4 divide-y divide-[#EEF2EC]">
                {overview.listings.map((l) => (
                  <div key={l.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-semibold text-[#112118]">
                        {l.cropName} · {l.quantityQuintals} qtl ({l.district})
                      </div>
                      <div className="text-xs text-[#4E6155]">
                        Farmer: {l.farmerName} · Status: {l.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteListing(l.id);
                        setActionMsg(`Deleted listing ${l.cropName}.`);
                        loadAdminOverview();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
