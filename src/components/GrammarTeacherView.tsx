import React from 'react';
import { ClipboardCheck } from 'lucide-react';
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

interface GrammarTeacherViewProps {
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

export const GrammarTeacherView: React.FC<GrammarTeacherViewProps> = ({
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
  const sections = lesson.grammarSections ?? [];
  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';

  return (
    <div className="space-y-6">
      <div className="cartoon-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#2563EB]">
              Grammar Lesson · <span className="tabular-nums">{sections.length}</span> core topics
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
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#1E1B4B] font-tamil">
                {lesson.teachingIntroTamil}
              </p>
            )}
          </div>
        </div>

        <AudioControlBar
          sampleText={sections[0]?.examples[0]?.audioText || lesson.title}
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
        {sections.map((section, idx) => {
          const explanationSpeech = getExplanationSpeechPayload(
            explanationLanguage,
            `${section.title}. ${section.explanationEnglish}`,
            `${section.tamilTitle}. ${section.explanationTamil}`,
          );

          return (
            <article key={section.id} className="cartoon-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-[#2563EB]">
                    0{idx + 1}. {section.topicTag}
                  </p>
                  <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#1E1B4B]">
                    {section.title}
                  </h3>
                  {showTamil && (
                    <p className="mt-0.5 text-sm font-semibold text-slate-700 font-tamil">
                      {section.tamilTitle}
                    </p>
                  )}
                </div>

                <AudioPlayButton
                  text={explanationSpeech.text}
                  lang={explanationSpeech.lang}
                  fallbackText={explanationSpeech.fallbackText}
                  fallbackLang={explanationSpeech.fallbackLang}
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

              {showEnglish && (
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-700">
                  {section.explanationEnglish}
                </p>
              )}
              {showTamil && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#1E1B4B] font-tamil">
                  {section.explanationTamil}
                </p>
              )}

              <div className="mt-4 rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF9C3] p-4">
                <p className="text-xs font-bold text-[#1E1B4B]">Key Pattern</p>
                {showEnglish && (
                  <p className="mt-1 font-mono text-sm font-semibold text-[#1E1B4B]">
                    {section.keyRuleEnglish}
                  </p>
                )}
                {showTamil && (
                  <p className="mt-1 text-xs text-slate-700 font-tamil">
                    {section.keyRuleTamil}
                  </p>
                )}
              </div>

              <div className="mt-5 border-t-2 border-dashed border-[#CBD5E1] pt-4">
                <p className="text-xs font-bold text-slate-500">Examples</p>
                <div className="mt-3 divide-y-2 divide-dashed divide-slate-200">
                  {section.examples.map((ex, exIdx) => (
                    <div
                      key={exIdx}
                      className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="font-display text-lg font-bold text-[#1E1B4B]">
                          {ex.original}
                        </p>
                        <p className="font-mono text-xs text-slate-600">{ex.pronunciation}</p>
                        <p className="mt-1 text-sm text-slate-700">
                          {showEnglish ? ex.english : ''}
                          {showEnglish && showTamil ? ' · ' : ''}
                          {showTamil && (
                            <span className="text-[#1E1B4B] font-tamil">{ex.tamil}</span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">
                          {ex.highlightNote}
                        </p>
                      </div>
                      <AudioPlayButton
                        text={ex.audioText}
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
                    </div>
                  ))}
                </div>
              </div>
            </article>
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
          <span>Take Grammar Check ({lesson.passScore}% Required)</span>
        </button>
      </div>
    </div>
  );
};
