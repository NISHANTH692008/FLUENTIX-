import type { LanguageCourse, LanguageProgress } from '../types/curriculum';
import { getFlattenedLessons, isLessonUnlocked } from './progression';

export interface FlashcardDeckItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  category: 'Alphabet' | 'Vocabulary';
  frontMain: string;
  frontSub: string;
  pronunciation: string;
  englishMeaning: string;
  tamilMeaning: string;
  exampleOriginal?: string;
  exampleEnglish?: string;
  exampleTamil?: string;
  audioText: string;
  unlocked: boolean;
}

export function buildCourseFlashcards(
  course: LanguageCourse,
  progress: LanguageProgress,
): FlashcardDeckItem[] {
  const lessons = getFlattenedLessons(course);
  const cards: FlashcardDeckItem[] = [];

  for (const lesson of lessons) {
    const unlocked = isLessonUnlocked(course, progress, lesson.id);

    if (lesson.alphabetItems) {
      for (const item of lesson.alphabetItems) {
        cards.push({
          id: item.id,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          category: 'Alphabet',
          frontMain: item.character,
          frontSub: item.lowercase && item.lowercase !== item.character ? `Lowercase: ${item.lowercase}` : 'Character',
          pronunciation: `${item.pronunciation} (${item.phoneticGuide})`,
          englishMeaning: item.englishExplanation,
          tamilMeaning: item.tamilExplanation,
          exampleOriginal: `${item.exampleWord.word} (${item.exampleWord.pronunciation})`,
          exampleEnglish: item.exampleWord.englishMeaning,
          exampleTamil: item.exampleWord.tamilMeaning,
          audioText: item.audioText,
          unlocked,
        });
      }
    }

    if (lesson.vocabularyItems) {
      for (const item of lesson.vocabularyItems) {
        cards.push({
          id: item.id,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          category: 'Vocabulary',
          frontMain: item.word,
          frontSub: item.partOfSpeech,
          pronunciation: item.pronunciation,
          englishMeaning: item.englishMeaning,
          tamilMeaning: item.tamilMeaning,
          exampleOriginal: item.exampleSentence.original,
          exampleEnglish: item.exampleSentence.english,
          exampleTamil: item.exampleSentence.tamil,
          audioText: item.audioText,
          unlocked,
        });
      }
    }
  }

  return cards;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
