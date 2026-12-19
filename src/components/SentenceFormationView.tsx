import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';
import type {
  ExplanationLanguage,
  Lesson,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import {
  getExplanationSpeechPayload,
  type VoiceToneMode,
} from '../utils/audio';
import { normalizeAnswer } from '../utils/progression';
import { AudioControlBar } from './AudioControlBar';
import { AudioPlayButton } from './AudioPlayButton';
import { SpeakingPracticeWidget } from './SpeakingPracticeWidget';

interface SentenceFormationViewProps {
  lesson: Lesson;
  speechLang: string;
  speechRate: 'normal' | 'slow';
  playbackSpeed: PlaybackSpeedRate;
  teacherGender: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  explanationLanguage: ExplanationLanguage;
  voiceMode?: VoiceToneMode;
  onChangeSpeed: (speed: PlaybackSpeedRate) => void;
  onOpenSettings: () => void;
  onStartQuiz: () => void;
}

function deterministicOrder(tokens: string[], seedInput: string): string[] {
  const copy = tokens.slice();
  let seed = 7;
  for (let i = 0; i < seedInput.length; i += 1) {
    seed = (seed * 33 + seedInput.charCodeAt(i)) % 99991;
  }
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const SentenceFormationView: React.FC<SentenceFormationViewProps> = ({
  lesson,
  speechLang,
  speechRate,
  playbackSpeed,
  teacherGender,
  teacherAge = 25,
  avatarId,
  explanationLanguage,
  voiceMode = 'decent_teacher',
  onChangeSpeed,
  onOpenSettings,
  onStartQuiz,
}) => {
  const exercises = lesson.sentenceExercises ?? [];
  const [selectedMap, setSelectedMap] = useState<Record<string, number[]>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean | null>>({});

  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';

  const banks = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const ex of exercises) {
      out[ex.id] = deterministicOrder(
        [...ex.correctTokens, ...ex.distractorTokens],
        ex.id,
      );
    }
    return out;
  }, [exercises]);

  const toggleToken = (exerciseId: string, tokenIndex: number) => {
    setCheckedMap((prev) => ({ ...prev, [exerciseId]: null }));
    setSelectedMap((prev) => {
      const current = prev[exerciseId] ?? [];
      const next = current.includes(tokenIndex)
        ? current.filter((i) => i !== tokenIndex)
        : [...current, tokenIndex];
      return { ...prev, [exerciseId]: next };
    });
  };

  const resetExercise = (exerciseId: string) => {
    setSelectedMap((prev) => ({ ...prev, [exerciseId]: [] }));
    setCheckedMap((prev) => ({ ...prev, [exerciseId]: null }));
  };

  const checkExercise = (exerciseId: string, targetSentence: string) => {
    const bank = banks[exerciseId] ?? [];
    const indices = selectedMap[exerciseId] ?? [];
    const built = indices.map((i) => bank[i]).join(' ');
    const isCorrect = normalizeAnswer(built) === normalizeAnswer(targetSentence);
    setCheckedMap((prev) => ({ ...prev, [exerciseId]: isCorrect }));
  };

  return (
    <div className="space-y-6">
      <div className="cartoon-card p-6 space-y-5">
        <div>
          <p className="text-xs font-bold text-[#2563EB]">
            Sentence Formation · <span className="tabular-nums">{exercises.length}</span> guided exercises
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
            {lesson.title}
          </h2>
          {showEnglish && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
              {lesson.teachingIntroEnglish}
            </p>
          )}
          {showTamil && (
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#1E1B4B] font-tamil">
              {lesson.teachingIntroTamil}
            </p>
          )}
        </div>

        <AudioControlBar
          sampleText={exercises[0]?.audioText || lesson.title}
          sampleLang={speechLang}
          teacherGender={teacherGender}
          teacherAge={teacherAge}
          characterId={avatarId}
          playbackSpeed={playbackSpeed}
          onChangeSpeed={onChangeSpeed}
          onOpenSettings={onOpenSettings}
        />
      </div>

      <div className="space-y-5">
        {exercises.map((ex, idx) => {
          const bank = banks[ex.id] ?? [];
          const pickedIndices = selectedMap[ex.id] ?? [];
          const builtSentence = pickedIndices.map((i) => bank[i]).join(' ');
          const status = checkedMap[ex.id];
          const guideSpeech = getExplanationSpeechPayload(
            explanationLanguage,
            ex.explanationEnglish,
            ex.explanationTamil,
          );

          return (
            <section key={ex.id} className="cartoon-card p-6 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#2563EB]">
                  Exercise <span className="tabular-nums">{idx + 1}</span> · {ex.grammarFocus}
                </p>
                {showEnglish && (
                  <h3 className="mt-1 font-display text-xl font-bold text-[#1E1B4B]">
                    {ex.promptEnglish}
                  </h3>
                )}
                {showTamil && (
                  <p className="mt-1 text-sm text-slate-700 font-tamil">{ex.promptTamil}</p>
                )}
              </div>

              <div className="min-h-[58px] rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-3 flex flex-wrap items-center gap-2">
                {pickedIndices.length === 0 ? (
                  <span className="text-xs font-medium text-slate-500">
                    Tap word tiles below to build the sentence...
                  </span>
                ) : (
                  pickedIndices.map((bankIdx) => (
                    <button
                      key={`picked-${bankIdx}`}
                      type="button"
                      onClick={() => toggleToken(ex.id, bankIdx)}
                      className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-3 py-1.5 text-sm font-bold text-[#1E1B4B] hover:bg-[#FDE047]"
                    >
                      {bank[bankIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {bank.map((token, tIdx) => {
                  const used = pickedIndices.includes(tIdx);
                  return (
                    <button
                      key={`bank-${tIdx}`}
                      type="button"
                      disabled={used}
                      onClick={() => toggleToken(ex.id, tIdx)}
                      className={`rounded-xl border-2 px-3.5 py-1.5 text-sm font-semibold transition-all ${
                        used
                          ? 'border-slate-200 bg-slate-100 text-slate-400'
                          : 'border-[#1E1B4B] bg-white text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      {token}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!builtSentence}
                  onClick={() => checkExercise(ex.id, ex.targetSentence)}
                  className="cartoon-btn-primary px-4 py-2 text-xs font-bold"
                >
                  Check Sentence
                </button>
                <button
                  type="button"
                  onClick={() => resetExercise(ex.id)}
                  className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <AudioPlayButton
                  text={ex.audioText}
                  lang={speechLang}
                  speed={speechRate}
                  playbackSpeed={playbackSpeed}
                  teacherGender={teacherGender}
                  teacherAge={teacherAge}
                  characterId={avatarId}
                  voiceMode={voiceMode}
                  label="Hear Target"
                  variant="secondary"
                  size="sm"
                />
                <AudioPlayButton
                  text={guideSpeech.text}
                  lang={guideSpeech.lang}
                  fallbackText={guideSpeech.fallbackText}
                  fallbackLang={guideSpeech.fallbackLang}
                  speed={speechRate}
                  playbackSpeed={playbackSpeed}
                  teacherGender={teacherGender}
                  teacherAge={teacherAge}
                  characterId={avatarId}
                  expression="teacher"
                  voiceMode={voiceMode}
                  label="Hear Guide"
                  variant="sunny"
                  size="sm"
                />
              </div>

              <SpeakingPracticeWidget
                targetPhrase={ex.targetSentence}
                pronunciationGuide={ex.pronunciation}
                speechLang={speechLang}
                teacherGender={teacherGender}
                teacherAge={teacherAge}
                characterId={avatarId}
                playbackSpeed={playbackSpeed}
                explanationLanguage={explanationLanguage}
              />

              {status !== null && status !== undefined && (
                <div
                  role="status"
                  className={`rounded-xl border-2 border-[#1E1B4B] p-4 ${
                    status ? 'bg-[#D1FAE5]' : 'bg-[#FFE4E6]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {status ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-[#065F46]" aria-hidden="true" />
                        <span className="text-sm font-bold text-[#065F46]">
                          Correct! &ldquo;{ex.targetSentence}&rdquo; ({ex.pronunciation})
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-[#9F1239]" aria-hidden="true" />
                        <span className="text-sm font-bold text-[#9F1239]">
                          Not quite — Target: &ldquo;{ex.targetSentence}&rdquo;
                        </span>
                      </>
                    )}
                  </div>
                  {showEnglish && (
                    <p className="mt-1.5 text-sm text-[#1E1B4B]">{ex.explanationEnglish}</p>
                  )}
                  {showTamil && (
                    <p className="mt-1 text-sm text-slate-800 font-tamil">{ex.explanationTamil}</p>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="cartoon-card flex items-center justify-end p-5">
        <button
          type="button"
          onClick={onStartQuiz}
          className="cartoon-btn-mint inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>Take Sentence Mastery Test ({lesson.passScore}% Required)</span>
        </button>
      </div>
    </div>
  );
};
