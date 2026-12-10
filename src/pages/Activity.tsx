import { useState, useEffect, useMemo } from 'react';
import { useApp, fmt, fmtDate, ActivityEntry } from '../store';
import { paymentsApi } from '../api/paymentsApi';
import { PageContainer, SectionHeader, Tabs, EmptyState, SearchInput, Badge, Card } from '../components/ui';
import { useTranslation } from 'react-i18next';

type ActivityFilter = 'all' | 'sale' | 'inventory' | 'payment' | 'khata';

const typeConfig = {
  sale:      { label: 'Sale',      variant: 'info' as const,    dot: 'bg-[#057A55]' },
  inventory: { label: 'Inventory', variant: 'success' as const, dot: 'bg-[#059669]' },
  payment:   { label: 'Payment',   variant: 'success' as const, dot: 'bg-[#10B981]' },
  khata:     { label: 'Khata',     variant: 'warning' as const, dot: 'bg-[#D97706]' },
};

export default function Activity() {
  const { activity, customers } = useApp();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [search, setSearch] = useState('');
  const [paymentEntries, setPaymentEntries] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    paymentsApi
      .getPayments()
      .then(list => {
        if (cancelled) return;
        const mapped: ActivityEntry[] = list.slice(0, 10).map(p => ({
          id: 'pay_' + p.id,
          type: 'payment',
          title: `Payment received (${p.paymentMode || 'CASH'})`,
          description: `${p.customerName || 'Customer'} paid ${fmt(Number(p.amount) || 0)}${p.note ? ` — ${p.note}` : ''}`,
          date: p.createdAt ? new Date(p.createdAt) : new Date(),
        }));
        setPaymentEntries(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const combined = useMemo(() => {
    const khataEntries: ActivityEntry[] = customers
      .filter(c => c.balance > 0)
      .slice(0, 5)
      .map(c => ({
        id: 'khata_' + c.id,
        type: 'khata',
        title: 'Khata balance active',
        description: `${c.name} has an outstanding balance of ${fmt(c.balance)}`,
        date: new Date(),
      }));

    const all = [...activity, ...paymentEntries, ...khataEntries];
    return all.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [activity, paymentEntries, customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combined.filter(a => {
      const matchType = filter === 'all' || a.type === filter;
      const matchQuery =
        !q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [combined, filter, search]);

  return (
    <PageContainer maxWidth="max-w-[860px]">
      <SectionHeader
        title={t('activity.title')}
        subtitle={t('activity.subtitle')}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          tabs={[
            { id: 'all', label: 'All', count: combined.length },
            { id: 'sale', label: 'Sales', count: combined.filter(a => a.type === 'sale').length },
            { id: 'payment', label: 'Payments', count: combined.filter(a => a.type === 'payment').length },
            { id: 'khata', label: 'Khata', count: combined.filter(a => a.type === 'khata').length },
            { id: 'inventory', label: 'Inventory', count: combined.filter(a => a.type === 'inventory').length },
          ]}
          active={filter}
          onChange={id => setFilter(id as ActivityFilter)}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filter events…"
          className="sm:w-56"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10 7v3l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
          title={t('activity.noActivity')}
          description={t('activity.noActivityDesc')}
        />
      ) : (
        <div className="relative pl-1">
          {/* Timeline vertical rail */}
          <div className="absolute left-[21px] top-3 bottom-3 w-px bg-[#DCE7E1]" aria-hidden="true" />
          <div className="flex flex-col gap-2">
            {filtered.map((entry, i) => {
              const cfg = typeConfig[entry.type];
              const showDate = i === 0 || fmtDate(entry.date) !== fmtDate(filtered[i - 1].date);
              return (
                <div key={entry.id}>
                  {showDate && (
                    <div className="flex items-center gap-3 mb-2 mt-4 first:mt-0 relative">
                      <div className="w-9 flex-shrink-0" />
                      <span className="text-[11px] font-semibold text-[#5A7168] uppercase tracking-wider bg-[#F4F8F6] px-2 py-0.5 rounded">
                        {fmtDate(entry.date)}
                      </span>
                    </div>
                  )}
                  <div className="flex gap-3 items-start relative">
                    <div className="w-9 flex-shrink-0 flex items-center justify-center pt-3.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${cfg.dot} ring-4 ring-[#F4F8F6]`} />
                    </div>
                    <Card padding="sm" className="flex-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Badge variant={cfg.variant}>{cfg.label}</Badge>
                          <p className="text-sm font-semibold text-[#0F241D]">{entry.title}</p>
                        </div>
                        <span className="text-[11px] text-[#7D948B] tabular-nums">
                          {entry.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#3E5C51] mt-1.5">{entry.description}</p>
                    </Card>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
