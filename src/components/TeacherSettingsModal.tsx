import React from 'react';
import { CheckCircle2, SlidersHorizontal, Volume2, X } from 'lucide-react';
import type {
  ExplanationLanguage,
  GermanLevel,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import {
  PLAYBACK_SPEED_OPTIONS,
  TEACHER_PROFILES,
  speakOffline,
} from '../utils/audio';
import {
  EXPLANATION_LANGUAGE_OPTIONS,
  GERMAN_LEVEL_OPTIONS,
} from '../utils/multilingual';
import { MascotIllustration } from './MascotIllustration';

interface TeacherSettingsModalProps {
  isOpen: boolean;
  fullName: string;
  learnerAge: number;
  germanLevel: GermanLevel;
  teacherCharacter: TeacherGender;
  teacherAge: TeacherAge;
  avatarId?: string;
  explanationLanguage: ExplanationLanguage;
  playbackSpeed: PlaybackSpeedRate;
  onUpdateSettings: (updates: {
    fullName?: string;
    learnerAge?: number;
    germanLevel?: GermanLevel;
    teacherCharacter?: TeacherGender;
    teacherAge?: TeacherAge;
    explanationLanguage?: ExplanationLanguage;
    playbackSpeed?: PlaybackSpeedRate;
    hasSelectedTeacher?: boolean;
  }) => void;
  onEditCourses?: () => void;
  onClose: () => void;
}

export const TeacherSettingsModal: React.FC<TeacherSettingsModalProps> = ({
  isOpen,
  fullName,
  learnerAge,
  germanLevel,
  teacherCharacter,
  teacherAge,
  avatarId,
  explanationLanguage,
  playbackSpeed,
  onUpdateSettings,
  onEditCourses,
  onClose,
}) => {
  if (!isOpen) return null;

  const activeTeacher = TEACHER_PROFILES[teacherCharacter];

  const handleSampleVoice = (
    gender: TeacherGender,
    age: TeacherAge,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    const greeting =
      gender === 'male'
        ? `Hallo! Ich bin Herr Lukas (${age} years). Let us learn German step by step together.`
        : `Hallo! Ich bin Frau Clara (${age} years). You are doing great, let us practice together!`;
    speakOffline({
      text: greeting,
      lang: 'de-DE',
      characterId: `${gender}_${age}`,
      teacherGender: gender,
      teacherAge: age,
      playbackSpeed,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="cartoon-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 bg-[#FFFBF2]">
        <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
          <div>
            <p className="text-xs font-bold text-[#2563EB] uppercase tracking-wider">
              FLUENTIX Studio Settings
            </p>
            <h2
              id="teacher-settings-title"
              className="mt-1 font-display text-2xl font-bold text-[#1E1B4B]"
            >
              Profile, Preferences, Cartoon Teacher &amp; Speed
            </h2>
            {avatarId && (
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Active Companion ID: <span className="text-[#1E1B4B]">{avatarId}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="cartoon-btn-secondary p-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Learner Profile Quick Edit */}
        <section className="space-y-3 rounded-2xl border-2 border-[#1E1B4B] bg-white p-4">
          <h3 className="text-sm font-bold text-[#1E1B4B]">
            Learner Profile &amp; German Level
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="settings-full-name"
                className="block text-xs font-bold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="settings-full-name"
                data-testid="settings-full-name"
                type="text"
                value={fullName}
                onChange={(e) => onUpdateSettings({ fullName: e.target.value })}
                className="mt-1 w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3 py-2 text-sm font-semibold text-[#1E1B4B]"
              />
            </div>
            <div>
              <label
                htmlFor="settings-learner-age"
                className="block text-xs font-bold text-slate-700"
              >
                Your Age
              </label>
              <input
                id="settings-learner-age"
                data-testid="settings-learner-age"
                type="number"
                min={5}
                max={100}
                value={learnerAge}
                onChange={(e) =>
                  onUpdateSettings({ learnerAge: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3 py-2 text-sm font-semibold text-[#1E1B4B] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {GERMAN_LEVEL_OPTIONS.map((lvl) => {
              const selected = germanLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ germanLevel: lvl.id })}
                  className={`rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-all ${
                    selected
                      ? 'border-[#1E1B4B] bg-[#EFF6FF] text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
                  }`}
                >
                  {lvl.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 1. Cartoon Teacher Selection + Age Choice */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#1E1B4B]">
            1. Select Your Cartoon Teacher Character &amp; Age
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['male', 'female'] as TeacherGender[]).map((gender) => {
              const profile = TEACHER_PROFILES[gender];
              const selected = teacherCharacter === gender;
              return (
                <div
                  key={gender}
                  className={`rounded-2xl border-2 p-4 transition-all ${
                    selected
                      ? 'border-[#1E1B4B] bg-[#FEF3C7] shadow-[0_4px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white hover:border-[#1E1B4B]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <MascotIllustration
                      variant={profile.portraitVariant}
                      alt={profile.name}
                      className="h-16 w-16 shrink-0 rounded-xl bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-bold text-[#1E1B4B]">
                          {profile.name}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="h-5 w-5 text-[#059669] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#2563EB]">
                        {profile.voiceLabel}
                      </p>
                      <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                        {profile.styleEnglish}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#CBD5E1] pt-2.5">
                    <button
                      type="button"
                      data-testid={`select-teacher-${gender}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onUpdateSettings({
                          teacherCharacter: gender,
                          hasSelectedTeacher: true,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold shrink-0 ${
                        selected ? 'cartoon-btn-mint' : 'cartoon-btn-primary'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{selected ? 'Active' : `Choose ${profile.name}`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSampleVoice(gender, teacherAge, e)}
                      className="cartoon-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hear Voice</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dynamic Teacher Age choices for the active teacher */}
          <div className="rounded-2xl border-2 border-[#1E1B4B] bg-[#ECFDF5] p-3.5 space-y-2">
            <p className="text-xs font-bold text-[#065F46]">
              Teacher Age for {activeTeacher.name}:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {activeTeacher.ageOptions.map((opt) => {
                const active = teacherAge === opt.age;
                return (
                  <button
                    key={opt.age}
                    type="button"
                    data-testid={`settings-teacher-age-${opt.age}`}
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ teacherAge: opt.age })}
                    className={`rounded-xl border-2 px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-[#1E1B4B] bg-[#FEF08A] shadow-[0_2px_0_#1E1B4B]'
                        : 'border-slate-300 bg-white hover:border-[#1E1B4B]'
                    }`}
                  >
                    <p className="font-display text-sm font-bold text-[#1E1B4B]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-slate-700">{opt.voiceStyle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Preferred Explanation Language (All 6 languages) */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#1E1B4B]">
            2. Preferred Teaching / Explanation Language
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {EXPLANATION_LANGUAGE_OPTIONS.map((opt) => {
              const selected = explanationLanguage === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ explanationLanguage: opt.id })}
                  aria-pressed={selected}
                  data-testid={`select-expl-lang-${opt.id}`}
                  className={`flex items-center justify-between rounded-xl border-2 px-3.5 py-2.5 text-left transition-all ${
                    selected
                      ? 'border-[#1E1B4B] bg-[#EFF6FF] shadow-[0_3px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white hover:border-[#1E1B4B]'
                  }`}
                >
                  <div>
                    <p className="font-display text-sm font-bold text-[#1E1B4B]">
                      {opt.label} · <span className="text-[#2563EB]">{opt.nativeLabel}</span>
                    </p>
                    <p className="text-xs text-slate-600">{opt.description}</p>
                  </div>
                  {selected && (
                    <CheckCircle2 className="h-5 w-5 text-[#2563EB] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Speaking Speed */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#1E1B4B]">
            3. Default Speaking Speed
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {PLAYBACK_SPEED_OPTIONS.map((opt) => {
              const selected = playbackSpeed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ playbackSpeed: opt.value })}
                  aria-pressed={selected}
                  className={`rounded-xl border-2 px-3 py-2.5 text-sm font-bold tabular-nums transition-all ${
                    selected
                      ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_3px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-4">
          {onEditCourses ? (
            <button
              type="button"
              data-testid="settings-edit-preferences-btn"
              onClick={() => {
                onClose();
                onEditCourses();
              }}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Preferences (10-Question Setup)</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="cartoon-btn-primary px-6 py-2.5 text-sm font-bold"
          >
            Save &amp; Continue
          </button>
        </div>
      </div>
    </div>
  );
};
