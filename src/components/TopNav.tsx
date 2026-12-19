import React from 'react';
import { LogOut, SlidersHorizontal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView =
  | 'dashboard'
  | 'curriculum'
  | 'flashcards'
  | 'solitaire'
  | 'leaderboard'
  | 'progress'
  | 'lesson';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onResumeLesson: () => void;
  resumeLabel: string;
  authGateMode?: boolean;
  onboardingMode?: boolean;
  userName?: string | null;
  onOpenSettings?: () => void;
  onSignOut?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  onResumeLesson,
  resumeLabel,
  authGateMode = false,
  onboardingMode = false,
  userName = null,
  onOpenSettings,
  onSignOut,
}) => {
  const navItems: Array<{ id: Exclude<AppView, 'lesson'>; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'curriculum', label: 'Curriculum' },
    { id: 'flashcards', label: 'Flashcards' },
    { id: 'solitaire', label: 'Solitaire' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'progress', label: 'Progress' },
  ];

  const hidePrimaryNav = authGateMode || onboardingMode;

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#1E1B4B] bg-[#FFFBF2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 lg:gap-4 px-3 py-2.5 sm:px-5 sm:py-3">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 font-brand text-lg sm:text-xl font-extrabold uppercase text-[#1E1B4B] whitespace-nowrap shrink-0 hover:text-[#2563EB] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <img
            src="/assets/aistudio/Interlocking_Neon_Chat_Bubbles_94b33644.png"
            alt="FLUENTIX logo"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border-2 border-[#1E1B4B] object-cover shrink-0 shadow-[0_2px_0_#1E1B4B]"
          />
          <span>FLUENTIX</span>
        </button>

        {!hidePrimaryNav && (
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-3.5 xl:gap-5">
            {navItems.map((item) => {
              const isActive =
                activeView === item.id ||
                (activeView === 'lesson' && item.id === 'curriculum');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isActive
                      ? 'border-[#2563EB] text-[#1E1B4B]'
                      : 'border-transparent text-slate-600 hover:text-[#1E1B4B] hover:border-[#FACC15]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {authGateMode ? (
            <>
              <span className="hidden sm:inline text-xs font-semibold text-slate-600 whitespace-nowrap">
                Google Sign-In
              </span>
              <PWAInstallButton />
            </>
          ) : onboardingMode ? (
            <>
              <span className="hidden sm:inline text-xs font-semibold text-slate-600 whitespace-nowrap">
                Setup · 10 Questions
              </span>
              <PWAInstallButton />
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </>
          ) : (
            <>
              {userName && (
                <span className="hidden 2xl:inline text-xs font-semibold text-slate-600 max-w-24 truncate">
                  {userName}
                </span>
              )}
              <PWAInstallButton />
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Open Teacher and Language Settings"
                  data-testid="topnav-settings-btn"
                  className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Settings</span>
                </button>
              )}
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Sign out of Google account"
                  className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Sign Out</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResumeLesson}
                aria-label={resumeLabel}
                className="cartoon-btn-primary px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <span className="sm:hidden">
                  {resumeLabel.toLowerCase().includes('resume') ? 'Resume' : 'Start'}
                </span>
                <span className="hidden sm:inline">{resumeLabel}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile & tablet secondary compact nav */}
      {!hidePrimaryNav && (
        <nav
          aria-label="Mobile Navigation"
          className="flex lg:hidden items-center justify-between gap-1 overflow-x-auto border-t border-[#E5DEC9] px-2 py-1.5 bg-[#FFFBF2]"
        >
          {navItems.map((item) => {
            const isActive =
              activeView === item.id ||
              (activeView === 'lesson' && item.id === 'curriculum');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
