import { useApp } from '../store';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="fixed bottom-20 md:bottom-12 right-4 sm:right-5 flex flex-col gap-2 z-[100] pointer-events-none">
      {toasts.map(t => {
        const styles =
          t.type === 'success'
            ? { bg: 'bg-white', border: 'border-[#A7F3D0]', iconBg: 'bg-[#ECFDF5] text-[#059669]', text: 'text-[#0F241D]' }
            : t.type === 'error'
            ? { bg: 'bg-white', border: 'border-[#FECDD3]', iconBg: 'bg-[#FFF1F2] text-[#E11D48]', text: 'text-[#0F241D]' }
            : { bg: 'bg-white', border: 'border-[#BFDBFE]', iconBg: 'bg-[#EFF6FF] text-[#2563EB]', text: 'text-[#0F241D]' };

        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto animate-toast-in flex items-center gap-3 px-3.5 py-3 rounded-[12px] saas-popover border text-sm font-medium max-w-sm ${styles.bg} ${styles.border} ${styles.text}`}
          >
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${styles.iconBg}`}>
              {t.type === 'success' ? '✓' : t.type === 'error' ? '!' : 'i'}
            </span>
            <span className="flex-1 text-[13px] leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#8AA197] hover:text-[#0F241D] p-1 rounded cursor-pointer transition-colors"
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
