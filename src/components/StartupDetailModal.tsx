import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Banknote,
  Check,
  Clock,
  Copy,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Scale,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  getCategoryLabel,
  getRegionLabel,
  type StartupService,
} from '../data/startups';
import { UI_COPY, type Language } from '../i18n/translations';
import { CategoryArtwork } from './EditorialArtwork';

interface StartupDetailModalProps {
  lang: Language;
  startup: StartupService | null;
  isInCompare: boolean;
  canEdit?: boolean;
  onClose: () => void;
  onEdit?: (startup: StartupService) => void;
  onToggleCompare: (startupId: string) => void;
  onMessageStartup: (startup: StartupService) => void;
  onRequestStartup: (startup: StartupService) => void;
}

export function StartupDetailModal({
  lang,
  startup,
  isInCompare,
  canEdit = false,
  onClose,
  onEdit,
  onToggleCompare,
  onMessageStartup,
  onRequestStartup,
}: StartupDetailModalProps) {
  const [copiedContact, setCopiedContact] = useState(false);

  useEffect(() => {
    setCopiedContact(false);
  }, [startup?.id]);

  useEffect(() => {
    if (!startup) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [startup, onClose]);

  const t = UI_COPY[lang].modal;
  const isAr = lang === 'ar';

  const handleCopyContact = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(true);
      window.setTimeout(() => setCopiedContact(false), 2000);
    } catch {
      // Ignore clipboard restrictions silently
    }
  };

  return (
    <AnimatePresence>
      {startup && (
        <motion.div
          key="startup-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="startup-modal-title"
          onClick={onClose}
        >
          <motion.div
            key={startup.id}
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d2d2d7]/70 bg-white text-[#1d1d1f] shadow-2xl dark:border-[#38383a] dark:bg-[#161617] dark:text-[#f5f5f7] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Media Header with Close Button */}
            <div className="relative">
              <CategoryArtwork
                categoryId={startup.categoryId}
                startupName={startup.startupName[lang]}
                compact
              />
              <button
                type="button"
                onClick={onClose}
                aria-label={t.closeAria}
                className="apple-icon-btn absolute end-3.5 top-3.5 h-10 w-10 border-white/60 bg-white/90 text-[#1d1d1f] shadow-sm backdrop-blur-sm hover:bg-white dark:border-white/15 dark:bg-black/75 dark:text-white dark:hover:bg-black sm:end-4 sm:top-4"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#515154] dark:text-[#a1a1a6]">
                <span className="font-semibold text-[#0066cc] dark:text-[#2997ff]">
                  {getCategoryLabel(startup.categoryId, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {startup.city[lang]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getRegionLabel(startup.regionId, lang)}</span>
              </div>

              <h3
                id="startup-modal-title"
                className="mt-2.5 text-2xl font-bold text-[#1d1d1f] dark:text-[#f5f5f7]"
              >
                {startup.serviceTitle[lang]}
              </h3>
              <p className="mt-1 text-sm font-medium text-[#515154] dark:text-[#a1a1a6]">
                {startup.startupName[lang]}
              </p>

              {/* Key Specs Strip */}
              <div className="mt-6 grid grid-cols-1 gap-4 border-y border-[#d2d2d7]/80 py-5 dark:border-[#2c2c2e] sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Banknote
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0066cc] dark:text-[#2997ff]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
                      {t.budgetTitle}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {startup.startingBudget[lang]}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0066cc] dark:text-[#2997ff]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
                      {t.deliveryTitle}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {startup.deliveryTime[lang]}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0066cc] dark:text-[#2997ff]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
                      {t.locationTitle}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {startup.city[lang]}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <h4 className="text-xs font-semibold text-[#515154] dark:text-[#a1a1a6]">
                    {t.overviewTitle}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1d1d1f] dark:text-[#e5e5ea]">
                    {startup.summary[lang]}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#515154] dark:text-[#a1a1a6]">
                    {t.idealClientTitle}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1d1d1f] dark:text-[#e5e5ea]">
                    {startup.idealClient[lang]}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#f5f5f7] p-4 dark:bg-[#1c1c1e] sm:grid-cols-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      <Layers
                        className="h-3.5 w-3.5 text-[#0066cc] dark:text-[#2997ff]"
                        aria-hidden="true"
                      />
                      <span>{t.deliverablesTitle}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                      {startup.deliverables[lang]}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      <Zap
                        className="h-3.5 w-3.5 text-[#0066cc] dark:text-[#2997ff]"
                        aria-hidden="true"
                      />
                      <span>{t.responseTitle}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                      {startup.responseTime[lang]}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      <Users
                        className="h-3.5 w-3.5 text-[#0066cc] dark:text-[#2997ff]"
                        aria-hidden="true"
                      />
                      <span>{t.teamTitle}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                      {startup.teamAndSupport[lang]}
                    </p>
                  </div>
                </div>

                {startup.contactChannel && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#d2d2d7]/70 px-4 py-3 text-xs text-[#1d1d1f] dark:border-[#2c2c2e] dark:text-[#f5f5f7]">
                    <div className="flex min-w-0 items-center gap-2">
                      <Mail
                        className="h-4 w-4 shrink-0 text-[#0066cc] dark:text-[#2997ff]"
                        aria-hidden="true"
                      />
                      <span className="shrink-0 font-semibold">
                        {isAr ? 'قناة التواصل العامة:' : 'Business contact:'}
                      </span>
                      <span className="truncate text-[#515154] dark:text-[#a1a1a6]">
                        {startup.contactChannel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyContact(startup.contactChannel!)}
                      className="apple-btn-secondary min-h-8 shrink-0 px-3 py-1 text-[11px]"
                    >
                      {copiedContact ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? 'نسخ' : 'Copy'}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Modal Action Footer */}
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(startup);
                    }}
                    className="apple-btn-secondary min-h-11 px-4 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleCompare(startup.id)}
                  aria-pressed={isInCompare}
                  className={
                    isInCompare
                      ? 'apple-btn-dark min-h-11 px-4 text-xs'
                      : 'apple-btn-secondary min-h-11 px-4 text-xs'
                  }
                >
                  {isInCompare ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isInCompare ? t.comparedBtn : t.compareBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onMessageStartup(startup);
                  }}
                  className="apple-btn-dark min-h-11 px-5 text-sm"
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'مراسلة الشركة' : 'Message Startup'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestStartup(startup);
                  }}
                  className="apple-btn-primary min-h-11 px-6 text-sm"
                >
                  {t.requestBtn}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

