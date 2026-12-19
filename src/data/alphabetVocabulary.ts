import type {
  AlphabetCharacterItem,
  AlphabetWordEntry,
  LanguageCourse,
} from '../types/curriculum';
import {
  GERMAN_ALPHABET_WORDS,
  GERMAN_STARTER_ESSENTIALS,
} from './germanAlphabetWords';
import {
  SPANISH_ALPHABET_WORDS,
  SPANISH_STARTER_ESSENTIALS,
} from './spanishAlphabetWords';
import {
  FRENCH_ALPHABET_WORDS,
  FRENCH_STARTER_ESSENTIALS,
} from './frenchAlphabetWords';
import {
  JAPANESE_ALPHABET_WORDS,
  JAPANESE_STARTER_ESSENTIALS,
} from './japaneseAlphabetWords';

export interface CourseStarterEssentialsMeta {
  languageName: string;
  scriptKind: 'latin' | 'japanese';
  essentials: AlphabetWordEntry[];
  tabLabel: string;
  eyebrow: string;
  heading: string;
  descriptionEnglish: string;
  descriptionTamil: string;
  sampleText: string;
}

/**
 * Separate vocabulary dictionaries per supported learning language.
 * Never falls back to German for Spanish, French, or Japanese.
 */
export const ALPHABET_WORDS_BY_COURSE: Record<
  string,
  Record<string, AlphabetWordEntry[]>
> = {
  german: GERMAN_ALPHABET_WORDS,
  spanish: SPANISH_ALPHABET_WORDS,
  french: FRENCH_ALPHABET_WORDS,
  japanese: JAPANESE_ALPHABET_WORDS,
};

export const STARTER_ESSENTIALS_BY_COURSE: Record<
  string,
  CourseStarterEssentialsMeta
> = {
  german: {
    languageName: 'German',
    scriptKind: 'latin',
    essentials: GERMAN_STARTER_ESSENTIALS,
    tabLabel: 'Step 1 · 10 Common Everyday Words First (Hallo, Danke...)',
    eyebrow: 'First Words Every German Beginner Speaks',
    heading: '10 Essential Everyday German Phrases',
    descriptionEnglish:
      'Master Hallo, Danke, Bitte, Ja, Nein, Guten Morgen, Guten Tag, Guten Abend, Tschüss & Entschuldigung first!',
    descriptionTamil:
      'முதலில் அன்றாடம் பேசும் 10 முக்கிய ஜெர்மன் சொற்களையும் உச்சரிப்பையும் கற்போம்!',
    sampleText: 'Hallo! Danke! Bitte! Guten Morgen!',
  },
  spanish: {
    languageName: 'Spanish',
    scriptKind: 'latin',
    essentials: SPANISH_STARTER_ESSENTIALS,
    tabLabel: 'Step 1 · 10 Common Everyday Words First (Hola, Gracias...)',
    eyebrow: 'First Words Every Spanish Beginner Speaks',
    heading: '10 Essential Everyday Spanish Phrases',
    descriptionEnglish:
      'Master Hola, Gracias, Por favor, Sí, No, Buenos días, Buenas tardes, Buenas noches, Adiós & Perdón first!',
    descriptionTamil:
      'முதலில் அன்றாடம் பேசும் 10 முக்கிய ஸ்பானிஷ் சொற்களையும் உச்சரிப்பையும் கற்போம்!',
    sampleText: '¡Hola! ¡Gracias! Por favor. ¡Buenos días!',
  },
  french: {
    languageName: 'French',
    scriptKind: 'latin',
    essentials: FRENCH_STARTER_ESSENTIALS,
    tabLabel: 'Step 1 · 10 Common Everyday Words First (Bonjour, Merci...)',
    eyebrow: 'First Words Every French Beginner Speaks',
    heading: '10 Essential Everyday French Phrases',
    descriptionEnglish:
      "Master Bonjour, Merci, S'il vous plaît, Oui, Non, Bonne journée, Bonsoir, Au revoir, Excusez-moi & Ça va ? first!",
    descriptionTamil:
      'முதலில் அன்றாடம் பேசும் 10 முக்கிய பிரெஞ்சு சொற்களையும் உச்சரிப்பையும் கற்போம்!',
    sampleText: 'Bonjour ! Merci ! Au revoir ! Ça va ?',
  },
  japanese: {
    languageName: 'Japanese',
    scriptKind: 'japanese',
    essentials: JAPANESE_STARTER_ESSENTIALS,
    tabLabel: 'Step 1 · 10 Common Everyday Phrases First (こんにちは, ありがとう...)',
    eyebrow: 'First Expressions Every Japanese Beginner Speaks',
    heading: '10 Essential Everyday Japanese Phrases',
    descriptionEnglish:
      'Master こんにちは, ありがとう, お願いします, はい, いいえ, おはよう, こんばんは, さようなら, すみません & どうぞ using Hiragana and Kanji!',
    descriptionTamil:
      'முதலில் அன்றாடம் பேசும் 10 முக்கிய ஜப்பானிய சொற்களையும் உச்சரிப்பையும் கற்போம்!',
    sampleText: 'こんにちは。ありがとう。お願いします。おはよう！',
  },
};

function enrichCourseAlphabetItem(
  courseId: string,
  item: AlphabetCharacterItem,
  wordBank: Record<string, AlphabetWordEntry[]>,
): AlphabetCharacterItem {
  if (courseId === 'japanese') {
    const words = wordBank[item.character];
    return {
      ...item,
      commonWords: words ?? item.commonWords,
    };
  }

  const upper = item.uppercase ?? item.character.toUpperCase();
  const lower =
    item.lowercase ??
    (item.character === 'ß' ? 'ß' : item.character.toLowerCase());
  const words = wordBank[item.character] ?? wordBank[upper];

  return {
    ...item,
    uppercase: upper,
    lowercase: lower,
    commonWords: words ?? item.commonWords,
  };
}

/**
 * Attaches each language's dedicated Common Words vocabulary to its alphabet lessons
 * without cross-contaminating languages or forcing Latin A-Z casing onto Japanese.
 */
export function enrichCourseWithAlphabetWords(
  rawCourse: LanguageCourse,
): LanguageCourse {
  const wordBank = ALPHABET_WORDS_BY_COURSE[rawCourse.id];
  if (!wordBank) {
    return rawCourse;
  }

  return {
    ...rawCourse,
    units: rawCourse.units.map((unit) => ({
      ...unit,
      lessons: unit.lessons.map((lesson) => {
        if (!lesson.alphabetItems?.length) {
          return lesson;
        }
        return {
          ...lesson,
          alphabetItems: lesson.alphabetItems.map((item) =>
            enrichCourseAlphabetItem(rawCourse.id, item, wordBank),
          ),
        };
      }),
    })),
  };
}
