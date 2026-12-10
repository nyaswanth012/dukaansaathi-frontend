import { useApp, fmt, fmtDate } from '../store';
import { useAuth } from '../context/AuthContext';
import { PageContainer, Button, Card, StatusBadge, Badge, Avatar } from '../components/ui';

export default function SaleDetail() {
  const { sales, selectedSaleId, navigate, customers } = useApp();
  const { user } = useAuth();
  const sale = sales.find(s => s.id === selectedSaleId) ?? sales[0];
  if (!sale) return null;

  const customer = customers.find(c => c.name.toLowerCase() === sale.customer.toLowerCase());

  return (
    <PageContainer maxWidth="max-w-[780px]">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('sales')}
            aria-label="Back to sales"
            className="w-9 h-9 rounded-[9px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#3E5C51] hover:text-[#0F241D] hover:border-[#C5D8CE] transition-colors cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold text-[#0F241D] tracking-tight">
                Invoice #{sale.id.slice(0, 8).toUpperCase()}
              </h1>
              <StatusBadge status={sale.status} />
            </div>
            <p className="text-xs text-[#5A7168] mt-0.5">Recorded {fmtDate(sale.date)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {customer && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('customer-detail', { selectedCustomerId: customer.id })}
            >
              View Khata →
            </Button>
          )}
          <Button variant="dark" size="sm" onClick={() => window.print()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Print Receipt
          </Button>
        </div>
      </div>

      {/* Invoice Document Card */}
      <Card padding="none" className="overflow-hidden">
        {/* Invoice Brand Strip */}
        <div className="px-6 py-5 bg-[#F4F8F6] border-b border-[#DCE7E1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A7168]">Tax / Retail Invoice</p>
            <h2 className="text-lg font-bold text-[#0F241D] mt-0.5">{user?.shopName || 'DukaanSaathi Store'}</h2>
            {user?.fullName && <p className="text-xs text-[#5A7168]">Merchant: {user.fullName}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-[#5A7168]">Invoice ID</p>
            <p className="text-sm font-mono font-semibold text-[#0F241D]">#{sale.id.slice(0, 12).toUpperCase()}</p>
            <p className="text-xs text-[#5A7168] mt-1">
              {sale.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
              {sale.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        {/* Bill To & Payment Mode */}
        <div className="px-6 py-4 border-b border-[#EDF4F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar name={sale.customer} size="md" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A7168]">Billed To</p>
              <p className="text-sm font-bold text-[#0F241D]">{sale.customer}</p>
              {customer?.phone && <p className="text-xs text-[#5A7168]">{customer.phone}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5A7168]">Payment Method:</span>
            <Badge variant="outline">{sale.paymentMode.toUpperCase()}</Badge>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold uppercase tracking-wider text-[#5A7168]">
              <tr>
                <th className="py-3 px-6">#</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4 text-right">Unit Price</th>
                <th className="py-3 px-6 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF4F0]">
              {sale.items.map((item, i) => (
                <tr key={i}>
                  <td className="py-3.5 px-6 text-xs text-[#7D948B] tabular-nums">{i + 1}</td>
                  <td className="py-3.5 px-4 font-medium text-[#0F241D]">{item.product}</td>
                  <td className="py-3.5 px-4 text-right text-[#3E5C51] tabular-nums">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="py-3.5 px-4 text-right text-[#3E5C51] tabular-nums">
                    {fmt(item.price)}/{item.unit}
                  </td>
                  <td className="py-3.5 px-6 text-right font-semibold text-[#0F241D] tabular-nums">
                    {fmt(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Footer */}
        <div className="px-6 py-5 bg-[#F4F8F6] border-t border-[#DCE7E1] flex flex-col sm:items-end gap-2">
          <div className="w-full sm:w-72 space-y-2 text-sm">
            <div className="flex justify-between text-[#5A7168]">
              <span>Invoice Total</span>
              <span className="font-semibold text-[#0F241D] tabular-nums">{fmt(sale.total)}</span>
            </div>
            <div className="flex justify-between text-[#059669]">
              <span>Amount Received ({sale.paymentMode.toUpperCase()})</span>
              <span className="font-semibold tabular-nums">{fmt(sale.received)}</span>
            </div>
            {sale.outstanding > 0 && (
              <div className="flex justify-between pt-2 border-t border-[#DCE7E1] text-[#B45309] font-bold">
                <span>Outstanding Khata Due</span>
                <span className="tabular-nums">{fmt(sale.outstanding)}</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Khata Follow-up & Inventory Impact */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 no-print">
        <Card padding="md">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A7168] mb-3">Inventory Deducted</h3>
          <div className="space-y-2">
            {sale.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-[#233B32] font-medium">{item.product}</span>
                <Badge variant="error">−{item.quantity} {item.unit}</Badge>
              </div>
            ))}
          </div>
        </Card>

        {sale.outstanding > 0 && customer ? (
          <Card padding="md" className="bg-[#FFFBEB]/60 border-[#FDE68A] flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">Credit Settlement</h3>
              <p className="text-xs text-[#92400E] mt-1">
                {fmt(sale.outstanding)} from this bill is tracked under {sale.customer}&apos;s Khata account.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="border-[#FCD34D] text-[#B45309] hover:bg-[#FEF3C7]"
              onClick={() => navigate('customer-detail', { selectedCustomerId: customer.id })}
            >
              Open {sale.customer}&apos;s Khata Ledger →
            </Button>
          </Card>
        ) : (
          <Card padding="md" className="flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5A7168]">Settlement Status</p>
            <p className="text-sm font-semibold text-[#059669] mt-1">
              {sale.outstanding === 0 ? 'Fully settled at billing' : 'Pending Khata balance'}
            </p>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
