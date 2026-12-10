import { useState, useMemo } from 'react';
import { useApp, fmt, fmtDate } from '../store';
import {
  PageContainer,
  Button,
  Card,
  KPICard,
  KPISkeletonGrid,
  Badge,
  StatusBadge,
  Modal,
  EditableField,
  Spinner,
} from '../components/ui';
import { RevenueChart, TopProductsBars, DailySeriesPoint } from '../components/Charts';
import { aiApi, NaturalSaleParseResponse } from '../api/aiApi';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

function getGreeting(t: (key: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('common.goodMorning');
  if (h < 17) return t('common.goodAfternoon');
  return t('common.goodEvening');
}

export default function Dashboard() {
  const { sales, products, customers, loadingData, navigate, addSale, showToast } = useApp();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [chartRange, setChartRange] = useState<'7d' | '14d'>('7d');
  const [assistantBubble, setAssistantBubble] = useState<string>('Hello! How can I help you today?');
  const [assistantLoading, setAssistantLoading] = useState(false);

  const [voiceModal, setVoiceModal] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'processing' | 'review' | 'success'>('idle');
  const [voiceInput, setVoiceInput] = useState('');
  const [parsedData, setParsedData] = useState<NaturalSaleParseResponse | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [totalAmount, setTotalAmount] = useState('0');
  const [receivedAmount, setReceivedAmount] = useState('0');
  const [confirming, setConfirming] = useState(false);
  const [newSaleId, setNewSaleId] = useState<string | null>(null);

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  const todaySales = sales.filter(s => isSameDay(new Date(s.date), now));
  const yesterdaySales = sales.filter(s => isSameDay(new Date(s.date), yesterday));

  const todayTotalSales = todaySales.reduce((acc, s) => acc + (s.total || 0), 0);
  const yesterdayTotalSales = yesterdaySales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalRevenue = sales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalReceived = sales.reduce((acc, s) => acc + (s.received || 0), 0);
  const totalOutstandingKhata = customers.reduce((acc, c) => acc + (c.balance || 0), 0);
  const lowStockProducts = products.filter(p => p.quantity <= p.minStock);

  const growthTrend = useMemo(() => {
    if (yesterdayTotalSales <= 0) {
      return todayTotalSales > 0
        ? { label: `↑ ${todaySales.length} today`, positive: true }
        : { label: '0 sales today', positive: true };
    }
    const pct = Math.round(((todayTotalSales - yesterdayTotalSales) / yesterdayTotalSales) * 100);
    return {
      label: `${pct >= 0 ? '↑ +' : '↓ '}${pct}%`,
      positive: pct >= 0,
    };
  }, [todayTotalSales, yesterdayTotalSales, todaySales.length]);

  const dailySeries: DailySeriesPoint[] = useMemo(() => {
    const days = chartRange === '7d' ? 7 : 14;
    const points: DailySeriesPoint[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const daySales = sales.filter(s => isSameDay(new Date(s.date), d));
      points.push({
        key: d.toISOString().slice(0, 10),
        label:
          days === 7
            ? d.toLocaleDateString('en-IN', { weekday: 'short' })
            : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        total: daySales.reduce((a, s) => a + (s.total || 0), 0),
        received: daySales.reduce((a, s) => a + (s.received || 0), 0),
        count: daySales.length,
      });
    }
    return points;
  }, [sales, chartRange]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; quantity: number; unit: string }>();
    for (const s of sales) {
      for (const item of s.items) {
        const key = item.product.toLowerCase();
        const existing = map.get(key);
        if (existing) {
          existing.revenue += item.total || 0;
          existing.quantity += item.quantity || 0;
        } else {
          map.set(key, {
            name: item.product,
            revenue: item.total || 0,
            quantity: item.quantity || 0,
            unit: item.unit || 'pcs',
          });
        }
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 3);
  }, [sales]);

  async function handleAssistantQuickPrompt(question: string) {
    setAssistantLoading(true);
    try {
      const res = await aiApi.query(question);
      setAssistantBubble(res.reply || 'Checked your shop records.');
    } catch {
      setAssistantBubble('Unable to reach AI right now. Tap "View Chat History" to open the full assistant.');
    } finally {
      setAssistantLoading(false);
    }
  }

  async function handleAiParse() {
    if (!voiceInput.trim()) {
      showToast('error', t('aiSale.description'));
      return;
    }
    setVoiceState('processing');
    try {
      const parsed = await aiApi.parseSale(voiceInput.trim());
      setParsedData(parsed);
      const firstItem = parsed.items?.[0] || { name: 'Item', quantity: 1, unit: 'pcs', estimatedPrice: 0 };
      setCustomerName(parsed.customerName || 'Walk-in Customer');
      setProductName(firstItem.name || 'Item');
      setQuantity(String(firstItem.quantity || 1));
      setUnit(firstItem.unit || 'kg');
      setTotalAmount(String(parsed.totalAmount || 0));
      setReceivedAmount(String(parsed.amountPaid ?? parsed.totalAmount ?? 0));
      setVoiceState('review');
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || 'Failed to understand sale text.');
      setVoiceState('idle');
    }
  }

  async function handleConfirmSale() {
    setConfirming(true);
    try {
      const qtyNum = parseFloat(quantity) || 1;
      const totalNum = parseFloat(totalAmount) || 0;
      const recNum = parseFloat(receivedAmount) || 0;
      const outstandingNum = Math.max(0, totalNum - recNum);
      const unitPrice = qtyNum > 0 ? totalNum / qtyNum : totalNum;

      const sale = await addSale({
        customer: customerName.trim() || 'Walk-in Customer',
        items: [
          {
            product: productName.trim() || 'Item',
            quantity: qtyNum,
            unit: unit || 'kg',
            price: unitPrice,
            total: totalNum,
          },
        ],
        total: totalNum,
        received: recNum,
        outstanding: outstandingNum,
        status: outstandingNum > 0 ? (recNum > 0 ? 'partial' : 'credit') : 'paid',
        paymentMode: parsedData?.paymentMode?.toLowerCase() === 'upi' ? 'upi' : 'cash',
      });

      setNewSaleId(sale?.id || null);
      setVoiceState('success');
    } catch {
      // toast shown by addSale
    } finally {
      setConfirming(false);
    }
  }

  function resetVoice() {
    setVoiceModal(false);
    setVoiceState('idle');
    setVoiceInput('');
    setParsedData(null);
  }

  const recentSales = sales.slice(0, 4);
  const collectionPct = totalRevenue > 0 ? Math.round((totalReceived / totalRevenue) * 100) : 0;
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <PageContainer>
      {/* 1. Welcome Banner */}
      <div className="relative overflow-hidden rounded-[18px] border border-[#C6EBD9] bg-gradient-to-r from-[#DDF5EA] via-[#ECFAF3] to-[#D6F3E5] px-5 sm:px-7 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_2px_10px_rgba(5,122,85,0.06)]">
        {/* Subtle decorative mint storefront silhouette on desktop */}
        <div className="hidden lg:flex items-center justify-center absolute right-[290px] top-1/2 -translate-y-1/2 opacity-20 pointer-events-none" aria-hidden="true">
          <svg width="110" height="72" viewBox="0 0 110 72" fill="none">
            <rect x="18" y="26" width="74" height="42" rx="6" fill="#057A55" />
            <path d="M12 26l8-16h70l8 16H12z" fill="#10B981" />
            <rect x="44" y="42" width="22" height="26" rx="3" fill="#ECFDF5" />
          </svg>
        </div>

        <div className="relative z-10">
          <h1 className="text-[20px] sm:text-[24px] font-bold text-[#0F241D] tracking-[-0.02em]">
            {getGreeting(t)}, {user?.fullName || user?.shopName || t('common.shopOwner')}!
          </h1>
          <p className="text-xs sm:text-sm text-[#3E5C51] mt-1">
            Here&apos;s what&apos;s happening in {user?.shopName || 'your shop'} today.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 self-start md:self-auto">
          <div className="bg-white/95 backdrop-blur-sm border border-[#CBEAD9] rounded-[12px] px-4 py-2.5 flex items-center gap-3 shadow-xs">
            <div className="w-8 h-8 rounded-[9px] bg-[#ECFDF5] text-[#057A55] flex items-center justify-center flex-shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0F241D]">{formattedDate}</p>
              <p className="text-[11px] text-[#5A7168] tabular-nums">Business Day · {formattedTime}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 5-Card KPI Strip (Emerald, Blue, Purple, Orange, Pink) */}
      {loadingData && sales.length === 0 && products.length === 0 ? (
        <KPISkeletonGrid count={5} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <KPICard
            label={t('dashboard.todaySales')}
            value={fmt(todayTotalSales)}
            trend={growthTrend}
            accent="emerald"
            sparkline
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            }
            onClick={() => navigate('sales')}
          />

          <KPICard
            label="Total Revenue"
            value={fmt(totalRevenue)}
            trend={{ label: `${collectionPct}% collected`, positive: true }}
            accent="blue"
            sparkline
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            }
            onClick={() => navigate('payments')}
          />

          <KPICard
            label="Total Orders"
            value={String(sales.length)}
            trend={{ label: `${todaySales.length} today`, positive: true }}
            accent="purple"
            sparkline
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
            }
            onClick={() => navigate('sales')}
          />

          <KPICard
            label="Products in Stock"
            value={String(products.length)}
            trend={{
              label: lowStockProducts.length > 0 ? `${lowStockProducts.length} low stock` : 'Healthy stock',
              positive: lowStockProducts.length === 0,
            }}
            accent="orange"
            sparkline
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            }
            onClick={() => navigate('inventory')}
          />

          <KPICard
            label="Outstanding"
            value={fmt(totalOutstandingKhata)}
            actionLabel="View Details →"
            accent="pink"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M9 8h6M9 12h6M11 8c2 0 3 1.2 3 2.5S13 13 11 13l3 4" />
              </svg>
            }
            onClick={() => navigate('khata')}
          />
        </div>
      )}

      {/* 3. Middle Bento Row: Sales Overview Chart + Quick Actions + AI Shop Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Sales Overview Chart (6 cols) */}
        <Card padding="md" className="lg:col-span-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-[8px] bg-[#ECFDF5] text-[#057A55] flex items-center justify-center">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </span>
              <h2 className="text-sm sm:text-[15px] font-bold text-[#0F241D]">Sales Overview</h2>
            </div>

            <select
              value={chartRange}
              onChange={e => setChartRange(e.target.value as '7d' | '14d')}
              aria-label="Chart range"
              className="text-xs font-medium text-[#233B32] bg-[#F4F8F6] border border-[#DCE7E1] rounded-[8px] px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-[#059669]"
            >
              <option value="7d">Last 7 Days</option>
              <option value="14d">Last 14 Days</option>
            </select>
          </div>

          <RevenueChart data={dailySeries} height={205} />
        </Card>

        {/* Quick Actions (3 cols) */}
        <Card padding="md" className="lg:col-span-3 flex flex-col gap-3.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-[8px] bg-[#ECFDF5] text-[#057A55] flex items-center justify-center">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </span>
            <h2 className="text-sm sm:text-[15px] font-bold text-[#0F241D]">{t('dashboard.quickActions')}</h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => { setVoiceState('idle'); setVoiceModal(true); }}
              className="rounded-[13px] bg-gradient-to-br from-[#044736] to-[#066B4F] hover:from-[#033A2C] hover:to-[#055840] text-white p-3.5 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer shadow-[0_4px_12px_rgba(4,71,54,0.25)]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <div>
                <p className="text-xs font-bold leading-tight">New Sale</p>
                <p className="text-[10px] text-[#A7F3D0] mt-0.5">AI Quick Entry</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('add-product')}
              className="rounded-[13px] bg-[#F2F8F5] hover:bg-[#E4F3EC] border border-[#DCEBE4] text-[#0F241D] p-3.5 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#057A55" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
              <p className="text-xs font-semibold">{t('inventory.addProduct')}</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('khata')}
              className="rounded-[13px] bg-[#F2F8F5] hover:bg-[#E4F3EC] border border-[#DCEBE4] text-[#0F241D] p-3.5 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#057A55" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <p className="text-xs font-semibold">View Khata</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('payments')}
              className="rounded-[13px] bg-[#F2F8F5] hover:bg-[#E4F3EC] border border-[#DCEBE4] text-[#0F241D] p-3.5 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#057A55" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <p className="text-xs font-semibold">View Reports</p>
            </button>
          </div>
        </Card>

        {/* AI Shop Assistant Panel (3 cols) */}
        <div className="lg:col-span-3 rounded-[16px] border border-[#C6EBD9] bg-gradient-to-b from-[#EAF9F2] via-[#F5FCF8] to-white p-4 flex flex-col justify-between gap-3 shadow-[0_2px_10px_rgba(5,122,85,0.06)]">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#059669] text-white flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                </svg>
              </div>
              <h2 className="text-sm font-bold text-[#0F241D]">AI Shop Assistant</h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              Online
            </span>
          </div>

          {/* Speech Bubble */}
          <div className="bg-white border border-[#DCEEE5] rounded-[12px] p-3 text-center shadow-xs">
            {assistantLoading ? (
              <div className="flex items-center justify-center gap-2 py-1 text-xs text-[#5A7168]">
                <Spinner size={14} /> Checking shop records…
              </div>
            ) : (
              <p className="text-xs font-medium text-[#0F241D] leading-relaxed line-clamp-3">
                {assistantBubble}
              </p>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex flex-col gap-1.5">
            {[
              'How much rice is left?',
              'Who owes me money?',
              'How much did I sell today?',
            ].map(prompt => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleAssistantQuickPrompt(prompt)}
                className="w-full py-1.5 px-3 rounded-full bg-white hover:bg-[#ECFDF5] border border-[#D8EAE0] hover:border-[#86EFAC] text-[11px] font-medium text-[#233B32] transition-colors cursor-pointer truncate"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Mic Action + Wave Bars */}
          <div className="flex flex-col items-center gap-1.5 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5 h-5 opacity-60" aria-hidden="true">
                <span className="w-0.5 h-2 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-4 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-3 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-5 bg-[#10B981] rounded-full" />
              </div>

              <button
                type="button"
                onClick={() => navigate('ai-assistant')}
                aria-label="Open Voice AI Assistant"
                className="w-12 h-12 rounded-full bg-gradient-to-br from-[#10B981] to-[#057A55] hover:from-[#059669] hover:to-[#046C4E] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(5,150,105,0.38)] transition-transform hover:scale-105 cursor-pointer"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              </button>

              <div className="flex items-center gap-0.5 h-5 opacity-60" aria-hidden="true">
                <span className="w-0.5 h-5 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-3 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-4 bg-[#10B981] rounded-full" />
                <span className="w-0.5 h-2 bg-[#10B981] rounded-full" />
              </div>
            </div>
            <span className="text-[11px] font-semibold text-[#233B32]">Tap to Speak</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="w-full py-1.5 rounded-[9px] bg-[#EAF4EF] hover:bg-[#DCEEE5] text-xs font-semibold text-[#0F241D] transition-colors cursor-pointer"
          >
            View Chat History →
          </button>
        </div>
      </div>

      {/* 4. Bottom 3-Column Bento Row: Recent Transactions + Low Stock Alerts + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Transactions (4 cols) */}
        <Card padding="none" className="lg:col-span-4 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EDF4F0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#ECFDF5] text-[#057A55] flex items-center justify-center">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <h3 className="text-sm font-bold text-[#0F241D]">Recent Transactions</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('sales')}
              className="text-xs font-semibold text-[#057A55] hover:text-[#046C4E] cursor-pointer"
            >
              View All →
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-xs font-semibold text-[#0F241D]">{t('dashboard.noSalesYet')}</p>
              <p className="text-[11px] text-[#6B8279] mt-1 mb-3">{t('dashboard.noSalesDesc')}</p>
              <Button size="xs" variant="primary" onClick={() => navigate('sales')}>
                {t('dashboard.addFirstSale')}
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF4F0]">
              {recentSales.map(sale => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => navigate('sale-detail', { selectedSaleId: sale.id })}
                  className="w-full px-4 py-3 hover:bg-[#F5FAF7] transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                        sale.status === 'paid'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#EFF6FF] text-[#2563EB]'
                      }`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <circle cx="9" cy="21" r="1" />
                        <circle cx="20" cy="21" r="1" />
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F241D] truncate">{sale.customer}</p>
                      <p className="text-[11px] text-[#6B8279] truncate">{fmtDate(sale.date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs font-bold text-[#0F241D] tabular-nums">{fmt(sale.total)}</span>
                    <StatusBadge status={sale.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Low Stock Alerts (4 cols) */}
        <Card padding="none" className="lg:col-span-4 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EDF4F0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <h3 className="text-sm font-bold text-[#0F241D]">Low Stock Alerts</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('inventory')}
              className="text-xs font-semibold text-[#057A55] hover:text-[#046C4E] cursor-pointer"
            >
              View All →
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto mb-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-[#0F241D]">{t('dashboard.stockHealthy')}</p>
              <p className="text-[11px] text-[#6B8279] mt-1">
                {products.length === 0 ? t('dashboard.noProductsAdded') : t('dashboard.noLowStock')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF4F0]">
              {lowStockProducts.slice(0, 3).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate('product-detail', { selectedProductId: p.id })}
                  className="w-full px-4 py-3 hover:bg-[#F5FAF7] transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-[8px] bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] flex items-center justify-center text-[11px] font-bold flex-shrink-0">
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F241D] truncate">{p.name}</p>
                      <p className="text-[11px] font-medium text-[#E11D48]">
                        {p.quantity === 0 ? 'Out of stock' : `Only ${p.quantity} ${p.unit} left`}
                      </p>
                    </div>
                  </div>
                  <Badge variant={p.quantity === 0 ? 'error' : 'warning'}>
                    {p.quantity === 0 ? 'Out' : 'Low Stock'}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Top Selling Products (4 cols) */}
        <Card padding="none" className="lg:col-span-4 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EDF4F0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
              </span>
              <h3 className="text-sm font-bold text-[#0F241D]">Top Selling Products</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('inventory')}
              className="text-xs font-semibold text-[#057A55] hover:text-[#046C4E] cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="p-4">
            <TopProductsBars products={topProducts} />
          </div>
        </Card>
      </div>

      {/* AI Quick Voice Sale Modal */}
      <Modal
        open={voiceModal}
        title={t('aiSale.modalTitle')}
        subtitle="Describe a sale in plain English, Hinglish, or regional language"
        onClose={resetVoice}
        width="md"
      >
        {voiceState === 'idle' && (
          <div className="space-y-4">
            <p className="text-xs text-[#5A7168] leading-relaxed">{t('aiSale.description')}</p>
            <textarea
              rows={3}
              value={voiceInput}
              onChange={e => setVoiceInput(e.target.value)}
              placeholder={t('aiSale.placeholder')}
              className="w-full text-sm border border-[#DCE7E1] rounded-[10px] p-3 text-[#0F241D] placeholder-[#8AA197] focus:outline-none focus:border-[#059669] focus:ring-3 focus:ring-[#ECFDF5] resize-none"
            />
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={() => { resetVoice(); navigate('sales'); }}
                className="text-xs font-medium text-[#057A55] hover:underline cursor-pointer"
              >
                Open POS Billing instead →
              </button>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={resetVoice}>
                  {t('common.cancel')}
                </Button>
                <Button variant="primary" size="sm" onClick={handleAiParse}>
                  {t('aiSale.parseSale')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {voiceState === 'processing' && (
          <div className="py-10 flex flex-col items-center gap-3">
            <Spinner size={28} />
            <p className="text-xs text-[#5A7168] font-medium">{t('aiSale.extracting')}</p>
          </div>
        )}

        {voiceState === 'review' && (
          <div className="space-y-4">
            <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-[10px] text-xs text-[#047857]">
              {t('aiSale.reviewNote')}
            </div>

            <div className="space-y-1 border border-[#DCE7E1] rounded-[10px] px-3.5 py-2 bg-white">
              <EditableField label={t('aiSale.customer')} value={customerName} onChange={setCustomerName} />
              <EditableField label={t('aiSale.product')} value={productName} onChange={setProductName} />
              <EditableField label={t('aiSale.quantity')} value={quantity} onChange={setQuantity} />
              <EditableField label={t('aiSale.unit')} value={unit} onChange={setUnit} />
              <EditableField label={t('aiSale.totalRupee')} value={totalAmount} onChange={setTotalAmount} />
              <EditableField label={t('aiSale.paidRupee')} value={receivedAmount} onChange={setReceivedAmount} />
            </div>

            <div className="flex items-center justify-between text-xs text-[#5A7168] pt-2 border-t border-[#EDF4F0]">
              <span>
                {t('aiSale.calculatedDue')}{' '}
                <strong className="text-[#EA580C] tabular-nums">
                  {fmt(Math.max(0, (parseFloat(totalAmount) || 0) - (parseFloat(receivedAmount) || 0)))}
                </strong>
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setVoiceState('idle')}>
                  {t('common.back')}
                </Button>
                <Button variant="primary" size="sm" onClick={handleConfirmSale} loading={confirming}>
                  {t('aiSale.confirmAndRecord')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {voiceState === 'success' && (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center mx-auto">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h4 className="text-base font-bold text-[#0F241D]">{t('aiSale.saleCommitted')}</h4>
              <p className="text-xs text-[#5A7168] mt-1">{t('aiSale.saleCommittedDesc')}</p>
            </div>
            <div className="flex justify-center gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={resetVoice}>
                {t('common.close')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const id = newSaleId;
                  resetVoice();
                  if (id) navigate('sale-detail', { selectedSaleId: id });
                  else navigate('sales');
                }}
              >
                {t('aiSale.viewReceipt')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PageContainer>
  );
}
