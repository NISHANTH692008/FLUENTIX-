export type LessonType =
  | 'alphabet'
  | 'vocabulary'
  | 'grammar'
  | 'sentence_formation'
  | 'topic_exam';

export type QuestionType =
  | 'sound_to_char'
  | 'char_to_sound'
  | 'multiple_choice'
  | 'recognition_writing'
  | 'listening_meaning'
  | 'sentence_order'
  | 'word_to_tamil'
  | 'tamil_to_word'
  | 'fill_blank'
  | 'sentence_translation'
  | 'match_meaning';

export type TeacherGender = 'male' | 'female';
export type TeacherAge = 25 | 35;
export type GermanLevel = 'Complete Beginner' | 'Beginner' | 'Intermediate';
export type ExplanationLanguage =
  | 'tamil'
  | 'english'
  | 'hindi'
  | 'telugu'
  | 'malayalam'
  | 'bilingual';
export type PlaybackSpeedRate = 0.7 | 0.85 | 1 | 1.15;

export interface AlphabetWordEntry {
  word: string;
  englishMeaning: string;
  tamilMeaning: string;
  pronunciationEnglish: string;
  pronunciationTamil: string;
  audioText: string;
  exampleSentence: {
    german: string;
    pronunciation: string;
    english: string;
    tamil: string;
    audioText: string;
  };
}

export interface AlphabetCharacterItem {
  id: string;
  character: string;
  uppercase?: string;
  lowercase?: string;
  pronunciation: string;
  pronunciationTamil?: string;
  phoneticGuide: string;
  audioText: string;
  englishExplanation: string;
  tamilExplanation: string;
  howToPronounceEnglish: string;
  howToPronounceTamil: string;
  strokeHint: string;
  exampleWord: {
    word: string;
    pronunciation: string;
    englishMeaning: string;
    tamilMeaning: string;
    audioText: string;
  };
  commonWords?: AlphabetWordEntry[];
}

export interface VocabularyItem {
  id: string;
  word: string;
  pronunciation: string;
  englishMeaning: string;
  tamilMeaning: string;
  partOfSpeech: string;
  audioText: string;
  teacherNoteEnglish: string;
  teacherNoteTamil: string;
  exampleSentence: {
    original: string;
    pronunciation: string;
    english: string;
    tamil: string;
    audioText: string;
  };
}

export interface GrammarExample {
  original: string;
  pronunciation: string;
  english: string;
  tamil: string;
  highlightNote: string;
  audioText: string;
}

export interface GrammarTopicSection {
  id: string;
  topicTag:
    | 'Nouns'
    | 'Pronouns'
    | 'Verbs'
    | 'Adjectives'
    | 'Articles'
    | 'Singular & Plural'
    | 'Present, Past & Future Tense'
    | 'Sentence Structure'
    | 'Questions & Negative Sentences';
  title: string;
  tamilTitle: string;
  explanationEnglish: string;
  explanationTamil: string;
  keyRuleEnglish: string;
  keyRuleTamil: string;
  examples: GrammarExample[];
}

export interface SentenceBuilderExercise {
  id: string;
  promptEnglish: string;
  promptTamil: string;
  grammarFocus: string;
  targetSentence: string;
  pronunciation: string;
  audioText: string;
  correctTokens: string[];
  distractorTokens: string[];
  explanationEnglish: string;
  explanationTamil: string;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  tamilPrompt?: string;
  displayTarget?: string;
  audioText?: string;
  options?: string[];
  correctAnswer: string;
  correctTokens?: string[];
  distractorTokens?: string[];
  explanationEnglish: string;
  explanationTamil: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  order: number;
  type: LessonType;
  alphabetLetter?: string;
  title: string;
  tamilTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  passScore: number;
  teachingIntroEnglish: string;
  teachingIntroTamil: string;
  alphabetItems?: AlphabetCharacterItem[];
  vocabularyItems?: VocabularyItem[];
  grammarSections?: GrammarTopicSection[];
  sentenceExercises?: SentenceBuilderExercise[];
  quiz: QuizQuestion[];
}

export interface CourseUnit {
  id: string;
  stageNumber: number;
  stageName: string;
  tamilStageName: string;
  description: string;
  lessons: Lesson[];
}

export interface LanguageCourse {
  id: string;
  name: string;
  nativeName: string;
  tamilName: string;
  speechLang: string;
  scriptLabel: string;
  levelRange: string;
  overviewEnglish: string;
  overviewTamil: string;
  units: CourseUnit[];
}

export interface LessonAttemptRecord {
  lessonId: string;
  completed: boolean;
  bestScore: number;
  lastScore: number;
  attempts: number;
  completedAt?: string;
  practicedItems: string[];
  lastQuestionIds?: string[];
}

export interface TestHistoryRecord {
  id: string;
  languageId: string;
  lessonId: string;
  lessonTitle: string;
  scoreMarks: number;
  totalMarks: number;
  scorePercent: number;
  passed: boolean;
  submittedAt: string;
}

export interface FlashcardMasteryRecord {
  cardId: string;
  status: 'new' | 'learning' | 'mastered';
  reviewCount: number;
  lastReviewedAt?: string;
}

export interface LanguageProgress {
  lessons: Record<string, LessonAttemptRecord>;
  flashcards: Record<string, FlashcardMasteryRecord>;
}

export interface EncouragementMilestone {
  lessonId: string;
  lessonTitle: string;
  languageId: string;
  scorePercent: number;
  xpEarned: number;
  streakDays: number;
  isLevelComplete: boolean;
  stageName?: string;
  headlineEnglish: string;
  headlineTamil: string;
  messageEnglish: string;
  messageTamil: string;
  achievedAt: string;
}

export interface AppProgressState {
  activeLanguageId: string;
  hasSelectedCourses: boolean;
  selectedLanguageIds: string[];
  fullName?: string;
  learnerAge?: number;
  germanLevel?: GermanLevel;
  collegeCourse?: string;
  knownLanguages?: string[];
  onboardingAnswers?: Record<string, string | string[]>;
  showTamilExplanations: boolean;
  explanationLanguage: ExplanationLanguage;
  teacherCharacter: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  hasSelectedTeacher?: boolean;
  playbackSpeed: PlaybackSpeedRate;
  speechRate: 'normal' | 'slow';
  voiceMode?: 'decent_teacher' | 'gentle_slow' | 'natural';
  totalXp: number;
  dailyGoalXp: number;
  todayXp: number;
  todayDate: string;
  streakDays: number;
  lastStudyDate?: string;
  studiedDates: string[];
  reminderEnabled: boolean;
  reminderTime: string;
  lastMilestone?: EncouragementMilestone;
  testHistory?: TestHistoryRecord[];
  languages: Record<string, LanguageProgress>;
}

export interface QuizSubmissionItem {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanationEnglish: string;
  explanationTamil: string;
}

export interface QuizEvaluationResult {
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  scoreMarks: number;
  totalMarks: number;
  passed: boolean;
  passThreshold: number;
  items: QuizSubmissionItem[];
}
