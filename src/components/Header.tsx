import { useState } from 'react';
import { useApp, fmt } from '../store';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { LanguageSelector, Badge } from './ui';

export default function Header() {
  const { setSearchOpen, navigate, products, customers } = useApp();
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = (user?.fullName || user?.shopName || 'DS')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const lowStockAlerts = products.filter(p => p.quantity <= p.minStock).slice(0, 4);
  const debtorAlerts = customers
    .filter(c => c.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 3);
  const totalAlertCount = lowStockAlerts.length + debtorAlerts.length;

  return (
    <header className="h-[60px] flex items-center justify-between gap-3 px-4 sm:px-6 border-b border-[#E2ECE7] bg-white sticky top-0 z-20 no-print">
      {/* Left: Mobile Menu + Global Pill Search Bar */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('dukaanai:open-nav'))}
          aria-label="Open navigation menu"
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-[10px] border border-[#DCE7E1] bg-white text-[#0F241D] hover:bg-[#F3F8F5] cursor-pointer flex-shrink-0"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t('common.search')}
          className="w-full max-w-[380px] flex items-center justify-between gap-2 px-3.5 py-2 rounded-full border border-[#E2ECE7] bg-[#F4F8F6] text-[#6B8279] text-[13px] hover:border-[#BDD2C7] hover:bg-white hover:text-[#0F241D] transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <SearchIcon />
            <span className="truncate">Search products, customers… (Ctrl + K)</span>
          </span>
        </button>
      </div>

      {/* Right: Language + Notifications + User Profile */}
      <div className="flex items-center gap-2.5 flex-shrink-0">
        <LanguageSelector compact />

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
            className="relative w-9 h-9 flex items-center justify-center rounded-full border border-[#E2ECE7] bg-white text-[#4B635A] hover:text-[#0F241D] hover:bg-[#F3F8F5] transition-colors cursor-pointer"
            aria-label={totalAlertCount > 0 ? `${totalAlertCount} notifications` : t('common.notifications')}
            aria-expanded={notifOpen}
          >
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <path d="M9 2.2a4.8 4.8 0 0 1 4.8 4.8v2.8l1.4 2.4H2.8l1.4-2.4V7A4.8 4.8 0 0 1 9 2.2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M7.2 14.5a1.9 1.9 0 0 0 3.6 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            {totalAlertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-[#E11D48] text-white text-[9.5px] font-bold rounded-full flex items-center justify-center tabular-nums ring-2 ring-white">
                {totalAlertCount > 9 ? '9+' : totalAlertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-full mt-2 z-40 w-80 max-w-[calc(100vw-2rem)] bg-white border border-[#DCE7E1] rounded-[16px] saas-popover animate-slide-down overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EDF4F0] flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#0F241D]">
                    {t('common.notifications')}
                  </span>
                  {totalAlertCount > 0 && <Badge variant="success">{totalAlertCount} active</Badge>}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#EDF4F0]">
                  {totalAlertCount === 0 ? (
                    <div className="p-6 text-center text-xs text-[#6B8279]">
                      All inventory levels and customer accounts look healthy.
                    </div>
                  ) : (
                    <>
                      {lowStockAlerts.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('product-detail', { selectedProductId: p.id });
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-[#F3F8F5] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F241D] truncate">{p.name}</p>
                            <p className="text-[11px] text-[#6B8279] mt-0.5">
                              {p.quantity === 0 ? 'Out of stock' : `Only ${p.quantity} ${p.unit} remaining`}
                            </p>
                          </div>
                          <Badge variant={p.quantity === 0 ? 'error' : 'warning'}>
                            {p.quantity === 0 ? 'Empty' : 'Low'}
                          </Badge>
                        </button>
                      ))}
                      {debtorAlerts.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('customer-detail', { selectedCustomerId: c.id });
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-[#F3F8F5] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F241D] truncate">Khata: {c.name}</p>
                            <p className="text-[11px] text-[#6B8279] mt-0.5">Outstanding balance due</p>
                          </div>
                          <span className="text-xs font-bold text-[#EA580C] tabular-nums flex-shrink-0">
                            {fmt(c.balance)}
                          </span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Profile Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => { setProfileOpen(o => !o); setNotifOpen(false); }}
            aria-label={user?.fullName || user?.shopName || t('common.shopOwner')}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-[#DCE7E1] bg-white hover:border-[#BDD2C7] hover:bg-[#F3F8F5] transition-all cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-[#057A55] flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">
              {initials}
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-[#0F241D] max-w-[110px] truncate">
              {user?.fullName || t('common.shopOwner')}
            </span>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="hidden sm:block text-[#6B8279]">
              <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
              <div className="absolute right-0 top-full mt-2 z-40 w-60 bg-white border border-[#DCE7E1] rounded-[16px] saas-popover animate-slide-down overflow-hidden p-1.5">
                <div className="px-3 py-2.5 border-b border-[#EDF4F0] mb-1">
                  <p className="text-sm font-semibold text-[#0F241D] truncate">{user?.fullName || t('common.shopOwner')}</p>
                  {user?.shopName && <p className="text-xs text-[#057A55] font-medium truncate">{user.shopName}</p>}
                  {user?.email && <p className="text-[11px] text-[#6B8279] truncate mt-0.5">{user.email}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); navigate('settings'); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-sm text-[#233B32] hover:bg-[#F3F8F5] transition-colors cursor-pointer text-left"
                >
                  {t('nav.settings')}
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); navigate('ai-assistant'); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-sm text-[#233B32] hover:bg-[#F3F8F5] transition-colors cursor-pointer text-left"
                >
                  {t('nav.aiAssistant')}
                </button>
                <div className="my-1 border-t border-[#EDF4F0]" />
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); logout(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-sm text-[#E11D48] hover:bg-[#FFF1F2] transition-colors cursor-pointer text-left font-medium"
                >
                  {t('nav.signOut')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="flex-shrink-0">
      <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9.5 9.5l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
