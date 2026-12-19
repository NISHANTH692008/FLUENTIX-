import test from 'node:test';
import assert from 'node:assert/strict';
import { FieldValue, serverTimestamp } from 'firebase/firestore';
import { COURSES, getCourseById } from '../data/index';
import {
  ONBOARDING_MCQS,
  areAllOnboardingMcqsAnswered,
  buildProfilePreferencesFromMcqs,
  buildProfilePreferencesFromSetup,
  getUnansweredOnboardingQuestions,
  hydrateOnboardingAnswersFromLegacyProfile,
  isFirstTimeProfileValid,
  isMcqAnswered,
} from './onboardingMcqs';
import { buildPersonalisedDashboardPlan } from './personalization';
import {
  createInitialProgressState,
  getLanguageProgress,
  getVisibleCourses,
  loadProgressFromStorage,
  saveProgressToStorage,
  setCoursePreferences,
} from './progression';
import { stripUndefinedDeep } from '../services/firebaseSync';

test('onboarding has all 10 required questions Q1-Q10 with expected options and never defaults to German', () => {
  assert.equal(ONBOARDING_MCQS.length, 10);

  const q1 = ONBOARDING_MCQS.find((q) => q.id === 'q1');
  const q2 = ONBOARDING_MCQS.find((q) => q.id === 'q2');
  const q3 = ONBOARDING_MCQS.find((q) => q.id === 'q3');
  const q4 = ONBOARDING_MCQS.find((q) => q.id === 'q4');
  const q5 = ONBOARDING_MCQS.find((q) => q.id === 'q5');
  const q6 = ONBOARDING_MCQS.find((q) => q.id === 'q6');
  const q7 = ONBOARDING_MCQS.find((q) => q.id === 'q7');
  const q8 = ONBOARDING_MCQS.find((q) => q.id === 'q8');
  const q9 = ONBOARDING_MCQS.find((q) => q.id === 'q9');
  const q10 = ONBOARDING_MCQS.find((q) => q.id === 'q10');

  assert.ok(q1?.questionEnglish.includes('native language'));
  assert.deepEqual(
    q1?.options.map((o) => o.value),
    ['Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'Other'],
  );

  assert.ok(q2?.questionEnglish.includes('language do you want to learn'));
  assert.equal(q2?.multiSelect, true);
  assert.ok(q2?.options.some((o) => o.value === 'korean'));
  assert.ok(q2?.options.some((o) => o.value === 'english'));
  assert.ok(q2?.options.some((o) => o.value === 'other'));

  assert.equal(q3?.options.length, 7);
  assert.ok(q3?.options.some((o) => o.value === 'C2 – Proficient'));

  assert.equal(q4?.options.length, 2);
  assert.equal(q5?.multiSelect, true);
  assert.equal(q5?.options.length, 7);
  assert.equal(q6?.options.length, 6);
  assert.equal(q7?.options.length, 7);
  assert.deepEqual(
    q8?.options.map((o) => o.value),
    ['5 Minutes', '10 Minutes', '15 Minutes', '30 Minutes', '1 Hour'],
  );
  assert.equal(q9?.multiSelect, true);
  assert.equal(q9?.options.length, 7);
  assert.ok((q10?.options.length ?? 0) >= 6);
});

test('mandatory and conditional validation enforce follow-up answers before continuing', () => {
  const q1 = ONBOARDING_MCQS[0];
  const q2 = ONBOARDING_MCQS[1];
  const q4 = ONBOARDING_MCQS[3];
  const q7 = ONBOARDING_MCQS[6];

  assert.equal(isMcqAnswered(q1, 'Other', { q1: 'Other' }), false);
  assert.equal(isMcqAnswered(q1, 'Other', { q1: 'Other', q1Other: 'Marathi' }), true);

  assert.equal(isMcqAnswered(q2, ['other'], { q2: ['other'] }), false);
  assert.equal(isMcqAnswered(q2, ['other'], { q2: ['other'], q2Other: 'Italian' }), true);

  assert.equal(
    isMcqAnswered(q4, 'Yes, I know one or more languages.', { q4: 'Yes, I know one or more languages.' }),
    false,
  );
  assert.equal(
    isMcqAnswered(q4, 'Yes, I know one or more languages.', {
      q4: 'Yes, I know one or more languages.',
      q4Languages: ['Tamil', 'Hindi'],
    }),
    true,
  );

  assert.equal(isMcqAnswered(q7, 'Other', { q7: 'Other' }), false);
  assert.equal(isMcqAnswered(q7, 'Other', { q7: 'Other', q7CourseName: 'B.Des UX' }), true);
  assert.equal(isMcqAnswered(q7, 'Engineering', { q7: 'Engineering' }), true);
});

test('complete 10-question onboarding builds preferences without auto-selecting German and persists separately per user', () => {
  const answers = {
    q1: 'Tamil',
    q2: ['japanese', 'french'],
    q3: 'B1 – Intermediate',
    q4: 'Yes, I know one or more languages.',
    q4Languages: ['Tamil', 'English'],
    q4Other: 'Hindi',
    q5: ['Higher Education Abroad', 'Job / Career'],
    q6: 'Undergraduate (UG)',
    q7: 'Engineering',
    q7CourseName: 'BE ECE',
    q8: '30 Minutes',
    q9: ['Vocabulary and Common Words', 'Grammar Lessons', 'Interactive Quizzes'],
    q10: 'female_35',
  };

  assert.equal(areAllOnboardingMcqsAnswered(answers), true);

  const built = buildProfilePreferencesFromMcqs(answers, {
    fullName: 'Priya Dharshini',
    learnerAge: 20,
  });

  assert.equal(built.fullName, 'Priya Dharshini');
  assert.deepEqual(built.preferredLanguages, ['japanese', 'french']);
  assert.equal(built.preferredLanguages.includes('german'), false);
  assert.equal(built.explanationLanguage, 'bilingual');
  assert.equal(built.germanLevel, 'Intermediate');
  assert.deepEqual(built.knownLanguages, ['Tamil', 'English', 'Hindi']);
  assert.equal(built.collegeCourse, 'Engineering · BE ECE');
  assert.equal(built.dailyGoalXp, 80);
  assert.equal(built.teacherCharacter, 'female');
  assert.equal(built.teacherAge, 35);
  assert.equal(built.avatarId, 'female_35');

  let state = createInitialProgressState('spanish', '2026-12-15');
  state = setCoursePreferences(state, built.preferredLanguages, true);
  const visible = getVisibleCourses(COURSES, state);
  assert.deepEqual(
    visible.map((c) => c.id),
    ['japanese', 'french'],
  );

  // Even if learner chooses only Korean, completion works without adding German
  const koreanAnswers = {
    ...answers,
    q2: ['korean'],
  };
  const koreanBuilt = buildProfilePreferencesFromMcqs(koreanAnswers);
  assert.deepEqual(koreanBuilt.preferredLanguages, []);
  const koreanState = setCoursePreferences(
    { ...createInitialProgressState('spanish'), onboardingAnswers: koreanBuilt.onboardingAnswers },
    koreanBuilt.preferredLanguages,
    true,
  );
  assert.equal(koreanState.hasSelectedCourses, true);

  // Round-trip via localStorage preserves avatarId & all onboarding answers
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  saveProgressToStorage(mockStorage, { ...koreanState, avatarId: 'owl' }, 'user_a');
  const reloaded = loadProgressFromStorage(mockStorage, 'spanish', '2026-12-15', 'user_a');
  assert.equal(reloaded.hasSelectedCourses, true);
  assert.equal(reloaded.avatarId, 'owl');
  assert.deepEqual(reloaded.onboardingAnswers?.q2, ['korean']);
});

test('incomplete profile resumption detects only unanswered questions and never overwrites existing preferences', () => {
  const partialLegacy = hydrateOnboardingAnswersFromLegacyProfile({
    onboardingAnswers: {
      q1: 'Tamil',
      q2: ['spanish'],
      q3: 'A1 – Elementary',
      teacher: 'male_35',
    },
    preferredLanguages: ['spanish'],
    knownLanguages: ['Hindi'],
    collegeCourse: 'B.Tech CSE',
    teacherCharacter: 'male',
    teacherAge: 35,
    onboardingCompleted: false,
  });

  // q1, q2, q3, q4 (hydrated from knownLanguages), q10 (from teacher) are already satisfied
  assert.equal(partialLegacy.q1, 'Tamil');
  assert.deepEqual(partialLegacy.q2, ['spanish']);
  assert.equal(partialLegacy.q3, 'A1 – Elementary');
  assert.equal(partialLegacy.q4, 'Yes, I know one or more languages.');
  assert.deepEqual(partialLegacy.q4Languages, ['Hindi']);
  assert.equal(partialLegacy.q7CourseName, 'B.Tech CSE');
  assert.equal(partialLegacy.q10, 'male_35');

  const remaining = getUnansweredOnboardingQuestions(partialLegacy);
  assert.deepEqual(
    remaining.map((q) => q.id),
    ['q5', 'q6', 'q7', 'q8', 'q9'],
  );
});

test('personalization engine builds level-adapted plan, goal-based lesson recommendations, and Q9 study modules', () => {
  const frenchCourse = getCourseById('french');
  const emptyProgress = getLanguageProgress(createInitialProgressState('french'), 'french');

  const plan = buildPersonalisedDashboardPlan({
    course: frenchCourse,
    progress: emptyProgress,
    onboardingAnswers: {
      q1: 'Telugu',
      q2: ['french'],
      q3: 'A1 – Elementary',
      q4: 'No, I am a complete beginner.',
      q5: ['Job / Career', 'Language Certification / Exams'],
      q6: 'Postgraduate (PG)',
      q7: 'Management',
      q7CourseName: 'MBA',
      q8: '1 Hour',
      q9: ['Vocabulary and Common Words', 'Speaking and Pronunciation'],
      q10: 'solitaire',
    },
    germanLevel: 'Beginner',
    knownLanguages: [],
    dailyGoalXp: 120,
  });

  assert.equal(plan.nativeLanguageLabel, 'Telugu');
  assert.equal(plan.targetLanguagesLabel, 'French');
  assert.equal(plan.proficiencyLabel, 'A1 – Elementary');
  assert.equal(plan.difficultyTrackTitle, 'Elementary Bridge Track');
  assert.equal(plan.educationSummary, 'Postgraduate (PG) · MBA');
  assert.equal(plan.dailyGoalXp, 120);
  assert.equal(plan.recommendedLessons.length, 3);
  assert.equal(plan.recommendedLessons[0].unlocked, true);
  assert.deepEqual(
    plan.studyModules.map((m) => m.id),
    ['vocabulary', 'speaking'],
  );
});

test('first-time profile validator and setup builder remain functional', () => {
  assert.equal(
    isFirstTimeProfileValid({
      fullName: 'Aravind Kumar',
      learnerAge: 21,
      explanationLanguage: 'telugu',
      germanLevel: 'Complete Beginner',
      teacherCharacter: 'female',
      teacherAge: 35,
    }),
    true,
  );
  const built = buildProfilePreferencesFromSetup({
    fullName: 'Karthik Raja',
    learnerAge: 22,
    explanationLanguage: 'hindi',
    germanLevel: 'Beginner',
    teacherCharacter: 'female',
    teacherAge: 35,
    preferredLanguages: ['french'],
  });
  assert.deepEqual(built.preferredLanguages, ['french']);
  assert.equal(built.avatarId, 'female_35');
});

test('stripUndefinedDeep removes undefined keys while preserving Firestore serverTimestamp FieldValue', () => {
  const ts = serverTimestamp();
  const sanitized = stripUndefinedDeep({
    uid: 'user123',
    optional: undefined,
    nested: { a: 1, b: undefined },
    updatedAt: ts,
  });

  assert.equal('optional' in sanitized, false);
  assert.deepEqual(sanitized.nested, { a: 1 });
  assert.equal(sanitized.updatedAt instanceof FieldValue, true);
});
