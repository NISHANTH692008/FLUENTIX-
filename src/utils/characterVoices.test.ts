import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARTOON_CHARACTER_REGISTRY,
  allocateVoicesForCharacters,
  detectVoiceGender,
  pickCharacterVoice,
  resolveCharacterProfile,
  resolveCharacterSpeechParams,
  scoreCharacterVoiceCandidate,
  type VoiceLike,
} from './characterVoices';
import {
  getCharacterCuePattern,
  speakDialogueSequence,
  stopAllAudio,
} from './audio';

const MULTILINGUAL_VOICES: VoiceLike[] = [
  // German
  { name: 'Microsoft Katja Online (Natural) - German', lang: 'de-DE' },
  { name: 'Microsoft Amala Online (Natural) - German', lang: 'de-DE' },
  { name: 'Microsoft Conrad Online (Natural) - German', lang: 'de-DE' },
  { name: 'Google Stefan Male German', lang: 'de-DE' },
  // English
  { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' },
  { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
  { name: 'Microsoft Jenny Online (Natural) - English (US)', lang: 'en-US' },
  { name: 'Microsoft Guy Online (Natural) - English (US)', lang: 'en-US' },
  // French
  { name: 'Microsoft Hortense Desktop - French', lang: 'fr-FR' },
  { name: 'Microsoft Julie Online - French', lang: 'fr-FR' },
  { name: 'Microsoft Paul Desktop - French', lang: 'fr-FR' },
  { name: 'Google Thomas French Male', lang: 'fr-FR' },
  // Spanish
  { name: 'Google Monica Espanol', lang: 'es-ES' },
  { name: 'Microsoft Helena Online - Spanish', lang: 'es-ES' },
  { name: 'Microsoft Alvaro Online (Natural) - Spanish', lang: 'es-ES' },
  { name: 'Microsoft Pablo Desktop - Spanish', lang: 'es-ES' },
  // Japanese
  { name: 'Google Kyoko Japanese Female', lang: 'ja-JP' },
  { name: 'Microsoft Haruka Desktop - Japanese', lang: 'ja-JP' },
  { name: 'Microsoft Ichiro Desktop - Japanese', lang: 'ja-JP' },
  { name: 'Microsoft Keita Online (Natural) - Japanese', lang: 'ja-JP' },
  // Korean
  { name: 'Microsoft SunHi Online (Natural) - Korean', lang: 'ko-KR' },
  { name: 'Google Yuna Korean', lang: 'ko-KR' },
  { name: 'Microsoft InJoon Online (Natural) - Korean', lang: 'ko-KR' },
  { name: 'Google Hyunsu Korean Male', lang: 'ko-KR' },
];

test('strict gender isolation never matches female keyword as male or swaps genders', () => {
  assert.equal(detectVoiceGender('Google Deutsch Female'), 'female');
  assert.equal(detectVoiceGender('Google Deutsch Male'), 'male');

  const onlyFemaleGerman: VoiceLike[] = [
    { name: 'Microsoft Katja Online (Natural) - German', lang: 'de-DE' },
    { name: 'Google Deutsch Female', lang: 'de-DE' },
  ];
  const maleChar = resolveCharacterProfile('male_25');
  assert.equal(
    pickCharacterVoice(onlyFemaleGerman, 'de-DE', maleChar),
    undefined,
    'Male character must never be assigned an explicitly female OS voice',
  );
  assert.ok(scoreCharacterVoiceCandidate(onlyFemaleGerman[0], 'de-DE', 'male') < -1000);

  const onlyMaleGerman: VoiceLike[] = [
    { name: 'Microsoft Conrad Online (Natural) - German', lang: 'de-DE' },
    { name: 'Google Deutsch Male', lang: 'de-DE' },
  ];
  const femaleChar = resolveCharacterProfile('female_25');
  assert.equal(
    pickCharacterVoice(onlyMaleGerman, 'de-DE', femaleChar),
    undefined,
    'Female character must never be assigned an explicitly male OS voice',
  );
});

test('all supported languages (German, English, Spanish, French, Japanese, Korean) match character gender cleanly', () => {
  const languages = ['de-DE', 'en-US', 'es-ES', 'fr-FR', 'ja-JP', 'ko-KR'];
  const maleProfile = resolveCharacterProfile('male_25');
  const femaleProfile = resolveCharacterProfile('female_25');

  for (const lang of languages) {
    const pickedMale = pickCharacterVoice(MULTILINGUAL_VOICES, lang, maleProfile);
    const pickedFemale = pickCharacterVoice(MULTILINGUAL_VOICES, lang, femaleProfile);

    assert.ok(pickedMale, `Expected male voice for ${lang}`);
    assert.ok(pickedFemale, `Expected female voice for ${lang}`);
    assert.equal(detectVoiceGender(pickedMale.name), 'male', `Voice ${pickedMale.name} for ${lang} must be male`);
    assert.equal(detectVoiceGender(pickedFemale.name), 'female', `Voice ${pickedFemale.name} for ${lang} must be female`);
    assert.notEqual(pickedMale.name, pickedFemale.name);
  }
});

test('age-based voice matching orders pitch cleanly from child down to elderly', () => {
  const child = resolveCharacterSpeechParams(resolveCharacterProfile('child_girl'), { lang: 'en-US' });
  const teen = resolveCharacterSpeechParams(resolveCharacterProfile('teen_girl'), { lang: 'en-US' });
  const youngAdult = resolveCharacterSpeechParams(resolveCharacterProfile('female_25'), { lang: 'en-US', expression: 'happy' });
  const middleAged = resolveCharacterSpeechParams(resolveCharacterProfile('female_35'), { lang: 'en-US', expression: 'happy' });
  const elderly = resolveCharacterSpeechParams(resolveCharacterProfile('elderly_female'), { lang: 'en-US', expression: 'happy' });

  assert.ok(child.pitch > teen.pitch, 'Child pitch should be higher than teen');
  assert.ok(teen.pitch > youngAdult.pitch, 'Teen pitch should be higher than young adult');
  assert.ok(youngAdult.pitch > middleAged.pitch, 'Young adult pitch should be higher than middle-aged');
  assert.ok(middleAged.pitch > elderly.pitch, 'Middle-aged pitch should be higher than elderly');
  assert.ok(elderly.rate < youngAdult.rate, 'Elderly cadence should be gentler and slower than young adult');

  // Auto metadata inference from numeric age
  const customKid = resolveCharacterProfile({ name: 'Timmy', age: 7, gender: 'male' });
  const customTeen = resolveCharacterProfile({ name: 'Ethan', age: 15, gender: 'male' });
  const customSenior = resolveCharacterProfile({ name: 'Grandpa Walter', age: 74 });
  assert.equal(customKid.ageGroup, 'child');
  assert.equal(customTeen.ageGroup, 'teen');
  assert.equal(customSenior.ageGroup, 'elderly');
  assert.equal(customSenior.gender, 'male');
});

test('bird and animal cartoons have unique voice IDs, distinct cue patterns, and distinct speech acoustics', () => {
  const animalIds = [
    'owl',
    'parrot_pip',
    'sparrow_sunny',
    'lion_leo',
    'bear_bruno',
    'cat_mimi',
    'fox_felix',
    'dog_baxter',
    'elephant_ellie',
    'monkey_milo',
    'rabbit_ruby',
  ];

  const voiceIds = new Set<string>();
  const signatures = new Set<string>();

  for (const id of animalIds) {
    const profile = CARTOON_CHARACTER_REGISTRY[id];
    assert.ok(profile, `Missing built-in profile for ${id}`);
    voiceIds.add(profile.voiceId);

    const params = resolveCharacterSpeechParams(profile, { lang: 'en-US' });
    const sig = `${profile.species}|${params.gender}|${params.pitch}|${params.rate}`;
    signatures.add(sig);

    const cue = getCharacterCuePattern(profile);
    assert.ok(cue.length > 0, `${id} should produce an audio cue pattern`);
  }

  assert.equal(voiceIds.size, animalIds.length, 'Every animal/bird cartoon must have a unique voiceId');
  assert.equal(signatures.size, animalIds.length, 'No two animal/bird cartoons should sound identical');

  // Bird checks: Owl is wise & lower pitched than energetic young parrot
  const owlParams = resolveCharacterSpeechParams(resolveCharacterProfile('owl'));
  const parrotParams = resolveCharacterSpeechParams(resolveCharacterProfile('parrot_pip'));
  assert.ok(owlParams.pitch < parrotParams.pitch);
  assert.ok(owlParams.rate < parrotParams.rate);

  // Automatic metadata detection for custom bird/animal descriptions
  const customEagle = resolveCharacterProfile({ name: 'Sky Eagle', description: 'wise male bird' });
  const customBear = resolveCharacterProfile({ name: 'Barnaby', animalType: 'bear', age: 48, gender: 'male' });
  assert.equal(customEagle.species, 'bird');
  assert.equal(customBear.species, 'bear');
  assert.notEqual(customEagle.voiceId, customBear.voiceId);
});

test('expressions (happy, sad, angry, funny, teacher, story) produce distinct vocal characteristics', () => {
  const baseChar = resolveCharacterProfile('female_25');
  const happy = resolveCharacterSpeechParams(baseChar, { expression: 'happy' });
  const sad = resolveCharacterSpeechParams(baseChar, { expression: 'sad' });
  const angry = resolveCharacterSpeechParams(baseChar, { expression: 'angry' });
  const funny = resolveCharacterSpeechParams(baseChar, { expression: 'funny' });
  const teacher = resolveCharacterSpeechParams(baseChar, { expression: 'teacher' });
  const story = resolveCharacterSpeechParams(baseChar, { expression: 'story' });

  assert.ok(happy.pitch > sad.pitch, 'Happy voice should be brighter than sad');
  assert.ok(happy.rate > sad.rate, 'Sad voice should be softer/slower than happy');
  assert.ok(angry.rate > sad.rate && angry.pitch < happy.pitch, 'Angry voice should be firmer and brisker');
  assert.ok(funny.pitch > teacher.pitch, 'Funny character voice should be more playful than teacher');
  assert.ok(story.rate < funny.rate, 'Storytelling cadence should be slightly calmer than funny');
});

test('multiple cartoon characters in dialogue get separate, non-mixed voices cleanly', () => {
  const speakers = [
    resolveCharacterProfile('male_25'),    // Herr Lukas
    resolveCharacterProfile('owl'),        // Professor Owl (elderly male bird)
    resolveCharacterProfile('female_25'),  // Frau Clara
    resolveCharacterProfile('solitaire'),  // Adelaide (female explorer)
  ];

  const allocated = allocateVoicesForCharacters(MULTILINGUAL_VOICES, 'de-DE', speakers);
  const assignedNames = speakers.map((s) => allocated.get(s.voiceId)?.name);

  assert.ok(assignedNames.every(Boolean), 'Every speaker should receive a matching voice');
  // Herr Lukas & Professor Owl should both get distinct German male voices
  assert.equal(detectVoiceGender(assignedNames[0]!), 'male');
  assert.equal(detectVoiceGender(assignedNames[1]!), 'male');
  assert.notEqual(assignedNames[0], assignedNames[1], 'Two male cartoon characters should get distinct OS voices');

  // Frau Clara & Adelaide should both get distinct German female voices
  assert.equal(detectVoiceGender(assignedNames[2]!), 'female');
  assert.equal(detectVoiceGender(assignedNames[3]!), 'female');
  assert.notEqual(assignedNames[2], assignedNames[3], 'Two female cartoon characters should get distinct OS voices');
});

test('speakDialogueSequence coordinates turn-taking cleanly without mixing speaker order', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalUtterance = (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;

  const spokenTurns: Array<{ text: string; voiceName?: string; pitch: number; rate: number }> = [];

  class MockUtterance {
    text: string;
    lang = '';
    voice: VoiceLike | null = null;
    rate = 1;
    pitch = 1;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }

  const mockWindow = {
    setTimeout: (fn: () => void, ms?: number) => setTimeout(fn, Math.min(ms ?? 0, 5)),
    clearTimeout: (id: number) => clearTimeout(id),
    speechSynthesis: {
      speaking: false,
      paused: false,
      cancel: () => {},
      getVoices: () => MULTILINGUAL_VOICES,
      speak: (utt: MockUtterance) => {
        spokenTurns.push({
          text: utt.text,
          voiceName: utt.voice?.name,
          pitch: utt.pitch,
          rate: utt.rate,
        });
        setTimeout(() => utt.onend?.(), 1);
      },
    },
  };

  (globalThis as { window?: unknown }).window = mockWindow;
  (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = MockUtterance;

  return new Promise<void>((resolve, reject) => {
    const turnProfiles: string[] = [];
    speakDialogueSequence({
      defaultLang: 'de-DE',
      turns: [
        { characterId: 'male_25', text: 'Hallo! Ich bin Herr Lukas.', pauseAfterMs: 2 },
        { characterId: 'solitaire', text: 'Hallo! Ich bin Adelaide.', pauseAfterMs: 2 },
      ],
      onTurnStart: (_idx, profile) => {
        turnProfiles.push(profile.voiceId);
      },
      onEnd: () => {
        try {
          assert.deepEqual(turnProfiles, [
            'fluentix_voice_lukas_25',
            'fluentix_voice_adelaide',
          ]);
          assert.equal(spokenTurns.length, 2);
          assert.equal(detectVoiceGender(spokenTurns[0].voiceName!), 'male');
          assert.equal(detectVoiceGender(spokenTurns[1].voiceName!), 'female');
          assert.notEqual(spokenTurns[0].voiceName, spokenTurns[1].voiceName);
          assert.ok(spokenTurns[1].pitch > spokenTurns[0].pitch);
          stopAllAudio();
          resolve();
        } catch (err) {
          reject(err);
        } finally {
          (globalThis as { window?: unknown }).window = originalWindow;
          (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = originalUtterance;
        }
      },
    });
  });
});
