import React, { useState, useEffect, useMemo } from 'react';
import { useApp, fmt, fmtDate } from '../store';
import { paymentsApi, PaymentDto } from '../api/paymentsApi';
import { customersApi, CustomerDto } from '../api/customersApi';
import {
  PageContainer,
  Button,
  Card,
  KPICard,
  SectionHeader,
  Badge,
  Modal,
  Tabs,
  SearchInput,
  Avatar,
  EmptyState,
} from '../components/ui';
import { PaymentMethodChart } from '../components/Charts';

type ModeFilter = 'ALL' | 'CASH' | 'UPI' | 'CARD';

export default function Payments() {
  const { showToast, refreshData, customers: storeCustomers } = useApp();
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');
  const [search, setSearch] = useState('');

  // Record Payment modal state
  const [showModal, setShowModal] = useState(false);
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('CASH');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function fetchPayments() {
    try {
      setLoading(true);
      setError(null);
      const data = await paymentsApi.getPayments();
      setPayments(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }

  async function openRecordModal() {
    setShowModal(true);
    try {
      const custList = await customersApi.getCustomers(false);
      setCustomers(custList);
      if (custList.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(custList[0].id);
      }
    } catch {
      showToast('error', 'Failed to load customers for payment.');
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCustomerId) {
      showToast('error', 'Please select a customer.');
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast('error', 'Please enter a valid payment amount greater than ₹0.');
      return;
    }

    try {
      setSubmitting(true);
      await customersApi.recordPayment(selectedCustomerId, {
        amount: numAmount,
        paymentMode: mode,
        note: note.trim() || undefined,
      });
      showToast('success', `Recorded payment of ${fmt(numAmount)} successfully!`);
      setShowModal(false);
      setAmount('');
      setNote('');
      await fetchPayments();
      await refreshData();
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || 'Failed to record payment.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    fetchPayments();
  }, []);

  const totalCollected = payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const cashPayments = payments.filter(p => p.paymentMode?.toUpperCase() === 'CASH');
  const upiPayments = payments.filter(p => p.paymentMode?.toUpperCase() === 'UPI');
  const cardPayments = payments.filter(p => p.paymentMode?.toUpperCase() === 'CARD');

  const cashTotal = cashPayments.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const upiTotal = upiPayments.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const cardTotal = cardPayments.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const pendingKhata = storeCustomers.reduce((a, c) => a + (c.balance || 0), 0);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter(p => {
      const matchMode = modeFilter === 'ALL' || p.paymentMode?.toUpperCase() === modeFilter;
      const matchQuery =
        !q ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.note || '').toLowerCase().includes(q) ||
        (p.paymentMode || '').toLowerCase().includes(q);
      return matchMode && matchQuery;
    });
  }, [payments, modeFilter, search]);

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  return (
    <PageContainer>
      <SectionHeader
        title="Payments & Collections"
        subtitle="Track received settlements across Cash, UPI, and Card, plus pending Khata dues."
        action={
          <Button variant="primary" onClick={openRecordModal}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Record Payment
          </Button>
        }
      />

      {/* Payment Analytics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Collected"
          value={fmt(totalCollected)}
          sub={`${payments.length} verified payment${payments.length === 1 ? '' : 's'}`}
          accent="success"
        />
        <KPICard
          label="UPI Collections"
          value={fmt(upiTotal)}
          sub={`${upiPayments.length} digital transaction${upiPayments.length === 1 ? '' : 's'}`}
        />
        <KPICard
          label="Cash Collections"
          value={fmt(cashTotal)}
          sub={`${cashPayments.length} cash settlement${cashPayments.length === 1 ? '' : 's'}`}
        />
        <KPICard
          label="Pending Khata Dues"
          value={fmt(pendingKhata)}
          sub="Awaiting customer repayment"
          accent={pendingKhata > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Payment Mode Breakdown Chart */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#0F241D]">Payment Method Breakdown</h3>
            <p className="text-xs text-[#5A7168]">Volume &amp; value split across Cash, UPI, and Card</p>
          </div>
          <Badge variant="info" dot>Settled Ledger</Badge>
        </div>
        <PaymentMethodChart
          items={[
            { label: 'UPI / Digital', amount: upiTotal, count: upiPayments.length, color: '#057A55' },
            { label: 'Cash', amount: cashTotal, count: cashPayments.length, color: '#059669' },
            { label: 'Card', amount: cardTotal, count: cardPayments.length, color: '#D97706' },
          ]}
        />
      </Card>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          tabs={[
            { id: 'ALL', label: 'All', count: payments.length },
            { id: 'UPI', label: 'UPI', count: upiPayments.length },
            { id: 'CASH', label: 'Cash', count: cashPayments.length },
            { id: 'CARD', label: 'Card', count: cardPayments.length },
          ]}
          active={modeFilter}
          onChange={id => setModeFilter(id as ModeFilter)}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search customer or note…"
          className="sm:w-64"
        />
      </div>

      {/* Transaction History */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EDF4F0] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0F241D]">Transaction History</h3>
          <span className="text-xs text-[#5A7168] tabular-nums">{filteredPayments.length} shown</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-[#5A7168]">Loading payment records…</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-[#DC2626] bg-[#FEF2F2]">{error}</div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
              title="No matching payments"
              description="Payments from completed sales and Khata repayments will appear here."
              action={<Button size="sm" variant="secondary" onClick={openRecordModal}>Record Payment</Button>}
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-[#0F241D]">
                <thead className="bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5">Date &amp; Time</th>
                    <th className="py-3 px-5">Customer</th>
                    <th className="py-3 px-5">Method</th>
                    <th className="py-3 px-5">Remarks</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4F0]">
                  {filteredPayments.map(p => (
                    <tr key={p.id} className="hover:bg-[#F4F8F6] transition-colors">
                      <td className="py-3.5 px-5 text-xs text-[#5A7168] whitespace-nowrap tabular-nums">
                        {p.createdAt ? fmtDate(new Date(p.createdAt)) : '—'}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.customerName || 'Walk-in'} size="sm" />
                          <span className="font-medium text-[#0F241D]">{p.customerName || 'Direct / Walk-in'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant={p.paymentMode?.toUpperCase() === 'UPI' ? 'info' : 'default'}>
                          {p.paymentMode || 'CASH'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#5A7168]">
                        {p.note || (p.saleId ? `Sale #${p.saleId.substring(0, 8)}` : 'Khata repayment')}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant="success" dot>Settled</Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right font-bold text-[#059669] tabular-nums">
                        +{fmt(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#EDF4F0]">
              {filteredPayments.map(p => (
                <div key={p.id} className="p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={p.customerName || 'Walk-in'} size="sm" />
                      <span className="text-sm font-semibold text-[#0F241D] truncate">
                        {p.customerName || 'Direct / Walk-in'}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-[#059669] tabular-nums">+{fmt(p.amount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#5A7168]">
                    <span>{p.createdAt ? fmtDate(new Date(p.createdAt)) : '—'}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={p.paymentMode?.toUpperCase() === 'UPI' ? 'info' : 'default'}>
                        {p.paymentMode || 'CASH'}
                      </Badge>
                      <Badge variant="success" dot>Settled</Badge>
                    </div>
                  </div>
                  {(p.note || p.saleId) && (
                    <p className="text-xs text-[#5A7168] pt-1 border-t border-[#EDF4F0]">
                      {p.note || `Sale #${p.saleId?.substring(0, 8)}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Record Payment Modal */}
      <Modal open={showModal} title="Record Customer Payment" subtitle="Settle a customer's Khata balance" onClose={() => setShowModal(false)}>
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#233B32] mb-1.5">
              Select Customer <span className="text-[#DC2626]">*</span>
            </label>
            {customers.length === 0 ? (
              <div className="text-xs text-[#5A7168] bg-[#F4F8F6] p-3 rounded-[9px] border border-[#DCE7E1]">
                No customers found. Add a customer first in Khata.
              </div>
            ) : (
              <select
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
                className="w-full text-sm border border-[#DCE7E1] rounded-[9px] px-3 py-2.5 bg-white text-[#0F241D] focus:outline-none focus:border-[#057A55]"
                required
              >
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''} — Due: {fmt(c.balance)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedCustomer && (
            <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-[9px] flex items-center justify-between text-xs text-[#92400E]">
              <span>Current Outstanding Due</span>
              <span className="font-bold text-sm text-[#B45309] tabular-nums">{fmt(selectedCustomer.balance)}</span>
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium text-[#233B32] mb-1.5">
              Amount Received (₹) <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="e.g. 500"
              className="w-full text-sm border border-[#DCE7E1] rounded-[9px] px-3.5 py-2.5 text-[#0F241D] focus:outline-none focus:border-[#057A55]"
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#233B32] mb-1.5">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {['CASH', 'UPI', 'CARD'].map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`py-2 px-3 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer ${
                    mode === m
                      ? 'bg-[#0F241D] text-white border-[#0F241D]'
                      : 'bg-white text-[#3E5C51] border-[#DCE7E1] hover:border-[#C5D8CE]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#233B32] mb-1.5">Note / Reference (Optional)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. GPay ref #1234 or partial repayment"
              className="w-full text-sm border border-[#DCE7E1] rounded-[9px] px-3.5 py-2.5 text-[#0F241D] focus:outline-none focus:border-[#057A55]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EDF4F0]">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting} disabled={customers.length === 0}>
              Save Payment
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
}
