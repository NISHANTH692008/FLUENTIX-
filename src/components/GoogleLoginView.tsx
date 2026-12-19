import React from 'react';
import { MascotIllustration } from './MascotIllustration';
import { PWAInstallButton } from './PWAInstallButton';

interface GoogleLoginViewProps {
  showTamil: boolean;
  isSigningIn: boolean;
  errorMessage: string | null;
  onToggleTamil: () => void;
  onSignInWithGoogle: () => void;
}

export const GoogleLoginView: React.FC<GoogleLoginViewProps> = ({
  showTamil,
  isSigningIn,
  errorMessage,
  onToggleTamil,
  onSignInWithGoogle,
}) => {
  return (
    <section
      aria-labelledby="google-login-heading"
      className="mx-auto max-w-4xl py-1 sm:py-3 flex flex-col items-center gap-5"
    >
      {/* 1. Centered Google Login Portal */}
      <div className="w-full max-w-2xl cartoon-card p-5 sm:p-6 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Interlocking_Neon_Chat_Bubbles_94b33644.png"
              alt="FLUENTIX app icon"
              className="h-9 w-9 rounded-xl border-2 border-[#1E1B4B] object-cover shrink-0 shadow-[0_2px_0_#1E1B4B]"
            />
            <div>
              <span className="font-brand text-base font-extrabold text-[#1E1B4B] block leading-none">
                FLUENTIX
              </span>
              <span className="text-[11px] font-bold text-[#2563EB]">
                Login with Google · German · French · Japanese · Spanish
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTamil}
              aria-pressed={showTamil}
              className={`rounded-xl border-2 border-[#1E1B4B] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                showTamil
                  ? 'bg-[#FEF08A] text-[#1E1B4B]'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Tamil Guide: {showTamil ? 'On' : 'Off'}
            </button>
            <div className="sm:hidden">
              <PWAInstallButton />
            </div>
          </div>
        </div>

        <h1
          id="google-login-heading"
          className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] leading-tight"
        >
          Learn German, French, Japanese &amp; Spanish with Your Cartoon Teacher
        </h1>

        <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
          Login with Google, choose your Male or Female cartoon teacher, select your courses, and master alphabets, everyday words, speaking practice, and 90% exams in Tamil, English, Hindi, Telugu, or Malayalam.
        </p>

        {showTamil && (
          <p className="rounded-xl bg-[#EFF6FF] p-3 text-xs sm:text-sm leading-relaxed text-[#1E1B4B] font-tamil">
            உங்கள் கூகுள் கணக்கில் (Google Account) உள்நுழைந்து, ஆண் அல்லது பெண் கார்ட்டூன் ஆசிரியரைத் தேர்ந்தெடுத்து, ஜெர்மன், பிரெஞ்சு, ஜப்பானிய மற்றும் ஸ்பானிஷ் மொழிகளின் எழுத்துக்கள், சொற்கள் மற்றும் 90% தேர்வுகளைத் தொடங்குங்கள்.
          </p>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <div className="border-t-2 border-dashed border-[#CBD5E1] pt-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSignInWithGoogle}
            disabled={isSigningIn}
            className="cartoon-btn-primary w-full sm:w-auto sm:min-w-64 inline-flex items-center justify-center gap-3 px-6 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <p className="text-center sm:text-right text-xs font-medium text-slate-600">
            Android &amp; iOS Ready · Registered Accounts · 90% Exams
          </p>
        </div>
      </div>

      {/* 2. Centered Cartoon Classroom & Study Table Image with subtle FLUENTIX Watermark */}
      <div className="w-full max-w-2xl cartoon-card overflow-hidden bg-[#FFFDF5]">
        <div className="relative bg-[#FEF3C7]">
          <MascotIllustration
            variant="hero"
            fit="contain"
            alt="Cartoon illustration of college students sitting around a study table learning German, French, Japanese, and Spanish with their owl teacher"
            className="w-full h-auto block border-0"
          />

          {/* Subtle frosted FLUENTIX watermark anchored at bottom edge without obscuring artwork */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/40 bg-[#FFFBF2]/85 px-2.5 py-1 backdrop-blur-xs shadow-sm"
          >
            <img
              src="/assets/aistudio/Interlocking_Neon_Chat_Bubbles_94b33644.png"
              alt=""
              className="h-5 w-5 rounded-md border border-[#1E1B4B]/60 object-cover shrink-0"
            />
            <span className="font-brand text-[11px] font-extrabold tracking-wider text-[#1E1B4B]/90">
              FLUENTIX
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1E1B4B] bg-[#FFFBF2] px-3.5 py-2 text-[11px] sm:text-xs font-bold text-[#1E1B4B]">
          <span>German · French · Japanese · Spanish</span>
          <span className="text-[#2563EB]">Multilingual Cartoon Learning Studio</span>
        </div>
      </div>
    </section>
  );
};
