import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import type {
  ExplanationLanguage,
  Lesson,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import {
  TEACHER_PROFILES,
  formatTeacherBadge,
  getExplanationSpeechPayload,
  type VoiceToneMode,
} from '../utils/audio';
import { getLanguageDisplayLabel, getLocalizedGuidance } from '../utils/multilingual';
import { STARTER_ESSENTIALS_BY_COURSE } from '../data/alphabetVocabulary';
import { AudioControlBar } from './AudioControlBar';
import { AudioPlayButton } from './AudioPlayButton';
import { MascotIllustration } from './MascotIllustration';
import { SpeakingPracticeWidget } from './SpeakingPracticeWidget';
import { WritingCanvas } from './WritingCanvas';

interface AlphabetTeacherViewProps {
  lesson: Lesson;
  courseId: string;
  courseName?: string;
  speechLang: string;
  speechRate: 'normal' | 'slow';
  playbackSpeed: PlaybackSpeedRate;
  teacherGender: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  explanationLanguage: ExplanationLanguage;
  voiceMode?: VoiceToneMode;
  practicedIds: string[];
  onChangeSpeed: (speed: PlaybackSpeedRate) => void;
  onOpenSettings: () => void;
  onMarkPracticed: (itemId: string) => void;
  onStartQuiz: () => void;
}

export const AlphabetTeacherView: React.FC<AlphabetTeacherViewProps> = ({
  lesson,
  courseId,
  courseName,
  speechLang,
  speechRate,
  playbackSpeed,
  teacherGender,
  teacherAge = 25,
  avatarId,
  explanationLanguage,
  voiceMode = 'decent_teacher',
  practicedIds,
  onChangeSpeed,
  onOpenSettings,
  onMarkPracticed,
  onStartQuiz,
}) => {
  const items = lesson.alphabetItems ?? [];
  const starterMeta = STARTER_ESSENTIALS_BY_COURSE[courseId];
  const hasStarterEssentials = Boolean(starterMeta?.essentials?.length) && lesson.order === 1;
  const [sectionTab, setSectionTab] = useState<'essentials' | 'alphabet'>(
    courseId === 'german' && lesson.order === 1 ? 'essentials' : 'alphabet',
  );
  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) {
    return null;
  }

  const current = items[Math.min(activeIndex, items.length - 1)];
  const isPracticed = practicedIds.includes(current.id);
  const isLast = activeIndex === items.length - 1;
  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';
  const teacher = TEACHER_PROFILES[teacherGender];
  const regionalGuidance = getLocalizedGuidance(explanationLanguage);
  const isRegionalExtra =
    explanationLanguage === 'hindi' ||
    explanationLanguage === 'telugu' ||
    explanationLanguage === 'malayalam';

  const languageLabel = courseName ?? starterMeta?.languageName ?? 'Language';
  const isJapanese =
    courseId === 'japanese' || starterMeta?.scriptKind === 'japanese';
  const upperLabel = current.uppercase ?? current.character;
  const lowerLabel =
    current.lowercase ??
    (current.character === 'ß' ? 'ß' : current.character.toLowerCase());

  const explanationAudio = getExplanationSpeechPayload(
    explanationLanguage,
    `${current.englishExplanation} ${current.howToPronounceEnglish}`,
    `${current.tamilExplanation} ${current.howToPronounceTamil}`,
  );

  const commonWords = current.commonWords ?? [];

  return (
    <div className="space-y-6">
      {/* Lesson intro + Active Cartoon Teacher + Audio Control Bar */}
      <div className="cartoon-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-bold text-[#2563EB]">
              Alphabet Lesson ·{' '}
              {items.length === 1 ? (
                <span>
                  {isJapanese ? `Character ${current.character}` : `Letter ${upperLabel}`} ({commonWords.length} Words)
                </span>
              ) : (
                <span>
                  Character{' '}
                  <span className="tabular-nums">
                    {activeIndex + 1} of {items.length}
                  </span>
                </span>
              )}
              {lesson.quiz.length === 20 && ' · Ends with 20-MCQ Exam (18/20 to Pass)'}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
              {lesson.title}
            </h2>
            {showEnglish && (
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {lesson.teachingIntroEnglish}
              </p>
            )}
            {showTamil && (
              <p className="mt-1.5 text-sm leading-relaxed text-[#1E1B4B] font-tamil">
                {lesson.teachingIntroTamil}
              </p>
            )}
            {isRegionalExtra && (
              <p className="mt-2 rounded-xl border border-[#2563EB]/40 bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#1E1B4B]">
                {regionalGuidance.studyTip}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-[#1E1B4B]">
                {formatTeacherBadge(teacherGender, teacherAge)}
              </p>
              <p className="text-[11px] font-semibold text-[#2563EB]">
                {getLanguageDisplayLabel(explanationLanguage)}
              </p>
            </div>
            <MascotIllustration
              variant={teacher.portraitVariant}
              alt={teacher.name}
              className="h-16 w-16 rounded-2xl bg-[#FEF3C7]"
            />
          </div>
        </div>

        {/* Sequential Flow Indicator: Learn 10 words -> Sentences -> Practice -> MCQ Test */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
          <div className="rounded-xl border border-[#1E1B4B] bg-[#EFF6FF] px-3 py-2 text-[#1E1B4B]">
            1. {isJapanese ? `Hiragana ${current.character}` : `Letter ${upperLabel}`} &amp; {commonWords.length || 10} Words
          </div>
          <div className="rounded-xl border border-[#1E1B4B] bg-[#FEF9C3] px-3 py-2 text-[#1E1B4B]">
            2. Sentences &amp; Tamil Meanings
          </div>
          <div className="rounded-xl border border-[#1E1B4B] bg-[#ECFDF5] px-3 py-2 text-[#065F46]">
            3. Audio &amp; Speaking Practice
          </div>
          <button
            type="button"
            onClick={onStartQuiz}
            className="rounded-xl border-2 border-[#1E1B4B] bg-[#D1FAE5] px-3 py-2 text-left text-[#065F46] hover:bg-[#A7F3D0] transition-colors"
          >
            4. Start {lesson.quiz.length}-MCQ Test →
          </button>
        </div>

        <AudioControlBar
          sampleText={
            sectionTab === 'essentials' && starterMeta
              ? starterMeta.sampleText
              : `${current.audioText}. ${current.exampleWord.audioText}`
          }
          sampleLang={speechLang}
          teacherGender={teacherGender}
          teacherAge={teacherAge}
          characterId={avatarId}
          playbackSpeed={playbackSpeed}
          onChangeSpeed={onChangeSpeed}
          onOpenSettings={onOpenSettings}
        />

        {hasStarterEssentials && starterMeta && (
          <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#CBD5E1] pt-4">
            <button
              type="button"
              onClick={() => setSectionTab('essentials')}
              data-testid="tab-starter-essentials"
              className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                sectionTab === 'essentials'
                  ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_3px_0_#1E1B4B]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              <span>{starterMeta.tabLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('alphabet')}
              data-testid="tab-alphabet-letters"
              className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                sectionTab === 'alphabet'
                  ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_3px_0_#1E1B4B]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
              }`}
            >
              <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>
                {items.length === 1
                  ? isJapanese
                    ? `Step 2 · Hiragana ${current.character} & 10 Words`
                    : `Step 2 · Letter ${upperLabel} (${lowerLabel}) & 10 ${upperLabel}-Words`
                  : isJapanese
                  ? `Step 2 · Hiragana (${items[0].character}–${items[items.length - 1].character}) & 10 Words Each`
                  : `Step 2 · Letters (${items[0].character}–${items[items.length - 1].character}) & 10 Words Each`}
              </span>
            </button>
          </div>
        )}

        {sectionTab === 'alphabet' && items.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#CBD5E1] pt-4">
            {items.map((item, idx) => {
              const done = practicedIds.includes(item.id);
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={selected ? 'step' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition-all whitespace-nowrap ${
                    selected
                      ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B]'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B] hover:bg-[#FFFBF2]'
                  }`}
                >
                  <span>
                    {isJapanese
                      ? item.character
                      : item.lowercase && item.lowercase !== (item.uppercase ?? item.character)
                      ? `${item.uppercase ?? item.character} ${item.lowercase}`
                      : item.uppercase ?? item.character}
                  </span>
                  {done && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 1: 10 Everyday Starter Words First */}
      {hasStarterEssentials && starterMeta && sectionTab === 'essentials' && (
        <section
          aria-label={`10 Common Everyday ${languageLabel} Words First`}
          className="cartoon-card p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
            <div>
              <p className="text-xs font-bold text-[#2563EB]">
                {starterMeta.eyebrow}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[#1E1B4B]">
                {starterMeta.heading}
              </h3>
              {showEnglish && (
                <p className="mt-1 text-sm text-slate-700">
                  {starterMeta.descriptionEnglish}
                </p>
              )}
              {showTamil && (
                <p className="mt-1 text-sm font-tamil text-[#1E1B4B]">
                  {starterMeta.descriptionTamil}
                </p>
              )}
            </div>

            <button
              type="button"
              data-testid="continue-to-letter-btn"
              onClick={() => setSectionTab('alphabet')}
              className="cartoon-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold whitespace-nowrap"
            >
              <span>
                Continue to {isJapanese ? `Hiragana ${current.character}` : `Letter ${upperLabel}`} &amp; 10 Words
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {starterMeta.essentials.map((entry, idx) => (
              <article
                key={`${courseId}-essential-${entry.word}`}
                className="rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#2563EB] tabular-nums">
                      #{idx + 1} · {entry.pronunciationEnglish} ({entry.pronunciationTamil})
                    </span>
                    <h4 className="mt-0.5 font-display text-xl font-bold text-[#1E1B4B]">
                      {entry.word}
                    </h4>
                    <p className="mt-1 text-sm text-slate-800">
                      <span className="font-semibold">{entry.englishMeaning}</span>
                      {' · '}
                      <span className="font-tamil font-bold text-[#1E1B4B]">
                        {entry.tamilMeaning}
                      </span>
                    </p>
                  </div>
                  <AudioPlayButton
                    text={entry.audioText}
                    lang={speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label="Hear"
                    variant="primary"
                    size="sm"
                  />
                </div>

                <div className="rounded-xl border border-[#CBD5E1] bg-white p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#1E1B4B]">
                      {entry.exampleSentence.german}
                    </p>
                    <AudioPlayButton
                      text={entry.exampleSentence.audioText}
                      lang={speechLang}
                      speed={speechRate}
                      playbackSpeed={playbackSpeed}
                      teacherGender={teacherGender}
                      teacherAge={teacherAge}
                      characterId={avatarId}
                      voiceMode={voiceMode}
                      label="Sentence"
                      variant="secondary"
                      size="sm"
                    />
                  </div>
                  <p className="font-mono text-xs text-slate-600">
                    {entry.exampleSentence.pronunciation}
                  </p>
                  <p className="text-xs text-slate-700">
                    {entry.exampleSentence.english} ·{' '}
                    <span className="font-tamil text-[#1E1B4B]">
                      {entry.exampleSentence.tamil}
                    </span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 2: Character Stage + Writing Pad + 10 Common Words Grid */}
      {sectionTab === 'alphabet' && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 cartoon-card p-6 flex flex-col justify-between">
              <div>
                {/* Uppercase / Lowercase Character Card + Pronunciation + Audio */}
                <div className="flex flex-wrap items-center justify-between gap-6 border-b-2 border-dashed border-[#CBD5E1] pb-6">
                  <div className="flex items-center gap-5">
                    <div
                      className="flex h-28 min-w-[7rem] px-3 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF3C7] font-display text-5xl font-bold text-[#1E1B4B] shadow-[0_4px_0_#1E1B4B]"
                      aria-label={
                        isJapanese
                          ? `Hiragana character ${current.character}`
                          : `Character ${upperLabel} ${lowerLabel}`
                      }
                    >
                      {isJapanese
                        ? current.character
                        : upperLabel !== lowerLabel
                        ? `${upperLabel} ${lowerLabel}`
                        : upperLabel}
                    </div>

                    <div>
                      {isJapanese ? (
                        <p className="text-xs font-semibold text-slate-500">
                          Script: <span className="font-bold text-[#1E1B4B]">Hiragana (ひらがな)</span> ·
                          Character: <span className="font-bold text-[#1E1B4B]">{current.character}</span>
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-slate-500">
                          Uppercase: <span className="font-bold text-[#1E1B4B]">{upperLabel}</span> ·
                          Lowercase: <span className="font-bold text-[#1E1B4B]">{lowerLabel}</span>
                        </p>
                      )}
                      <p className="mt-1 font-display text-3xl font-bold text-[#2563EB]">
                        &ldquo;{current.pronunciation}&rdquo;
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-600">
                        {current.phoneticGuide}
                      </p>
                    </div>
                  </div>

                  <AudioPlayButton
                    text={current.audioText}
                    lang={speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label={isJapanese ? 'Hear Sound' : 'Hear Letter'}
                    variant="primary"
                  />
                </div>

                {/* Multilingual Teacher Explanation */}
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-[#1E1B4B]">
                        {formatTeacherBadge(teacherGender, teacherAge)} ·{' '}
                        {getLanguageDisplayLabel(explanationLanguage)}
                      </h3>
                      {showEnglish && (
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          {current.englishExplanation}
                        </p>
                      )}
                      {showTamil && (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#1E1B4B] font-tamil">
                          {current.tamilExplanation}
                        </p>
                      )}
                    </div>

                    <AudioPlayButton
                      text={explanationAudio.text}
                      lang={explanationAudio.lang}
                      fallbackText={explanationAudio.fallbackText}
                      fallbackLang={explanationAudio.fallbackLang}
                      speed={speechRate}
                      playbackSpeed={playbackSpeed}
                      teacherGender={teacherGender}
                      teacherAge={teacherAge}
                      characterId={avatarId}
                      expression="teacher"
                      voiceMode={voiceMode}
                      label="Hear Explanation"
                      variant="sunny"
                      size="sm"
                    />
                  </div>

                  <div className="border-t-2 border-dashed border-[#CBD5E1] pt-4">
                    <h3 className="text-sm font-bold text-[#1E1B4B]">
                      How to Pronounce Correctly
                    </h3>
                    {showEnglish && (
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {current.howToPronounceEnglish}
                      </p>
                    )}
                    {showTamil && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-700 font-tamil">
                        {current.howToPronounceTamil}
                      </p>
                    )}
                  </div>

                  {/* Key Example Word + Speaking Practice */}
                  <div className="rounded-2xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold text-[#2563EB]">Featured Word</p>
                        <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B]">
                          {current.exampleWord.word}{' '}
                          <span className="font-mono text-sm font-normal text-slate-600">
                            ({current.exampleWord.pronunciation})
                          </span>
                        </p>
                        <p className="mt-1 text-sm text-slate-700">
                          <span className="font-semibold">{current.exampleWord.englishMeaning}</span>
                          {' · '}
                          <span className="font-tamil font-semibold">
                            {current.exampleWord.tamilMeaning}
                          </span>
                        </p>
                      </div>

                      <AudioPlayButton
                        text={current.exampleWord.audioText}
                        lang={speechLang}
                        speed={speechRate}
                        playbackSpeed={playbackSpeed}
                        teacherGender={teacherGender}
                        teacherAge={teacherAge}
                        characterId={avatarId}
                        voiceMode={voiceMode}
                        label="Hear Word"
                        variant="secondary"
                        size="sm"
                      />
                    </div>
                  </div>

                  <SpeakingPracticeWidget
                    targetPhrase={current.exampleWord.word}
                    pronunciationGuide={current.exampleWord.pronunciation}
                    speechLang={speechLang}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    playbackSpeed={playbackSpeed}
                    explanationLanguage={explanationLanguage}
                    onPracticeSuccess={() => onMarkPracticed(current.id)}
                  />
                </div>
              </div>

              {/* Step Navigation Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-5">
                {items.length > 1 ? (
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    className="cartoon-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous Character</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-slate-600">
                    Study all {commonWords.length} words below before your {lesson.quiz.length}-MCQ test!
                  </span>
                )}

                <div className="flex items-center gap-3">
                  {!isLast ? (
                    <button
                      type="button"
                      onClick={() => setActiveIndex((i) => Math.min(items.length - 1, i + 1))}
                      className="cartoon-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
                    >
                      <span>Next Character</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="start-alphabet-quiz-btn"
                      onClick={onStartQuiz}
                      className="cartoon-btn-mint inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold whitespace-nowrap"
                    >
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Take {lesson.quiz.length}-MCQ Test ({lesson.passScore}% Required)
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Zone: Interactive Writing Canvas */}
            <div className="lg:col-span-5 cartoon-card p-6 flex flex-col justify-between">
              <WritingCanvas
                character={current.character}
                strokeHint={current.strokeHint}
                isPracticed={isPracticed}
                onPracticeConfirmed={() => onMarkPracticed(current.id)}
              />

              <div className="mt-6 border-t-2 border-dashed border-[#CBD5E1] pt-4 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-600">
                  Practiced{' '}
                  <span className="font-bold text-[#1E1B4B] tabular-nums">
                    {items.filter((item) => practicedIds.includes(item.id)).length}/{items.length}
                  </span>{' '}
                  characters
                </span>
                <button
                  type="button"
                  onClick={onStartQuiz}
                  className="text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] underline whitespace-nowrap"
                >
                  Jump to {lesson.quiz.length}-MCQ Test
                </button>
              </div>
            </div>
          </div>

          {/* 10 Common Everyday Words for this Character / Letter */}
          {commonWords.length > 0 && (
            <section
              aria-label={`Common ${languageLabel} words for ${isJapanese ? current.character : upperLabel}`}
              data-testid={`common-words-section-${current.character}`}
              className="cartoon-card p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#CBD5E1] pb-4">
                <div>
                  <p className="text-xs font-bold text-[#2563EB]">
                    Everyday Vocabulary ·{' '}
                    {isJapanese
                      ? `Hiragana ${current.character}`
                      : `Letter ${upperLabel} (${lowerLabel})`}
                  </p>
                  <h3 className="mt-0.5 font-display text-2xl font-bold text-[#1E1B4B]">
                    {isJapanese
                      ? `${commonWords.length} Common Everyday Japanese Words for "${current.character}"`
                      : `${commonWords.length} Common Everyday ${languageLabel} Words Starting with ${upperLabel}`}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-600">
                  {languageLabel} Word · English &amp; Tamil Meaning · Pronunciation · Audio · Sentence &amp; Tamil Translation
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {commonWords.map((wordEntry, idx) => (
                  <article
                    key={`${courseId}-${current.character}-${wordEntry.word}`}
                    data-testid={`alphabet-word-card-${current.character}-${idx + 1}`}
                    className="rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#2563EB] tabular-nums">
                          {idx + 1}. {wordEntry.pronunciationEnglish} ({wordEntry.pronunciationTamil})
                        </p>
                        <h4 className="mt-0.5 font-display text-xl font-bold text-[#1E1B4B]">
                          {wordEntry.word} –{' '}
                          <span className="font-tamil text-[#059669]">{wordEntry.tamilMeaning}</span>
                        </h4>
                        <p className="mt-1 text-sm text-slate-800">
                          English: <span className="font-semibold">{wordEntry.englishMeaning}</span>
                        </p>
                      </div>

                      <AudioPlayButton
                        text={wordEntry.audioText}
                        lang={speechLang}
                        speed={speechRate}
                        playbackSpeed={playbackSpeed}
                        teacherGender={teacherGender}
                        teacherAge={teacherAge}
                        characterId={avatarId}
                        voiceMode={voiceMode}
                        label="Word"
                        variant="primary"
                        size="sm"
                      />
                    </div>

                    <div className="rounded-xl border border-[#CBD5E1] bg-white p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#1E1B4B]">
                          {wordEntry.exampleSentence.german}
                        </p>
                        <AudioPlayButton
                          text={wordEntry.exampleSentence.audioText}
                          lang={speechLang}
                          speed={speechRate}
                          playbackSpeed={playbackSpeed}
                          teacherGender={teacherGender}
                          teacherAge={teacherAge}
                          characterId={avatarId}
                          voiceMode={voiceMode}
                          label="Sentence"
                          variant="secondary"
                          size="sm"
                        />
                      </div>
                      <p className="font-mono text-xs text-slate-600">
                        {wordEntry.exampleSentence.pronunciation}
                      </p>
                      <p className="text-xs font-semibold text-[#1E1B4B] font-tamil">
                        {wordEntry.exampleSentence.tamil}
                      </p>
                      <p className="text-xs text-slate-600">
                        {wordEntry.exampleSentence.english}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-4">
                <p className="text-xs font-semibold text-slate-600">
                  All {lesson.quiz.length} MCQ questions in the test come strictly from these {commonWords.length} words and sentences!
                </p>
                <button
                  type="button"
                  onClick={onStartQuiz}
                  className="cartoon-btn-mint inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Start {lesson.quiz.length}-MCQ Test for {isJapanese ? current.character : upperLabel}
                  </span>
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
