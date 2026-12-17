import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PROFILE_CONSTRAINTS, type PortalSection } from '../types/auth';

function formatPersianDate(millis: number | null): string {
  if (!millis) return 'ثبت نشده';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(millis));
  } catch {
    return new Date(millis).toLocaleString();
  }
}

export function AccountPortal() {
  const {
    user,
    profile,
    profileLoading,
    loginHistory,
    historyLoading,
    signOutUser,
    updateUserProfile,
    updateSessionPreference,
    refreshLoginHistory,
  } = useAuth();

  const [activeSection, setActiveSection] = useState<PortalSection>('overview');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPref, setSavingPref] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayNameInput(profile.displayName);
      setBioInput(profile.bio ?? '');
    } else if (user) {
      setDisplayNameInput(user.displayName ?? '');
      setBioInput('');
    }
  }, [profile, user]);

  if (!user) return null;

  const effectiveName = profile?.displayName || user.displayName || 'کاربر گرامی';
  const effectiveEmail = profile?.email || user.email || '';
  const effectivePhoto = profile?.photoURL || user.photoURL || '';
  const rememberSession = profile?.rememberSession ?? true;

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaveMessage(null);
    const trimmedName = displayNameInput.trim();
    if (trimmedName.length < PROFILE_CONSTRAINTS.DISPLAY_NAME_MIN) {
      setSaveMessage({ type: 'error', text: 'لطفاً نام نمایشی خود را وارد کنید.' });
      return;
    }

    setSavingProfile(true);
    try {
      await updateUserProfile({
        displayName: trimmedName,
        bio: bioInput.trim(),
      });
      setSaveMessage({ type: 'success', text: 'تغییرات پروفایل با موفقیت ذخیره شد.' });
    } catch (error) {
      setSaveMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'ذخیره تغییرات انجام نشد.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePersistence = async () => {
    setSavingPref(true);
    try {
      await updateSessionPreference(!rememberSession);
    } finally {
      setSavingPref(false);
    }
  };

  const navItems: { id: PortalSection; label: string }[] = [
    { id: 'overview', label: 'نمای کلی' },
    { id: 'profile', label: 'پروفایل کاربری' },
    { id: 'history', label: 'سابقه ورود' },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            آوا پرتال
          </a>

          <nav aria-label="بخش‌های حساب کاربری" className="hidden sm:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeSection === item.id
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>خروج از حساب</span>
          </button>
        </div>

        {/* Mobile section switcher */}
        <div className="sm:hidden border-t border-slate-100 px-6 py-2 flex items-center gap-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 space-y-8">
        {/* Identity Summary Header */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            {effectivePhoto && !avatarFailed ? (
              <img
                src={effectivePhoto}
                alt={effectiveName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-16 w-16 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                <UserIcon className="h-7 w-7" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                {effectiveName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span dir="ltr" className="font-mono text-slate-700">
                  {effectiveEmail}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{user.emailVerified ? 'ایمیل تاییدشده' : 'در انتظار تایید'}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100 text-xs text-slate-500 shrink-0">
            <div>
              <p className="text-slate-400 mb-0.5">شناسه کاربری</p>
              <p dir="ltr" className="font-mono tabular-nums text-slate-700">
                {user.uid.slice(0, 12)}…
              </p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">روش ورود</p>
              <p className="font-medium text-slate-700">حساب گوگل</p>
            </div>
          </div>
        </section>

        {(activeSection === 'overview' || activeSection === 'profile') && (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Profile Edit Form */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="pb-5 mb-6 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">اطلاعات پروفایل</h2>
                <p className="text-xs text-slate-500 mt-1">
                  نام نمایشی و معرفی کوتاه شما در پایگاه داده اختصاصی حساب ذخیره می‌شود.
                </p>
              </div>

              {profileLoading ? (
                <div className="space-y-4 py-2" aria-busy="true">
                  <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
                  <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="displayName" className="text-sm font-medium text-slate-700">
                        نام نمایشی
                      </label>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {displayNameInput.length}/{PROFILE_CONSTRAINTS.DISPLAY_NAME_MAX}
                      </span>
                    </div>
                    <input
                      id="displayName"
                      type="text"
                      required
                      maxLength={PROFILE_CONSTRAINTS.DISPLAY_NAME_MAX}
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      placeholder="نام و نام خانوادگی"
                      className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="bio" className="text-sm font-medium text-slate-700">
                        معرفی کوتاه یا سمت
                      </label>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {bioInput.length}/{PROFILE_CONSTRAINTS.BIO_MAX}
                      </span>
                    </div>
                    <textarea
                      id="bio"
                      rows={3}
                      maxLength={PROFILE_CONSTRAINTS.BIO_MAX}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="توضیح مختصری درباره خودتان بنویسید..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  {saveMessage && (
                    <p
                      role="status"
                      className={`text-xs font-medium flex items-center gap-2 ${
                        saveMessage.type === 'success' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{saveMessage.text}</span>
                    </p>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Session Preference Panel */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="pb-5 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">تنظیمات نشست و امنیت</h2>
                <p className="text-xs text-slate-500 mt-1">
                  نحوه نگهداری نشست ورود در این مرورگر را مدیریت کنید.
                </p>
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900">ماندگاری نشست ورود</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {rememberSession
                      ? 'حساب شما پس از بستن مرورگر همچنان متصل می‌ماند.'
                      : 'با بستن مرورگر، نشست کاربری شما به‌صورت خودکار بسته می‌شود.'}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={rememberSession}
                  disabled={savingPref}
                  onClick={handleTogglePersistence}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60 ${
                    rememberSession ? 'bg-slate-900' : 'bg-slate-200'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      rememberSession ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                <div className="flex items-center justify-between">
                  <span>ایجاد پروفایل</span>
                  <span className="tabular-nums text-slate-700">
                    {formatPersianDate(profile?.createdAt?.toMillis() ?? null)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>آخرین ویرایش</span>
                  <span className="tabular-nums text-slate-700">
                    {formatPersianDate(profile?.updatedAt?.toMillis() ?? null)}
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}

        {(activeSection === 'overview' || activeSection === 'history') && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 pb-5 mb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">سابقه ورودهای اخیر</h2>
                <p className="text-xs text-slate-500 mt-1">
                  گزارش ورودهای ثبت‌شده برای این حساب کاربری
                </p>
              </div>

              <button
                type="button"
                onClick={refreshLoginHistory}
                disabled={historyLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${historyLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>به‌روزرسانی</span>
              </button>
            </div>

            {historyLoading ? (
              <div className="space-y-3 py-2" aria-busy="true">
                <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            ) : loginHistory.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Clock className="h-8 w-8 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">هنوز ورودی ثبت نشده است</p>
                <p className="text-xs text-slate-500">
                  پس از ورود جدید با حساب گوگل، جزئیات دستگاه و زمان در اینجا نمایش داده می‌شود.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 font-medium">دستگاه و مرورگر</th>
                      <th className="py-3 font-medium">سرویس احراز هویت</th>
                      <th className="py-3 font-medium text-left">زمان ثبت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loginHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                        <td className="py-3 text-slate-800 font-medium">
                          <span dir="ltr" className="inline-block">
                            {item.deviceLabel}
                          </span>
                        </td>
                        <td className="py-3 text-slate-600 text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            <span>{item.provider === 'google.com' ? 'حساب گوگل' : item.provider}</span>
                          </span>
                        </td>
                        <td className="py-3 text-left text-xs text-slate-500 tabular-nums">
                          {formatPersianDate(item.createdAt?.toMillis() ?? null)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
