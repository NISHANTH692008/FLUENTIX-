import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  Lock,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import type {
  CourseUnit,
  EncouragementMilestone,
  ExplanationLanguage,
  GermanLevel,
  LanguageCourse,
  LanguageProgress,
  Lesson,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
  TestHistoryRecord,
} from '../types/curriculum';
import {
  PASS_THRESHOLD,
  computeCourseSummary,
  getFlattenedLessons,
  getNextAvailableLesson,
  getPrerequisiteLesson,
  isLessonCompleted,
  isLessonUnlocked,
} from '../utils/progression';
import {
  TEACHER_PROFILES,
  formatTeacherBadge,
  speakOffline,
  type VoiceToneMode,
} from '../utils/audio';
import {
  EXPLANATION_LANGUAGE_OPTIONS,
  getLanguageDisplayLabel,
} from '../utils/multilingual';
import {
  type OnboardingAnswersMap,
  getAvatarMeta,
} from '../utils/onboardingMcqs';
import { buildPersonalisedDashboardPlan } from '../utils/personalization';
import { DailyStreakBar } from './DailyStreakBar';
import { MascotIllustration } from './MascotIllustration';
import { MascotCheerWidget } from './MascotCheerWidget';

interface DashboardViewProps {
  mode: 'dashboard' | 'curriculum' | 'progress';
  courses: LanguageCourse[];
  activeCourse: LanguageCourse;
  progress: LanguageProgress;
  showTamil: boolean;
  explanationLanguage: ExplanationLanguage;
  teacherCharacter: TeacherGender;
  teacherAge: TeacherAge;
  avatarId?: string;
  onboardingAnswers?: OnboardingAnswersMap;
  hasSelectedTeacher: boolean;
  playbackSpeed: PlaybackSpeedRate;
  speechRate: 'normal' | 'slow';
  voiceMode?: VoiceToneMode;
  userName?: string;
  learnerAge?: number;
  germanLevel: GermanLevel;
  collegeCourse?: string;
  knownLanguages?: string[];
  leaderboardRank: number | null;
  leaderboardTotalCount: number;
  totalXp: number;
  todayXp: number;
  todayDate: string;
  dailyGoalXp: number;
  streakDays: number;
  lastStudyDate?: string;
  reminderEnabled: boolean;
  reminderTime: string;
  lastMilestone?: EncouragementMilestone;
  testHistory: TestHistoryRecord[];
  onSelectLanguage: (languageId: string) => void;
  onUpdateTeachingPreferences: (updates: {
    fullName?: string;
    learnerAge?: number;
    germanLevel?: GermanLevel;
    teacherCharacter?: TeacherGender;
    teacherAge?: TeacherAge;
    explanationLanguage?: ExplanationLanguage;
    playbackSpeed?: PlaybackSpeedRate;
    hasSelectedTeacher?: boolean;
  }) => void;
  onOpenSettings: () => void;
  onStartLesson: (lessonId: string) => void;
  onOpenFlashcards: () => void;
  onOpenSolitaire?: () => void;
  onOpenLeaderboard?: () => void;
  onResetCourseProgress: () => void;
  onUpdateReminder: (updates: {
    reminderEnabled?: boolean;
    reminderTime?: string;
    dailyGoalXp?: number;
  }) => void;
  onDismissMilestone: () => void;
  onChangeCourses: () => void;
}

const LESSON_TYPE_LABEL: Record<Lesson['type'], string> = {
  alphabet: 'Alphabet & 10 Words',
  vocabulary: 'Vocabulary & Flashcards',
  grammar: 'Grammar Lesson',
  sentence_formation: 'Sentence Formation',
  topic_exam: 'Level Mastery Exam',
};

const STAGE_TINTS: Record<number, string> = {
  1: 'bg-[#EFF6FF]',
  2: 'bg-[#FEF9C3]',
  3: 'bg-[#ECFDF5]',
  4: 'bg-[#FCE7F3]',
};

const LEARNING_FLOW_STEPS = [
  '1. Select Teacher & Age',
  '2. Choose Language',
  '3. Alphabets A–G',
  '4. 10 Words / Letter',
  '5. Listen Audio',
  '6. Speaking Practice',
  '7. Everyday Sentences',
  '8. 20-MCQ Test',
  '9. Pass 90% (18/20)',
  '10. Unlock Next Letter',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  mode,
  courses,
  activeCourse,
  progress,
  showTamil,
  explanationLanguage,
  teacherCharacter,
  teacherAge,
  avatarId,
  onboardingAnswers,
  hasSelectedTeacher,
  playbackSpeed,
  voiceMode = 'decent_teacher',
  userName = 'Learner',
  learnerAge,
  germanLevel,
  collegeCourse,
  knownLanguages,
  leaderboardRank,
  leaderboardTotalCount,
  totalXp,
  todayXp,
  todayDate,
  dailyGoalXp,
  streakDays,
  lastStudyDate,
  reminderEnabled,
  reminderTime,
  lastMilestone,
  testHistory,
  onSelectLanguage,
  onUpdateTeachingPreferences,
  onOpenSettings,
  onStartLesson,
  onOpenFlashcards,
  onOpenSolitaire,
  onOpenLeaderboard,
  onResetCourseProgress,
  onUpdateReminder,
  onDismissMilestone,
  onChangeCourses,
}) => {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const summary = computeCourseSummary(activeCourse, progress);
  const nextLesson = getNextAvailableLesson(activeCourse, progress);
  const allLessons = getFlattenedLessons(activeCourse);
  const activeTeacher = TEACHER_PROFILES[teacherCharacter];
  const chosenAvatar = getAvatarMeta(avatarId, teacherCharacter, teacherAge);
  const plan = buildPersonalisedDashboardPlan({
    course: activeCourse,
    progress,
    onboardingAnswers,
    germanLevel,
    knownLanguages,
    collegeCourse,
    dailyGoalXp,
  });

  const handleLessonClick = (lesson: Lesson, unlocked: boolean) => {
    if (unlocked) {
      setLockedNotice(null);
      onStartLesson(lesson.id);
      return;
    }
    const prereq = getPrerequisiteLesson(activeCourse, lesson.id);
    setLockedNotice(
      prereq
        ? `Complete "${prereq.title}" with at least ${PASS_THRESHOLD}% to unlock "${lesson.title}".`
        : `Complete the previous lesson with at least ${PASS_THRESHOLD}% to unlock "${lesson.title}".`,
    );
  };

  const handleSampleTeacher = (
    gender: TeacherGender,
    age: TeacherAge,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();
    const greeting =
      gender === 'male'
        ? `Hello! I am Lukas (${age} years). Let us learn ${activeCourse.name} cleanly together.`
        : `Hello! I am Clara (${age} years). Let us practice ${activeCourse.name} together, you are doing great!`;
    speakOffline({
      text: greeting,
      lang: activeCourse.speechLang,
      characterId: `${gender}_${age}`,
      teacherGender: gender,
      teacherAge: age,
      playbackSpeed,
    });
  };

  const courseTestHistory = testHistory.filter((rec) => rec.languageId === activeCourse.id);

  return (
    <div className="space-y-8">
      <DailyStreakBar
        totalXp={totalXp}
        todayXp={todayXp}
        todayDate={todayDate}
        dailyGoalXp={dailyGoalXp}
        streakDays={streakDays}
        lastStudyDate={lastStudyDate}
        reminderEnabled={reminderEnabled}
        reminderTime={reminderTime}
        showTamil={showTamil}
        lastMilestone={lastMilestone}
        onPracticeNow={nextLesson ? () => onStartLesson(nextLesson.id) : undefined}
        onUpdateReminder={onUpdateReminder}
        onDismissMilestone={onDismissMilestone}
      />

      {/* Learner Profile & Personalised Learning Overview Card */}
      {mode === 'dashboard' && (
        <section
          aria-label="Learner Profile and Personalised Study Plan"
          data-testid="learner-summary-section"
          className="cartoon-card p-6 space-y-5 bg-[#FFFBF2]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <MascotIllustration
                variant={chosenAvatar.portraitVariant}
                alt={chosenAvatar.name}
                className="h-14 w-14 shrink-0 rounded-2xl bg-[#FEF3C7]"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Personalised Plan · {plan.proficiencyLabel} · {plan.difficultyTrackTitle}
                </p>
                <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#1E1B4B]">
                  Welcome back, {userName}
                  {typeof learnerAge === 'number' ? ` (Age ${learnerAge})` : ''}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {leaderboardRank
                      ? `Rank #${leaderboardRank} of ${leaderboardTotalCount}`
                      : 'View Leaderboard'}
                  </span>
                </button>
              )}
              <button
                type="button"
                data-testid="dashboard-edit-preferences-btn"
                onClick={onChangeCourses}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Preferences</span>
              </button>
            </div>
          </div>

          {/* 10-Question Personalised Profile Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-3">
              <p className="text-[11px] font-bold text-slate-500">Target Language(s)</p>
              <p className="mt-0.5 font-display text-sm font-bold text-[#1E1B4B]">
                {plan.targetLanguagesLabel}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-3">
              <p className="text-[11px] font-bold text-slate-500">Native / Guide</p>
              <p className="mt-0.5 font-display text-sm font-bold text-[#2563EB]">
                {plan.nativeLanguageLabel} · {getLanguageDisplayLabel(explanationLanguage)}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF9C3] p-3">
              <p className="text-[11px] font-bold text-slate-600">Current Level</p>
              <p className="mt-0.5 font-display text-sm font-bold text-[#1E1B4B]">
                {plan.proficiencyLabel}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#ECFDF5] p-3">
              <p className="text-[11px] font-bold text-slate-600">Daily Goal ({plan.dailyTimeLabel})</p>
              <p
                data-testid="summary-daily-goal"
                className="mt-0.5 font-display text-sm font-bold text-[#065F46] tabular-nums"
              >
                {dailyGoalXp} XP / day
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-3">
              <p className="text-[11px] font-bold text-slate-600">Education &amp; Track</p>
              <p className="mt-0.5 font-display text-xs font-bold text-[#1E1B4B]">
                {plan.educationSummary}
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#FCE7F3] p-3">
              <p className="text-[11px] font-bold text-slate-600">Avatar &amp; Words</p>
              <p
                data-testid="summary-words-learned"
                className="mt-0.5 font-display text-xs font-bold text-[#1E1B4B] tabular-nums"
              >
                {chosenAvatar.name} · {summary.wordsLearned} words
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white px-4 py-2.5 text-xs text-slate-700">
            <span>
              <strong className="text-[#1E1B4B]">Learning Purpose:</strong>{' '}
              {plan.goalsSummary.join(', ')} ·{' '}
              <strong className="text-[#1E1B4B]">Known Foreign Languages:</strong>{' '}
              {plan.knownLanguagesSummary}
            </span>
            <span className="font-semibold text-[#065F46]">{plan.difficultyTrackDescription}</span>
          </div>

          {plan.nonCatalogTargetLanguages.length > 0 && (
            <div className="rounded-xl border-2 border-[#2563EB] bg-[#EFF6FF] px-4 py-3 text-xs font-medium text-[#1E1B4B]">
              <strong>Saved Language Goal:</strong> {plan.nonCatalogTargetLanguages.join(', ')} — your goal and proficiency are saved on your profile! Interactive full-course studios below currently power{' '}
              <strong>{activeCourse.name}</strong> while your cross-language goal stays synced.
            </div>
          )}

          {/* Personalised Recommendations & Preferred Study Modules */}
          <div
            data-testid="personalised-recommendations-section"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1"
          >
            {/* Recommended Lessons by Q5 Purpose + Q3 Level */}
            <div className="rounded-2xl border-2 border-[#1E1B4B] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#1E1B4B]">
                  <Compass className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <span>Recommended {activeCourse.name} Lessons for You</span>
                </h3>
                <span className="text-[11px] font-bold text-[#2563EB]">
                  Goal &amp; Level Matched
                </span>
              </div>
              <div className="space-y-2.5">
                {plan.recommendedLessons.map((rec) => (
                  <div
                    key={rec.lesson.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-[#FFFBF2] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span className="rounded-md bg-[#DBEAFE] px-1.5 py-0.5 text-[#1E40AF]">
                          {rec.difficultyLabel}
                        </span>
                        <span className="text-slate-600">Stage {rec.unitStageNumber}</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-[#1E1B4B]">{rec.lesson.title}</p>
                      <p className="text-xs text-slate-600">{rec.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLessonClick(rec.lesson, rec.unlocked)}
                      className={`shrink-0 px-3 py-1.5 text-xs font-bold ${
                        rec.unlocked ? 'cartoon-btn-primary' : 'cartoon-btn-secondary'
                      }`}
                    >
                      {rec.unlocked ? 'Open Lesson' : 'Locked'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Preferred Practice Modes from Q9 */}
            <div className="rounded-2xl border-2 border-[#1E1B4B] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#1E1B4B]">
                  <Sparkles className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                  <span>Your Preferred Learning Modules</span>
                </h3>
                <span className="text-[11px] font-bold text-[#065F46]">
                  {plan.preferredMethodLabels.length} Selected
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {plan.studyModules.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    data-testid={`preferred-module-${mod.id}`}
                    onClick={() => {
                      if (mod.actionType === 'flashcards') {
                        onOpenFlashcards();
                      } else if (mod.actionType === 'solitaire' && onOpenSolitaire) {
                        onOpenSolitaire();
                      } else if (mod.lessonId) {
                        onStartLesson(mod.lessonId);
                      } else if (nextLesson) {
                        onStartLesson(nextLesson.id);
                      }
                    }}
                    className="rounded-xl border-2 border-[#1E1B4B] bg-[#ECFDF5]/60 p-3 text-left transition-all hover:bg-[#D1FAE5]"
                  >
                    <p className="text-xs font-bold text-[#1E1B4B]">{mod.title}</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-700">
                      {mod.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Character-Based Cartoon Teacher & Explanation Language Selection */}
      {mode === 'dashboard' && (
        <section
          aria-label="Choose Your Cartoon Teacher and Teaching Language"
          data-testid="teacher-selector-section"
          className="cartoon-card p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Step 1 &amp; 2 · Choose Your Cartoon Teacher, Age &amp; Language
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#1E1B4B]">
                Select Teacher Character &amp; Voice
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose Herr Lukas or Frau Clara (25 or 35 years) and your preferred explanation language.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Speed ({playbackSpeed}x) &amp; Profile Settings</span>
            </button>
          </div>

          {/* All 6 Explanation Languages */}
          <div
            role="group"
            aria-label="Explanation Language"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-1.5"
          >
            {EXPLANATION_LANGUAGE_OPTIONS.map((opt) => {
              const active = explanationLanguage === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`dash-expl-lang-${opt.id}`}
                  onClick={() =>
                    onUpdateTeachingPreferences({ explanationLanguage: opt.id })
                  }
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                      : 'text-slate-600 hover:text-[#1E1B4B]'
                  }`}
                >
                  {opt.label} ({opt.nativeLabel})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['male', 'female'] as TeacherGender[]).map((gender) => {
              const profile = TEACHER_PROFILES[gender];
              const isSelected = teacherCharacter === gender;
              return (
                <div
                  key={gender}
                  className={`rounded-2xl border-2 p-4 transition-all space-y-3 ${
                    isSelected
                      ? 'border-[#1E1B4B] bg-[#FEF3C7] shadow-[0_4px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white hover:border-[#1E1B4B]'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <MascotIllustration
                      variant={profile.portraitVariant}
                      alt={profile.name}
                      className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-2xl bg-[#FFFBF2]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#1E1B4B]">
                          {profile.name}
                        </h3>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#059669] bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-bold text-[#065F46]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Active ({teacherAge} yrs)
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#2563EB]">{profile.voiceLabel}</p>
                      <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                        {profile.styleEnglish}
                      </p>
                      {showTamil && (
                        <p className="mt-0.5 text-xs text-[#1E1B4B] font-tamil">
                          {profile.styleTamil}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Dynamic Teacher Age choices when this character is selected */}
                  {isSelected && (
                    <div className="rounded-xl border border-[#1E1B4B]/40 bg-white/80 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#1E1B4B]">
                        Teacher Age:
                      </span>
                      <div className="flex items-center gap-2">
                        {profile.ageOptions.map((opt) => {
                          const ageActive = teacherAge === opt.age;
                          return (
                            <button
                              key={opt.age}
                              type="button"
                              data-testid={`dash-teacher-age-${opt.age}`}
                              aria-pressed={ageActive}
                              onClick={() =>
                                onUpdateTeachingPreferences({
                                  teacherCharacter: gender,
                                  teacherAge: opt.age,
                                  hasSelectedTeacher: true,
                                })
                              }
                              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                                ageActive
                                  ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B]'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#CBD5E1] pt-2.5">
                    <button
                      type="button"
                      data-testid={`dash-teacher-${gender}`}
                      aria-pressed={isSelected}
                      onClick={() =>
                        onUpdateTeachingPreferences({
                          teacherCharacter: gender,
                          hasSelectedTeacher: true,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold shrink-0 ${
                        isSelected ? 'cartoon-btn-mint' : 'cartoon-btn-primary'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isSelected ? `Selected: ${profile.name}` : `Choose ${profile.name}`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleSampleTeacher(gender, teacherAge, e)}
                      className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hear Voice</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {!hasSelectedTeacher && (
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Tip: Tap either Herr Lukas (Male Voice) or Frau Clara (Female Voice) and pick 25 or 35 years before starting Lesson 1!
            </p>
          )}
        </section>
      )}

      {/* Teacher Cheer Banner */}
      {mode === 'dashboard' && (
        <MascotCheerWidget
          userName={userName}
          streakDays={streakDays}
          todayXp={todayXp}
          dailyGoalXp={dailyGoalXp}
          totalXp={totalXp}
          completedLessonsCount={summary.completedLessons}
          teacherGender={teacherCharacter}
          teacherAge={teacherAge}
          avatarId={avatarId}
          playbackSpeed={playbackSpeed}
          explanationLanguage={explanationLanguage}
          voiceMode={voiceMode}
          showTamil={showTamil}
          onOpenSolitaire={onOpenSolitaire}
          onOpenLeaderboard={onOpenLeaderboard}
        />
      )}

      {/* Language Selector & Study Preferences */}
      <section aria-label="Language Course Selection" className="cartoon-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-5">
          <div className="flex items-start gap-4 min-w-0">
            <MascotIllustration
              variant={activeTeacher.portraitVariant}
              alt={activeTeacher.name}
              className="hidden sm:block h-16 w-16 shrink-0 rounded-2xl bg-[#FEF3C7]"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#2563EB]">
                {formatTeacherBadge(teacherCharacter, teacherAge)} ({activeTeacher.voiceLabel}) ·{' '}
                {getLanguageDisplayLabel(explanationLanguage)}
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold text-[#1E1B4B]">
                {mode === 'progress'
                  ? `${activeCourse.name} Mastery Report`
                  : mode === 'curriculum'
                  ? `${activeCourse.name} Structured Curriculum`
                  : `Learn ${activeCourse.name} Step by Step`}
              </h1>
              {courses.length === 1 && (
                <p className="mt-1 text-sm font-medium text-slate-700">
                  {activeCourse.nativeName} · {activeCourse.scriptLabel}
                  {showTamil && (
                    <>
                      {' '}
                      · <span className="font-tamil">{activeCourse.tamilName}</span>
                    </>
                  )}
                </p>
              )}
              {(collegeCourse || (knownLanguages && knownLanguages.length > 0)) && (
                <p className="mt-1.5 text-xs font-medium text-slate-500">
                  {collegeCourse ? `Track: ${collegeCourse}` : ''}
                  {collegeCourse && knownLanguages && knownLanguages.length > 0 ? ' · ' : ''}
                  {knownLanguages && knownLanguages.length > 0
                    ? `Known Languages: ${knownLanguages.join(', ')}`
                    : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onChangeCourses}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Preferences</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-xl border-2 border-[#1E1B4B] bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#1E1B4B] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
            >
              Teacher &amp; Language Settings
            </button>
          </div>
        </div>

        {/* Language Tabs (only rendered when learner selected 2+ courses) */}
        {courses.length > 1 && (
          <div
            className={`mt-5 grid grid-cols-1 gap-3 ${
              courses.length === 2
                ? 'sm:grid-cols-2'
                : courses.length === 3
                ? 'sm:grid-cols-3'
                : 'sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {courses.map((course) => {
              const isSelected = course.id === activeCourse.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => {
                    setLockedNotice(null);
                    onSelectLanguage(course.id);
                  }}
                  aria-pressed={isSelected}
                  className={`rounded-2xl border-2 p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-blue-700 ${
                    isSelected
                      ? 'border-[#1E1B4B] bg-[#FEF3C7] shadow-[0_3px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white hover:border-[#1E1B4B] hover:bg-[#FFFBF2]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-bold text-[#1E1B4B]">
                      {course.name}
                    </span>
                    <span className="text-sm font-semibold text-slate-600">{course.nativeName}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {course.scriptLabel} · <span className="font-tamil">{course.tamilName}</span>
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* 4-column KPI strip */}
        <div
          className={`mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 ${
            courses.length > 1 ? 'border-t-2 border-dashed border-[#CBD5E1] pt-5' : ''
          }`}
        >
          <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-3.5">
            <p className="text-xs font-semibold text-slate-600">Lessons Completed</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {summary.completedLessons} / {summary.totalLessons}
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF9C3] p-3.5">
            <p className="text-xs font-semibold text-slate-600">Course Mastery</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {summary.completionPercent}%
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#ECFDF5] p-3.5">
            <p className="text-xs font-semibold text-slate-600">Average Test Score</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {summary.averageBestScore > 0 ? `${summary.averageBestScore}%` : '—'}
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#1E1B4B] bg-[#FCE7F3] p-3.5">
            <p className="text-xs font-semibold text-slate-600">Mastered Flashcards</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {summary.masteredFlashcards}
            </p>
          </div>
        </div>
      </section>

      {/* 10-Step Interactive Learning Flow Strip */}
      {mode === 'dashboard' && (
        <section aria-label="10-Step Learning Path" className="cartoon-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
              Interactive 10-Step Learning Journey
            </h2>
            <span className="text-xs font-bold text-[#065F46]">
              90% (18/20) Required to Unlock Next Lesson
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LEARNING_FLOW_STEPS.map((stepLabel, idx) => {
              const done =
                (idx === 0 && hasSelectedTeacher) ||
                (idx === 1 && Boolean(explanationLanguage)) ||
                (idx >= 2 && idx <= 8 && summary.completedLessons >= 1) ||
                (idx === 9 && summary.completedLessons >= 2);
              return (
                <div
                  key={stepLabel}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    done
                      ? 'border-[#059669] bg-[#D1FAE5] text-[#065F46]'
                      : 'border-slate-300 bg-[#FFFBF2] text-slate-700'
                  }`}
                >
                  {stepLabel}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Hero Next Lesson Focal Card (on dashboard) */}
      {mode === 'dashboard' && nextLesson && (
        <section
          aria-label="Recommended Next Lesson"
          className="cartoon-card-soft bg-[#FEF3C7] p-6"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-[#1E1B4B]">
                Up Next · {LESSON_TYPE_LABEL[nextLesson.type]} ·{' '}
                <span className="tabular-nums">{nextLesson.estimatedMinutes} min</span> ·{' '}
                <span className="tabular-nums">{nextLesson.quiz.length} MCQs ({nextLesson.passScore}% pass)</span>
              </p>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
                {nextLesson.title}
              </h2>
              {showTamil && (
                <p className="mt-1 text-sm font-semibold text-slate-800 font-tamil">
                  {nextLesson.tamilTitle}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {nextLesson.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {onOpenSolitaire && (
                <button
                  type="button"
                  onClick={onOpenSolitaire}
                  className="cartoon-btn-mint inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Alphabet Solitaire</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenFlashcards}
                className="cartoon-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>Practice Flashcards</span>
              </button>

              <button
                type="button"
                data-testid="hero-start-lesson-btn"
                onClick={() => onStartLesson(nextLesson.id)}
                className="cartoon-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>
                  {summary.completedLessons === 0 ? 'Start First Lesson' : 'Continue Lesson'}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Progress Detail Table View */}
      {mode === 'progress' && (
        <div className="space-y-6">
          <section aria-label="Assessment Score History" className="cartoon-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1E1B4B]">
                  Lesson &amp; Exam Results
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Each user&apos;s scores and 20-MCQ test history are stored independently in your account.
                </p>
              </div>
              <button
                type="button"
                onClick={onResetCourseProgress}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset {activeCourse.name} Progress</span>
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1E1B4B] text-xs font-bold text-[#1E1B4B]">
                    <th className="py-2.5 pr-4">Lesson</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4 text-right">Attempts</th>
                    <th className="py-2.5 text-right">Best Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {allLessons.map((lesson) => {
                    const rec = progress.lessons[lesson.id];
                    const completed = isLessonCompleted(progress, lesson.id);
                    const unlocked = isLessonUnlocked(activeCourse, progress, lesson.id);
                    return (
                      <tr key={lesson.id} className="hover:bg-[#FFFBF2]">
                        <td className="py-3 pr-4 font-semibold text-[#1E1B4B]">{lesson.title}</td>
                        <td className="py-3 pr-4 text-slate-600">
                          {LESSON_TYPE_LABEL[lesson.type]}
                        </td>
                        <td className="py-3 pr-4">
                          {completed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#065F46]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>PASS</span>
                            </span>
                          ) : unlocked ? (
                            <span className="text-xs font-bold text-[#2563EB]">Unlocked</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Locked</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-slate-600">
                          {rec?.attempts ?? 0}
                        </td>
                        <td className="py-3 text-right font-bold tabular-nums text-[#1E1B4B]">
                          {rec && rec.attempts > 0 ? `${rec.bestScore}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-label="Recent Test Attempts" className="cartoon-card p-6">
            <h2 className="font-display text-xl font-bold text-[#1E1B4B]">
              Saved Test History ({activeCourse.name})
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Detailed log of your submitted MCQ attempts (Pass requirement: 90% / 18 of 20 marks).
            </p>
            {courseTestHistory.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                No tests submitted yet for {activeCourse.name}. Complete any lesson quiz to record your attempt!
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#1E1B4B] text-xs font-bold text-[#1E1B4B]">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Lesson / Exam</th>
                      <th className="py-2 pr-4 text-right">Marks</th>
                      <th className="py-2 pr-4 text-right">Percentage</th>
                      <th className="py-2 text-right">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {courseTestHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FFFBF2]">
                        <td className="py-2.5 pr-4 text-xs text-slate-600 whitespace-nowrap">
                          {new Date(item.submittedAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-[#1E1B4B]">
                          {item.lessonTitle}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-bold tabular-nums text-[#1E1B4B]">
                          {item.scoreMarks} / {item.totalMarks}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-bold tabular-nums text-[#1E1B4B]">
                          {item.scorePercent}%
                        </td>
                        <td className="py-2.5 text-right">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                              item.passed
                                ? 'bg-[#D1FAE5] text-[#065F46]'
                                : 'bg-[#FFE4E6] text-[#9F1239]'
                            }`}
                          >
                            {item.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Structured 4-Stage Learning Path */}
      {mode !== 'progress' && (
        <section aria-label="Structured Learning Path" className="space-y-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
              Structured Learning Path
            </h2>
            <p className="mt-1 text-sm text-slate-700">{activeCourse.overviewEnglish}</p>
            {showTamil && (
              <p className="mt-1 text-sm text-slate-700 font-tamil">
                {activeCourse.overviewTamil}
              </p>
            )}
          </div>

          {lockedNotice && (
            <div
              role="alert"
              className="cartoon-card-soft bg-[#FEF3C7] px-4 py-3 text-sm font-semibold text-[#1E1B4B]"
            >
              {lockedNotice}
            </div>
          )}

          <div className="space-y-6">
            {activeCourse.units.map((unit: CourseUnit) => {
              const stageCompleted =
                unit.lessons.length > 0 &&
                unit.lessons.every((l) => isLessonCompleted(progress, l.id));
              const stageBg = STAGE_TINTS[unit.stageNumber] ?? 'bg-white';

              return (
                <div key={unit.id} className="cartoon-card overflow-hidden">
                  <div className={`${stageBg} border-b-2 border-[#1E1B4B] p-6`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#2563EB]">
                          Stage <span className="tabular-nums">{unit.stageNumber}</span>
                          {showTamil ? ` · ${unit.tamilStageName}` : ''}
                        </p>
                        <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#1E1B4B]">
                          {unit.stageName}
                        </h3>
                        <p className="mt-1 text-sm text-slate-700">{unit.description}</p>
                      </div>

                      {stageCompleted ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46] whitespace-nowrap">
                          <Trophy className="h-4 w-4" aria-hidden="true" />
                          <span>Level Mastered</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                          Ends with <span className="tabular-nums">{PASS_THRESHOLD}%</span> Level Exam
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="divide-y-2 divide-dashed divide-slate-200 px-6">
                    {unit.lessons.map((lesson) => {
                      const completed = isLessonCompleted(progress, lesson.id);
                      const unlocked = isLessonUnlocked(activeCourse, progress, lesson.id);
                      const rec = progress.lessons[lesson.id];

                      return (
                        <div
                          key={lesson.id}
                          data-testid={`lesson-row-${lesson.id}`}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            {(() => {
                              const diffInfo = plan.lessonDifficultyBadge(lesson, unit.stageNumber);
                              return (
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                  <span className="font-semibold text-[#1E1B4B]">
                                    {LESSON_TYPE_LABEL[lesson.type]}
                                  </span>
                                  <span className="rounded-md bg-[#EEF2FF] px-1.5 py-0.5 text-[11px] font-bold text-[#3730A3]">
                                    {diffInfo.badge}
                                  </span>
                                  {diffInfo.matchesUserLevel && (
                                    <span className="rounded-md bg-[#D1FAE5] px-1.5 py-0.5 text-[11px] font-bold text-[#065F46]">
                                      Matches Your Level
                                    </span>
                                  )}
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{lesson.estimatedMinutes} min</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{lesson.quiz.length} MCQs</span>
                                  {rec && rec.attempts > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-bold text-[#065F46] tabular-nums">
                                        Best score: {rec.bestScore}%
                                      </span>
                                    </>
                                  )}
                                </div>
                              );
                            })()}

                            <h4 className="mt-1 font-display text-lg font-bold text-[#1E1B4B]">
                              {lesson.title}
                              {showTamil && (
                                <span className="ml-2 font-sans text-sm font-normal text-slate-600 font-tamil">
                                  ({lesson.tamilTitle})
                                </span>
                              )}
                            </h4>
                            <p className="mt-0.5 text-sm text-slate-600">{lesson.subtitle}</p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {completed ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#065F46] whitespace-nowrap">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                <span>Passed</span>
                              </span>
                            ) : !unlocked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap">
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Locked ({PASS_THRESHOLD}% prev)</span>
                              </span>
                            ) : null}

                            <button
                              type="button"
                              data-testid={`lesson-action-${lesson.id}`}
                              onClick={() => handleLessonClick(lesson, unlocked)}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                                unlocked
                                  ? completed
                                    ? 'cartoon-btn-secondary'
                                    : 'cartoon-btn-primary'
                                  : 'rounded-xl border-2 border-slate-300 bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {unlocked ? (
                                <>
                                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{completed ? 'Review' : 'Start Lesson'}</span>
                                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Unlock Info</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
