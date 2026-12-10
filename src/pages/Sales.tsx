import { useState, useMemo } from 'react';
import { useApp, fmt, fmtDate, Sale, Product } from '../store';
import {
  PageContainer,
  Button,
  Card,
  KPICard,
  StatusBadge,
  Badge,
  SectionHeader,
  Tabs,
  EmptyState,
  SearchInput,
  Avatar,
  Modal,
  Input,
} from '../components/ui';
import { useTranslation } from 'react-i18next';

type Filter = 'today' | 'week' | 'month' | 'all';

function filterSales(sales: Sale[], filter: Filter): Sale[] {
  const now = new Date();
  return sales.filter(s => {
    const d = s.date;
    if (filter === 'today') {
      return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (filter === 'week') return now.getTime() - d.getTime() < 7 * 86400000;
    if (filter === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });
}

export default function Sales() {
  const { sales, navigate } = useApp();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>('today');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partial' | 'credit'>('all');
  const [showPOS, setShowPOS] = useState(false);

  const periodFiltered = useMemo(() => filterSales(sales, filter), [sales, filter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodFiltered.filter(s => {
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchQuery =
        !q ||
        s.customer.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.items.some(i => i.product.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [periodFiltered, search, statusFilter]);

  const total = periodFiltered.reduce((a, s) => a + s.total, 0);
  const received = periodFiltered.reduce((a, s) => a + s.received, 0);
  const credit = periodFiltered.reduce((a, s) => a + s.outstanding, 0);

  if (showPOS) return <PosBilling onBack={() => setShowPOS(false)} />;

  return (
    <PageContainer>
      <SectionHeader
        title={t('sales.title')}
        subtitle="Manage POS bills, track collections, and review customer receipts."
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => navigate('ai-assistant')}>
              Voice AI Sale
            </Button>
            <Button variant="primary" onClick={() => setShowPOS(true)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              {t('sales.newSale')} / POS
            </Button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KPICard
          label={t('sales.salesTotal')}
          value={fmt(total)}
          sub={`${periodFiltered.length} bill${periodFiltered.length === 1 ? '' : 's'} in period`}
          accent="emerald"
          sparkline
        />
        <KPICard
          label={t('sales.received')}
          value={fmt(received)}
          sub={total > 0 ? `${Math.round((received / total) * 100)}% collection rate` : 'No collections'}
          accent="blue"
          sparkline
        />
        <KPICard
          label={t('sales.onCredit')}
          value={fmt(credit)}
          sub="Added to customer Khata"
          accent={credit > 0 ? 'orange' : 'purple'}
        />
        <KPICard
          label={t('sales.transactionsCount')}
          value={String(periodFiltered.length)}
          sub={periodFiltered.length > 0 ? `Avg ${fmt(Math.round(total / periodFiltered.length))}/bill` : 'No bills'}
          accent="purple"
        />
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Tabs
          tabs={[
            { id: 'today', label: t('sales.filterToday') },
            { id: 'week', label: t('sales.filterWeek') },
            { id: 'month', label: t('sales.filterMonth') },
            { id: 'all', label: t('sales.filterAll') },
          ]}
          active={filter}
          onChange={id => setFilter(id as Filter)}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-[#DCE7E1] rounded-[10px] p-1">
            {(['all', 'paid', 'partial', 'credit'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-[7px] text-xs font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === st ? 'bg-[#032B21] text-white' : 'text-[#5A7168] hover:text-[#0F241D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search customer, item, or ID…"
            className="sm:w-64"
          />
        </div>
      </div>

      {/* Sales Table / Mobile List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>
          }
          title={t('sales.noSalesYet')}
          description={t('sales.noSalesDesc')}
          action={<Button onClick={() => setShowPOS(true)}>Open POS Billing</Button>}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="hidden md:grid grid-cols-[110px_1.2fr_1.4fr_80px_100px_100px_100px] gap-4 px-5 py-3 bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider">
            <span>{t('sales.time')}</span>
            <span>{t('sales.customer')}</span>
            <span>{t('sales.items')}</span>
            <span>Mode</span>
            <span className="text-right">{t('sales.amount')}</span>
            <span className="text-right">{t('sales.received')}</span>
            <span className="text-right">{t('sales.status')}</span>
          </div>
          <div className="divide-y divide-[#EDF4F0]">
            {filtered.map(sale => (
              <button
                key={sale.id}
                type="button"
                onClick={() => navigate('sale-detail', { selectedSaleId: sale.id })}
                className="w-full hover:bg-[#F4F8F6] transition-colors text-left cursor-pointer"
              >
                {/* Desktop row */}
                <div className="hidden md:grid grid-cols-[110px_1.2fr_1.4fr_80px_100px_100px_100px] gap-4 px-5 py-3.5 items-center">
                  <span className="text-xs text-[#5A7168] tabular-nums">{fmtDate(sale.date)}</span>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={sale.customer} size="sm" />
                    <span className="text-sm font-medium text-[#0F241D] truncate">{sale.customer}</span>
                  </div>
                  <span className="text-xs text-[#3E5C51] truncate">
                    {sale.items.map(i => `${i.product} × ${i.quantity} ${i.unit}`).join(', ')}
                  </span>
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-[5px] text-[10px] font-semibold uppercase bg-[#EDF4F0] text-[#3E5C51]">
                      {sale.paymentMode}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-[#0F241D] text-right tabular-nums">{fmt(sale.total)}</span>
                  <span className="text-sm text-[#059669] font-medium text-right tabular-nums">{fmt(sale.received)}</span>
                  <div className="flex justify-end">
                    <StatusBadge status={sale.status} />
                  </div>
                </div>

                {/* Mobile card */}
                <div className="md:hidden p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={sale.customer} size="sm" />
                      <span className="text-sm font-semibold text-[#0F241D] truncate">{sale.customer}</span>
                    </div>
                    <span className="text-sm font-bold text-[#0F241D] tabular-nums">{fmt(sale.total)}</span>
                  </div>
                  <p className="text-xs text-[#5A7168] truncate">
                    {sale.items.map(i => `${i.quantity} ${i.unit} ${i.product}`).join(', ')} · {fmtDate(sale.date)}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#EDF4F0] text-xs">
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-[#5A7168]">
                        {t('sales.received')}: <strong className="text-[#059669]">{fmt(sale.received)}</strong>
                      </span>
                      {sale.outstanding > 0 && (
                        <span className="text-[#5A7168]">
                          Due: <strong className="text-[#EA580C]">{fmt(sale.outstanding)}</strong>
                        </span>
                      )}
                    </div>
                    <StatusBadge status={sale.status} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </PageContainer>
  );
}

// ── POS Billing Interface ─────────────────────────────────────────────────────
interface CartLine {
  key: string;
  product: string;
  unit: string;
  quantity: number;
  price: number;
  maxStock?: number;
}

function PosBilling({ onBack }: { onBack: () => void }) {
  const { customers, products, addSale, addCustomer, navigate, showToast } = useApp();

  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartLine[]>([]);

  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [discountPct, setDiscountPct] = useState('');
  const [receivedInput, setReceivedInput] = useState('');
  const [receivedTouched, setReceivedTouched] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card'>('cash');

  const [reviewOpen, setReviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [addingCust, setAddingCust] = useState(false);

  const [customItemOpen, setCustomItemOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('pcs');
  const [customPrice, setCustomPrice] = useState('');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
    return ['All', ...cats];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter(p => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchQuery = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, catalogSearch, selectedCategory]);

  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const discountRate = Math.min(100, Math.max(0, parseFloat(discountPct) || 0));
  const discountAmount = Math.round(subtotal * discountRate * 100) / 10000;
  const netTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const receivedNum = receivedTouched ? Math.max(0, parseFloat(receivedInput) || 0) : netTotal;
  const outstanding = Math.max(0, Math.round((netTotal - receivedNum) * 100) / 100);

  function addToCart(p: Product) {
    setCart(prev => {
      const existing = prev.find(i => i.product.toLowerCase() === p.name.toLowerCase());
      if (existing) {
        return prev.map(i => (i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key: p.id,
          product: p.name,
          unit: p.unit,
          quantity: 1,
          price: p.price,
          maxStock: p.quantity,
        },
      ];
    });
  }

  function updateCartQty(key: string, delta: number) {
    setCart(prev =>
      prev
        .map(item =>
          item.key === key ? { ...item, quantity: Math.max(0, Math.round((item.quantity + delta) * 100) / 100) } : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  function setCartQtyDirect(key: string, val: string) {
    const qty = parseFloat(val);
    setCart(prev =>
      prev.map(item => (item.key === key ? { ...item, quantity: isNaN(qty) ? 0 : Math.max(0, qty) } : item))
    );
  }

  function setCartPriceDirect(key: string, val: string) {
    const price = parseFloat(val);
    setCart(prev =>
      prev.map(item => (item.key === key ? { ...item, price: isNaN(price) ? 0 : Math.max(0, price) } : item))
    );
  }

  function handleAddCustomItem(e: React.FormEvent) {
    e.preventDefault();
    const qty = parseFloat(customQty) || 1;
    const price = parseFloat(customPrice) || 0;
    if (!customName.trim() || price <= 0) {
      showToast('error', 'Enter a valid item name and price.');
      return;
    }
    setCart(prev => [
      ...prev,
      {
        key: 'custom_' + Date.now(),
        product: customName.trim(),
        unit: customUnit,
        quantity: qty,
        price,
      },
    ]);
    setCustomName('');
    setCustomQty('1');
    setCustomPrice('');
    setCustomItemOpen(false);
  }

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!newCustName.trim()) return;
    setAddingCust(true);
    try {
      await addCustomer(newCustName.trim(), newCustPhone.trim() || undefined);
      setCustomerName(newCustName.trim());
      setNewCustName('');
      setNewCustPhone('');
      setNewCustomerOpen(false);
    } finally {
      setAddingCust(false);
    }
  }

  function validateCheckout() {
    const validItems = cart.filter(i => i.quantity > 0 && i.price >= 0);
    if (validItems.length === 0) {
      showToast('error', 'Add at least one item to the bill.');
      return false;
    }
    if (!customerName.trim()) {
      showToast('error', 'Please select or enter a customer name.');
      return false;
    }
    return true;
  }

  async function handleCheckout() {
    setSaving(true);
    try {
      const factor = subtotal > 0 ? netTotal / subtotal : 1;
      const validItems = cart.filter(i => i.quantity > 0);
      const saleItems = validItems.map(i => {
        const effectiveUnitPrice = Math.round(i.price * factor * 100) / 100;
        return {
          product: i.product,
          quantity: i.quantity,
          unit: i.unit,
          price: effectiveUnitPrice,
          total: Math.round(i.quantity * effectiveUnitPrice * 100) / 100,
        };
      });

      const created = await addSale({
        customer: customerName.trim() || 'Walk-in Customer',
        items: saleItems,
        total: netTotal,
        received: receivedNum,
        outstanding,
        status: outstanding > 0 ? (receivedNum > 0 ? 'partial' : 'credit') : 'paid',
        paymentMode,
      });
      setReviewOpen(false);
      navigate('sale-detail', { selectedSaleId: created.id });
    } catch {
      // toast handled by addSale
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer maxWidth="max-w-[1360px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DCE7E1]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to sales"
            className="w-9 h-9 rounded-[10px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#3E5C51] hover:text-[#0F241D] hover:border-[#BDD2C7] transition-colors cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#0F241D] tracking-tight">POS Billing Counter</h1>
            <p className="text-xs text-[#5A7168]">Select products, apply discount, and record payment or Khata credit.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCustomItemOpen(true)}>
            + Custom Item
          </Button>
          <Button variant="ghost" size="sm" onClick={onBack}>
            View Sales Ledger
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <SearchInput
            value={catalogSearch}
            onChange={setCatalogSearch}
            placeholder="Search products by name or category…"
          />

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#032B21] text-white'
                    : 'bg-white border border-[#DCE7E1] text-[#3E5C51] hover:border-[#BDD2C7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M2 6l8-4 8 4v8l-8 4-8-4V6z" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              }
              title="No matching products"
              description="Add products to inventory or add a custom line item to this bill."
              action={
                <Button size="sm" variant="secondary" onClick={() => setCustomItemOpen(true)}>
                  + Add Custom Item
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProducts.map(p => {
                const inCart = cart.find(i => i.product.toLowerCase() === p.name.toLowerCase());
                const isOut = p.quantity <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addToCart(p)}
                    className={`saas-card rounded-[14px] p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      inCart ? 'border-[#057A55] ring-2 ring-[#ECFDF5]' : 'hover:border-[#BDD2C7]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#0F241D] truncate">{p.name}</p>
                        {inCart && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#057A55] text-white tabular-nums">
                            ×{inCart.quantity}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5A7168] mt-0.5">{p.category}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-sm font-bold text-[#0F241D] tabular-nums">
                          {fmt(p.price)}<span className="text-xs font-normal text-[#5A7168]">/{p.unit}</span>
                        </span>
                        <Badge variant={isOut ? 'error' : p.quantity <= p.minStock ? 'warning' : 'success'}>
                          {p.quantity} {p.unit}
                        </Badge>
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-[10px] bg-[#ECFDF5] text-[#057A55] flex items-center justify-center font-bold text-base flex-shrink-0">
                      +
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Card padding="none" className="lg:col-span-5 sticky top-[76px] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EDF4F0] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F241D]">Current Bill</h2>
              <p className="text-xs text-[#5A7168]">{cart.length} item{cart.length === 1 ? '' : 's'} in cart</p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-medium text-[#E11D48] hover:underline cursor-pointer"
              >
                Clear cart
              </button>
            )}
          </div>

          <div className="p-5 space-y-5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#233B32] uppercase tracking-wider">Customer</label>
                <button
                  type="button"
                  onClick={() => setNewCustomerOpen(true)}
                  className="text-xs font-semibold text-[#057A55] hover:underline cursor-pointer"
                >
                  + New Customer
                </button>
              </div>
              <select
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full border border-[#DCE7E1] rounded-[10px] bg-white text-[#0F241D] text-sm px-3 py-2 focus:outline-none focus:border-[#059669]"
              >
                <option value="Walk-in Customer">Walk-in Customer</option>
                {customers.map(c => (
                  <option key={c.id} value={c.name}>
                    {c.name} {c.balance > 0 ? `(Due: ${fmt(c.balance)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {cart.length === 0 ? (
              <div className="py-8 px-4 rounded-[12px] border border-dashed border-[#C5D8CE] bg-[#F4F8F6] text-center">
                <p className="text-xs font-medium text-[#3E5C51]">Tap any product on the left to add it to the bill</p>
              </div>
            ) : (
              <div className="divide-y divide-[#EDF4F0] max-h-64 overflow-y-auto border border-[#DCE7E1] rounded-[10px]">
                {cart.map(item => (
                  <div key={item.key} className="p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F241D] truncate">{item.product}</span>
                      <span className="text-sm font-bold text-[#0F241D] tabular-nums">
                        {fmt(Math.round(item.quantity * item.price * 100) / 100)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, -1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 rounded-[7px] border border-[#DCE7E1] bg-[#F4F8F6] hover:bg-[#EDF4F0] text-sm font-semibold cursor-pointer"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={item.quantity}
                          onChange={e => setCartQtyDirect(item.key, e.target.value)}
                          className="w-14 text-center text-xs font-semibold border border-[#DCE7E1] rounded-[7px] py-1 tabular-nums"
                        />
                        <span className="text-[11px] text-[#5A7168] px-1">{item.unit}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 rounded-[7px] border border-[#DCE7E1] bg-[#F4F8F6] hover:bg-[#EDF4F0] text-sm font-semibold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#5A7168]">₹</span>
                        <input
                          type="number"
                          min="0"
                          value={item.price}
                          onChange={e => setCartPriceDirect(item.key, e.target.value)}
                          className="w-16 text-right text-xs font-medium border border-[#DCE7E1] rounded-[7px] px-1.5 py-1 tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-[#EDF4F0]">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Discount (%)"
                  type="number"
                  min="0"
                  max="100"
                  value={discountPct}
                  onChange={e => setDiscountPct(e.target.value)}
                  placeholder="0"
                />
                <Input
                  label="Received (₹)"
                  type="number"
                  min="0"
                  value={receivedTouched ? receivedInput : String(netTotal)}
                  onChange={e => {
                    setReceivedTouched(true);
                    setReceivedInput(e.target.value);
                  }}
                  placeholder="0"
                />
              </div>

              {netTotal > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[#5A7168]">Quick fill:</span>
                  {[
                    { label: 'Full Paid', val: netTotal },
                    { label: '50%', val: Math.round(netTotal / 2) },
                    { label: 'Full Credit (₹0)', val: 0 },
                  ].map(preset => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setReceivedTouched(true);
                        setReceivedInput(String(preset.val));
                      }}
                      className="px-2 py-1 rounded-[6px] text-[11px] font-medium bg-[#EDF4F0] hover:bg-[#DCE7E1] text-[#233B32] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-[#233B32] block mb-1.5">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'upi', 'card'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMode(m)}
                      className={`py-2 rounded-[9px] text-xs font-semibold border transition-all uppercase cursor-pointer ${
                        paymentMode === m
                          ? 'bg-[#032B21] text-white border-[#032B21]'
                          : 'bg-white text-[#3E5C51] border-[#DCE7E1] hover:border-[#BDD2C7]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#F4F8F6] border border-[#DCE7E1] rounded-[11px] p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#5A7168]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{fmt(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#059669]">
                    <span>Discount ({discountRate}%)</span>
                    <span className="tabular-nums">−{fmt(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#0F241D] pt-1.5 border-t border-[#DCE7E1]">
                  <span>Net Payable</span>
                  <span className="tabular-nums">{fmt(netTotal)}</span>
                </div>
                {outstanding > 0 && (
                  <div className="flex justify-between text-xs font-semibold text-[#EA580C] pt-1">
                    <span>Khata Credit Due</span>
                    <span className="tabular-nums">{fmt(outstanding)}</span>
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={cart.length === 0}
                onClick={() => { if (validateCheckout()) setReviewOpen(true); }}
              >
                Checkout &amp; Review Bill ({fmt(netTotal)})
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title="Confirm & Record Bill" width="sm">
        <div className="space-y-4">
          <div className="bg-[#F4F8F6] border border-[#DCE7E1] rounded-[11px] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5A7168]">Customer</span>
              <span className="font-semibold text-[#0F241D]">{customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A7168]">Items</span>
              <span className="font-medium text-[#0F241D]">{cart.length} line item(s)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A7168]">Payment Mode</span>
              <span className="font-semibold uppercase text-[#0F241D]">{paymentMode}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#DCE7E1] text-sm font-bold">
              <span>Net Total</span>
              <span className="tabular-nums">{fmt(netTotal)}</span>
            </div>
            <div className="flex justify-between text-[#059669] font-semibold">
              <span>Received Now</span>
              <span className="tabular-nums">{fmt(receivedNum)}</span>
            </div>
            {outstanding > 0 && (
              <div className="flex justify-between text-[#EA580C] font-semibold">
                <span>Added to Khata</span>
                <span className="tabular-nums">{fmt(outstanding)}</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setReviewOpen(false)}>Back</Button>
            <Button variant="primary" className="flex-1" onClick={handleCheckout} loading={saving}>Confirm Sale</Button>
          </div>
        </div>
      </Modal>

      <Modal open={newCustomerOpen} onClose={() => setNewCustomerOpen(false)} title="Add New Customer" width="sm">
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <Input
            label="Customer Name *"
            value={newCustName}
            onChange={e => setNewCustName(e.target.value)}
            placeholder="e.g. Ramesh Kumar"
            autoFocus
            required
          />
          <Input
            label="Phone Number (Optional)"
            value={newCustPhone}
            onChange={e => setNewCustPhone(e.target.value)}
            placeholder="e.g. 9876543210"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setNewCustomerOpen(false)}>Cancel</Button>
            <Button type="submit" loading={addingCust}>Add Customer</Button>
          </div>
        </form>
      </Modal>

      <Modal open={customItemOpen} onClose={() => setCustomItemOpen(false)} title="Add Custom Line Item" width="sm">
        <form onSubmit={handleAddCustomItem} className="space-y-4">
          <Input
            label="Item Name *"
            value={customName}
            onChange={e => setCustomName(e.target.value)}
            placeholder="e.g. Loose Masala Packet"
            autoFocus
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <Input
              label="Qty"
              type="number"
              step="any"
              min="0.1"
              value={customQty}
              onChange={e => setCustomQty(e.target.value)}
            />
            <Input label="Unit" value={customUnit} onChange={e => setCustomUnit(e.target.value)} />
            <Input
              label="Rate (₹)"
              type="number"
              min="0"
              value={customPrice}
              onChange={e => setCustomPrice(e.target.value)}
              required
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setCustomItemOpen(false)}>Cancel</Button>
            <Button type="submit">Add to Bill</Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
}
