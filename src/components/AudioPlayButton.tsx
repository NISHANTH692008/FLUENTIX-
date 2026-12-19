import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { PlaybackSpeedRate, TeacherAge, TeacherGender } from '../types/curriculum';
import { speakOffline, type VoiceExpression, type VoiceToneMode } from '../utils/audio';

interface AudioPlayButtonProps {
  text: string;
  lang: string;
  speed?: 'normal' | 'slow';
  playbackSpeed?: PlaybackSpeedRate;
  teacherGender?: TeacherGender;
  teacherAge?: TeacherAge;
  characterId?: string;
  expression?: VoiceExpression;
  voiceMode?: VoiceToneMode;
  fallbackText?: string;
  fallbackLang?: string;
  label?: string;
  variant?: 'primary' | 'secondary' | 'sunny';
  size?: 'sm' | 'md';
}

export const AudioPlayButton: React.FC<AudioPlayButtonProps> = ({
  text,
  lang,
  speed = 'normal',
  playbackSpeed = 1,
  teacherGender = 'male',
  teacherAge = 25,
  characterId,
  expression,
  voiceMode = 'decent_teacher',
  fallbackText,
  fallbackLang,
  label = 'Listen',
  variant = 'secondary',
  size = 'md',
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handlePlay = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    speakOffline({
      text,
      lang,
      speed,
      playbackSpeed,
      teacherGender,
      teacherAge,
      characterId,
      expression,
      voiceMode,
      fallbackText,
      fallbackLang,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-3.5 py-1.5 text-xs gap-1.5 min-h-[38px]'
      : 'px-4 py-2 text-sm gap-2 min-h-[42px]';

  const variantClasses =
    variant === 'primary'
      ? 'cartoon-btn-primary font-semibold'
      : variant === 'sunny'
      ? 'cartoon-btn-sunny font-semibold'
      : 'cartoon-btn-secondary font-semibold';

  return (
    <button
      type="button"
      onClick={handlePlay}
      aria-label={`${label}: ${text}`}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${sizeClasses} ${variantClasses}`}
    >
      <Volume2
        className={`h-4 w-4 shrink-0 ${
          isSpeaking ? 'scale-110 transition-transform' : ''
        }`}
        aria-hidden="true"
      />
      <span>{isSpeaking ? 'Speaking...' : label}</span>
    </button>
  );
};
