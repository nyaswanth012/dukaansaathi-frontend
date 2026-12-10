import { useState, useEffect, useMemo } from 'react';
import { useApp, fmt, fmtDate } from '../store';
import { customersApi, KhataTransactionDto } from '../api/customersApi';
import {
  PageContainer,
  Button,
  Card,
  KPICard,
  SectionHeader,
  Badge,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Tabs,
  Avatar,
} from '../components/ui';
import { useTranslation } from 'react-i18next';

type KhataFilter = 'all' | 'outstanding' | 'clear';

export default function Khata() {
  const { customers, navigate, addCustomer } = useApp();
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<KhataFilter>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);

  const totalOutstanding = customers.reduce((a, c) => a + c.balance, 0);
  const withBalance = customers.filter(c => c.balance > 0);
  const clearCount = customers.filter(c => c.balance <= 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(c => {
      const matchSearch =
        !q || c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q));
      const matchFilter =
        filter === 'all' ||
        (filter === 'outstanding' && c.balance > 0) ||
        (filter === 'clear' && c.balance <= 0);
      return matchSearch && matchFilter;
    });
  }, [customers, search, filter]);

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    try {
      await addCustomer(newName.trim(), newPhone.trim() || undefined);
      setNewName('');
      setNewPhone('');
      setShowAdd(false);
    } finally {
      setAdding(false);
    }
  }

  return (
    <PageContainer maxWidth="max-w-[1120px]">
      <SectionHeader
        title={t('khata.title')}
        subtitle={t('khata.subtitle')}
        action={
          <Button onClick={() => setShowAdd(true)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            {t('khata.addCustomer')}
          </Button>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          label={t('khata.outstanding')}
          value={fmt(totalOutstanding)}
          sub={`Across ${withBalance.length} active debtor${withBalance.length === 1 ? '' : 's'}`}
          accent={totalOutstanding > 0 ? 'warning' : 'default'}
        />
        <KPICard
          label={t('khata.customersWithBalance')}
          value={String(withBalance.length)}
          sub={`${customers.length} total registered customers`}
        />
        <KPICard
          label="Settled / Clear Accounts"
          value={String(clearCount)}
          sub="Zero pending balance"
          accent="success"
        />
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t('khata.searchPlaceholder')}
          className="sm:max-w-sm flex-1"
        />
        <Tabs
          tabs={[
            { id: 'all', label: 'All', count: customers.length },
            { id: 'outstanding', label: t('khata.statusOutstanding'), count: withBalance.length },
            { id: 'clear', label: t('khata.statusClear'), count: clearCount },
          ]}
          active={filter}
          onChange={id => setFilter(id as KhataFilter)}
        />
      </div>

      {/* Customer List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 18a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          }
          title={t('khata.noCustomersYet')}
          description={t('khata.noCustomersDesc')}
          action={<Button onClick={() => setShowAdd(true)}>{t('khata.addCustomer')}</Button>}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="hidden md:grid grid-cols-[1.5fr_160px_140px_110px] px-5 py-3 bg-[#F4F8F6] border-b border-[#DCE7E1] text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider gap-4">
            <span>{t('khata.customer')}</span>
            <span>Contact</span>
            <span className="text-right">{t('khata.outstandingHeader')}</span>
            <span className="text-right">{t('khata.statusHeader')}</span>
          </div>
          <div className="divide-y divide-[#EDF4F0]">
            {filtered.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate('customer-detail', { selectedCustomerId: c.id })}
                className="w-full hover:bg-[#F4F8F6] transition-colors text-left cursor-pointer"
              >
                {/* Desktop */}
                <div className="hidden md:grid grid-cols-[1.5fr_160px_140px_110px] px-5 py-3.5 items-center gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={c.name} size="sm" />
                    <span className="text-sm font-semibold text-[#0F241D] truncate">{c.name}</span>
                  </div>
                  <span className="text-xs text-[#5A7168] tabular-nums">{c.phone || '—'}</span>
                  <p className={`text-sm font-bold text-right tabular-nums ${c.balance > 0 ? 'text-[#B45309]' : 'text-[#5A7168]'}`}>
                    {c.balance > 0 ? fmt(c.balance) : '₹0'}
                  </p>
                  <div className="flex justify-end">
                    <Badge variant={c.balance > 0 ? 'warning' : 'success'} dot>
                      {c.balance > 0 ? t('khata.statusOutstanding') : t('khata.statusClear')}
                    </Badge>
                  </div>
                </div>

                {/* Mobile */}
                <div className="md:hidden p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={c.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F241D] truncate">{c.name}</p>
                        {c.phone && <p className="text-xs text-[#5A7168]">{c.phone}</p>}
                      </div>
                    </div>
                    <Badge variant={c.balance > 0 ? 'warning' : 'success'} dot>
                      {c.balance > 0 ? t('khata.statusOutstanding') : t('khata.statusClear')}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#EDF4F0] text-xs">
                    <span className="text-[#5A7168]">Balance Due</span>
                    <span className={`text-sm font-bold tabular-nums ${c.balance > 0 ? 'text-[#B45309]' : 'text-[#059669]'}`}>
                      {c.balance > 0 ? fmt(c.balance) : '₹0 (Clear)'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={t('khata.addCustomer')} width="sm">
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <Input
            label={`${t('khata.customerName')} *`}
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="e.g. Ramesh Kumar"
            autoFocus
            required
          />
          <Input
            label="Phone Number (Optional)"
            value={newPhone}
            onChange={e => setNewPhone(e.target.value)}
            placeholder="e.g. 9876543210"
          />
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={() => setShowAdd(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" className="flex-1" loading={adding}>
              {t('khata.addCustomer')}
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
}

// ── Customer Detail ───────────────────────────────────────────────────────────
export function CustomerDetail() {
  const { customers, selectedCustomerId, navigate, recordPayment } = useApp();
  const customer = customers.find(c => c.id === selectedCustomerId) ?? customers[0];

  const [ledgerTxns, setLedgerTxns] = useState<KhataTransactionDto[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(false);

  const [showPayment, setShowPayment] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<'cash' | 'upi' | 'card'>('cash');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!customer?.id) return;
    let cancelled = false;
    setLoadingLedger(true);
    customersApi
      .getCustomerDetail(customer.id)
      .then(detail => {
        if (!cancelled && Array.isArray(detail.transactions)) {
          setLedgerTxns(detail.transactions);
        }
      })
      .catch(() => {
        // fallback cleanly
      })
      .finally(() => {
        if (!cancelled) setLoadingLedger(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customer?.id, customer?.balance]);

  if (!customer) return null;

  async function handleRecord() {
    const amountNum = parseFloat(payAmount);
    if (!amountNum || amountNum <= 0) return;
    setSaving(true);
    try {
      await recordPayment(customer.id, amountNum, payMode);
      const detail = await customersApi.getCustomerDetail(customer.id).catch(() => null);
      if (detail?.transactions) setLedgerTxns(detail.transactions);
      setShowPayment(false);
      setConfirming(false);
      setPayAmount('');
    } finally {
      setSaving(false);
    }
  }

  const totalCreditsAdded = ledgerTxns
    .filter(t => t.type !== 'DEBIT')
    .reduce((a, t) => a + Number(t.amount || 0), 0);
  const totalRepaid = ledgerTxns
    .filter(t => t.type === 'DEBIT')
    .reduce((a, t) => a + Number(t.amount || 0), 0);

  return (
    <PageContainer maxWidth="max-w-[780px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('khata')}
            aria-label="Back to Khata"
            className="w-9 h-9 rounded-[9px] border border-[#DCE7E1] bg-white flex items-center justify-center text-[#3E5C51] hover:text-[#0F241D] cursor-pointer flex-shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M12 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <Avatar name={customer.name} size="md" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#0F241D] truncate">{customer.name}</h1>
            <p className="text-xs text-[#5A7168]">{customer.phone || 'Registered Khata Customer'}</p>
          </div>
        </div>
        <Badge variant={customer.balance > 0 ? 'warning' : 'success'} dot>
          {customer.balance > 0 ? 'Balance Due' : 'Account Clear'}
        </Badge>
      </div>

      {/* Balance Card + Credit/Debit Summary */}
      <Card padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5A7168]">Outstanding Balance</p>
            <p className={`text-[36px] font-bold leading-none mt-2 tabular-nums ${customer.balance > 0 ? 'text-[#B45309]' : 'text-[#059669]'}`}>
              {fmt(customer.balance)}
            </p>
            <div className="flex items-center gap-4 mt-3 text-xs text-[#5A7168] tabular-nums">
              <span>Total Credit: <strong className="text-[#0F241D]">{fmt(totalCreditsAdded)}</strong></span>
              <span>Total Repaid: <strong className="text-[#059669]">{fmt(totalRepaid)}</strong></span>
            </div>
          </div>
          <Button onClick={() => setShowPayment(true)} disabled={customer.balance <= 0}>
            Record Payment
          </Button>
        </div>
      </Card>

      {/* Ledger Transaction History */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EDF4F0] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#0F241D]">Khata Ledger History</h3>
            <p className="text-xs text-[#5A7168] mt-0.5">Chronological credit &amp; repayment entries</p>
          </div>
          <span className="text-xs text-[#5A7168] tabular-nums">{ledgerTxns.length} entries</span>
        </div>

        {loadingLedger && ledgerTxns.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5A7168]">Loading customer ledger…</div>
        ) : ledgerTxns.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5A7168]">
            No Khata ledger transactions recorded for this customer yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EDF4F0]">
            {ledgerTxns.map(txn => {
              const isPayment = txn.type === 'DEBIT';
              return (
                <div key={txn.id} className="flex items-center justify-between px-5 py-3.5 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        isPayment
                          ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                          : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                      }`}
                    >
                      {isPayment ? '↓' : '↑'}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F241D] truncate">
                        {txn.note || (isPayment ? 'Payment received' : 'Credit sale')}
                      </p>
                      <p className="text-xs text-[#5A7168]">
                        {fmtDate(new Date(txn.createdAt))} · Balance after: <strong className="tabular-nums">{fmt(Number(txn.balanceAfter || 0))}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className={`text-sm font-bold tabular-nums ${isPayment ? 'text-[#059669]' : 'text-[#DC2626]'}`}>
                      {isPayment ? '−' : '+'}{fmt(Number(txn.amount))}
                    </span>
                    <p className="text-[10px] uppercase font-semibold text-[#7D948B]">
                      {isPayment ? 'Repaid' : txn.type}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Record Payment Modal */}
      <Modal
        open={showPayment}
        onClose={() => { setShowPayment(false); setConfirming(false); }}
        title={confirming ? `Confirm ${fmt(parseFloat(payAmount) || 0)} Payment?` : 'Record Customer Payment'}
        subtitle={`${customer.name} · Current Due: ${fmt(customer.balance)}`}
        width="sm"
      >
        {!confirming ? (
          <div className="space-y-4">
            <Input
              label="Amount Received (₹)"
              type="number"
              min="0.01"
              step="any"
              max={customer.balance}
              value={payAmount}
              onChange={e => setPayAmount(e.target.value)}
              placeholder="0"
              autoFocus
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPayAmount(String(customer.balance))}
                className="px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[#ECFDF5] text-[#057A55] hover:bg-[#D1FAE5] cursor-pointer"
              >
                Settle Full ({fmt(customer.balance)})
              </button>
              <button
                type="button"
                onClick={() => setPayAmount(String(Math.round(customer.balance / 2)))}
                className="px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[#EDF4F0] text-[#233B32] hover:bg-[#DCE7E1] cursor-pointer"
              >
                Half ({fmt(Math.round(customer.balance / 2))})
              </button>
            </div>

            <div>
              <label className="text-[13px] font-medium text-[#233B32] block mb-1.5">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['cash', 'upi', 'card'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMode(m)}
                    className={`py-2 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer uppercase ${
                      payMode === m
                        ? 'bg-[#0F241D] text-white border-[#0F241D]'
                        : 'bg-white text-[#3E5C51] border-[#DCE7E1] hover:border-[#C5D8CE]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {parseFloat(payAmount) > 0 && (
              <div className="bg-[#F4F8F6] border border-[#DCE7E1] rounded-[9px] px-4 py-2.5 flex justify-between text-xs">
                <span className="text-[#5A7168]">New Balance After</span>
                <span className={`font-bold tabular-nums ${Math.max(0, customer.balance - parseFloat(payAmount)) > 0 ? 'text-[#B45309]' : 'text-[#059669]'}`}>
                  {fmt(Math.max(0, customer.balance - parseFloat(payAmount)))}
                </span>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="secondary" className="flex-1" onClick={() => setShowPayment(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={() => setConfirming(true)}
                disabled={!payAmount || parseFloat(payAmount) <= 0}
              >
                Review Payment
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#F4F8F6] border border-[#DCE7E1] rounded-[10px] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5A7168]">Customer</span>
                <span className="font-semibold text-[#0F241D]">{customer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A7168]">Amount Received</span>
                <span className="font-bold text-[#059669] tabular-nums">{fmt(parseFloat(payAmount))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A7168]">Mode</span>
                <span className="uppercase font-semibold text-[#0F241D]">{payMode}</span>
              </div>
              <div className="flex justify-between border-t border-[#DCE7E1] pt-2 mt-2">
                <span className="text-[#5A7168]">Remaining Balance</span>
                <span className="font-bold text-[#0F241D] tabular-nums">
                  {fmt(Math.max(0, customer.balance - parseFloat(payAmount)))}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>
                Back
              </Button>
              <Button className="flex-1" onClick={handleRecord} loading={saving}>
                Confirm Payment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PageContainer>
  );
}
