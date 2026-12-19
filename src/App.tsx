import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import {
  type User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  ensureUserProfileToCloud,
  fetchLeaderboard,
  fetchUserCloudData,
  saveOnboardingProfileToCloud,
  saveTestHistoryAttempt,
  syncCourseProgressToCloud,
  syncLeaderboardEntry,
  syncProgressSummaryToCloud,
} from './services/firebaseSync';
import { COURSES, getCourseById } from './data/index';
import type {
  AppProgressState,
  ExplanationLanguage,
  GermanLevel,
  PlaybackSpeedRate,
  QuizEvaluationResult,
  TeacherAge,
  TeacherGender,
} from './types/curriculum';
import {
  STORAGE_KEY,
  applyDailyStudyXp,
  computeTodayXp,
  createInitialProgressState,
  getFlattenedLessons,
  getLanguageProgress,
  getLocalDateKey,
  getNextAvailableLesson,
  getUnitForLesson,
  getVisibleCourses,
  isLessonUnlocked,
  loadProgressFromStorage,
  markItemPracticed,
  recordLessonAssessment,
  saveProgressToStorage,
  setCoursePreferences,
  updateFlashcardMastery,
  updateReminderPreferences,
  updateTeachingPreferences,
} from './utils/progression';
import type { BuiltOnboardingPreferences } from './utils/onboardingMcqs';
import {
  type LeaderboardEntry,
  countCompletedLessonsAcrossState,
  mergeAndRankLeaderboard,
} from './utils/leaderboard';
import { formatTeacherBadge, stopAllAudio, type VoiceToneMode } from './utils/audio';
import { sanitizeSafeHttpsUrl } from './utils/security';
import { TopNav, type AppView } from './components/TopNav';
import { OfflineIndicator } from './components/PWAInstallButton';
import { GoogleLoginView } from './components/GoogleLoginView';
import { OnboardingMcqWizard } from './components/OnboardingMcqWizard';
import { DashboardView } from './components/DashboardView';
import { FlashcardStudio } from './components/FlashcardStudio';
import { LeaderboardView } from './components/LeaderboardView';
import { AlphabetSolitaireView } from './components/AlphabetSolitaireView';
import { AlphabetTeacherView } from './components/AlphabetTeacherView';
import { VocabularyTeacherView } from './components/VocabularyTeacherView';
import { GrammarTeacherView } from './components/GrammarTeacherView';
import { SentenceFormationView } from './components/SentenceFormationView';
import { QuizEngine } from './components/QuizEngine';
import { TeacherSettingsModal } from './components/TeacherSettingsModal';

function isAutostartPreview(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudProfileExists, setCloudProfileExists] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);
  const [onboardingSaveError, setOnboardingSaveError] = useState<string | null>(null);

  const [progressState, setProgressState] = useState<AppProgressState>(() =>
    createInitialProgressState('spanish'),
  );
  const latestProgressRef = useRef<AppProgressState>(progressState);
  latestProgressRef.current = progressState;
  const cloudProfileExistsRef = useRef<boolean>(false);
  cloudProfileExistsRef.current = cloudProfileExists;
  const ensureProfilePromiseRef = useRef<Promise<void> | null>(null);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [lessonStage, setLessonStage] = useState<'teach' | 'quiz'>('teach');
  const [isEditingOnboarding, setIsEditingOnboarding] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [leaderboardRank, setLeaderboardRank] = useState<number | null>(null);
  const [leaderboardTotalCount, setLeaderboardTotalCount] = useState<number>(0);

  const visibleCourses = getVisibleCourses(COURSES, progressState);
  const activeCourse =
    visibleCourses.find((c) => c.id === progressState.activeLanguageId) ??
    visibleCourses[0] ??
    getCourseById(progressState.activeLanguageId);
  const activeLangProgress = getLanguageProgress(progressState, activeCourse.id);
  const orderedLessons = getFlattenedLessons(activeCourse);
  const nextAvailableLesson = getNextAvailableLesson(activeCourse, activeLangProgress);
  const needsOnboarding = Boolean(user && (!progressState.hasSelectedCourses || isEditingOnboarding));
  const currentVoiceMode: VoiceToneMode = progressState.voiceMode ?? 'decent_teacher';
  const currentTeacherGender: TeacherGender = progressState.teacherCharacter ?? 'male';
  const currentTeacherAge: TeacherAge = progressState.teacherAge ?? 25;
  const currentFullName =
    progressState.fullName || user?.displayName || 'FLUENTIX Learner';
  const currentLearnerAge = progressState.learnerAge;
  const currentGermanLevel: GermanLevel =
    progressState.germanLevel ?? 'Complete Beginner';
  const currentExplLang: ExplanationLanguage =
    progressState.explanationLanguage ??
    (progressState.showTamilExplanations ? 'tamil' : 'english');
  const currentPlaybackSpeed: PlaybackSpeedRate = progressState.playbackSpeed ?? 1;

  const isRealAuthenticatedUser = Boolean(
    user && !user.uid.startsWith('demo-') && auth.currentUser,
  );

  const currentUserLeaderboardEntry: LeaderboardEntry | null =
    user && !user.uid.startsWith('demo-')
      ? {
          uid: user.uid,
          displayName: currentFullName,
          photoUrl: sanitizeSafeHttpsUrl(user.photoURL),
          collegeCourse: progressState.collegeCourse || 'College Student',
          activeLanguageId: activeCourse.id,
          totalXp: progressState.totalXp,
          streakDays: progressState.streakDays,
          completedLessonsCount: countCompletedLessonsAcrossState(progressState),
          updatedAt: new Date().toISOString(),
          isCurrentUser: true,
        }
      : null;

  // Auth Readiness Gate & Cloud Profile Hydration
  useEffect(() => {
    if (isAutostartPreview()) {
      const verifyUser = {
        uid: 'demo-browser-verify',
        displayName: 'Preview Student',
        email: 'preview@local.test',
      } as unknown as User;
      setUser(verifyUser);
      setProgressState((prev) => ({
        ...setCoursePreferences(prev, ['spanish', 'french'], true),
        activeLanguageId: 'spanish',
        fullName: 'Preview Student',
        learnerAge: 21,
        germanLevel: 'Beginner',
        teacherCharacter: 'female',
        teacherAge: 25,
        avatarId: 'female_25',
        hasSelectedTeacher: true,
        explanationLanguage: 'bilingual',
        showTamilExplanations: true,
        collegeCourse: 'Engineering · B.E CSE',
        knownLanguages: ['Tamil', 'English'],
        onboardingAnswers: {
          q1: 'Tamil',
          q2: ['spanish', 'french'],
          q3: 'A1 – Elementary',
          q4: 'Yes, I know one or more languages.',
          q4Languages: ['Tamil', 'English'],
          q5: ['Higher Education Abroad', 'Travel'],
          q6: 'Undergraduate (UG)',
          q7: 'Engineering',
          q7CourseName: 'B.E CSE',
          q8: '15 Minutes',
          q9: ['Vocabulary and Common Words', 'Grammar Lessons', 'Speaking and Pronunciation'],
          q10: 'female_25',
        },
      }));
      setCloudLoading(false);
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      setOnboardingSaveError(null);

      if (!nextUser) {
        cloudProfileExistsRef.current = false;
        ensureProfilePromiseRef.current = null;
        setCloudProfileExists(false);
        setCloudLoading(false);
        setIsEditingOnboarding(false);
        setActiveLessonId(null);
        setActiveView('dashboard');
        const resetState = createInitialProgressState('spanish');
        latestProgressRef.current = resetState;
        setProgressState(resetState);
        setAuthReady(true);
        return;
      }

      const userStorageKey = `${STORAGE_KEY}_${nextUser.uid}`;
      const localCached =
        typeof window !== 'undefined'
          ? loadProgressFromStorage(window.localStorage, 'spanish', getLocalDateKey(), userStorageKey)
          : createInitialProgressState('spanish');

      setCloudLoading(true);
      setAuthReady(true);

      try {
        const cloudResult = await fetchUserCloudData(nextUser.uid, getLocalDateKey());
        cloudProfileExistsRef.current = cloudResult.exists;
        setCloudProfileExists(cloudResult.exists);
        if (cloudResult.state) {
          latestProgressRef.current = cloudResult.state;
          setProgressState(cloudResult.state);
          if (typeof window !== 'undefined') {
            saveProgressToStorage(window.localStorage, cloudResult.state, userStorageKey);
          }
        } else {
          latestProgressRef.current = localCached;
          setProgressState(localCached);
        }
      } catch (err) {
        console.error('Could not sync cloud profile:', err);
        latestProgressRef.current = localCached;
        setProgressState(localCached);
      } finally {
        setCloudLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Persist per-user offline cache whenever state changes while signed in
  useEffect(() => {
    if (typeof window === 'undefined' || !user) return;
    const userStorageKey = `${STORAGE_KEY}_${user.uid}`;
    saveProgressToStorage(window.localStorage, progressState, userStorageKey);
  }, [progressState, user]);

  // Reset scroll to top on view, stage, or onboarding changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeView, activeLessonId, lessonStage, needsOnboarding, user]);

  const ensureProfileReady = (targetUser: User, state: AppProgressState): Promise<void> => {
    if (cloudProfileExistsRef.current) return Promise.resolve();
    if (ensureProfilePromiseRef.current) return ensureProfilePromiseRef.current;
    const promise = ensureUserProfileToCloud(targetUser, state)
      .then(() => {
        cloudProfileExistsRef.current = true;
        setCloudProfileExists(true);
      })
      .finally(() => {
        ensureProfilePromiseRef.current = null;
      });
    ensureProfilePromiseRef.current = promise;
    return promise;
  };

  // Retry cloud profile creation automatically when returning online after offline onboarding
  useEffect(() => {
    if (!isRealAuthenticatedUser || !user || !progressState.hasSelectedCourses || cloudProfileExists) {
      return;
    }

    const syncPendingProfile = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const snapshot = latestProgressRef.current;
      void ensureProfileReady(user, snapshot)
        .then(() =>
          Promise.all([
            syncLeaderboardEntry(user, snapshot),
            syncCourseProgressToCloud(
              user.uid,
              activeCourse.id,
              getLanguageProgress(snapshot, activeCourse.id),
            ),
          ]),
        )
        .catch(() => {
          // Keep local state intact and retry on next online event or mutation
        });
    };

    syncPendingProfile();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', syncPendingProfile);
      return () => {
        window.removeEventListener('online', syncPendingProfile);
      };
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRealAuthenticatedUser, user?.uid, progressState.hasSelectedCourses, cloudProfileExists]);

  // Keep Dashboard live Leaderboard rank synced for real authenticated users
  useEffect(() => {
    if (!isRealAuthenticatedUser || !user || !progressState.hasSelectedCourses) {
      setLeaderboardRank(null);
      setLeaderboardTotalCount(0);
      return;
    }
    let cancelled = false;
    void fetchLeaderboard(100)
      .then((entries) => {
        if (cancelled) return;
        const ranked = mergeAndRankLeaderboard(entries, user.uid, currentUserLeaderboardEntry);
        const mine = ranked.find((item) => item.isCurrentUser);
        setLeaderboardRank(mine?.rank ?? null);
        setLeaderboardTotalCount(ranked.length);
      })
      .catch(() => {
        // Ignore transient leaderboard read errors
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRealAuthenticatedUser, user?.uid, progressState.hasSelectedCourses, progressState.totalXp]);

  // Gentle optional browser notification reminder
  useEffect(() => {
    if (!user || !progressState.hasSelectedCourses) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (!progressState.reminderEnabled) return;
    if (window.Notification.permission !== 'granted') return;

    const todayKey = getLocalDateKey();
    const todayXp = computeTodayXp(progressState, todayKey);
    if (todayXp > 0) return;

    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    if (currentHHMM < progressState.reminderTime) return;

    const guardKey = `verba_notified_${user.uid}_${todayKey}`;
    try {
      if (window.sessionStorage.getItem(guardKey)) return;
      window.sessionStorage.setItem(guardKey, '1');
      new window.Notification('FLUENTIX Daily Reminder', {
        body: `Practice one ${activeCourse.name} lesson today to keep your learning streak alive!`,
      });
    } catch {
      // Ignore notification errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, progressState.hasSelectedCourses, progressState.reminderEnabled, progressState.reminderTime]);

  const currentLesson =
    orderedLessons.find((l) => l.id === activeLessonId) ?? nextAvailableLesson ?? orderedLessons[0];
  const currentUnit = currentLesson
    ? getUnitForLesson(activeCourse, currentLesson.id)
    : undefined;
  const isCurrentLevelComplete = Boolean(
    currentLesson &&
      currentUnit &&
      (currentLesson.type === 'topic_exam' ||
        currentUnit.lessons[currentUnit.lessons.length - 1]?.id === currentLesson.id),
  );

  const currentLessonIndex = orderedLessons.findIndex((l) => l.id === currentLesson?.id);
  const nextSequentialLesson =
    currentLessonIndex >= 0 && currentLessonIndex < orderedLessons.length - 1
      ? orderedLessons[currentLessonIndex + 1]
      : null;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in popup was closed. Please try again to continue.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Sign-in popup was blocked on your phone or browser. Please allow popups for this site in Safari/Chrome settings and tap Continue with Google again.',
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Network connection is offline. Please connect to the internet to sign in with Google.');
      } else {
        setAuthError('Could not complete Google sign-in right now. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    stopAllAudio();
    if (user?.uid.startsWith('demo-')) {
      setUser(null);
      return;
    }
    await signOut(auth);
  };

  const handleCompleteOnboarding = async (prefs: BuiltOnboardingPreferences) => {
    if (!user) return;
    setOnboardingSaveError(null);
    setIsSavingOnboarding(true);

    let nextState = setCoursePreferences(progressState, prefs.preferredLanguages, true);
    const mergedAnswers = {
      ...(progressState.onboardingAnswers ?? {}),
      ...prefs.onboardingAnswers,
    };
    nextState = {
      ...nextState,
      fullName: progressState.fullName || prefs.fullName,
      learnerAge: progressState.learnerAge ?? prefs.learnerAge,
      germanLevel: prefs.germanLevel,
      teacherCharacter: prefs.teacherCharacter,
      teacherAge: prefs.teacherAge,
      avatarId: prefs.avatarId,
      hasSelectedTeacher: true,
      collegeCourse: prefs.collegeCourse,
      knownLanguages: prefs.knownLanguages,
      onboardingAnswers: mergedAnswers,
      explanationLanguage: prefs.explanationLanguage,
      showTamilExplanations: prefs.showTamilExplanations,
      dailyGoalXp: prefs.dailyGoalXp,
      reminderTime: prefs.reminderTime,
    };

    if (isRealAuthenticatedUser && user) {
      try {
        await saveOnboardingProfileToCloud(user, nextState, prefs, cloudProfileExistsRef.current);
        void syncLeaderboardEntry(user, nextState).catch((err) =>
          console.error('Initial leaderboard sync error:', err),
        );
        cloudProfileExistsRef.current = true;
        setCloudProfileExists(true);
      } catch (error) {
        console.warn('Failed saving onboarding profile to cloud, saving locally:', error);
      }
    }
    latestProgressRef.current = nextState;
    setProgressState(nextState);
    setIsEditingOnboarding(false);
    setActiveLessonId(null);
    setActiveView('dashboard');
    setIsSavingOnboarding(false);
  };

  const persistMutation = (
    updater: (prev: AppProgressState) => AppProgressState,
    syncCourseId?: string,
  ): AppProgressState => {
    const next = updater(latestProgressRef.current);
    latestProgressRef.current = next;
    setProgressState(next);

    if (isRealAuthenticatedUser && user && next.hasSelectedCourses) {
      const targetUser = user;
      const runDependentSyncs = () => {
        void syncLeaderboardEntry(targetUser, next).catch((err) =>
          console.error('Leaderboard sync error:', err),
        );
        if (syncCourseId) {
          const courseProg = getLanguageProgress(next, syncCourseId);
          void syncCourseProgressToCloud(targetUser.uid, syncCourseId, courseProg).catch((err) =>
            console.error('Cloud course sync error:', err),
          );
        }
      };

      if (!cloudProfileExistsRef.current) {
        void ensureProfileReady(targetUser, next)
          .then(runDependentSyncs)
          .catch((err) => console.error('Cloud summary sync error:', err));
      } else {
        void syncProgressSummaryToCloud(targetUser.uid, next, targetUser).catch((err) =>
          console.error('Cloud summary sync error:', err),
        );
        runDependentSyncs();
      }
    }

    return next;
  };

  const handleUpdateTeachingPreferences = (updates: {
    fullName?: string;
    learnerAge?: number;
    germanLevel?: GermanLevel;
    teacherCharacter?: TeacherGender;
    teacherAge?: TeacherAge;
    avatarId?: string;
    explanationLanguage?: ExplanationLanguage;
    playbackSpeed?: PlaybackSpeedRate;
    hasSelectedTeacher?: boolean;
  }) => {
    persistMutation((prev) => updateTeachingPreferences(prev, updates));
  };

  const openLesson = (lessonId: string) => {
    stopAllAudio();
    const target = orderedLessons.find((l) => l.id === lessonId);
    if (!target) return;
    if (!isLessonUnlocked(activeCourse, activeLangProgress, target.id)) {
      return;
    }
    setActiveLessonId(target.id);
    setLessonStage(target.type === 'topic_exam' ? 'quiz' : 'teach');
    setActiveView('lesson');
  };

  const handleNavigate = (view: AppView) => {
    stopAllAudio();
    setIsEditingOnboarding(false);
    setActiveView(view);
  };

  const handleResumeLesson = () => {
    if (nextAvailableLesson) {
      openLesson(nextAvailableLesson.id);
    }
  };

  const handleQuizCompleted = (
    result: QuizEvaluationResult & { questionIds?: string[] },
  ) => {
    if (!currentLesson) return;
    const submittedIso = new Date().toISOString();
    const next = persistMutation(
      (prev) =>
        recordLessonAssessment(
          prev,
          activeCourse.id,
          currentLesson.id,
          result.scorePercent,
          currentLesson.passScore,
          submittedIso,
          {
            lessonTitle: currentLesson.title,
            lessonType: currentLesson.type,
            stageName: currentUnit?.stageName,
            isLevelComplete: isCurrentLevelComplete,
            scoreMarks: result.scoreMarks,
            totalMarks: result.totalMarks,
            questionIds: result.questionIds,
          },
        ),
      activeCourse.id,
    );
    const recordedAttempt = next.testHistory?.[0] ?? null;

    if (isRealAuthenticatedUser && user && recordedAttempt) {
      const targetUser = user;
      const saveAttempt = () =>
        saveTestHistoryAttempt(targetUser.uid, recordedAttempt).catch((err) =>
          console.error('Could not save test history attempt:', err),
        );
      if (!cloudProfileExistsRef.current) {
        void ensureProfileReady(targetUser, next).then(saveAttempt).catch(() => {});
      } else {
        void saveAttempt();
      }
    }
  };

  const handleResetCourseProgress = () => {
    persistMutation((prev) => {
      const nextLanguages = { ...prev.languages };
      nextLanguages[activeCourse.id] = { lessons: {}, flashcards: {} };
      return {
        ...prev,
        lastMilestone:
          prev.lastMilestone?.languageId === activeCourse.id ? undefined : prev.lastMilestone,
        languages: nextLanguages,
      };
    }, activeCourse.id);
  };

  const resumeLabel =
    Object.keys(activeLangProgress.lessons).length === 0
      ? 'Start Learning'
      : 'Resume Lesson';

  return (
    <div className="min-h-screen cartoon-backdrop text-[#1E1B4B] flex flex-col">
      <TopNav
        activeView={activeView}
        onNavigate={handleNavigate}
        onResumeLesson={handleResumeLesson}
        resumeLabel={resumeLabel}
        authGateMode={!user}
        onboardingMode={Boolean(user && !progressState.hasSelectedCourses)}
        userName={user?.displayName || user?.email}
        onOpenSettings={
          user && progressState.hasSelectedCourses ? () => setIsSettingsOpen(true) : undefined
        }
        onSignOut={user ? handleSignOut : undefined}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {!authReady || (user && cloudLoading) ? (
          <div className="mx-auto max-w-lg cartoon-card p-8 text-center">
            <p className="font-display text-2xl font-bold text-[#1E1B4B]">
              {!authReady ? 'Checking Google Account...' : 'Loading Your Learning Studio...'}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Preparing your courses, 10-question preferences, and study progress.
            </p>
          </div>
        ) : !user ? (
          <GoogleLoginView
            showTamil={progressState.showTamilExplanations}
            isSigningIn={isSigningIn}
            errorMessage={authError}
            onToggleTamil={() =>
              setProgressState((prev) => updateTeachingPreferences(prev, {
                explanationLanguage: prev.showTamilExplanations ? 'english' : 'bilingual',
              }))
            }
            onSignInWithGoogle={handleGoogleSignIn}
          />
        ) : needsOnboarding ? (
          <OnboardingMcqWizard
            userName={currentFullName}
            userEmail={user.email || ''}
            initialAnswers={progressState.onboardingAnswers}
            initialProfile={{
              fullName: progressState.fullName || user.displayName || '',
              learnerAge: progressState.learnerAge ?? 20,
              explanationLanguage: currentExplLang,
              germanLevel: currentGermanLevel,
              teacherCharacter: currentTeacherGender,
              teacherAge: currentTeacherAge,
              avatarId: progressState.avatarId,
              preferredLanguages: progressState.selectedLanguageIds,
              knownLanguages: progressState.knownLanguages,
              collegeCourse: progressState.collegeCourse,
              hasSelectedTeacher: Boolean(progressState.hasSelectedTeacher),
              onboardingCompleted: Boolean(progressState.hasSelectedCourses),
            }}
            showTamil={progressState.showTamilExplanations}
            isEditing={isEditingOnboarding}
            isSaving={isSavingOnboarding}
            saveError={onboardingSaveError}
            onToggleTamil={() =>
              setProgressState((prev) => updateTeachingPreferences(prev, {
                explanationLanguage: prev.showTamilExplanations ? 'english' : 'bilingual',
              }))
            }
            onComplete={handleCompleteOnboarding}
            onCancel={() => setIsEditingOnboarding(false)}
          />
        ) : (
          <>
            {(activeView === 'dashboard' ||
              activeView === 'curriculum' ||
              activeView === 'progress') && (
              <DashboardView
                mode={activeView}
                courses={visibleCourses}
                activeCourse={activeCourse}
                progress={activeLangProgress}
                showTamil={progressState.showTamilExplanations}
                explanationLanguage={currentExplLang}
                teacherCharacter={currentTeacherGender}
                teacherAge={currentTeacherAge}
                avatarId={progressState.avatarId}
                onboardingAnswers={progressState.onboardingAnswers}
                hasSelectedTeacher={Boolean(progressState.hasSelectedTeacher)}
                playbackSpeed={currentPlaybackSpeed}
                speechRate={progressState.speechRate}
                voiceMode={currentVoiceMode}
                collegeCourse={progressState.collegeCourse}
                knownLanguages={progressState.knownLanguages}
                leaderboardRank={leaderboardRank}
                leaderboardTotalCount={leaderboardTotalCount}
                totalXp={progressState.totalXp}
                todayXp={progressState.todayXp}
                todayDate={progressState.todayDate}
                dailyGoalXp={progressState.dailyGoalXp}
                streakDays={progressState.streakDays}
                lastStudyDate={progressState.lastStudyDate}
                reminderEnabled={progressState.reminderEnabled}
                reminderTime={progressState.reminderTime}
                lastMilestone={progressState.lastMilestone}
                testHistory={progressState.testHistory ?? []}
                onSelectLanguage={(langId) => {
                  setActiveLessonId(null);
                  persistMutation((prev) => ({ ...prev, activeLanguageId: langId }));
                }}
                onUpdateTeachingPreferences={handleUpdateTeachingPreferences}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onStartLesson={openLesson}
                onOpenFlashcards={() => handleNavigate('flashcards')}
                onResetCourseProgress={handleResetCourseProgress}
                onUpdateReminder={(updates) =>
                  persistMutation((prev) => updateReminderPreferences(prev, updates))
                }
                onDismissMilestone={() =>
                  setProgressState((prev) => ({ ...prev, lastMilestone: undefined }))
                }
                onChangeCourses={() => setIsEditingOnboarding(true)}
                userName={currentFullName}
                learnerAge={currentLearnerAge}
                germanLevel={currentGermanLevel}
                onOpenSolitaire={() => handleNavigate('solitaire')}
                onOpenLeaderboard={() => handleNavigate('leaderboard')}
              />
            )}

            {activeView === 'flashcards' && (
              <FlashcardStudio
                course={activeCourse}
                progress={activeLangProgress}
                speechRate={progressState.speechRate}
                playbackSpeed={currentPlaybackSpeed}
                teacherGender={currentTeacherGender}
                teacherAge={currentTeacherAge}
                avatarId={progressState.avatarId}
                explanationLanguage={currentExplLang}
                voiceMode={currentVoiceMode}
                showTamil={progressState.showTamilExplanations}
                onGradeCard={(cardId, status) =>
                  persistMutation(
                    (prev) => updateFlashcardMastery(prev, activeCourse.id, cardId, status),
                    activeCourse.id,
                  )
                }
                onBackToDashboard={() => handleNavigate('dashboard')}
              />
            )}

            {activeView === 'solitaire' && (
              <AlphabetSolitaireView
                course={activeCourse}
                teacherGender={currentTeacherGender}
                playbackSpeed={currentPlaybackSpeed}
                voiceMode={currentVoiceMode}
                showTamil={progressState.showTamilExplanations}
                onAwardXp={(xp) => {
                  persistMutation(
                    (prev) => applyDailyStudyXp(prev, xp, getLocalDateKey()),
                    activeCourse.id,
                  );
                }}
                onBackToDashboard={() => handleNavigate('dashboard')}
              />
            )}

            {activeView === 'leaderboard' && (
              <LeaderboardView
                currentUserId={user?.uid}
                currentUserEntry={currentUserLeaderboardEntry}
                courses={visibleCourses}
                showTamil={progressState.showTamilExplanations}
                onSelectCourse={(courseId) => {
                  setActiveLessonId(null);
                  persistMutation((prev) => ({ ...prev, activeLanguageId: courseId }));
                }}
                onBackToDashboard={() => handleNavigate('dashboard')}
              />
            )}

            {activeView === 'lesson' && currentLesson && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => handleNavigate('dashboard')}
                    className="cartoon-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back to {activeCourse.name} Dashboard</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl border-2 border-[#1E1B4B] bg-[#FEF3C7] px-3 py-1.5 text-xs font-bold text-[#1E1B4B]">
                      {formatTeacherBadge(currentTeacherGender, currentTeacherAge)} · {currentPlaybackSpeed}x
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(true)}
                      className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Teacher &amp; Language Settings</span>
                    </button>
                  </div>
                </div>

                {lessonStage === 'quiz' ? (
                  <QuizEngine
                    key={currentLesson.id}
                    lesson={currentLesson}
                    stageName={currentUnit?.stageName}
                    isLevelComplete={isCurrentLevelComplete}
                    speechLang={activeCourse.speechLang}
                    speechRate={progressState.speechRate}
                    playbackSpeed={currentPlaybackSpeed}
                    teacherGender={currentTeacherGender}
                    teacherAge={currentTeacherAge}
                    explanationLanguage={currentExplLang}
                    voiceMode={currentVoiceMode}
                    previousQuestionIds={
                      activeLangProgress.lessons[currentLesson.id]?.lastQuestionIds ?? []
                    }
                    streakDays={progressState.streakDays}
                    lastStudyDate={progressState.lastStudyDate}
                    todayXp={progressState.todayXp}
                    todayDate={progressState.todayDate}
                    dailyGoalXp={progressState.dailyGoalXp}
                    onComplete={handleQuizCompleted}
                    hasNextLesson={Boolean(nextSequentialLesson)}
                    onContinueNext={() => {
                      if (nextSequentialLesson) {
                        setActiveLessonId(nextSequentialLesson.id);
                        setLessonStage(
                          nextSequentialLesson.type === 'topic_exam' ? 'quiz' : 'teach',
                        );
                      }
                    }}
                    onBackToLesson={() => {
                      if (currentLesson.type === 'topic_exam') {
                        handleNavigate('curriculum');
                      } else {
                        setLessonStage('teach');
                      }
                    }}
                  />
                ) : currentLesson.type === 'alphabet' ? (
                  <AlphabetTeacherView
                    key={`${activeCourse.id}-${currentLesson.id}`}
                    lesson={currentLesson}
                    courseId={activeCourse.id}
                    courseName={activeCourse.name}
                    speechLang={activeCourse.speechLang}
                    speechRate={progressState.speechRate}
                    playbackSpeed={currentPlaybackSpeed}
                    teacherGender={currentTeacherGender}
                    teacherAge={currentTeacherAge}
                    avatarId={progressState.avatarId}
                    explanationLanguage={currentExplLang}
                    voiceMode={currentVoiceMode}
                    practicedIds={
                      activeLangProgress.lessons[currentLesson.id]?.practicedItems ?? []
                    }
                    onChangeSpeed={(spd) =>
                      handleUpdateTeachingPreferences({ playbackSpeed: spd })
                    }
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onMarkPracticed={(itemId) =>
                      persistMutation(
                        (prev) =>
                          markItemPracticed(prev, activeCourse.id, currentLesson.id, itemId),
                        activeCourse.id,
                      )
                    }
                    onStartQuiz={() => setLessonStage('quiz')}
                  />
                ) : currentLesson.type === 'vocabulary' ? (
                  <VocabularyTeacherView
                    key={currentLesson.id}
                    lesson={currentLesson}
                    speechLang={activeCourse.speechLang}
                    speechRate={progressState.speechRate}
                    playbackSpeed={currentPlaybackSpeed}
                    teacherGender={currentTeacherGender}
                    teacherAge={currentTeacherAge}
                    avatarId={progressState.avatarId}
                    explanationLanguage={currentExplLang}
                    voiceMode={currentVoiceMode}
                    onChangeSpeed={(spd) =>
                      handleUpdateTeachingPreferences({ playbackSpeed: spd })
                    }
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onStartQuiz={() => setLessonStage('quiz')}
                  />
                ) : currentLesson.type === 'grammar' ? (
                  <GrammarTeacherView
                    key={currentLesson.id}
                    lesson={currentLesson}
                    speechLang={activeCourse.speechLang}
                    speechRate={progressState.speechRate}
                    playbackSpeed={currentPlaybackSpeed}
                    teacherGender={currentTeacherGender}
                    teacherAge={currentTeacherAge}
                    avatarId={progressState.avatarId}
                    explanationLanguage={currentExplLang}
                    voiceMode={currentVoiceMode}
                    onChangeSpeed={(spd) =>
                      handleUpdateTeachingPreferences({ playbackSpeed: spd })
                    }
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onStartQuiz={() => setLessonStage('quiz')}
                  />
                ) : (
                  <SentenceFormationView
                    key={currentLesson.id}
                    lesson={currentLesson}
                    speechLang={activeCourse.speechLang}
                    speechRate={progressState.speechRate}
                    playbackSpeed={currentPlaybackSpeed}
                    teacherGender={currentTeacherGender}
                    teacherAge={currentTeacherAge}
                    avatarId={progressState.avatarId}
                    explanationLanguage={currentExplLang}
                    voiceMode={currentVoiceMode}
                    onChangeSpeed={(spd) =>
                      handleUpdateTeachingPreferences({ playbackSpeed: spd })
                    }
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onStartQuiz={() => setLessonStage('quiz')}
                  />
                )}
              </div>
            )}
          </>
        )}
      </main>

      <TeacherSettingsModal
        isOpen={isSettingsOpen}
        fullName={currentFullName}
        learnerAge={currentLearnerAge ?? 20}
        germanLevel={currentGermanLevel}
        teacherCharacter={currentTeacherGender}
        teacherAge={currentTeacherAge}
        avatarId={progressState.avatarId}
        explanationLanguage={currentExplLang}
        playbackSpeed={currentPlaybackSpeed}
        onUpdateSettings={handleUpdateTeachingPreferences}
        onEditCourses={
          user && progressState.hasSelectedCourses ? () => setIsEditingOnboarding(true) : undefined
        }
        onClose={() => setIsSettingsOpen(false)}
      />

      <footer className="border-t-2 border-[#1E1B4B] bg-[#FFFBF2]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs font-medium text-slate-600 sm:px-6">
          <span>
            <span className="font-brand font-extrabold text-[#1E1B4B]">FLUENTIX</span> · Google Sync + Offline Cartoon Language Studio
          </span>
          <span>Static Curriculum · Cloud &amp; Local Browser Storage</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
