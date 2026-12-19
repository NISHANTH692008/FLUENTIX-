import type {
  ExplanationLanguage,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import { getSpeechLangCode } from './multilingual';
import {
  type CartoonCharacterProfile,
  type CharacterAgeGroup,
  type CharacterGender,
  type CharacterMetadataInput,
  type CharacterSpecies,
  type VoiceExpression,
  type VoiceLike,
  type VoiceToneMode,
  allocateVoicesForCharacters,
  detectVoiceGender,
  hasStrictWordToken,
  pickCharacterVoice,
  resolveCharacterProfile,
  resolveCharacterSpeechParams,
  scoreCharacterVoiceCandidate,
  CARTOON_CHARACTER_REGISTRY,
} from './characterVoices';

export type {
  CartoonCharacterProfile,
  CharacterAgeGroup,
  CharacterGender,
  CharacterMetadataInput,
  CharacterSpecies,
  VoiceExpression,
  VoiceLike,
  VoiceToneMode,
};

export {
  CARTOON_CHARACTER_REGISTRY,
  allocateVoicesForCharacters,
  detectVoiceGender,
  pickCharacterVoice,
  resolveCharacterProfile,
  resolveCharacterSpeechParams,
  scoreCharacterVoiceCandidate,
};

export type AudioPlaybackStatus = 'idle' | 'speaking' | 'paused';

export interface SpeakOptions {
  text: string;
  lang: string;
  speed?: 'normal' | 'slow';
  playbackSpeed?: PlaybackSpeedRate;
  voiceMode?: VoiceToneMode;
  teacherGender?: TeacherGender;
  teacherAge?: TeacherAge;
  characterId?: string;
  character?: CharacterMetadataInput;
  expression?: VoiceExpression;
  excludedVoiceNames?: ReadonlySet<string>;
  skipSpeciesCue?: boolean;
  fallbackText?: string;
  fallbackLang?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface DialogueTurn {
  characterId?: string;
  character?: CharacterMetadataInput;
  text: string;
  lang?: string;
  expression?: VoiceExpression;
  speed?: 'normal' | 'slow';
  playbackSpeed?: PlaybackSpeedRate;
  voiceMode?: VoiceToneMode;
  fallbackText?: string;
  fallbackLang?: string;
  pauseAfterMs?: number;
}

export interface DialogueSequenceOptions {
  turns: DialogueTurn[];
  defaultLang?: string;
  playbackSpeed?: PlaybackSpeedRate;
  voiceMode?: VoiceToneMode;
  onTurnStart?: (turnIndex: number, profile: CartoonCharacterProfile) => void;
  onEnd?: () => void;
}

export interface TeacherProfileInfo {
  id: TeacherGender;
  name: string;
  titleEnglish: string;
  titleTamil: string;
  styleEnglish: string;
  styleTamil: string;
  voiceLabel: string;
  portraitVariant: 'male_teacher' | 'female_teacher';
  ageOptions: Array<{
    age: TeacherAge;
    label: string;
    voiceStyle: string;
  }>;
}

export const TEACHER_PROFILES: Record<TeacherGender, TeacherProfileInfo> = {
  male: {
    id: 'male',
    name: 'Herr Lukas',
    titleEnglish: 'Patient German & Tamil-Friendly Male Teacher',
    titleTamil: 'பொறுமையான ஜெர்மன் ஆண் ஆசிரியர் (ஹெர் லூக்காஸ்)',
    styleEnglish: 'Calm, structured step-by-step explanations with a natural adult male voice.',
    styleTamil: 'தெளிவான ஆண் குரலில் படிப்படியாகப் பொறுமையுடன் கற்றுத்தருவார்.',
    voiceLabel: 'Adult Male Voice',
    portraitVariant: 'male_teacher',
    ageOptions: [
      { age: 25, label: '25 years', voiceStyle: 'Energetic & clear young male mentor' },
      { age: 35, label: '35 years', voiceStyle: 'Calm, deeper senior male professor' },
    ],
  },
  female: {
    id: 'female',
    name: 'Frau Clara',
    titleEnglish: 'Encouraging German & Tamil-Friendly Female Teacher',
    titleTamil: 'உற்சாகப்படுத்தும் ஜெர்மன் பெண் ஆசிரியர் (ஃப்ராவ் கிளாரா)',
    styleEnglish: 'Warm, upbeat encouragement and clear conversational rhythm with a female voice.',
    styleTamil: 'இனிமையான பெண் குரலில் உற்சாகமாகவும் எளிமையாகவும் கற்றுத்தருவார்.',
    voiceLabel: 'Adult Female Voice',
    portraitVariant: 'female_teacher',
    ageOptions: [
      { age: 25, label: '25 years', voiceStyle: 'Bright, encouraging young female tutor' },
      { age: 35, label: '35 years', voiceStyle: 'Warm, composed senior female instructor' },
    ],
  },
};

export function formatTeacherBadge(
  gender: TeacherGender,
  age: TeacherAge = 25,
  characterId?: string,
): string {
  if (characterId && CARTOON_CHARACTER_REGISTRY[characterId]) {
    const profile = CARTOON_CHARACTER_REGISTRY[characterId];
    if (profile.species !== 'human') {
      return `${profile.displayName} (${profile.species})`;
    }
    if (characterId === 'solitaire') {
      return `${profile.displayName} (Explorer)`;
    }
    return `${profile.displayName} (${profile.ageYears} yrs)`;
  }
  const profile = TEACHER_PROFILES[gender];
  return `${profile.name} (${age} yrs)`;
}

export const PLAYBACK_SPEED_OPTIONS: Array<{ value: PlaybackSpeedRate; label: string }> = [
  { value: 0.7, label: '0.7x' },
  { value: 0.85, label: '0.85x' },
  { value: 1, label: '1.0x' },
  { value: 1.15, label: '1.15x' },
];

let sharedAudioCtx: AudioContext | null = null;
let lastSpeakOptions: SpeakOptions | null = null;
let currentStatus: AudioPlaybackStatus = 'idle';
let currentCueTimer: number | null = null;
let activePlaybackGeneration = 0;
const statusListeners = new Set<(status: AudioPlaybackStatus) => void>();

function notifyAudioStatus(status: AudioPlaybackStatus): void {
  currentStatus = status;
  statusListeners.forEach((listener) => listener(status));
}

export function getAudioStatus(): AudioPlaybackStatus {
  return currentStatus;
}

export function subscribeAudioStatus(listener: (status: AudioPlaybackStatus) => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

export function hasTokenMatch(nameLower: string, tokens: string[]): boolean {
  return hasStrictWordToken(nameLower, tokens);
}

/**
 * Ranks available SpeechSynthesis voices so learners hear natural,
 * gender-matched character voices across supported languages.
 */
export function scoreVoiceCandidate(
  voice: VoiceLike,
  targetLang: string,
  teacherGender: CharacterGender = 'male',
): number {
  return scoreCharacterVoiceCandidate(voice, targetLang, teacherGender);
}

/**
 * Selects a natural voice for the target language.
 * When teacherGender is provided ('male' | 'female'), enforces strict gender matching so
 * opposite-gender OS voices are never assigned.
 */
export function pickPreferredVoice<T extends VoiceLike>(
  voices: T[],
  targetLang: string,
  teacherGender?: CharacterGender,
  excludedVoiceNames: ReadonlySet<string> = new Set(),
): T | undefined {
  const effectiveGender: CharacterGender = teacherGender ?? 'neutral';
  const dummyProfile: CartoonCharacterProfile = {
    characterId: `generic_${effectiveGender}`,
    voiceId: `fluentix_voice_generic_${effectiveGender}`,
    displayName: 'Speaker',
    gender: effectiveGender,
    ageYears: 25,
    ageGroup: 'young_adult',
    species: 'human',
    defaultExpression: 'neutral',
    pitchMultiplier: 1,
    rateMultiplier: 1,
    preferredVoiceSlot: 0,
    description: 'Generic speaker',
  };
  return pickCharacterVoice(voices, targetLang, dummyProfile, excludedVoiceNames);
}

export function resolveSpeechParams(
  speed: 'normal' | 'slow' = 'normal',
  voiceMode: VoiceToneMode = 'decent_teacher',
  lang = 'es-ES',
  teacherGender?: TeacherGender,
  playbackSpeed?: PlaybackSpeedRate,
  teacherAge: TeacherAge = 25,
): { rate: number; pitch: number } {
  const lowerLang = lang.toLowerCase();
  const isTamilOrIndian =
    lowerLang.startsWith('ta') ||
    lowerLang.startsWith('hi') ||
    lowerLang.startsWith('te') ||
    lowerLang.startsWith('ml') ||
    lowerLang === 'en-in';

  let baseRate = isTamilOrIndian ? 0.86 : 0.82;
  if (speed === 'slow' || voiceMode === 'gentle_slow') {
    baseRate = isTamilOrIndian ? 0.72 : 0.62;
  } else if (voiceMode === 'natural') {
    baseRate = isTamilOrIndian ? 0.92 : 0.94;
  }

  const speedMultiplier = playbackSpeed ?? 1;
  const ageRateFactor = teacherAge === 35 ? 0.95 : 1;
  const computedRate = Math.min(
    1.5,
    Math.max(0.5, Number((baseRate * speedMultiplier * ageRateFactor).toFixed(2))),
  );

  let pitch = 1.04;
  if (teacherGender === 'male') {
    pitch = teacherAge === 35 ? 0.82 : 0.9;
  } else if (teacherGender === 'female') {
    pitch = teacherAge === 35 ? 1.05 : 1.14;
  } else if (speed === 'slow' || voiceMode === 'gentle_slow') {
    pitch = 1.03;
  } else if (voiceMode === 'natural') {
    pitch = 1.0;
  }

  return {
    rate: computedRate,
    pitch,
  };
}

interface CueToneStep {
  startFreq: number;
  endFreq: number;
  delay: number;
  duration: number;
  type: OscillatorType;
  peakGain?: number;
}

export function getCharacterCuePattern(
  profile: CartoonCharacterProfile,
  expression: VoiceExpression = profile.defaultExpression,
): CueToneStep[] {
  // Owl wise double-hoot + gentle trill
  if (profile.characterId === 'owl') {
    return [
      { startFreq: 392, endFreq: 349.23, delay: 0, duration: 0.12, type: 'sine', peakGain: 0.06 },
      { startFreq: 349.23, endFreq: 440, delay: 0.14, duration: 0.14, type: 'sine', peakGain: 0.055 },
    ];
  }

  // Cheerful cartoon birds: bright expressive chirps
  if (profile.species === 'bird') {
    const base = profile.ageGroup === 'child' ? 1150 : 880;
    return [
      { startFreq: base, endFreq: base * 1.48, delay: 0, duration: 0.09, type: 'sine', peakGain: 0.055 },
      { startFreq: base * 1.15, endFreq: base * 1.62, delay: 0.11, duration: 0.1, type: 'sine', peakGain: 0.055 },
      { startFreq: base * 1.35, endFreq: base * 1.1, delay: 0.22, duration: 0.08, type: 'triangle', peakGain: 0.045 },
    ];
  }

  // Distinct cartoon animal flourishes
  switch (profile.species) {
    case 'cat':
      return [
        { startFreq: 640, endFreq: 880, delay: 0, duration: 0.1, type: 'triangle', peakGain: 0.05 },
        { startFreq: 860, endFreq: 698, delay: 0.11, duration: 0.12, type: 'sine', peakGain: 0.05 },
      ];
    case 'dog':
      return [
        { startFreq: 330, endFreq: 440, delay: 0, duration: 0.08, type: 'triangle', peakGain: 0.055 },
        { startFreq: 370, endFreq: 523.25, delay: 0.1, duration: 0.09, type: 'triangle', peakGain: 0.055 },
      ];
    case 'bear':
      return [
        { startFreq: 196, endFreq: 164.81, delay: 0, duration: 0.15, type: 'triangle', peakGain: 0.065 },
        { startFreq: 174.61, endFreq: 220, delay: 0.16, duration: 0.12, type: 'sine', peakGain: 0.055 },
      ];
    case 'lion':
      return [
        { startFreq: 220, endFreq: 329.63, delay: 0, duration: 0.14, type: 'sawtooth', peakGain: 0.035 },
        { startFreq: 293.66, endFreq: 246.94, delay: 0.15, duration: 0.13, type: 'triangle', peakGain: 0.05 },
      ];
    case 'fox':
      return [
        { startFreq: 523.25, endFreq: 783.99, delay: 0, duration: 0.08, type: 'sine', peakGain: 0.05 },
        { startFreq: 659.25, endFreq: 880, delay: 0.09, duration: 0.09, type: 'triangle', peakGain: 0.05 },
      ];
    case 'elephant':
      return [
        { startFreq: 233.08, endFreq: 311.13, delay: 0, duration: 0.16, type: 'triangle', peakGain: 0.055 },
        { startFreq: 293.66, endFreq: 220, delay: 0.17, duration: 0.14, type: 'sine', peakGain: 0.055 },
      ];
    case 'monkey':
      return [
        { startFreq: 587.33, endFreq: 880, delay: 0, duration: 0.07, type: 'sine', peakGain: 0.05 },
        { startFreq: 659.25, endFreq: 987.77, delay: 0.08, duration: 0.07, type: 'sine', peakGain: 0.05 },
        { startFreq: 783.99, endFreq: 1046.5, delay: 0.16, duration: 0.08, type: 'sine', peakGain: 0.045 },
      ];
    case 'rabbit':
      return [
        { startFreq: 740, endFreq: 987.77, delay: 0, duration: 0.08, type: 'sine', peakGain: 0.05 },
        { startFreq: 830, endFreq: 1108.73, delay: 0.09, duration: 0.08, type: 'sine', peakGain: 0.045 },
      ];
    case 'frog':
      return [
        { startFreq: 240, endFreq: 390, delay: 0, duration: 0.1, type: 'triangle', peakGain: 0.055 },
        { startFreq: 260, endFreq: 420, delay: 0.12, duration: 0.1, type: 'triangle', peakGain: 0.055 },
      ];
    case 'other_animal':
      return [
        { startFreq: 440, endFreq: 587.33, delay: 0, duration: 0.11, type: 'triangle', peakGain: 0.05 },
      ];
    default:
      break;
  }

  // Human character cues calibrated to age bracket, gender & emotional expression
  const genderBase =
    profile.gender === 'male' ? 329.63 : profile.gender === 'female' ? 523.25 : 440;
  const ageScalar =
    profile.ageGroup === 'child'
      ? 1.32
      : profile.ageGroup === 'teen'
      ? 1.15
      : profile.ageGroup === 'middle_aged'
      ? 0.92
      : profile.ageGroup === 'elderly'
      ? 0.84
      : 1.0;

  const root = genderBase * ageScalar;
  if (expression === 'sad') {
    return [
      { startFreq: root * 1.12, endFreq: root * 0.89, delay: 0, duration: 0.24, type: 'sine', peakGain: 0.05 },
    ];
  }
  if (expression === 'angry') {
    return [
      { startFreq: root * 1.05, endFreq: root * 0.94, delay: 0, duration: 0.14, type: 'triangle', peakGain: 0.06 },
    ];
  }
  if (expression === 'happy' || expression === 'funny') {
    return [
      { startFreq: root, endFreq: root * 1.33, delay: 0, duration: 0.14, type: 'sine', peakGain: 0.055 },
    ];
  }
  return [
    { startFreq: root, endFreq: root * 1.25, delay: 0, duration: 0.18, type: 'sine', peakGain: 0.05 },
  ];
}

function playCharacterCue(
  profile: CartoonCharacterProfile,
  expression: VoiceExpression,
  speed: 'normal' | 'slow',
  generation: number,
  onDone?: () => void,
): void {
  const steps = getCharacterCuePattern(profile, expression);
  const totalSec = steps.reduce(
    (maxSec, s) => Math.max(maxSec, s.delay + s.duration),
    speed === 'slow' ? 0.35 : 0.22,
  );

  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) {
      currentCueTimer = window.setTimeout(() => {
        if (generation !== activePlaybackGeneration) return;
        onDone?.();
      }, Math.round(totalSec * 1000) + 40);
      return;
    }

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const rateStretch = speed === 'slow' ? 1.25 : 1;

    for (const step of steps) {
      if (!sharedAudioCtx) break;
      const start = now + step.delay * rateStretch;
      const dur = step.duration * rateStretch;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();

      osc.type = step.type;
      osc.frequency.setValueAtTime(step.startFreq, start);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, step.endFreq),
        start + dur * 0.8,
      );

      const peak = step.peakGain ?? 0.055;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(start);
      osc.stop(start + dur);
    }

    currentCueTimer = window.setTimeout(() => {
      if (generation !== activePlaybackGeneration) return;
      onDone?.();
    }, Math.round(totalSec * rateStretch * 1000) + 45);
  } catch {
    currentCueTimer = window.setTimeout(() => {
      if (generation !== activePlaybackGeneration) return;
      onDone?.();
    }, 240);
  }
}

export function playCelebrationChime(isLevelComplete = false): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const notes = isLevelComplete
      ? [523.25, 659.25, 783.99, 1046.5]
      : [523.25, 659.25, 783.99];
    const now = sharedAudioCtx.currentTime;

    notes.forEach((freq, idx) => {
      if (!sharedAudioCtx) return;
      const start = now + idx * 0.085;
      const duration = idx === notes.length - 1 ? 0.28 : 0.14;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.065, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(start);
      osc.stop(start + duration);
    });
  } catch {
    // Ignore audio context errors cleanly
  }
}

export function stopAllAudio(): void {
  activePlaybackGeneration += 1;
  if (currentCueTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(currentCueTimer);
    currentCueTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel errors
    }
  }
  notifyAudioStatus('idle');
}

export function pauseAudio(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        notifyAudioStatus('paused');
      }
    } catch {
      // Ignore pause errors cleanly
    }
  }
}

export function resumeAudio(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        notifyAudioStatus('speaking');
        return;
      }
    } catch {
      // Ignore resume errors cleanly
    }
  }
  if (lastSpeakOptions) {
    speakOffline(lastSpeakOptions);
  }
}

export function replayAudio(overrideSpeed?: PlaybackSpeedRate): void {
  if (!lastSpeakOptions) return;
  speakOffline({
    ...lastSpeakOptions,
    playbackSpeed: overrideSpeed ?? lastSpeakOptions.playbackSpeed,
  });
}

if (
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.speechSynthesis.getVoices === 'function'
) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignore voice warm-up errors
      }
    });
  } catch {
    // Ignore voice warm-up errors
  }
}

function speakSingleCharacterInternal(
  options: SpeakOptions,
  generation: number,
  finalizeCallback: () => void,
): void {
  const {
    text,
    lang,
    speed = 'normal',
    playbackSpeed = 1,
    voiceMode = 'decent_teacher',
    teacherGender = 'male',
    teacherAge = 25,
    characterId,
    character,
    expression,
    excludedVoiceNames,
    skipSpeciesCue = false,
    fallbackText,
    fallbackLang = 'en-IN',
  } = options;

  const profile = resolveCharacterProfile(
    character ?? characterId,
    teacherGender,
    teacherAge,
  );
  const resolvedExpression: VoiceExpression =
    expression ?? profile.defaultExpression;

  const hasSpeech =
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  if (!hasSpeech) {
    playCharacterCue(profile, resolvedExpression, speed, generation, finalizeCallback);
    return;
  }

  const runSpeechUtterance = () => {
    if (generation !== activePlaybackGeneration) return;

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const voices = synth.getVoices();
      if (voices.length === 0) {
        playCharacterCue(profile, resolvedExpression, speed, generation, finalizeCallback);
        return;
      }

      let chosenText = text;
      let chosenLang = lang;
      let matchedVoice = pickCharacterVoice(
        voices,
        lang,
        profile,
        excludedVoiceNames,
      );

      // Try fallback language only with strictly matching character gender
      if (!matchedVoice && fallbackText) {
        const fbVoice =
          pickCharacterVoice(voices, fallbackLang, profile, excludedVoiceNames) ||
          pickCharacterVoice(voices, 'en-US', profile, excludedVoiceNames);
        if (fbVoice) {
          chosenText = fallbackText;
          chosenLang = fbVoice.lang || fallbackLang;
          matchedVoice = fbVoice;
        }
      }

      // If no gender-compatible voice exists in OS voices (never assign opposite gender),
      // use expressive character cue instead of breaking gender identity.
      if (!matchedVoice) {
        playCharacterCue(profile, resolvedExpression, speed, generation, finalizeCallback);
        return;
      }

      // Compute intelligible speech params matching age group, gender, species, and expression
      const isRichCharacter =
        Boolean(characterId || character || expression) ||
        profile.species !== 'human' ||
        (profile.ageGroup !== 'young_adult' && profile.ageGroup !== 'middle_aged');

      const { rate, pitch } = isRichCharacter
        ? resolveCharacterSpeechParams(profile, {
            lang: chosenLang,
            speed,
            voiceMode,
            playbackSpeed,
            expression: resolvedExpression,
          })
        : resolveSpeechParams(
            speed,
            voiceMode,
            chosenLang,
            profile.gender === 'female' ? 'female' : 'male',
            playbackSpeed,
            profile.ageGroup === 'middle_aged' ? 35 : 25,
          );

      const utterance = new SpeechSynthesisUtterance(chosenText);
      utterance.lang = chosenLang;
      utterance.voice = matchedVoice;
      utterance.rate = rate;
      utterance.pitch = pitch;

      let finished = false;
      const safeFinalize = () => {
        if (!finished) {
          finished = true;
          if (generation === activePlaybackGeneration) {
            finalizeCallback();
          }
        }
      };

      const safetyTimeout = window.setTimeout(safeFinalize, 14000);
      utterance.onend = () => {
        window.clearTimeout(safetyTimeout);
        safeFinalize();
      };
      utterance.onerror = () => {
        window.clearTimeout(safetyTimeout);
        playCharacterCue(profile, resolvedExpression, speed, generation, safeFinalize);
      };

      synth.speak(utterance);
    } catch {
      playCharacterCue(profile, resolvedExpression, speed, generation, finalizeCallback);
    }
  };

  // Play brief bird chirp or animal character cue before clear spoken dialogue
  if (!skipSpeciesCue && profile.species !== 'human') {
    playCharacterCue(profile, resolvedExpression, speed, generation, runSpeechUtterance);
  } else {
    runSpeechUtterance();
  }
}

export function speakOffline(options: SpeakOptions): void {
  lastSpeakOptions = { ...options };

  if (typeof window === 'undefined') {
    options.onEnd?.();
    return;
  }

  stopAllAudio();
  const generation = activePlaybackGeneration;
  notifyAudioStatus('speaking');
  options.onStart?.();

  speakSingleCharacterInternal(options, generation, () => {
    if (generation !== activePlaybackGeneration) return;
    notifyAudioStatus('idle');
    options.onEnd?.();
  });
}

/**
 * Plays a multi-character cartoon conversation sequentially with distinct,
 * non-overlapping voice assignments and natural conversational turn-taking.
 */
export function speakDialogueSequence(options: DialogueSequenceOptions): void {
  const {
    turns,
    defaultLang = 'en-US',
    playbackSpeed = 1,
    voiceMode = 'decent_teacher',
    onTurnStart,
    onEnd,
  } = options;

  if (typeof window === 'undefined' || turns.length === 0) {
    onEnd?.();
    return;
  }

  stopAllAudio();
  const generation = activePlaybackGeneration;
  notifyAudioStatus('speaking');

  const resolvedProfiles = turns.map((turn, idx) =>
    resolveCharacterProfile(
      turn.character ?? turn.characterId ?? `speaker_${idx + 1}`,
    ),
  );

  // Pre-allocate distinct OS voices for every speaker participating in this conversation
  const voices =
    'speechSynthesis' in window && typeof window.speechSynthesis.getVoices === 'function'
      ? window.speechSynthesis.getVoices()
      : [];

  const assignedVoices = allocateVoicesForCharacters(
    voices,
    turns[0]?.lang ?? defaultLang,
    resolvedProfiles,
  );

  const playTurn = (idx: number) => {
    if (generation !== activePlaybackGeneration) return;
    if (idx >= turns.length) {
      notifyAudioStatus('idle');
      onEnd?.();
      return;
    }

    const turn = turns[idx];
    const profile = resolvedProfiles[idx];
    const assignedVoice = assignedVoices.get(profile.voiceId);

    // Exclude voices claimed by other characters in the conversation
    const otherUsedVoiceNames = new Set<string>();
    for (const [vid, v] of assignedVoices.entries()) {
      if (vid !== profile.voiceId && v && v.name !== assignedVoice?.name) {
        otherUsedVoiceNames.add(v.name);
      }
    }

    onTurnStart?.(idx, profile);

    speakSingleCharacterInternal(
      {
        text: turn.text,
        lang: turn.lang ?? defaultLang,
        speed: turn.speed ?? 'normal',
        playbackSpeed: turn.playbackSpeed ?? playbackSpeed,
        voiceMode: turn.voiceMode ?? voiceMode,
        character: profile,
        expression: turn.expression ?? profile.defaultExpression,
        excludedVoiceNames: otherUsedVoiceNames,
        fallbackText: turn.fallbackText,
        fallbackLang: turn.fallbackLang,
      },
      generation,
      () => {
        if (generation !== activePlaybackGeneration) return;
        const pauseMs = turn.pauseAfterMs ?? 220;
        if (idx + 1 >= turns.length) {
          notifyAudioStatus('idle');
          onEnd?.();
          return;
        }
        currentCueTimer = window.setTimeout(() => {
          playTurn(idx + 1);
        }, pauseMs);
      },
    );
  };

  playTurn(0);
}

export function getExplanationSpeechPayload(
  explanationLanguage: ExplanationLanguage,
  englishText: string,
  tamilText: string,
): { text: string; lang: string; fallbackText: string; fallbackLang: string } {
  if (explanationLanguage === 'english') {
    return {
      text: englishText,
      lang: 'en-IN',
      fallbackText: englishText,
      fallbackLang: 'en-IN',
    };
  }
  if (explanationLanguage === 'tamil') {
    return {
      text: tamilText,
      lang: 'ta-IN',
      fallbackText: englishText,
      fallbackLang: 'en-IN',
    };
  }
  if (
    explanationLanguage === 'hindi' ||
    explanationLanguage === 'telugu' ||
    explanationLanguage === 'malayalam'
  ) {
    return {
      text: englishText,
      lang: getSpeechLangCode(explanationLanguage),
      fallbackText: englishText,
      fallbackLang: 'en-IN',
    };
  }
  return {
    text: `${tamilText} ${englishText}`,
    lang: 'ta-IN',
    fallbackText: englishText,
    fallbackLang: 'en-IN',
  };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function normalizeSpokenGerman(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?¡¿"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateSpeakingMatch(expected: string, spoken: string): {
  matched: boolean;
  similarityScore: number;
} {
  const cleanExpected = normalizeSpokenGerman(expected);
  const cleanSpoken = normalizeSpokenGerman(spoken);
  if (!cleanExpected || !cleanSpoken) {
    return { matched: false, similarityScore: 0 };
  }
  if (cleanExpected === cleanSpoken || cleanSpoken.includes(cleanExpected) || cleanExpected.includes(cleanSpoken)) {
    return { matched: true, similarityScore: 100 };
  }
  const expWords = cleanExpected.split(' ');
  const spkWords = cleanSpoken.split(' ');
  const hitCount = expWords.filter((w) => spkWords.some((s) => s === w || s.startsWith(w.slice(0, 3)))).length;
  const similarityScore = Math.round((hitCount / expWords.length) * 100);
  return {
    matched: similarityScore >= 60,
    similarityScore,
  };
}
