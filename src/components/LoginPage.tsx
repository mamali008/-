import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BACKDROP_IMAGE_URL = '/src/assets/images/login_architectural_backdrop_1797518566109.jpg';

function GoogleMark() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { signInWithGoogle, signingIn, authError, clearAuthError } = useAuth();
  const [rememberSession, setRememberSession] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    if (!privacyOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPrivacyOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [privacyOpen]);

  const handleLogin = async () => {
    await signInWithGoogle(rememberSession);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 grid lg:grid-cols-12 items-stretch">
      {/* Form Column (Right in RTL) */}
      <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 bg-stone-50">
        <header className="flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            آوا پرتال
          </span>
        </header>

        <section
          aria-labelledby="login-heading"
          className="w-full max-w-md mx-auto my-auto py-12"
        >
          <p className="text-xs font-medium text-slate-500 mb-3">
            حساب کاربری یکپارچه
          </p>

          <h1
            id="login-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4 leading-tight [text-wrap:balance]"
          >
            ورود به حساب کاربری
          </h1>

          <p className="text-base text-slate-600 leading-relaxed mb-8">
            برای دسترسی به پروفایل شخصی، مدیریت نشست‌ها و همگام‌سازی تنظیمات خود، با حساب گوگل وارد شوید.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span className="leading-relaxed">{authError}</span>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                aria-label="بستن پیام خطا"
                className="shrink-0 rounded p-1 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="space-y-5">
            <button
              type="button"
              onClick={handleLogin}
              disabled={signingIn}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer whitespace-nowrap"
            >
              {signingIn ? (
                <>
                  <span
                    className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>در حال اتصال به گوگل...</span>
                </>
              ) : (
                <>
                  <span className="flex h-6 w-6 items-center justify-center rounded bg-white shrink-0">
                    <GoogleMark />
                  </span>
                  <span>ورود با حساب گوگل</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between gap-4 py-2 select-none">
              <div className="flex items-center gap-3 group">
                <button
                  id="remember-session"
                  type="button"
                  role="checkbox"
                  aria-checked={rememberSession}
                  onClick={() => setRememberSession((prev) => !prev)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                    rememberSession
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-transparent group-hover:border-slate-500'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                </button>
                <label
                  htmlFor="remember-session"
                  className="text-sm font-medium text-slate-700 cursor-pointer"
                >
                  مرا در این دستگاه به خاطر بسپار
                </label>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {rememberSession ? 'نشست ماندگار' : 'فقط تا بستن مرورگر'}
              </span>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200/80">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>احراز هویت استاندارد OAuth</span>
              <span aria-hidden="true">·</span>
              <span>محافظت از اطلاعات شخصی</span>
              <span aria-hidden="true">·</span>
              <span>همگام‌سازی فوری</span>
            </div>

            <div className="mt-5">
              <button
                type="button"
                aria-expanded={helpOpen}
                onClick={() => setHelpOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors cursor-pointer py-1"
              >
                <span>نیاز به راهنمایی برای ورود دارید؟</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    helpOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {helpOpen && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600 leading-relaxed space-y-2">
                  <p>
                    با کلیک روی دکمه ورود، پنجره رسمی انتخاب حساب گوگل باز می‌شود و بدون نیاز به ساخت رمز عبور جدید وارد پرتال می‌شوید.
                  </p>
                  <p>
                    اگر پنجره ورود باز نشد، مسدودکننده پنجره‌های بازشو (Pop-up Blocker) مرورگر را برای این سایت غیرفعال کنید.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        <footer className="flex items-center justify-between gap-4 pt-6 border-t border-slate-200/70 text-xs text-slate-500">
          <span>© ۱۴۰۵ آوا پرتال</span>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-slate-600 hover:text-slate-900 underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
          >
            حریم خصوصی و امنیت
          </button>
        </footer>
      </main>

      {/* Visual Showcase Column (Left in RTL) */}
      <aside className="lg:col-span-6 xl:col-span-7 relative hidden lg:block overflow-hidden bg-slate-900 min-h-[600px]">
        {!imageFailed ? (
          <img
            src={BACKDROP_IMAGE_URL}
            alt="فضای معماری مدرن و نورپردازی طبیعی آتریوم"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="lg:h-full w-full object-cover object-center"
          />
        ) : (
          <div className="lg:h-full w-full bg-gradient-to-br from-slate-800 via-slate-900 to-stone-950 flex items-center justify-center">
            <ShieldCheck className="h-16 w-16 text-slate-600" aria-hidden="true" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/15"
        />

        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16 text-white">
          <div className="max-w-lg">
            <p className="text-2xl xl:text-3xl font-semibold leading-snug tracking-tight mb-4 [text-wrap:balance]">
              دسترسی سریع، ساده و ایمن به حساب کاربری شخصی شما
            </p>
            <div className="pt-4 border-t border-white/20 flex items-center gap-3 text-sm text-slate-200">
              <Lock className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
              <span>احراز هویت تاییدشده با جداسازی کامل داده‌های هر کاربر</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Privacy & Security Modal */}
      {privacyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-slate-700" aria-hidden="true" />
                <h2 id="privacy-modal-title" className="text-base font-bold text-slate-900">
                  حریم خصوصی و امنیت حساب
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="بستن پنجره"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="py-5 space-y-3 text-sm text-slate-600 leading-relaxed">
              <p>
                اطلاعات هویتی شما مستقیماً از طریق احراز هویت امن گوگل بررسی می‌شود و هیچ رمز عبوری در سرورهای ما ذخیره نمی‌شود.
              </p>
              <p>
                مشخصات پروفایل و تاریخچه نشست‌ها به‌صورت اختصاصی فقط برای مالک همان حساب کاربری قابل مشاهده و ویرایش است.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
