import { useState, useEffect, useRef } from 'react';
import { useApp, fmt, fmtDate } from '../store';
import { Badge } from './ui';

export default function SearchOverlay() {
  const { searchOpen, setSearchOpen, products, customers, sales, navigate } = useApp();
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setTimeout(() => ref.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setSearchOpen]);

  if (!searchOpen) return null;

  const q = query.trim().toLowerCase();
  const matchedProducts = q
    ? products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)).slice(0, 5)
    : [];
  const matchedCustomers = q
    ? customers.filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q))).slice(0, 4)
    : [];
  const matchedSales = q
    ? sales.filter(s => s.customer.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)).slice(0, 4)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={() => setSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div className="absolute inset-0 bg-[#032B21]/45 backdrop-blur-[2px] animate-fade-in" />
      <div
        className="relative bg-white rounded-[18px] w-full max-w-[580px] saas-popover border border-[#DCE7E1] animate-slide-up overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2ECE7]">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-[#057A55] flex-shrink-0">
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={ref}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search products, customers, invoices, or jump to a page…"
            className="flex-1 text-sm text-[#0F241D] bg-transparent outline-none placeholder-[#8AA197]"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="text-[11px] font-medium text-[#5A7168] border border-[#DCE7E1] bg-[#F3F7F5] rounded-[6px] px-2 py-0.5 hover:border-[#BDD2C7] transition-colors cursor-pointer"
          >
            Esc
          </button>
        </div>

        {!q && (
          <div className="p-4 space-y-4">
            <div>
              <p className="text-[11px] text-[#5A7168] font-semibold uppercase tracking-wider mb-2.5">
                Quick Shortcuts
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'POS & Sales Billing', page: 'sales' as const },
                  { label: 'Add New Product', page: 'add-product' as const },
                  { label: 'Khata Credit Ledger', page: 'khata' as const },
                  { label: 'Voice AI Assistant', page: 'ai-assistant' as const },
                ].map(item => (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => { setSearchOpen(false); navigate(item.page); }}
                    className="flex items-center justify-between px-3 py-2.5 rounded-[10px] border border-[#E2ECE7] bg-[#F6FAF8] hover:bg-[#ECFDF5] hover:border-[#A7F3D0] text-xs font-medium text-[#0F241D] transition-all cursor-pointer text-left"
                  >
                    <span>{item.label}</span>
                    <span className="text-[#057A55]">→</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] text-[#5A7168] font-semibold uppercase tracking-wider mb-2.5">
                Ask DukaanSaathi AI
              </p>
              <div className="flex flex-wrap gap-2">
                {['How much rice is left?', 'Who owes me money?', "Today's sales total?"].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setSearchOpen(false); navigate('ai-assistant'); }}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-[#057A55] bg-[#ECFDF5] border border-[#A7F3D0] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {q && (
          <div className="max-h-96 overflow-y-auto divide-y divide-[#EDF4F0]">
            {matchedProducts.length > 0 && (
              <div className="p-2.5">
                <p className="text-[11px] text-[#5A7168] font-semibold uppercase tracking-wider px-2.5 py-1">
                  Products
                </p>
                {matchedProducts.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setSearchOpen(false); navigate('product-detail', { selectedProductId: p.id }); }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-[9px] hover:bg-[#F3F8F5] transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0F241D]">{p.name}</p>
                      <p className="text-xs text-[#6B8279]">{p.category} · {fmt(p.price)}/{p.unit}</p>
                    </div>
                    <Badge variant={p.quantity === 0 ? 'error' : p.quantity <= p.minStock ? 'warning' : 'success'}>
                      {p.quantity} {p.unit}
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            {matchedCustomers.length > 0 && (
              <div className="p-2.5">
                <p className="text-[11px] text-[#5A7168] font-semibold uppercase tracking-wider px-2.5 py-1">
                  Customers
                </p>
                {matchedCustomers.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setSearchOpen(false); navigate('customer-detail', { selectedCustomerId: c.id }); }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-[9px] hover:bg-[#F3F8F5] transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0F241D]">{c.name}</p>
                      {c.phone && <p className="text-xs text-[#6B8279]">{c.phone}</p>}
                    </div>
                    {c.balance > 0 ? (
                      <span className="text-xs font-semibold text-[#EA580C] tabular-nums">{fmt(c.balance)} due</span>
                    ) : (
                      <Badge variant="success">Clear</Badge>
                    )}
                  </button>
                ))}
              </div>
            )}

            {matchedSales.length > 0 && (
              <div className="p-2.5">
                <p className="text-[11px] text-[#5A7168] font-semibold uppercase tracking-wider px-2.5 py-1">
                  Sales &amp; Invoices
                </p>
                {matchedSales.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setSearchOpen(false); navigate('sale-detail', { selectedSaleId: s.id }); }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-[9px] hover:bg-[#F3F8F5] transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0F241D]">{s.customer}</p>
                      <p className="text-xs text-[#6B8279]">#{s.id.slice(0, 8)} · {fmtDate(s.date)}</p>
                    </div>
                    <span className="text-sm font-semibold text-[#0F241D] tabular-nums">{fmt(s.total)}</span>
                  </button>
                ))}
              </div>
            )}

            {matchedProducts.length === 0 && matchedCustomers.length === 0 && matchedSales.length === 0 && (
              <div className="p-10 text-center text-sm text-[#6B8279]">
                No matching products, customers, or sales for &ldquo;{query}&rdquo;
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
