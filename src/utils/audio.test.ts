import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSpeakingMatch,
  getExplanationSpeechPayload,
  pickPreferredVoice,
  resolveSpeechParams,
  type VoiceLike,
} from './audio';

test('pickPreferredVoice prefers natural Google/Indian voices over robotic engines', () => {
  const voices: VoiceLike[] = [
    { name: 'eSpeak English', lang: 'en-US' },
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Google Tamil', lang: 'ta-IN' },
    { name: 'eSpeak Spanish', lang: 'es-ES' },
    { name: 'Google español', lang: 'es-ES' },
  ];

  const pickedEn = pickPreferredVoice(voices, 'en-IN');
  assert.ok(pickedEn);
  assert.equal(pickedEn.lang, 'en-IN');

  const pickedTa = pickPreferredVoice(voices, 'ta-IN');
  assert.ok(pickedTa);
  assert.equal(pickedTa.lang, 'ta-IN');

  const pickedEs = pickPreferredVoice(voices, 'es-ES');
  assert.ok(pickedEs);
  assert.equal(pickedEs.name, 'Google español');
});

test('pickPreferredVoice selects gender-matched German male vs female voices cleanly', () => {
  const germanVoices: VoiceLike[] = [
    { name: 'Microsoft Katja Online (Natural) - German (Germany)', lang: 'de-DE' },
    { name: 'Microsoft Conrad Online (Natural) - German (Germany)', lang: 'de-DE' },
    { name: 'Google Deutsch Female', lang: 'de-DE' },
    { name: 'Stefan Male German', lang: 'de-DE' },
  ];

  const pickedMale = pickPreferredVoice(germanVoices, 'de-DE', 'male');
  assert.ok(pickedMale);
  assert.match(pickedMale.name, /Conrad|Stefan|Male/i);

  const pickedFemale = pickPreferredVoice(germanVoices, 'de-DE', 'female');
  assert.ok(pickedFemale);
  assert.match(pickedFemale.name, /Katja|Female/i);
  assert.notEqual(pickedMale.name, pickedFemale.name);
});

test('resolveSpeechParams uses polite unhurried pacing and distinct male vs female pitch', () => {
  const teacherEs = resolveSpeechParams('normal', 'decent_teacher', 'es-ES');
  assert.ok(teacherEs.rate < 0.9);
  assert.ok(teacherEs.pitch >= 1.0);

  const teacherTa = resolveSpeechParams('normal', 'decent_teacher', 'ta-IN');
  assert.ok(teacherTa.rate < 0.95);

  const slowMode = resolveSpeechParams('slow', 'decent_teacher', 'fr-FR');
  assert.ok(slowMode.rate < 0.7);

  const maleGerman = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'male', 1);
  const femaleGerman = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'female', 1);
  assert.ok(maleGerman.pitch < 1.0, 'Male voice should use deeper natural pitch');
  assert.ok(femaleGerman.pitch > maleGerman.pitch, 'Female pitch should be clearly higher than male');

  const slowRate = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'male', 0.7);
  const fastRate = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'male', 1.15);
  assert.ok(fastRate.rate > slowRate.rate);
});

test('getExplanationSpeechPayload builds English, Tamil, and Bilingual speech cleanly', () => {
  const enOnly = getExplanationSpeechPayload(
    'english',
    'A sounds like ah.',
    'A என்பது ஆ போல ஒலிக்கும்.',
  );
  assert.equal(enOnly.lang, 'en-IN');
  assert.equal(enOnly.text, 'A sounds like ah.');

  const taOnly = getExplanationSpeechPayload(
    'tamil',
    'A sounds like ah.',
    'A என்பது ஆ போல ஒலிக்கும்.',
  );
  assert.equal(taOnly.lang, 'ta-IN');
  assert.match(taOnly.text, /ஆ/);

  const bilingual = getExplanationSpeechPayload(
    'bilingual',
    'A sounds like ah.',
    'A என்பது ஆ போல ஒலிக்கும்.',
  );
  assert.equal(bilingual.lang, 'ta-IN');
  assert.ok(bilingual.text.includes('A sounds like ah.'));
});

test('evaluateSpeakingMatch compares spoken phrases accurately', () => {
  assert.equal(evaluateSpeakingMatch('Guten Morgen!', 'guten morgen').matched, true);
  assert.equal(evaluateSpeakingMatch('Entschuldigung', 'Danke').matched, false);
});

test('resolveSpeechParams differentiates age 25 vs 35 and supports Hindi, Telugu, and Malayalam payloads', () => {
  const male25 = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'male', 1, 25);
  const male35 = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'male', 1, 35);
  assert.ok(male35.pitch < male25.pitch, '35yr male mentor pitch should be deeper than 25yr');
  assert.ok(male35.rate < male25.rate, '35yr male mentor pace should be slightly calmer');

  const female25 = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'female', 1, 25);
  const female35 = resolveSpeechParams('normal', 'decent_teacher', 'de-DE', 'female', 1, 35);
  assert.ok(female35.pitch < female25.pitch);
  assert.ok(female25.pitch > male25.pitch);

  const hiPayload = getExplanationSpeechPayload('hindi', 'Apple means Apfel', 'ஆப்பிள்');
  assert.equal(hiPayload.lang, 'hi-IN');
  const tePayload = getExplanationSpeechPayload('telugu', 'Apple means Apfel', 'ஆப்பிள்');
  assert.equal(tePayload.lang, 'te-IN');
  const mlPayload = getExplanationSpeechPayload('malayalam', 'Apple means Apfel', 'ஆப்பிள்');
  assert.equal(mlPayload.lang, 'ml-IN');
});

