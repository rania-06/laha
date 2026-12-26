import { useEffect, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Compass,
  Globe,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { UI_COPY, type Language } from '../i18n/translations';
import { LahaLogo } from './LahaLogo';

interface HeaderProps {
  lang: Language;
  activeView: 'marketplace' | 'dashboard' | 'auth';
  onNavigateView: (view: 'marketplace' | 'dashboard') => void;
  onToggleLanguage: () => void;
  onFocusSearch: () => void;
  onOpenAuth: (
    reason?: 'startup' | 'client' | 'dashboard' | 'message' | 'general'
  ) => void;
  onOpenAdvisor: () => void;
}

export function Header({
  lang,
  activeView,
  onNavigateView,
  onToggleLanguage,
  onFocusSearch,
  onOpenAuth,
  onOpenAdvisor,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const { user, profile, authLoading, needsOnboarding } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const t = UI_COPY[lang];
  const isAr = lang === 'ar';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activeView]);

  // Observe visible marketplace sections for the sliding Apple navigation indicator
  useEffect(() => {
    if (activeView !== 'marketplace') {
      setActiveSection('');
      return;
    }
    const sectionIds = ['directory', 'compare', 'how-it-works', 'workspace'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const handleScrollTop = () => {
      if (window.scrollY < 260) {
        setActiveSection('');
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 260) {
          setActiveSection('');
          return;
        }
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-22% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    window.addEventListener('scroll', handleScrollTop, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollTop);
    };
  }, [activeView]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  const navItems = [
    { href: '#directory', label: t.nav.directory },
    { href: '#compare', label: t.nav.compare },
    { href: '#how-it-works', label: t.nav.howItWorks },
    { href: '#workspace', label: t.nav.workspace },
  ];

  const handleNavLinkClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setActiveSection(href);
    if (activeView !== 'marketplace') {
      onNavigateView('marketplace');
      window.setTimeout(() => {
        const el = document.querySelector(href);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 360);
    } else {
      const el = document.querySelector(href);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBrandClick = () => {
    setMobileMenuOpen(false);
    if (activeView !== 'marketplace') {
      onNavigateView('marketplace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onFocusSearch();
    }
  };

  const handleAccountAction = () => {
    setMobileMenuOpen(false);
    if (!user) {
      if (activeView === 'auth') {
        onNavigateView('marketplace');
      } else {
        onOpenAuth('dashboard');
      }
    } else if (needsOnboarding) {
      onOpenAuth('general');
    } else if (activeView === 'dashboard') {
      onNavigateView('marketplace');
    } else {
      onNavigateView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const accountLabel = user
    ? needsOnboarding
      ? isAr
        ? 'إكمال الحساب'
        : 'Finish Setup'
      : activeView === 'dashboard'
        ? isAr
          ? 'السوق'
          : 'Marketplace'
        : isAr
          ? 'لوحتي'
          : 'Dashboard'
    : activeView === 'auth'
      ? isAr
        ? 'السوق'
        : 'Marketplace'
      : isAr
        ? 'تسجيل الدخول'
        : 'Sign In';

  const isSecondaryAccountState =
    (Boolean(user) && activeView === 'dashboard') ||
    (!user && activeView === 'auth');

  return (
    <header className="sticky top-0 z-40 border-b border-[#d2d2d7]/75 bg-white/85 backdrop-blur-xl transition-colors duration-200 dark:border-white/12 dark:bg-black/85">
      <div className="duo-safe-container mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Single-line Apple-Minimal Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleBrandClick();
          }}
          className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-[#1d1d1f] whitespace-nowrap shrink-0 dark:text-[#f5f5f7] sm:gap-2.5 sm:text-lg"
        >
          <LahaLogo className="h-7 w-7 shrink-0" />
          <span>{t.brandName}</span>
        </a>

        {/* Zone 2: Crisp Single-Line Navigation Links (Laptop / Desktop >= 1024px) */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-medium text-[#1d1d1f]/80 dark:text-[#f5f5f7]/80"
        >
          {navItems.map((item) => {
            const isCurrent =
              activeView === 'marketplace' && activeSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavLinkClick(e, item.href)}
                className={`relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'font-semibold text-[#0071e3] dark:text-[#2997ff]'
                    : 'hover:text-[#0071e3] dark:hover:text-[#2997ff]'
                }`}
              >
                {item.label}
                {isCurrent && (
                  <motion.span
                    layoutId="header-active-nav"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#0071e3] dark:bg-[#2997ff]"
                  />
                )}
              </a>
            );
          })}
          <button
            type="button"
            onClick={onOpenAdvisor}
            className="inline-flex items-center gap-1.5 py-1.5 font-semibold text-[#0066cc] transition-colors duration-150 hover:text-[#004c99] dark:text-[#2997ff] dark:hover:text-[#64b5ff] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'مستشارك الذكي' : 'Smart Advisor'}</span>
          </button>
        </nav>

        {/* Zone 3: Clean Utility Controls (Theme + Language + Account CTA + Mobile Menu) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDark
                ? isAr
                  ? 'التبديل إلى الوضع الفاتح'
                  : 'Switch to light mode'
                : isAr
                  ? 'التبديل إلى الوضع الداكن'
                  : 'Switch to dark mode'
            }
            title={
              isDark
                ? isAr
                  ? 'الوضع الفاتح'
                  : 'Light mode'
                : isAr
                  ? 'الوضع الداكن'
                  : 'Dark mode'
            }
            className="apple-icon-btn sm:h-9 sm:w-9"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[#1d1d1f]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.nav.switchLangAria}
            className="apple-btn-secondary min-h-10 sm:min-h-9 px-2.5 sm:px-3 py-1.5 text-xs"
          >
            <Globe
              className="h-3.5 w-3.5 text-[#0071e3] dark:text-[#2997ff]"
              aria-hidden="true"
            />
            <span>{t.nav.switchLangLabel}</span>
          </button>

          <button
            type="button"
            disabled={authLoading}
            onClick={handleAccountAction}
            className={`${
              isSecondaryAccountState ? 'apple-btn-dark' : 'apple-btn-primary'
            } min-h-10 sm:min-h-9 px-3.5 sm:px-4 py-1.5 text-xs`}
          >
            {user ? (
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="max-w-36 truncate">{accountLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="apple-icon-btn lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer (< 1024px) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            aria-label={isAr ? 'قائمة التنقل' : 'Navigation menu'}
            className="border-t border-[#d2d2d7]/80 bg-white/95 px-4 py-3 backdrop-blur-xl dark:border-[#2c2c2e] dark:bg-[#111113]/95 lg:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1 sm:px-2">
              {user && (
                <div className="mb-1 border-b border-[#f5f5f7] px-3 pb-2.5 text-xs font-medium text-[#515154] dark:border-[#2c2c2e] dark:text-[#a1a1a6]">
                  {profile?.displayName || user.displayName || user.email}
                </div>
              )}
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNavLinkClick(e, item.href)}
                    className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7] dark:text-[#f5f5f7] dark:hover:bg-[#1c1c1e]"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-1 gap-1.5 border-t border-[#f5f5f7] pt-2 dark:border-[#2c2c2e] sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdvisor();
                  }}
                  className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-start text-sm font-semibold text-[#0066cc] transition-colors hover:bg-[#f5f5f7] dark:text-[#2997ff] dark:hover:bg-[#1c1c1e] cursor-pointer"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'مستشارك الذكي' : 'Smart Advisor'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAccountAction}
                  className="flex min-h-11 items-center gap-2 rounded-xl bg-[#f5f5f7] px-3 text-start text-sm font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:hover:bg-[#2c2c2e] cursor-pointer"
                >
                  {user ? (
                    <LayoutDashboard className="h-4 w-4 shrink-0 text-[#0071e3] dark:text-[#2997ff]" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4 shrink-0 text-[#0071e3] dark:text-[#2997ff]" aria-hidden="true" />
                  )}
                  <span>{accountLabel}</span>
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
