import { useState } from 'react';
import { PageContainer, SectionHeader, Input, Button, Card, Divider, Badge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../store';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, LangCode } from '../i18n/i18n';

export default function Settings() {
  const { user, logout } = useAuth();
  const { navigate, showToast } = useApp();
  const { t, i18n } = useTranslation();

  const [shopName, setShopName] = useState(user?.shopName || '');
  const [ownerName, setOwnerName] = useState(user?.fullName || '');
  const [email] = useState(user?.email || '');
  const [lang, setLang] = useState<LangCode>((i18n.language?.split('-')[0] as LangCode) || 'en');
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() => {
    return (localStorage.getItem('dukaanai_density') as 'comfortable' | 'compact') || 'comfortable';
  });
  const [lowStockNotif, setLowStockNotif] = useState(true);
  const [paymentNotif, setPaymentNotif] = useState(true);
  const [khataNotif, setKhataNotif] = useState(true);
  const [saved, setSaved] = useState(false);

  function handleLangChange(code: LangCode) {
    setLang(code);
    i18n.changeLanguage(code);
  }

  function handleDensityChange(next: 'comfortable' | 'compact') {
    setDensity(next);
    localStorage.setItem('dukaanai_density', next);
    document.documentElement.dataset.density = next;
  }

  function handleSave() {
    setSaved(true);
    showToast('success', t('settings.saved'));
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <PageContainer maxWidth="max-w-[820px]">
      <SectionHeader
        title={t('settings.title')}
        subtitle="Manage your store profile, regional language, appearance, and notifications."
      />

      {/* Profile & Shop Information */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7168]">
          {t('settings.storeProfile')}
        </h2>
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDF4F0]">
            <div>
              <p className="text-sm font-semibold text-[#0F241D]">{shopName || 'Your Store'}</p>
              <p className="text-xs text-[#5A7168]">{email}</p>
            </div>
            {user?.shopId && <Badge variant="info">ID: {user.shopId.slice(0, 8)}</Badge>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('settings.shopName')}
              value={shopName}
              onChange={e => setShopName(e.target.value)}
              placeholder="Your Store Name"
            />
            <Input
              label={t('settings.ownerName')}
              value={ownerName}
              onChange={e => setOwnerName(e.target.value)}
              placeholder="Owner Full Name"
            />
          </div>
          <Input
            label={t('settings.email')}
            value={email}
            disabled
          />
        </Card>
      </div>

      {/* Language & AI */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7168]">
          {t('settings.aiLocalization')}
        </h2>
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-[13px] font-medium text-[#233B32]">{t('settings.interfaceLanguage')}</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {SUPPORTED_LANGUAGES.map(({ code, nativeLabel, label }) => (
                <button
                  key={code}
                  onClick={() => handleLangChange(code as LangCode)}
                  type="button"
                  className={`py-2 px-3 rounded-[9px] text-xs font-medium border transition-all cursor-pointer text-left flex items-center justify-between ${
                    lang === code
                      ? 'bg-[#0F241D] text-white border-[#0F241D] shadow-xs'
                      : 'bg-white text-[#233B32] border-[#DCE7E1] hover:border-[#C5D8CE] hover:bg-[#F4F8F6]'
                  }`}
                >
                  <span>{nativeLabel}</span>
                  <span className={`text-[10px] ${lang === code ? 'text-[#7D948B]' : 'text-[#7D948B]'}`}>
                    {code.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#5A7168]">{t('settings.languageNote')}</p>
          </div>

          <Divider />

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#0F241D]">{t('settings.currency')}</p>
              <p className="text-xs text-[#5A7168]">{t('settings.currencyNote')}</p>
            </div>
            <Badge variant="outline">{t('settings.currencyValue')}</Badge>
          </div>

          <Divider />

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#0F241D]">{t('settings.aiVerification')}</p>
              <p className="text-xs text-[#5A7168]">{t('settings.aiVerificationNote')}</p>
            </div>
            <Badge variant="success" dot>{t('settings.aiVerificationStatus')}</Badge>
          </div>
        </Card>
      </div>

      {/* Appearance Settings */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7168]">
          Appearance &amp; Workspace
        </h2>
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#0F241D]">Layout Density</p>
              <p className="text-xs text-[#5A7168]">Adjust spacing across tables, cards, and dashboard panels</p>
            </div>
            <div className="flex items-center gap-1.5 bg-[#EDF4F0] p-1 rounded-[9px]">
              {(['comfortable', 'compact'] as const).map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleDensityChange(opt)}
                  className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold capitalize transition-all cursor-pointer ${
                    density === opt
                      ? 'bg-white text-[#0F241D] shadow-xs'
                      : 'text-[#5A7168] hover:text-[#0F241D]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Notifications */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7168]">
          {t('settings.notifications')}
        </h2>
        <Card padding="md" className="divide-y divide-[#EDF4F0]">
          {[
            { label: t('settings.notifLowStock'), sub: t('settings.notifLowStockDesc'), value: lowStockNotif, set: setLowStockNotif },
            { label: t('settings.notifPayment'), sub: t('settings.notifPaymentDesc'), value: paymentNotif, set: setPaymentNotif },
            { label: t('settings.notifKhata'), sub: t('settings.notifKhataDesc'), value: khataNotif, set: setKhataNotif },
          ].map(n => (
            <div key={n.label} className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1 gap-4">
              <div>
                <p className="text-sm font-medium text-[#0F241D]">{n.label}</p>
                <p className="text-xs text-[#5A7168] mt-0.5">{n.sub}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={n.value}
                onClick={() => n.set(!n.value)}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer flex-shrink-0 ${
                  n.value ? 'bg-[#057A55]' : 'bg-[#C5D8CE]'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                    n.value ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </Card>
      </div>

      {/* Legal & Compliance */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7168]">
          {t('settings.legal')}
        </h2>
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#0F241D]">{t('settings.termsOfService')}</p>
              <p className="text-xs text-[#5A7168]">{t('settings.termsDesc')}</p>
            </div>
            <Button variant="secondary" size="xs" onClick={() => navigate('terms-of-service')}>
              {t('settings.viewTerms')}
            </Button>
          </div>

          <Divider />

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#0F241D]">{t('settings.privacyPolicy')}</p>
              <p className="text-xs text-[#5A7168]">{t('settings.privacyDesc')}</p>
            </div>
            <Button variant="secondary" size="xs" onClick={() => navigate('privacy-policy')}>
              {t('settings.viewPrivacy')}
            </Button>
          </div>
        </Card>
      </div>

      {/* Account Actions */}
      <div className="flex items-center justify-between pt-2">
        <Button variant="secondary" onClick={logout} className="text-[#DC2626] hover:bg-[#FEF2F2] hover:border-[#FECACA]">
          {t('settings.signOut')}
        </Button>
        <Button variant="primary" onClick={handleSave}>
          {saved ? t('settings.saved') : t('settings.savePreferences')}
        </Button>
      </div>
    </PageContainer>
  );
}
