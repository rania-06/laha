import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import {
  REGIONS,
  type AccountType,
  type RegionId,
} from '../data/startups';
import { useAuth, type AuthErrorCode } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Language } from '../i18n/translations';
import { LahaLogo } from './LahaLogo';

export type AuthIntentReason =
  | 'startup'
  | 'client'
  | 'dashboard'
  | 'message'
  | 'general';

interface AuthPageProps {
  lang: Language;
  reason?: AuthIntentReason;
  onBack: () => void;
}

type AuthTab = 'signin' | 'signup';

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function getAuthErrorCopy(code: AuthErrorCode, isAr: boolean): string {
  switch (code) {
    case 'popup-blocked':
      return isAr
        ? 'قام المتصفح بحظر نافذة Google. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول مجددًا.'
        : 'Browser blocked the Google sign-in popup. Please allow popups and try again.';
    case 'invalid-credential':
      return isAr
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من البيانات أو أعد تعيين كلمة المرور.'
        : 'Incorrect email or password. Please double-check or reset your password.';
    case 'email-already-in-use':
      return isAr
        ? 'هذا البريد الإلكتروني مسجل مسبقًا. جرّب تسجيل الدخول مباشرة.'
        : 'This email is already registered. Try signing in instead.';
    case 'weak-password':
      return isAr
        ? 'كلمة المرور ضعيفة؛ يجب أن تتكون من 6 أحرف على الأقل.'
        : 'Password is too short. Please use at least 6 characters.';
    case 'invalid-email':
      return isAr
        ? 'صيغة البريد الإلكتروني غير صحيحة.'
        : 'Please enter a valid email address.';
    case 'too-many-requests':
      return isAr
        ? 'محاولات كثيرة متتالية. انتظر قليلًا ثم أعد المحاولة.'
        : 'Too many attempts. Please wait a moment and try again.';
    case 'operation-not-allowed':
      return isAr
        ? 'التسجيل بالبريد غير مفعّل حاليًا في إعدادات المصادقة؛ يمكنك المتابعة فورًا باستخدام Google.'
        : 'Email sign-in is not enabled in authentication settings yet. You can continue instantly with Google.';
    default:
      return isAr
        ? 'تعذّر إتمام العملية حاليًا. يرجى المحاولة مجددًا.'
        : 'Could not complete authentication right now. Please try again.';
  }
}

export function AuthPage({
  lang,
  reason = 'general',
  onBack,
}: AuthPageProps) {
  const {
    user,
    needsOnboarding,
    authError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPasswordEmail,
    saveUserProfile,
    signOutUser,
    clearAuthError,
  } = useAuth();
  const { isDark } = useTheme();

  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [tab, setTab] = useState<AuthTab>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [busyGoogle, setBusyGoogle] = useState(false);
  const [busyForm, setBusyForm] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Email/Password fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Account creation / onboarding profile fields
  const [accountType, setAccountType] = useState<AccountType>(
    reason === 'client' ? 'client' : 'startup'
  );
  const [displayName, setDisplayName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [regionId, setRegionId] = useState<RegionId>('riyadh');
  const [contactInfo, setContactInfo] = useState('');

  useEffect(() => {
    if (reason === 'client') setAccountType('client');
    if (reason === 'startup') setAccountType('startup');
  }, [reason]);

  const syncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (user && syncedUidRef.current !== user.uid) {
      syncedUidRef.current = user.uid;
      if (user.displayName) {
        setDisplayName(user.displayName);
      }
    } else if (!user) {
      syncedUidRef.current = null;
    }
  }, [user]);

  const showOnboarding = Boolean(user && needsOnboarding);

  const clearInlineErrors = () => {
    if (localError) setLocalError(null);
    if (authError) clearAuthError();
  };

  const handleSwitchTab = (next: AuthTab) => {
    setTab(next);
    setShowPassword(false);
    setLocalError(null);
    setResetSent(false);
    clearAuthError();
  };

  const handleGoogleContinue = async () => {
    setLocalError(null);
    setResetSent(false);
    clearAuthError();
    setBusyGoogle(true);
    await signInWithGoogle();
    setBusyGoogle(false);
  };

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);
    clearAuthError();

    if (!email.trim().includes('@') || password.length < 6) {
      setLocalError(
        isAr
          ? 'أدخل بريدًا إلكترونيًا صحيحًا وكلمة مرور من 6 أحرف على الأقل.'
          : 'Enter a valid email address and a password of at least 6 characters.'
      );
      return;
    }

    setBusyForm(true);
    await signInWithEmail(email, password);
    setBusyForm(false);
  };

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);
    clearAuthError();

    if (displayName.trim().length < 2) {
      setLocalError(
        isAr
          ? 'يرجى إدخال اسمك الكامل (حرفان على الأقل).'
          : 'Please enter your full name (at least 2 characters).'
      );
      return;
    }
    if (!email.trim().includes('@')) {
      setLocalError(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email.'
      );
      return;
    }
    if (password.length < 6) {
      setLocalError(
        isAr
          ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setBusyForm(true);
    await registerWithEmail({
      email,
      password,
      displayName,
      accountType,
      organizationName,
      regionId,
      contactInfo,
    });
    setBusyForm(false);
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setResetSent(false);
    clearAuthError();

    if (!email.trim().includes('@')) {
      setLocalError(
        isAr
          ? 'أدخل بريدك الإلكتروني أولًا لنرسل لك رابط استعادة كلمة المرور.'
          : 'Enter your email address first so we can send a reset link.'
      );
      return;
    }

    setBusyForm(true);
    const ok = await resetPasswordEmail(email);
    setBusyForm(false);
    if (ok) {
      setResetSent(true);
    }
  };

  const handleOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (displayName.trim().length < 2) {
      setLocalError(
        isAr
          ? 'يرجى إدخال اسمك الكامل (حرفان على الأقل).'
          : 'Please enter your full name (at least 2 characters).'
      );
      return;
    }

    setBusyForm(true);
    try {
      await saveUserProfile({
        displayName: displayName.trim(),
        accountType,
        organizationName: organizationName.trim(),
        regionId,
        contactInfo: contactInfo.trim(),
      });
    } catch {
      setLocalError(
        isAr
          ? 'تعذّر حفظ بيانات حسابك حاليًا. حاول مجددًا.'
          : 'Could not save your profile right now. Please try again.'
      );
    } finally {
      setBusyForm(false);
    }
  };

  const contextHint = (() => {
    if (reason === 'startup') {
      return isAr
        ? 'ادخل لنشر خدمات شركتك الناشئة وإدارة الطلبات الواردة.'
        : 'Sign in to publish your startup services and manage incoming requests.';
    }
    if (reason === 'client') {
      return isAr
        ? 'ادخل لإرسال طلب مطابقة موثّق ومتابعة ردود الشركات.'
        : 'Sign in to send verified match briefs and track startup responses.';
    }
    if (reason === 'message') {
      return isAr
        ? 'ادخل لبدء محادثة مباشرة ومحفوظة مع الشركة الناشئة.'
        : 'Sign in to start a direct saved conversation with the startup.';
    }
    if (reason === 'dashboard') {
      return isAr
        ? 'ادخل للوصول إلى لوحتك لإدارة الخدمات والطلبات والرسائل.'
        : 'Sign in to open your dashboard for services, requests, and messages.';
    }
    return isAr
      ? 'حساب واحد يمنحك الحفظ الدائم والمراسلة المباشرة ولوحة الإدارة الكاملة.'
      : 'One account unlocks cloud saving, direct messaging, and your management dashboard.';
  })();

  const displayedError =
    localError || (authError ? getAuthErrorCopy(authError, isAr) : null);

  return (
    <section className="min-h-[calc(100vh-3.5rem)] bg-[#f5f5f7] py-8 transition-colors duration-200 dark:bg-[#050507] sm:py-12 lg:py-16">
      <div className="duo-safe-container mx-auto max-w-5xl">
        {/* Clean Back Link */}
        {!showOnboarding && (
          <button
            type="button"
            onClick={onBack}
            className="apple-btn-ghost mb-6 inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] cursor-pointer"
          >
            <BackArrow className="h-3.5 w-3.5 text-[#0071e3] dark:text-[#2997ff]" aria-hidden="true" />
            <span>{isAr ? 'العودة إلى سوق الخدمات' : 'Back to Marketplace'}</span>
          </button>
        )}

        {/* Split Luxury Apple Card (Dual-Screen Hinge-Aware, Harmonized in Light & Dark Mode) */}
        <div className="duo-split-auth grid grid-cols-1 overflow-hidden rounded-[2rem] border border-[#d2d2d7]/75 bg-white shadow-xl dark:border-white/12 dark:bg-[#141416] lg:grid-cols-12">
          {/* Brand Studio Column (Seamless Apple Light Surface in Daylight, Deep Obsidian in Dark Mode) */}
          <div className="duo-pane-1 relative flex flex-col justify-between border-b border-[#e5e5ea] bg-[#fbfbfd] p-7 text-[#1d1d1f] transition-colors duration-200 dark:border-white/10 dark:bg-[#0d0e12] dark:text-white sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-e">
            <div>
              <div className="inline-flex items-center gap-2.5">
                <LahaLogo className="h-8 w-8 shrink-0" inverted={isDark} />
                <span className="text-lg font-bold tracking-tight">
                  {isAr ? 'لها' : 'Laha'}
                </span>
              </div>

              <h1 className="mt-7 text-2xl font-bold leading-snug tracking-tight text-[#1d1d1f] dark:text-white sm:text-3xl">
                {showOnboarding
                  ? isAr
                    ? 'خطوة أخيرة وتبدأ رحلتك.'
                    : 'One quick step to begin.'
                  : tab === 'signin'
                    ? isAr
                      ? 'أهلًا بعودتك إلى لها.'
                      : 'Welcome back to Laha.'
                    : isAr
                      ? 'أنشئ حسابك خلال ثوانٍ.'
                      : 'Create your account in seconds.'}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                {contextHint}
              </p>
            </div>

            <div className="mt-8 space-y-4 border-t border-[#e5e5ea] pt-6 dark:border-white/12">
              <div>
                <p className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff]">
                  {isAr ? 'للشركات الناشئة' : 'For Startups'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#515154] dark:text-[#b4b4ba]">
                  {isAr
                    ? 'انشر خدماتك، أدر الطلبات الواردة، وتواصل مع العملاء مباشرة.'
                    : 'Publish services, approve matching briefs, and chat directly.'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0284c7] dark:text-[#64d2ff]">
                  {isAr ? 'للعملاء وأصحاب المشاريع' : 'For Clients'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#515154] dark:text-[#b4b4ba]">
                  {isAr
                    ? 'راسل الشركات، قارن العروض، وتابع حالة طلباتك من لوحة واحدة.'
                    : 'Message startups, compare proposals, and track every request.'}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Auth / Onboarding Column */}
          <div className="duo-pane-2 p-6 sm:p-10 lg:col-span-7">
            {showOnboarding ? (
              /* Seamless Inline Onboarding for First-Time Google Sign-In */
              <form onSubmit={handleOnboardingSubmit} className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff]">
                      {isAr ? 'إعداد الملف الشخصي' : 'Profile Setup'}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {isAr ? 'اختر دورك في المنصة' : 'Choose your role'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                    }}
                    className="text-xs font-semibold text-[#515154] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white cursor-pointer"
                  >
                    {isAr ? 'تبديل الحساب' : 'Switch account'}
                  </button>
                </div>

                {/* Role Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: 'startup' as const,
                        Icon: Building2,
                        title: isAr ? 'شركة ناشئة' : 'Startup',
                        desc: isAr
                          ? 'عرض الخدمات واستقبال الطلبات'
                          : 'List services & review requests',
                      },
                      {
                        id: 'client' as const,
                        Icon: Briefcase,
                        title: isAr ? 'عميل' : 'Client',
                        desc: isAr
                          ? 'إرسال الاحتياجات والمراسلة'
                          : 'Send briefs & message startups',
                      },
                    ] as const
                  ).map(({ id, Icon, title, desc }) => {
                    const selected = accountType === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAccountType(id)}
                        aria-pressed={selected}
                        className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-all duration-150 active:scale-[0.985] cursor-pointer ${
                          selected
                            ? 'border-[#0071e3] bg-[#0071e3]/7 dark:border-[#2997ff] dark:bg-[#2997ff]/12'
                            : 'border-[#d2d2d7] bg-[#f5f5f7]/60 hover:border-[#86868b] dark:border-[#2c2c2e] dark:bg-[#1c1c1e] dark:hover:border-[#636366]'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            selected
                              ? 'text-[#0071e3] dark:text-[#2997ff]'
                              : 'text-[#515154] dark:text-[#a1a1a6]'
                          }`}
                        />
                        <div>
                          <p className="text-sm font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">
                            {title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#515154] dark:text-[#a1a1a6]">
                            {desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-onboard-name"
                      className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                    >
                      {isAr ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <input
                      id="auth-onboard-name"
                      type="text"
                      required
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-onboard-org"
                      className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                    >
                      {accountType === 'startup'
                        ? isAr
                          ? 'اسم الشركة الناشئة'
                          : 'Startup Name'
                        : isAr
                          ? 'اسم الجهة (اختياري)'
                          : 'Organization (optional)'}
                    </label>
                    <input
                      id="auth-onboard-org"
                      type="text"
                      maxLength={140}
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-onboard-region"
                      className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                    >
                      {isAr ? 'المنطقة' : 'Region'}
                    </label>
                    <div className="relative mt-1.5">
                      <select
                        id="auth-onboard-region"
                        value={regionId}
                        onChange={(e) => setRegionId(e.target.value as RegionId)}
                        className="min-h-11 w-full appearance-none rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-3.5 pe-9 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:focus:border-[#2997ff] cursor-pointer"
                      >
                        {REGIONS.map((reg) => (
                          <option key={reg.id} value={reg.id}>
                            {reg.label[lang]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#515154] dark:text-[#a1a1a6]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-onboard-contact"
                      className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                    >
                      {isAr ? 'وسيلة التواصل (اختياري)' : 'Contact (optional)'}
                    </label>
                    <input
                      id="auth-onboard-contact"
                      type="text"
                      maxLength={200}
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      placeholder={isAr ? 'جوال أو بريد عمل' : 'Phone or work email'}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff]"
                    />
                  </div>
                </div>

                {displayedError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                    <span>{displayedError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busyForm}
                  className="apple-btn-primary min-h-12 w-full justify-center text-sm"
                >
                  {busyForm && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {busyForm
                      ? isAr
                        ? 'جارٍ الحفظ...'
                        : 'Saving...'
                      : isAr
                        ? 'إكمال الدخول'
                        : 'Complete Setup'}
                  </span>
                </button>
              </form>
            ) : (
              /* Dedicated Sign In / Create Account Experience */
              <div>
                {/* Apple Spring Segmented Switcher */}
                <div
                  role="tablist"
                  aria-label={isAr ? 'خيارات الحساب' : 'Account mode'}
                  className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f5f5f7] p-1 dark:bg-[#1c1c1e]"
                >
                  {(
                    [
                      {
                        key: 'signin' as const,
                        label: isAr ? 'تسجيل الدخول' : 'Sign In',
                      },
                      {
                        key: 'signup' as const,
                        label: isAr ? 'إنشاء حساب جديد' : 'Create Account',
                      },
                    ] as const
                  ).map((item) => {
                    const active = tab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSwitchTab(item.key)}
                        className={`relative min-h-11 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
                          active
                            ? 'text-[#1d1d1f] dark:text-white'
                            : 'text-[#515154] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="auth-page-tab-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-xl bg-white shadow-xs dark:bg-[#2c2c2e]"
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Instant Google Continue */}
                <button
                  type="button"
                  onClick={handleGoogleContinue}
                  disabled={busyGoogle || busyForm}
                  className="apple-btn-secondary mt-5 min-h-12 w-full justify-center text-sm"
                >
                  {busyGoogle ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GoogleMark />
                  )}
                  <span>
                    {busyGoogle
                      ? isAr
                        ? 'جارٍ الاتصال بـ Google...'
                        : 'Connecting to Google...'
                      : tab === 'signin'
                        ? isAr
                          ? 'المتابعة باستخدام Google'
                          : 'Continue with Google'
                        : isAr
                          ? 'إنشاء حساب سريع عبر Google'
                          : 'Sign up instantly with Google'}
                  </span>
                </button>

                {/* Crisp Divider */}
                <div className="my-5 flex items-center gap-3 text-xs text-[#6e6e73] dark:text-[#8e8e93]">
                  <span className="h-px flex-1 bg-[#e5e5ea] dark:bg-[#2c2c2e]" />
                  <span>
                    {isAr ? 'أو بالبريد الإلكتروني' : 'or with email'}
                  </span>
                  <span className="h-px flex-1 bg-[#e5e5ea] dark:bg-[#2c2c2e]" />
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  {tab === 'signin' ? (
                    <motion.form
                      key="auth-form-signin"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleSignInSubmit}
                      noValidate
                      className="space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="auth-signin-email"
                          className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                        >
                          {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                        </label>
                        <div className="relative mt-1.5">
                          <Mail
                            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signin-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              clearInlineErrors();
                            }}
                            placeholder="name@company.sa"
                            className="min-h-12 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-10 pe-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="auth-signin-password"
                            className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                          >
                            {isAr ? 'كلمة المرور' : 'Password'}
                          </label>
                          <button
                            type="button"
                            onClick={handleForgotPassword}
                            className="text-xs font-semibold text-[#0066cc] hover:underline dark:text-[#2997ff] cursor-pointer"
                          >
                            {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                          </button>
                        </div>
                        <div className="relative mt-1.5">
                          <Lock
                            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signin-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              clearInlineErrors();
                            }}
                            placeholder="••••••••"
                            className="min-h-12 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-10 pe-11 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={
                              showPassword
                                ? isAr
                                  ? 'إخفاء كلمة المرور'
                                  : 'Hide password'
                                : isAr
                                  ? 'إظهار كلمة المرور'
                                  : 'Show password'
                            }
                            className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#515154] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {resetSent && (
                        <div
                          role="status"
                          className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          <span>
                            {isAr
                              ? 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.'
                              : 'A password reset link has been sent to your email.'}
                          </span>
                        </div>
                      )}

                      {displayedError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                          <span>{displayedError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={busyForm || busyGoogle}
                        className="apple-btn-primary min-h-12 w-full justify-center text-sm"
                      >
                        {busyForm && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>
                          {busyForm
                            ? isAr
                              ? 'جارٍ تسجيل الدخول...'
                              : 'Signing in...'
                            : isAr
                              ? 'تسجيل الدخول'
                              : 'Sign In'}
                        </span>
                      </button>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="auth-form-signup"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleSignUpSubmit}
                      noValidate
                      className="space-y-4"
                    >
                      {/* Clean 2-Option Account Role Picker */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {(
                          [
                            {
                              id: 'startup' as const,
                              Icon: Building2,
                              label: isAr ? 'حساب شركة ناشئة' : 'Startup',
                            },
                            {
                              id: 'client' as const,
                              Icon: Briefcase,
                              label: isAr ? 'حساب عميل' : 'Client',
                            },
                          ] as const
                        ).map(({ id, Icon, label }) => {
                          const selected = accountType === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setAccountType(id)}
                              aria-pressed={selected}
                              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                                selected
                                  ? 'border-[#0071e3] bg-[#0071e3]/8 text-[#0066cc] dark:border-[#2997ff] dark:bg-[#2997ff]/14 dark:text-[#2997ff]'
                                  : 'border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] hover:border-[#86868b] dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]'
                              }`}
                            >
                              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="auth-signup-name"
                            className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                          >
                            {isAr ? 'الاسم الكامل' : 'Full Name'}
                          </label>
                          <div className="relative mt-1.5">
                            <User
                              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                              aria-hidden="true"
                            />
                            <input
                              id="auth-signup-name"
                              type="text"
                              autoComplete="name"
                              maxLength={120}
                              value={displayName}
                              onChange={(e) => {
                                setDisplayName(e.target.value);
                                clearInlineErrors();
                              }}
                              placeholder={isAr ? 'الاسم الكامل' : 'Your full name'}
                              className="min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-10 pe-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="auth-signup-region"
                            className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                          >
                            {isAr ? 'المنطقة' : 'Region'}
                          </label>
                          <div className="relative mt-1.5">
                            <select
                              id="auth-signup-region"
                              value={regionId}
                              onChange={(e) =>
                                setRegionId(e.target.value as RegionId)
                              }
                              className="min-h-11 w-full appearance-none rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-3.5 pe-9 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:focus:border-[#2997ff] cursor-pointer"
                            >
                              {REGIONS.map((reg) => (
                                <option key={reg.id} value={reg.id}>
                                  {reg.label[lang]}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#515154] dark:text-[#a1a1a6]"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-signup-email"
                          className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                        >
                          {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                        </label>
                        <div className="relative mt-1.5">
                          <Mail
                            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signup-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              clearInlineErrors();
                            }}
                            placeholder="name@company.sa"
                            className="min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-10 pe-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="auth-signup-password"
                            className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                          >
                            {isAr ? 'كلمة المرور' : 'Password'}
                          </label>
                          {password.length > 0 && (
                            <span
                              className={`text-[11px] font-medium tabular-nums ${
                                password.length >= 6
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-[#6e6e73] dark:text-[#8e8e93]'
                              }`}
                            >
                              {password.length >= 6
                                ? isAr
                                  ? 'كلمة مرور صالحة'
                                  : 'Valid length'
                                : isAr
                                  ? `${password.length}/6 أحرف على الأقل`
                                  : `${password.length}/6 characters min`}
                            </span>
                          )}
                        </div>
                        <div className="relative mt-1.5">
                          <Lock
                            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-signup-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              clearInlineErrors();
                            }}
                            placeholder={
                              isAr ? '6 أحرف على الأقل' : 'At least 6 characters'
                            }
                            className="min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] py-2.5 ps-10 pe-11 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff] dark:focus:bg-[#242426]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={
                              showPassword
                                ? isAr
                                  ? 'إخفاء كلمة المرور'
                                  : 'Hide password'
                                : isAr
                                  ? 'إظهار كلمة المرور'
                                  : 'Show password'
                            }
                            className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#515154] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {accountType === 'startup' && (
                        <div>
                          <label
                            htmlFor="auth-signup-org"
                            className="block text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]"
                          >
                            {isAr
                              ? 'اسم الشركة الناشئة (اختياري)'
                              : 'Startup Name (optional)'}
                          </label>
                          <input
                            id="auth-signup-org"
                            type="text"
                            maxLength={140}
                            value={organizationName}
                            onChange={(e) => setOrganizationName(e.target.value)}
                            placeholder={
                              isAr
                                ? 'مثال: سحابة للحلول الرقمية'
                                : 'e.g., Cloudline Digital'
                            }
                            className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#0071e3] focus:bg-white dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] dark:focus:border-[#2997ff]"
                          />
                        </div>
                      )}

                      {displayedError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                          <span>{displayedError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={busyForm || busyGoogle}
                        className="apple-btn-primary min-h-12 w-full justify-center text-sm"
                      >
                        {busyForm && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>
                          {busyForm
                            ? isAr
                              ? 'جارٍ إنشاء الحساب...'
                              : 'Creating account...'
                            : isAr
                              ? 'إنشاء الحساب والبدء'
                              : 'Create Account'}
                        </span>
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
