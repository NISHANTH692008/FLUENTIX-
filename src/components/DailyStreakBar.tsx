import React, { useState } from 'react';
import { Bell, BellOff, Flame, Play, Trophy, Zap } from 'lucide-react';
import type { EncouragementMilestone } from '../types/curriculum';
import { computeEffectiveStreak, computeTodayXp, getLocalDateKey } from '../utils/progression';
import { MascotIllustration } from './MascotIllustration';

interface DailyStreakBarProps {
  totalXp: number;
  todayXp: number;
  todayDate: string;
  dailyGoalXp: number;
  streakDays: number;
  lastStudyDate?: string;
  reminderEnabled: boolean;
  reminderTime: string;
  showTamil: boolean;
  lastMilestone?: EncouragementMilestone;
  onPracticeNow?: () => void;
  onUpdateReminder: (updates: {
    reminderEnabled?: boolean;
    reminderTime?: string;
    dailyGoalXp?: number;
  }) => void;
  onDismissMilestone?: () => void;
}

export const DailyStreakBar: React.FC<DailyStreakBarProps> = ({
  totalXp,
  todayXp,
  todayDate,
  dailyGoalXp,
  streakDays,
  lastStudyDate,
  reminderEnabled,
  reminderTime,
  showTamil,
  lastMilestone,
  onPracticeNow,
  onUpdateReminder,
  onDismissMilestone,
}) => {
  const [notifPermission, setNotifPermission] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return window.Notification.permission;
    }
    return 'unsupported';
  });

  const todayKey = getLocalDateKey();
  const effectiveTodayXp = computeTodayXp({ todayXp, todayDate }, todayKey);
  const effectiveStreak = computeEffectiveStreak({ streakDays, lastStudyDate }, todayKey);
  const goalProgress = Math.min(
    100,
    dailyGoalXp > 0 ? Math.round((effectiveTodayXp / dailyGoalXp) * 100) : 0,
  );
  const goalMet = effectiveTodayXp >= dailyGoalXp;
  const xpRemaining = Math.max(0, dailyGoalXp - effectiveTodayXp);

  const now = new Date();
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')}`;
  const isPastReminderTime = reminderEnabled && currentHHMM >= reminderTime;

  const handleRequestBrowserAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await window.Notification.requestPermission();
      setNotifPermission(res);
    } catch {
      // Ignore permission prompt errors cleanly
    }
  };

  return (
    <section
      aria-label="Daily Practice Streak and Reminder"
      className="cartoon-card p-6 space-y-5"
    >
      {/* Top Row: Streak, Daily Goal Progress, Total XP */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
        <div className="md:col-span-3 flex items-center gap-3.5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E1B4B] ${
              effectiveStreak > 0
                ? 'bg-[#FACC15] text-[#1E1B4B]'
                : 'bg-[#FFFBF2] text-slate-500'
            }`}
          >
            <Flame className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Daily Streak</p>
            <p className="font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {effectiveStreak} {effectiveStreak === 1 ? 'Day' : 'Days'}
            </p>
          </div>
        </div>

        <div className="md:col-span-6">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1E1B4B]">
              <Zap className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>Today&apos;s Goal</span>
            </span>
            <span className="font-bold text-[#1E1B4B] tabular-nums">
              {effectiveTodayXp} / {dailyGoalXp} XP
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={goalProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Daily XP Goal Progress"
            className="mt-2 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#1E1B4B] bg-[#FFFBF2]"
          >
            <div
              className={`h-full transition-all duration-300 ${
                goalMet ? 'bg-[#10B981]' : 'bg-[#2563EB]'
              }`}
              style={{ width: `${goalProgress}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {goalMet
                ? 'Daily goal reached — fantastic consistency!'
                : effectiveTodayXp === 0
                ? 'Complete a lesson or flashcards today to start your streak.'
                : `${xpRemaining} XP remaining to reach today's goal.`}
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <span>Goal:</span>
              <select
                aria-label="Daily XP Goal"
                value={dailyGoalXp}
                onChange={(e) => onUpdateReminder({ dailyGoalXp: Number(e.target.value) })}
                className="rounded-lg border-2 border-[#1E1B4B] bg-[#FFFBF2] px-2 py-0.5 text-xs font-bold text-[#1E1B4B]"
              >
                <option value={30}>30 XP</option>
                <option value={50}>50 XP</option>
                <option value={100}>100 XP</option>
              </select>
            </label>
          </div>
        </div>

        <div className="md:col-span-3 flex items-center gap-3.5 md:justify-end">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-[#D1FAE5] text-[#065F46]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Earned</p>
            <p className="font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {totalXp} XP
            </p>
          </div>
        </div>
      </div>

      {/* Celebratory Encouragement Banner when returning after a passed milestone */}
      {lastMilestone && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#1E1B4B] bg-[#D1FAE5] px-4 py-3.5"
        >
          <div className="flex items-center gap-3.5">
            <MascotIllustration
              variant="trophy"
              alt="Cartoon owl celebrating your achievement with a golden trophy"
              className="h-14 w-14 shrink-0 rounded-xl bg-[#FFFBF2]"
            />
            <div>
              <p className="text-sm font-bold text-[#1E1B4B]">
                {lastMilestone.headlineEnglish} ·{' '}
                <span className="text-[#065F46] tabular-nums">+{lastMilestone.xpEarned} XP</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-800">{lastMilestone.messageEnglish}</p>
              {showTamil && (
                <p className="mt-0.5 text-xs text-slate-700 font-tamil">
                  {lastMilestone.messageTamil}
                </p>
              )}
            </div>
          </div>

          {onDismissMilestone && (
            <button
              type="button"
              onClick={onDismissMilestone}
              className="cartoon-btn-secondary px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Daily Practice Reminder Strip */}
      <div className="flex flex-col gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {reminderEnabled ? (
            <Bell
              className={`h-4 w-4 shrink-0 mt-0.5 ${
                effectiveTodayXp === 0 && isPastReminderTime
                  ? 'text-[#D97706]'
                  : 'text-[#2563EB]'
              }`}
              aria-hidden="true"
            />
          ) : (
            <BellOff className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
          )}
          <div className="text-xs">
            {effectiveTodayXp === 0 && reminderEnabled ? (
              <>
                <p className="font-bold text-[#1E1B4B]">
                  {isPastReminderTime
                    ? "Time for today's study session — keep your daily streak alive!"
                    : 'Daily Reminder Active: Practice 1 lesson or flashcard deck today.'}
                </p>
                {showTamil && (
                  <p className="mt-0.5 text-slate-700 font-tamil">
                    தினசரி நினைவூட்டல்: உங்கள் கற்றல் தொடர்ச்சியைத் தக்கவைக்க இன்று ஒரு பாடத்தை முடிக்கவும்!
                  </p>
                )}
              </>
            ) : goalMet ? (
              <p className="font-bold text-[#065F46]">
                Today&apos;s practice is complete! Next reminder scheduled for {reminderTime}.
              </p>
            ) : (
              <p className="text-slate-600">
                {reminderEnabled
                  ? `Daily study reminder set for ${reminderTime} (saved offline).`
                  : 'Daily reminder is paused. Turn it on to stay consistent every day.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {effectiveTodayXp === 0 && onPracticeNow && (
            <button
              type="button"
              onClick={onPracticeNow}
              className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice Today</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={reminderEnabled}
            onClick={() => onUpdateReminder({ reminderEnabled: !reminderEnabled })}
            className={`rounded-xl border-2 border-[#1E1B4B] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              reminderEnabled
                ? 'bg-[#DBEAFE] text-[#1E1B4B]'
                : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Daily Reminder: {reminderEnabled ? 'On' : 'Off'}
          </button>

          {reminderEnabled && (
            <input
              type="time"
              aria-label="Daily reminder time"
              value={reminderTime}
              onChange={(e) => onUpdateReminder({ reminderTime: e.target.value })}
              className="rounded-xl border-2 border-[#1E1B4B] bg-white px-2.5 py-1 text-xs font-bold text-[#1E1B4B] tabular-nums"
            />
          )}

          {reminderEnabled && notifPermission === 'default' && (
            <button
              type="button"
              onClick={handleRequestBrowserAlerts}
              className="cartoon-btn-secondary px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
            >
              Browser Alerts
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
