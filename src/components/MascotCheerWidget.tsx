import React, { useState } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import type {
  ExplanationLanguage,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import { MascotIllustration } from './MascotIllustration';
import {
  TEACHER_PROFILES,
  formatTeacherBadge,
  getExplanationSpeechPayload,
  playCelebrationChime,
  speakOffline,
  type VoiceToneMode,
} from '../utils/audio';
import { getLocalizedGuidance } from '../utils/multilingual';

interface MascotCheerWidgetProps {
  userName?: string;
  streakDays: number;
  todayXp: number;
  dailyGoalXp: number;
  totalXp: number;
  completedLessonsCount: number;
  teacherGender?: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  playbackSpeed?: PlaybackSpeedRate;
  explanationLanguage?: ExplanationLanguage;
  voiceMode?: VoiceToneMode;
  showTamil: boolean;
  onOpenSolitaire?: () => void;
  onOpenLeaderboard?: () => void;
}

interface CheerPhrase {
  english: string;
  tamil: string;
  tag: string;
}

const CHEER_PHRASES: CheerPhrase[] = [
  {
    english: 'Super pa! Every lesson you complete brings you closer to language fluency!',
    tamil: 'சூப்பர் பா! ஒவ்வொரு பாடமும் உங்களை சரளமாகப் பேச வைக்கும்!',
    tag: 'Daily Boost',
  },
  {
    english: 'You are doing awesome! Keep that daily streak burning bright!',
    tamil: 'கலக்குறீங்க! உங்கள் தினசரி தொடர்ச்சி (Streak) பிரகாசமாக எரியட்டும்!',
    tag: 'Streak Power',
  },
  {
    english: 'Aim for Rank #1 to #3 on the Leaderboard today — you can do it!',
    tamil: 'இன்று லீடர்போர்டில் முதல் 3 இடங்களைப் பிடிக்க முயற்சி செய்யுங்கள் — உங்களால் முடியும்!',
    tag: 'Leaderboard Goal',
  },
  {
    english: 'Take 2 minutes to play Alphabet Solitaire! It makes remembering sounds pure fun!',
    tamil: '2 நிமிடம் ஆல்பாபெட் சாலிடேர் விளையாடுங்கள்! எழுத்துக்கள் எளிதில் நினைவில் நிற்கும்!',
    tag: 'Solitaire Fun',
  },
  {
    english: 'Do not fear mistakes! Every retry makes your pronunciation sharper!',
    tamil: 'தவறுகளுக்கு அஞ்சாதீர்கள்! ஒவ்வொரு மறுமுயற்சியும் உச்சரிப்பை மெருகேற்றும்!',
    tag: 'Mindset',
  },
  {
    english: 'Consistency is your superpower! Small daily steps build huge results!',
    tamil: 'தொடர்ச்சியான முயற்சியே உங்கள் பெருபலம்! தினமும் சிறிது சிறிதாகக் கற்றாலே போதும்!',
    tag: 'Consistency',
  },
];

export const MascotCheerWidget: React.FC<MascotCheerWidgetProps> = ({
  userName = 'Learner',
  todayXp,
  dailyGoalXp,
  teacherGender = 'male',
  teacherAge = 25,
  avatarId,
  playbackSpeed = 1,
  explanationLanguage,
  voiceMode = 'decent_teacher',
  showTamil,
  onOpenSolitaire,
  onOpenLeaderboard,
}) => {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [bounce, setBounce] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const effectiveLang: ExplanationLanguage =
    explanationLanguage ?? (showTamil ? 'bilingual' : 'english');
  const isRegionalGuide =
    effectiveLang === 'hindi' ||
    effectiveLang === 'telugu' ||
    effectiveLang === 'malayalam';
  const showEnglishLine = effectiveLang !== 'tamil';
  const showTamilLine = effectiveLang !== 'english';
  const teacher = TEACHER_PROFILES[teacherGender];
  const currentPhrase = CHEER_PHRASES[phraseIndex % CHEER_PHRASES.length];
  const regionalGuidance = isRegionalGuide ? getLocalizedGuidance(effectiveLang) : null;

  const handleNextCheer = () => {
    setBounce(true);
    playCelebrationChime(false);
    setPhraseIndex((prev) => (prev + 1) % CHEER_PHRASES.length);
    setTimeout(() => setBounce(false), 320);
  };

  const handleSpeakCheer = () => {
    const payload = getExplanationSpeechPayload(
      effectiveLang,
      currentPhrase.english,
      currentPhrase.tamil,
    );

    speakOffline({
      text: payload.text,
      lang: payload.lang,
      fallbackText: payload.fallbackText,
      fallbackLang: payload.fallbackLang,
      characterId: avatarId,
      expression: 'happy',
      teacherGender,
      teacherAge,
      playbackSpeed,
      voiceMode,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const goalRemaining = Math.max(0, dailyGoalXp - todayXp);

  return (
    <div className="cartoon-card bg-[#FEF9C3] p-5 sm:p-6 transition-all">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={handleNextCheer}
              aria-label={`Tap ${teacher.name} for encouragement`}
              className={`block transition-transform ${
                bounce ? 'scale-110 -rotate-6' : 'hover:scale-105 active:scale-95'
              }`}
            >
              <MascotIllustration
                variant={teacher.portraitVariant}
                alt={`${teacher.name} — Cartoon Teacher`}
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-[#FFFBF2] shadow-[0_4px_0_#1E1B4B]"
              />
            </button>
            <span className="absolute -bottom-2 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E1B4B] bg-[#FACC15] text-xs">
              ⭐
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-xs uppercase text-[#854D0E] tracking-wider">
                {formatTeacherBadge(teacherGender, teacherAge)} · {currentPhrase.tag}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-slate-700">
                Hi, {userName}!
              </span>
            </div>

            <div className="relative mt-2 rounded-2xl border-2 border-[#1E1B4B] bg-white p-3.5 shadow-[0_3px_0_#1E1B4B]">
              {regionalGuidance && (
                <p className="mb-1.5 text-xs font-bold text-[#2563EB]">
                  {regionalGuidance.mascotCheer}
                </p>
              )}
              {showEnglishLine && (
                <p className="font-display text-base sm:text-lg font-bold text-[#1E1B4B] leading-snug">
                  &ldquo;{currentPhrase.english}&rdquo;
                </p>
              )}
              {showTamilLine && (
                <p
                  className={`${
                    showEnglishLine ? 'mt-1 text-sm' : 'text-base sm:text-lg'
                  } font-semibold text-[#854D0E] font-tamil`}
                >
                  {currentPhrase.tamil}
                </p>
              )}

              {goalRemaining > 0 && (
                <p className="mt-2 text-xs font-medium text-slate-600">
                  Tip: Earn <span className="font-bold text-[#2563EB]">{goalRemaining} more XP</span> to complete your daily goal!
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0 pt-2 sm:pt-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSpeakCheer}
              aria-label={`Listen to ${teacher.name} speak this cheer`}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              <Volume2
                className={`h-4 w-4 ${isSpeaking ? 'animate-pulse text-[#2563EB]' : ''}`}
                aria-hidden="true"
              />
              <span>{isSpeaking ? 'Speaking...' : 'Listen'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextCheer}
              className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cheer Me Up!</span>
            </button>
          </div>

          <div className="flex items-center gap-2 mt-1 sm:mt-2">
            {onOpenSolitaire && (
              <button
                type="button"
                onClick={onOpenSolitaire}
                className="cartoon-btn-mint inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
              >
                <span>Play Solitaire</span>
              </button>
            )}

            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="cartoon-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
              >
                <span>Leaderboard</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
