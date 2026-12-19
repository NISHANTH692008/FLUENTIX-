import type {
  ExplanationLanguage,
  GermanLevel,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import { isValidExplanationLanguage } from './multilingual';
import type { MascotVariant } from '../components/MascotIllustration';

export interface McqOption {
  value: string;
  label: string;
  tamilLabel?: string;
  detail?: string;
  avatarVariant?: MascotVariant;
}

export type OnboardingQuestionId =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9'
  | 'q10';

export interface OnboardingMcqQuestion {
  id: OnboardingQuestionId;
  category: string;
  questionEnglish: string;
  questionTamil: string;
  multiSelect?: boolean;
  options: McqOption[];
}

export type TeacherMcqValue =
  | 'male_25'
  | 'male_35'
  | 'female_25'
  | 'female_35'
  | 'owl'
  | 'solitaire';

export type OnboardingAnswersMap = Record<string, string | string[]>;

export const ALLOWED_COURSE_IDS = [
  'spanish',
  'japanese',
  'french',
  'german',
] as const;

export const ALLOWED_KNOWN_LANGUAGES = [
  'Tamil',
  'English',
  'Hindi',
  'Telugu',
  'Malayalam',
  'Kannada',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
  'Arabic',
  'Mandarin',
] as const;

export interface AvatarChoiceMeta {
  id: TeacherMcqValue;
  name: string;
  subtitle: string;
  teacherCharacter: TeacherGender;
  teacherAge: TeacherAge;
  portraitVariant: MascotVariant;
}

export const AVATAR_CHOICES: AvatarChoiceMeta[] = [
  {
    id: 'male_25',
    name: 'Herr Lukas',
    subtitle: 'Friendly Young Mentor · 25 yrs',
    teacherCharacter: 'male',
    teacherAge: 25,
    portraitVariant: 'male_teacher',
  },
  {
    id: 'female_25',
    name: 'Frau Clara',
    subtitle: 'Encouraging Coach · 25 yrs',
    teacherCharacter: 'female',
    teacherAge: 25,
    portraitVariant: 'female_teacher',
  },
  {
    id: 'male_35',
    name: 'Professor Lukas',
    subtitle: 'Senior Structured Guide · 35 yrs',
    teacherCharacter: 'male',
    teacherAge: 35,
    portraitVariant: 'male_teacher',
  },
  {
    id: 'female_35',
    name: 'Professor Clara',
    subtitle: 'Senior Warm Tutor · 35 yrs',
    teacherCharacter: 'female',
    teacherAge: 35,
    portraitVariant: 'female_teacher',
  },
  {
    id: 'owl',
    name: 'Professor Owl',
    subtitle: 'Wise FLUENTIX Mascot',
    teacherCharacter: 'male',
    teacherAge: 35,
    portraitVariant: 'owl',
  },
  {
    id: 'solitaire',
    name: 'Adelaide',
    subtitle: 'Polyglot Explorer Mascot',
    teacherCharacter: 'female',
    teacherAge: 25,
    portraitVariant: 'solitaire',
  },
];

export function formatTeacherMcqValue(
  gender: TeacherGender,
  age: TeacherAge,
): TeacherMcqValue {
  return `${gender}_${age}` as TeacherMcqValue;
}

export function parseTeacherMcqValue(
  raw: unknown,
): { teacherCharacter: TeacherGender; teacherAge: TeacherAge; avatarId: string } | null {
  const found = AVATAR_CHOICES.find((item) => item.id === raw);
  if (!found) return null;
  return {
    teacherCharacter: found.teacherCharacter,
    teacherAge: found.teacherAge,
    avatarId: found.id,
  };
}

export function getAvatarMeta(
  avatarId?: string,
  teacherCharacter: TeacherGender = 'male',
  teacherAge: TeacherAge = 25,
): AvatarChoiceMeta {
  const found = AVATAR_CHOICES.find((item) => item.id === avatarId);
  if (found) return found;
  const fallbackId = formatTeacherMcqValue(teacherCharacter, teacherAge);
  return AVATAR_CHOICES.find((item) => item.id === fallbackId) ?? AVATAR_CHOICES[0];
}

export const ONBOARDING_MCQS: OnboardingMcqQuestion[] = [
  {
    id: 'q1',
    category: 'Native Language',
    questionEnglish: 'What is your native language?',
    questionTamil: 'உங்கள் தாய்மொழி எது?',
    options: [
      { value: 'Tamil', label: 'Tamil', tamilLabel: 'தமிழ்' },
      { value: 'English', label: 'English', tamilLabel: 'ஆங்கிலம்' },
      { value: 'Hindi', label: 'Hindi', tamilLabel: 'हिन्दी' },
      { value: 'Telugu', label: 'Telugu', tamilLabel: 'తెలుగు' },
      { value: 'Malayalam', label: 'Malayalam', tamilLabel: 'മലയാളം' },
      { value: 'Kannada', label: 'Kannada', tamilLabel: 'ಕನ್ನಡ' },
      { value: 'Other', label: 'Other', tamilLabel: 'பிற மொழி (குறிப்பிடவும்)' },
    ],
  },
  {
    id: 'q2',
    category: 'Target Language',
    questionEnglish: 'Which language do you want to learn?',
    questionTamil: 'நீங்கள் எந்த மொழியைக் கற்க விரும்புகிறீர்கள்? (ஒன்றுக்கு மேற்பட்டவற்றையும் தேர்ந்தெடுக்கலாம்)',
    multiSelect: true,
    options: [
      {
        value: 'german',
        label: 'German',
        tamilLabel: 'Deutsch · ஜெர்மன்',
        detail: 'Full interactive curriculum (A–Z + Umlauts, vocabulary, grammar & 90% tests)',
      },
      {
        value: 'spanish',
        label: 'Spanish',
        tamilLabel: 'Español · ஸ்பானிஷ்',
        detail: 'Full interactive curriculum (A–Z + Ñ & RR, everyday words & grammar)',
      },
      {
        value: 'french',
        label: 'French',
        tamilLabel: 'Français · பிரெஞ்சு',
        detail: 'Full interactive curriculum (A–Z + accents, vocabulary & grammar)',
      },
      {
        value: 'japanese',
        label: 'Japanese',
        tamilLabel: '日本語 · ஜப்பானிய மொழி',
        detail: 'Full interactive curriculum (Hiragana, Katakana, common Kanji & SOV grammar)',
      },
      {
        value: 'korean',
        label: 'Korean',
        tamilLabel: '한국어 · கொரிய மொழி',
        detail: 'Goal track · Hangul & Korean beginner focus',
      },
      {
        value: 'english',
        label: 'English',
        tamilLabel: 'English · ஆங்கிலம்',
        detail: 'Goal track · Academic & career fluency focus',
      },
      {
        value: 'other',
        label: 'Other supported languages',
        tamilLabel: 'பிற மொழிகள்',
        detail: 'Specify another language you want to learn',
      },
    ],
  },
  {
    id: 'q3',
    category: 'Current Proficiency',
    questionEnglish: 'What is your current level in the selected language?',
    questionTamil: 'நீங்கள் தேர்ந்தெடுத்த மொழியில் தற்போது உங்கள் நிலை என்ன?',
    options: [
      {
        value: 'Complete Beginner',
        label: 'Complete Beginner',
        tamilLabel: 'முற்றிலும் புதியவர் (Zero முதல்)',
        detail: 'Starting completely from scratch with letters and sounds',
      },
      {
        value: 'A1 – Elementary',
        label: 'A1 – Elementary',
        tamilLabel: 'A1 – அடிப்படை நிலை',
        detail: 'Know basic greetings, numbers, and very simple phrases',
      },
      {
        value: 'A2 – Pre-Intermediate',
        label: 'A2 – Pre-Intermediate',
        tamilLabel: 'A2 – ஆரம்ப இடைநிலை',
        detail: 'Can read short sentences and handle routine everyday topics',
      },
      {
        value: 'B1 – Intermediate',
        label: 'B1 – Intermediate',
        tamilLabel: 'B1 – இடைநிலை',
        detail: 'Can communicate on familiar topics and study grammar structures',
      },
      {
        value: 'B2 – Upper Intermediate',
        label: 'B2 – Upper Intermediate',
        tamilLabel: 'B2 – மேல் இடைநிலை',
        detail: 'Comfortable reading detailed text and holding conversations',
      },
      {
        value: 'C1 – Advanced',
        label: 'C1 – Advanced',
        tamilLabel: 'C1 – மேம்பட்ட நிலை',
        detail: 'Fluent comprehension aiming for academic or professional mastery',
      },
      {
        value: 'C2 – Proficient',
        label: 'C2 – Proficient',
        tamilLabel: 'C2 – முழுத் திறன் நிலை',
        detail: 'Near-native precision and nuanced mastery practice',
      },
    ],
  },
  {
    id: 'q4',
    category: 'Foreign Languages Known',
    questionEnglish: 'Do you already know any other foreign languages?',
    questionTamil: 'உங்களுக்கு ஏற்கனவே பிற வெளிநாட்டு மொழிகள் எதுவும் தெரியுமா?',
    options: [
      {
        value: 'No, I am a complete beginner.',
        label: 'No, I am a complete beginner.',
        tamilLabel: 'இல்லை, நான் முற்றிலும் புதியவர்.',
      },
      {
        value: 'Yes, I know one or more languages.',
        label: 'Yes, I know one or more languages.',
        tamilLabel: 'ஆம், எனக்கு ஒன்று அல்லது அதற்கு மேற்பட்ட மொழிகள் தெரியும்.',
      },
    ],
  },
  {
    id: 'q5',
    category: 'Learning Purpose',
    questionEnglish: 'Why do you want to learn this language?',
    questionTamil: 'இந்த மொழியைக் கற்க விரும்புவதற்கான காரணம் என்ன? (ஒன்றுக்கு மேற்பட்டவற்றையும் தேர்ந்தெடுக்கலாம்)',
    multiSelect: true,
    options: [
      {
        value: 'College / University Studies',
        label: 'College / University Studies',
        tamilLabel: 'கல்லூரி / பல்கலைக்கழகப் படிப்பு',
      },
      {
        value: 'Higher Education Abroad',
        label: 'Higher Education Abroad',
        tamilLabel: 'வெளிநாட்டு உயர்கல்வி',
      },
      {
        value: 'Job / Career',
        label: 'Job / Career',
        tamilLabel: 'வேலை / தொழில் வாய்ப்பு',
      },
      {
        value: 'Travel',
        label: 'Travel',
        tamilLabel: 'பயணம்',
      },
      {
        value: 'Communication',
        label: 'Communication',
        tamilLabel: 'தினசரி உரையாடல்',
      },
      {
        value: 'Personal Interest',
        label: 'Personal Interest',
        tamilLabel: 'தனிப்பட்ட ஆர்வம்',
      },
      {
        value: 'Language Certification / Exams',
        label: 'Language Certification / Exams',
        tamilLabel: 'மொழிச் சான்றிதழ் / தேர்வுகள்',
      },
    ],
  },
  {
    id: 'q6',
    category: 'Education Level',
    questionEnglish: 'What is your current education level?',
    questionTamil: 'உங்கள் தற்போதைய கல்வி நிலை என்ன?',
    options: [
      { value: 'School Student', label: 'School Student', tamilLabel: 'பள்ளி மாணவர்' },
      { value: 'Diploma', label: 'Diploma', tamilLabel: 'டிப்ளமோ' },
      { value: 'Undergraduate (UG)', label: 'Undergraduate (UG)', tamilLabel: 'இளங்கலைப் பட்டப்படிப்பு (UG)' },
      { value: 'Postgraduate (PG)', label: 'Postgraduate (PG)', tamilLabel: 'முதுகலைப் பட்டப்படிப்பு (PG)' },
      { value: 'Working Professional', label: 'Working Professional', tamilLabel: 'பணியாற்றும் தொழில்முனைவோர் / ஊழியர்' },
      { value: 'Other', label: 'Other', tamilLabel: 'பிற நிலை' },
    ],
  },
  {
    id: 'q7',
    category: 'Course or Degree',
    questionEnglish: 'Which course or degree are you currently studying or planning to study?',
    questionTamil: 'நீங்கள் தற்போது படிக்கும் அல்லது படிக்கத் திட்டமிடும் படிப்பு / பட்டம் எது?',
    options: [
      { value: 'Engineering', label: 'Engineering', tamilLabel: 'பொறியியல் (Engineering)' },
      { value: 'Arts and Science', label: 'Arts and Science', tamilLabel: 'கலை மற்றும் அறிவியல்' },
      { value: 'Medical', label: 'Medical', tamilLabel: 'மருத்துவம்' },
      { value: 'Management', label: 'Management', tamilLabel: 'மேலாண்மை (Management)' },
      { value: 'Computer Science / IT', label: 'Computer Science / IT', tamilLabel: 'கணினி அறிவியல் / IT' },
      { value: 'Other', label: 'Other', tamilLabel: 'பிற படிப்பு' },
      { value: 'Not Currently Studying', label: 'Not Currently Studying', tamilLabel: 'தற்போது படிக்கவில்லை' },
    ],
  },
  {
    id: 'q8',
    category: 'Daily Study Time',
    questionEnglish: 'How much time can you spend learning every day?',
    questionTamil: 'தினமும் எவ்வளவு நேரம் கற்கச் செலவிட முடியும்?',
    options: [
      { value: '5 Minutes', label: '5 Minutes', tamilLabel: 'தினமும் 5 நிமிடங்கள் (20 XP இலக்கு)', detail: 'Quick daily warm-up · 20 XP goal' },
      { value: '10 Minutes', label: '10 Minutes', tamilLabel: 'தினமும் 10 நிமிடங்கள் (30 XP இலக்கு)', detail: 'Light daily streak · 30 XP goal' },
      { value: '15 Minutes', label: '15 Minutes', tamilLabel: 'தினமும் 15 நிமிடங்கள் (50 XP இலக்கு)', detail: 'Balanced steady progress · 50 XP goal' },
      { value: '30 Minutes', label: '30 Minutes', tamilLabel: 'தினமும் 30 நிமிடங்கள் (80 XP இலக்கு)', detail: 'Accelerated mastery · 80 XP goal' },
      { value: '1 Hour', label: '1 Hour', tamilLabel: 'தினமும் 1 மணி நேரம் (120 XP இலக்கு)', detail: 'Intensive fluency track · 120 XP goal' },
    ],
  },
  {
    id: 'q9',
    category: 'Learning Method',
    questionEnglish: 'What is your preferred learning method?',
    questionTamil: 'உங்களுக்குப் பிடித்த கற்றல் முறை எது? (ஒன்றுக்கு மேற்பட்டவற்றையும் தேர்ந்தெடுக்கலாம்)',
    multiSelect: true,
    options: [
      { value: 'Vocabulary and Common Words', label: 'Vocabulary and Common Words', tamilLabel: 'சொற்கள் & அன்றாடப் பயன்பாட்டுச் சொற்கள்' },
      { value: 'Grammar Lessons', label: 'Grammar Lessons', tamilLabel: 'இலக்கணப் பாடங்கள்' },
      { value: 'Speaking and Pronunciation', label: 'Speaking and Pronunciation', tamilLabel: 'பேச்சு & உச்சரிப்புப் பயிற்சி' },
      { value: 'Listening Practice', label: 'Listening Practice', tamilLabel: 'கேட்டல் பயிற்சி' },
      { value: 'Reading and Writing', label: 'Reading and Writing', tamilLabel: 'படித்தல் & எழுதுதல் பயிற்சி' },
      { value: 'Interactive Quizzes', label: 'Interactive Quizzes', tamilLabel: 'வினாடி-வினா & 90% தேர்வுகள்' },
      { value: 'All of These', label: 'All of These', tamilLabel: 'இவை அனைத்தும்' },
    ],
  },
  {
    id: 'q10',
    category: 'Learning Avatar',
    questionEnglish: 'Select your learning avatar / cartoon character.',
    questionTamil: 'உங்கள் கற்றல் கார்ட்டூன் அவதார் / ஆசிரியரைத் தேர்ந்தெடுக்கவும்.',
    options: AVATAR_CHOICES.map((avatar) => ({
      value: avatar.id,
      label: avatar.name,
      tamilLabel: avatar.subtitle,
      avatarVariant: avatar.portraitVariant,
    })),
  },
];

export interface FirstTimeProfileInput {
  fullName: string;
  learnerAge: number | string;
  explanationLanguage: ExplanationLanguage;
  germanLevel: GermanLevel;
  teacherCharacter: TeacherGender | '';
  teacherAge: TeacherAge | null;
}

export interface BuiltOnboardingPreferences {
  fullName: string;
  learnerAge: number;
  germanLevel: GermanLevel;
  teacherCharacter: TeacherGender;
  teacherAge: TeacherAge;
  avatarId: string;
  collegeCourse: string;
  knownLanguages: string[];
  preferredLanguages: string[];
  showTamilExplanations: boolean;
  explanationLanguage: ExplanationLanguage;
  dailyGoalXp: number;
  reminderTime: string;
  onboardingAnswers: OnboardingAnswersMap;
}

export function isMcqAnswered(
  question: OnboardingMcqQuestion,
  answer: string | string[] | undefined,
  allAnswers?: OnboardingAnswersMap,
): boolean {
  if (question.multiSelect) {
    if (!Array.isArray(answer) || answer.length === 0) {
      return false;
    }
    const validSelected = answer.filter((val) =>
      question.options.some((opt) => opt.value === val),
    );
    if (validSelected.length === 0) {
      return false;
    }
    if (
      allAnswers &&
      question.id === 'q2' &&
      validSelected.includes('other') &&
      String(allAnswers.q2Other ?? '').trim().length < 2
    ) {
      return false;
    }
    return true;
  }

  if (typeof answer !== 'string' || answer.trim().length === 0) {
    return false;
  }
  const matchesOption = question.options.some((opt) => opt.value === answer);
  if (!matchesOption) {
    return false;
  }

  if (allAnswers) {
    if (question.id === 'q1' && answer === 'Other') {
      return String(allAnswers.q1Other ?? '').trim().length >= 2;
    }
    if (question.id === 'q4' && answer === 'Yes, I know one or more languages.') {
      const langs = Array.isArray(allAnswers.q4Languages) ? allAnswers.q4Languages : [];
      const custom = String(allAnswers.q4Other ?? '').trim();
      return langs.length > 0 || custom.length >= 2;
    }
    if (question.id === 'q6' && answer === 'Other') {
      return String(allAnswers.q6Other ?? '').trim().length >= 2;
    }
    if (question.id === 'q7' && answer === 'Other') {
      return String(allAnswers.q7CourseName ?? '').trim().length >= 2;
    }
  }

  return true;
}

export function areAllOnboardingMcqsAnswered(answers: OnboardingAnswersMap): boolean {
  return ONBOARDING_MCQS.every((q) => isMcqAnswered(q, answers[q.id], answers));
}

export function getUnansweredOnboardingQuestions(
  answers: OnboardingAnswersMap,
): OnboardingMcqQuestion[] {
  return ONBOARDING_MCQS.filter((q) => !isMcqAnswered(q, answers[q.id], answers));
}

export function hydrateOnboardingAnswersFromLegacyProfile(input: {
  onboardingAnswers?: OnboardingAnswersMap;
  preferredLanguages?: string[];
  knownLanguages?: string[];
  collegeCourse?: string;
  teacherCharacter?: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  hasSelectedTeacher?: boolean;
  onboardingCompleted?: boolean;
}): OnboardingAnswersMap {
  const raw = input.onboardingAnswers ?? {};
  const result: OnboardingAnswersMap = {};

  const questionById = new Map(ONBOARDING_MCQS.map((q) => [q.id, q]));

  // Preserve valid answers in the new Q1-Q10 format + follow-up keys
  for (const q of ONBOARDING_MCQS) {
    const val = raw[q.id];
    if (q.multiSelect && Array.isArray(val)) {
      const validVals = val.filter((v) => q.options.some((opt) => opt.value === v));
      if (validVals.length > 0) {
        result[q.id] = validVals;
      }
    } else if (!q.multiSelect && typeof val === 'string') {
      if (q.options.some((opt) => opt.value === val)) {
        result[q.id] = val;
      }
    }
  }

  for (const extraKey of ['q1Other', 'q2Other', 'q4Other', 'q6Other', 'q7CourseName']) {
    if (typeof raw[extraKey] === 'string' && raw[extraKey].trim().length > 0) {
      result[extraKey] = raw[extraKey].trim();
    }
  }
  if (Array.isArray(raw.q4Languages) && raw.q4Languages.length > 0) {
    result.q4Languages = raw.q4Languages.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }

  // Hydrate Q2 from explicit preferredLanguages (never auto-select German)
  const q2Meta = questionById.get('q2');
  if (!result.q2 && Array.isArray(input.preferredLanguages) && input.preferredLanguages.length > 0 && q2Meta) {
    const validCourses = input.preferredLanguages.filter((id) =>
      q2Meta.options.some((opt) => opt.value === id),
    );
    if (validCourses.length > 0) {
      result.q2 = validCourses;
    }
  }

  // Hydrate Q4 from legacy knownLanguages if user already saved them
  if (!result.q4 && Array.isArray(input.knownLanguages) && input.knownLanguages.length > 0) {
    result.q4 = 'Yes, I know one or more languages.';
    result.q4Languages = input.knownLanguages.filter(Boolean);
  }

  // Preserve legacy Q1/collegeCourse string as Q7 course name hint without marking Q1/Q7 prematurely
  if (
    !result.q7CourseName &&
    typeof input.collegeCourse === 'string' &&
    input.collegeCourse.trim().length >= 2 &&
    input.collegeCourse !== 'College Student' &&
    input.collegeCourse !== 'Independent Learner'
  ) {
    result.q7CourseName = input.collegeCourse.trim();
  }

  // Hydrate Q10 from avatarId, legacy `teacher` answer, or explicitly chosen teacherCharacter
  if (!result.q10) {
    if (parseTeacherMcqValue(input.avatarId)) {
      result.q10 = input.avatarId as string;
    } else if (parseTeacherMcqValue(raw.teacher)) {
      result.q10 = raw.teacher as string;
    } else if (
      (input.onboardingCompleted || input.hasSelectedTeacher) &&
      (input.teacherCharacter === 'male' || input.teacherCharacter === 'female')
    ) {
      result.q10 = formatTeacherMcqValue(
        input.teacherCharacter,
        input.teacherAge === 35 ? 35 : 25,
      );
    }
  }

  return result;
}

export function mapNativeLanguageToExplanationLang(nativeLang: string): ExplanationLanguage {
  switch (nativeLang) {
    case 'Tamil':
      return 'bilingual';
    case 'Hindi':
      return 'hindi';
    case 'Telugu':
      return 'telugu';
    case 'Malayalam':
      return 'malayalam';
    case 'English':
    case 'Kannada':
    default:
      return 'english';
  }
}

export function mapCefrToGermanLevel(cefrOrLevel: string): GermanLevel {
  if (cefrOrLevel === 'A1 – Elementary' || cefrOrLevel === 'A2 – Pre-Intermediate' || cefrOrLevel === 'Beginner') {
    return 'Beginner';
  }
  if (
    cefrOrLevel === 'B1 – Intermediate' ||
    cefrOrLevel === 'B2 – Upper Intermediate' ||
    cefrOrLevel === 'C1 – Advanced' ||
    cefrOrLevel === 'C2 – Proficient' ||
    cefrOrLevel === 'Intermediate'
  ) {
    return 'Intermediate';
  }
  return 'Complete Beginner';
}

export function mapDailyStudyTimeToXp(studyTime: string): number {
  switch (studyTime) {
    case '5 Minutes':
      return 20;
    case '10 Minutes':
      return 30;
    case '15 Minutes':
      return 50;
    case '30 Minutes':
      return 80;
    case '1 Hour':
      return 120;
    default:
      return 50;
  }
}

export function isFirstTimeProfileValid(input: FirstTimeProfileInput): boolean {
  if (typeof input.fullName !== 'string' || input.fullName.trim().length < 2) {
    return false;
  }
  const ageNum = Number(input.learnerAge);
  if (!Number.isFinite(ageNum) || ageNum < 5 || ageNum > 100) {
    return false;
  }
  if (!isValidExplanationLanguage(input.explanationLanguage)) {
    return false;
  }
  if (
    input.germanLevel !== 'Complete Beginner' &&
    input.germanLevel !== 'Beginner' &&
    input.germanLevel !== 'Intermediate'
  ) {
    return false;
  }
  if (input.teacherCharacter !== 'male' && input.teacherCharacter !== 'female') {
    return false;
  }
  if (input.teacherAge !== 25 && input.teacherAge !== 35) {
    return false;
  }
  return true;
}

export function buildProfilePreferencesFromSetup(
  input: FirstTimeProfileInput & {
    preferredLanguages?: string[];
    collegeCourse?: string;
    knownLanguages?: string[];
    dailyGoalXp?: number;
    reminderTime?: string;
    avatarId?: string;
    onboardingAnswers?: OnboardingAnswersMap;
  },
): BuiltOnboardingPreferences {
  const fullName = input.fullName.trim().slice(0, 80) || 'FLUENTIX Learner';
  const parsedAge = Number(input.learnerAge);
  const learnerAge =
    Number.isFinite(parsedAge) && parsedAge >= 5 && parsedAge <= 100
      ? Math.round(parsedAge)
      : 20;

  const explanationLanguage: ExplanationLanguage = isValidExplanationLanguage(
    input.explanationLanguage,
  )
    ? input.explanationLanguage
    : 'bilingual';

  const germanLevel: GermanLevel =
    input.germanLevel === 'Beginner' || input.germanLevel === 'Intermediate'
      ? input.germanLevel
      : 'Complete Beginner';

  const teacherCharacter: TeacherGender =
    input.teacherCharacter === 'female' ? 'female' : 'male';
  const teacherAge: TeacherAge = input.teacherAge === 35 ? 35 : 25;
  const avatarId = input.avatarId || formatTeacherMcqValue(teacherCharacter, teacherAge);

  const rawPreferred = Array.isArray(input.preferredLanguages)
    ? input.preferredLanguages.filter((id): id is string =>
        (ALLOWED_COURSE_IDS as readonly string[]).includes(id),
      )
    : [];
  const preferredLanguages = rawPreferred.slice(0, 4);

  const rawKnown = Array.isArray(input.knownLanguages)
    ? input.knownLanguages
        .map((lang) => (typeof lang === 'string' ? lang.trim() : ''))
        .filter((lang) => lang.length > 0)
    : [];
  const knownLanguages = rawKnown.slice(0, 10);

  const collegeCourse =
    typeof input.collegeCourse === 'string' && input.collegeCourse.trim().length >= 2
      ? input.collegeCourse.trim().slice(0, 100)
      : 'Independent Learner';

  const dailyGoalXp =
    typeof input.dailyGoalXp === 'number' &&
    input.dailyGoalXp >= 10 &&
    input.dailyGoalXp <= 500
      ? Math.round(input.dailyGoalXp)
      : 50;

  const reminderTime =
    typeof input.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(input.reminderTime.trim())
      ? input.reminderTime.trim()
      : '19:00';

  const mergedAnswers: OnboardingAnswersMap = {
    ...(input.onboardingAnswers ?? {}),
    q10: avatarId,
  };

  return {
    fullName,
    learnerAge,
    germanLevel,
    teacherCharacter,
    teacherAge,
    avatarId,
    collegeCourse,
    knownLanguages,
    preferredLanguages,
    showTamilExplanations: explanationLanguage !== 'english',
    explanationLanguage,
    dailyGoalXp,
    reminderTime,
    onboardingAnswers: mergedAnswers,
  };
}

export function buildProfilePreferencesFromMcqs(
  answers: OnboardingAnswersMap,
  profileOverrides?: Partial<FirstTimeProfileInput>,
): BuiltOnboardingPreferences {
  // Q1: Native Language -> Explanation Language
  const nativeLang = typeof answers.q1 === 'string' ? answers.q1 : 'English';
  const explanationLanguage: ExplanationLanguage = isValidExplanationLanguage(
    profileOverrides?.explanationLanguage,
  )
    ? profileOverrides.explanationLanguage
    : mapNativeLanguageToExplanationLang(nativeLang);
  const showTamilExplanations = explanationLanguage !== 'english';

  // Q2: Target Languages to Learn (never automatically select German!)
  const rawQ2 = Array.isArray(answers.q2)
    ? answers.q2
    : typeof answers.q2 === 'string' && answers.q2
    ? [answers.q2]
    : [];
  const preferredLanguages = rawQ2
    .filter((id): id is string => (ALLOWED_COURSE_IDS as readonly string[]).includes(id))
    .slice(0, 4);

  // Q3: Current Level
  const q3Level = typeof answers.q3 === 'string' ? answers.q3 : 'Complete Beginner';
  const germanLevel: GermanLevel =
    profileOverrides?.germanLevel === 'Beginner' ||
    profileOverrides?.germanLevel === 'Intermediate'
      ? profileOverrides.germanLevel
      : mapCefrToGermanLevel(q3Level);

  // Q4: Known foreign languages
  const q4Choice = typeof answers.q4 === 'string' ? answers.q4 : '';
  let knownLanguages: string[] = [];
  if (q4Choice === 'Yes, I know one or more languages.') {
    const selectedLangs = Array.isArray(answers.q4Languages)
      ? answers.q4Languages
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter(Boolean)
      : [];
    const customLangs =
      typeof answers.q4Other === 'string'
        ? answers.q4Other
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item.length >= 2)
        : [];
    knownLanguages = Array.from(new Set([...selectedLangs, ...customLangs])).slice(0, 10);
  }

  // Q7: Course / Degree + specific course name (e.g. BE ECE, CSE, B.Tech, MBA)
  const q7Category = typeof answers.q7 === 'string' ? answers.q7.trim() : '';
  const q7Specific = typeof answers.q7CourseName === 'string' ? answers.q7CourseName.trim() : '';
  const collegeCourse = (
    q7Specific.length >= 2 && q7Category && q7Category !== 'Other' && q7Category !== 'Not Currently Studying'
      ? `${q7Category} · ${q7Specific}`
      : q7Specific.length >= 2
      ? q7Specific
      : q7Category.length >= 2
      ? q7Category
      : 'Independent Learner'
  ).slice(0, 100);

  // Q8: Daily study time -> dailyGoalXp
  const q8Time = typeof answers.q8 === 'string' ? answers.q8 : '15 Minutes';
  const dailyGoalXp = mapDailyStudyTimeToXp(q8Time);

  // Q10: Avatar / Cartoon Character
  const parsedAvatar = parseTeacherMcqValue(answers.q10);
  const teacherCharacter: TeacherGender =
    parsedAvatar?.teacherCharacter ??
    (profileOverrides?.teacherCharacter === 'female' ? 'female' : 'male');
  const teacherAge: TeacherAge =
    parsedAvatar?.teacherAge ?? (profileOverrides?.teacherAge === 35 ? 35 : 25);
  const avatarId =
    parsedAvatar?.avatarId ?? formatTeacherMcqValue(teacherCharacter, teacherAge);

  // Sanitize all persisted answers for Firestore storage
  const sanitizedAnswers: OnboardingAnswersMap = {};
  const allowedKeys = [
    'q1',
    'q1Other',
    'q2',
    'q2Other',
    'q3',
    'q4',
    'q4Languages',
    'q4Other',
    'q5',
    'q6',
    'q6Other',
    'q7',
    'q7CourseName',
    'q8',
    'q9',
    'q10',
  ];
  for (const key of allowedKeys) {
    const val = answers[key];
    if (Array.isArray(val)) {
      const cleaned = val
        .map((v) => (typeof v === 'string' ? v.trim().slice(0, 80) : ''))
        .filter(Boolean)
        .slice(0, 10);
      if (cleaned.length > 0) {
        sanitizedAnswers[key] = cleaned;
      }
    } else if (typeof val === 'string' && val.trim().length > 0) {
      sanitizedAnswers[key] = val.trim().slice(0, 100);
    }
  }

  const fullName =
    typeof profileOverrides?.fullName === 'string' && profileOverrides.fullName.trim().length >= 2
      ? profileOverrides.fullName.trim().slice(0, 80)
      : 'FLUENTIX Learner';
  const parsedAge = Number(profileOverrides?.learnerAge);
  const learnerAge =
    Number.isFinite(parsedAge) && parsedAge >= 5 && parsedAge <= 100
      ? Math.round(parsedAge)
      : 20;

  return {
    fullName,
    learnerAge,
    germanLevel,
    teacherCharacter,
    teacherAge,
    avatarId,
    collegeCourse,
    knownLanguages,
    preferredLanguages,
    showTamilExplanations,
    explanationLanguage,
    dailyGoalXp,
    reminderTime: '19:00',
    onboardingAnswers: sanitizedAnswers,
  };
}
