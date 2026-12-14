import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Lightbulb,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  getDailyQuizAndFact,
  loadDailyQuizProgress,
  recordDailyQuizAnswer,
  saveDailyQuizProgress,
  todayUtcDateKey,
  type DailyQuizProgress,
} from '../utils/dailyQuizFact';

interface DailyQuizCardProps {
  variant: 'landing' | 'modal';
  light?: boolean;
  open?: boolean;
  onClose?: () => void;
  onExploreCountry?: (iso3: string) => void;
}

export const DailyQuizCard: React.FC<DailyQuizCardProps> = ({
  variant,
  light = false,
  open = true,
  onClose,
  onExploreCountry,
}) => {
  const dateKey = useMemo(() => todayUtcDateKey(), []);
  const daily = useMemo(() => getDailyQuizAndFact(dateKey), [dateKey]);
  const [progress, setProgress] = useState<DailyQuizProgress>(() => loadDailyQuizProgress());

  useEffect(() => {
    if (variant !== 'modal' || !open || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, open, onClose]);

  if (variant === 'modal' && !open) return null;

  const answeredToday = progress.lastAnsweredDate === dateKey;
  const chosenIndex = answeredToday ? progress.lastChoiceIndex : null;

  const handleSelectOption = (index: number) => {
    if (answeredToday) return;
    const next = recordDailyQuizAnswer(progress, dateKey, index, daily.question.correctIndex);
    saveDailyQuizProgress(next);
    setProgress(next);
  };

  const isLight = variant === 'landing' ? light : false;
  const headingText =
    variant === 'landing'
      ? isLight
        ? 'text-slate-950'
        : 'text-white'
      : 'text-slate-950 dark:text-white';
  const mutedText =
    variant === 'landing'
      ? isLight
        ? 'text-slate-600'
        : 'text-slate-400'
      : 'text-slate-600 dark:text-slate-400';
  const subCardClass =
    variant === 'landing'
      ? isLight
        ? 'border-slate-900/10 bg-white/70'
        : 'border-white/10 bg-white/[0.035]'
      : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.025] dark:bg-white/[0.035]';

  const cardBody = (
    <div
      data-testid={variant === 'modal' ? 'daily-quiz-modal' : 'daily-quiz-card'}
      className={
        variant === 'landing'
          ? 'liquid-glass-card rounded-3xl p-5 sm:p-7'
          : 'liquid-glass modal-luminous-shell relative w-full max-w-3xl max-h-[86dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 atlas-scroll'
      }
    >
      {/* Header + Streak Counter */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daily Country Quiz &amp; Fact</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="font-mono text-[11px]">{dateKey}</span>
          </div>
          <h3 className={`mt-1 font-display text-xl sm:text-2xl font-bold ${headingText}`}>
            Test your world knowledge
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div
            data-testid="daily-quiz-streak"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-200 tabular-nums"
          >
            <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>
              {progress.currentStreak}d streak
            </span>
            {progress.bestStreak > 0 && (
              <span className="font-normal opacity-75">· Best {progress.bestStreak}</span>
            )}
          </div>

          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Quiz and Fact"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.09] dark:hover:bg-white/[0.12]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Two-column layout: Daily Quiz + Fact of the Day */}
      <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        {/* Quiz Panel */}
        <section className={`rounded-2xl border p-4 ${subCardClass}`}>
          <p className={`text-sm font-semibold leading-snug ${headingText}`}>
            {daily.question.prompt}
          </p>

          <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
            {daily.question.options.map((opt, idx) => {
              const isChosen = chosenIndex === idx;
              const isCorrect = idx === daily.question.correctIndex;
              let btnStyle =
                variant === 'landing'
                  ? isLight
                    ? 'border-slate-900/12 bg-white/80 text-slate-900 hover:border-cyan-600/50'
                    : 'border-white/12 bg-white/[0.04] text-slate-100 hover:border-cyan-400/50'
                  : 'border-slate-900/12 dark:border-white/12 bg-white/75 dark:bg-white/[0.04] text-slate-900 dark:text-slate-100 hover:border-cyan-500/50';

              if (answeredToday) {
                if (isCorrect) {
                  btnStyle =
                    'border-emerald-500/60 bg-emerald-500/18 text-emerald-950 dark:text-emerald-100';
                } else if (isChosen && !isCorrect) {
                  btnStyle = 'border-rose-500/60 bg-rose-500/18 text-rose-950 dark:text-rose-100';
                } else {
                  btnStyle = 'border-slate-500/15 opacity-60 ' + mutedText;
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answeredToday}
                  data-testid={`daily-quiz-option-${idx}`}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {answeredToday && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                  )}
                  {answeredToday && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {answeredToday && (
            <div className="mt-3.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3">
              <p className={`text-xs font-medium leading-relaxed ${headingText}`}>
                {progress.lastWasCorrect ? 'Spot on! ' : 'Good try — '}
                {daily.question.explanation}
              </p>
              {daily.question.relatedIso3 && onExploreCountry && (
                <button
                  type="button"
                  onClick={() => onExploreCountry(daily.question.relatedIso3!)}
                  className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                >
                  <span>Explore on Atlas</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Fact of the Day Panel */}
        <section className={`flex flex-col justify-between rounded-2xl border p-4 ${subCardClass}`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-cyan-600 dark:text-cyan-300">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fact of the Day</span>
              </span>
              <span className={`text-[10.5px] font-semibold ${mutedText}`}>
                {daily.fact.countryName} · {daily.fact.topic}
              </span>
            </div>
            <p className={`mt-3 text-xs sm:text-[13px] leading-relaxed ${headingText}`}>
              {daily.fact.fact}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-900/10 dark:border-white/10 pt-3">
            <span className={`text-[10.5px] ${mutedText}`}>Source: {daily.fact.sourceLabel}</span>
            {onExploreCountry && (
              <button
                type="button"
                onClick={() => onExploreCountry(daily.fact.iso3)}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-cyan-600 dark:text-cyan-300 hover:underline"
              >
                <span>Open {daily.fact.countryName}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  if (variant === 'landing') {
    return cardBody;
  }

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Country Quiz and Fact of the Day"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {cardBody}
    </div>
  );
};
