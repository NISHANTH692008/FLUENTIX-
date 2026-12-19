import type {
  AppProgressState,
  EncouragementMilestone,
  ExplanationLanguage,
  GermanLevel,
  LanguageCourse,
  LanguageProgress,
  Lesson,
  PlaybackSpeedRate,
  QuizEvaluationResult,
  QuizQuestion,
  QuizSubmissionItem,
  TeacherAge,
  TeacherGender,
  TestHistoryRecord,
} from '../types/curriculum';
import { isValidExplanationLanguage } from './multilingual';

export const PASS_THRESHOLD = 90;
export const STANDARD_TEST_QUESTION_COUNT = 20;
export const DEFAULT_DAILY_GOAL_XP = 50;
export const STORAGE_KEY = 'verba_academy_offline_progress_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() - 1);
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialProgressState(
  defaultLanguageId = 'spanish',
  todayDate = getLocalDateKey(),
): AppProgressState {
  return {
    activeLanguageId: defaultLanguageId,
    hasSelectedCourses: false,
    selectedLanguageIds: [],
    germanLevel: 'Complete Beginner',
    showTamilExplanations: true,
    explanationLanguage: 'bilingual',
    teacherCharacter: 'male',
    teacherAge: 25,
    hasSelectedTeacher: false,
    playbackSpeed: 1,
    speechRate: 'normal',
    voiceMode: 'decent_teacher',
    totalXp: 0,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    todayXp: 0,
    todayDate,
    streakDays: 0,
    studiedDates: [],
    reminderEnabled: true,
    reminderTime: '19:00',
    testHistory: [],
    languages: {},
  };
}

export function computeTodayXp(
  state: Pick<AppProgressState, 'todayXp' | 'todayDate'>,
  todayKey = getLocalDateKey(),
): number {
  return state.todayDate === todayKey ? state.todayXp : 0;
}

export function computeEffectiveStreak(
  state: Pick<AppProgressState, 'streakDays' | 'lastStudyDate'>,
  todayKey = getLocalDateKey(),
): number {
  if (!state.lastStudyDate) {
    return 0;
  }
  const yesterdayKey = getPreviousDateKey(todayKey);
  if (state.lastStudyDate === todayKey || state.lastStudyDate === yesterdayKey) {
    return state.streakDays;
  }
  return 0;
}

export function applyDailyStudyXp(
  state: AppProgressState,
  xpEarned: number,
  dateKey = getLocalDateKey(),
): AppProgressState {
  const currentTodayXp = computeTodayXp(state, dateKey);
  if (xpEarned <= 0) {
    return {
      ...state,
      todayDate: dateKey,
      todayXp: currentTodayXp,
    };
  }

  const yesterdayKey = getPreviousDateKey(dateKey);
  let nextStreak = 1;
  if (state.lastStudyDate === dateKey) {
    nextStreak = Math.max(1, state.streakDays);
  } else if (state.lastStudyDate === yesterdayKey) {
    nextStreak = state.streakDays + 1;
  }

  const nextDates = state.studiedDates.includes(dateKey)
    ? state.studiedDates
    : [...state.studiedDates, dateKey].slice(-30);

  return {
    ...state,
    totalXp: state.totalXp + xpEarned,
    todayXp: currentTodayXp + xpEarned,
    todayDate: dateKey,
    streakDays: nextStreak,
    lastStudyDate: dateKey,
    studiedDates: nextDates,
  };
}

export function calculateXpReward(
  lessonType: Lesson['type'],
  scorePercent: number,
  passed: boolean,
): number {
  if (!passed) {
    return 0;
  }
  const baseXp = lessonType === 'topic_exam' ? 50 : 25;
  const perfectBonus = scorePercent === 100 ? 10 : 0;
  return baseXp + perfectBonus;
}

export interface EncouragementCopy {
  headlineEnglish: string;
  headlineTamil: string;
  messageEnglish: string;
  messageTamil: string;
}

export function getEncouragementFeedback(params: {
  passed: boolean;
  scorePercent: number;
  passThreshold?: number;
  isLevelComplete?: boolean;
  stageName?: string;
  streakDays?: number;
}): EncouragementCopy {
  const {
    passed,
    scorePercent,
    passThreshold = PASS_THRESHOLD,
    isLevelComplete = false,
    stageName,
    streakDays = 1,
  } = params;

  if (passed && isLevelComplete) {
    if (scorePercent === 100) {
      return {
        headlineEnglish: `PASS! Level Mastered with 100%`,
        headlineTamil: `தேர்ச்சி! 100% மதிப்பெண்ணுடன் நிலை தேர்ச்சி`,
        messageEnglish: `Phenomenal work! You aced ${stageName ?? 'this level'} above ${passThreshold}% and unlocked the next stage. Keep your ${streakDays}-day streak shining!`,
        messageTamil: `அருமை! ${passThreshold}% மேல் மதிப்பெண் பெற்று இந்த நிலையை முழுமையாக வென்றுவிட்டீர்கள். உங்கள் ${streakDays}-நாள் தொடர்ச்சி தொடர்கிறது!`,
      };
    }
    return {
      headlineEnglish: `PASS! Level Complete — Next Stage Unlocked`,
      headlineTamil: `தேர்ச்சி! நிலை முடிந்தது — அடுத்த நிலை திறக்கப்பட்டது`,
      messageEnglish: `Fantastic achievement! You cleared ${stageName ?? 'this level'} with ${scorePercent}% (above ${passThreshold}%) and kept your ${streakDays}-day streak going.`,
      messageTamil: `சிறப்பு! ${scorePercent}% மதிப்பெண்ணுடன் இந்த நிலையை வெற்றிகரமாக முடித்து அடுத்த நிலையைத் திறந்துவிட்டீர்கள்!`,
    };
  }

  if (passed) {
    if (scorePercent === 100) {
      return {
        headlineEnglish: `PASS! Perfect 100% — Next Lesson Unlocked`,
        headlineTamil: `தேர்ச்சி! சிறப்பு 100% — அடுத்த பாடம் திறக்கப்பட்டது`,
        messageEnglish: `Spot-on accuracy! You mastered every question and kept your ${streakDays}-day learning streak strong.`,
        messageTamil: `அனைத்து கேள்விகளுக்கும் சரியான விடை! உங்கள் ${streakDays}-நாள் கற்றல் தொடர்ச்சி வலுப்பெற்றது.`,
      };
    }
    return {
      headlineEnglish: `PASS! Great Job with ${scorePercent}%`,
      headlineTamil: `தேர்ச்சி! ${scorePercent}% மதிப்பெண்ணுடன் வெற்றி`,
      messageEnglish: `Well done passing the ${passThreshold}%+ mastery check! The next lesson is now unlocked.`,
      messageTamil: `${passThreshold}%+ தேர்ச்சி எல்லையைத் தாண்டிவிட்டீர்கள்! அடுத்த பாடம் இப்போது திறக்கப்பட்டுள்ளது.`,
    };
  }

  if (scorePercent >= 70) {
    return {
      headlineEnglish: `FAIL — Almost There! Aim for ${passThreshold}%+`,
      headlineTamil: `தோல்வி — மிக அருகில்! ${passThreshold}%+ இலக்கை எட்டுங்கள்`,
      messageEnglish: `You scored ${scorePercent}% — very close! Review the correct answers and teacher explanations below, then retake the test to unlock the next lesson.`,
      messageTamil: `நீங்கள் ${scorePercent}% பெற்றுள்ளீர்கள் — இன்னும் சற்று முயற்சி! கீழே உள்ள சரியான விடைகளையும் விளக்கங்களையும் பார்த்து மீண்டும் தேர்வு எழுதுங்கள்.`,
    };
  }

  return {
    headlineEnglish: `FAIL — Keep Practicing (${passThreshold}% Required to Pass)`,
    headlineTamil: `தோல்வி — தொடர்ந்து பயிற்சி செய்யுங்கள் (${passThreshold}% தேவை)`,
    messageEnglish: `Every language learner improves through review. Check the correct answers below, revisit the audio guide, then retake for ${passThreshold}%+!`,
    messageTamil: `ஒவ்வொரு பயிற்சியும் உங்களை வலுப்படுத்தும். கீழே உள்ள விளக்கங்களைப் பார்த்துவிட்டு ${passThreshold}%+ இலக்குடன் மீண்டும் முயற்சிக்கவும்!`,
  };
}

export function getLanguageProgress(
  state: AppProgressState,
  languageId: string,
): LanguageProgress {
  return (
    state.languages[languageId] ?? {
      lessons: {},
      flashcards: {},
    }
  );
}

export function getFlattenedLessons(course: LanguageCourse): Lesson[] {
  return course.units
    .slice()
    .sort((a, b) => a.stageNumber - b.stageNumber)
    .flatMap((unit) => unit.lessons.slice().sort((a, b) => a.order - b.order));
}

export function getUnitForLesson(course: LanguageCourse, lessonId: string) {
  return course.units.find((unit) =>
    unit.lessons.some((lesson) => lesson.id === lessonId),
  );
}

export function isLessonCompleted(
  progress: LanguageProgress,
  lessonId: string,
): boolean {
  const record = progress.lessons[lessonId];
  return Boolean(record && record.completed && record.bestScore >= PASS_THRESHOLD);
}

export function isLessonUnlocked(
  course: LanguageCourse,
  progress: LanguageProgress,
  lessonId: string,
): boolean {
  const ordered = getFlattenedLessons(course);
  const index = ordered.findIndex((lesson) => lesson.id === lessonId);
  if (index <= 0) {
    return index === 0;
  }
  const previousLesson = ordered[index - 1];
  return isLessonCompleted(progress, previousLesson.id);
}

export function getNextAvailableLesson(
  course: LanguageCourse,
  progress: LanguageProgress,
): Lesson | null {
  const ordered = getFlattenedLessons(course);
  for (const lesson of ordered) {
    if (!isLessonCompleted(progress, lesson.id)) {
      return lesson;
    }
  }
  return ordered[ordered.length - 1] ?? null;
}

export function getPrerequisiteLesson(
  course: LanguageCourse,
  lessonId: string,
): Lesson | null {
  const ordered = getFlattenedLessons(course);
  const index = ordered.findIndex((lesson) => lesson.id === lessonId);
  if (index <= 0) {
    return null;
  }
  return ordered[index - 1] ?? null;
}

export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function evaluateQuizSubmission(
  questions: QuizQuestion[],
  answers: Record<string, string>,
  passThreshold = PASS_THRESHOLD,
): QuizEvaluationResult {
  const items: QuizSubmissionItem[] = questions.map((question) => {
    const rawUserAnswer = answers[question.id] ?? '';
    const isCorrect =
      normalizeAnswer(rawUserAnswer) === normalizeAnswer(question.correctAnswer);

    return {
      questionId: question.id,
      userAnswer: rawUserAnswer,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanationEnglish: question.explanationEnglish,
      explanationTamil: question.explanationTamil,
    };
  });

  const effectiveThreshold = Math.max(PASS_THRESHOLD, passThreshold);
  const correctCount = items.filter((item) => item.isCorrect).length;
  const totalQuestions = questions.length;
  const scorePercent =
    totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 100);

  return {
    scorePercent,
    correctCount,
    totalQuestions,
    scoreMarks: correctCount,
    totalMarks: totalQuestions,
    passed: scorePercent >= effectiveThreshold,
    passThreshold: effectiveThreshold,
    items,
  };
}

export interface AssessmentMetadata {
  lessonTitle?: string;
  lessonType?: Lesson['type'];
  stageName?: string;
  isLevelComplete?: boolean;
  scoreMarks?: number;
  totalMarks?: number;
  questionIds?: string[];
}

export function recordLessonAssessment(
  state: AppProgressState,
  languageId: string,
  lessonId: string,
  scorePercent: number,
  passThreshold = PASS_THRESHOLD,
  completedAtIso = new Date().toISOString(),
  meta?: AssessmentMetadata,
): AppProgressState {
  const effectiveThreshold = Math.max(PASS_THRESHOLD, passThreshold);
  const currentLang = getLanguageProgress(state, languageId);
  const existing = currentLang.lessons[lessonId];
  const passed = scorePercent >= effectiveThreshold;
  const bestScore = existing ? Math.max(existing.bestScore, scorePercent) : scorePercent;
  const previouslyCompleted = Boolean(
    existing?.completed && existing.bestScore >= effectiveThreshold,
  );
  const lessonType = meta?.lessonType ?? 'alphabet';
  const isLevelComplete = meta?.isLevelComplete ?? lessonType === 'topic_exam';

  const totalMarks = meta?.totalMarks ?? STANDARD_TEST_QUESTION_COUNT;
  const scoreMarks =
    typeof meta?.scoreMarks === 'number'
      ? meta.scoreMarks
      : Math.round((scorePercent / 100) * totalMarks);

  const historyEntry: TestHistoryRecord = {
    id: `attempt_${lessonId}_${Date.now()}_${(existing?.attempts ?? 0) + 1}`,
    languageId,
    lessonId,
    lessonTitle: meta?.lessonTitle ?? lessonId,
    scoreMarks,
    totalMarks,
    scorePercent,
    passed,
    submittedAt: completedAtIso,
  };

  const nextTestHistory = [historyEntry, ...(state.testHistory ?? [])].slice(0, 50);

  const nextBaseState: AppProgressState = {
    ...state,
    testHistory: nextTestHistory,
    languages: {
      ...state.languages,
      [languageId]: {
        ...currentLang,
        lessons: {
          ...currentLang.lessons,
          [lessonId]: {
            lessonId,
            completed: previouslyCompleted || passed,
            bestScore,
            lastScore: scorePercent,
            attempts: (existing?.attempts ?? 0) + 1,
            completedAt:
              previouslyCompleted || passed
                ? existing?.completedAt ?? completedAtIso
                : undefined,
            practicedItems: existing?.practicedItems ?? [],
            lastQuestionIds: meta?.questionIds ?? existing?.lastQuestionIds,
          },
        },
      },
    },
  };

  if (!passed) {
    return nextBaseState;
  }

  const parsedDate = new Date(completedAtIso);
  const dateKey = Number.isNaN(parsedDate.getTime())
    ? getLocalDateKey()
    : getLocalDateKey(parsedDate);
  const xpEarned = calculateXpReward(lessonType, scorePercent, true);
  const stateWithXp = applyDailyStudyXp(nextBaseState, xpEarned, dateKey);
  const feedback = getEncouragementFeedback({
    passed: true,
    scorePercent,
    passThreshold: effectiveThreshold,
    isLevelComplete,
    stageName: meta?.stageName,
    streakDays: stateWithXp.streakDays,
  });

  const milestone: EncouragementMilestone = {
    lessonId,
    lessonTitle: meta?.lessonTitle ?? lessonId,
    languageId,
    scorePercent,
    xpEarned,
    streakDays: stateWithXp.streakDays,
    isLevelComplete,
    stageName: meta?.stageName,
    headlineEnglish: feedback.headlineEnglish,
    headlineTamil: feedback.headlineTamil,
    messageEnglish: feedback.messageEnglish,
    messageTamil: feedback.messageTamil,
    achievedAt: completedAtIso,
  };

  return {
    ...stateWithXp,
    lastMilestone: milestone,
  };
}

export function markItemPracticed(
  state: AppProgressState,
  languageId: string,
  lessonId: string,
  itemId: string,
): AppProgressState {
  const currentLang = getLanguageProgress(state, languageId);
  const existing = currentLang.lessons[lessonId] ?? {
    lessonId,
    completed: false,
    bestScore: 0,
    lastScore: 0,
    attempts: 0,
    practicedItems: [],
  };

  if (existing.practicedItems.includes(itemId)) {
    return state;
  }

  return {
    ...state,
    languages: {
      ...state.languages,
      [languageId]: {
        ...currentLang,
        lessons: {
          ...currentLang.lessons,
          [lessonId]: {
            ...existing,
            practicedItems: [...existing.practicedItems, itemId],
          },
        },
      },
    },
  };
}

export function updateFlashcardMastery(
  state: AppProgressState,
  languageId: string,
  cardId: string,
  status: 'learning' | 'mastered',
  reviewedAtIso = new Date().toISOString(),
): AppProgressState {
  const currentLang = getLanguageProgress(state, languageId);
  const existing = currentLang.flashcards[cardId];

  const nextState: AppProgressState = {
    ...state,
    languages: {
      ...state.languages,
      [languageId]: {
        ...currentLang,
        flashcards: {
          ...currentLang.flashcards,
          [cardId]: {
            cardId,
            status,
            reviewCount: (existing?.reviewCount ?? 0) + 1,
            lastReviewedAt: reviewedAtIso,
          },
        },
      },
    },
  };

  const parsedDate = new Date(reviewedAtIso);
  const dateKey = Number.isNaN(parsedDate.getTime())
    ? getLocalDateKey()
    : getLocalDateKey(parsedDate);
  const xpEarned = status === 'mastered' ? 5 : 2;
  return applyDailyStudyXp(nextState, xpEarned, dateKey);
}

export function updateReminderPreferences(
  state: AppProgressState,
  updates: Partial<Pick<AppProgressState, 'reminderEnabled' | 'reminderTime' | 'dailyGoalXp'>>,
): AppProgressState {
  return {
    ...state,
    reminderEnabled:
      typeof updates.reminderEnabled === 'boolean'
        ? updates.reminderEnabled
        : state.reminderEnabled,
    reminderTime: updates.reminderTime ?? state.reminderTime,
    dailyGoalXp:
      typeof updates.dailyGoalXp === 'number' && updates.dailyGoalXp > 0
        ? updates.dailyGoalXp
        : state.dailyGoalXp,
  };
}

export function updateTeachingPreferences(
  state: AppProgressState,
  updates: {
    fullName?: string;
    learnerAge?: number;
    germanLevel?: GermanLevel;
    teacherCharacter?: TeacherGender;
    teacherAge?: TeacherAge;
    avatarId?: string;
    explanationLanguage?: ExplanationLanguage;
    playbackSpeed?: PlaybackSpeedRate;
    hasSelectedTeacher?: boolean;
  },
): AppProgressState {
  const nextExplanationLang = updates.explanationLanguage ?? state.explanationLanguage;
  const nextSpeed = updates.playbackSpeed ?? state.playbackSpeed;
  return {
    ...state,
    fullName:
      typeof updates.fullName === 'string' && updates.fullName.trim().length >= 2
        ? updates.fullName.trim().slice(0, 80)
        : state.fullName,
    learnerAge:
      typeof updates.learnerAge === 'number' &&
      updates.learnerAge >= 5 &&
      updates.learnerAge <= 100
        ? Math.round(updates.learnerAge)
        : state.learnerAge,
    germanLevel: updates.germanLevel ?? state.germanLevel,
    teacherCharacter: updates.teacherCharacter ?? state.teacherCharacter,
    teacherAge:
      updates.teacherAge === 25 || updates.teacherAge === 35
        ? updates.teacherAge
        : state.teacherAge ?? 25,
    avatarId: updates.avatarId ?? state.avatarId,
    hasSelectedTeacher:
      typeof updates.hasSelectedTeacher === 'boolean'
        ? updates.hasSelectedTeacher
        : updates.teacherCharacter || updates.teacherAge || updates.avatarId
        ? true
        : state.hasSelectedTeacher,
    explanationLanguage: nextExplanationLang,
    showTamilExplanations: nextExplanationLang !== 'english',
    playbackSpeed: nextSpeed,
    speechRate: nextSpeed <= 0.7 ? 'slow' : 'normal',
  };
}

export function setCoursePreferences(
  state: AppProgressState,
  languageIds: string[],
  allowEmptyTargetTrack = false,
): AppProgressState {
  const uniqueIds = Array.from(new Set(languageIds.filter((id) => Boolean(id.trim()))));
  if (uniqueIds.length === 0) {
    if (!allowEmptyTargetTrack) {
      return state;
    }
    return {
      ...state,
      hasSelectedCourses: true,
      selectedLanguageIds: [],
    };
  }
  const nextActive = uniqueIds.includes(state.activeLanguageId)
    ? state.activeLanguageId
    : uniqueIds[0];

  return {
    ...state,
    hasSelectedCourses: true,
    selectedLanguageIds: uniqueIds,
    activeLanguageId: nextActive,
  };
}

export function getVisibleCourses(
  allCourses: LanguageCourse[],
  state: Pick<AppProgressState, 'hasSelectedCourses' | 'selectedLanguageIds'>,
): LanguageCourse[] {
  if (!state.hasSelectedCourses || state.selectedLanguageIds.length === 0) {
    return allCourses;
  }
  const filtered = allCourses.filter((course) =>
    state.selectedLanguageIds.includes(course.id),
  );
  return filtered.length > 0 ? filtered : allCourses;
}

export interface CourseSummaryMetrics {
  completedLessons: number;
  totalLessons: number;
  completionPercent: number;
  averageBestScore: number;
  masteredFlashcards: number;
  wordsLearned: number;
  currentAlphabet: string;
}

export function computeCourseSummary(
  course: LanguageCourse,
  progress: LanguageProgress,
): CourseSummaryMetrics {
  const lessons = getFlattenedLessons(course);
  const totalLessons = lessons.length;
  const completedLessonList = lessons.filter((lesson) =>
    isLessonCompleted(progress, lesson.id),
  );
  const completedLessons = completedLessonList.length;

  const wordsLearned = completedLessonList.reduce((sum, lesson) => {
    const alphaWords =
      lesson.alphabetItems?.reduce(
        (itemSum, item) => itemSum + (item.commonWords?.length ?? 0),
        0,
      ) ?? 0;
    const vocabWords = lesson.vocabularyItems?.length ?? 0;
    return sum + alphaWords + vocabWords;
  }, 0);

  const nextLesson = getNextAvailableLesson(course, progress);
  const currentAlphabet =
    completedLessons === totalLessons && totalLessons > 0
      ? 'All Completed'
      : nextLesson?.alphabetLetter
      ? `Alphabet ${nextLesson.alphabetLetter}`
      : nextLesson?.title ?? 'Alphabet A';

  const scoredRecords = lessons
    .map((lesson) => progress.lessons[lesson.id])
    .filter((rec): rec is NonNullable<typeof rec> => Boolean(rec && rec.attempts > 0));

  const averageBestScore =
    scoredRecords.length === 0
      ? 0
      : Math.round(
          scoredRecords.reduce((sum, rec) => sum + rec.bestScore, 0) /
            scoredRecords.length,
        );

  const masteredFlashcards = Object.values(progress.flashcards).filter(
    (card) => card.status === 'mastered',
  ).length;

  return {
    completedLessons,
    totalLessons,
    completionPercent:
      totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100),
    averageBestScore,
    masteredFlashcards,
    wordsLearned,
    currentAlphabet,
  };
}

export function loadProgressFromStorage(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  defaultLanguageId = 'spanish',
  todayKey = getLocalDateKey(),
  storageKey = STORAGE_KEY,
): AppProgressState {
  if (!storage) {
    return createInitialProgressState(defaultLanguageId, todayKey);
  }
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) {
      return createInitialProgressState(defaultLanguageId, todayKey);
    }
    const parsed = JSON.parse(raw) as Partial<AppProgressState>;
    const base = createInitialProgressState(
      parsed.activeLanguageId || defaultLanguageId,
      todayKey,
    );
    const savedTodayDate = typeof parsed.todayDate === 'string' ? parsed.todayDate : '';
    const savedTodayXp = typeof parsed.todayXp === 'number' ? parsed.todayXp : 0;
    const savedLanguages = parsed.languages ?? {};
    const savedSelectedIds = Array.isArray(parsed.selectedLanguageIds)
      ? parsed.selectedLanguageIds.filter((id): id is string => typeof id === 'string')
      : [];
    const hasLegacyProgress = Object.keys(savedLanguages).length > 0;
    const hasSelectedCourses =
      typeof parsed.hasSelectedCourses === 'boolean'
        ? parsed.hasSelectedCourses &&
          (savedSelectedIds.length > 0 || Boolean(parsed.onboardingAnswers?.q2))
        : hasLegacyProgress;
    const selectedLanguageIds =
      savedSelectedIds.length > 0
        ? savedSelectedIds
        : hasLegacyProgress
        ? Array.from(new Set([parsed.activeLanguageId || defaultLanguageId, ...Object.keys(savedLanguages)]))
        : [];
    const resolvedActiveId =
      selectedLanguageIds.length > 0 && !selectedLanguageIds.includes(base.activeLanguageId)
        ? selectedLanguageIds[0]
        : base.activeLanguageId;

    const showTamil =
      typeof parsed.showTamilExplanations === 'boolean'
        ? parsed.showTamilExplanations
        : true;
    const explanationLanguage: ExplanationLanguage = isValidExplanationLanguage(
      parsed.explanationLanguage,
    )
      ? parsed.explanationLanguage
      : showTamil
      ? 'bilingual'
      : 'english';

    const playbackSpeed: PlaybackSpeedRate =
      parsed.playbackSpeed === 0.7 ||
      parsed.playbackSpeed === 0.85 ||
      parsed.playbackSpeed === 1 ||
      parsed.playbackSpeed === 1.15
        ? parsed.playbackSpeed
        : 1;

    const germanLevel: GermanLevel =
      parsed.germanLevel === 'Beginner' || parsed.germanLevel === 'Intermediate'
        ? parsed.germanLevel
        : 'Complete Beginner';

    return {
      ...base,
      activeLanguageId: resolvedActiveId,
      hasSelectedCourses,
      selectedLanguageIds,
      fullName:
        typeof parsed.fullName === 'string' && parsed.fullName.trim().length > 0
          ? parsed.fullName.trim()
          : undefined,
      learnerAge:
        typeof parsed.learnerAge === 'number' && parsed.learnerAge >= 5 && parsed.learnerAge <= 100
          ? Math.round(parsed.learnerAge)
          : undefined,
      germanLevel,
      collegeCourse:
        typeof parsed.collegeCourse === 'string' ? parsed.collegeCourse : undefined,
      knownLanguages: Array.isArray(parsed.knownLanguages)
        ? parsed.knownLanguages.filter((k): k is string => typeof k === 'string')
        : undefined,
      onboardingAnswers:
        parsed.onboardingAnswers && typeof parsed.onboardingAnswers === 'object'
          ? (parsed.onboardingAnswers as Record<string, string | string[]>)
          : undefined,
      showTamilExplanations: explanationLanguage !== 'english',
      explanationLanguage,
      teacherCharacter: parsed.teacherCharacter === 'female' ? 'female' : 'male',
      teacherAge: parsed.teacherAge === 35 ? 35 : 25,
      avatarId: typeof parsed.avatarId === 'string' ? parsed.avatarId : undefined,
      hasSelectedTeacher: Boolean(parsed.hasSelectedTeacher),
      playbackSpeed,
      speechRate: parsed.speechRate === 'slow' ? 'slow' : 'normal',
      voiceMode:
        parsed.voiceMode === 'gentle_slow' || parsed.voiceMode === 'natural'
          ? parsed.voiceMode
          : parsed.speechRate === 'slow'
          ? 'gentle_slow'
          : 'decent_teacher',
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
      dailyGoalXp:
        typeof parsed.dailyGoalXp === 'number' && parsed.dailyGoalXp > 0
          ? parsed.dailyGoalXp
          : DEFAULT_DAILY_GOAL_XP,
      todayDate: todayKey,
      todayXp: savedTodayDate === todayKey ? savedTodayXp : 0,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastStudyDate:
        typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : undefined,
      studiedDates: Array.isArray(parsed.studiedDates) ? parsed.studiedDates : [],
      reminderEnabled:
        typeof parsed.reminderEnabled === 'boolean' ? parsed.reminderEnabled : true,
      reminderTime:
        typeof parsed.reminderTime === 'string' ? parsed.reminderTime : '19:00',
      lastMilestone: parsed.lastMilestone,
      testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory.slice(0, 50) : [],
      languages: savedLanguages,
    };
  } catch {
    return createInitialProgressState(defaultLanguageId, todayKey);
  }
}

export function saveProgressToStorage(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  state: AppProgressState,
  storageKey = STORAGE_KEY,
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
