import type { AppProgressState } from '../types/curriculum';

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  collegeCourse: string;
  activeLanguageId: string;
  totalXp: number;
  streakDays: number;
  completedLessonsCount: number;
  mascotAvatar?: string;
  updatedAt?: unknown;
  photoUrl?: string;
  isCurrentUser?: boolean;
}

export function isCreativeRank(rank: number): boolean {
  return rank >= 1 && rank <= 3;
}

export function getRankTypography(rank: number): {
  isCreative: boolean;
  rankBadgeClass: string;
  nameTypographyClass: string;
  scoreTypographyClass: string;
  medalIcon: string | null;
} {
  if (rank === 1) {
    return {
      isCreative: true,
      rankBadgeClass:
        'bg-[#FEF08A] text-[#854D0E] border-2 border-[#EAB308] font-display font-bold text-xl shadow-[0_2px_0_#CA8A04]',
      nameTypographyClass: 'font-display font-bold text-lg sm:text-xl text-[#1E1B4B]',
      scoreTypographyClass: 'font-display font-bold text-lg text-[#2563EB]',
      medalIcon: '🥇',
    };
  }

  if (rank === 2) {
    return {
      isCreative: true,
      rankBadgeClass:
        'bg-[#F1F5F9] text-[#334155] border-2 border-[#94A3B8] font-display font-bold text-lg shadow-[0_2px_0_#64748B]',
      nameTypographyClass: 'font-display font-bold text-base sm:text-lg text-[#1E1B4B]',
      scoreTypographyClass: 'font-display font-bold text-base text-[#2563EB]',
      medalIcon: '🥈',
    };
  }

  if (rank === 3) {
    return {
      isCreative: true,
      rankBadgeClass:
        'bg-[#FFEDD5] text-[#9A3412] border-2 border-[#F97316] font-display font-bold text-lg shadow-[0_2px_0_#EA580C]',
      nameTypographyClass: 'font-display font-bold text-base sm:text-lg text-[#1E1B4B]',
      scoreTypographyClass: 'font-display font-bold text-base text-[#2563EB]',
      medalIcon: '🥉',
    };
  }

  return {
    isCreative: false,
    rankBadgeClass:
      'bg-white text-slate-600 border border-slate-300 font-sans font-semibold text-sm',
    nameTypographyClass: 'font-sans font-medium text-sm sm:text-base text-slate-800',
    scoreTypographyClass: 'font-sans font-semibold text-sm text-slate-900',
    medalIcon: null,
  };
}

export function countCompletedLessonsAcrossState(state: AppProgressState): number {
  let count = 0;
  for (const langProg of Object.values(state.languages)) {
    for (const rec of Object.values(langProg.lessons)) {
      if (rec.completed && rec.bestScore >= 90) {
        count += 1;
      }
    }
  }
  return count;
}

export function isRegisteredLearnerUid(uid: string | undefined): boolean {
  if (!uid || typeof uid !== 'string') return false;
  const trimmed = uid.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('demo-') ||
    trimmed.startsWith('peer-') ||
    trimmed.startsWith('guest-') ||
    trimmed.startsWith('sample-')
  ) {
    return false;
  }
  return true;
}

/**
 * Ranks strictly registered, authenticated learners from the database.
 * Never injects sample, guest, or fake leaderboard profiles.
 */
export function mergeAndRankLeaderboard(
  cloudEntries: LeaderboardEntry[],
  currentUserId?: string,
  currentUserEntry?: LeaderboardEntry | null,
): Array<LeaderboardEntry & { rank: number; isCurrentUser: boolean }> {
  const map = new Map<string, LeaderboardEntry>();

  for (const entry of cloudEntries) {
    if (isRegisteredLearnerUid(entry.uid)) {
      map.set(entry.uid, entry);
    }
  }

  if (currentUserEntry && currentUserId && isRegisteredLearnerUid(currentUserId)) {
    map.set(currentUserId, currentUserEntry);
  }

  const list = Array.from(map.values());
  list.sort((a, b) => {
    if (b.totalXp !== a.totalXp) {
      return b.totalXp - a.totalXp;
    }
    if (b.completedLessonsCount !== a.completedLessonsCount) {
      return b.completedLessonsCount - a.completedLessonsCount;
    }
    if (b.streakDays !== a.streakDays) {
      return b.streakDays - a.streakDays;
    }
    return a.displayName.localeCompare(b.displayName);
  });

  return list.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isCurrentUser: Boolean(currentUserId && entry.uid === currentUserId),
  }));
}
