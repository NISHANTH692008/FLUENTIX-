import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import type {
  ExplanationLanguage,
  LanguageCourse,
  LanguageProgress,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import type { VoiceToneMode } from '../utils/audio';
import { buildCourseFlashcards, shuffleArray } from '../utils/flashcards';
import { AudioPlayButton } from './AudioPlayButton';

interface FlashcardStudioProps {
  course: LanguageCourse;
  progress: LanguageProgress;
  speechRate: 'normal' | 'slow';
  playbackSpeed?: PlaybackSpeedRate;
  teacherGender?: TeacherGender;
  teacherAge?: TeacherAge;
  avatarId?: string;
  explanationLanguage?: ExplanationLanguage;
  voiceMode?: VoiceToneMode;
  showTamil: boolean;
  onGradeCard: (cardId: string, status: 'learning' | 'mastered') => void;
  onBackToDashboard: () => void;
}

type DeckFilter = 'all' | 'Alphabet' | 'Vocabulary' | 'needs_practice';

export const FlashcardStudio: React.FC<FlashcardStudioProps> = ({
  course,
  progress,
  speechRate,
  playbackSpeed = 1,
  teacherGender = 'male',
  teacherAge = 25,
  avatarId,
  explanationLanguage,
  voiceMode = 'decent_teacher',
  showTamil,
  onGradeCard,
  onBackToDashboard,
}) => {
  const effectiveLang: ExplanationLanguage =
    explanationLanguage ?? (showTamil ? 'bilingual' : 'english');
  const showEnglishLine = effectiveLang !== 'tamil';
  const showTamilLine = effectiveLang !== 'english';
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [includeLocked, setIncludeLocked] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const allCards = useMemo(
    () => buildCourseFlashcards(course, progress),
    [course, progress],
  );

  const filteredCards = useMemo(() => {
    const scope = includeLocked ? allCards : allCards.filter((c) => c.unlocked);
    const matched = scope.filter((card) => {
      if (filter === 'Alphabet' || filter === 'Vocabulary') {
        return card.category === filter;
      }
      if (filter === 'needs_practice') {
        const rec = progress.flashcards[card.id];
        return !rec || rec.status !== 'mastered';
      }
      return true;
    });
    return shuffleSeed > 0 ? shuffleArray(matched) : matched;
  }, [allCards, filter, includeLocked, progress.flashcards, shuffleSeed]);

  const safeIndex =
    filteredCards.length === 0 ? 0 : Math.min(currentIndex, filteredCards.length - 1);
  const currentCard = filteredCards[safeIndex];
  const cardMastery = currentCard ? progress.flashcards[currentCard.id]?.status : undefined;

  const masteredCount = allCards.filter(
    (c) => progress.flashcards[c.id]?.status === 'mastered',
  ).length;

  const handleFilterChange = (next: DeckFilter) => {
    setFilter(next);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleGrade = (status: 'learning' | 'mastered') => {
    if (!currentCard) return;
    onGradeCard(currentCard.id, status);
    setIsFlipped(false);
    if (safeIndex < filteredCards.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="cartoon-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#2563EB]">
              {course.name} ({course.nativeName}) · Interactive Flashcards ·{' '}
              <span className="tabular-nums">
                {masteredCount}/{allCards.length}
              </span>{' '}
              mastered
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]">
              Flashcard Practice Deck
            </h1>
            <p className="mt-1.5 text-sm text-slate-700">
              Flip cards to test pronunciation, English meaning, Tamil meaning, and usage examples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIncludeLocked((v) => !v)}
              aria-pressed={includeLocked}
              className={`rounded-xl border-2 border-[#1E1B4B] px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                includeLocked
                  ? 'bg-[#FEF08A] text-[#1E1B4B]'
                  : 'bg-white text-[#1E1B4B] hover:bg-slate-50'
              }`}
            >
              {includeLocked ? 'Showing All Course Cards' : 'Unlocked Lessons Only'}
            </button>

            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-1 w-fit">
          {(
            [
              { id: 'all', label: 'All Cards' },
              { id: 'Alphabet', label: 'Alphabet' },
              { id: 'Vocabulary', label: 'Vocabulary' },
              { id: 'needs_practice', label: 'Needs Practice' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                  : 'text-slate-600 hover:text-[#1E1B4B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredCards.length === 0 ? (
        <div className="cartoon-card p-10 text-center">
          <h2 className="font-display text-xl font-bold text-[#1E1B4B]">
            No flashcards match this filter yet
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Pass upcoming lessons with 90% or switch to &ldquo;All Cards&rdquo; to preview ahead.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIncludeLocked(true)}
              className="cartoon-btn-secondary px-4 py-2 text-sm font-semibold"
            >
              Show All Course Cards
            </button>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="cartoon-btn-primary px-4 py-2 text-sm font-semibold"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="cartoon-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Card <span className="font-bold text-[#1E1B4B] tabular-nums">{safeIndex + 1}</span> of{' '}
              <span className="tabular-nums">{filteredCards.length}</span> · {currentCard.category} ·{' '}
              {currentCard.lessonTitle}
            </span>
            {cardMastery === 'mastered' ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#065F46]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mastered</span>
              </span>
            ) : cardMastery === 'learning' ? (
              <span className="font-bold text-[#D97706]">Reviewing</span>
            ) : (
              <span className="font-semibold">New card</span>
            )}
          </div>

          <div className="mx-auto max-w-2xl perspective-1000">
            <div
              data-testid="flashcard-stage"
              className={`relative min-h-[340px] sm:min-h-[310px] w-full transition-transform duration-300 preserve-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Side */}
              <div className="absolute inset-0 backface-hidden rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF3C7] p-6 sm:p-8 flex flex-col items-center justify-center text-center shadow-[0_5px_0_#1E1B4B]">
                <p className="text-xs font-semibold text-slate-600">{currentCard.frontSub}</p>
                <p className="mt-3 font-display text-5xl font-bold text-[#1E1B4B]">
                  {currentCard.frontMain}
                </p>
                <p className="mt-2 font-mono text-sm text-slate-700">
                  {currentCard.pronunciation}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <AudioPlayButton
                    text={currentCard.audioText}
                    lang={course.speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label="Listen"
                    variant="secondary"
                  />
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="cartoon-btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold"
                  >
                    <RotateCw className="h-4 w-4" aria-hidden="true" />
                    <span>Reveal Meaning</span>
                  </button>
                </div>
              </div>

              {/* Back Side */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border-2 border-[#1E1B4B] bg-[#EFF6FF] p-6 sm:p-8 flex flex-col items-center justify-center text-center shadow-[0_5px_0_#1E1B4B]">
                <p className="text-xs font-semibold text-slate-600">
                  {currentCard.frontMain} · {currentCard.pronunciation}
                </p>
                {showEnglishLine && (
                  <p
                    className={`mt-2 font-bold text-[#2563EB] max-w-lg ${
                      currentCard.englishMeaning.length > 32
                        ? 'text-base sm:text-lg leading-snug'
                        : 'font-display text-2xl sm:text-3xl'
                    }`}
                  >
                    {currentCard.englishMeaning}
                  </p>
                )}
                {showTamilLine && (
                  <p className="mt-1.5 text-sm sm:text-base font-bold text-[#1E1B4B] font-tamil max-w-lg">
                    {currentCard.tamilMeaning}
                  </p>
                )}

                {currentCard.exampleOriginal && (
                  <div className="mt-4 border-t-2 border-dashed border-[#CBD5E1] pt-3 max-w-md">
                    <p className="text-sm font-bold text-[#1E1B4B]">
                      {currentCard.exampleOriginal}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-700">
                      {showEnglishLine ? currentCard.exampleEnglish : ''}
                      {showEnglishLine && showTamilLine && currentCard.exampleTamil ? ' · ' : ''}
                      {showTamilLine && currentCard.exampleTamil ? currentCard.exampleTamil : ''}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <AudioPlayButton
                    text={currentCard.audioText}
                    lang={course.speechLang}
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    voiceMode={voiceMode}
                    label="Play Audio"
                    variant="secondary"
                    size="sm"
                  />
                  <AudioPlayButton
                    text={showTamilLine ? currentCard.tamilMeaning : currentCard.englishMeaning}
                    lang={showTamilLine ? 'ta-IN' : 'en-IN'}
                    fallbackText={currentCard.englishMeaning}
                    fallbackLang="en-IN"
                    speed={speechRate}
                    playbackSpeed={playbackSpeed}
                    teacherGender={teacherGender}
                    teacherAge={teacherAge}
                    characterId={avatarId}
                    expression="teacher"
                    voiceMode={voiceMode}
                    label={showTamilLine ? 'Hear Tamil' : 'Hear English'}
                    variant="sunny"
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip Back</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#CBD5E1] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => {
                  setCurrentIndex((i) => Math.max(0, i - 1));
                  setIsFlipped(false);
                }}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={safeIndex >= filteredCards.length - 1}
                onClick={() => {
                  setCurrentIndex((i) => Math.min(filteredCards.length - 1, i + 1));
                  setIsFlipped(false);
                }}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGrade('learning')}
                className="cartoon-btn-sunny px-4 py-2 text-xs font-bold"
              >
                Need Practice
              </button>
              <button
                type="button"
                onClick={() => handleGrade('mastered')}
                className="cartoon-btn-mint inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark Mastered</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
