import type { AlphabetWordEntry, Lesson, QuizQuestion } from '../types/curriculum';

export interface LanguageQuizMeta {
  idPrefix: string;
  languageEnglish: string;
  languageTamil: string;
}

const LANGUAGE_META_BY_ID: Record<string, LanguageQuizMeta> = {
  german: { idPrefix: 'de', languageEnglish: 'German', languageTamil: 'ஜெர்மன்' },
  spanish: { idPrefix: 'es', languageEnglish: 'Spanish', languageTamil: 'ஸ்பானிஷ்' },
  french: { idPrefix: 'fr', languageEnglish: 'French', languageTamil: 'பிரெஞ்சு' },
  japanese: { idPrefix: 'ja', languageEnglish: 'Japanese', languageTamil: 'ஜப்பானிய' },
};

export function getLanguageQuizMeta(courseId: string): LanguageQuizMeta {
  return (
    LANGUAGE_META_BY_ID[courseId] ?? {
      idPrefix: courseId.slice(0, 2) || 'de',
      languageEnglish: 'Target',
      languageTamil: 'இலக்கு',
    }
  );
}

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFillBlankPrompt(sentence: string, word: string): string {
  const wholeWordRegex = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i');
  if (wholeWordRegex.test(sentence)) {
    return sentence.replace(wholeWordRegex, '_____');
  }
  const cleanWord = word.replace(/[!?.,¡¿。、「」]/g, '').trim();
  if (cleanWord.length >= 1 && sentence.includes(cleanWord)) {
    return sentence.replace(cleanWord, '_____');
  }
  const stem = cleanWord.slice(0, Math.max(3, cleanWord.length - 2));
  if (stem.length >= 2) {
    const stemRegex = new RegExp(`\\b${escapeRegExp(stem)}[\\p{L}]*`, 'iu');
    if (stemRegex.test(sentence)) {
      return sentence.replace(stemRegex, '_____');
    }
  }
  return `_____ — ${sentence}`;
}

function pickDistractors(
  words: AlphabetWordEntry[],
  targetIdx: number,
  extractor: (entry: AlphabetWordEntry) => string,
  count = 3,
): string[] {
  const targetVal = extractor(words[targetIdx]);
  const candidates: string[] = [];
  for (let offset = 1; offset < words.length; offset += 1) {
    const candidate = extractor(words[(targetIdx + offset) % words.length]);
    if (candidate !== targetVal && !candidates.includes(candidate)) {
      candidates.push(candidate);
    }
  }
  return fisherYatesShuffle(candidates).slice(0, count);
}

/**
 * Generates a 60-question bank (6 question types × 10 taught words) strictly
 * from the 10 words taught for a single character/letter in any supported language.
 */
export function buildAlphabetQuestionBank(
  letter: string,
  words: AlphabetWordEntry[],
  languageMeta: LanguageQuizMeta = LANGUAGE_META_BY_ID.german,
): QuizQuestion[] {
  const taughtWords = words.slice(0, 10);
  const bank: QuizQuestion[] = [];
  const lower = letter.toLowerCase().replace(/[^a-z0-9\u3040-\u309f\u30a0-\u30ff]/gi, '') || 'x';
  const langEn = languageMeta.languageEnglish;
  const langTa = languageMeta.languageTamil;
  const prefix = languageMeta.idPrefix;

  taughtWords.forEach((entry, idx) => {
    const num = idx + 1;

    // 1. Target word -> Tamil meaning
    const tamilOpts = fisherYatesShuffle([
      entry.tamilMeaning,
      ...pickDistractors(taughtWords, idx, (w) => w.tamilMeaning),
    ]);
    bank.push({
      id: `${prefix}-${lower}-wt-${num}`,
      type: 'word_to_tamil',
      prompt: `What is the Tamil meaning of the ${langEn} word "${entry.word}"?`,
      tamilPrompt: `"${entry.word}" என்ற ${langTa} சொல்லின் தமிழ் பொருள் என்ன?`,
      displayTarget: entry.word,
      audioText: entry.audioText,
      options: tamilOpts,
      correctAnswer: entry.tamilMeaning,
      explanationEnglish: `"${entry.word}" (${entry.pronunciationEnglish}) means "${entry.englishMeaning}" in English and "${entry.tamilMeaning}" in Tamil.`,
      explanationTamil: `"${entry.word}" (${entry.pronunciationTamil}) என்பதன் பொருள் "${entry.tamilMeaning}" (${entry.englishMeaning}).`,
    });

    // 2. Tamil meaning -> Target word
    const wordOpts2 = fisherYatesShuffle([
      entry.word,
      ...pickDistractors(taughtWords, idx, (w) => w.word),
    ]);
    bank.push({
      id: `${prefix}-${lower}-tw-${num}`,
      type: 'tamil_to_word',
      prompt: `Which ${langEn} word from ${letter} means "${entry.tamilMeaning}" (${entry.englishMeaning})?`,
      tamilPrompt: `"${entry.tamilMeaning}" (${entry.englishMeaning}) என்பதற்கான ${letter} ${langTa} சொல் எது?`,
      displayTarget: entry.tamilMeaning,
      audioText: entry.audioText,
      options: wordOpts2,
      correctAnswer: entry.word,
      explanationEnglish: `"${entry.tamilMeaning}" (${entry.englishMeaning}) translates to "${entry.word}" (${entry.pronunciationEnglish}).`,
      explanationTamil: `"${entry.tamilMeaning}" என்பதற்கான ${langTa} சொல் "${entry.word}" (${entry.pronunciationTamil}).`,
    });

    // 3. Select the correct target word
    const wordOpts3 = fisherYatesShuffle([
      entry.word,
      ...pickDistractors(taughtWords, idx, (w) => w.word),
    ]);
    bank.push({
      id: `${prefix}-${lower}-mc-${num}`,
      type: 'multiple_choice',
      prompt: `Select the correct ${langEn} word for "${entry.englishMeaning}" (${entry.tamilMeaning}).`,
      tamilPrompt: `"${entry.englishMeaning}" (${entry.tamilMeaning}) என்பதற்கான சரியான ${langTa} சொல்லைத் தேர்ந்தெடுக்கவும்.`,
      audioText: entry.audioText,
      options: wordOpts3,
      correctAnswer: entry.word,
      explanationEnglish: `The correct ${langEn} word is "${entry.word}" — pronounced ${entry.pronunciationEnglish}. Example: ${entry.exampleSentence.german}`,
      explanationTamil: `சரியான சொல் "${entry.word}" (${entry.pronunciationTamil}). உதாரணம்: ${entry.exampleSentence.german}`,
    });

    // 4. Fill in the missing word in a sentence
    const blanked = buildFillBlankPrompt(entry.exampleSentence.german, entry.word);
    const fillOpts = fisherYatesShuffle([
      entry.word,
      ...pickDistractors(taughtWords, idx, (w) => w.word),
    ]);
    bank.push({
      id: `${prefix}-${lower}-fb-${num}`,
      type: 'fill_blank',
      prompt: `Fill in the missing word: "${blanked}"`,
      tamilPrompt: `விடுபட்ட ${langTa} சொல்லை நிரப்புக: "${blanked}" (${entry.exampleSentence.tamil})`,
      displayTarget: blanked,
      audioText: entry.exampleSentence.audioText,
      options: fillOpts,
      correctAnswer: entry.word,
      explanationEnglish: `Complete sentence: "${entry.exampleSentence.german}" — "${entry.exampleSentence.english}".`,
      explanationTamil: `முழு வாக்கியம்: "${entry.exampleSentence.german}" — "${entry.exampleSentence.tamil}".`,
    });

    // 5. Choose the correct translation of a sentence
    const sentOpts = fisherYatesShuffle([
      entry.exampleSentence.tamil,
      ...pickDistractors(taughtWords, idx, (w) => w.exampleSentence.tamil),
    ]);
    bank.push({
      id: `${prefix}-${lower}-st-${num}`,
      type: 'sentence_translation',
      prompt: `Choose the correct Tamil translation of: "${entry.exampleSentence.german}"`,
      tamilPrompt: `"${entry.exampleSentence.german}" என்ற ${langTa} வாக்கியத்தின் சரியான தமிழ் மொழிபெயர்ப்பைத் தேர்ந்தெடுக்கவும்.`,
      displayTarget: entry.exampleSentence.german,
      audioText: entry.exampleSentence.audioText,
      options: sentOpts,
      correctAnswer: entry.exampleSentence.tamil,
      explanationEnglish: `"${entry.exampleSentence.german}" means "${entry.exampleSentence.english}" (${entry.exampleSentence.tamil}).`,
      explanationTamil: `"${entry.exampleSentence.german}" என்பதன் பொருள் "${entry.exampleSentence.tamil}".`,
    });

    // 6. Match target word with its English + Tamil meaning
    const matchTarget = `${entry.englishMeaning} · ${entry.tamilMeaning}`;
    const matchOpts = fisherYatesShuffle([
      matchTarget,
      ...pickDistractors(taughtWords, idx, (w) => `${w.englishMeaning} · ${w.tamilMeaning}`),
    ]);
    bank.push({
      id: `${prefix}-${lower}-mm-${num}`,
      type: 'match_meaning',
      prompt: `Match the ${langEn} word "${entry.word}" with its correct meaning.`,
      tamilPrompt: `"${entry.word}" என்ற ${langTa} சொல்லுடன் பொருந்தும் அர்த்தத்தைத் தேர்ந்தெடுக்கவும்.`,
      displayTarget: entry.word,
      audioText: entry.audioText,
      options: matchOpts,
      correctAnswer: matchTarget,
      explanationEnglish: `"${entry.word}" matches "${entry.englishMeaning} · ${entry.tamilMeaning}".`,
      explanationTamil: `"${entry.word}" என்பதன் பொருள் "${entry.tamilMeaning}" (${entry.englishMeaning}).`,
    });
  });

  return bank;
}

/**
 * Builds a complete multi-character alphabet MCQ bank from all characters taught in a lesson
 * (works across Spanish, French, Japanese, and German).
 */
export function buildLessonAlphabetPool(
  courseId: string,
  lesson: Lesson,
): QuizQuestion[] {
  const meta = getLanguageQuizMeta(courseId);
  const items = lesson.alphabetItems ?? [];
  const generated: QuizQuestion[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const words = item.commonWords ?? [];
    if (words.length >= 4) {
      const charBank = buildAlphabetQuestionBank(item.character, words, meta);
      for (const q of charBank) {
        if (!seenIds.has(q.id) && (q.options?.length ?? 0) === 4) {
          seenIds.add(q.id);
          generated.push(q);
        }
      }
    }
  }

  return generated;
}

export function shuffleQuizQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  return fisherYatesShuffle(questions).map((q) => ({
    ...q,
    options: q.options ? fisherYatesShuffle(q.options) : undefined,
  }));
}

export function selectRandomizedQuizQuestions(
  bank: QuizQuestion[],
  count = 20,
  previousQuestionIds: string[] = [],
): QuizQuestion[] {
  if (bank.length <= count) {
    return shuffleQuizQuestions(bank);
  }
  const prevSet = new Set(previousQuestionIds);
  const freshPool = fisherYatesShuffle(bank.filter((q) => !prevSet.has(q.id)));
  const fallbackPool = fisherYatesShuffle(bank.filter((q) => prevSet.has(q.id)));
  const combined = [...freshPool, ...fallbackPool].slice(0, count);
  return shuffleQuizQuestions(combined);
}

export function buildRandomizedQuizForLesson(
  lesson: Lesson,
  previousQuestionIds: string[] = [],
  courseId?: string,
): QuizQuestion[] {
  if (lesson.alphabetLetter && lesson.alphabetItems?.[0]?.commonWords?.length) {
    const inferredCourse = courseId ?? (lesson.id.startsWith('de-') ? 'german' : 'german');
    const bank = buildAlphabetQuestionBank(
      lesson.alphabetLetter,
      lesson.alphabetItems[0].commonWords,
      getLanguageQuizMeta(inferredCourse),
    );
    return selectRandomizedQuizQuestions(bank, 20, previousQuestionIds);
  }

  if (lesson.type === 'alphabet' && lesson.alphabetItems?.some((item) => (item.commonWords?.length ?? 0) >= 4)) {
    const inferredCourse =
      courseId ??
      (lesson.id.startsWith('es-')
        ? 'spanish'
        : lesson.id.startsWith('fr-')
        ? 'french'
        : lesson.id.startsWith('ja-')
        ? 'japanese'
        : 'german');
    const generatedPool = buildLessonAlphabetPool(inferredCourse, lesson);
    const mergedPool = [...lesson.quiz];
    const usedIds = new Set(mergedPool.map((q) => q.id));
    for (const q of generatedPool) {
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        mergedPool.push(q);
      }
    }
    return selectRandomizedQuizQuestions(mergedPool, 20, previousQuestionIds);
  }

  const baseCount = Math.min(20, lesson.quiz.length);
  return selectRandomizedQuizQuestions(lesson.quiz, baseCount, previousQuestionIds);
}
