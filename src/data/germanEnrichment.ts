import type { AlphabetCharacterItem, LanguageCourse, Lesson } from '../types/curriculum';
import { GERMAN_ALPHABET_WORDS } from './germanAlphabetWords';
import { GERMAN_QUIZZES_20 } from './germanQuizzes20';
import {
  buildAlphabetQuestionBank,
  selectRandomizedQuizQuestions,
} from '../utils/alphabetQuizGenerator';

function enrichAlphabetItem(item: AlphabetCharacterItem): AlphabetCharacterItem {
  const upper = item.uppercase ?? item.character.toUpperCase();
  const lower =
    item.lowercase ??
    (item.character === 'ß' ? 'ß' : item.character.toLowerCase());
  const words = GERMAN_ALPHABET_WORDS[item.character] ?? GERMAN_ALPHABET_WORDS[upper];
  return {
    ...item,
    uppercase: upper,
    lowercase: lower,
    commonWords: words ?? item.commonWords,
  };
}

function splitAlphabetAToG(alphaLesson: Lesson): Lesson[] {
  const items = alphaLesson.alphabetItems ?? [];
  return items.map((rawItem, idx) => {
    const enriched = enrichAlphabetItem(rawItem);
    const letter = enriched.uppercase ?? enriched.character.toUpperCase();
    const words = enriched.commonWords ?? [];
    const bank = buildAlphabetQuestionBank(letter, words);
    const quiz = selectRandomizedQuizQuestions(bank, 20, []);

    return {
      id: `de-alpha-${letter.toLowerCase()}`,
      unitId: alphaLesson.unitId,
      order: idx + 1,
      type: 'alphabet',
      alphabetLetter: letter,
      title: `Alphabet ${letter} · 10 Common Words`,
      tamilTitle: `ஜெர்மன் எழுத்து ${letter} · 10 அன்றாட சொற்கள்`,
      subtitle:
        idx === 0
          ? 'Learn starter essentials, Alphabet A, 10 A-words, sentences & 20-MCQ test'
          : `Learn Alphabet ${letter}, 10 ${letter}-words, example sentences & 20-MCQ test`,
      estimatedMinutes: 8,
      passScore: 90,
      teachingIntroEnglish:
        idx === 0
          ? `Welcome to Alphabet A! Learn German starter greetings first, then master 10 common words starting with A, their everyday sentences, speaking practice, and score 18/20 (90%) to unlock Alphabet B.`
          : `Master Alphabet ${letter} (${letter}${letter.toLowerCase()})! Learn 10 everyday German words starting with ${letter}, practice each sentence aloud, and pass the 20-question randomized test with 90% (18/20).`,
      teachingIntroTamil:
        idx === 0
          ? `ஜெர்மன் எழுத்து A பாடத்திற்கு நல்வரவு! முதலில் அடிப்படை வாழ்த்துக்களைப் பார்த்து, பின்னர் A எழுத்தில் தொடங்கும் 10 சொற்களையும் வாக்கியங்களையும் கற்று 18/20 (90%) தேர்ச்சி பெற்று B-ஐத் திறக்கவும்.`
          : `ஜெர்மன் எழுத்து ${letter} (${letter}${letter.toLowerCase()}) பாடத்தைக் கற்கவும்! ${letter} எழுத்தில் தொடங்கும் 10 அன்றாடச் சொற்களையும் வாக்கியங்களையும் பயிற்சி செய்து 20 கேள்வித் தேர்வில் 90% (18/20) பெறவும்.`,
      alphabetItems: [enriched],
      quiz,
    };
  });
}

export function enrichGermanCourse(rawCourse: LanguageCourse): LanguageCourse {
  return {
    ...rawCourse,
    units: rawCourse.units.map((unit) => {
      if (unit.id !== 'de-unit-1') {
        return {
          ...unit,
          lessons: unit.lessons.map((lesson) => ({
            ...lesson,
            alphabetItems: lesson.alphabetItems?.map(enrichAlphabetItem),
            quiz: GERMAN_QUIZZES_20[lesson.id] ?? lesson.quiz,
          })),
        };
      }

      const expandedLessons: Lesson[] = [];
      let nextOrder = 1;

      for (const lesson of unit.lessons) {
        if (lesson.id === 'de-alpha-1' && lesson.alphabetItems?.length) {
          const splitLessons = splitAlphabetAToG(lesson);
          for (const sub of splitLessons) {
            expandedLessons.push({
              ...sub,
              order: nextOrder,
            });
            nextOrder += 1;
          }
        } else {
          expandedLessons.push({
            ...lesson,
            order: nextOrder,
            alphabetItems: lesson.alphabetItems?.map(enrichAlphabetItem),
            quiz: GERMAN_QUIZZES_20[lesson.id] ?? lesson.quiz,
          });
          nextOrder += 1;
        }
      }

      return {
        ...unit,
        lessons: expandedLessons,
      };
    }),
  };
}
