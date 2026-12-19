import React, { useEffect, useState } from 'react';
import { Flame, RefreshCw, Users } from 'lucide-react';
import type { LanguageCourse } from '../types/curriculum';
import {
  type LeaderboardEntry,
  getRankTypography,
  mergeAndRankLeaderboard,
} from '../utils/leaderboard';
import { fetchLeaderboard } from '../services/firebaseSync';
import { sanitizeSafeHttpsUrl } from '../utils/security';
import { MascotIllustration } from './MascotIllustration';

interface LeaderboardViewProps {
  currentUserId?: string;
  currentUserEntry?: LeaderboardEntry | null;
  courses: LanguageCourse[];
  showTamil: boolean;
  onSelectCourse?: (courseId: string) => void;
  onBackToDashboard: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

const LearnerAvatar: React.FC<{ displayName: string; photoUrl?: string }> = ({
  displayName,
  photoUrl,
}) => {
  const [imgError, setImgError] = useState(false);
  const safePhotoUrl = sanitizeSafeHttpsUrl(photoUrl);

  if (safePhotoUrl && !imgError) {
    return (
      <img
        src={safePhotoUrl}
        alt={`${displayName} profile`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-10 w-10 shrink-0 rounded-full border-2 border-[#1E1B4B] object-cover bg-white"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#1E1B4B] bg-[#DBEAFE] font-display text-xs font-bold text-[#1E3A8A]"
    >
      {getInitials(displayName)}
    </div>
  );
};

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  currentUserId,
  currentUserEntry,
  courses,
  showTamil,
  onBackToDashboard,
}) => {
  const [cloudEntries, setCloudEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [filterLang, setFilterLang] = useState<string>('all');
  const [lastRefreshed, setLastRefreshed] = useState<string>('Just now');

  const loadData = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const data = await fetchLeaderboard(50);
      setCloudEntries(data);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastRefreshed(timeStr);
    } catch (err) {
      console.warn('Could not fetch registered leaderboard:', err);
      setFetchError('Unable to reach cloud leaderboard right now. Showing your live session standing.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const rankedList = mergeAndRankLeaderboard(cloudEntries, currentUserId, currentUserEntry);

  const filteredList =
    filterLang === 'all'
      ? rankedList
      : rankedList.filter((item) => item.activeLanguageId === filterLang);

  const myRankObj = rankedList.find((item) => item.isCurrentUser);

  return (
    <div className="space-y-6">
      {/* Top Banner with Mascot Trophy & Summary */}
      <div className="cartoon-card p-6 sm:p-7">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <MascotIllustration
              variant="trophy"
              alt="Cartoon mascot celebrating top learners"
              className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl bg-[#FFFBF2] shadow-[0_4px_0_#1E1B4B]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-xs uppercase text-[#2563EB] tracking-wider">
                  Registered Learners Only · Live Database
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="text-xs font-semibold text-slate-600">
                  Updated: {lastRefreshed}
                </span>
              </div>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#1E1B4B]">
                FLUENTIX Leaderboard
              </h1>
              <p className="mt-1.5 text-sm text-slate-700 max-w-xl">
                Real rankings of verified registered learners studying on FLUENTIX. Ranks 1 to 3 shine in creative lettering, and rankings update automatically from your progress.
              </p>
              {showTamil && (
                <p className="mt-1 text-sm font-semibold text-[#1E1B4B] font-tamil">
                  பதிவுசெய்த உண்மையான மாணவர்களின் நேரடித் தரவரிசை! 1 முதல் 3 இடங்கள் சிறப்பு எழுத்துருவில் (Creative Font) சிறப்பிக்கப்பட்டுள்ளன.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
            {myRankObj && (
              <div className="rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-4 py-2 text-center shadow-[0_2px_0_#1E1B4B]">
                <p className="text-xs font-bold text-[#854D0E]">Your Live Rank</p>
                <p className="font-display text-2xl font-bold text-[#1E1B4B]">
                  #{myRankObj.rank}{' '}
                  <span className="text-sm font-normal text-slate-700">
                    ({myRankObj.totalXp} XP)
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={loadData}
              disabled={isLoading}
              className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isLoading ? 'Syncing...' : 'Refresh Board'}</span>
            </button>
          </div>
        </div>

        {/* Course Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#CBD5E1] pt-4">
          <span className="text-xs font-bold text-slate-600 mr-1">Filter by Course:</span>
          <button
            type="button"
            onClick={() => setFilterLang('all')}
            className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-all ${
              filterLang === 'all'
                ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
            }`}
          >
            All Courses ({rankedList.length})
          </button>
          {courses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setFilterLang(course.id)}
              className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-all ${
                filterLang === course.id
                  ? 'border-[#1E1B4B] bg-[#FEF08A] text-[#1E1B4B] shadow-[0_2px_0_#1E1B4B]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#1E1B4B]'
              }`}
            >
              {course.name}
            </button>
          ))}
        </div>
      </div>

      {fetchError && (
        <div
          role="status"
          className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF3C7] px-4 py-3 text-xs font-semibold text-[#854D0E]"
        >
          {fetchError}
        </div>
      )}

      {/* Leaderboard Table / Cards */}
      <div className="cartoon-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[#1E1B4B] pb-3 text-xs font-bold text-[#1E1B4B] uppercase tracking-wider">
          <div className="flex items-center gap-4">
            <span className="w-12 text-center">Rank</span>
            <span>Registered Learner</span>
          </div>
          <div className="flex items-center gap-4 sm:gap-8">
            <span className="hidden md:inline">Lessons Passed</span>
            <span className="hidden sm:inline">Streak</span>
            <span className="text-right">Total Points</span>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <div
            data-testid="leaderboard-empty-state"
            className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#FFFBF2] p-8 text-center space-y-2"
          >
            <Users className="mx-auto h-9 w-9 text-[#2563EB]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#1E1B4B]">
              No registered learners ranked here yet
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Only verified Google-signed-in learners appear on this leaderboard. Complete lessons and pass 20-question tests with 90% to earn points!
            </p>
            {showTamil && (
              <p className="text-xs font-semibold text-[#1E1B4B] font-tamil">
                பதிவுசெய்து பாடங்களை 90% மதிப்பெண்ணுடன் முடிக்கும் மாணவர்கள் மட்டுமே இங்கே தோன்றுவார்கள்.
              </p>
            )}
          </div>
        ) : (
          <div className="divide-y-2 divide-dashed divide-slate-200">
            {filteredList.map((entry) => {
              const typography = getRankTypography(entry.rank);

              return (
                <div
                  key={entry.uid}
                  data-testid={`leaderboard-row-${entry.rank}`}
                  className={`flex items-center justify-between gap-3 py-3.5 transition-colors rounded-xl px-2.5 ${
                    entry.isCurrentUser
                      ? 'bg-[#EFF6FF] border-2 border-[#2563EB] shadow-[0_2px_0_#1E1B4B] my-1'
                      : 'hover:bg-[#FFFBF2]'
                  }`}
                >
                  {/* Left: Rank Badge + Avatar + Learner Name & Course */}
                  <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl tabular-nums ${typography.rankBadgeClass}`}
                    >
                      {typography.medalIcon ? (
                        <span className="flex items-center gap-0.5">
                          <span className="text-base" aria-hidden="true">
                            {typography.medalIcon}
                          </span>
                          <span className="text-xs">{entry.rank}</span>
                        </span>
                      ) : (
                        <span>{entry.rank}</span>
                      )}
                    </div>

                    <LearnerAvatar displayName={entry.displayName} photoUrl={entry.photoUrl} />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`truncate ${typography.nameTypographyClass}`}>
                          {entry.displayName}
                        </span>

                        {entry.isCurrentUser && (
                          <span className="rounded-lg border border-[#2563EB] bg-[#DBEAFE] px-2 py-0.5 text-xs font-bold text-[#1E40AF]">
                            You {showTamil ? '(நீங்கள்)' : ''}
                          </span>
                        )}

                        {typography.isCreative && (
                          <span
                            className="text-xs text-[#EAB308] font-bold"
                            aria-label="Top 3 Champion"
                          >
                            ★
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="truncate max-w-44 sm:max-w-xs">
                          {entry.collegeCourse}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold uppercase text-[#2563EB]">
                          {entry.activeLanguageId}
                        </span>
                        <span className="md:hidden tabular-nums">
                          · {entry.completedLessonsCount}{' '}
                          {entry.completedLessonsCount === 1 ? 'lesson' : 'lessons'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Completed Lessons, Streak & XP */}
                  <div className="flex items-center gap-4 sm:gap-8 shrink-0">
                    <div className="hidden md:block text-right">
                      <p className="text-sm font-bold text-[#1E1B4B] tabular-nums">
                        {entry.completedLessonsCount}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">Lessons</p>
                    </div>

                    <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-[#D97706]">
                      <Flame className="h-4 w-4" aria-hidden="true" />
                      <span className="tabular-nums">{entry.streakDays}d</span>
                    </div>

                    <div className="text-right">
                      <p className={`tabular-nums ${typography.scoreTypographyClass}`}>
                        {entry.totalXp} XP
                      </p>
                      <p className="text-xs font-semibold text-slate-500">Points</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="border-t-2 border-dashed border-[#CBD5E1] pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Rank 1 to 3 styled in creative display lettering · Rank 4+ in standard readable font · Registered accounts only.
          </span>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="cartoon-btn-secondary px-3.5 py-1.5 text-xs font-bold"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
