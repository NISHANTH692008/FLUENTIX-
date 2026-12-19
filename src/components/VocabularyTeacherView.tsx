import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Layers,
  RotateCw,
} from 'lucide-react';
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
import { AudioControlBar } from './AudioControlBar';
import { AudioPlayButton } from './AudioPlayButton';
import { SpeakingPracticeWidget } from './SpeakingPracticeWidget';

interface VocabularyTeacherViewProps {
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

export const VocabularyTeacherView: React.FC<VocabularyTeacherViewProps> = ({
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
  const items = lesson.vocabularyItems ?? [];
  const [mode, setMode] = useState<'teach' | 'flashcards'>('teach');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (items.length === 0) {
    return null;
  }

  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';
  const current = items[Math.min(activeIndex, items.length - 1)];
  const isLast = activeIndex === items.length - 1;

  const handleSelectWord = (index: number) => {
    setActiveIndex(index);
    setIsFlipped(false);
  };

  const guideSpeech = getExplanationSpeechPayload(
    explanationLanguage,
    `${current.englishMeaning}. ${current.teacherNoteEnglish}`,
    `${current.tamilMeaning}. ${current.teacherNoteTamil}`,
  );

  return (
    <div className="space-y-6">
      <div className="cartoon-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#2563EB]">
              Vocabulary Lesson · Word{' '}
              <span className="tabular-nums">
                {activeIndex + 1} of {items.length}
              </span>
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
              {lesson.title}
            </h2>
            {showEnglish && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
                {lesson.teachingIntroEnglish}
              </p>
            )}
            {showTamil && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-700 font-tamil">
                {lesson.teachingIntroTamil}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('teach');
                setIsFlipped(false);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                mode === 'teach'
                  ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                  : 'text-slate-600 hover:text-[#1E1B4B]'
              }`}
            >
              Guided Lesson
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('flashcards');
                setIsFlipped(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                mode === 'flashcards'
                  ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                  : 'text-slate-600 hover:text-[#1E1B4B]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Flashcard Drill</span>
            </button>
          </div>
        </div>

        <AudioControlBar
          sampleText={current.audioText}
          sampleLang={speechLang}
          teacherGender={teacherGender}
          teacherAge={teacherAge}
          characterId={avatarId}
          playbackSpeed={playbackSpeed}
          onChangeSpeed={onChangeSpeed}
          onOpenSettings={onOpenSettings}
        />

        <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#CBD5E1] pt-4">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectWord(idx)}
              className={`rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold transition-all whitespace-nowrap ${
                idx === activeIndex
                  ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
              }`}
            >
              {item.word}
            </button>
          ))}
        </div>
      </div>

      {mode === 'teach' ? (
        <div className="cartoon-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-6 border-b-2 border-dashed border-[#CBD5E1] pb-6">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {current.partOfSpeech} · Pronunciation: {current.pronunciation}
              </p>
              <h3 className="mt-1 font-display text-4xl font-bold text-[#1E1B4B]">
                {current.word}
              </h3>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                {showEnglish && (
                  <p className="text-lg font-bold text-[#2563EB]">
                    {current.englishMeaning}
                  </p>
                )}
                {showEnglish && showTamil && (
                  <span className="text-slate-300" aria-hidden="true">·</span>
                )}
                {showTamil && (
                  <p className="text-lg font-bold text-[#1E1B4B] font-tamil">
                    {current.tamilMeaning}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <AudioPlayButton
                text={current.audioText}
                lang={speechLang}
                speed={speechRate}
                playbackSpeed={playbackSpeed}
                teacherGender={teacherGender}
                teacherAge={teacherAge}
                characterId={avatarId}
                voiceMode={voiceMode}
                label="Play Word"
                variant="primary"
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
                label={explanationLanguage === 'english' ? 'Hear Guide' : 'Hear Explanation'}
                variant="sunny"
                size="sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h4 className="text-sm font-bold text-[#1E1B4B]">Teacher Note</h4>
              {showEnglish && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {current.teacherNoteEnglish}
                </p>
              )}
              {showTamil && (
                <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B] font-tamil">
                  {current.teacherNoteTamil}
                </p>
              )}
            </div>

            <div className="rounded-2xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-[#2563EB]">Example Sentence</h4>
                <AudioPlayButton
                  text={current.exampleSentence.audioText}
                  lang={speechLang}
                  speed={speechRate}
                  playbackSpeed={playbackSpeed}
                  teacherGender={teacherGender}
                  teacherAge={teacherAge}
                  characterId={avatarId}
                  voiceMode={voiceMode}
                  label="Hear Sentence"
                  variant="secondary"
                  size="sm"
                />
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#1E1B4B]">
                {current.exampleSentence.original}
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-600">
                {current.exampleSentence.pronunciation}
              </p>
              {showEnglish && (
                <p className="mt-2 text-sm text-slate-700">
                  {current.exampleSentence.english}
                </p>
              )}
              {showTamil && (
                <p className="mt-1 text-sm text-[#1E1B4B] font-tamil">
                  {current.exampleSentence.tamil}
                </p>
              )}
            </div>
          </div>

          <SpeakingPracticeWidget
            targetPhrase={current.word}
            pronunciationGuide={current.pronunciation}
            speechLang={speechLang}
            teacherGender={teacherGender}
            teacherAge={teacherAge}
            characterId={avatarId}
            playbackSpeed={playbackSpeed}
            explanationLanguage={explanationLanguage}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-5">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => handleSelectWord(Math.max(0, activeIndex - 1))}
              className="cartoon-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous Word</span>
            </button>

            {!isLast ? (
              <button
                type="button"
                onClick={() => handleSelectWord(Math.min(items.length - 1, activeIndex + 1))}
                className="cartoon-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <span>Next Word</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartQuiz}
                className="cartoon-btn-mint inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Take Vocabulary Test ({lesson.passScore}% Required)</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="cartoon-card p-6 space-y-5">
          <div className="mx-auto max-w-xl perspective-1000">
            <div
              className={`relative min-h-[260px] w-full transition-transform duration-300 preserve-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF3C7] p-8 flex flex-col items-center justify-center text-center shadow-[0_4px_0_#1E1B4B]">
                <p className="text-xs font-semibold text-slate-600">
                  {current.partOfSpeech} · Tap flip to reveal meaning
                </p>
                <p className="mt-3 font-display text-4xl font-bold text-[#1E1B4B]">
                  {current.word}
                </p>
                <p className="mt-2 font-mono text-sm text-slate-700">
                  {current.pronunciation}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <AudioPlayButton
                    text={current.audioText}
                    lang={speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label="Listen"
                    variant="secondary"
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="cartoon-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip Card</span>
                  </button>
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-8 flex flex-col items-center justify-center text-center shadow-[0_4px_0_#1E1B4B]">
                <p className="text-xs font-semibold text-slate-600">{current.word}</p>
                {showEnglish && (
                  <p className="mt-2 font-display text-2xl font-bold text-[#2563EB]">
                    {current.englishMeaning}
                  </p>
                )}
                {showTamil && (
                  <p className="mt-1 text-lg font-bold text-[#1E1B4B] font-tamil">
                    {current.tamilMeaning}
                  </p>
                )}
                <p className="mt-4 text-sm text-slate-700">
                  &ldquo;{current.exampleSentence.original}&rdquo; —{' '}
                  {showEnglish ? current.exampleSentence.english : current.exampleSentence.tamil}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <AudioPlayButton
                    text={current.exampleSentence.audioText}
                    lang={speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label="Hear Example"
                    variant="secondary"
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show Word</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-4">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => handleSelectWord(Math.max(0, activeIndex - 1))}
              className="cartoon-btn-secondary px-4 py-2 text-sm font-semibold"
            >
              Previous Card
            </button>

            <div className="flex items-center gap-3">
              {!isLast && (
                <button
                  type="button"
                  onClick={() => handleSelectWord(Math.min(items.length - 1, activeIndex + 1))}
                  className="cartoon-btn-secondary px-4 py-2 text-sm font-semibold"
                >
                  Next Card
                </button>
              )}
              <button
                type="button"
                onClick={onStartQuiz}
                className="cartoon-btn-mint inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Take Vocabulary Test</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
