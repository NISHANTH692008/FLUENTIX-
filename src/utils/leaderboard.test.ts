import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCreativeRank,
  getRankTypography,
  mergeAndRankLeaderboard,
  countCompletedLessonsAcrossState,
  type LeaderboardEntry,
} from './leaderboard';
import { createInitialProgressState, recordLessonAssessment } from './progression';

test('isCreativeRank returns true strictly for ranks 1, 2, and 3, and false for ranks 4+', () => {
  assert.equal(isCreativeRank(1), true);
  assert.equal(isCreativeRank(2), true);
  assert.equal(isCreativeRank(3), true);

  assert.equal(isCreativeRank(4), false);
  assert.equal(isCreativeRank(5), false);
  assert.equal(isCreativeRank(10), false);
  assert.equal(isCreativeRank(99), false);
  assert.equal(isCreativeRank(0), false);
  assert.equal(isCreativeRank(-1), false);
});

test('getRankTypography applies creative font and medals to ranks 1 to 3', () => {
  const rank1 = getRankTypography(1);
  assert.equal(rank1.isCreative, true);
  assert.equal(rank1.medalIcon, '🥇');
  assert.match(rank1.nameTypographyClass, /font-display font-bold/);
  assert.match(rank1.scoreTypographyClass, /font-display font-bold/);

  const rank2 = getRankTypography(2);
  assert.equal(rank2.isCreative, true);
  assert.equal(rank2.medalIcon, '🥈');
  assert.match(rank2.nameTypographyClass, /font-display font-bold/);

  const rank3 = getRankTypography(3);
  assert.equal(rank3.isCreative, true);
  assert.equal(rank3.medalIcon, '🥉');
  assert.match(rank3.nameTypographyClass, /font-display font-bold/);
});

test('getRankTypography applies standard normal font to ranks 4 and below', () => {
  for (const rank of [4, 5, 8, 15, 50]) {
    const typography = getRankTypography(rank);
    assert.equal(typography.isCreative, false);
    assert.equal(typography.medalIcon, null);
    assert.match(typography.nameTypographyClass, /font-sans font-medium/);
    assert.match(typography.scoreTypographyClass, /font-sans font-semibold/);
  }
});

test('mergeAndRankLeaderboard correctly sorts descending by XP and assigns sequential ranks', () => {
  const seededPeers: LeaderboardEntry[] = [
    {
      uid: 'user-b',
      displayName: 'Kavitha S.',
      collegeCourse: 'B.Sc Computer Science',
      activeLanguageId: 'german',
      totalXp: 350,
      streakDays: 4,
      completedLessonsCount: 3,
    },
    {
      uid: 'user-a',
      displayName: 'Dinesh K.',
      collegeCourse: 'B.Tech IT',
      activeLanguageId: 'spanish',
      totalXp: 820,
      streakDays: 9,
      completedLessonsCount: 7,
    },
  ];

  const currentUser: LeaderboardEntry = {
    uid: 'user-c',
    displayName: 'Tamil Learner',
    collegeCourse: 'B.E Mechanical',
    activeLanguageId: 'french',
    totalXp: 500,
    streakDays: 5,
    completedLessonsCount: 4,
  };

  const ranked = mergeAndRankLeaderboard(seededPeers, 'user-c', currentUser);

  assert.equal(ranked.length, 3);
  // Highest XP: Dinesh (820) -> Rank 1
  assert.equal(ranked[0].uid, 'user-a');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].isCurrentUser, false);

  // Second: Tamil Learner (500) -> Rank 2
  assert.equal(ranked[1].uid, 'user-c');
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[1].isCurrentUser, true);

  // Third: Kavitha (350) -> Rank 3
  assert.equal(ranked[2].uid, 'user-b');
  assert.equal(ranked[2].rank, 3);
  assert.equal(ranked[2].isCurrentUser, false);
});

test('mergeAndRankLeaderboard strictly omits sample/demo/guest profiles and returns empty when cloud is empty', () => {
  const emptyRanked = mergeAndRankLeaderboard([], undefined, null);
  assert.deepEqual(emptyRanked, []);

  const pollutedCloud: LeaderboardEntry[] = [
    {
      uid: 'demo-student-guest',
      displayName: 'Fake Guest',
      collegeCourse: 'B.Sc',
      activeLanguageId: 'german',
      totalXp: 9999,
      streakDays: 50,
      completedLessonsCount: 15,
    },
    {
      uid: 'peer-1',
      displayName: 'Seeded Peer',
      collegeCourse: 'B.Tech',
      activeLanguageId: 'german',
      totalXp: 8888,
      streakDays: 30,
      completedLessonsCount: 12,
    },
    {
      uid: 'real-uid-42',
      displayName: 'Priya N.',
      photoUrl: 'https://example.com/priya.jpg',
      collegeCourse: 'B.E ECE',
      activeLanguageId: 'german',
      totalXp: 420,
      streakDays: 6,
      completedLessonsCount: 4,
    },
  ];

  const ranked = mergeAndRankLeaderboard(pollutedCloud, 'real-uid-42', null);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].uid, 'real-uid-42');
  assert.equal(ranked[0].photoUrl, 'https://example.com/priya.jpg');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].isCurrentUser, true);
});

test('countCompletedLessonsAcrossState tallies passed lessons across all language courses', () => {
  let state = createInitialProgressState('spanish');
  assert.equal(countCompletedLessonsAcrossState(state), 0);

  // Pass one lesson in spanish
  state = recordLessonAssessment(state, 'spanish', 'sp_stage1_l1_alphabet', 100, 90, '2026-03-30');
  assert.equal(countCompletedLessonsAcrossState(state), 1);

  // Fail a lesson in spanish (80% < 90%)
  state = recordLessonAssessment(state, 'spanish', 'sp_stage1_l2_pronunciation', 80, 90, '2026-03-30');
  assert.equal(countCompletedLessonsAcrossState(state), 1); // still 1 passed

  // Pass another in german
  state = recordLessonAssessment(state, 'german', 'de_stage1_l1_alphabet', 95, 90, '2026-03-30');
  assert.equal(countCompletedLessonsAcrossState(state), 2);
});
