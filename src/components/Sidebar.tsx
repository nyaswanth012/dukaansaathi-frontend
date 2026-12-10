import { useState, useEffect } from 'react';
import { useApp, Page } from '../store';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

interface NavItem {
  id: Page;
  label: string;
  i18nKey: string;
  matchPages?: Page[];
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Store Operations',
    items: [
      { id: 'overview',  label: 'Dashboard',       i18nKey: 'nav.overview',  icon: <DashboardIcon /> },
      { id: 'sales',     label: 'Sales & POS',     i18nKey: 'nav.sales',     matchPages: ['sale-detail'], icon: <SalesIcon /> },
      { id: 'inventory', label: 'Inventory',       i18nKey: 'nav.inventory', matchPages: ['product-detail', 'add-product', 'upload-stock'], icon: <BoxIcon /> },
      { id: 'khata',     label: 'Khata (Credits)', i18nKey: 'nav.khata',     matchPages: ['customer-detail'], icon: <BookIcon /> },
      { id: 'payments',  label: 'Payments',        i18nKey: 'nav.payments',  icon: <WalletIcon /> },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { id: 'ai-assistant', label: 'AI Assistant', i18nKey: 'nav.aiAssistant', icon: <MicIcon /> },
      { id: 'activity',     label: 'Activity Log', i18nKey: 'nav.activity',    icon: <ClockIcon /> },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'settings', label: 'Settings', i18nKey: 'nav.settings', icon: <SettingsIcon /> },
    ],
  },
];

const MOBILE_TAB_ITEMS: { id: Page; key: string; matchPages?: Page[]; icon: React.ReactNode }[] = [
  { id: 'overview',     key: 'nav.overview',    icon: <DashboardIcon /> },
  { id: 'sales',        key: 'nav.sales',       matchPages: ['sale-detail'], icon: <SalesIcon /> },
  { id: 'ai-assistant', key: 'nav.aiAssistant', icon: <MicIcon /> },
  { id: 'inventory',    key: 'nav.inventory',   matchPages: ['product-detail', 'add-product', 'upload-stock'], icon: <BoxIcon /> },
  { id: 'khata',        key: 'nav.khata',       matchPages: ['customer-detail'], icon: <BookIcon /> },
];

export default function Sidebar() {
  const { page, navigate, products, customers } = useApp();
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('dukaanai_sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    const onOpenNav = () => setMobileOpen(true);
    window.addEventListener('dukaanai:open-nav', onOpenNav);
    return () => window.removeEventListener('dukaanai:open-nav', onOpenNav);
  }, []);

  const toggleCollapse = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('dukaanai_sidebar_collapsed', String(next));
      return next;
    });
  };

  const lowStockCount = products.filter(p => p.quantity <= p.minStock).length;
  const debtorsCount = customers.filter(c => c.balance > 0).length;

  const shopDisplay = user?.shopName || t('common.appName');
  const initials = (user?.shopName || user?.fullName || 'DS')
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const isItemActive = (item: NavItem) =>
    page === item.id || (item.matchPages ? item.matchPages.includes(page) : false);

  const getBadge = (id: Page) => {
    if (id === 'inventory' && lowStockCount > 0) {
      return { count: lowStockCount, tone: 'bg-[#F97316]/25 text-[#FED7AA]' };
    }
    if (id === 'khata' && debtorsCount > 0) {
      return { count: debtorsCount, tone: 'bg-white/15 text-[#D1FAE5]' };
    }
    return null;
  };

  const renderRailContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <aside
        className={`${
          isCompact ? 'w-[76px]' : 'w-[244px]'
        } flex-shrink-0 flex flex-col h-full bg-gradient-to-b from-[#032B21] via-[#053B2E] to-[#064A39] text-white transition-[width] duration-200 ease-out select-none border-r border-white/10`}
      >
        {/* Brand Logo Header */}
        <div className={`pt-5 pb-4 flex items-center ${isCompact ? 'justify-center px-2' : 'justify-between px-4'}`}>
          <button
            type="button"
            onClick={() => { navigate('overview'); if (isMobile) setMobileOpen(false); }}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
            title={t('common.appName')}
          >
            {/* Storefront Icon Mark matching reference */}
            <div className="w-10 h-10 rounded-[11px] bg-white/10 border border-white/15 flex items-center justify-center flex-shrink-0 shadow-sm">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 10h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9z" fill="#ECFDF5" />
                <path d="M3 7l2-3.5h14L21 7v2.5a1.5 1.5 0 0 1-3 0 1.5 1.5 0 0 1-3 0 1.5 1.5 0 0 1-3 0 1.5 1.5 0 0 1-3 0 1.5 1.5 0 0 1-3 0V7z" fill="#10B981" />
                <rect x="9.5" y="14" width="5" height="7" rx="1" fill="#057A55" />
              </svg>
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="text-white font-bold text-[16px] tracking-tight leading-none truncate">
                  {t('common.appName')}
                </p>
                <p className="text-[#99C2B3] text-[11px] leading-tight mt-1 truncate">
                  Your Shop, Just Talk
                </p>
              </div>
            )}
          </button>

          {!isMobile && !isCompact && (
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#99C2B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {!isMobile && isCompact && (
          <div className="px-2 pb-3 flex justify-center">
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-9 h-7 rounded-[7px] flex items-center justify-center text-[#99C2B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}

        {/* Categorized Navigation Links */}
        <nav className="flex-1 px-3 py-1 flex flex-col gap-4 overflow-y-auto" aria-label="Main navigation">
          {NAV_GROUPS.map((group, groupIdx) => (
            <div key={group.title} className={`flex flex-col gap-1 ${groupIdx > 0 ? 'pt-3 border-t border-white/10' : ''}`}>
              {!isCompact && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#7DB09D]">
                  {group.title}
                </p>
              )}
              {group.items.map(item => {
                const active = isItemActive(item);
                const badge = getBadge(item.id);
                const displayLabel =
                  item.id === 'overview'
                    ? 'Dashboard'
                    : item.id === 'sales'
                    ? 'Sales & POS'
                    : item.id === 'khata'
                    ? 'Khata (Credits)'
                    : item.id === 'activity'
                    ? 'Activity Log'
                    : t(item.i18nKey, { defaultValue: item.label });

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { navigate(item.id); if (isMobile) setMobileOpen(false); }}
                    aria-current={active ? 'page' : undefined}
                    title={isCompact ? displayLabel : undefined}
                    className={`relative w-full flex items-center ${isCompact ? 'justify-center px-2' : 'justify-between px-3.5'} py-2.5 rounded-[11px] text-[13.5px] font-medium transition-all duration-150 cursor-pointer text-left group
                      ${active
                        ? 'bg-gradient-to-r from-[#0C6E52] to-[#0A5A43] text-white shadow-[0_2px_10px_rgba(3,43,33,0.35),inset_0_1px_0_rgba(255,255,255,0.14)]'
                        : 'text-[#B2CFC5] hover:bg-white/[0.07] hover:text-white'
                      }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className={`w-4 h-4 flex-shrink-0 transition-colors ${active ? 'text-white' : 'text-[#84B3A2] group-hover:text-white'}`} aria-hidden="true">
                        {item.icon}
                      </span>
                      {!isCompact && <span className="truncate">{displayLabel}</span>}
                    </span>
                    {!isCompact && badge && (
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${badge.tone}`}>
                        {badge.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Insights Promo Card + Active Shop Footer */}
        <div className="px-3 pb-4 pt-2 flex flex-col gap-3">
          {!isCompact && (
            <div className="rounded-[14px] p-3.5 bg-white/[0.07] border border-white/10 text-center space-y-2.5">
              <div className="w-9 h-9 rounded-[10px] bg-[#10B981]/20 border border-[#34D399]/30 mx-auto flex items-center justify-center text-[#34D399]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              </div>
              <p className="text-[11.5px] font-medium text-[#D6EDE4] leading-snug">
                Grow Your Business Smarter with DukaanSaathi
              </p>
              <button
                type="button"
                onClick={() => { navigate('ai-assistant'); if (isMobile) setMobileOpen(false); }}
                className="w-full py-1.5 px-3 rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#34D399] hover:to-[#10B981] text-white text-xs font-semibold transition-all cursor-pointer shadow-sm"
              >
                Get Insights →
              </button>
            </div>
          )}

          {/* Active Shop Footer Card */}
          <div className={`px-2.5 py-2 flex items-center ${isCompact ? 'justify-center' : 'justify-between gap-2'} rounded-[12px] bg-white/[0.06] border border-white/10`}>
            <button
              type="button"
              onClick={() => { navigate('settings'); if (isMobile) setMobileOpen(false); }}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
              title={shopDisplay}
            >
              <div className="w-8 h-8 rounded-full bg-[#10B981]/25 border border-[#34D399]/40 flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">
                {initials}
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="text-white text-xs font-semibold truncate">{shopDisplay}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
                    <span className="text-[#99C2B3] text-[10.5px]">{t('common.online')}</span>
                  </div>
                </div>
              )}
            </button>

            {!isCompact && (
              <button
                type="button"
                onClick={logout}
                title={t('nav.signOut')}
                aria-label={t('nav.signOut')}
                className="text-[#99C2B3] hover:text-white p-1.5 rounded-[8px] hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M10 11l3-3-3-3M13 8H5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  };

  return (
    <>
      <div className="hidden md:flex h-screen sticky top-0 no-print">
        {renderRailContent(false)}
      </div>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex no-print">
          <div
            className="absolute inset-0 bg-[#032B21]/55 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full animate-slide-up">
            {renderRailContent(true)}
          </div>
        </div>
      )}

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DCE7E1] px-1 py-1.5 flex items-center justify-around no-print"
      >
        {MOBILE_TAB_ITEMS.map(item => {
          const active = page === item.id || (item.matchPages ? item.matchPages.includes(page) : false);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-[9px] min-w-[56px] transition-colors cursor-pointer ${
                active ? 'text-[#057A55] bg-[#ECFDF5]' : 'text-[#5A7168] hover:text-[#0F241D]'
              }`}
            >
              <span className="w-4 h-4" aria-hidden="true">{item.icon}</span>
              <span className="text-[10px] font-semibold truncate max-w-[60px]">{t(item.key)}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function DashboardIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <path d="M2.5 7L8 2.2 13.5 7v6a1 1 0 0 1-1 1h-3V9.5h-3V14h-3a1 1 0 0 1-1-1V7z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
function SalesIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <path d="M2 2.5h1.6l1.4 7h7.3l1.4-4.8H4.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.2" cy="12.8" r="1.1" fill="currentColor" />
      <circle cx="11.5" cy="12.8" r="1.1" fill="currentColor" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <path d="M2 5l6-3 6 3v6l-6 3-6-3V5z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 8v6M2 5l6 3 6-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function BookIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <path d="M3 2h8.5a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 5.5h5M5 8h5M5 10.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
function WalletIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <rect x="1.5" y="4" width="13" height="9.5" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
      <path d="M1.5 7h13" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11.5" cy="10.2" r="1" fill="currentColor" />
      <path d="M4 2h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 4.8V8l2.2 1.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function SettingsIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
      <circle cx="8" cy="8" r="2.3" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
