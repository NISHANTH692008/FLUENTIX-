import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  ExplanationLanguage,
  GermanLevel,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import {
  ALLOWED_KNOWN_LANGUAGES,
  AVATAR_CHOICES,
  type BuiltOnboardingPreferences,
  ONBOARDING_MCQS,
  type OnboardingAnswersMap,
  type OnboardingMcqQuestion,
  buildProfilePreferencesFromMcqs,
  getAvatarMeta,
  getUnansweredOnboardingQuestions,
  hydrateOnboardingAnswersFromLegacyProfile,
  isMcqAnswered,
} from '../utils/onboardingMcqs';
import { speakOffline } from '../utils/audio';
import { MascotIllustration } from './MascotIllustration';

interface InitialProfileProp {
  fullName: string;
  learnerAge: number;
  explanationLanguage: ExplanationLanguage;
  germanLevel: GermanLevel;
  teacherCharacter: TeacherGender;
  teacherAge: TeacherAge;
  avatarId?: string;
  preferredLanguages: string[];
  knownLanguages?: string[];
  collegeCourse?: string;
  hasSelectedTeacher?: boolean;
  onboardingCompleted?: boolean;
}

interface OnboardingMcqWizardProps {
  userName: string;
  userEmail: string;
  initialAnswers?: OnboardingAnswersMap;
  initialProfile?: InitialProfileProp;
  showTamil: boolean;
  isEditing?: boolean;
  isSaving?: boolean;
  saveError?: string | null;
  onToggleTamil: () => void;
  onComplete: (prefs: BuiltOnboardingPreferences) => void;
  onCancel?: () => void;
}

function formatSelectedLanguagesSummary(answers: OnboardingAnswersMap): string {
  const rawQ2 = Array.isArray(answers.q2) ? answers.q2 : [];
  if (rawQ2.length === 0) return 'your selected language';
  const q2Meta = ONBOARDING_MCQS.find((q) => q.id === 'q2');
  const names = rawQ2.map((val) => {
    if (val === 'other') {
      const custom = String(answers.q2Other ?? '').trim();
      return custom || 'Other language';
    }
    return q2Meta?.options.find((o) => o.value === val)?.label ?? val;
  });
  return names.join(', ');
}

function getMissingAnswerMessage(
  question: OnboardingMcqQuestion,
  answers: OnboardingAnswersMap,
): string {
  const val = answers[question.id];
  if (question.id === 'q1' && val === 'Other') {
    return 'Please type your native language to continue.';
  }
  if (question.id === 'q2' && Array.isArray(val) && val.includes('other') && String(answers.q2Other ?? '').trim().length < 2) {
    return 'Please specify the other language you want to learn.';
  }
  if (question.id === 'q4' && val === 'Yes, I know one or more languages.') {
    return 'Please select or enter at least one foreign language you already know.';
  }
  if (question.id === 'q6' && val === 'Other') {
    return 'Please specify your current education level.';
  }
  if (question.id === 'q7' && val === 'Other') {
    return 'Please enter your specific course or degree name (e.g., BE ECE, CSE, B.Tech, MBA).';
  }
  return question.multiSelect
    ? 'Please choose at least one option before continuing.'
    : 'Please select an answer before continuing.';
}

export const OnboardingMcqWizard: React.FC<OnboardingMcqWizardProps> = ({
  userName,
  userEmail,
  initialAnswers = {},
  initialProfile,
  showTamil,
  isEditing = false,
  isSaving = false,
  saveError = null,
  onToggleTamil,
  onComplete,
  onCancel,
}) => {
  const hydratedInitialAnswers = useMemo(
    () =>
      hydrateOnboardingAnswersFromLegacyProfile({
        onboardingAnswers: initialAnswers,
        preferredLanguages: initialProfile?.preferredLanguages,
        knownLanguages: initialProfile?.knownLanguages,
        collegeCourse: initialProfile?.collegeCourse,
        teacherCharacter: initialProfile?.teacherCharacter,
        teacherAge: initialProfile?.teacherAge,
        avatarId: initialProfile?.avatarId,
        hasSelectedTeacher: initialProfile?.hasSelectedTeacher,
        onboardingCompleted: initialProfile?.onboardingCompleted,
      }),
    [initialAnswers, initialProfile],
  );

  // If existing profile is incomplete (some answered, some missing) and user is not manually editing all preferences,
  // ask ONLY the unanswered questions. Otherwise show all 10 questions.
  const initialUnanswered = useMemo(
    () => getUnansweredOnboardingQuestions(hydratedInitialAnswers),
    [hydratedInitialAnswers],
  );

  const isPartialResume =
    !isEditing &&
    initialUnanswered.length > 0 &&
    initialUnanswered.length < ONBOARDING_MCQS.length;

  const questionsToAsk = useMemo<OnboardingMcqQuestion[]>(() => {
    if (isPartialResume) {
      return initialUnanswered;
    }
    return ONBOARDING_MCQS;
  }, [isPartialResume, initialUnanswered]);

  const [answers, setAnswers] = useState<OnboardingAnswersMap>(() => ({
    ...hydratedInitialAnswers,
  }));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const safeIndex = Math.min(currentIndex, Math.max(0, questionsToAsk.length - 1));
  const currentQuestion = questionsToAsk[safeIndex] ?? ONBOARDING_MCQS[0];
  const currentValue = answers[currentQuestion.id];
  const canProceedCurrent = isMcqAnswered(currentQuestion, currentValue, answers);
  const allStepsCompleted = questionsToAsk.every((q) =>
    isMcqAnswered(q, answers[q.id], answers),
  );

  const overallAnsweredCount = ONBOARDING_MCQS.filter((q) =>
    isMcqAnswered(q, answers[q.id], answers),
  ).length;
  const stepCount = questionsToAsk.length;
  const progressPercent = Math.round(((safeIndex + 1) / stepCount) * 100);

  const headerAvatar = getAvatarMeta(
    typeof answers.q10 === 'string' ? answers.q10 : initialProfile?.avatarId,
    initialProfile?.teacherCharacter ?? 'male',
    initialProfile?.teacherAge ?? 25,
  );

  const handleSelectOption = (optionValue: string) => {
    setValidationError(null);
    setAnswers((prev) => {
      if (currentQuestion.multiSelect) {
        const prevList = Array.isArray(prev[currentQuestion.id])
          ? (prev[currentQuestion.id] as string[])
          : [];

        if (currentQuestion.id === 'q9') {
          if (optionValue === 'All of These') {
            return {
              ...prev,
              q9: prevList.includes('All of These') ? [] : ['All of These'],
            };
          }
          const filtered = prevList.filter((v) => v !== 'All of These');
          const nextList = filtered.includes(optionValue)
            ? filtered.filter((v) => v !== optionValue)
            : [...filtered, optionValue];
          return {
            ...prev,
            q9: nextList,
          };
        }

        const nextList = prevList.includes(optionValue)
          ? prevList.filter((v) => v !== optionValue)
          : [...prevList, optionValue];

        const next: OnboardingAnswersMap = {
          ...prev,
          [currentQuestion.id]: nextList,
        };
        if (currentQuestion.id === 'q2' && !nextList.includes('other')) {
          delete next.q2Other;
        }
        return next;
      }

      const next: OnboardingAnswersMap = {
        ...prev,
        [currentQuestion.id]: optionValue,
      };
      if (currentQuestion.id === 'q4' && optionValue === 'No, I am a complete beginner.') {
        delete next.q4Languages;
        delete next.q4Other;
      }
      if (currentQuestion.id === 'q7' && optionValue === 'Not Currently Studying') {
        delete next.q7CourseName;
      }
      return next;
    });
  };

  const toggleKnownLanguageChip = (lang: string) => {
    setValidationError(null);
    setAnswers((prev) => {
      const prevLangs = Array.isArray(prev.q4Languages) ? prev.q4Languages : [];
      const nextLangs = prevLangs.includes(lang)
        ? prevLangs.filter((item) => item !== lang)
        : [...prevLangs, lang];
      return {
        ...prev,
        q4: 'Yes, I know one or more languages.',
        q4Languages: nextLangs,
      };
    });
  };

  const handleTextExtraChange = (key: string, value: string) => {
    setValidationError(null);
    setAnswers((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handlePreviewAvatarVoice = (
    avatarId: string,
    avatarName: string,
    gender: TeacherGender,
    age: TeacherAge,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    const targetList = Array.isArray(answers.q2) ? answers.q2 : [];
    const primaryTarget = targetList[0];
    const speechLang =
      primaryTarget === 'spanish'
        ? 'es-ES'
        : primaryTarget === 'french'
        ? 'fr-FR'
        : primaryTarget === 'japanese'
        ? 'ja-JP'
        : primaryTarget === 'korean'
        ? 'ko-KR'
        : primaryTarget === 'german'
        ? 'de-DE'
        : 'en-US';
    const greeting = `Hello! I am ${avatarName}, your FLUENTIX learning companion. Let us reach your daily goals together!`;
    speakOffline({
      text: greeting,
      lang: speechLang,
      fallbackText: greeting,
      fallbackLang: 'en-US',
      characterId: avatarId,
      teacherGender: gender,
      teacherAge: age,
      playbackSpeed: 1,
    });
  };

  const handleBack = () => {
    setValidationError(null);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleContinue = () => {
    if (!canProceedCurrent) {
      setValidationError(getMissingAnswerMessage(currentQuestion, answers));
      return;
    }
    setValidationError(null);
    setCurrentIndex((prev) => Math.min(stepCount - 1, prev + 1));
  };

  const handleStepSelect = (targetIndex: number) => {
    if (targetIndex <= safeIndex) {
      setValidationError(null);
      setCurrentIndex(targetIndex);
      return;
    }
    const priorIncomplete = questionsToAsk
      .slice(0, targetIndex)
      .some((q) => !isMcqAnswered(q, answers[q.id], answers));
    if (priorIncomplete) {
      setValidationError('Please answer the current question before jumping ahead.');
      return;
    }
    setValidationError(null);
    setCurrentIndex(targetIndex);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canProceedCurrent) {
      setValidationError(getMissingAnswerMessage(currentQuestion, answers));
      return;
    }
    if (!allStepsCompleted || isSaving) {
      setValidationError('Please complete all required questions to continue.');
      return;
    }

    const mergedAnswers: OnboardingAnswersMap = {
      ...hydratedInitialAnswers,
      ...answers,
    };

    const resolvedName =
      (initialProfile?.fullName && initialProfile.fullName.trim().length >= 2
        ? initialProfile.fullName
        : userName !== 'FLUENTIX Learner'
        ? userName
        : 'FLUENTIX Learner');

    const prefs = buildProfilePreferencesFromMcqs(mergedAnswers, {
      fullName: resolvedName,
      learnerAge: initialProfile?.learnerAge ?? 20,
    });
    onComplete(prefs);
  };

  const questionHeading =
    currentQuestion.id === 'q3' && Array.isArray(answers.q2) && answers.q2.length > 0
      ? `What is your current level in ${formatSelectedLanguagesSummary(answers)}?`
      : currentQuestion.questionEnglish;

  const isLastStep = safeIndex === stepCount - 1;

  return (
    <section
      aria-labelledby="onboarding-mcq-heading"
      className="mx-auto max-w-3xl py-3 sm:py-6"
    >
      <div className="cartoon-card p-5 sm:p-8 space-y-6 bg-white">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-5">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <MascotIllustration
              variant={headerAvatar.portraitVariant}
              alt={headerAvatar.name}
              className="h-16 w-16 shrink-0 rounded-2xl bg-[#FEF3C7]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2563EB] truncate">
                {isEditing
                  ? 'Update Learning Preferences'
                  : isPartialResume
                  ? 'Complete Remaining Profile Questions'
                  : 'Personalised 10-Step Setup'}{' '}
                · {userEmail || userName}
              </p>
              <h1
                id="onboarding-mcq-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]"
              >
                {isEditing
                  ? 'Edit Your Learning Preferences'
                  : isPartialResume
                  ? 'Finish Setting Up Your Plan'
                  : 'Tailor Your FLUENTIX Journey'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {isPartialResume
                  ? `Your previous preferences are safely saved. Answer the remaining ${stepCount} question${stepCount === 1 ? '' : 's'} to unlock your dashboard.`
                  : 'Answer 10 quick questions so we can tailor lessons, goals, daily XP, and study modes for you.'}
              </p>
            </div>
          </div>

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
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Progress Text, Bar, and Step Indicators */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1E1B4B]">
              <span data-testid="onboarding-progress-label">
                {isPartialResume ? (
                  <>
                    Remaining Question <span className="tabular-nums">{safeIndex + 1}</span> of{' '}
                    <span className="tabular-nums">{stepCount}</span>
                    <span className="ml-2 font-semibold text-[#2563EB]">
                      ({currentQuestion.category})
                    </span>
                  </>
                ) : (
                  <>
                    Question <span className="tabular-nums">{safeIndex + 1}</span> of{' '}
                    <span className="tabular-nums">{ONBOARDING_MCQS.length}</span>
                    <span className="ml-2 font-semibold text-[#2563EB]">
                      · {currentQuestion.category}
                    </span>
                  </>
                )}
              </span>

              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {overallAnsweredCount} / {ONBOARDING_MCQS.length} completed
              </span>
            </div>

            <div
              className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#1E1B4B] bg-[#FFFBF2]"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Onboarding question progress"
            >
              <div
                className="h-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div
              className={`grid gap-1.5 ${
                stepCount <= 5
                  ? 'grid-cols-5'
                  : 'grid-cols-5 sm:grid-cols-10'
              }`}
            >
              {questionsToAsk.map((q, idx) => {
                const answered = isMcqAnswered(q, answers[q.id], answers);
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleStepSelect(idx)}
                    aria-label={`Question ${idx + 1}: ${q.category}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`rounded-lg border-2 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                      isCurrent
                        ? 'border-[#1E1B4B] bg-[#2563EB] text-white shadow-[0_2px_0_#1E1B4B]'
                        : answered
                        ? 'border-[#1E1B4B] bg-[#D1FAE5] text-[#065F46] hover:bg-[#A7F3D0]'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-[#1E1B4B]'
                    }`}
                  >
                    {q.id.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single Active Question Card */}
          <div
            data-testid={`onboarding-question-${currentQuestion.id}`}
            className="space-y-4 rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-5 sm:p-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                  {currentQuestion.category}
                  {currentQuestion.multiSelect ? ' · Multiple choices allowed' : ' · Select one'}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#1E1B4B]">
                {questionHeading}
              </h2>
              {showTamil && (
                <p className="mt-1 text-sm text-slate-700 font-tamil">
                  {currentQuestion.questionTamil}
                </p>
              )}
            </div>

            {currentQuestion.id === 'q10' ? (
              <div
                role="group"
                aria-label={currentQuestion.questionEnglish}
                data-testid="mcq-avatar-selector"
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
              >
                {AVATAR_CHOICES.map((avatar) => {
                  const isSelected = currentValue === avatar.id;
                  return (
                    <div
                      key={avatar.id}
                      role="button"
                      tabIndex={0}
                      data-testid={`avatar-option-${avatar.id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectOption(avatar.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectOption(avatar.id);
                        }
                      }}
                      className={`cursor-pointer rounded-2xl border-2 p-4 transition-all focus-visible:outline-2 focus-visible:outline-blue-700 ${
                        isSelected
                          ? 'border-[#1E1B4B] bg-[#FEF3C7] shadow-[0_4px_0_#1E1B4B]'
                          : 'border-slate-300 bg-white hover:border-[#1E1B4B]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <MascotIllustration
                          variant={avatar.portraitVariant}
                          alt={avatar.name}
                          className="h-16 w-16 shrink-0 rounded-xl bg-white"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base sm:text-lg font-bold text-[#1E1B4B]">
                              {avatar.name}
                            </span>
                            {isSelected && (
                              <CheckCircle2
                                className="h-5 w-5 text-[#059669] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">
                            {avatar.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-[#CBD5E1] pt-2.5">
                        <span
                          className={`text-xs font-bold ${
                            isSelected ? 'text-[#065F46]' : 'text-slate-600'
                          }`}
                        >
                          {isSelected ? 'Selected Companion' : 'Tap to Choose'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) =>
                            handlePreviewAvatarVoice(
                              avatar.id,
                              avatar.name,
                              avatar.teacherCharacter,
                              avatar.teacherAge,
                              e,
                            )
                          }
                          className="cartoon-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hear Voice</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                role="group"
                aria-label={currentQuestion.questionEnglish}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {currentQuestion.options.map((option) => {
                  const isSelected = currentQuestion.multiSelect
                    ? Array.isArray(currentValue) &&
                      (currentValue.includes(option.value) ||
                        (currentQuestion.id === 'q9' &&
                          currentValue.includes('All of These') &&
                          option.value !== 'All of These'))
                    : currentValue === option.value;

                  const isExplicitlyChosen = currentQuestion.multiSelect
                    ? Array.isArray(currentValue) && currentValue.includes(option.value)
                    : currentValue === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      data-testid={`option-${currentQuestion.id}-${option.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')}`}
                      aria-pressed={isExplicitlyChosen}
                      onClick={() => handleSelectOption(option.value)}
                      className={`rounded-xl border-2 p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-blue-700 flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'border-[#1E1B4B] bg-[#FEF3C7] shadow-[0_3px_0_#1E1B4B]'
                          : 'border-slate-300 bg-white hover:border-[#1E1B4B] hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1E1B4B]">{option.label}</p>
                        {showTamil && option.tamilLabel && (
                          <p className="mt-0.5 text-xs text-slate-700 font-tamil">
                            {option.tamilLabel}
                          </p>
                        )}
                        {option.detail && (
                          <p className="mt-1 text-xs text-slate-600 leading-snug">
                            {option.detail}
                          </p>
                        )}
                      </div>

                      <span
                        className={`mt-0.5 shrink-0 ${
                          isSelected ? 'text-[#2563EB]' : 'text-slate-300'
                        }`}
                      >
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Conditional Follow-up Fields */}
            {currentQuestion.id === 'q1' && currentValue === 'Other' && (
              <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-4 space-y-2">
                <label
                  htmlFor="input-q1-other"
                  className="block text-xs font-bold text-[#1E1B4B]"
                >
                  Enter your native language <span className="text-red-600">*</span>
                </label>
                <input
                  id="input-q1-other"
                  data-testid="input-q1-other"
                  type="text"
                  value={typeof answers.q1Other === 'string' ? answers.q1Other : ''}
                  onChange={(e) => handleTextExtraChange('q1Other', e.target.value)}
                  placeholder="e.g., Marathi, Bengali, Gujarati"
                  className="w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3.5 py-2 text-sm font-semibold text-[#1E1B4B]"
                />
              </div>
            )}

            {currentQuestion.id === 'q2' &&
              Array.isArray(currentValue) &&
              currentValue.includes('other') && (
                <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-4 space-y-2">
                  <label
                    htmlFor="input-q2-other"
                    className="block text-xs font-bold text-[#1E1B4B]"
                  >
                    Specify the other language you want to learn <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="input-q2-other"
                    data-testid="input-q2-other"
                    type="text"
                    value={typeof answers.q2Other === 'string' ? answers.q2Other : ''}
                    onChange={(e) => handleTextExtraChange('q2Other', e.target.value)}
                    placeholder="e.g., Italian, Mandarin, Arabic"
                    className="w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3.5 py-2 text-sm font-semibold text-[#1E1B4B]"
                  />
                </div>
              )}

            {currentQuestion.id === 'q4' &&
              currentValue === 'Yes, I know one or more languages.' && (
                <div
                  data-testid="q4-languages-panel"
                  className="rounded-xl border-2 border-[#1E1B4B] bg-white p-4 space-y-3"
                >
                  <p className="text-xs font-bold text-[#1E1B4B]">
                    Select the foreign or additional languages you already know{' '}
                    <span className="text-red-600">*</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ALLOWED_KNOWN_LANGUAGES.map((lang) => {
                      const active =
                        Array.isArray(answers.q4Languages) &&
                        answers.q4Languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleKnownLanguageChip(lang)}
                          className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#1E1B4B] bg-[#D1FAE5] text-[#065F46]'
                              : 'border-slate-300 bg-[#FFFBF2] text-slate-700 hover:border-[#1E1B4B]'
                          }`}
                        >
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label
                      htmlFor="input-q4-other"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Or type additional languages (comma-separated)
                    </label>
                    <input
                      id="input-q4-other"
                      data-testid="input-q4-other"
                      type="text"
                      value={typeof answers.q4Other === 'string' ? answers.q4Other : ''}
                      onChange={(e) => handleTextExtraChange('q4Other', e.target.value)}
                      placeholder="e.g., Italian, Russian"
                      className="mt-1 w-full rounded-xl border-2 border-slate-300 bg-[#FFFBF2] px-3.5 py-2 text-sm font-semibold text-[#1E1B4B]"
                    />
                  </div>
                </div>
              )}

            {currentQuestion.id === 'q6' && currentValue === 'Other' && (
              <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-4 space-y-2">
                <label
                  htmlFor="input-q6-other"
                  className="block text-xs font-bold text-[#1E1B4B]"
                >
                  Specify your current education level <span className="text-red-600">*</span>
                </label>
                <input
                  id="input-q6-other"
                  data-testid="input-q6-other"
                  type="text"
                  value={typeof answers.q6Other === 'string' ? answers.q6Other : ''}
                  onChange={(e) => handleTextExtraChange('q6Other', e.target.value)}
                  placeholder="e.g., PhD Researcher, Self-Employed, Polytechnic"
                  className="w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3.5 py-2 text-sm font-semibold text-[#1E1B4B]"
                />
              </div>
            )}

            {currentQuestion.id === 'q7' &&
              typeof currentValue === 'string' &&
              currentValue !== 'Not Currently Studying' && (
                <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-4 space-y-2">
                  <label
                    htmlFor="input-q7-course"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#1E1B4B]"
                  >
                    <GraduationCap className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <span>
                      Specific Course or Degree Name (e.g., BE ECE, CSE, B.Tech, MBA)
                      {currentValue === 'Other' ? (
                        <span className="ml-1 text-red-600">*</span>
                      ) : (
                        <span className="ml-1 font-normal text-slate-500">(Optional)</span>
                      )}
                    </span>
                  </label>
                  <input
                    id="input-q7-course"
                    data-testid="input-q7-course"
                    type="text"
                    value={typeof answers.q7CourseName === 'string' ? answers.q7CourseName : ''}
                    onChange={(e) => handleTextExtraChange('q7CourseName', e.target.value)}
                    placeholder="e.g., BE ECE, B.Tech CSE, MBBS, MBA"
                    className="w-full rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] px-3.5 py-2 text-sm font-semibold text-[#1E1B4B]"
                  />
                </div>
              )}
          </div>

          {(validationError || saveError) && (
            <div
              role="alert"
              className="rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              {validationError || saveError}
            </div>
          )}

          {!canProceedCurrent && !validationError && (
            <p className="text-xs font-semibold text-amber-800">
              {getMissingAnswerMessage(currentQuestion, answers)}
            </p>
          )}

          {/* Back / Continue / Complete Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="onboarding-back-btn"
                disabled={safeIndex === 0}
                onClick={handleBack}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold disabled:opacity-45"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              {isEditing && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="cartoon-btn-secondary px-4 py-2.5 text-sm font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>

            {!isLastStep ? (
              <button
                type="button"
                data-testid="onboarding-continue-btn"
                disabled={!canProceedCurrent}
                onClick={handleContinue}
                className="cartoon-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-50"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                data-testid="onboarding-finish-btn"
                disabled={!canProceedCurrent || !allStepsCompleted || isSaving}
                className="cartoon-btn-mint inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isSaving
                    ? 'Saving Your Preferences...'
                    : isEditing
                    ? 'Save Updated Preferences'
                    : 'Finish & Build My Dashboard'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};
