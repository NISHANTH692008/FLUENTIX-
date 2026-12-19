import type {
  GermanLevel,
  LanguageCourse,
  LanguageProgress,
  Lesson,
  LessonType,
} from '../types/curriculum';
import {
  ALLOWED_COURSE_IDS,
  ONBOARDING_MCQS,
  type OnboardingAnswersMap,
  mapDailyStudyTimeToXp,
} from './onboardingMcqs';
import {
  getFlattenedLessons,
  getNextAvailableLesson,
  isLessonCompleted,
  isLessonUnlocked,
} from './progression';

export interface RecommendedLessonItem {
  lesson: Lesson;
  unitStageNumber: number;
  unitStageName: string;
  difficultyLabel: 'Beginner Friendly' | 'Core Practice' | 'Intermediate & Exam';
  reason: string;
  unlocked: boolean;
  completed: boolean;
}

export interface StudyModuleCard {
  id: string;
  title: string;
  description: string;
  actionType: 'lesson' | 'flashcards' | 'solitaire';
  lessonId?: string;
  unlocked: boolean;
}

export interface PersonalisedDashboardPlan {
  nativeLanguageLabel: string;
  targetLanguagesLabel: string;
  nonCatalogTargetLanguages: string[];
  proficiencyLabel: string;
  difficultyTrackTitle: string;
  difficultyTrackDescription: string;
  knownLanguagesSummary: string;
  goalsSummary: string[];
  educationSummary: string;
  dailyTimeLabel: string;
  dailyGoalXp: number;
  preferredMethodLabels: string[];
  recommendedLessons: RecommendedLessonItem[];
  studyModules: StudyModuleCard[];
  lessonDifficultyBadge: (lesson: Lesson, unitStageNumber: number) => {
    badge: 'Foundation' | 'Intermediate' | 'Mastery';
    matchesUserLevel: boolean;
  };
}

function getProficiencyTier(q3Level: string, fallbackGermanLevel: GermanLevel): {
  proficiencyLabel: string;
  difficultyTrackTitle: string;
  difficultyTrackDescription: string;
  preferredStages: number[];
} {
  const normalized = q3Level || fallbackGermanLevel;
  if (normalized.startsWith('B1') || normalized.startsWith('B2') || normalized === 'Intermediate') {
    return {
      proficiencyLabel: normalized,
      difficultyTrackTitle: 'Intermediate Acceleration Track',
      difficultyTrackDescription:
        'Focuses on grammar structures, multi-clause sentence formation, and 90% mastery exams.',
      preferredStages: [3, 4, 2, 1],
    };
  }
  if (normalized.startsWith('C1') || normalized.startsWith('C2')) {
    return {
      proficiencyLabel: normalized,
      difficultyTrackTitle: 'Advanced Mastery & Exam Track',
      difficultyTrackDescription:
        'Emphasises fluency drills, complex sentence formation, and high-score certification exams.',
      preferredStages: [4, 3, 2, 1],
    };
  }
  if (normalized.startsWith('A1') || normalized.startsWith('A2') || normalized === 'Beginner') {
    return {
      proficiencyLabel: normalized,
      difficultyTrackTitle: 'Elementary Bridge Track',
      difficultyTrackDescription:
        'Balances everyday vocabulary, common words, and core grammar rules with audio repetition.',
      preferredStages: [2, 1, 3, 4],
    };
  }
  return {
    proficiencyLabel: normalized || 'Complete Beginner',
    difficultyTrackTitle: 'Guided Foundations Track',
    difficultyTrackDescription:
      'Starts gently with script & pronunciation, 10 everyday words per letter, and guided quizzes.',
    preferredStages: [1, 2, 3, 4],
  };
}

function getLessonTypesPriorityForGoals(goals: string[]): {
  priorities: LessonType[];
  reasonForType: Record<LessonType, string>;
} {
  const goalStr = goals.join(' ').toLowerCase();
  if (goalStr.includes('travel') || goalStr.includes('communication')) {
    return {
      priorities: ['vocabulary', 'alphabet', 'sentence_formation', 'grammar', 'topic_exam'],
      reasonForType: {
        vocabulary: 'Prioritised for everyday Travel & Communication fluency',
        alphabet: 'Builds instant pronunciation & 10 common daily words',
        sentence_formation: 'Practical conversational sentence building',
        grammar: 'Supports accurate real-world expressions',
        topic_exam: 'Verifies readiness with a 90% check',
      },
    };
  }
  if (goalStr.includes('job') || goalStr.includes('career') || goalStr.includes('certification')) {
    return {
      priorities: ['grammar', 'topic_exam', 'sentence_formation', 'vocabulary', 'alphabet'],
      reasonForType: {
        grammar: 'Key for Career precision & Language Certification exams',
        topic_exam: 'Simulates strict 90% certification test accuracy',
        sentence_formation: 'Sharpens formal & structured written output',
        vocabulary: 'Expands professional & everyday core vocabulary',
        alphabet: 'Locks in accurate pronunciation & spelling rules',
      },
    };
  }
  if (goalStr.includes('college') || goalStr.includes('higher education')) {
    return {
      priorities: ['alphabet', 'grammar', 'vocabulary', 'sentence_formation', 'topic_exam'],
      reasonForType: {
        alphabet: 'Essential script & phonetic base for Academic study',
        grammar: 'Academic grammar patterns needed for university courses',
        vocabulary: 'Builds essential study and campus communication words',
        sentence_formation: 'Constructs accurate academic & everyday statements',
        topic_exam: 'Validates mastery before advancing to the next stage',
      },
    };
  }
  return {
    priorities: ['alphabet', 'vocabulary', 'sentence_formation', 'grammar', 'topic_exam'],
    reasonForType: {
      alphabet: 'Engaging script introduction & 10 common words per letter',
      vocabulary: 'High-frequency words with audio and examples',
      sentence_formation: 'Interactive hands-on sentence building practice',
      grammar: 'Clear bite-sized grammar concepts at your pace',
      topic_exam: 'Milestone check to celebrate your progress',
    },
  };
}

function getLessonDifficultyBadgeForLesson(
  lesson: Lesson,
  unitStageNumber: number,
): 'Foundation' | 'Intermediate' | 'Mastery' {
  if (lesson.type === 'topic_exam' || unitStageNumber >= 4) {
    return 'Mastery';
  }
  if (unitStageNumber === 3 || lesson.type === 'grammar' || lesson.type === 'sentence_formation') {
    return 'Intermediate';
  }
  return 'Foundation';
}

export function buildPersonalisedDashboardPlan(params: {
  course: LanguageCourse;
  progress: LanguageProgress;
  onboardingAnswers?: OnboardingAnswersMap;
  germanLevel: GermanLevel;
  knownLanguages?: string[];
  collegeCourse?: string;
  dailyGoalXp: number;
}): PersonalisedDashboardPlan {
  const {
    course,
    progress,
    onboardingAnswers = {},
    germanLevel,
    knownLanguages = [],
    collegeCourse,
    dailyGoalXp,
  } = params;

  // Q1: Native language
  const q1Raw = typeof onboardingAnswers.q1 === 'string' ? onboardingAnswers.q1 : '';
  const nativeLanguageLabel =
    q1Raw === 'Other' && typeof onboardingAnswers.q1Other === 'string' && onboardingAnswers.q1Other.trim()
      ? onboardingAnswers.q1Other.trim()
      : q1Raw || 'Not specified';

  // Q2: Target languages (catalog + non-catalog tracks like Korean/English/Other)
  const q2List = Array.isArray(onboardingAnswers.q2)
    ? onboardingAnswers.q2
    : typeof onboardingAnswers.q2 === 'string' && onboardingAnswers.q2
    ? [onboardingAnswers.q2]
    : [course.id];
  const q2Meta = ONBOARDING_MCQS.find((q) => q.id === 'q2');
  const resolvedTargetLabels = q2List.map((val) => {
    if (val === 'other') {
      const custom = typeof onboardingAnswers.q2Other === 'string' ? onboardingAnswers.q2Other.trim() : '';
      return custom || 'Other Language';
    }
    return q2Meta?.options.find((o) => o.value === val)?.label ?? val;
  });
  const nonCatalogTargetLanguages = q2List
    .filter((val) => !(ALLOWED_COURSE_IDS as readonly string[]).includes(val))
    .map((val) => {
      if (val === 'other') {
        const custom = typeof onboardingAnswers.q2Other === 'string' ? onboardingAnswers.q2Other.trim() : '';
        return custom || 'Other Language';
      }
      return q2Meta?.options.find((o) => o.value === val)?.label ?? val;
    });

  // Q3: Proficiency & difficulty pacing
  const q3Raw = typeof onboardingAnswers.q3 === 'string' ? onboardingAnswers.q3 : '';
  const tier = getProficiencyTier(q3Raw, germanLevel);

  // Q4: Known foreign languages
  const q4Choice = typeof onboardingAnswers.q4 === 'string' ? onboardingAnswers.q4 : '';
  const knownLanguagesSummary =
    knownLanguages.length > 0
      ? knownLanguages.join(', ')
      : q4Choice === 'No, I am a complete beginner.'
      ? 'First foreign language (Complete Beginner)'
      : 'None specified';

  // Q5: Purpose
  const goalsSummary = Array.isArray(onboardingAnswers.q5)
    ? onboardingAnswers.q5
    : ['General Fluency'];

  // Q6 + Q7: Education level & Course
  const q6Raw =
    onboardingAnswers.q6 === 'Other' && typeof onboardingAnswers.q6Other === 'string' && onboardingAnswers.q6Other.trim()
      ? onboardingAnswers.q6Other.trim()
      : typeof onboardingAnswers.q6 === 'string'
      ? onboardingAnswers.q6
      : '';
  const q7Specific =
    typeof onboardingAnswers.q7CourseName === 'string' ? onboardingAnswers.q7CourseName.trim() : '';
  const q7Raw = typeof onboardingAnswers.q7 === 'string' ? onboardingAnswers.q7 : '';
  const educationParts = [
    q6Raw,
    q7Specific || (q7Raw && q7Raw !== 'Not Currently Studying' ? q7Raw : ''),
  ].filter(Boolean);
  const educationSummary =
    educationParts.length > 0 ? educationParts.join(' · ') : collegeCourse || 'Independent Learner';

  // Q8: Daily time & XP goal
  const dailyTimeLabel =
    typeof onboardingAnswers.q8 === 'string' && onboardingAnswers.q8
      ? onboardingAnswers.q8
      : `${dailyGoalXp} XP Goal`;
  const resolvedDailyGoalXp =
    typeof onboardingAnswers.q8 === 'string' && onboardingAnswers.q8
      ? mapDailyStudyTimeToXp(onboardingAnswers.q8)
      : dailyGoalXp;

  // Recommend lessons from active course ranked by Q5 goals & Q3 proficiency
  const { priorities, reasonForType } = getLessonTypesPriorityForGoals(goalsSummary);
  const nextAvailable = getNextAvailableLesson(course, progress);
  const flatLessons = getFlattenedLessons(course);
  const unitLookup = new Map<string, { stageNumber: number; stageName: string }>();
  for (const unit of course.units) {
    for (const l of unit.lessons) {
      unitLookup.set(l.id, { stageNumber: unit.stageNumber, stageName: unit.stageName });
    }
  }

  const scoredCandidates = flatLessons
    .map((lesson) => {
      const unitInfo = unitLookup.get(lesson.id) ?? { stageNumber: 1, stageName: 'Foundations' };
      const unlocked = isLessonUnlocked(course, progress, lesson.id);
      const completed = isLessonCompleted(progress, lesson.id);
      const typeScore = Math.max(0, 10 - priorities.indexOf(lesson.type) * 2);
      const stagePrefScore = Math.max(
        0,
        8 - tier.preferredStages.indexOf(unitInfo.stageNumber) * 2,
      );
      const unlockedBonus = unlocked && !completed ? 20 : unlocked ? 5 : 0;
      const nextBonus = nextAvailable?.id === lesson.id ? 12 : 0;
      const totalScore = typeScore + stagePrefScore + unlockedBonus + nextBonus;

      const diff = getLessonDifficultyBadgeForLesson(lesson, unitInfo.stageNumber);
      const difficultyLabel: RecommendedLessonItem['difficultyLabel'] =
        diff === 'Foundation'
          ? 'Beginner Friendly'
          : diff === 'Intermediate'
          ? 'Core Practice'
          : 'Intermediate & Exam';

      return {
        totalScore,
        item: {
          lesson,
          unitStageNumber: unitInfo.stageNumber,
          unitStageName: unitInfo.stageName,
          difficultyLabel,
          reason:
            nextAvailable?.id === lesson.id
              ? `Next active step · ${reasonForType[lesson.type]}`
              : reasonForType[lesson.type],
          unlocked,
          completed,
        } satisfies RecommendedLessonItem,
      };
    })
    .filter((c) => !c.item.completed || nextAvailable?.id === c.item.lesson.id)
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 3)
    .map((c) => c.item);

  // Q9: Preferred learning methods -> surface matching interactive modules
  const rawQ9 = Array.isArray(onboardingAnswers.q9) ? onboardingAnswers.q9 : ['All of These'];
  const allMethodsEnabled = rawQ9.length === 0 || rawQ9.includes('All of These');
  const activeMethods = allMethodsEnabled
    ? [
        'Vocabulary and Common Words',
        'Grammar Lessons',
        'Speaking and Pronunciation',
        'Listening Practice',
        'Reading and Writing',
        'Interactive Quizzes',
      ]
    : rawQ9;

  const firstUnlockedAlphabet =
    flatLessons.find((l) => l.type === 'alphabet' && isLessonUnlocked(course, progress, l.id)) ??
    flatLessons.find((l) => l.type === 'alphabet');
  const firstUnlockedVocab =
    flatLessons.find((l) => l.type === 'vocabulary' && isLessonUnlocked(course, progress, l.id)) ??
    flatLessons.find((l) => l.type === 'vocabulary');
  const firstUnlockedGrammar =
    flatLessons.find((l) => l.type === 'grammar' && isLessonUnlocked(course, progress, l.id)) ??
    flatLessons.find((l) => l.type === 'grammar');
  const firstUnlockedSentence =
    flatLessons.find(
      (l) => l.type === 'sentence_formation' && isLessonUnlocked(course, progress, l.id),
    ) ?? flatLessons.find((l) => l.type === 'sentence_formation');
  const fallbackPlayableLesson = nextAvailable ?? flatLessons[0];

  const studyModules: StudyModuleCard[] = [];
  if (activeMethods.includes('Vocabulary and Common Words')) {
    const targetLesson = firstUnlockedVocab ?? firstUnlockedAlphabet ?? fallbackPlayableLesson;
    studyModules.push({
      id: 'vocabulary',
      title: 'Vocabulary & 10 Common Words',
      description: `Practice ${course.name} everyday words with English, Tamil, pronunciation, and flashcards.`,
      actionType: 'flashcards',
      lessonId: targetLesson?.id,
      unlocked: true,
    });
  }
  if (activeMethods.includes('Grammar Lessons')) {
    const target = firstUnlockedGrammar ?? fallbackPlayableLesson;
    const targetUnlocked = target ? isLessonUnlocked(course, progress, target.id) : false;
    studyModules.push({
      id: 'grammar',
      title: 'Grammar Lessons',
      description: targetUnlocked
        ? `Jump into ${target?.title} (${course.name} rules & examples).`
        : `Unlock previous lessons (${course.name}) to open ${target?.title ?? 'Grammar'}.`,
      actionType: 'lesson',
      lessonId: targetUnlocked ? target?.id : fallbackPlayableLesson?.id,
      unlocked: true,
    });
  }
  if (activeMethods.includes('Speaking and Pronunciation')) {
    const target = firstUnlockedAlphabet ?? fallbackPlayableLesson;
    studyModules.push({
      id: 'speaking',
      title: 'Speaking & Pronunciation Studio',
      description: `Repeat ${course.name} sounds and common words aloud with microphone & voice check.`,
      actionType: 'lesson',
      lessonId: target?.id,
      unlocked: Boolean(target && isLessonUnlocked(course, progress, target.id)),
    });
  }
  if (activeMethods.includes('Listening Practice')) {
    studyModules.push({
      id: 'listening',
      title: 'Listening Practice',
      description: `Hear slow and natural ${course.name} audio across flashcards and teacher guides.`,
      actionType: 'flashcards',
      unlocked: true,
    });
  }
  if (activeMethods.includes('Reading and Writing')) {
    const target =
      (firstUnlockedAlphabet && isLessonUnlocked(course, progress, firstUnlockedAlphabet.id)
        ? firstUnlockedAlphabet
        : firstUnlockedSentence) ?? fallbackPlayableLesson;
    studyModules.push({
      id: 'reading_writing',
      title: 'Reading & Writing Canvas',
      description: `Trace ${course.scriptLabel} characters on the writing pad and build sentences.`,
      actionType: 'lesson',
      lessonId:
        target && isLessonUnlocked(course, progress, target.id)
          ? target.id
          : fallbackPlayableLesson?.id,
      unlocked: true,
    });
  }
  if (activeMethods.includes('Interactive Quizzes')) {
    studyModules.push({
      id: 'quizzes',
      title: 'Interactive Quizzes & Alphabet Solitaire',
      description: `Test your mastery with 90% lesson exams or play Alphabet Solitaire for bonus XP.`,
      actionType: 'solitaire',
      lessonId: fallbackPlayableLesson?.id,
      unlocked: true,
    });
  }

  return {
    nativeLanguageLabel,
    targetLanguagesLabel: resolvedTargetLabels.join(', '),
    nonCatalogTargetLanguages,
    proficiencyLabel: tier.proficiencyLabel,
    difficultyTrackTitle: tier.difficultyTrackTitle,
    difficultyTrackDescription: tier.difficultyTrackDescription,
    knownLanguagesSummary,
    goalsSummary,
    educationSummary,
    dailyTimeLabel,
    dailyGoalXp: resolvedDailyGoalXp,
    preferredMethodLabels: allMethodsEnabled ? ['All of These (Full Suite)'] : activeMethods,
    recommendedLessons: scoredCandidates,
    studyModules,
    lessonDifficultyBadge: (lesson, unitStageNumber) => {
      const badge = getLessonDifficultyBadgeForLesson(lesson, unitStageNumber);
      const matchesUserLevel =
        (tier.preferredStages[0] === 1 && badge === 'Foundation') ||
        (tier.preferredStages[0] === 2 && (badge === 'Foundation' || badge === 'Intermediate')) ||
        (tier.preferredStages[0] >= 3 && badge !== 'Foundation');
      return { badge, matchesUserLevel };
    },
  };
}
