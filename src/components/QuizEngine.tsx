import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Shuffle,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  ExplanationLanguage,
  Lesson,
  PlaybackSpeedRate,
  QuizEvaluationResult,
  QuizQuestion,
  TeacherAge,
  TeacherGender,
} from '../types/curriculum';
import {
  PASS_THRESHOLD,
  calculateXpReward,
  computeEffectiveStreak,
  computeTodayXp,
  evaluateQuizSubmission,
  getEncouragementFeedback,
  getLocalDateKey,
} from '../utils/progression';
import { buildRandomizedQuizForLesson } from '../utils/alphabetQuizGenerator';
import { getLocalizedGuidance } from '../utils/multilingual';
import {
  TEACHER_PROFILES,
  formatTeacherBadge,
  playCelebrationChime,
  type VoiceToneMode,
} from '../utils/audio';
import { AudioPlayButton } from './AudioPlayButton';
import { MascotIllustration } from './MascotIllustration';

interface QuizEngineProps {
  lesson: Lesson;
  stageName?: string;
  isLevelComplete?: boolean;
  speechLang: string;
  speechRate: 'normal' | 'slow';
  playbackSpeed: PlaybackSpeedRate;
  teacherGender: TeacherGender;
  teacherAge?: TeacherAge;
  explanationLanguage: ExplanationLanguage;
  voiceMode?: VoiceToneMode;
  previousQuestionIds?: string[];
  streakDays: number;
  lastStudyDate?: string;
  todayXp: number;
  todayDate: string;
  dailyGoalXp: number;
  onComplete: (result: QuizEvaluationResult & { questionIds?: string[] }) => void;
  onContinueNext: () => void;
  hasNextLesson: boolean;
  onBackToLesson: () => void;
}

function getDeterministicShuffle(tokens: string[], seedStr: string): string[] {
  const copy = tokens.slice();
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const QUESTION_TYPE_LABELS: Record<QuizQuestion['type'], string> = {
  word_to_tamil: 'Word → Tamil Meaning',
  tamil_to_word: 'Tamil Meaning → Word',
  multiple_choice: 'Multiple Choice',
  fill_blank: 'Fill Missing Word',
  sentence_translation: 'Sentence Translation',
  match_meaning: 'Match Word & Meaning',
  sound_to_char: 'Audio Recognition',
  char_to_sound: 'Pronunciation Check',
  recognition_writing: 'Character Check',
  listening_meaning: 'Listening Comprehension',
  sentence_order: 'Sentence Construction',
};

export const QuizEngine: React.FC<QuizEngineProps> = ({
  lesson,
  stageName,
  isLevelComplete = lesson.type === 'topic_exam',
  speechLang,
  speechRate,
  playbackSpeed,
  teacherGender,
  teacherAge = 25,
  explanationLanguage,
  voiceMode = 'decent_teacher',
  previousQuestionIds = [],
  streakDays,
  lastStudyDate,
  todayXp,
  todayDate,
  dailyGoalXp,
  onComplete,
  onContinueNext,
  hasNextLesson,
  onBackToLesson,
}) => {
  const [attemptNum, setAttemptNum] = useState(1);
  const [activeQuiz, setActiveQuiz] = useState<QuizQuestion[]>(() =>
    buildRandomizedQuizForLesson(lesson, previousQuestionIds),
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sentenceTiles, setSentenceTiles] = useState<Record<string, number[]>>({});
  const [evaluation, setEvaluation] = useState<QuizEvaluationResult | null>(null);
  const [earnedXpSnap, setEarnedXpSnap] = useState<number>(0);

  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';
  const teacher = TEACHER_PROFILES[teacherGender];
  const effectivePassScore = Math.max(PASS_THRESHOLD, lesson.passScore);
  const minPassMarks = Math.ceil((effectivePassScore / 100) * activeQuiz.length);
  const quizGuidance = getLocalizedGuidance(explanationLanguage);

  const tokenBanks = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of activeQuiz) {
      if (q.type === 'sentence_order' && q.correctTokens) {
        const combined = [...q.correctTokens, ...(q.distractorTokens ?? [])];
        map[q.id] = getDeterministicShuffle(combined, q.id);
      }
    }
    return map;
  }, [activeQuiz]);

  const answeredCount = activeQuiz.filter((q) => Boolean(answers[q.id]?.trim())).length;
  const allAnswered = answeredCount === activeQuiz.length;

  const handleSelectOption = (questionId: string, option: string) => {
    if (evaluation) return;
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleToggleSentenceToken = (questionId: string, bankIndex: number) => {
    if (evaluation) return;
    const bank = tokenBanks[questionId] ?? [];
    const currentIndices = sentenceTiles[questionId] ?? [];
    const exists = currentIndices.includes(bankIndex);
    const nextIndices = exists
      ? currentIndices.filter((idx) => idx !== bankIndex)
      : [...currentIndices, bankIndex];

    setSentenceTiles((prev) => ({ ...prev, [questionId]: nextIndices }));
    const builtSentence = nextIndices.map((idx) => bank[idx]).join(' ');
    setAnswers((prev) => ({ ...prev, [questionId]: builtSentence }));
  };

  const handleClearSentence = (questionId: string) => {
    if (evaluation) return;
    setSentenceTiles((prev) => ({ ...prev, [questionId]: [] }));
    setAnswers((prev) => ({ ...prev, [questionId]: '' }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = evaluateQuizSubmission(activeQuiz, answers, effectivePassScore);
    const xp = calculateXpReward(lesson.type, result.scorePercent, result.passed);
    setEarnedXpSnap(xp);
    setEvaluation(result);
    if (result.passed) {
      playCelebrationChime(isLevelComplete);
    }
    onComplete({
      ...result,
      questionIds: activeQuiz.map((q) => q.id),
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRetry = () => {
    const usedIds = activeQuiz.map((q) => q.id);
    setActiveQuiz(buildRandomizedQuizForLesson(lesson, usedIds));
    setAttemptNum((n) => n + 1);
    setAnswers({});
    setSentenceTiles({});
    setEvaluation(null);
    setEarnedXpSnap(0);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const todayKey = getLocalDateKey();
  const displayStreak = Math.max(
    evaluation?.passed ? 1 : 0,
    computeEffectiveStreak({ streakDays, lastStudyDate }, todayKey),
  );
  const displayTodayXp = computeTodayXp({ todayXp, todayDate }, todayKey);

  const feedback = evaluation
    ? getEncouragementFeedback({
        passed: evaluation.passed,
        scorePercent: evaluation.scorePercent,
        passThreshold: evaluation.passThreshold,
        isLevelComplete,
        stageName,
        streakDays: displayStreak,
      })
    : null;

  return (
    <section aria-labelledby="quiz-heading" className="space-y-6">
      <div className="cartoon-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#CBD5E1] pb-4">
          <div className="flex items-start gap-4">
            <MascotIllustration
              variant={teacher.portraitVariant}
              alt={teacher.name}
              className="hidden sm:block h-14 w-14 shrink-0 rounded-2xl bg-[#FEF3C7]"
            />
            <div>
              <p className="text-xs font-bold text-[#2563EB] tabular-nums">
                {lesson.type === 'topic_exam' ? 'Level Examination' : 'Randomized MCQ Exam'} ·
                Attempt #{attemptNum} · {activeQuiz.length} Questions · {activeQuiz.length} Marks ·
                Pass: {minPassMarks}/{activeQuiz.length} ({effectivePassScore}%)
              </p>
              <h2
                id="quiz-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B]"
              >
                {lesson.title} — Examination
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Instructor: {formatTeacherBadge(teacherGender, teacherAge)} · {quizGuidance.quizNote}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!evaluation && (
              <button
                type="button"
                data-testid="reshuffle-quiz-btn"
                onClick={handleRetry}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Random Set</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLesson}
              className="cartoon-btn-secondary px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              Review Lesson Material
            </button>
          </div>
        </div>

        {evaluation && feedback && (
          <div
            role="status"
            aria-live="polite"
            data-testid="exam-result-banner"
            className={`mt-5 rounded-2xl border-2 border-[#1E1B4B] p-6 ${
              evaluation.passed ? 'bg-[#D1FAE5]' : 'bg-[#FFE4E6]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4 max-w-2xl">
                {evaluation.passed ? (
                  <MascotIllustration
                    variant="trophy"
                    alt="Cartoon mascot celebrating PASS"
                    className="h-16 w-16 shrink-0 rounded-2xl bg-[#FFFBF2]"
                  />
                ) : (
                  <AlertCircle className="h-8 w-8 text-[#9F1239] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      data-testid="exam-pass-fail-badge"
                      className={`rounded-lg border-2 border-[#1E1B4B] px-3 py-1 font-display text-sm font-bold tracking-wider uppercase ${
                        evaluation.passed
                          ? 'bg-[#059669] text-white'
                          : 'bg-[#9F1239] text-white'
                      }`}
                    >
                      {evaluation.passed ? 'PASS' : 'FAIL'}
                    </span>
                    <span className="font-display text-xl font-bold text-[#1E1B4B] tabular-nums">
                      Score: {evaluation.scoreMarks} / {evaluation.totalMarks} ({evaluation.scorePercent}%)
                    </span>
                  </div>

                  {showEnglish && (
                    <h3 className="mt-2 font-display text-xl font-bold text-[#1E1B4B]">
                      {feedback.headlineEnglish}
                    </h3>
                  )}
                  {showTamil && (
                    <p className="mt-0.5 text-sm font-bold text-[#1E1B4B] font-tamil">
                      {feedback.headlineTamil}
                    </p>
                  )}
                  {showEnglish && (
                    <p className="mt-1.5 text-sm text-slate-800">
                      {feedback.messageEnglish} Minimum required: {minPassMarks}/{evaluation.totalMarks} ({evaluation.passThreshold}%).
                    </p>
                  )}
                  {showTamil && (
                    <p className="mt-1 text-sm text-slate-700 font-tamil">
                      {feedback.messageTamil}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  data-testid="retake-quiz-btn"
                  onClick={handleRetry}
                  className="cartoon-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{evaluation.passed ? 'Retake Test' : 'Retake Failed Test'}</span>
                </button>
                {evaluation.passed && hasNextLesson && (
                  <button
                    type="button"
                    data-testid="continue-next-lesson-btn"
                    onClick={onContinueNext}
                    className="cartoon-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>
                      {isLevelComplete ? 'Continue to Next Level' : 'Continue Next Lesson'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {evaluation.passed && (
              <div className="mt-5 grid grid-cols-1 gap-3 border-t-2 border-dashed border-[#065F46]/30 pt-4 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 text-sm">
                  <Zap className="h-4 w-4 text-[#065F46] shrink-0" aria-hidden="true" />
                  <span className="font-bold text-[#1E1B4B] tabular-nums">+{earnedXpSnap} XP</span>
                  <span className="text-slate-700">Earned</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <Flame className="h-4 w-4 text-[#D97706] shrink-0" aria-hidden="true" />
                  <span className="font-bold text-[#1E1B4B] tabular-nums">
                    {displayStreak} {displayStreak === 1 ? 'Day' : 'Days'}
                  </span>
                  <span className="text-slate-700">Daily Streak</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  <span className="font-bold text-[#1E1B4B] tabular-nums">
                    {displayTodayXp} / {dailyGoalXp} XP
                  </span>
                  <span className="text-slate-700">Today&apos;s Goal</span>
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 divide-y-2 divide-dashed divide-slate-200">
          {activeQuiz.map((question, qIndex) => {
            const evalItem = evaluation?.items.find((i) => i.questionId === question.id);
            const selected = answers[question.id] ?? '';
            const headingId = `quiz-q-${question.id}`;

            return (
              <div
                key={question.id}
                data-question-id={question.id}
                role="group"
                aria-labelledby={headingId}
                className={`py-6 first:pt-2 transition-colors ${
                  evalItem
                    ? evalItem.isCorrect
                      ? 'bg-[#D1FAE5]/40 -mx-3 px-3 rounded-xl'
                      : 'bg-[#FFE4E6]/40 -mx-3 px-3 rounded-xl'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-semibold">
                    Question <span className="tabular-nums">{qIndex + 1}</span> of{' '}
                    <span className="tabular-nums">{activeQuiz.length}</span> ·{' '}
                    {QUESTION_TYPE_LABELS[question.type]}
                  </span>
                  {evalItem && (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        evalItem.isCorrect ? 'text-[#065F46]' : 'text-[#9F1239]'
                      }`}
                    >
                      {evalItem.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>1 / 1 Mark</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>0 / 1 Mark</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                {showEnglish && (
                  <h3 id={headingId} className="mt-2 font-display text-lg font-bold text-[#1E1B4B]">
                    {question.prompt}
                  </h3>
                )}
                {!showEnglish && question.tamilPrompt && (
                  <h3 id={headingId} className="mt-2 font-display text-lg font-bold text-[#1E1B4B] font-tamil">
                    {question.tamilPrompt}
                  </h3>
                )}
                {showEnglish && showTamil && question.tamilPrompt && (
                  <p className="mt-1 text-sm text-slate-700 font-tamil">
                    {question.tamilPrompt}
                  </p>
                )}

                {(question.displayTarget || question.audioText) && (
                  <div className="mt-3 flex flex-wrap items-center gap-4 pt-2">
                    {question.displayTarget && (
                      <span className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF3C7] px-3.5 py-1.5 font-display text-xl sm:text-2xl font-bold text-[#1E1B4B]">
                        {question.displayTarget}
                      </span>
                    )}
                    {question.audioText && (
                      <AudioPlayButton
                        text={question.audioText}
                        lang={speechLang}
                        speed={speechRate}
                        playbackSpeed={playbackSpeed}
                        teacherGender={teacherGender}
                        teacherAge={teacherAge}
                        voiceMode={voiceMode}
                        label="Play Audio Clue"
                        variant="secondary"
                        size="sm"
                      />
                    )}
                  </div>
                )}

                {question.type === 'sentence_order' && tokenBanks[question.id] ? (
                  <div className="mt-4 space-y-3">
                    <div className="min-h-[54px] rounded-xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-3 flex flex-wrap items-center gap-2">
                      {(sentenceTiles[question.id] ?? []).length === 0 ? (
                        <span className="text-xs font-medium text-slate-500">
                          Click the word tiles below in the right order...
                        </span>
                      ) : (
                        (sentenceTiles[question.id] ?? []).map((bankIdx) => (
                          <button
                            key={`placed-${bankIdx}`}
                            type="button"
                            disabled={Boolean(evaluation)}
                            onClick={() => handleToggleSentenceToken(question.id, bankIdx)}
                            className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-3 py-1.5 text-sm font-bold text-[#1E1B4B]"
                          >
                            {tokenBanks[question.id][bankIdx]}
                          </button>
                        ))
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {tokenBanks[question.id].map((token, idx) => {
                        const used = (sentenceTiles[question.id] ?? []).includes(idx);
                        return (
                          <button
                            key={`bank-${idx}`}
                            type="button"
                            disabled={used || Boolean(evaluation)}
                            onClick={() => handleToggleSentenceToken(question.id, idx)}
                            className={`rounded-xl border-2 px-3.5 py-1.5 text-sm font-semibold transition-all ${
                              used
                                ? 'border-slate-200 bg-slate-100 text-slate-400'
                                : 'border-[#1E1B4B] bg-white text-[#1E1B4B] hover:bg-[#EFF6FF]'
                            }`}
                          >
                            {token}
                          </button>
                        );
                      })}
                      {!evaluation && (sentenceTiles[question.id] ?? []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClearSentence(question.id)}
                          className="ml-auto text-xs font-bold text-[#2563EB] underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="mcq-options-grid"
                    className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    {(question.options ?? []).map((option) => {
                      const isChosen = selected === option;
                      const isRightOption = evalItem && option === question.correctAnswer;
                      let styleClass =
                        'border-slate-300 bg-white text-[#1E1B4B] hover:border-[#1E1B4B] hover:bg-[#FFFBF2]';

                      if (evalItem) {
                        if (isRightOption) {
                          styleClass = 'border-[#1E1B4B] bg-[#D1FAE5] text-[#065F46] font-bold';
                        } else if (isChosen && !evalItem.isCorrect) {
                          styleClass = 'border-[#1E1B4B] bg-[#FFE4E6] text-[#9F1239] font-semibold';
                        } else {
                          styleClass = 'border-slate-200 bg-white text-slate-500';
                        }
                      } else if (isChosen) {
                        styleClass =
                          'border-[#1E1B4B] bg-[#FEF3C7] text-[#1E1B4B] font-bold shadow-[0_3px_0_#1E1B4B]';
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          data-testid="mcq-option"
                          disabled={Boolean(evaluation)}
                          onClick={() => handleSelectOption(question.id, option)}
                          className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm transition-all focus-visible:outline-2 focus-visible:outline-blue-700 ${styleClass}`}
                        >
                          <span>{option}</span>
                          {isChosen && !evalItem && (
                            <span className="text-xs font-bold text-[#2563EB]">Selected</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {evalItem && (
                  <div className="mt-4 pt-2 text-sm">
                    {!evalItem.isCorrect && (
                      <p className="font-bold text-[#1E1B4B]">
                        Correct answer:{' '}
                        <span className="text-[#065F46]">{evalItem.correctAnswer}</span>
                      </p>
                    )}
                    {showEnglish && (
                      <p className="mt-1 text-slate-800">{evalItem.explanationEnglish}</p>
                    )}
                    {showTamil && (
                      <p className="mt-1 text-slate-700 font-tamil">{evalItem.explanationTamil}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!evaluation && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#CBD5E1] pt-4">
              <p className="text-sm text-slate-700">
                Answered{' '}
                <span className="font-bold text-[#1E1B4B] tabular-nums">
                  {answeredCount}/{activeQuiz.length}
                </span>{' '}
                questions
              </p>
              <button
                type="submit"
                data-testid="submit-quiz-btn"
                disabled={!allAnswered}
                className="cartoon-btn-primary px-6 py-2.5 text-sm font-bold"
              >
                Submit Exam ({activeQuiz.length} Marks)
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
};
