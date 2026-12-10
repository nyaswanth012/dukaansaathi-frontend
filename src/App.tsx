import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './store';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ToastContainer from './components/Toast';
import SearchOverlay from './components/SearchOverlay';
import Dashboard from './pages/Dashboard';
import Sales from './pages/Sales';
import SaleDetail from './pages/SaleDetail';
import Inventory, { ProductDetail, AddProduct } from './pages/Inventory';
import Khata, { CustomerDetail } from './pages/Khata';
import Payments from './pages/Payments';
import AIAssistant from './pages/AIAssistant';
import Activity from './pages/Activity';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';
import TermsOfService from './pages/TermsOfService';
import PrivacyPolicy from './pages/PrivacyPolicy';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function AppContent() {
  const { page, navigate, loadingData, refreshData } = useApp();
  const [lastSynced, setLastSynced] = useState<Date>(new Date());

  useEffect(() => {
    const density = localStorage.getItem('dukaanai_density') || 'comfortable';
    document.documentElement.dataset.density = density;
  }, []);

  useEffect(() => {
    if (!loadingData) {
      setLastSynced(new Date());
    }
  }, [loadingData]);

  const pages: Record<string, React.ReactNode> = {
    overview: <Dashboard />,
    sales: <Sales />,
    'sale-detail': <SaleDetail />,
    inventory: <Inventory />,
    'product-detail': <ProductDetail />,
    'add-product': <AddProduct />,
    khata: <Khata />,
    'customer-detail': <CustomerDetail />,
    payments: <Payments />,
    'ai-assistant': <AIAssistant />,
    activity: <Activity />,
    settings: <Settings />,
    'terms-of-service': <TermsOfService onBack={() => navigate('settings')} />,
    'privacy-policy': <PrivacyPolicy onBack={() => navigate('settings')} />,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F3F7F5]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {pages[page] ?? <Dashboard />}
        </main>
        {/* Bottom Status Bar matching reference */}
        <footer className="hidden md:flex items-center justify-between px-6 py-2 bg-white border-t border-[#E2ECE7] text-xs text-[#5A7168] no-print flex-shrink-0">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F241D]">
              <span className="w-4 h-4 rounded-full bg-[#059669] text-white inline-flex items-center justify-center text-[10px] font-bold">
                ✓
              </span>
              All systems operational
            </span>
            <span className="text-[#CBDCD4]">|</span>
            <button
              type="button"
              onClick={() => refreshData()}
              className="hover:text-[#057A55] transition-colors cursor-pointer tabular-nums"
              title="Click to sync latest store data"
            >
              Last Sync: {lastSynced.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </button>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" aria-hidden="true">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
          </div>

          <div className="flex items-center gap-2 text-[#4B635A] font-medium">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#057A55" strokeWidth="2.2" aria-hidden="true">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
            <span>DukaanSaathi – Smart Retail. Smarter Growth.</span>
          </div>
        </footer>
      </div>
      <SearchOverlay />
      <ToastContainer />
    </div>
  );
}

function MainRouter() {
  const { isAuthenticated, isLoading } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F7F5]">
        <div className="flex flex-col items-center gap-3.5">
          <div className="w-11 h-11 rounded-[12px] bg-[#032B21] flex items-center justify-center shadow-sm">
            <div className="w-5 h-5 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-[#0F241D]">DukaanSaathi</p>
            <p className="text-xs text-[#5A7168] mt-0.5">Loading your store workspace…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <Register onSwitchToLogin={() => setAuthView('login')} />;
    }
    return <Login onSwitchToRegister={() => setAuthView('register')} />;
  }

  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="*" element={<MainRouter />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
