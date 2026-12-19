import React, { useState } from 'react';
import { CheckCircle2, Mic, MicOff, Sparkles } from 'lucide-react';
import type { ExplanationLanguage, PlaybackSpeedRate, TeacherAge, TeacherGender } from '../types/curriculum';
import {
  TEACHER_PROFILES,
  evaluateSpeakingMatch,
  isSpeechRecognitionSupported,
  speakOffline,
} from '../utils/audio';

interface SpeakingPracticeWidgetProps {
  targetPhrase: string;
  pronunciationGuide?: string;
  speechLang: string;
  teacherGender: TeacherGender;
  teacherAge?: TeacherAge;
  characterId?: string;
  playbackSpeed: PlaybackSpeedRate;
  explanationLanguage: ExplanationLanguage;
  onPracticeSuccess?: () => void;
}

interface SpeechRecResult {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecResult) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const SpeakingPracticeWidget: React.FC<SpeakingPracticeWidgetProps> = ({
  targetPhrase,
  pronunciationGuide,
  speechLang,
  teacherGender,
  teacherAge = 25,
  characterId,
  playbackSpeed,
  explanationLanguage,
  onPracticeSuccess,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [heardText, setHeardText] = useState<string | null>(null);
  const [feedbackState, setFeedbackState] = useState<'none' | 'matched' | 'try_again' | 'self_checked'>('none');

  const showEnglish = explanationLanguage !== 'tamil';
  const showTamil = explanationLanguage !== 'english';
  const recognitionSupported = isSpeechRecognitionSupported();
  const teacher = TEACHER_PROFILES[teacherGender];

  const handleStartListening = () => {
    if (!recognitionSupported || typeof window === 'undefined') {
      speakOffline({
        text: targetPhrase,
        lang: speechLang,
        characterId,
        teacherGender,
        teacherAge,
        playbackSpeed,
      });
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const RecCtor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!RecCtor) return;

    try {
      const recognition = new RecCtor();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setHeardText(null);
      setFeedbackState('none');

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        setHeardText(transcript);
        const match = evaluateSpeakingMatch(targetPhrase, transcript);
        if (match.matched) {
          setFeedbackState('matched');
          onPracticeSuccess?.();
        } else {
          setFeedbackState('try_again');
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setFeedbackState('try_again');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSelfConfirm = () => {
    setFeedbackState('self_checked');
    onPracticeSuccess?.();
  };

  return (
    <div
      data-testid="speaking-practice-widget"
      className="rounded-2xl border-2 border-[#1E1B4B] bg-[#ECFDF5] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#065F46]">
            Speaking Practice · Repeat After {teacher.name}
          </p>
          <p className="mt-0.5 text-sm font-bold text-[#1E1B4B]">
            Say aloud: &ldquo;{targetPhrase}&rdquo;
            {pronunciationGuide && (
              <span className="ml-2 font-mono text-xs font-normal text-slate-600">
                ({pronunciationGuide})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recognitionSupported ? (
            <button
              type="button"
              onClick={handleStartListening}
              disabled={isListening}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold whitespace-nowrap"
            >
              <Mic className={`h-3.5 w-3.5 ${isListening ? 'animate-pulse' : ''}`} aria-hidden="true" />
              <span>{isListening ? 'Listening...' : 'Speak with Mic'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                speakOffline({
                  text: targetPhrase,
                  lang: speechLang,
                  characterId,
                  teacherGender,
                  teacherAge,
                  playbackSpeed,
                })
              }
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold whitespace-nowrap"
            >
              <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Listen &amp; Repeat</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSelfConfirm}
            className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>I Practiced Aloud</span>
          </button>
        </div>
      </div>

      {feedbackState === 'matched' && (
        <p className="text-xs font-bold text-[#065F46] flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {showEnglish
              ? `Great pronunciation! Heard "${heardText}".`
              : ''}
            {showTamil ? ' அருமையான உச்சரிப்பு!' : ''}
          </span>
        </p>
      )}

      {feedbackState === 'self_checked' && (
        <p className="text-xs font-bold text-[#065F46] flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {showEnglish ? `${teacher.name}: Well done practicing aloud! ` : ''}
            {showTamil ? 'சத்தமாகப் பயிற்சி செய்ததற்கு வாழ்த்துக்கள்!' : ''}
          </span>
        </p>
      )}

      {feedbackState === 'try_again' && (
        <p className="text-xs font-semibold text-[#9A3412]">
          {heardText
            ? `Heard "${heardText}". Listen to ${teacher.name} again and repeat slowly!`
            : `Listen cleanly to "${targetPhrase}" once more, then tap Speak or I Practiced Aloud.`}
        </p>
      )}
    </div>
  );
};
