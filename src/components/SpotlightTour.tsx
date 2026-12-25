import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Languages } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import type { SearchMode } from '../types/dictionary';

type TourStepKey = keyof (typeof UI_STRINGS)['en']['tour']['steps'];

interface TourStepConfig {
  id: TourStepKey;
  selector: string;
  padding?: number;
  borderRadius?: number;
  previewMode?: SearchMode;
  showLangQuickSwitch?: boolean;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'langToggle',
    selector: '[data-tour="lang-toggle"]',
    padding: 6,
    borderRadius: 9999,
    showLangQuickSwitch: true,
  },
  {
    id: 'modeEnglish',
    selector: '[data-tour="mode-english"]',
    padding: 5,
    borderRadius: 14,
    previewMode: 'english',
  },
  {
    id: 'modeBeary',
    selector: '[data-tour="mode-beary"]',
    padding: 5,
    borderRadius: 14,
    previewMode: 'beary',
  },
  {
    id: 'modeKannada',
    selector: '[data-tour="mode-kannada"]',
    padding: 5,
    borderRadius: 14,
    previewMode: 'kannada',
  },
  {
    id: 'searchBar',
    selector: '[data-tour="search-bar"]',
    padding: 6,
    borderRadius: 18,
    previewMode: 'english',
  },
  {
    id: 'sampleWords',
    selector: '[data-tour="sample-words"]',
    padding: 10,
    borderRadius: 18,
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface Viewport {
  width: number;
  height: number;
}

interface SpotlightTourProps {
  isOpen: boolean;
  stepIndex: number;
  uiLang: UiLang;
  onToggleLang: () => void;
  onStepChange: (nextIndex: number) => void;
  onPreviewMode: (mode: SearchMode) => void;
  onClose: () => void;
}

const VIEWPORT_MARGIN = 12;
const TOOLTIP_GAP = 14;
const DEFAULT_TOOLTIP_HEIGHT = 195;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function SpotlightTour({
  isOpen,
  stepIndex,
  uiLang,
  onToggleLang,
  onStepChange,
  onPreviewMode,
  onClose,
}: SpotlightTourProps) {
  const tourCopy = UI_STRINGS[uiLang].tour;
  const isKn = uiLang === 'kn';
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const stepCopy = tourCopy.steps[step.id];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const tooltipRef = useRef<HTMLDivElement>(null);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [tooltipSize, setTooltipSize] = useState<{
    width: number;
    height: number;
  }>({ width: 344, height: DEFAULT_TOOLTIP_HEIGHT });
  const [viewport, setViewport] = useState<Viewport>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  const measureTarget = useCallback(() => {
    if (!isOpen || !step) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport((prev) =>
      prev.width === vw && prev.height === vh ? prev : { width: vw, height: vh },
    );

    const el = document.querySelector<HTMLElement>(step.selector);
    if (!el) return;

    const raw = el.getBoundingClientRect();
    const pad = step.padding ?? 6;
    const left = clamp(raw.left - pad, 4, vw - 4);
    const top = clamp(raw.top - pad, 4, vh - 4);
    const right = clamp(raw.right + pad, left + 16, vw - 4);
    const bottom = clamp(raw.bottom + pad, top + 16, vh - 4);

    setTargetRect((prev) => {
      const next = {
        top,
        left,
        width: right - left,
        height: bottom - top,
      };
      if (
        prev &&
        Math.abs(prev.top - next.top) < 0.5 &&
        Math.abs(prev.left - next.left) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5 &&
        Math.abs(prev.height - next.height) < 0.5
      ) {
        return prev;
      }
      return next;
    });
  }, [isOpen, step]);

  // Auto-preview mode tabs when stepping onto them
  useEffect(() => {
    if (!isOpen || !step?.previewMode) return;
    onPreviewMode(step.previewMode);
  }, [isOpen, step, onPreviewMode]);

  // Re-measure when step opens/changes, language toggles (label widths change), or viewport scrolls/resizes
  useEffect(() => {
    if (!isOpen || !step) return;

    const el = document.querySelector<HTMLElement>(step.selector);
    if (el) {
      const rect = el.getBoundingClientRect();
      const comfortableTop = 24;
      const comfortableBottom = window.innerHeight - 24;
      const comfortableLeft = 16;
      const comfortableRight = window.innerWidth - 16;
      if (
        rect.top < comfortableTop ||
        rect.bottom > comfortableBottom ||
        rect.left < comfortableLeft ||
        rect.right > comfortableRight
      ) {
        el.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'center',
        });
      }
    }

    measureTarget();

    let rafId = 0;
    const startTime = performance.now();
    const tick = () => {
      measureTarget();
      if (performance.now() - startTime < 550) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    const handleScrollOrResize = () => measureTarget();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureTarget())
        : null;
    if (resizeObserver) {
      if (el) resizeObserver.observe(el);
      if (el?.parentElement) resizeObserver.observe(el.parentElement);
      resizeObserver.observe(document.body);
    }

    const mutationObserver =
      typeof MutationObserver !== 'undefined' && el?.parentElement
        ? new MutationObserver(() => measureTarget())
        : null;
    if (mutationObserver && el?.parentElement) {
      mutationObserver.observe(el.parentElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [isOpen, step, uiLang, measureTarget]);

  const hasTarget = targetRect !== null;

  // Measure rendered tooltip dimensions for accurate flipping & clamping
  useLayoutEffect(() => {
    if (!isOpen || !hasTarget || !tooltipRef.current) return;
    const rect = tooltipRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setTooltipSize((prev) =>
        Math.abs(prev.width - rect.width) < 1 &&
        Math.abs(prev.height - rect.height) < 1
          ? prev
          : { width: rect.width, height: rect.height },
      );
    }
  }, [isOpen, hasTarget, stepIndex, uiLang, viewport.width]);

  const handleNext = useCallback(() => {
    if (isLast) {
      onClose();
    } else {
      onStepChange(stepIndex + 1);
    }
  }, [isLast, onClose, onStepChange, stepIndex]);

  const handleBack = useCallback(() => {
    if (!isFirst) {
      onStepChange(stepIndex - 1);
    }
  }, [isFirst, onStepChange, stepIndex]);

  // Keyboard navigation: ArrowRight/Enter -> Next, ArrowLeft -> Back, Escape -> Close
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleBack();
        return;
      }

      if (
        event.key === 'Enter' &&
        !(event.target instanceof HTMLButtonElement)
      ) {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleNext, handleBack, onClose]);

  const tooltipLayout = useMemo(() => {
    const width = Math.min(352, viewport.width - VIEWPORT_MARGIN * 2);
    const height = tooltipSize.height || DEFAULT_TOOLTIP_HEIGHT;

    if (!targetRect) {
      return {
        width,
        left: clamp(
          (viewport.width - width) / 2,
          VIEWPORT_MARGIN,
          viewport.width - width - VIEWPORT_MARGIN,
        ),
        top: clamp(
          (viewport.height - height) / 2,
          VIEWPORT_MARGIN,
          viewport.height - height - VIEWPORT_MARGIN,
        ),
        placement: 'bottom' as const,
        arrowLeft: width / 2,
      };
    }

    const spotCenterX = targetRect.left + targetRect.width / 2;
    const spaceBelow =
      viewport.height -
      (targetRect.top + targetRect.height) -
      TOOLTIP_GAP -
      VIEWPORT_MARGIN;
    const spaceAbove = targetRect.top - TOOLTIP_GAP - VIEWPORT_MARGIN;

    const placement: 'top' | 'bottom' =
      spaceBelow >= height || spaceBelow >= spaceAbove ? 'bottom' : 'top';

    const rawTop =
      placement === 'bottom'
        ? targetRect.top + targetRect.height + TOOLTIP_GAP
        : targetRect.top - TOOLTIP_GAP - height;

    const top = clamp(
      rawTop,
      VIEWPORT_MARGIN,
      viewport.height - height - VIEWPORT_MARGIN,
    );
    const left = clamp(
      spotCenterX - width / 2,
      VIEWPORT_MARGIN,
      viewport.width - width - VIEWPORT_MARGIN,
    );
    const arrowLeft = clamp(spotCenterX - left, 24, width - 24);

    return { width, left, top, placement, arrowLeft };
  }, [targetRect, tooltipSize.height, viewport.height, viewport.width]);

  return (
    <AnimatePresence>
      {isOpen && targetRect && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-tour-title"
          aria-describedby="spotlight-tour-message"
        >
          {/* Click-catching layer prevents accidental background taps */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[50]"
            aria-hidden="true"
          />

          {/* Dimmed backdrop cutout + glowing ring smoothly gliding between elements */}
          <motion.div
            initial={{
              opacity: 0,
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              borderRadius: step.borderRadius ?? 14,
            }}
            animate={{
              opacity: 1,
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              borderRadius: step.borderRadius ?? 14,
            }}
            exit={{ opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 34,
              mass: 0.85,
              opacity: { duration: 0.18 },
            }}
            className="pointer-events-none fixed z-[51] shadow-[0_0_0_9999px_rgba(15,15,20,0.52)] dark:shadow-[0_0_0_9999px_rgba(0,0,0,0.75)]"
            aria-hidden="true"
          >
            <div className="absolute inset-0 rounded-[inherit] border border-emerald-600/80 shadow-[0_0_0_4px_rgba(5,150,105,0.16),0_0_24px_rgba(5,150,105,0.28)] dark:border-emerald-400/80 dark:shadow-[0_0_0_4px_rgba(52,211,153,0.16),0_0_28px_rgba(52,211,153,0.3)]" />
          </motion.div>

          {/* Floating frosted-glass tooltip with directional arrow */}
          <motion.div
            ref={tooltipRef}
            initial={{
              opacity: 0,
              scale: 0.96,
              left: tooltipLayout.left,
              top: tooltipLayout.top,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              left: tooltipLayout.left,
              top: tooltipLayout.top,
            }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 34,
              mass: 0.85,
              opacity: { duration: 0.16 },
            }}
            style={{ width: tooltipLayout.width }}
            className={`fixed z-[52] rounded-2xl border border-zinc-200/90 bg-white/98 p-4 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.22)] backdrop-blur-2xl transition-colors duration-200 sm:p-5 dark:border-white/[0.14] dark:bg-[#111115]/95 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] ${
              isKn ? 'font-kannada' : ''
            }`}
          >
            {/* Directional arrow pointing at the active element */}
            <motion.span
              animate={{ left: tooltipLayout.arrowLeft }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              style={{ marginLeft: -6 }}
              className={`pointer-events-none absolute h-3 w-3 rotate-45 bg-white transition-colors duration-200 dark:bg-[#111115] ${
                tooltipLayout.placement === 'bottom'
                  ? '-top-[6px] border-l border-t border-zinc-200/90 dark:border-white/[0.14]'
                  : '-bottom-[6px] border-b border-r border-zinc-200/90 dark:border-white/[0.14]'
              }`}
              aria-hidden="true"
            />

            {/* Step header & subtle progress dots */}
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <span
                className={`text-[11px] font-medium text-emerald-700 dark:text-emerald-300/90 ${
                  isKn ? 'font-kannada' : 'uppercase tracking-[0.09em]'
                }`}
              >
                {tourCopy.stepOf(stepIndex + 1, TOUR_STEPS.length)}
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {TOUR_STEPS.map((dotStep, idx) => (
                  <span
                    key={dotStep.id}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === stepIndex
                        ? 'w-4 bg-emerald-600 dark:bg-emerald-400'
                        : idx < stepIndex
                          ? 'w-1.5 bg-emerald-600/35 dark:bg-emerald-400/45'
                          : 'w-1.5 bg-zinc-200 dark:bg-white/[0.16]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Step title, message & optional live language toggle */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${step.id}-${uiLang}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
              >
                <h2
                  id="spotlight-tour-title"
                  className="text-[16px] font-semibold tracking-[-0.015em] text-zinc-900 dark:text-zinc-50"
                >
                  {stepCopy.title}
                </h2>
                <p
                  id="spotlight-tour-message"
                  className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300"
                >
                  {stepCopy.message}
                </p>

                {step.showLangQuickSwitch && (
                  <button
                    type="button"
                    onClick={onToggleLang}
                    className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-50 px-4 py-2 text-[12.5px] font-medium text-emerald-700 transition-colors hover:border-emerald-600/45 hover:bg-emerald-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:border-emerald-400/30 dark:bg-emerald-400/[0.1] dark:text-emerald-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-400/[0.18] dark:focus-visible:ring-emerald-400/50"
                  >
                    <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className={uiLang === 'en' ? 'font-kannada' : 'font-sans'}>
                      {uiLang === 'en'
                        ? tourCopy.switchActionToKn
                        : tourCopy.switchActionToEn}
                    </span>
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer controls */}
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-200/80 pt-3.5 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 dark:focus-visible:ring-emerald-400/50"
              >
                {tourCopy.skip}
              </button>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-zinc-200/90 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-[0.97] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09] dark:hover:text-white dark:focus-visible:ring-emerald-400/50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>{tourCopy.back}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl bg-zinc-900 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 active:scale-[0.97] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white dark:focus-visible:ring-emerald-400/60"
                >
                  {isLast ? (
                    <>
                      <span>{tourCopy.done}</span>
                      <Check className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <span>{tourCopy.next}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
