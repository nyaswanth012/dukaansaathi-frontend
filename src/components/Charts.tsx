import { useState, useMemo } from 'react';
import { fmt } from '../store';

export interface DailySeriesPoint {
  key: string;
  label: string;
  total: number;
  received: number;
  count: number;
}

function buildSmoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

// ── Smooth Emerald Area & Line Chart (Matching Reference Sales Overview) ─────
export function RevenueChart({
  data,
  height = 210,
}: {
  data: DailySeriesPoint[];
  height?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = useMemo(() => {
    const m = Math.max(...data.map(d => d.total), 0);
    return m > 0 ? Math.ceil((m * 1.2) / 100) * 100 : 1000;
  }, [data]);

  const width = 620;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const totalPoints = useMemo(() => {
    return data.map((d, i) => {
      const x = data.length <= 1 ? padLeft + innerW / 2 : padLeft + (i / (data.length - 1)) * innerW;
      const y = padTop + innerH - (maxVal > 0 ? (d.total / maxVal) * innerH : 0);
      return { x, y, ...d };
    });
  }, [data, innerW, innerH, maxVal]);

  const receivedPoints = useMemo(() => {
    return data.map((d, i) => {
      const x = data.length <= 1 ? padLeft + innerW / 2 : padLeft + (i / (data.length - 1)) * innerW;
      const y = padTop + innerH - (maxVal > 0 ? (d.received / maxVal) * innerH : 0);
      return { x, y };
    });
  }, [data, innerW, innerH, maxVal]);

  const totalPath = buildSmoothPath(totalPoints);
  const receivedPath = buildSmoothPath(receivedPoints);

  const areaPath =
    totalPoints.length > 0
      ? `${totalPath} L ${totalPoints[totalPoints.length - 1].x} ${padTop + innerH} L ${totalPoints[0].x} ${padTop + innerH} Z`
      : '';

  const yTicks = [1, 0.75, 0.5, 0.25, 0];

  const formatTick = (val: number) => {
    if (val === 0) return '0';
    if (val >= 1000) return `${Math.round(val / 100) / 10}k`;
    return `${Math.round(val)}`;
  };

  // Pick default highlighted peak if user isn't hovering and there is non-zero data
  const peakIdx = useMemo(() => {
    let best = -1;
    let bestVal = 0;
    data.forEach((d, i) => {
      if (d.total > bestVal) {
        bestVal = d.total;
        best = i;
      }
    });
    return best;
  }, [data]);

  const activeIdx = hoveredIdx !== null ? hoveredIdx : peakIdx;
  const activePoint = activeIdx >= 0 ? totalPoints[activeIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Sales overview chart"
      >
        <defs>
          <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="mintAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid lines */}
        {yTicks.map((ratio, idx) => {
          const y = padTop + innerH * (1 - ratio);
          return (
            <g key={idx}>
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-[#7D948B] text-[10px] tabular-nums"
              >
                {formatTick(maxVal * ratio)}
              </text>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E5EFEA"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
                strokeWidth="1"
              />
            </g>
          );
        })}

        {/* Area fills */}
        {areaPath && <path d={areaPath} fill="url(#emeraldAreaFill)" />}

        {/* Secondary collected line */}
        {receivedPath && (
          <path
            d={receivedPath}
            fill="none"
            stroke="#86EFAC"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}

        {/* Primary sales line */}
        {totalPath && (
          <path
            d={totalPath}
            fill="none"
            stroke="#046C4E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}

        {/* Active vertical guide */}
        {activePoint && activePoint.total > 0 && (
          <line
            x1={activePoint.x}
            y1={activePoint.y}
            x2={activePoint.x}
            y2={padTop + innerH}
            stroke="#10B981"
            strokeDasharray="3 3"
            strokeWidth="1.2"
            opacity="0.65"
          />
        )}

        {/* Data points & X labels */}
        {totalPoints.map((pt, i) => {
          const isActive = activeIdx === i;
          return (
            <g
              key={pt.key}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Invisible wide hit area */}
              <rect
                x={pt.x - innerW / Math.max(data.length, 1) / 2}
                y={padTop}
                width={innerW / Math.max(data.length, 1)}
                height={innerH + 20}
                fill="transparent"
              />
              {/* Secondary dot */}
              <circle
                cx={receivedPoints[i].x}
                cy={receivedPoints[i].y}
                r={isActive ? 4 : 3}
                fill="#FFFFFF"
                stroke="#6EE7B7"
                strokeWidth="2"
              />
              {/* Primary dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5 : 3.5}
                fill={isActive ? '#059669' : '#046C4E'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] ${isActive ? 'fill-[#0F241D] font-semibold' : 'fill-[#6B8279]'}`}
              >
                {pt.label}
              </text>
            </g>
          );
        })}

        {/* Floating dark-emerald tooltip pill */}
        {activePoint && activePoint.total > 0 && (
          <g
            transform={`translate(${Math.min(Math.max(activePoint.x, padLeft + 48), width - padRight - 48)}, ${Math.max(activePoint.y - 14, 24)})`}
            className="pointer-events-none"
          >
            <rect x="-46" y="-22" width="92" height="24" rx="7" fill="#04392C" />
            <text
              x="0"
              y="-7"
              textAnchor="middle"
              className="fill-white text-[10px] font-bold tabular-nums"
            >
              {fmt(activePoint.total)} ({activePoint.count})
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

// ── Payment Mode Distribution Bar + Breakdown ─────────────────────────────────
export function PaymentMethodChart({
  items,
}: {
  items: { label: string; amount: number; count: number; color: string }[];
}) {
  const total = items.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="h-3 w-full rounded-full bg-[#EAF2EE] overflow-hidden flex">
        {total > 0 ? (
          items.map(item => {
            const pct = (item.amount / total) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={item.label}
                style={{ width: `${pct}%`, backgroundColor: item.color }}
                className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                title={`${item.label}: ${fmt(item.amount)} (${Math.round(pct)}%)`}
              />
            );
          })
        ) : (
          <div className="w-full h-full bg-[#DCE7E1]/60" />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.map(item => {
          const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
          return (
            <div
              key={item.label}
              className="p-3 rounded-[12px] border border-[#E2ECE7] bg-[#F6FAF8] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F241D] truncate">{item.label}</p>
                  <p className="text-[11px] text-[#6B8279] tabular-nums">
                    {item.count} txn{item.count === 1 ? '' : 's'} · {pct}%
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-[#0F241D] tabular-nums">{fmt(item.amount)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Top Products Ranked Bars ──────────────────────────────────────────────────
export function TopProductsBars({
  products,
}: {
  products: { name: string; revenue: number; quantity: number; unit: string }[];
}) {
  const maxUnits = Math.max(...products.map(p => p.quantity), 1);

  if (products.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#6B8279]">
        Record sales to see top-selling products here.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {products.map((p, idx) => {
        const pct = Math.max(8, Math.round((p.quantity / maxUnits) * 100));
        return (
          <div key={p.name} className="flex items-center gap-3">
            <span className="text-xs font-bold text-[#4B635A] w-4 tabular-nums">{idx + 1}.</span>
            <div className="w-8 h-8 rounded-[8px] bg-[#ECFDF5] border border-[#D1FAE5] flex items-center justify-center text-[11px] font-bold text-[#057A55] flex-shrink-0">
              {p.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F241D] truncate">{p.name}</p>
                <span className="text-xs font-medium text-[#4B635A] tabular-nums flex-shrink-0">
                  {p.quantity} {p.unit}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#EAF2EE] overflow-hidden mt-1.5">
                <div
                  className="h-full rounded-full bg-[#059669] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
