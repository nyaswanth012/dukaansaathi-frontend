import { useState, useRef, useMemo } from 'react';
import { useApp, fmt } from '../store';
import {
  PageContainer,
  Button,
  Card,
  KPICard,
  Badge,
  SectionHeader,
  EmptyState,
  Input,
  Select,
  SearchInput,
  Tabs,
  Modal,
} from '../components/ui';
import {
  processStockImage,
  createSampleStockSlipDataUrl,
  ExtractedStockItem,
  OCRProgress,
} from '../api/ocrService';

type StockFilter = 'all' | 'low' | 'out';
type ViewMode = 'products' | 'categories';

function getCategoryAccent(category: string) {
  const c = (category || '').toLowerCase();
  if (c.includes('grain') || c.includes('staple')) return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
  if (c.includes('pulse')) return 'bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]';
  if (c.includes('oil')) return 'bg-[#FEF9C3] text-[#A16207] border-[#FEF08A]';
  if (c.includes('dairy')) return 'bg-[#ECFDF5] text-[#057A55] border-[#A7F3D0]';
  if (c.includes('beverage')) return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  return 'bg-[#EDF4F0] text-[#233B32] border-[#DCE7E1]';
}

export default function Inventory() {
  const { products, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('products');
  const [showUpload, setShowUpload] = useState(false);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, [products]);

  const categorySummaries = useMemo(() => {
    const map = new Map<string, { name: string; count: number; value: number; lowOrOut: number }>();
    for (const p of products) {
      const cat = p.category || 'Other';
      const existing = map.get(cat) || { name: cat, count: 0, value: 0, lowOrOut: 0 };
      existing.count += 1;
      existing.value += p.price * p.quantity;
      if (p.quantity <= p.minStock) existing.lowOrOut += 1;
      map.set(cat, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(p => {
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchFilter =
        filter === 'all' ||
        (filter === 'low' && p.quantity <= p.minStock && p.quantity > 0) ||
        (filter === 'out' && p.quantity === 0);
      return matchSearch && matchCat && matchFilter;
    });
  }, [products, search, categoryFilter, filter]);

  if (showUpload) return <UploadStock onBack={() => setShowUpload(false)} />;

  const lowCount = products.filter(p => p.quantity <= p.minStock && p.quantity > 0).length;
  const outCount = products.filter(p => p.quantity === 0).length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

  return (
    <PageContainer>
      <SectionHeader
        title="Inventory"
        subtitle="Track product stock levels, categories, valuations, and scan inward bills."
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setShowUpload(true)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v9M3 6l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M1 11h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Upload Stock (OCR)
            </Button>
            <Button onClick={() => navigate('add-product')}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Add Product
            </Button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KPICard label="Total Products" value={String(products.length)} sub={`${categories.length - 1} categories`} accent="emerald" />
        <KPICard label="Stock Valuation" value={fmt(Math.round(totalValue))} sub="Retail inventory value" accent="blue" />
        <KPICard label="Low Stock" value={String(lowCount)} sub="Needs replenishment" accent={lowCount > 0 ? 'orange' : 'purple'} />
        <KPICard label="Out of Stock" value={String(outCount)} sub="Unavailable for sale" accent={outCount > 0 ? 'pink' : 'emerald'} />
      </div>

      {/* Filters & View Switcher Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search products by name or category…"
              className="sm:max-w-sm flex-1"
            />
            <div className="flex items-center gap-1 bg-[#EAF2EE] border border-[#DCE7E1] rounded-[10px] p-1 flex-shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('products')}
                className={`px-2.5 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'products' ? 'bg-white text-[#0F241D] shadow-xs' : 'text-[#5A7168] hover:text-[#0F241D]'
                }`}
              >
                Products
              </button>
              <button
                type="button"
                onClick={() => setViewMode('categories')}
                className={`px-2.5 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'categories' ? 'bg-white text-[#0F241D] shadow-xs' : 'text-[#5A7168] hover:text-[#0F241D]'
                }`}
              >
                By Category
              </button>
            </div>
          </div>

          {viewMode === 'products' && (
            <Tabs
              tabs={[
                { id: 'all', label: 'All', count: products.length },
                { id: 'low', label: 'Low Stock', count: lowCount },
                { id: 'out', label: 'Out of Stock', count: outCount },
              ]}
              active={filter}
              onChange={id => setFilter(id as StockFilter)}
            />
          )}
        </div>

        {/* Category Filter Pills (in Products view) */}
        {viewMode === 'products' && categories.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#032B21] text-white'
                    : 'bg-white border border-[#DCE7E1] text-[#3E5C51] hover:border-[#C5D8CE]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Breakdown Grid OR Product List */}
      {viewMode === 'categories' ? (
        categorySummaries.length === 0 ? (
          <EmptyState
            icon={
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M2 6l8-4 8 4v8l-8 4-8-4V6z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            title="No categories yet"
            description="Add products to automatically organize your inventory by category."
            action={<Button onClick={() => navigate('add-product')}>Add product</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorySummaries.map(cat => (
              <Card
                key={cat.name}
                padding="md"
                onClick={() => {
                  setCategoryFilter(cat.name);
                  setViewMode('products');
                }}
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-[11px] border flex items-center justify-center text-xs font-bold flex-shrink-0 ${getCategoryAccent(cat.name)}`}>
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#0F241D] truncate">{cat.name}</h3>
                      <p className="text-xs text-[#5A7168] tabular-nums">
                        {cat.count} product{cat.count === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  {cat.lowOrOut > 0 ? (
                    <Badge variant="warning" dot>{cat.lowOrOut} alert{cat.lowOrOut === 1 ? '' : 's'}</Badge>
                  ) : (
                    <Badge variant="success" dot>Healthy</Badge>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EDF4F0] flex items-center justify-between text-xs">
                  <span className="text-[#5A7168]">
                    Value: <strong className="text-[#0F241D] tabular-nums">{fmt(Math.round(cat.value))}</strong>
                  </span>
                  <span className="font-semibold text-[#057A55]">View items →</span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M2 6l8-4 8 4v8l-8 4-8-4V6z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
          title="No products found"
          description="Add your first product or adjust your search/category filters."
          action={<Button onClick={() => navigate('add-product')}>Add product</Button>}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="hidden md:grid grid-cols-[1.5fr_140px_110px_110px_110px] gap-4 px-5 py-3 bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider">
            <span>Product</span>
            <span>Stock Level</span>
            <span className="text-right">Price</span>
            <span className="text-right">Min Stock</span>
            <span className="text-right">Status</span>
          </div>
          <div className="divide-y divide-[#EDF4F0]">
            {filtered.map(p => {
              const isLow = p.quantity <= p.minStock && p.quantity > 0;
              const isOut = p.quantity === 0;
              const status = isOut ? 'error' : isLow ? 'warning' : 'success';
              const statusLabel = isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock';
              const ratio = p.minStock > 0 ? Math.min(100, Math.round((p.quantity / (p.minStock * 2)) * 100)) : 100;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate('product-detail', { selectedProductId: p.id })}
                  className="w-full hover:bg-[#F4F8F6] transition-colors text-left cursor-pointer"
                >
                  {/* Desktop */}
                  <div className="hidden md:grid grid-cols-[1.5fr_140px_110px_110px_110px] gap-4 px-5 py-3.5 items-center">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-[9px] border flex items-center justify-center text-xs font-bold flex-shrink-0 ${getCategoryAccent(p.category)}`}>
                        {p.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F241D] truncate">{p.name}</p>
                        <p className="text-xs text-[#5A7168] truncate">{p.category}</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className={`text-sm font-bold tabular-nums ${isOut ? 'text-[#DC2626]' : isLow ? 'text-[#B45309]' : 'text-[#0F241D]'}`}>
                        {p.quantity} <span className="text-xs font-normal text-[#5A7168]">{p.unit}</span>
                      </span>
                      <div className="h-1.5 w-24 rounded-full bg-[#EDF4F0] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isOut ? 'bg-[#EF4444]' : isLow ? 'bg-[#F59E0B]' : 'bg-[#10B981]'}`}
                          style={{ width: `${isOut ? 4 : ratio}%` }}
                        />
                      </div>
                    </div>

                    <p className="text-sm font-medium text-[#233B32] text-right tabular-nums">
                      {fmt(p.price)}/{p.unit}
                    </p>
                    <p className="text-xs text-[#5A7168] text-right tabular-nums">
                      {p.minStock} {p.unit}
                    </p>
                    <div className="flex justify-end">
                      <Badge variant={status} dot>{statusLabel}</Badge>
                    </div>
                  </div>

                  {/* Mobile */}
                  <div className="md:hidden p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-[9px] border flex items-center justify-center text-xs font-bold flex-shrink-0 ${getCategoryAccent(p.category)}`}>
                          {p.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F241D] truncate">{p.name}</p>
                          <p className="text-xs text-[#5A7168]">{p.category} · {fmt(p.price)}/{p.unit}</p>
                        </div>
                      </div>
                      <Badge variant={status} dot>{statusLabel}</Badge>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#EDF4F0] text-xs tabular-nums">
                      <span className="text-[#5A7168]">
                        Available: <strong className={isOut ? 'text-[#DC2626]' : isLow ? 'text-[#B45309]' : 'text-[#0F241D]'}>{p.quantity} {p.unit}</strong>
                      </span>
                      <span className="text-[#5A7168]">Min: {p.minStock} {p.unit}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </PageContainer>
  );
}

// ── Product Detail ────────────────────────────────────────────────────────────
export function ProductDetail() {
  const { products, selectedProductId, navigate, addStockHistory, updateProduct } = useApp();
  const product = products.find(p => p.id === selectedProductId) ?? products[0];

  const [addingStock, setAddingStock] = useState(false);
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in');
  const [addQty, setAddQty] = useState('');
  const [reason, setReason] = useState('Stock replenishment');
  const [adjusting, setAdjusting] = useState(false);

  const [editingProduct, setEditingProduct] = useState(false);
  const [editForm, setEditForm] = useState({
    name: product?.name || '',
    category: product?.category || 'Grains',
    price: String(product?.price ?? 0),
    minStock: String(product?.minStock ?? 5),
    unit: product?.unit || 'kg',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  if (!product) return null;
  const isLow = product.quantity <= product.minStock && product.quantity > 0;
  const isOut = product.quantity === 0;

  async function handleAdjustStock() {
    const qty = parseFloat(addQty);
    if (!qty || qty <= 0) return;
    setAdjusting(true);
    try {
      await addStockHistory(product.id, {
        type: adjustType,
        quantity: qty,
        reason: reason.trim() || (adjustType === 'in' ? 'Stock replenishment' : 'Manual adjustment'),
        date: new Date(),
      });
      setAddQty('');
      setAddingStock(false);
    } finally {
      setAdjusting(false);
    }
  }

  function openEditModal() {
    setEditForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      minStock: String(product.minStock),
      unit: product.unit,
    });
    setEditingProduct(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm.name.trim()) return;
    setSavingEdit(true);
    try {
      await updateProduct(product.id, {
        name: editForm.name.trim(),
        category: editForm.category,
        price: parseFloat(editForm.price) || 0,
        minStock: parseFloat(editForm.minStock) || 0,
        unit: editForm.unit,
      });
      setEditingProduct(false);
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <PageContainer maxWidth="max-w-[740px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('inventory')}
            aria-label="Back to inventory"
            className="w-9 h-9 rounded-[9px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#3E5C51] hover:text-[#0F241D] cursor-pointer flex-shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#0F241D] truncate">{product.name}</h1>
            <p className="text-xs text-[#5A7168]">{product.category}</p>
          </div>
        </div>
        <Badge variant={isOut ? 'error' : isLow ? 'warning' : 'success'} dot>
          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
        </Badge>
      </div>

      <div className="space-y-4">
        <Card padding="lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5A7168]">Current Stock</p>
              <p className={`text-[36px] font-bold leading-none mt-2 tabular-nums ${isOut ? 'text-[#DC2626]' : isLow ? 'text-[#D97706]' : 'text-[#0F241D]'}`}>
                {product.quantity}
                <span className="text-lg font-medium ml-1.5 text-[#5A7168]">{product.unit}</span>
              </p>
              {isLow && !isOut && (
                <p className="text-xs font-medium text-[#B45309] mt-2">
                  Below minimum threshold ({product.minStock} {product.unit})
                </p>
              )}
              {isOut && <p className="text-xs font-medium text-[#DC2626] mt-2">Out of stock — replenish soon</p>}
            </div>
            <div className="flex sm:flex-col gap-2">
              <Button onClick={() => { setAdjustType('in'); setAddingStock(true); }}>Adjust Stock</Button>
              <Button variant="secondary" size="sm" onClick={openEditModal}>Edit Product</Button>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A7168] mb-3">Product Specifications</h3>
          <div className="divide-y divide-[#EDF4F0] text-sm">
            <div className="flex justify-between py-2.5">
              <span className="text-[#5A7168]">Selling price</span>
              <span className="font-semibold text-[#0F241D] tabular-nums">{fmt(product.price)} / {product.unit}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#5A7168]">Stock valuation</span>
              <span className="font-semibold text-[#0F241D] tabular-nums">{fmt(Math.round(product.price * product.quantity))}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#5A7168]">Category</span>
              <span className="font-medium text-[#0F241D]">{product.category}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#5A7168]">Minimum stock alert</span>
              <span className="font-medium text-[#0F241D] tabular-nums">{product.minStock} {product.unit}</span>
            </div>
          </div>
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EDF4F0]">
            <h3 className="text-sm font-semibold text-[#0F241D]">Recent Stock Activity</h3>
          </div>
          {product.history.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5A7168]">
              Stock adjustments recorded in this session appear here.
            </div>
          ) : (
            <div className="divide-y divide-[#EDF4F0]">
              {[...product.history].reverse().slice(0, 6).map(event => (
                <div key={event.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#0F241D]">{event.reason}</p>
                    <p className="text-xs text-[#5A7168]">
                      {event.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <Badge variant={event.type === 'in' ? 'success' : 'error'}>
                    {event.type === 'in' ? '+' : '−'}{event.quantity} {product.unit}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Adjust Stock Modal */}
      <Modal open={addingStock} onClose={() => setAddingStock(false)} title={`Adjust Stock — ${product.name}`} width="sm">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['in', 'out'] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setAdjustType(t);
                  setReason(t === 'in' ? 'Stock replenishment' : 'Damaged / wastage');
                }}
                className={`py-2 rounded-[8px] text-xs font-semibold border cursor-pointer transition-colors ${
                  adjustType === t
                    ? 'bg-[#0F241D] text-white border-[#0F241D]'
                    : 'bg-white text-[#3E5C51] border-[#DCE7E1]'
                }`}
              >
                {t === 'in' ? '+ Stock In' : '− Stock Out'}
              </button>
            ))}
          </div>

          <Input
            label={`Quantity (${product.unit})`}
            type="number"
            min="0"
            step="any"
            value={addQty}
            onChange={e => setAddQty(e.target.value)}
            placeholder="0"
            autoFocus
          />

          <Input
            label="Reason"
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Reason for adjustment"
          />

          <div className="bg-[#F4F8F6] border border-[#DCE7E1] rounded-[9px] px-4 py-2.5 flex justify-between text-xs">
            <span className="text-[#5A7168]">Projected stock</span>
            <span className="font-bold text-[#0F241D] tabular-nums">
              {Math.max(0, product.quantity + (adjustType === 'in' ? 1 : -1) * (parseFloat(addQty) || 0))} {product.unit}
            </span>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setAddingStock(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleAdjustStock} loading={adjusting}>Save Adjustment</Button>
          </div>
        </div>
      </Modal>

      {/* Edit Product Modal */}
      <Modal open={editingProduct} onClose={() => setEditingProduct(false)} title="Edit Product Details" width="sm">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Product Name"
            value={editForm.name}
            onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={editForm.category}
              onChange={e => setEditForm(f => ({ ...f, category: e.target.value }))}
            >
              <option>Grains</option>
              <option>Pulses</option>
              <option>Oils</option>
              <option>Household</option>
              <option>Beverages</option>
              <option>Dairy</option>
              <option>Other</option>
            </Select>
            <Select
              label="Unit"
              value={editForm.unit}
              onChange={e => setEditForm(f => ({ ...f, unit: e.target.value }))}
            >
              <option value="kg">kg</option>
              <option value="g">grams</option>
              <option value="L">litres</option>
              <option value="packets">packets</option>
              <option value="pieces">pieces</option>
              <option value="bottles">bottles</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Selling Price (₹)"
              type="number"
              min="0"
              value={editForm.price}
              onChange={e => setEditForm(f => ({ ...f, price: e.target.value }))}
            />
            <Input
              label="Min Stock Alert"
              type="number"
              min="0"
              value={editForm.minStock}
              onChange={e => setEditForm(f => ({ ...f, minStock: e.target.value }))}
            />
          </div>
          <div className="flex gap-2 justify-end pt-1">
            <Button variant="secondary" onClick={() => setEditingProduct(false)}>Cancel</Button>
            <Button type="submit" loading={savingEdit}>Save Changes</Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
}

// ── Add Product ───────────────────────────────────────────────────────────────
export function AddProduct() {
  const { navigate, addProduct } = useApp();
  const [form, setForm] = useState({ name: '', category: 'Grains', quantity: '', unit: 'kg', price: '', minStock: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Product name is required';
    if (!form.quantity || parseFloat(form.quantity) < 0) e.quantity = 'Enter valid quantity';
    if (!form.price || parseFloat(form.price) <= 0) e.price = 'Enter valid price';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await addProduct({
        name: form.name.trim(),
        category: form.category,
        quantity: parseFloat(form.quantity),
        unit: form.unit,
        price: parseFloat(form.price),
        minStock: parseFloat(form.minStock || '5'),
      });
      navigate('inventory');
    } finally {
      setSaving(false);
    }
  }

  const openingValue = (parseFloat(form.quantity) || 0) * (parseFloat(form.price) || 0);

  return (
    <PageContainer maxWidth="max-w-[640px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('inventory')}
          aria-label="Back to inventory"
          className="w-9 h-9 rounded-[9px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#3E5C51] hover:text-[#0F241D] cursor-pointer"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
            <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#0F241D]">Add New Product</h1>
          <p className="text-xs text-[#5A7168]">Register an item in your shop catalog for POS billing and voice sales.</p>
        </div>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Product Name *"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Sona Masoori Rice"
            error={errors.name}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              <option>Grains</option>
              <option>Pulses</option>
              <option>Oils</option>
              <option>Household</option>
              <option>Beverages</option>
              <option>Dairy</option>
              <option>Other</option>
            </Select>
            <Select label="Unit" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
              <option value="kg">kg</option>
              <option value="g">grams</option>
              <option value="L">litres</option>
              <option value="packets">packets</option>
              <option value="pieces">pieces</option>
              <option value="bottles">bottles</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Opening Quantity *"
              type="number"
              min="0"
              step="any"
              value={form.quantity}
              onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
              placeholder="0"
              error={errors.quantity}
            />
            <Input
              label="Selling Price (₹) *"
              type="number"
              min="0"
              step="any"
              value={form.price}
              onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
              placeholder="0"
              error={errors.price}
            />
          </div>
          <Input
            label="Minimum Stock Alert Threshold"
            type="number"
            min="0"
            value={form.minStock}
            onChange={e => setForm(f => ({ ...f, minStock: e.target.value }))}
            placeholder="5"
            hint="You will see a low-stock alert when available quantity drops to or below this value."
          />

          {openingValue > 0 && (
            <div className="p-3 rounded-[9px] bg-[#F4F8F6] border border-[#DCE7E1] flex items-center justify-between text-xs">
              <span className="text-[#5A7168]">Opening Inventory Value</span>
              <span className="font-bold text-[#0F241D] tabular-nums">{fmt(Math.round(openingValue))}</span>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => navigate('inventory')}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={saving}>Add Product</Button>
          </div>
        </form>
      </Card>
    </PageContainer>
  );
}

// ── Upload Stock & Document OCR Scanner ──────────────────────────────────────
type UploadScannerState = 'idle' | 'scanning' | 'review';

function UploadStock({ onBack }: { onBack: () => void }) {
  const { products, addProduct, addStockHistory, showToast } = useApp();
  const [state, setState] = useState<UploadScannerState>('idle');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{ name: string; size: string } | null>(null);
  const [progress, setProgress] = useState<OCRProgress>({ progress: 0, status: '' });
  const [rawText, setRawText] = useState<string>('');
  const [showRawText, setShowRawText] = useState<boolean>(false);
  const [ocrConfidence, setOcrConfidence] = useState<number>(0);
  const [items, setItems] = useState<ExtractedStockItem[]>([]);
  const [isCommitting, setIsCommitting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please select a valid image file (PNG, JPG, WebP)');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
    setImageMeta({
      name: file.name,
      size: `${(file.size / 1024).toFixed(1)} KB`,
    });
    setState('scanning');
    setProgress({ progress: 5, status: 'Initializing OCR engine...' });

    try {
      const res = await processStockImage(file, p => setProgress(p));
      setRawText(res.text);
      setOcrConfidence(res.confidence);

      if (res.items.length === 0) {
        showToast('info', 'OCR scanned the image, but could not detect item lines. You can add entries manually.');
        setItems([
          {
            id: 'item_manual_1',
            product: '',
            quantity: 1,
            unit: 'kg',
            price: 50,
            confidence: 50,
            needsReview: true,
          },
        ]);
      } else {
        setItems(res.items);
        showToast('success', `OCR detected ${res.items.length} stock line items`);
      }
      setState('review');
    } catch (err: any) {
      console.error(err);
      showToast('error', err?.message || 'Failed to scan document with OCR');
      setState('idle');
    }
  }

  async function handleSampleSlip() {
    const sampleDataUrl = createSampleStockSlipDataUrl();
    setImagePreview(sampleDataUrl);
    setImageMeta({
      name: 'Mahalaxmi_Wholesale_Inward.png',
      size: '142 KB (Demo Slip)',
    });
    setState('scanning');
    setProgress({ progress: 5, status: 'Initializing OCR engine...' });

    try {
      const res = await processStockImage(sampleDataUrl, p => setProgress(p));
      setRawText(res.text);
      setOcrConfidence(res.confidence);
      setItems(res.items);
      setState('review');
      showToast('success', `Scanned demo slip: ${res.items.length} items extracted`);
    } catch (err: any) {
      console.error(err);
      showToast('error', 'Failed to run OCR on sample slip');
      setState('idle');
    }
  }

  function handleReset() {
    setImagePreview(null);
    setImageMeta(null);
    setRawText('');
    setShowRawText(false);
    setItems([]);
    setProgress({ progress: 0, status: '' });
    setState('idle');
  }

  function handleAddItem() {
    setItems(prev => [
      ...prev,
      {
        id: 'item_' + Math.random().toString(36).substring(2, 9),
        product: '',
        quantity: 1,
        unit: 'kg',
        price: 50,
        confidence: 100,
        needsReview: false,
      },
    ]);
  }

  function handleUpdateItem(id: string, updates: Partial<ExtractedStockItem>) {
    setItems(prev => prev.map(item => (item.id === id ? { ...item, ...updates } : item)));
  }

  function handleDeleteItem(id: string) {
    setItems(prev => prev.filter(item => item.id !== id));
  }

  async function handleCommit() {
    const validItems = items.filter(i => i.product.trim().length > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      showToast('error', 'Please ensure at least one valid product name and quantity is filled');
      return;
    }

    setIsCommitting(true);
    let addedCount = 0;
    let updatedCount = 0;

    try {
      for (const item of validItems) {
        const trimmedName = item.product.trim();
        const existing = products.find(p => p.name.toLowerCase() === trimmedName.toLowerCase());

        if (existing) {
          await addStockHistory(existing.id, {
            date: new Date(),
            quantity: item.quantity,
            type: 'in',
            reason: 'Stock Inward (Photo OCR)',
          });
          updatedCount++;
        } else {
          await addProduct({
            name: trimmedName,
            category: item.category || 'Grains & Staples',
            quantity: item.quantity,
            unit: item.unit,
            price: item.price || 60,
            minStock: 5,
          });
          addedCount++;
        }
      }

      showToast(
        'success',
        `Stock ingested: ${addedCount} new products registered, ${updatedCount} existing stocks updated`
      );
      onBack();
    } catch (err: any) {
      console.error('Error committing stock:', err);
      showToast('error', 'Error occurred while saving items to inventory');
    } finally {
      setIsCommitting(false);
    }
  }

  return (
    <PageContainer maxWidth="max-w-[1280px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7E1]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-[9px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#5A7168] hover:text-[#0F241D] hover:border-[#C5D8CE] transition-colors cursor-pointer"
            title="Back to Inventory"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#057A55]">Smart Stock Inward</span>
              <span className="text-[#C5D8CE]">/</span>
              <span className="text-[#5A7168]">Document OCR</span>
            </div>
            <h1 className="text-xl font-bold text-[#0F241D] mt-0.5">Scan &amp; Ingest Stock Record</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {state === 'idle' && (
            <Button variant="secondary" size="sm" onClick={handleSampleSlip}>
              Try Sample Kirana Slip
            </Button>
          )}
          {state === 'idle' && <Badge variant="default">Ready to scan</Badge>}
          {state === 'scanning' && <Badge variant="info">OCR Analyzing ({progress.progress}%)</Badge>}
          {state === 'review' && <Badge variant="success">Reviewing {items.length} Items</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Document Scanner */}
        <div className="lg:col-span-5 space-y-4">
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F241D]">Document Image Source</h2>
              {imageMeta && (
                <span className="text-xs text-[#5A7168] truncate max-w-[170px]" title={imageMeta.name}>
                  {imageMeta.name}
                </span>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
            />
            <input
              type="file"
              ref={cameraInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
            />

            {!imagePreview ? (
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-[#057A55] bg-[#ECFDF5]'
                    : 'border-[#C5D8CE] bg-[#F4F8F6] hover:border-[#057A55] hover:bg-[#EDF4F0]'
                }`}
              >
                <div className="w-12 h-12 rounded-[10px] bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#057A55]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F241D]">Click or drop invoice photo here</p>
                  <p className="text-xs text-[#5A7168] mt-1">Supports PNG, JPG, WebP stock slips or distributor bills</p>
                </div>

                <div className="flex gap-2 w-full pt-2" onClick={e => e.stopPropagation()}>
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => cameraInputRef.current?.click()}>
                    Take Photo
                  </Button>
                  <Button variant="primary" size="sm" className="flex-1" onClick={() => fileInputRef.current?.click()}>
                    Browse File
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-[10px] overflow-hidden border border-[#C5D8CE] bg-[#0F241D] flex items-center justify-center max-h-[380px]">
                  <img
                    src={imagePreview}
                    alt="Document preview"
                    className={`w-full max-h-[380px] object-contain ${state === 'scanning' ? 'opacity-85' : ''}`}
                  />
                  {state === 'scanning' && (
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute left-0 right-0 h-[3px] bg-[#10B981] shadow-[0_0_12px_#10B981] animate-scan-laser z-10" />
                      <div className="absolute inset-0 bg-[#057A55]/15" />
                    </div>
                  )}
                </div>

                {state === 'scanning' && (
                  <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-[9px] space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-[#057A55]">
                      <span>{progress.status || 'Extracting characters...'}</span>
                      <span className="tabular-nums">{progress.progress}%</span>
                    </div>
                    <div className="w-full bg-[#A7F3D0] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#057A55] h-full transition-all duration-300"
                        style={{ width: `${progress.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[#5A7168]">
                    {ocrConfidence > 0 ? `OCR Confidence: ${ocrConfidence}%` : 'Image ready'}
                  </span>
                  <div className="flex items-center gap-3">
                    {rawText && (
                      <button
                        type="button"
                        onClick={() => setShowRawText(!showRawText)}
                        className="text-[#057A55] hover:underline font-medium cursor-pointer"
                      >
                        {showRawText ? 'Hide Raw OCR' : 'View Raw OCR'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={state === 'scanning'}
                      className="text-[#DC2626] hover:underline font-medium cursor-pointer disabled:opacity-40"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>

                {showRawText && rawText && (
                  <div className="p-3 bg-[#F4F8F6] border border-[#DCE7E1] rounded-[8px] space-y-1 text-xs animate-fade-in">
                    <p className="font-semibold text-[#0F241D]">Raw Extracted OCR Text:</p>
                    <pre className="text-[11px] text-[#3E5C51] font-mono whitespace-pre-wrap max-h-36 overflow-y-auto bg-white p-2 border border-[#DCE7E1] rounded">
                      {rawText}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card padding="sm" className="text-xs text-[#5A7168] space-y-1.5">
            <p className="font-semibold text-[#0F241D]">Kirana OCR Recognition Tips</p>
            <ul className="list-disc list-inside space-y-0.5 pl-1">
              <li>Works with handwritten slips, wholesale memos &amp; challans.</li>
              <li>Recognizes units: kg, gms, L, packets, pcs, bags, boxes.</li>
              <li>Existing shop products update current stock automatically.</li>
            </ul>
          </Card>
        </div>

        {/* Right: Extracted Stock Table */}
        <div className="lg:col-span-7 space-y-4">
          {state === 'idle' && (
            <Card padding="lg" className="text-center py-16 space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] mx-auto flex items-center justify-center text-[#057A55]">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-semibold text-[#0F241D]">No Document Processed Yet</h3>
                <p className="text-xs text-[#5A7168] mt-1.5 leading-relaxed">
                  Take a photo of your handwritten stock memo or upload a distributor invoice on the left. The OCR engine will extract items and match them with your inventory.
                </p>
              </div>
              <div className="pt-2">
                <Button variant="secondary" onClick={handleSampleSlip}>
                  Load Demo Kirana Slip
                </Button>
              </div>
            </Card>
          )}

          {state === 'scanning' && (
            <Card padding="lg" className="space-y-4 py-12 text-center">
              <div className="w-10 h-10 border-3 border-[#A7F3D0] border-t-[#057A55] rounded-full animate-spin-slow mx-auto" />
              <div>
                <h3 className="text-base font-semibold text-[#0F241D]">Reading Document Records…</h3>
                <p className="text-xs text-[#5A7168] mt-1">Extracting line items, quantities, and catalog associations.</p>
              </div>
            </Card>
          )}

          {state === 'review' && (
            <div className="space-y-4 animate-fade-in">
              <Card padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F241D]">Extracted Line Items ({items.length})</h3>
                  <p className="text-xs text-[#5A7168] mt-0.5">Review and adjust product details before committing to inventory.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleAddItem}>
                  + Add Line Item
                </Button>
              </Card>

              <Card padding="none" className="overflow-hidden">
                <div className="hidden md:grid md:grid-cols-[1.8fr_90px_100px_100px_140px_40px] gap-2 px-4 py-3 bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider">
                  <span>Product Name</span>
                  <span className="text-right">Quantity</span>
                  <span>Unit</span>
                  <span className="text-right">Rate (₹)</span>
                  <span>Catalog Status</span>
                  <span></span>
                </div>

                <div className="divide-y divide-[#EDF4F0] max-h-[480px] overflow-y-auto">
                  {items.map(item => {
                    const matched = products.find(p => p.name.toLowerCase() === item.product.trim().toLowerCase());
                    return (
                      <div
                        key={item.id}
                        className={`p-3 md:px-4 md:py-2.5 grid grid-cols-1 md:grid-cols-[1.8fr_90px_100px_100px_140px_40px] gap-2 items-center text-xs ${
                          item.needsReview ? 'bg-[#FFFBEB]/60' : 'hover:bg-[#F4F8F6]'
                        }`}
                      >
                        <div>
                          <input
                            type="text"
                            value={item.product}
                            placeholder="e.g. Basmati Rice"
                            onChange={e => handleUpdateItem(item.id, { product: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-medium text-[#0F241D] border border-[#C5D8CE] rounded-[7px] focus:border-[#057A55] outline-none bg-white"
                          />
                          {item.rawLine && (
                            <span className="text-[10px] text-[#7D948B] truncate block mt-0.5" title={item.rawLine}>
                              Raw: &ldquo;{item.rawLine}&rdquo;
                            </span>
                          )}
                        </div>

                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={item.quantity}
                          onChange={e =>
                            handleUpdateItem(item.id, {
                              quantity: parseFloat(e.target.value) || 0,
                              needsReview: false,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs text-right font-medium text-[#0F241D] border border-[#C5D8CE] rounded-[7px] bg-white tabular-nums"
                        />

                        <select
                          value={item.unit}
                          onChange={e => handleUpdateItem(item.id, { unit: e.target.value })}
                          className="w-full px-2 py-1.5 text-xs font-medium text-[#0F241D] border border-[#C5D8CE] rounded-[7px] bg-white"
                        >
                          <option value="kg">kg</option>
                          <option value="g">g</option>
                          <option value="L">L</option>
                          <option value="ml">ml</option>
                          <option value="packets">packets</option>
                          <option value="pcs">pcs</option>
                          <option value="bags">bags</option>
                          <option value="boxes">boxes</option>
                          <option value="bottles">bottles</option>
                          <option value="dozen">dozen</option>
                        </select>

                        <input
                          type="number"
                          min="0"
                          placeholder="Price"
                          value={item.price || ''}
                          onChange={e => handleUpdateItem(item.id, { price: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2 py-1.5 text-xs text-right font-medium text-[#0F241D] border border-[#C5D8CE] rounded-[7px] bg-white tabular-nums"
                        />

                        <div>
                          {matched ? (
                            <Badge variant="info" dot>Updates Existing</Badge>
                          ) : (
                            <Badge variant="default" dot>New Product</Badge>
                          )}
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#7D948B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            title="Remove row"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card padding="md" className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-[#5A7168] text-center sm:text-left">
                  <p className="font-semibold text-[#0F241D]">Total {items.length} items ready to sync</p>
                  <p className="mt-0.5">Existing stock will be incremented; new products will be added to catalog.</p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button variant="secondary" onClick={handleReset} className="flex-1 sm:flex-none">
                    Clear / Rescan
                  </Button>
                  <Button onClick={handleCommit} loading={isCommitting} className="flex-1 sm:flex-none">
                    Commit to Inventory
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
