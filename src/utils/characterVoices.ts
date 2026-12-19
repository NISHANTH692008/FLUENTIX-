import type {
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';

export type CharacterGender = 'male' | 'female' | 'neutral';

export type CharacterAgeGroup =
  | 'child'
  | 'teen'
  | 'young_adult'
  | 'middle_aged'
  | 'elderly';

export type CharacterSpecies =
  | 'human'
  | 'bird'
  | 'cat'
  | 'dog'
  | 'bear'
  | 'lion'
  | 'fox'
  | 'elephant'
  | 'monkey'
  | 'rabbit'
  | 'frog'
  | 'other_animal';

export type VoiceExpression =
  | 'teacher'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'funny'
  | 'story'
  | 'neutral';

export type VoiceToneMode = 'decent_teacher' | 'gentle_slow' | 'natural';

export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

export interface CartoonCharacterProfile {
  characterId: string;
  voiceId: string;
  displayName: string;
  gender: CharacterGender;
  ageYears: number;
  ageGroup: CharacterAgeGroup;
  species: CharacterSpecies;
  defaultExpression: VoiceExpression;
  pitchMultiplier: number;
  rateMultiplier: number;
  preferredVoiceSlot: number;
  description: string;
}

export interface CharacterMetadataInput {
  characterId?: string;
  name?: string;
  displayName?: string;
  gender?: CharacterGender;
  teacherGender?: TeacherGender;
  age?: number;
  ageYears?: number;
  teacherAge?: TeacherAge;
  ageGroup?: CharacterAgeGroup;
  species?: CharacterSpecies;
  animalType?: string;
  expression?: VoiceExpression;
  description?: string;
  tags?: string[];
}

export const CARTOON_CHARACTER_REGISTRY: Record<string, CartoonCharacterProfile> = {
  male_25: {
    characterId: 'male_25',
    voiceId: 'fluentix_voice_lukas_25',
    displayName: 'Herr Lukas',
    gender: 'male',
    ageYears: 25,
    ageGroup: 'young_adult',
    species: 'human',
    defaultExpression: 'teacher',
    pitchMultiplier: 1.0,
    rateMultiplier: 1.0,
    preferredVoiceSlot: 0,
    description: 'Young adult male mentor (clear, structured)',
  },
  male_35: {
    characterId: 'male_35',
    voiceId: 'fluentix_voice_lukas_35',
    displayName: 'Professor Lukas',
    gender: 'male',
    ageYears: 42,
    ageGroup: 'middle_aged',
    species: 'human',
    defaultExpression: 'teacher',
    pitchMultiplier: 0.94,
    rateMultiplier: 0.96,
    preferredVoiceSlot: 1,
    description: 'Middle-aged male professor (warm, authoritative)',
  },
  female_25: {
    characterId: 'female_25',
    voiceId: 'fluentix_voice_clara_25',
    displayName: 'Frau Clara',
    gender: 'female',
    ageYears: 25,
    ageGroup: 'young_adult',
    species: 'human',
    defaultExpression: 'happy',
    pitchMultiplier: 1.02,
    rateMultiplier: 1.01,
    preferredVoiceSlot: 0,
    description: 'Young adult female coach (encouraging, bright)',
  },
  female_35: {
    characterId: 'female_35',
    voiceId: 'fluentix_voice_clara_35',
    displayName: 'Professor Clara',
    gender: 'female',
    ageYears: 42,
    ageGroup: 'middle_aged',
    species: 'human',
    defaultExpression: 'teacher',
    pitchMultiplier: 0.95,
    rateMultiplier: 0.96,
    preferredVoiceSlot: 1,
    description: 'Middle-aged female instructor (composed, patient)',
  },
  owl: {
    characterId: 'owl',
    voiceId: 'fluentix_voice_professor_owl',
    displayName: 'Professor Owl',
    gender: 'male',
    ageYears: 68,
    ageGroup: 'elderly',
    species: 'bird',
    defaultExpression: 'story',
    pitchMultiplier: 0.91,
    rateMultiplier: 0.92,
    preferredVoiceSlot: 2,
    description: 'Elderly wise bird mascot with warm hoot-chirp cue',
  },
  solitaire: {
    characterId: 'solitaire',
    voiceId: 'fluentix_voice_adelaide',
    displayName: 'Adelaide',
    gender: 'female',
    ageYears: 23,
    ageGroup: 'young_adult',
    species: 'human',
    defaultExpression: 'funny',
    pitchMultiplier: 1.07,
    rateMultiplier: 1.05,
    preferredVoiceSlot: 2,
    description: 'Playful female explorer mascot',
  },
  child_boy: {
    characterId: 'child_boy',
    voiceId: 'fluentix_voice_child_leo',
    displayName: 'Leo',
    gender: 'male',
    ageYears: 8,
    ageGroup: 'child',
    species: 'human',
    defaultExpression: 'happy',
    pitchMultiplier: 1.05,
    rateMultiplier: 1.04,
    preferredVoiceSlot: 3,
    description: 'Cheerful young boy character',
  },
  child_girl: {
    characterId: 'child_girl',
    voiceId: 'fluentix_voice_child_mia',
    displayName: 'Mia',
    gender: 'female',
    ageYears: 8,
    ageGroup: 'child',
    species: 'human',
    defaultExpression: 'happy',
    pitchMultiplier: 1.06,
    rateMultiplier: 1.04,
    preferredVoiceSlot: 3,
    description: 'Cheerful young girl character',
  },
  teen_boy: {
    characterId: 'teen_boy',
    voiceId: 'fluentix_voice_teen_max',
    displayName: 'Max',
    gender: 'male',
    ageYears: 15,
    ageGroup: 'teen',
    species: 'human',
    defaultExpression: 'neutral',
    pitchMultiplier: 1.01,
    rateMultiplier: 1.03,
    preferredVoiceSlot: 4,
    description: 'Teenage male student character',
  },
  teen_girl: {
    characterId: 'teen_girl',
    voiceId: 'fluentix_voice_teen_sara',
    displayName: 'Sara',
    gender: 'female',
    ageYears: 15,
    ageGroup: 'teen',
    species: 'human',
    defaultExpression: 'happy',
    pitchMultiplier: 1.03,
    rateMultiplier: 1.03,
    preferredVoiceSlot: 4,
    description: 'Teenage female student character',
  },
  elderly_male: {
    characterId: 'elderly_male',
    voiceId: 'fluentix_voice_elderly_otto',
    displayName: 'Opa Otto',
    gender: 'male',
    ageYears: 72,
    ageGroup: 'elderly',
    species: 'human',
    defaultExpression: 'story',
    pitchMultiplier: 0.93,
    rateMultiplier: 0.9,
    preferredVoiceSlot: 5,
    description: 'Gentle elderly grandfather storyteller',
  },
  elderly_female: {
    characterId: 'elderly_female',
    voiceId: 'fluentix_voice_elderly_greta',
    displayName: 'Oma Greta',
    gender: 'female',
    ageYears: 70,
    ageGroup: 'elderly',
    species: 'human',
    defaultExpression: 'story',
    pitchMultiplier: 0.94,
    rateMultiplier: 0.91,
    preferredVoiceSlot: 5,
    description: 'Gentle elderly grandmother storyteller',
  },
  parrot_pip: {
    characterId: 'parrot_pip',
    voiceId: 'fluentix_voice_parrot_pip',
    displayName: 'Pip the Parrot',
    gender: 'female',
    ageYears: 18,
    ageGroup: 'young_adult',
    species: 'bird',
    defaultExpression: 'funny',
    pitchMultiplier: 1.08,
    rateMultiplier: 1.08,
    preferredVoiceSlot: 6,
    description: 'Bright expressive bird cartoon with cheerful chirps',
  },
  sparrow_sunny: {
    characterId: 'sparrow_sunny',
    voiceId: 'fluentix_voice_sparrow_sunny',
    displayName: 'Sunny the Sparrow',
    gender: 'female',
    ageYears: 9,
    ageGroup: 'child',
    species: 'bird',
    defaultExpression: 'happy',
    pitchMultiplier: 1.12,
    rateMultiplier: 1.06,
    preferredVoiceSlot: 7,
    description: 'Playful child songbird with bubbly tweets',
  },
  lion_leo: {
    characterId: 'lion_leo',
    voiceId: 'fluentix_voice_lion_leo',
    displayName: 'King Leo',
    gender: 'male',
    ageYears: 40,
    ageGroup: 'middle_aged',
    species: 'lion',
    defaultExpression: 'story',
    pitchMultiplier: 0.89,
    rateMultiplier: 0.94,
    preferredVoiceSlot: 6,
    description: 'Bold expressive lion cartoon voice',
  },
  bear_bruno: {
    characterId: 'bear_bruno',
    voiceId: 'fluentix_voice_bear_bruno',
    displayName: 'Bruno Bear',
    gender: 'male',
    ageYears: 45,
    ageGroup: 'middle_aged',
    species: 'bear',
    defaultExpression: 'story',
    pitchMultiplier: 0.84,
    rateMultiplier: 0.88,
    preferredVoiceSlot: 7,
    description: 'Warm, deep gentle bear cartoon voice',
  },
  cat_mimi: {
    characterId: 'cat_mimi',
    voiceId: 'fluentix_voice_cat_mimi',
    displayName: 'Mimi Cat',
    gender: 'female',
    ageYears: 22,
    ageGroup: 'young_adult',
    species: 'cat',
    defaultExpression: 'funny',
    pitchMultiplier: 1.06,
    rateMultiplier: 1.02,
    preferredVoiceSlot: 8,
    description: 'Clever, silky-voiced cat cartoon character',
  },
  fox_felix: {
    characterId: 'fox_felix',
    voiceId: 'fluentix_voice_fox_felix',
    displayName: 'Felix Fox',
    gender: 'male',
    ageYears: 16,
    ageGroup: 'teen',
    species: 'fox',
    defaultExpression: 'funny',
    pitchMultiplier: 1.04,
    rateMultiplier: 1.07,
    preferredVoiceSlot: 8,
    description: 'Witty, lively teenage fox cartoon character',
  },
  dog_baxter: {
    characterId: 'dog_baxter',
    voiceId: 'fluentix_voice_dog_baxter',
    displayName: 'Baxter Dog',
    gender: 'male',
    ageYears: 24,
    ageGroup: 'young_adult',
    species: 'dog',
    defaultExpression: 'happy',
    pitchMultiplier: 0.97,
    rateMultiplier: 1.05,
    preferredVoiceSlot: 9,
    description: 'Friendly energetic dog cartoon character',
  },
  elephant_ellie: {
    characterId: 'elephant_ellie',
    voiceId: 'fluentix_voice_elephant_ellie',
    displayName: 'Ellie Elephant',
    gender: 'female',
    ageYears: 65,
    ageGroup: 'elderly',
    species: 'elephant',
    defaultExpression: 'story',
    pitchMultiplier: 0.85,
    rateMultiplier: 0.85,
    preferredVoiceSlot: 9,
    description: 'Calm, gentle elderly elephant cartoon character',
  },
  monkey_milo: {
    characterId: 'monkey_milo',
    voiceId: 'fluentix_voice_monkey_milo',
    displayName: 'Milo Monkey',
    gender: 'male',
    ageYears: 9,
    ageGroup: 'child',
    species: 'monkey',
    defaultExpression: 'funny',
    pitchMultiplier: 1.1,
    rateMultiplier: 1.1,
    preferredVoiceSlot: 10,
    description: 'Playful bouncy child monkey cartoon character',
  },
  rabbit_ruby: {
    characterId: 'rabbit_ruby',
    voiceId: 'fluentix_voice_rabbit_ruby',
    displayName: 'Ruby Rabbit',
    gender: 'female',
    ageYears: 10,
    ageGroup: 'child',
    species: 'rabbit',
    defaultExpression: 'happy',
    pitchMultiplier: 1.11,
    rateMultiplier: 1.07,
    preferredVoiceSlot: 10,
    description: 'Sweet cheerful rabbit cartoon character',
  },
};

export function inferAgeGroupFromYears(age: number): CharacterAgeGroup {
  if (!Number.isFinite(age)) return 'young_adult';
  if (age < 13) return 'child';
  if (age < 20) return 'teen';
  if (age < 35) return 'young_adult';
  if (age < 60) return 'middle_aged';
  return 'elderly';
}

function defaultAgeForGroup(ageGroup: CharacterAgeGroup): number {
  switch (ageGroup) {
    case 'child':
      return 8;
    case 'teen':
      return 15;
    case 'young_adult':
      return 25;
    case 'middle_aged':
      return 42;
    case 'elderly':
      return 68;
  }
}

function hashSeed(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const BIRD_KEYWORDS = [
  'owl',
  'bird',
  'parrot',
  'sparrow',
  'eagle',
  'duck',
  'robin',
  'crow',
  'falcon',
  'canary',
  'pigeon',
  'penguin',
  'swan',
  'toucan',
  'cockatoo',
];

export function inferSpeciesFromText(text: string): CharacterSpecies {
  const lower = text.toLowerCase();
  if (BIRD_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower) || lower.includes(kw))) {
    return 'bird';
  }
  if (/\b(cat|kitten|kitty|feline|neko)\b/i.test(lower)) return 'cat';
  if (/\b(dog|puppy|pup|hound|canine)\b/i.test(lower)) return 'dog';
  if (/\b(bear|panda|grizzly|cub)\b/i.test(lower)) return 'bear';
  if (/\b(lion|tiger|panther|leopard)\b/i.test(lower)) return 'lion';
  if (/\b(fox|wolf)\b/i.test(lower)) return 'fox';
  if (/\b(elephant|mammoth)\b/i.test(lower)) return 'elephant';
  if (/\b(monkey|chimp|ape|gorilla)\b/i.test(lower)) return 'monkey';
  if (/\b(rabbit|bunny|hare)\b/i.test(lower)) return 'rabbit';
  if (/\b(frog|toad)\b/i.test(lower)) return 'frog';
  if (/\b(animal|creature|beast|squirrel|deer|giraffe|zebra|dolphin|koala)\b/i.test(lower)) {
    return 'other_animal';
  }
  return 'human';
}

export function inferGenderFromMetadata(
  input: CharacterMetadataInput,
  textHint: string,
): CharacterGender {
  if (input.gender) return input.gender;
  if (input.teacherGender) return input.teacherGender;

  const lower = textHint.toLowerCase();
  if (
    /\b(female|woman|girl|lady|frau|ms|mrs|miss|queen|princess|grandma|oma|mother|mom|aunt|sister|clara|adelaide|mia|sara|greta|mimi|ruby|ellie|pip|sunny)\b/i.test(
      lower,
    )
  ) {
    return 'female';
  }
  if (
    /\b(male|man|boy|gentleman|herr|mr|sir|king|prince|grandpa|opa|father|dad|uncle|brother|lukas|leo|max|otto|bruno|felix|baxter|milo|owl)\b/i.test(
      lower,
    )
  ) {
    return 'male';
  }

  return 'male';
}

export function inferExpressionFromText(text: string): VoiceExpression | null {
  const lower = text.toLowerCase();
  if (/\b(happy|cheerful|excited|joy|cheer|celebrate)\b/i.test(lower)) return 'happy';
  if (/\b(sad|upset|sorry|crying|lonely|soft|emotional)\b/i.test(lower)) return 'sad';
  if (/\b(angry|grumpy|firm|mad|furious|strict)\b/i.test(lower)) return 'angry';
  if (/\b(funny|playful|silly|joke|laugh|cheeky|quirky|explorer|solitaire)\b/i.test(lower)) {
    return 'funny';
  }
  if (/\b(story|narrator|tale|legend|wise|grandpa|grandma)\b/i.test(lower)) return 'story';
  if (/\b(teacher|professor|tutor|coach|mentor|guide|instructor)\b/i.test(lower)) return 'teacher';
  return null;
}

/**
 * Automatically identifies character voice ID, gender, visual age bracket,
 * species, expression, and unique timbre multipliers from character ID or metadata.
 */
export function resolveCharacterProfile(
  characterOrId?: string | CharacterMetadataInput,
  fallbackGender: TeacherGender = 'male',
  fallbackAge: TeacherAge = 25,
): CartoonCharacterProfile {
  if (!characterOrId) {
    const fallbackKey = `${fallbackGender}_${fallbackAge}`;
    return CARTOON_CHARACTER_REGISTRY[fallbackKey] ?? CARTOON_CHARACTER_REGISTRY.male_25;
  }

  if (typeof characterOrId === 'string') {
    const trimmed = characterOrId.trim();
    if (CARTOON_CHARACTER_REGISTRY[trimmed]) {
      return CARTOON_CHARACTER_REGISTRY[trimmed];
    }
    return resolveCharacterProfile(
      { characterId: trimmed, name: trimmed, teacherGender: undefined },
      fallbackGender,
      fallbackAge,
    );
  }

  const normalizedId = characterOrId.characterId?.trim();
  const baseProfile = normalizedId
    ? CARTOON_CHARACTER_REGISTRY[normalizedId]
    : undefined;

  if (
    baseProfile &&
    !characterOrId.gender &&
    !characterOrId.ageGroup &&
    !characterOrId.species &&
    characterOrId.ageYears === undefined &&
    characterOrId.age === undefined &&
    !characterOrId.expression
  ) {
    return baseProfile;
  }

  const combinedText = [
    normalizedId,
    characterOrId.name,
    characterOrId.displayName,
    characterOrId.animalType,
    characterOrId.description,
    ...(characterOrId.tags ?? []),
  ]
    .filter(Boolean)
    .join(' ');

  const gender: CharacterGender =
    characterOrId.gender ??
    baseProfile?.gender ??
    (combinedText
      ? inferGenderFromMetadata(characterOrId, combinedText)
      : fallbackGender);

  const rawAge = characterOrId.ageYears ?? characterOrId.age ?? characterOrId.teacherAge;
  let ageGroup: CharacterAgeGroup =
    characterOrId.ageGroup ??
    baseProfile?.ageGroup ??
    (typeof rawAge === 'number' ? inferAgeGroupFromYears(rawAge) : inferAgeGroupFromYears(fallbackAge));

  if (!characterOrId.ageGroup && !baseProfile && typeof rawAge !== 'number') {
    if (/\b(child|kid|baby|little|tiny|toddler|boy|girl)\b/i.test(combinedText)) {
      ageGroup = 'child';
    } else if (/\b(teen|teenager|teenage|adolescent|youth)\b/i.test(combinedText)) {
      ageGroup = 'teen';
    } else if (/\b(elderly|old|senior|grandpa|grandma|opa|oma|ancient|wise)\b/i.test(combinedText)) {
      ageGroup = 'elderly';
    } else if (/\b(middle[- ]?aged|mature|professor|uncle|aunt|dad|mom)\b/i.test(combinedText)) {
      ageGroup = 'middle_aged';
    }
  }

  const ageYears =
    typeof rawAge === 'number' && Number.isFinite(rawAge)
      ? rawAge
      : baseProfile?.ageYears ?? defaultAgeForGroup(ageGroup);

  const species: CharacterSpecies =
    characterOrId.species ??
    baseProfile?.species ??
    (characterOrId.animalType
      ? inferSpeciesFromText(characterOrId.animalType)
      : inferSpeciesFromText(combinedText));

  const defaultExpression: VoiceExpression =
    characterOrId.expression ??
    baseProfile?.defaultExpression ??
    inferExpressionFromText(combinedText) ??
    'neutral';

  const displayName =
    characterOrId.displayName ??
    characterOrId.name ??
    baseProfile?.displayName ??
    (normalizedId || `${gender === 'female' ? 'Frau Clara' : 'Herr Lukas'}`);

  const voiceKey =
    normalizedId ||
    `${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${gender}_${ageGroup}_${species}`;
  const voiceId = baseProfile?.voiceId ?? `fluentix_voice_${voiceKey}`;

  // Compute deterministic micro-variation so no two characters or animals sound identical
  const hash = hashSeed(voiceId);
  const microPitchOffset = (((hash % 11) - 5) * 0.012); // -0.06 .. +0.06
  const microRateOffset = ((((hash >> 4) % 9) - 4) * 0.01); // -0.04 .. +0.04

  const pitchMultiplier =
    baseProfile?.pitchMultiplier ??
    Number((1 + microPitchOffset).toFixed(3));
  const rateMultiplier =
    baseProfile?.rateMultiplier ??
    Number((1 + microRateOffset).toFixed(3));

  return {
    characterId: normalizedId ?? voiceKey,
    voiceId,
    displayName,
    gender,
    ageYears,
    ageGroup,
    species,
    defaultExpression,
    pitchMultiplier,
    rateMultiplier,
    preferredVoiceSlot: baseProfile?.preferredVoiceSlot ?? (hash % 12),
    description:
      characterOrId.description ??
      baseProfile?.description ??
      `${ageGroup} ${gender} ${species}`,
  };
}

const MALE_VOICE_TOKENS = [
  'male',
  'mann',
  'markus',
  'stefan',
  'hans',
  'lukas',
  'conrad',
  'florian',
  'killian',
  'kaspar',
  'christopher',
  'ralf',
  'klaus',
  'bernd',
  'rishi',
  'prabhat',
  'valluvar',
  'daniel',
  'david',
  'alex',
  'guy',
  'ryan',
  'thomas',
  'george',
  'liam',
  'arthur',
  'oliver',
  'enrique',
  'pablo',
  'jorge',
  'alvaro',
  'diego',
  'mateo',
  'carlos',
  'henri',
  'yannick',
  'guillaume',
  'paul',
  'nicolas',
  'remy',
  'alain',
  'ichiro',
  'keita',
  'otoya',
  'kenji',
  'daichi',
  'injoon',
  'hyunsu',
  'minsu',
  'seojun',
  'martin',
];

const FEMALE_VOICE_TOKENS = [
  'female',
  'frau',
  'anna',
  'katja',
  'amala',
  'marlene',
  'vicki',
  'petra',
  'clara',
  'hedda',
  'gisela',
  'ingrid',
  'luise',
  'neerja',
  'heera',
  'pallavi',
  'lekha',
  'veena',
  'swara',
  'samantha',
  'karen',
  'kate',
  'libby',
  'sonia',
  'monica',
  'paulina',
  'helena',
  'laura',
  'elena',
  'elvira',
  'lucia',
  'marisol',
  'amelie',
  'hortense',
  'julie',
  'celine',
  'denise',
  'brigitte',
  'audrey',
  'virginie',
  'kyoko',
  'haruka',
  'ayumi',
  'sayaka',
  'nanami',
  'mayu',
  'sunhi',
  'heami',
  'yuna',
  'seoyeon',
  'jihye',
  'sora',
  'zira',
  'hazel',
  'aria',
  'jenny',
  'sarah',
  'serena',
];

export function hasStrictWordToken(nameLower: string, tokens: string[]): boolean {
  return tokens.some((token) => {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i');
    return regex.test(nameLower);
  });
}

export function detectVoiceGender(voiceName: string): CharacterGender | 'unknown' {
  const lower = (voiceName || '').toLowerCase();
  // Check female first so 'female' is never accidentally treated as containing 'male'
  const matchesFemale = hasStrictWordToken(lower, FEMALE_VOICE_TOKENS);
  const matchesMale = hasStrictWordToken(lower, MALE_VOICE_TOKENS);

  if (matchesFemale && !matchesMale) return 'female';
  if (matchesMale && !matchesFemale) return 'male';
  // If someone explicitly wrote "Female ..." with an ambiguous word, female keyword wins
  if (/(^|[^a-z])female([^a-z]|$)/i.test(lower)) return 'female';
  if (/(^|[^a-z])male([^a-z]|$)/i.test(lower)) return 'male';
  return 'unknown';
}

const HIGH_QUALITY_VOICE_TOKENS = [
  'google',
  'natural',
  'online',
  'neural',
  'enhanced',
  'premium',
  'siri',
  'microsoft',
  'neerja',
  'heera',
  'rishi',
  'prabhat',
  'veena',
  'lekha',
  'pallavi',
  'valluvar',
  'swara',
  'markus',
  'conrad',
  'katja',
  'amala',
  'anna',
  'samantha',
  'daniel',
  'karen',
  'monica',
  'paulina',
  'amelie',
  'hortense',
  'thomas',
  'kyoko',
  'haruka',
  'otoya',
  'sunhi',
  'heami',
  'injoon',
  'yuna',
];

/**
 * Ranks an OS SpeechSynthesis voice for a specific target language & character gender.
 * Strictly prohibits assigning an explicitly opposite-gender voice (returns -5000).
 */
export function scoreCharacterVoiceCandidate(
  voice: VoiceLike,
  targetLang: string,
  targetGender: CharacterGender = 'male',
): number {
  const vLang = (voice.lang || '').toLowerCase().replace('_', '-');
  const tLang = targetLang.toLowerCase().replace('_', '-');
  const vPrefix = vLang.split('-')[0];
  const tPrefix = tLang.split('-')[0];

  if (vPrefix !== tPrefix) {
    return -1000;
  }

  const voiceGender = detectVoiceGender(voice.name || '');

  // Strict gender isolation: NEVER assign male voice to female character or vice versa
  if (targetGender === 'male' && voiceGender === 'female') {
    return -5000;
  }
  if (targetGender === 'female' && voiceGender === 'male') {
    return -5000;
  }

  let score = 0;

  if (vLang === tLang) {
    score += 60;
  } else {
    score += 25;
  }

  if (tPrefix === 'en' && vLang === 'en-in') {
    score += 35;
  }

  const nameLower = (voice.name || '').toLowerCase();
  for (const token of HIGH_QUALITY_VOICE_TOKENS) {
    if (nameLower.includes(token)) {
      score += 25;
      break;
    }
  }

  if (targetGender === 'male') {
    if (voiceGender === 'male') {
      score += 75;
    } else if (voiceGender === 'unknown') {
      score += 10;
    }
  } else if (targetGender === 'female') {
    if (voiceGender === 'female') {
      score += 75;
    } else if (voiceGender === 'unknown') {
      score += 10;
    }
  }

  const roboticTokens = ['espeak', 'mbrola', 'festival', 'compact', 'pico'];
  for (const token of roboticTokens) {
    if (nameLower.includes(token)) {
      score -= 80;
    }
  }

  if (voice.default) {
    score += 4;
  }

  return score;
}

/**
 * Picks a deterministic OS voice for a single character while enforcing strict gender matching
 * and optional exclusion of voices already used by other characters in the same dialogue.
 */
export function pickCharacterVoice<T extends VoiceLike>(
  voices: T[],
  targetLang: string,
  character: CartoonCharacterProfile,
  excludedVoiceNames: ReadonlySet<string> = new Set(),
): T | undefined {
  const ranked: Array<{ voice: T; score: number }> = [];

  for (const voice of voices) {
    const score = scoreCharacterVoiceCandidate(voice, targetLang, character.gender);
    if (score > -500) {
      ranked.push({ voice, score });
    }
  }

  if (ranked.length === 0) {
    return undefined;
  }

  // Stable deterministic ordering (by score desc, then name asc)
  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.voice.name.localeCompare(b.voice.name);
  });

  // Prefer an unused voice first when multiple characters share a scene
  const unused = ranked.filter((item) => !excludedVoiceNames.has(item.voice.name));
  const pool = unused.length > 0 ? unused : ranked;

  // When two same-gender top candidates have close quality scores, deterministically map
  // each character's preferredVoiceSlot so different characters spread across distinct voices
  const topScore = pool[0].score;
  const topTier = pool.filter((item) => item.score >= topScore - 15);
  const slotIdx = character.preferredVoiceSlot % topTier.length;

  return topTier[slotIdx].voice;
}

/**
 * Allocates distinct, non-overlapping voice identities for every cartoon character
 * participating in a multi-character conversation or lesson scene.
 */
export function allocateVoicesForCharacters<T extends VoiceLike>(
  voices: T[],
  targetLang: string,
  characters: CartoonCharacterProfile[],
): Map<string, T | undefined> {
  const assignments = new Map<string, T | undefined>();
  const usedVoiceNames = new Set<string>();

  for (const charProfile of characters) {
    if (assignments.has(charProfile.voiceId)) {
      continue;
    }
    const chosen = pickCharacterVoice(voices, targetLang, charProfile, usedVoiceNames);
    assignments.set(charProfile.voiceId, chosen);
    if (chosen) {
      usedVoiceNames.add(chosen.name);
    }
  }

  return assignments;
}

const AGE_GROUP_BASE_ACOUSTICS: Record<
  CharacterAgeGroup,
  { pitch: number; rate: number }
> = {
  child: { pitch: 1.38, rate: 1.05 },
  teen: { pitch: 1.18, rate: 1.03 },
  young_adult: { pitch: 1.0, rate: 1.0 },
  middle_aged: { pitch: 0.91, rate: 0.95 },
  elderly: { pitch: 0.84, rate: 0.88 },
};

const SPECIES_ACOUSTIC_MODIFIERS: Record<
  CharacterSpecies,
  { pitch: number; rate: number }
> = {
  human: { pitch: 1.0, rate: 1.0 },
  bird: { pitch: 1.11, rate: 1.02 },
  cat: { pitch: 1.12, rate: 1.01 },
  dog: { pitch: 0.96, rate: 1.05 },
  bear: { pitch: 0.78, rate: 0.89 },
  lion: { pitch: 0.82, rate: 0.93 },
  fox: { pitch: 1.07, rate: 1.06 },
  elephant: { pitch: 0.76, rate: 0.85 },
  monkey: { pitch: 1.18, rate: 1.09 },
  rabbit: { pitch: 1.17, rate: 1.07 },
  frog: { pitch: 0.89, rate: 0.97 },
  other_animal: { pitch: 1.04, rate: 1.0 },
};

const EXPRESSION_ACOUSTIC_MODIFIERS: Record<
  VoiceExpression,
  { pitch: number; rate: number }
> = {
  neutral: { pitch: 1.0, rate: 1.0 },
  teacher: { pitch: 1.0, rate: 0.96 },
  happy: { pitch: 1.09, rate: 1.07 },
  sad: { pitch: 0.89, rate: 0.84 },
  angry: { pitch: 0.93, rate: 1.09 },
  funny: { pitch: 1.13, rate: 1.08 },
  story: { pitch: 0.98, rate: 0.92 },
};

export interface CharacterSpeechParams {
  rate: number;
  pitch: number;
  voiceId: string;
  gender: CharacterGender;
  ageGroup: CharacterAgeGroup;
  species: CharacterSpecies;
  expression: VoiceExpression;
}

/**
 * Computes realistic, intelligible TTS speech parameters combining:
 * language cadence + character gender + age bracket + species + expression + unique voice signature.
 */
export function resolveCharacterSpeechParams(
  character: CartoonCharacterProfile,
  options: {
    lang?: string;
    speed?: 'normal' | 'slow';
    voiceMode?: VoiceToneMode;
    playbackSpeed?: PlaybackSpeedRate;
    expression?: VoiceExpression;
  } = {},
): CharacterSpeechParams {
  const {
    lang = 'de-DE',
    speed = 'normal',
    voiceMode = 'decent_teacher',
    playbackSpeed = 1,
    expression = character.defaultExpression,
  } = options;

  const lowerLang = lang.toLowerCase();
  const isTamilOrIndian =
    lowerLang.startsWith('ta') ||
    lowerLang.startsWith('hi') ||
    lowerLang.startsWith('te') ||
    lowerLang.startsWith('ml') ||
    lowerLang === 'en-in';

  let baseRate = isTamilOrIndian ? 0.88 : 0.86;
  if (speed === 'slow' || voiceMode === 'gentle_slow') {
    baseRate = isTamilOrIndian ? 0.72 : 0.65;
  } else if (voiceMode === 'natural') {
    baseRate = isTamilOrIndian ? 0.93 : 0.95;
  }

  const ageAcoustics = AGE_GROUP_BASE_ACOUSTICS[character.ageGroup];
  const speciesAcoustics = SPECIES_ACOUSTIC_MODIFIERS[character.species];
  const exprAcoustics = EXPRESSION_ACOUSTIC_MODIFIERS[expression];

  // Maintain clear male vs female separation across all age brackets
  const genderPitchFactor =
    character.gender === 'male'
      ? 0.89
      : character.gender === 'female'
      ? 1.13
      : 1.0;

  // Owl is an elderly wise bird — give it a warm mid-wise bird timbre rather than squeaky songbird
  const speciesPitchFactor =
    character.characterId === 'owl' ? 0.98 : speciesAcoustics.pitch;

  const rawRate =
    baseRate *
    (playbackSpeed ?? 1) *
    ageAcoustics.rate *
    speciesAcoustics.rate *
    exprAcoustics.rate *
    character.rateMultiplier;

  const rawPitch =
    ageAcoustics.pitch *
    genderPitchFactor *
    speciesPitchFactor *
    exprAcoustics.pitch *
    character.pitchMultiplier;

  return {
    rate: Math.min(1.45, Math.max(0.55, Number(rawRate.toFixed(2)))),
    pitch: Math.min(1.75, Math.max(0.65, Number(rawPitch.toFixed(2)))),
    voiceId: character.voiceId,
    gender: character.gender,
    ageGroup: character.ageGroup,
    species: character.species,
    expression,
  };
}
