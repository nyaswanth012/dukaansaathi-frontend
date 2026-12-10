import {
  ReactNode,
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  forwardRef,
  useState,
  useEffect,
} from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, LangCode } from '../i18n/i18n';

// ── Page Container ────────────────────────────────────────────────────────────
export function PageContainer({
  children,
  maxWidth = 'max-w-[1360px]',
  className = '',
}: {
  children: ReactNode;
  maxWidth?: string;
  className?: string;
}) {
  return (
    <div className={`page-shell ${maxWidth} mx-auto px-4 sm:px-6 lg:px-7 py-5 pb-20 md:pb-6 flex flex-col gap-5 animate-fade-in ${className}`}>
      {children}
    </div>
  );
}

// ── Button ────────────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'dark';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-all duration-150 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] whitespace-nowrap';
  const sizes = {
    xs: 'px-2.5 py-1 text-xs',
    sm: 'px-3 py-1.5 text-[13px]',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-[15px]',
  };
  const variants = {
    primary:
      'bg-[#057A55] text-white hover:bg-[#046C4E] shadow-[0_2px_6px_rgba(5,122,85,0.25)]',
    dark:
      'bg-[#032B21] text-white hover:bg-[#064032] shadow-[0_2px_6px_rgba(3,43,33,0.22)]',
    secondary:
      'bg-white text-[#233B32] border border-[#D9E6DF] hover:bg-[#F3F8F5] hover:border-[#B9D3C7] shadow-[0_1px_2px_rgba(5,46,34,0.03)]',
    ghost:
      'text-[#4B635A] hover:bg-[#EAF2EE] hover:text-[#0F241D]',
    danger:
      'bg-[#E11D48] text-white hover:bg-[#BE123C] shadow-[0_2px_6px_rgba(225,29,72,0.22)]',
    success:
      'bg-[#059669] text-white hover:bg-[#047857] shadow-[0_2px_6px_rgba(5,150,105,0.22)]',
  };

  return (
    <button
      type={type}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size={14} color="currentColor" />}
      {children}
    </button>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ size = 18, color = '#057A55' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      className="animate-spin-slow flex-shrink-0"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="7" stroke={color} strokeOpacity="0.2" strokeWidth="2.4" />
      <path d="M9 2a7 7 0 0 1 7 7" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-[10px] ${className}`} aria-hidden="true" />;
}

export function KPISkeletonGrid({ count = 5 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} padding="md" className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-[12px]" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-24" />
            </div>
          </div>
          <Skeleton className="h-3 w-28" />
        </Card>
      ))}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'outline' | 'purple';
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'default', dot = false, children, className = '' }: BadgeProps) {
  const variants = {
    default: 'bg-[#F1F5F3] text-[#4B635A] border border-[#DCE7E1]',
    success: 'bg-[#DCFCE7] text-[#047857] border border-[#A7F3D0]',
    warning: 'bg-[#FFEDD5] text-[#C2410C] border border-[#FED7AA]',
    error:   'bg-[#FFE4E6] text-[#BE123C] border border-[#FECDD3]',
    info:    'bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE]',
    purple:  'bg-[#EDE9FE] text-[#6D28D9] border border-[#DDD6FE]',
    outline: 'bg-white border border-[#D0DFD8] text-[#4B635A]',
  };
  const dotColors = {
    default: 'bg-[#6B8279]',
    success: 'bg-[#10B981]',
    warning: 'bg-[#F97316]',
    error:   'bg-[#F43F5E]',
    info:    'bg-[#3B82F6]',
    purple:  'bg-[#8B5CF6]',
    outline: 'bg-[#6B8279]',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-tight whitespace-nowrap ${variants[variant]} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColors[variant]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

// ── Input ─────────────────────────────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  prefix?: string;
  suffix?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, prefix, suffix, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-[13px] font-medium text-[#233B32]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-3 text-[#6B8279] text-sm font-medium pointer-events-none">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`w-full border border-[#DCE7E1] rounded-[10px] bg-white text-[#0F241D] text-sm px-3.5 py-2.5 placeholder-[#8AA197] transition-all
              hover:border-[#BDD2C7]
              focus:outline-none focus:border-[#059669] focus:ring-3 focus:ring-[#ECFDF5]
              disabled:bg-[#F3F7F5] disabled:text-[#8AA197] disabled:cursor-not-allowed
              ${error ? 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#FFE4E6]' : ''}
              ${prefix ? 'pl-8' : ''}
              ${suffix ? 'pr-8' : ''}
              ${className}`}
            {...props}
          />
          {suffix && (
            <span className="absolute right-3 text-[#6B8279] text-sm font-medium pointer-events-none">
              {suffix}
            </span>
          )}
        </div>
        {error && <p className="text-xs text-[#E11D48] font-medium" role="alert">{error}</p>}
        {hint && !error && <p className="text-xs text-[#6B8279]">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

// ── Search Input ──────────────────────────────────────────────────────────────
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        className="absolute left-3.5 text-[#8AA197] pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M11 11l3.2 3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 border border-[#DCE7E1] rounded-[10px] bg-white text-sm text-[#0F241D] placeholder-[#8AA197] transition-all hover:border-[#BDD2C7] focus:outline-none focus:border-[#059669] focus:ring-3 focus:ring-[#ECFDF5]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-[#8AA197] hover:text-[#0F241D] hover:bg-[#EAF2EE] cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

// ── Select ────────────────────────────────────────────────────────────────────
interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export function Select({ label, error, className = '', children, id, ...props }: SelectProps) {
  const selectId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={selectId} className="text-[13px] font-medium text-[#233B32]">{label}</label>}
      <div className="relative">
        <select
          id={selectId}
          className={`w-full border border-[#DCE7E1] rounded-[10px] bg-white text-[#0F241D] text-sm pl-3.5 pr-9 py-2.5 appearance-none cursor-pointer transition-all
            hover:border-[#BDD2C7]
            focus:outline-none focus:border-[#059669] focus:ring-3 focus:ring-[#ECFDF5]
            ${error ? 'border-[#E11D48]' : ''}
            ${className}`}
          {...props}
        >
          {children}
        </select>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B8279] pointer-events-none"
          aria-hidden="true"
        >
          <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && <p className="text-xs text-[#E11D48] font-medium" role="alert">{error}</p>}
    </div>
  );
}

// ── Textarea ──────────────────────────────────────────────────────────────────
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, className = '', id, ...props }: TextareaProps) {
  const textareaId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={textareaId} className="text-[13px] font-medium text-[#233B32]">{label}</label>}
      <textarea
        id={textareaId}
        className={`w-full border border-[#DCE7E1] rounded-[10px] bg-white text-[#0F241D] text-sm px-3.5 py-2.5 placeholder-[#8AA197] resize-none transition-all
          hover:border-[#BDD2C7]
          focus:outline-none focus:border-[#059669] focus:ring-3 focus:ring-[#ECFDF5]
          ${error ? 'border-[#E11D48]' : ''}
          ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#E11D48] font-medium" role="alert">{error}</p>}
    </div>
  );
}

// ── Card ──────────────────────────────────────────────────────────────────────
interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, className = '', onClick, padding = 'md' }: CardProps) {
  const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' };
  return (
    <div
      className={`saas-card rounded-[16px] ${paddings[padding]} ${
        onClick ? 'cursor-pointer saas-card-interactive' : ''
      } ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

// ── KPI Card (Reference Image Style: Tinted Wash + Solid Icon + Sparkline) ────
export type KPITint = 'emerald' | 'blue' | 'purple' | 'orange' | 'pink' | 'default' | 'success' | 'warning' | 'error';

interface KPICardProps {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  accent?: KPITint;
  trend?: { label: string; positive?: boolean };
  sparkline?: boolean;
  actionLabel?: string;
  onClick?: () => void;
}

const SPARKLINE_PATHS: Record<string, string> = {
  emerald: 'M2 18 C12 16, 18 11, 28 13 C36 14, 42 6, 52 8 C58 9, 64 3, 70 5',
  blue:    'M2 16 C14 14, 22 18, 32 10 C42 4, 50 12, 60 6 C64 4, 68 3, 70 2',
  purple:  'M2 17 C16 15, 24 8, 34 11 C44 14, 52 5, 62 7 C66 8, 68 4, 70 3',
  orange:  'M2 12 C14 9, 22 15, 32 11 C42 7, 50 16, 60 9 C65 6, 68 11, 70 12',
  pink:    'M2 14 C16 12, 26 15, 38 10 C48 7, 58 12, 70 8',
};

export function KPICard({
  label,
  value,
  sub,
  icon,
  accent = 'default',
  trend,
  sparkline = false,
  actionLabel,
  onClick,
}: KPICardProps) {
  const normalized: 'emerald' | 'blue' | 'purple' | 'orange' | 'pink' =
    accent === 'success' || accent === 'default'
      ? 'emerald'
      : accent === 'warning'
      ? 'orange'
      : accent === 'error'
      ? 'pink'
      : accent;

  const styles = {
    emerald: {
      card: 'bg-gradient-to-br from-[#F0FBF6] via-white to-[#ECFDF5]/60 border-[#D5EEE2]',
      icon: 'bg-[#059669] text-white shadow-[0_4px_10px_rgba(5,150,105,0.28)]',
      value: 'text-[#0F241D]',
      stroke: '#10B981',
    },
    blue: {
      card: 'bg-gradient-to-br from-[#F0F7FF] via-white to-[#EFF6FF]/60 border-[#D7E6FB]',
      icon: 'bg-[#2563EB] text-white shadow-[0_4px_10px_rgba(37,99,235,0.28)]',
      value: 'text-[#0F241D]',
      stroke: '#3B82F6',
    },
    purple: {
      card: 'bg-gradient-to-br from-[#F6F3FF] via-white to-[#F5F3FF]/60 border-[#E2D9FB]',
      icon: 'bg-[#7C3AED] text-white shadow-[0_4px_10px_rgba(124,58,237,0.28)]',
      value: 'text-[#0F241D]',
      stroke: '#8B5CF6',
    },
    orange: {
      card: 'bg-gradient-to-br from-[#FFF7EF] via-white to-[#FFF7ED]/60 border-[#FDE2C8]',
      icon: 'bg-[#EA580C] text-white shadow-[0_4px_10px_rgba(234,88,12,0.28)]',
      value: 'text-[#0F241D]',
      stroke: '#F97316',
    },
    pink: {
      card: 'bg-gradient-to-br from-[#FFF1F5] via-white to-[#FDF2F8]/60 border-[#FAD4E1]',
      icon: 'bg-[#E11D48] text-white shadow-[0_4px_10px_rgba(225,29,72,0.26)]',
      value: 'text-[#0F241D]',
      stroke: '#F43F5E',
    },
  }[normalized];

  return (
    <div
      onClick={onClick}
      className={`rounded-[16px] border p-4 flex flex-col justify-between gap-2.5 shadow-[0_1px_3px_rgba(5,46,34,0.04)] ${styles.card} ${
        onClick ? 'cursor-pointer saas-card-interactive' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <div className={`w-11 h-11 rounded-[12px] flex items-center justify-center flex-shrink-0 ${styles.icon}`}>
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-[#4B635A] font-medium truncate">{label}</p>
          <p className={`text-[21px] sm:text-[23px] font-bold leading-tight tracking-tight tabular-nums mt-0.5 animate-count-up ${styles.value}`}>
            {value}
          </p>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          {trend && (
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
                trend.positive !== false ? 'text-[#059669]' : 'text-[#DC2626]'
              }`}
            >
              {trend.label}
            </span>
          )}
          {!trend && sub && (
            <p className="text-[11px] font-medium text-[#5A7168] truncate">{sub}</p>
          )}
          {trend && sub && (
            <p className="text-[11px] text-[#6B8279] truncate">{sub}</p>
          )}
          {actionLabel && (
            <span className="text-[11px] font-semibold text-[#4B635A] hover:text-[#0F241D]">
              {actionLabel}
            </span>
          )}
        </div>

        {sparkline && (
          <svg width="72" height="22" viewBox="0 0 72 22" fill="none" className="flex-shrink-0 opacity-85" aria-hidden="true">
            <path
              d={SPARKLINE_PATHS[normalized]}
              stroke={styles.stroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  width?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ open, onClose, title, subtitle, children, width = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-[#032B21]/40 backdrop-blur-[2px] animate-fade-in" />
      <div
        className={`relative bg-white rounded-[18px] w-full ${widths[width]} border border-[#DCE7E1] saas-popover animate-slide-up overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#EDF4F0]">
            <div>
              <h2 className="text-base font-semibold text-[#0F241D]">{title}</h2>
              {subtitle && <p className="text-xs text-[#6B8279] mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[#6B8279] hover:text-[#0F241D] hover:bg-[#EAF2EE] transition-colors cursor-pointer flex-shrink-0"
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
interface TabsProps {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, active, onChange, className = '' }: TabsProps) {
  return (
    <div
      className={`inline-flex gap-1 bg-[#EAF2EE] border border-[#DCE7E1] rounded-[11px] p-1 overflow-x-auto max-w-full ${className}`}
      role="tablist"
    >
      {tabs.map(t => {
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[13px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap
              ${isActive
                ? 'bg-white text-[#0F241D] shadow-[0_1px_2px_rgba(3,43,33,0.08)]'
                : 'text-[#5A7168] hover:text-[#0F241D]'}`}
          >
            {t.label}
            {t.count != null && (
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                  isActive ? 'bg-[#ECFDF5] text-[#057A55] font-semibold' : 'bg-[#DCE7E1] text-[#5A7168]'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── Loading Dots ──────────────────────────────────────────────────────────────
export function LoadingDots() {
  return (
    <span className="flex gap-1 items-center" aria-hidden="true">
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-1" />
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-2" />
      <span className="w-1.5 h-1.5 rounded-full bg-current dot-3" />
    </span>
  );
}

// ── Divider ───────────────────────────────────────────────────────────────────
export function Divider({ className = '' }: { className?: string }) {
  return <hr className={`border-[#E2ECE7] ${className}`} />;
}

// ── Empty State ───────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card padding="lg" className="flex flex-col items-center justify-center py-14 gap-4 text-center">
      <div className="w-12 h-12 rounded-[12px] bg-[#EAF2EE] border border-[#D5E6DD] flex items-center justify-center text-[#057A55]">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-[#0F241D]">{title}</p>
        {description && <p className="text-xs text-[#6B8279] mt-1 max-w-sm leading-relaxed">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </Card>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────────
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const safeName = (name || 'C').trim();
  const initials = safeName
    .split(/\s+/)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'C';
  const colors = [
    'bg-[#057A55]',
    'bg-[#2563EB]',
    'bg-[#7C3AED]',
    'bg-[#EA580C]',
    'bg-[#047857]',
    'bg-[#0284C7]',
  ];
  const color = colors[safeName.charCodeAt(0) % colors.length];
  const sizes = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
  };
  return (
    <div className={`${sizes[size]} ${color} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 shadow-xs`}>
      {initials}
    </div>
  );
}

// ── Section Header ────────────────────────────────────────────────────────────
export function SectionHeader({
  title,
  subtitle,
  action,
  badge,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[22px] sm:text-[24px] font-bold text-[#0F241D] leading-tight tracking-[-0.02em]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && <p className="text-[#5A7168] mt-1 text-sm">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">{action}</div>}
    </div>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: 'paid' | 'partial' | 'credit' }) {
  const { t } = useTranslation();
  const map = {
    paid:    { label: t('status.paid'),    variant: 'success' as const },
    partial: { label: t('status.partial'), variant: 'info' as const },
    credit:  { label: t('status.credit'),  variant: 'warning' as const },
  };
  const { label, variant } = map[status];
  return <Badge variant={variant}>{label}</Badge>;
}

// ── Confirmation Modal ────────────────────────────────────────────────────────
interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'danger' | 'success';
  loading?: boolean;
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  loading,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onClose} width="sm">
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#0F241D]">{title}</h3>
          {description && <p className="text-sm text-[#5A7168] mt-1 leading-relaxed">{description}</p>}
        </div>
        <div className="flex gap-2 justify-end pt-1">
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant={confirmVariant} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Inline Editable Field ─────────────────────────────────────────────────────
interface EditableFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}

export function EditableField({ label, value, onChange, type = 'text' }: EditableFieldProps) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[#EDF4F0] last:border-0 gap-3">
      <span className="text-xs font-medium text-[#5A7168] w-28 flex-shrink-0">{label}</span>
      {editing ? (
        <input
          type={type}
          value={value}
          autoFocus
          onChange={e => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={e => { if (e.key === 'Enter') setEditing(false); }}
          className="flex-1 text-sm text-right text-[#0F241D] bg-[#ECFDF5]/60 rounded px-2 py-0.5 border border-[#059669] outline-none"
        />
      ) : (
        <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
          <span className="text-sm font-semibold text-[#0F241D] text-right truncate">{value}</span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit ${label}`}
            className="text-[#8AA197] hover:text-[#057A55] transition-colors cursor-pointer p-1 rounded hover:bg-[#ECFDF5]"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M8.5 1.5l2 2L4 10H2V8l6.5-6.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

// ── Language Selector ─────────────────────────────────────────────────────────
export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);

  const current = SUPPORTED_LANGUAGES.find(l => l.code === i18n.language?.split('-')[0]) || SUPPORTED_LANGUAGES[0];

  function handleSelect(code: LangCode) {
    i18n.changeLanguage(code);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center gap-1.5 border border-[#DCE7E1] rounded-full text-[13px] text-[#233B32] bg-white hover:bg-[#F3F8F5] hover:border-[#BDD2C7] transition-all cursor-pointer ${
          compact ? 'px-3 py-1.5' : 'px-3.5 py-1.5'
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-[#4B635A] flex-shrink-0">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8 1.5C8 1.5 6 4 6 8s2 6.5 2 6.5M8 1.5C8 1.5 10 4 10 8s-2 6.5-2 6.5M1.5 8h13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <span className="font-medium max-w-[74px] truncate">{current.nativeLabel}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-[#6B8279]">
          <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            className="absolute right-0 top-full mt-1.5 z-40 w-56 max-h-80 overflow-y-auto bg-white border border-[#DCE7E1] rounded-[14px] saas-popover animate-slide-down p-1"
          >
            {SUPPORTED_LANGUAGES.map(lang => {
              const selected = lang.code === current.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleSelect(lang.code as LangCode)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-[9px] text-sm cursor-pointer transition-colors text-left
                    ${selected
                      ? 'bg-[#ECFDF5] text-[#057A55] font-semibold'
                      : 'text-[#233B32] hover:bg-[#F3F7F5]'
                    }`}
                >
                  <span>{lang.nativeLabel}</span>
                  <span className="text-xs text-[#6B8279]">{lang.code !== 'en' ? lang.label : 'EN'}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
