import { useState, type FormEvent, type RefObject } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Copy,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Scale,
  Search,
  Wand2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  REGIONS,
  getCategoryLabel,
  type RegionId,
  type StartupService,
} from '../data/startups';
import { UI_COPY, type Language } from '../i18n/translations';
import type { AiMatchResult } from '../services/aiMatchService';
import { Hero3DStage } from './Hero3DStage';

export interface SearchFeedback {
  type: 'success' | 'error';
  title: string;
  message: string;
  retryable?: boolean;
}

export type SmartMatchSource = 'gemini' | 'directory';

interface HeroSearchSectionProps {
  lang: Language;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  selectedRegion: RegionId | 'all';
  onSelectRegion: (region: RegionId | 'all') => void;
  onSearchSubmit: (e: FormEvent) => void;
  onAiMatchClick: (overrideQuery?: string) => void;
  onInstantDirectoryMatch: () => void;
  onOpenAdvisor: () => void;
  aiLoading: boolean;
  aiResult: AiMatchResult | null;
  aiSource: SmartMatchSource | null;
  onDismissAiResult: () => void;
  allStartups: StartupService[];
  onCompareRecommended: (startupIds: string[]) => void;
  onViewDetails: (startup: StartupService) => void;
  onMessageStartup: (startup: StartupService) => void;
  onRequestStartup: (startup: StartupService, carryNeed?: boolean) => void;
  onClearSearch: () => void;
  activeQuery: string;
  feedback: SearchFeedback | null;
  searchInputRef: RefObject<HTMLInputElement | null>;
  totalStartups: number;
  regionsCount: number;
  requestsCount: number;
  acceptedClientsCount: number;
  uiRevealed: boolean;
  stageActive: boolean;
}

export function HeroSearchSection({
  lang,
  searchInput,
  onSearchInputChange,
  selectedRegion,
  onSelectRegion,
  onSearchSubmit,
  onAiMatchClick,
  onInstantDirectoryMatch,
  onOpenAdvisor,
  aiLoading,
  aiResult,
  aiSource,
  onDismissAiResult,
  allStartups,
  onCompareRecommended,
  onViewDetails,
  onMessageStartup,
  onRequestStartup,
  onClearSearch,
  activeQuery,
  feedback,
  searchInputRef,
  totalStartups,
  regionsCount,
  requestsCount,
  acceptedClientsCount,
  uiRevealed,
  stageActive,
}: HeroSearchSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const t = UI_COPY[lang].hero;
  const hasError = feedback?.type === 'error';
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const resolvedRecommendations = aiResult
    ? aiResult.recommendations
        .map((rec) => {
          const startup = allStartups.find((s) => s.id === rec.startupId);
          return startup ? { rec, startup } : null;
        })
        .filter(
          (
            entry
          ): entry is {
            rec: AiMatchResult['recommendations'][number];
            startup: StartupService;
          } => Boolean(entry)
        )
    : [];

  const handleCopyQuestion = async (startupId: string, question: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(question);
      }
      setCopiedId(startupId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === startupId ? null : curr));
      }, 2000);
    } catch {
      setCopiedId(startupId);
    }
  };

  const brandName = UI_COPY[lang].brandName;
  const brandTagline = UI_COPY[lang].brandTagline;

  return (
    <section
      id="top"
      className="relative overflow-x-clip border-b border-[#d2d2d7]/75 bg-white transition-colors duration-200 dark:border-white/10 dark:bg-black"
    >
      <div className="duo-safe-container relative mx-auto max-w-6xl py-6 sm:py-10 lg:py-12">
        {/* Top Flagship Showcase: "لها" Wordmark (Right in RTL) + Borderless Floating 3D Sculpture (Left in RTL) */}
        <div className="duo-split-hero mx-auto grid max-w-5xl grid-cols-1 items-center gap-4 sm:grid-cols-12 sm:gap-8 lg:gap-10">
          {/* Iconic "لها" Display Brand (Right side in Arabic RTL) */}
          <motion.div
            initial={false}
            animate={
              uiRevealed
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 16, scale: 0.988 }
            }
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="duo-pane-1 flex flex-col items-center text-center sm:col-span-5 sm:items-start sm:text-start"
          >
            <p className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff] sm:text-sm">
              {brandTagline}
            </p>
            <h1 className="mt-2 bg-gradient-to-b from-[#1d1d1f] to-[#424245] bg-clip-text text-6xl font-bold leading-none tracking-tight text-transparent dark:from-white dark:to-[#a1a1a6] sm:text-7xl lg:text-[5.75rem]">
              {brandName}
            </h1>
            <p className="mt-3 text-xs font-medium text-[#6e6e73] dark:text-[#8e8e93] sm:text-sm">
              {t.eyebrow}
            </p>
            <p className="mt-4 max-w-md text-sm font-normal leading-relaxed text-[#515154] dark:text-[#a1a1a6] sm:text-[15px]">
              {t.headline}
            </p>
          </motion.div>

          {/* Borderless Floating 3D Sculpture Seamlessly Blended on the Left (in Arabic RTL) */}
          <motion.div
            initial={false}
            animate={
              uiRevealed
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 18, scale: 0.975 }
            }
            transition={{ duration: 0.85, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="duo-pane-2 order-first sm:order-none sm:col-span-7"
          >
            <Hero3DStage
              lang={lang}
              active={stageActive}
              selectedRegion={selectedRegion}
              onSelectRegion={onSelectRegion}
              allStartups={allStartups}
              totalStartups={totalStartups}
              acceptedClientsCount={acceptedClientsCount}
            />
          </motion.div>
        </div>

        {/* Centered Unified Apple Search Capsule & Quick AI Actions */}
        <motion.div
          initial={false}
          animate={
            uiRevealed
              ? { opacity: 1, y: 0 }
              : { opacity: 0, y: 14 }
          }
          transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-6 max-w-3xl text-center sm:mt-8"
        >

          {/* Unified Apple Search Capsule */}
          <form
            onSubmit={onSearchSubmit}
            noValidate
            className="mt-5 space-y-3.5 text-start sm:mt-6"
            aria-label={t.searchLabel}
          >
            <label htmlFor="service-search-input" className="sr-only">
              {t.searchLabel}
            </label>

            <div
              className={`flex flex-col gap-2 rounded-3xl border bg-[#f5f5f7] p-2 shadow-xs transition-all duration-200 focus-within:bg-white focus-within:shadow-md dark:bg-[#161618] dark:focus-within:bg-[#1c1c1e] sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1.5 ${
                hasError
                  ? 'border-red-500 ring-1 ring-red-500/30'
                  : 'border-[#d2d2d7] focus-within:border-[#0071e3] dark:border-[#38383a] dark:focus-within:border-[#2997ff]'
              }`}
            >
              {/* Search Input */}
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="service-search-input"
                  name="serviceQuery"
                  type="text"
                  value={searchInput}
                  onChange={(e) => onSearchInputChange(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-invalid={hasError}
                  aria-describedby={
                    feedback ? 'search-feedback-banner' : undefined
                  }
                  className="min-h-11 w-full bg-transparent py-2.5 ps-10 pe-10 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:outline-none dark:text-[#f5f5f7] dark:placeholder:text-[#8e8e93] sm:text-[15px]"
                />
                {searchInput.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchInputChange('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label={isRtl ? 'مسح نص البحث' : 'Clear search'}
                    className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#6e6e73] transition-colors hover:bg-black/8 hover:text-[#1d1d1f] dark:text-[#8e8e93] dark:hover:bg-white/12 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Hairline Divider on Tablet/Laptop */}
              <span
                aria-hidden="true"
                className="hidden h-6 w-px shrink-0 bg-[#d2d2d7] dark:bg-[#38383a] sm:block"
              />

              {/* Region Selector */}
              <div className="relative w-full shrink-0 sm:w-44 lg:w-48">
                <MapPin
                  className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0071e3] dark:text-[#2997ff]"
                  aria-hidden="true"
                />
                <select
                  aria-label={t.regionAllOption}
                  value={selectedRegion}
                  onChange={(e) =>
                    onSelectRegion(e.target.value as RegionId | 'all')
                  }
                  className="min-h-11 w-full appearance-none truncate rounded-2xl bg-transparent py-2.5 ps-9 pe-8 text-xs font-semibold text-[#1d1d1f] focus:outline-none dark:text-[#f5f5f7] sm:text-sm cursor-pointer"
                >
                  <option value="all">{t.regionAllOption}</option>
                  {REGIONS.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.label[lang]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute end-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73] dark:text-[#8e8e93]"
                  aria-hidden="true"
                />
              </div>

              {/* Integrated Primary Search Pill */}
              <button
                type="submit"
                className="apple-btn-primary min-h-11 w-full px-6 text-sm sm:w-auto"
              >
                {t.searchButton}
              </button>
            </div>

            {/* Clean Centered Secondary AI Actions Row */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onAiMatchClick()}
                disabled={aiLoading}
                className="apple-btn-dark min-h-10 px-4 py-2 text-xs sm:px-5 sm:text-sm"
              >
                {aiLoading ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{aiLoading ? t.aiMatchLoading : t.aiMatchButton}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAdvisor}
                className="apple-btn-secondary min-h-10 px-4 py-2 text-xs sm:px-5 sm:text-sm"
              >
                <Compass
                  className="h-4 w-4 text-[#0071e3] dark:text-[#2997ff]"
                  aria-hidden="true"
                />
                <span>{isRtl ? 'مستشارك الذكي' : 'Smart Advisor'}</span>
              </button>

              {(activeQuery || selectedRegion !== 'all') && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="apple-btn-ghost text-[#0066cc] dark:text-[#2997ff]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.resetSearch}</span>
                </button>
              )}
            </div>

            {feedback && (
              <div
                id="search-feedback-banner"
                role={feedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
                  feedback.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                }`}
              >
                {feedback.type === 'error' ? (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1.5">
                  <p className="font-semibold">{feedback.title}</p>
                  <p className="leading-relaxed opacity-90">{feedback.message}</p>
                  {feedback.type === 'error' && feedback.retryable && (
                    <div className="flex flex-wrap items-center gap-3 pt-1.5">
                      <button
                        type="button"
                        onClick={onInstantDirectoryMatch}
                        className="apple-btn-dark min-h-9 px-4 py-1.5 text-xs"
                      >
                        <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.aiInstantFallbackBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onAiMatchClick()}
                        disabled={aiLoading}
                        className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-red-800 underline underline-offset-4 hover:text-red-950 disabled:opacity-50 dark:text-red-300 dark:hover:text-red-100 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.aiRetryGeminiBtn}</span>
                      </button>

                      <button
                        type="submit"
                        className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] underline underline-offset-4 hover:text-[#0066cc] dark:text-[#f5f5f7] dark:hover:text-[#2997ff] whitespace-nowrap cursor-pointer"
                      >
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.searchButton}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </form>
        </motion.div>

        {/* Upgraded Smart Match Recommendations Panel */}
        {aiResult && resolvedRecommendations.length > 0 && (
          <div
            id="smart-match-results"
            role="region"
            aria-label={
              aiSource === 'directory'
                ? t.aiPanelTitleDirectory
                : t.aiPanelTitleGemini
            }
            className="mt-10 rounded-3xl border border-[#d2d2d7]/80 bg-[#f5f5f7] p-6 dark:border-[#2c2c2e] dark:bg-[#161617] sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-[#d2d2d7]/80 pb-5 dark:border-[#2c2c2e] sm:flex-row sm:items-start">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff]">
                  {aiSource === 'directory'
                    ? t.aiPanelTitleDirectory
                    : t.aiPanelTitleGemini}
                </p>
                <p className="mt-1.5 text-base font-medium leading-relaxed text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {aiResult.summary}
                </p>
                {aiSource === 'directory' && (
                  <p className="mt-1.5 text-xs text-[#515154] dark:text-[#a1a1a6]">
                    {t.aiPanelDirectoryNote}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {aiSource === 'directory' && (
                  <button
                    type="button"
                    onClick={() => onAiMatchClick()}
                    disabled={aiLoading}
                    className="apple-btn-secondary min-h-10 px-4 py-1.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.aiRetryGeminiBtn}</span>
                  </button>
                )}

                {resolvedRecommendations.length >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      onCompareRecommended(
                        resolvedRecommendations.map((r) => r.startup.id)
                      )
                    }
                    className="apple-btn-dark min-h-10 px-4 py-1.5 text-xs"
                  >
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.aiCompareMatchedCta}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onDismissAiResult}
                  aria-label={t.aiPanelClose}
                  className="apple-icon-btn"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {resolvedRecommendations.map(({ rec, startup }, idx) => {
                const isTopMatch = idx === 0;
                const isCopied = copiedId === startup.id;

                return (
                  <div
                    key={startup.id}
                    className={`flex flex-col rounded-2xl bg-white p-6 dark:bg-[#1c1c1e] ${
                      isTopMatch
                        ? 'ring-1 ring-[#0071e3]/45 dark:ring-[#2997ff]/50'
                        : 'border border-[#e5e5ea] dark:border-[#2c2c2e]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#515154] dark:text-[#a1a1a6]">
                      <span
                        className={`font-semibold ${
                          isTopMatch
                            ? 'text-[#0066cc] dark:text-[#2997ff]'
                            : 'text-[#1d1d1f] dark:text-[#f5f5f7]'
                        }`}
                      >
                        {isTopMatch ? t.aiRankTop : t.aiRankLabel(idx + 1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.fitLevel}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#515154] dark:text-[#a1a1a6]">
                      <span>{getCategoryLabel(startup.categoryId, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                        {startup.city[lang]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {startup.deliveryTime[lang]}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewDetails(startup)}
                      className="mt-3 text-start text-lg font-bold text-[#1d1d1f] transition-colors hover:text-[#0066cc] dark:text-[#f5f5f7] dark:hover:text-[#2997ff] cursor-pointer"
                    >
                      {startup.startupName[lang]}
                    </button>
                    <p className="mt-0.5 text-xs font-medium text-[#515154] dark:text-[#a1a1a6]">
                      {startup.serviceTitle[lang]}
                    </p>

                    <div className="mt-4 space-y-3.5 border-t border-[#f5f5f7] pt-4 pb-5 text-xs dark:border-[#2c2c2e]">
                      <div>
                        <p className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                          {t.aiWhyFitsLabel}
                        </p>
                        <p className="mt-1 leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                          {rec.whyItFits}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                          {t.aiClientFitLabel}
                        </p>
                        <p className="mt-1 leading-relaxed text-[#515154] dark:text-[#a1a1a6]">
                          {rec.clientFitNote}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#f5f5f7] p-3 dark:bg-[#242426]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                            {t.aiSuggestedQuestionLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyQuestion(
                                startup.id,
                                rec.suggestedQuestion
                              )
                            }
                            className="inline-flex min-h-7 items-center gap-1 text-[11px] font-semibold text-[#0066cc] hover:underline dark:text-[#2997ff] whitespace-nowrap cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check
                                  className="h-3 w-3 text-emerald-700 dark:text-emerald-400"
                                  aria-hidden="true"
                                />
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  {t.aiCopiedQuestion}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>{t.aiCopyQuestion}</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-[#1d1d1f]/85 dark:text-[#f5f5f7]/90">
                          «{rec.suggestedQuestion}»
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto space-y-2.5 border-t border-[#f5f5f7] pt-4 dark:border-[#2c2c2e]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                          {startup.startingBudget[lang]}
                        </span>
                        <button
                          type="button"
                          onClick={() => onViewDetails(startup)}
                          className="font-medium text-[#515154] underline decoration-[#d2d2d7] underline-offset-4 hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:decoration-[#48484a] dark:hover:text-[#f5f5f7] cursor-pointer"
                        >
                          {t.aiQuickViewCta}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRequestStartup(startup, true)}
                          className="apple-btn-primary min-h-10 flex-1 px-4 py-2 text-xs"
                        >
                          <span>{t.aiRequestStartupCta}</span>
                          <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onMessageStartup(startup)}
                          aria-label={isRtl ? 'مراسلة الشركة' : 'Message startup'}
                          title={isRtl ? 'مراسلة' : 'Message'}
                          className="apple-icon-btn"
                        >
                          <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Full-Width 4-Column Summary Strip Below Hero Split */}
        <motion.div
          initial={false}
          animate={uiRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.85, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 grid grid-cols-2 gap-5 border-t border-[#d2d2d7]/80 pt-7 dark:border-white/12 sm:mt-14 sm:grid-cols-4 sm:gap-6 sm:pt-8"
        >
          <div>
            <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
              {t.metrics.startups}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {totalStartups}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
              {t.metrics.regions}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {regionsCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
              {requestsCount > 0
                ? t.metrics.requests
                : isRtl
                  ? 'القطاعات المتخصصة'
                  : 'Specialized Sectors'}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {requestsCount > 0 ? requestsCount : CATEGORIES.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#515154] dark:text-[#a1a1a6]">
              {acceptedClientsCount > 0
                ? t.metrics.accepted
                : isRtl
                  ? 'متوسط سرعة الرد'
                  : 'Avg. Response Speed'}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {acceptedClientsCount > 0
                ? acceptedClientsCount
                : isRtl
                  ? '< 24 ساعة'
                  : '< 24h'}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
