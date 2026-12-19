import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Square } from 'lucide-react';
import type { PlaybackSpeedRate, TeacherAge, TeacherGender } from '../types/curriculum';
import {
  type AudioPlaybackStatus,
  PLAYBACK_SPEED_OPTIONS,
  TEACHER_PROFILES,
  type VoiceExpression,
  formatTeacherBadge,
  getAudioStatus,
  pauseAudio,
  replayAudio,
  resumeAudio,
  speakOffline,
  stopAllAudio,
  subscribeAudioStatus,
} from '../utils/audio';
import { MascotIllustration } from './MascotIllustration';

interface AudioControlBarProps {
  sampleText: string;
  sampleLang: string;
  teacherGender: TeacherGender;
  teacherAge?: TeacherAge;
  characterId?: string;
  expression?: VoiceExpression;
  playbackSpeed: PlaybackSpeedRate;
  onChangeSpeed: (speed: PlaybackSpeedRate) => void;
  onOpenSettings?: () => void;
}

export const AudioControlBar: React.FC<AudioControlBarProps> = ({
  sampleText,
  sampleLang,
  teacherGender,
  teacherAge = 25,
  characterId,
  expression,
  playbackSpeed,
  onChangeSpeed,
  onOpenSettings,
}) => {
  const [status, setStatus] = useState<AudioPlaybackStatus>(() => getAudioStatus());
  const teacher = TEACHER_PROFILES[teacherGender];

  useEffect(() => {
    return subscribeAudioStatus(setStatus);
  }, []);

  const handlePlay = () => {
    if (status === 'paused') {
      resumeAudio();
      return;
    }
    speakOffline({
      text: sampleText,
      lang: sampleLang,
      teacherGender,
      teacherAge,
      characterId,
      expression,
      playbackSpeed,
    });
  };

  return (
    <div
      data-testid="audio-control-bar"
      className="rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBF2] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <MascotIllustration
          variant={teacher.portraitVariant}
          alt={teacher.name}
          className="h-12 w-12 shrink-0 rounded-xl bg-[#FEF3C7]"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-[#1E1B4B]">
              {formatTeacherBadge(teacherGender, teacherAge, characterId)}
            </span>
            <span className="text-xs font-semibold text-[#2563EB]">
              · {teacher.voiceLabel}
            </span>
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-0.5 text-xs font-bold text-[#2563EB] underline hover:text-[#1D4ED8]"
            >
              Switch Teacher / Language Settings
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {status === 'speaking' ? (
          <button
            type="button"
            onClick={pauseAudio}
            className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            className="cartoon-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{status === 'paused' ? 'Resume' : 'Play'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => replayAudio(playbackSpeed)}
          className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Replay</span>
        </button>

        {status !== 'idle' && (
          <button
            type="button"
            onClick={stopAllAudio}
            aria-label="Stop audio"
            className="cartoon-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold"
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            <span>Stop</span>
          </button>
        )}

        <div
          role="group"
          aria-label="Speaking Speed"
          className="inline-flex items-center rounded-xl border-2 border-[#1E1B4B] bg-white p-0.5"
        >
          {PLAYBACK_SPEED_OPTIONS.map((opt) => {
            const active = playbackSpeed === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeSpeed(opt.value)}
                aria-pressed={active}
                className={`rounded-lg px-2 py-1 text-xs font-bold tabular-nums transition-colors ${
                  active
                    ? 'bg-[#FEF08A] text-[#1E1B4B] border border-[#1E1B4B]'
                    : 'text-slate-600 hover:text-[#1E1B4B]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
