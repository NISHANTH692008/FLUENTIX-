import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, getCourseById } from '../data/index';
import {
  PASS_THRESHOLD,
  computeCourseSummary,
  computeEffectiveStreak,
  computeTodayXp,
  createInitialProgressState,
  evaluateQuizSubmission,
  getEncouragementFeedback,
  getFlattenedLessons,
  getLanguageProgress,
  getNextAvailableLesson,
  getVisibleCourses,
  isLessonCompleted,
  isLessonUnlocked,
  loadProgressFromStorage,
  markItemPracticed,
  recordLessonAssessment,
  saveProgressToStorage,
  setCoursePreferences,
  updateFlashcardMastery,
  updateReminderPreferences,
} from './progression';
import { buildCourseFlashcards } from './flashcards';

test('all 4 courses have 90% passScore and every level unit ends with a topic_exam test', () => {
  assert.equal(COURSES.length, 4);
  assert.equal(PASS_THRESHOLD, 90);

  const requiredGrammarTopics = new Set([
    'Nouns',
    'Pronouns',
    'Verbs',
    'Adjectives',
    'Articles',
    'Singular & Plural',
    'Present, Past & Future Tense',
    'Sentence Structure',
    'Questions & Negative Sentences',
  ]);

  for (const course of COURSES) {
    assert.equal(course.units.length, 4, `${course.id} should have 4 stages`);
    for (const unit of course.units) {
      assert.ok(unit.lessons.length >= 2, `${unit.id} should teach & test`);
      const lastLesson = unit.lessons[unit.lessons.length - 1];
      assert.equal(
        lastLesson.type,
        'topic_exam',
        `${course.id} ${unit.id} must end with a level-end topic_exam`,
      );
    }

    const lessons = getFlattenedLessons(course);
    assert.ok(
      lessons.some((l) => l.type === 'alphabet' && (l.alphabetItems?.length ?? 0) > 0),
      `${course.id} should teach alphabet items`,
    );
    assert.ok(
      lessons.some((l) => l.type === 'vocabulary' && (l.vocabularyItems?.length ?? 0) > 0),
      `${course.id} should teach vocabulary items`,
    );
    assert.ok(
      lessons.some(
        (l) => l.type === 'sentence_formation' && (l.sentenceExercises?.length ?? 0) > 0,
      ),
      `${course.id} should teach sentence formation`,
    );

    const coveredTopics = new Set<string>();
    for (const lesson of lessons) {
      for (const sec of lesson.grammarSections ?? []) {
        coveredTopics.add(sec.topicTag);
      }
      assert.ok(lesson.quiz.length >= 4, `${lesson.id} must end with a quiz`);
      assert.equal(lesson.passScore, 90);
    }

    for (const reqTopic of requiredGrammarTopics) {
      assert.ok(
        coveredTopics.has(reqTopic),
        `${course.id} missing required grammar topic: ${reqTopic}`,
      );
    }

    if (course.id === 'spanish' || course.id === 'french' || course.id === 'german') {
      const taughtChars = new Set(
        lessons.flatMap((l) => (l.alphabetItems ?? []).map((item) => item.character)),
      );
      for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
        assert.ok(
          taughtChars.has(letter),
          `${course.id} missing alphabet letter ${letter} from A-Z`,
        );
      }

      for (const lesson of lessons) {
        for (const item of lesson.alphabetItems ?? []) {
          assert.ok(item.audioText.trim().length > 0, `${item.id} must have audioText`);
          assert.notEqual(
            item.audioText.toLowerCase(),
            item.exampleWord.word.toLowerCase(),
            `${item.id} audioText should pronounce the letter itself, not the example word "${item.exampleWord.word}"`,
          );
          assert.ok(
            item.exampleWord.audioText.trim().length > 0,
            `${item.id} exampleWord must keep its own audioText`,
          );
        }
      }
    } else if (course.id === 'japanese') {
      for (const lesson of lessons) {
        for (const item of lesson.alphabetItems ?? []) {
          assert.equal(
            item.audioText,
            item.character,
            `${item.id} audioText should pronounce the Hiragana character itself`,
          );
        }
      }
    }
  }
});

test('progressive unlock strictly requires >= 90% and rejects 80% score', () => {
  const spanish = getCourseById('spanish');
  const lessons = getFlattenedLessons(spanish);
  const first = lessons[0];
  const second = lessons[1];

  let state = createInitialProgressState('spanish', '2026-12-13');
  let langProgress = getLanguageProgress(state, 'spanish');

  assert.equal(isLessonUnlocked(spanish, langProgress, first.id), true);
  assert.equal(isLessonUnlocked(spanish, langProgress, second.id), false);

  // 80% score no longer passes under the 90% requirement
  state = recordLessonAssessment(
    state,
    'spanish',
    first.id,
    80,
    PASS_THRESHOLD,
    '2026-12-13T10:00:00',
    { lessonTitle: first.title, lessonType: first.type },
  );
  langProgress = getLanguageProgress(state, 'spanish');
  assert.equal(isLessonCompleted(langProgress, first.id), false);
  assert.equal(isLessonUnlocked(spanish, langProgress, second.id), false);
  assert.equal(langProgress.lessons[first.id].attempts, 1);
  assert.equal(state.totalXp, 0);

  // 90% score passes and unlocks the next lesson + awards XP & encouragement
  state = recordLessonAssessment(
    state,
    'spanish',
    first.id,
    90,
    PASS_THRESHOLD,
    '2026-12-13T10:05:00',
    { lessonTitle: first.title, lessonType: first.type },
  );
  langProgress = getLanguageProgress(state, 'spanish');
  assert.equal(isLessonCompleted(langProgress, first.id), true);
  assert.equal(isLessonUnlocked(spanish, langProgress, second.id), true);
  assert.equal(langProgress.lessons[first.id].attempts, 2);
  assert.equal(langProgress.lessons[first.id].bestScore, 90);
  assert.equal(getNextAvailableLesson(spanish, langProgress)?.id, second.id);
  assert.ok(state.totalXp >= 25);
  assert.equal(state.streakDays, 1);
  assert.ok(state.lastMilestone);
});

test('quiz evaluation grades accurately and enforces 90% threshold', () => {
  const spanish = getCourseById('spanish');
  const alpha1 = getFlattenedLessons(spanish)[0];
  const quiz = alpha1.quiz;

  // 4 out of 5 -> 80% -> FAIL under 90% rule
  const eightyAnswers: Record<string, string> = {};
  quiz.forEach((q, idx) => {
    eightyAnswers[q.id] = idx === 0 ? 'WRONG_CHOICE' : `  ${q.correctAnswer}  `;
  });

  const eightyResult = evaluateQuizSubmission(quiz, eightyAnswers);
  assert.equal(eightyResult.correctCount, 4);
  assert.equal(eightyResult.totalQuestions, 5);
  assert.equal(eightyResult.scorePercent, 80);
  assert.equal(eightyResult.passThreshold, 90);
  assert.equal(eightyResult.passed, false);
  assert.equal(eightyResult.items[0].isCorrect, false);
  assert.ok(eightyResult.items[0].explanationEnglish.length > 0);
  assert.ok(eightyResult.items[0].explanationTamil.length > 0);

  // 5 out of 5 -> 100% -> PASS
  const perfectAnswers: Record<string, string> = {};
  quiz.forEach((q) => {
    perfectAnswers[q.id] = ` ${q.correctAnswer} `;
  });
  const passResult = evaluateQuizSubmission(quiz, perfectAnswers);
  assert.equal(passResult.scorePercent, 100);
  assert.equal(passResult.passed, true);
});

test('daily streak, XP, encouragement messages, reminder preferences, and storage round-trip work offline', () => {
  const spanish = getCourseById('spanish');
  let state = createInitialProgressState('spanish', '2026-12-10');

  state = updateReminderPreferences(state, {
    reminderEnabled: true,
    reminderTime: '20:30',
    dailyGoalXp: 60,
  });

  // Day 1 study
  state = recordLessonAssessment(
    state,
    'spanish',
    'es-alpha-1',
    100,
    PASS_THRESHOLD,
    '2026-12-10T09:00:00',
    { lessonTitle: 'The Five Pure Vowels', lessonType: 'alphabet' },
  );
  assert.equal(state.streakDays, 1);
  assert.equal(state.todayXp, 35); // 25 base + 10 perfect bonus

  // Day 2 consecutive study (level exam)
  state = recordLessonAssessment(
    state,
    'spanish',
    'es-alpha-exam',
    100,
    PASS_THRESHOLD,
    '2026-12-11T09:00:00',
    {
      lessonTitle: 'Alphabet Mastery Exam',
      lessonType: 'topic_exam',
      stageName: 'Alphabet & Pure Sounds',
      isLevelComplete: true,
    },
  );
  assert.equal(state.streakDays, 2);
  assert.equal(state.todayXp, 60); // 50 exam + 10 perfect bonus
  assert.equal(state.totalXp, 95);
  assert.equal(state.lastMilestone?.isLevelComplete, true);

  // Effective streak on Dec 12 is still 2 (yesterday was studied), but todayXp is 0
  assert.equal(computeEffectiveStreak(state, '2026-12-12'), 2);
  assert.equal(computeTodayXp(state, '2026-12-12'), 0);

  // If Dec 12 is skipped, effective streak on Dec 13 resets to 0
  assert.equal(computeEffectiveStreak(state, '2026-12-13'), 0);

  // Bilingual encouragement check
  const praise = getEncouragementFeedback({
    passed: true,
    scorePercent: 100,
    isLevelComplete: true,
    stageName: 'Stage 1',
    streakDays: 2,
  });
  assert.ok(praise.headlineEnglish.includes('100%'));
  assert.ok(praise.headlineTamil.length > 0);

  // Storage round-trip on Dec 11 preserves XP, streak, and reminder settings
  state = markItemPracticed(state, 'spanish', 'es-alpha-1', 'es-char-a');
  state = updateFlashcardMastery(state, 'spanish', 'es-char-a', 'mastered', '2026-12-11T10:00:00');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  saveProgressToStorage(mockStorage, state);
  const restored = loadProgressFromStorage(mockStorage, 'spanish', '2026-12-11');
  assert.equal(restored.streakDays, 2);
  assert.equal(restored.todayXp, 65); // 60 + 5 flashcard XP
  assert.equal(restored.reminderTime, '20:30');
  assert.equal(restored.dailyGoalXp, 60);

  const langProgress = getLanguageProgress(restored, 'spanish');
  const summary = computeCourseSummary(spanish, langProgress);
  assert.equal(summary.completedLessons, 2);
  assert.equal(summary.masteredFlashcards, 1);

  const deck = buildCourseFlashcards(spanish, langProgress);
  assert.ok(deck.some((card) => card.id === 'es-char-a' && card.unlocked));
});

test('course preference selection filters visible courses on the dashboard and persists offline', () => {
  let state = createInitialProgressState('spanish', '2026-12-13');
  assert.equal(state.hasSelectedCourses, false);
  assert.deepEqual(state.selectedLanguageIds, []);

  // Single course selection (e.g., French only)
  state = setCoursePreferences(state, ['french']);
  assert.equal(state.hasSelectedCourses, true);
  assert.deepEqual(state.selectedLanguageIds, ['french']);
  assert.equal(state.activeLanguageId, 'french');

  let visible = getVisibleCourses(COURSES, state);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, 'french');

  // Multi-course selection (Spanish & German only) keeps activeLanguageId valid
  state = setCoursePreferences(state, ['spanish', 'german']);
  assert.deepEqual(state.selectedLanguageIds, ['spanish', 'german']);
  assert.equal(state.activeLanguageId, 'spanish');

  visible = getVisibleCourses(COURSES, state);
  assert.deepEqual(
    visible.map((c) => c.id),
    ['spanish', 'german'],
  );

  // Storage round-trip preserves course preferences
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  saveProgressToStorage(mockStorage, state);
  const restored = loadProgressFromStorage(mockStorage, 'spanish', '2026-12-13');
  assert.equal(restored.hasSelectedCourses, true);
  assert.deepEqual(restored.selectedLanguageIds, ['spanish', 'german']);

  // Legacy saved state with lesson history migrates cleanly without blocking dashboard
  store.set(
    'verba_academy_offline_progress_v1',
    JSON.stringify({
      activeLanguageId: 'japanese',
      languages: {
        japanese: {
          lessons: {
            'ja-hira-1': { lessonId: 'ja-hira-1', completed: true, bestScore: 100, attempts: 1, practicedItems: [] },
          },
          flashcards: {},
        },
      },
    }),
  );
  const legacyRestored = loadProgressFromStorage(mockStorage, 'spanish', '2026-12-13');
  assert.equal(legacyRestored.hasSelectedCourses, true);
  assert.deepEqual(legacyRestored.selectedLanguageIds, ['japanese']);
});

import { GERMAN_ALPHABET_WORDS, GERMAN_STARTER_ESSENTIALS } from '../data/germanAlphabetWords';

test('German course teaches 10 everyday essentials first, enriches A-Z with common words, and uses 20 MCQs per test', () => {
  assert.equal(GERMAN_STARTER_ESSENTIALS.length, 10);
  const essentialWords = GERMAN_STARTER_ESSENTIALS.map((w) => w.word);
  for (const reqWord of [
    'Hallo',
    'Danke',
    'Bitte',
    'Ja',
    'Nein',
    'Guten Morgen',
    'Guten Tag',
    'Guten Abend',
    'Tschüss',
    'Entschuldigung',
  ]) {
    assert.ok(essentialWords.includes(reqWord), `Missing starter essential German word: ${reqWord}`);
  }

  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const entries = GERMAN_ALPHABET_WORDS[letter];
    assert.ok(Array.isArray(entries) && entries.length >= 5, `Missing commonWords for ${letter}`);
    for (const entry of entries) {
      assert.ok(entry.englishMeaning.length > 0);
      assert.ok(entry.tamilMeaning.length > 0);
      assert.ok(entry.pronunciationEnglish.length > 0);
      assert.ok(entry.pronunciationTamil.length > 0);
      assert.ok(entry.exampleSentence.german.length > 0);
      assert.ok(entry.exampleSentence.english.length > 0);
      assert.ok(entry.exampleSentence.tamil.length > 0);
    }
  }

  const german = getCourseById('german');
  const germanLessons = getFlattenedLessons(german);
  assert.equal(germanLessons.length, 19);

  // Verify A through G are sequential individual lessons with 10 words strictly starting with each letter
  const expectedAtoG = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  expectedAtoG.forEach((letter, idx) => {
    const lesson = germanLessons[idx];
    assert.equal(lesson.id, `de-alpha-${letter.toLowerCase()}`);
    assert.equal(lesson.alphabetLetter, letter);
    assert.equal(lesson.alphabetItems?.length, 1);
    const words = lesson.alphabetItems?.[0]?.commonWords ?? [];
    assert.equal(words.length, 10, `Alphabet ${letter} must teach 10 words`);
    for (const w of words) {
      assert.ok(
        w.word.toUpperCase().startsWith(letter),
        `Word "${w.word}" in Alphabet ${letter} must start with ${letter}`,
      );
    }
  });

  for (const lesson of germanLessons) {
    assert.equal(
      lesson.quiz.length,
      20,
      `German lesson ${lesson.id} must have exactly 20 MCQ questions (has ${lesson.quiz.length})`,
    );
    assert.equal(lesson.passScore, 90);
    for (const q of lesson.quiz) {
      const opts = q.options ?? [];
      assert.equal(opts.length, 4, `${q.id} should have 4 options`);
      assert.ok(
        opts.includes(q.correctAnswer),
        `${q.id} correctAnswer "${q.correctAnswer}" must be in options`,
      );
      assert.ok(q.prompt.length > 0);
      assert.ok((q.tamilPrompt ?? '').length > 0);
      assert.ok(q.explanationEnglish.length > 0);
      assert.ok(q.explanationTamil.length > 0);
    }
  }

  // Test 17/20 = 85% FAIL vs 18/20 = 90% PASS and testHistory persistence
  const lesson1 = germanLessons[0]; // de-alpha-a
  const lesson2 = germanLessons[1]; // de-alpha-b
  const failAnswers: Record<string, string> = {};
  const passAnswers: Record<string, string> = {};

  lesson1.quiz.forEach((q, idx) => {
    failAnswers[q.id] = idx < 17 ? q.correctAnswer : 'WRONG_ANSWER';
    passAnswers[q.id] = idx < 18 ? q.correctAnswer : 'WRONG_ANSWER';
  });

  const failEval = evaluateQuizSubmission(lesson1.quiz, failAnswers, 90);
  assert.equal(failEval.scoreMarks, 17);
  assert.equal(failEval.totalMarks, 20);
  assert.equal(failEval.scorePercent, 85);
  assert.equal(failEval.passed, false);

  const passEval = evaluateQuizSubmission(lesson1.quiz, passAnswers, 90);
  assert.equal(passEval.scoreMarks, 18);
  assert.equal(passEval.totalMarks, 20);
  assert.equal(passEval.scorePercent, 90);
  assert.equal(passEval.passed, true);

  let state = createInitialProgressState('german', '2026-12-14');
  state = recordLessonAssessment(
    state,
    'german',
    lesson1.id,
    failEval.scorePercent,
    90,
    '2026-12-14T08:00:00',
    {
      lessonTitle: lesson1.title,
      lessonType: lesson1.type,
      scoreMarks: failEval.scoreMarks,
      totalMarks: failEval.totalMarks,
      questionIds: lesson1.quiz.map((q) => q.id),
    },
  );
  assert.equal(isLessonUnlocked(german, getLanguageProgress(state, 'german'), lesson2.id), false);
  const hist1 = state.testHistory ?? [];
  assert.equal(hist1.length, 1);
  assert.equal(hist1[0].passed, false);
  assert.equal(hist1[0].scoreMarks, 17);

  state = recordLessonAssessment(
    state,
    'german',
    lesson1.id,
    passEval.scorePercent,
    90,
    '2026-12-14T08:05:00',
    {
      lessonTitle: lesson1.title,
      lessonType: lesson1.type,
      scoreMarks: passEval.scoreMarks,
      totalMarks: passEval.totalMarks,
      questionIds: lesson1.quiz.map((q) => q.id),
    },
  );
  assert.equal(isLessonUnlocked(german, getLanguageProgress(state, 'german'), lesson2.id), true);
  const germanSummary = computeCourseSummary(german, getLanguageProgress(state, 'german'));
  assert.equal(germanSummary.wordsLearned, 10);
  assert.equal(germanSummary.currentAlphabet, 'Alphabet B');
  const hist2 = state.testHistory ?? [];
  assert.equal(hist2.length, 2);
  assert.equal(hist2[0].passed, true);
  assert.equal(hist2[0].scoreMarks, 18);
});

import {
  ALPHABET_WORDS_BY_COURSE,
  STARTER_ESSENTIALS_BY_COURSE,
} from '../data/alphabetVocabulary';

test('all supported languages (German, Spanish, French, Japanese) load separate 10-word-per-character Common Words databases', () => {
  const courseIds = ['german', 'spanish', 'french', 'japanese'] as const;

  for (const id of courseIds) {
    const course = getCourseById(id);
    assert.equal(course.id, id);

    const starter = STARTER_ESSENTIALS_BY_COURSE[id];
    assert.ok(starter, `Missing starter essentials for ${id}`);
    assert.equal(starter.essentials.length, 10, `${id} should have 10 starter essentials`);
    assert.ok(ALPHABET_WORDS_BY_COURSE[id], `Missing word bank for ${id}`);

    const alphaItems = getFlattenedLessons(course).flatMap(
      (lesson) => lesson.alphabetItems ?? [],
    );
    assert.ok(alphaItems.length > 0, `${id} must have alphabet items`);

    for (const item of alphaItems) {
      const words = item.commonWords ?? [];
      assert.equal(
        words.length,
        10,
        `${id} character "${item.character}" (${item.id}) must have 10 commonWords`,
      );
      for (const entry of words) {
        assert.ok(entry.word.trim().length > 0);
        assert.ok(entry.englishMeaning.trim().length > 0);
        assert.ok(entry.tamilMeaning.trim().length > 0);
        assert.ok(entry.pronunciationEnglish.trim().length > 0);
        assert.ok(entry.pronunciationTamil.trim().length > 0);
        assert.ok(entry.exampleSentence.german.trim().length > 0);
        assert.ok(entry.exampleSentence.english.trim().length > 0);
        assert.ok(entry.exampleSentence.tamil.trim().length > 0);
      }
    }
  }

  // Verify Spanish A-Z + Ñ + RR
  const spanishChars = new Set(
    getFlattenedLessons(getCourseById('spanish'))
      .flatMap((l) => l.alphabetItems ?? [])
      .map((item) => item.character),
  );
  for (const ch of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'Ñ', 'RR']) {
    assert.ok(spanishChars.has(ch), `Spanish missing ${ch}`);
  }

  // Verify French A-Z + É + È + Ç
  const frenchChars = new Set(
    getFlattenedLessons(getCourseById('french'))
      .flatMap((l) => l.alphabetItems ?? [])
      .map((item) => item.character),
  );
  for (const ch of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'É', 'È', 'Ç']) {
    assert.ok(frenchChars.has(ch), `French missing ${ch}`);
  }

  // Verify Japanese uses Japanese writing systems (Hiragana/Katakana/Kanji) and no Latin uppercase/lowercase casing
  const japaneseItems = getFlattenedLessons(getCourseById('japanese')).flatMap(
    (l) => l.alphabetItems ?? [],
  );
  const japaneseChars = new Set(japaneseItems.map((item) => item.character));
  for (const hira of ['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'け', 'こ']) {
    assert.ok(japaneseChars.has(hira), `Japanese missing Hiragana ${hira}`);
  }
  for (const item of japaneseItems) {
    assert.equal(item.uppercase, undefined, `Japanese ${item.character} must not force Latin uppercase`);
    assert.equal(item.lowercase, undefined, `Japanese ${item.character} must not force Latin lowercase`);
  }
  const allJapaneseWords = japaneseItems.flatMap((item) =>
    (item.commonWords ?? []).map((w) => w.word),
  );
  assert.ok(
    allJapaneseWords.some((w) => /[\u30A0-\u30FF]/.test(w)),
    'Japanese commonWords should include Katakana vocabulary',
  );
  assert.ok(
    allJapaneseWords.some((w) => /[\u4E00-\u9FAF]/.test(w)),
    'Japanese commonWords should include common Kanji vocabulary',
  );

  // Verify zero cross-contamination with German words in Spanish, French, and Japanese
  const germanStarterWords = new Set(
    STARTER_ESSENTIALS_BY_COURSE.german.essentials.map((e) => e.word),
  );
  for (const nonGerman of ['spanish', 'french', 'japanese'] as const) {
    for (const e of STARTER_ESSENTIALS_BY_COURSE[nonGerman].essentials) {
      assert.ok(
        !germanStarterWords.has(e.word),
        `${nonGerman} starter should not use German word "${e.word}"`,
      );
    }
    const germanLetterA = new Set(
      (ALPHABET_WORDS_BY_COURSE.german.A ?? []).map((w) => w.word),
    );
    const otherFirstWords =
      getFlattenedLessons(getCourseById(nonGerman))[0]?.alphabetItems?.[0]?.commonWords ?? [];
    for (const w of otherFirstWords) {
      assert.ok(
        !germanLetterA.has(w.word),
        `${nonGerman} should not load German word "${w.word}"`,
      );
    }
  }
});

