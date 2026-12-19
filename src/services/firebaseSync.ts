import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  AppProgressState,
  ExplanationLanguage,
  GermanLevel,
  LanguageProgress,
  PlaybackSpeedRate,
  TeacherAge,
  TeacherGender,
  TestHistoryRecord,
} from '../types/curriculum';
import { isValidExplanationLanguage } from '../utils/multilingual';
import {
  ALLOWED_COURSE_IDS,
  type BuiltOnboardingPreferences,
  type OnboardingAnswersMap,
  areAllOnboardingMcqsAnswered,
  getAvatarMeta,
  hydrateOnboardingAnswersFromLegacyProfile,
  parseTeacherMcqValue,
} from '../utils/onboardingMcqs';
import {
  type LeaderboardEntry,
  countCompletedLessonsAcrossState,
  isRegisteredLearnerUid,
} from '../utils/leaderboard';
import {
  DEFAULT_DAILY_GOAL_XP,
  computeEffectiveStreak,
  computeTodayXp,
  createInitialProgressState,
  getLocalDateKey,
} from '../utils/progression';
import { sanitizeSafeHttpsUrl } from '../utils/security';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeCourseId(id: string | undefined): string {
  return id && (ALLOWED_COURSE_IDS as readonly string[]).includes(id) ? id : 'spanish';
}

function sanitizePlaybackSpeed(raw: unknown): PlaybackSpeedRate {
  return raw === 0.7 || raw === 0.85 || raw === 1 || raw === 1.15 ? raw : 1;
}

function sanitizeExplanationLang(
  raw: unknown,
  fallbackShowTamil: boolean,
): ExplanationLanguage {
  if (isValidExplanationLanguage(raw)) {
    return raw;
  }
  return fallbackShowTamil ? 'bilingual' : 'english';
}

function sanitizeTeacherAge(raw: unknown): TeacherAge {
  return raw === 35 ? 35 : 25;
}

function sanitizeGermanLevel(raw: unknown): GermanLevel {
  return raw === 'Beginner' || raw === 'Intermediate' ? raw : 'Complete Beginner';
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_RE = /^\d{2}:\d{2}$/;

function sanitizeDateKey(raw: unknown, fallback?: string): string | undefined {
  if (typeof raw === 'string' && DATE_KEY_RE.test(raw)) return raw;
  return fallback;
}

function sanitizeStudiedDates(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((d): d is string => typeof d === 'string' && DATE_KEY_RE.test(d)).slice(-30);
}

function sanitizeReminderTime(raw: unknown): string {
  return typeof raw === 'string' && TIME_HHMM_RE.test(raw) ? raw : '19:00';
}

function sanitizeDailyGoalXp(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_DAILY_GOAL_XP;
  return Math.min(500, Math.max(10, Math.round(raw)));
}

export async function fetchUserCloudData(
  uid: string,
  todayKey = getLocalDateKey(),
): Promise<{ exists: boolean; state: AppProgressState | null }> {
  const userPath = `users/${uid}`;
  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    return { exists: false, state: null };
  }

  const data = userSnap.data();
  const preferredLanguages = Array.isArray(data.preferredLanguages)
    ? data.preferredLanguages.filter((id): id is string =>
        (ALLOWED_COURSE_IDS as readonly string[]).includes(id),
      )
    : [];
  const knownLanguages = Array.isArray(data.knownLanguages)
    ? data.knownLanguages
        .filter((lang): lang is string => typeof lang === 'string' && lang.trim().length > 0)
        .map((lang) => lang.trim().slice(0, 50))
        .slice(0, 10)
    : [];
  const activeLanguageId =
    preferredLanguages.length > 0 && !preferredLanguages.includes(data.activeLanguageId)
      ? preferredLanguages[0]
      : sanitizeCourseId(data.activeLanguageId);

  const base = createInitialProgressState(activeLanguageId, todayKey);
  const savedTodayDate = typeof data.todayDate === 'string' ? data.todayDate : '';
  const savedTodayXp = typeof data.todayXp === 'number' ? data.todayXp : 0;
  const rawStreak = typeof data.streakDays === 'number' ? data.streakDays : 0;
  const lastStudyDate =
    typeof data.lastStudyDate === 'string' ? data.lastStudyDate : undefined;

  const progressPath = `users/${uid}/courseProgress`;
  const languages: Record<string, LanguageProgress> = {};
  let testHistory: TestHistoryRecord[] = [];

  try {
    const q = query(
      collection(db, 'users', uid, 'courseProgress'),
      where('uid', '==', uid),
      limit(10),
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const docData = docSnap.data();
      const langId = sanitizeCourseId(docData.languageId);
      languages[langId] = {
        lessons:
          docData.lessons && typeof docData.lessons === 'object' ? docData.lessons : {},
        flashcards:
          docData.flashcards && typeof docData.flashcards === 'object'
            ? docData.flashcards
            : {},
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, progressPath);
  }

  try {
    const historyQuery = query(
      collection(db, 'users', uid, 'testHistory'),
      where('uid', '==', uid),
      limit(30),
    );
    const historySnap = await getDocs(historyQuery);
    const rows: TestHistoryRecord[] = [];
    historySnap.forEach((docSnap) => {
      const h = docSnap.data();
      rows.push({
        id: docSnap.id,
        languageId: sanitizeCourseId(h.languageId),
        lessonId: String(h.lessonId || ''),
        lessonTitle: String(h.lessonTitle || ''),
        scoreMarks: typeof h.scoreMarks === 'number' ? h.scoreMarks : 0,
        totalMarks: typeof h.totalMarks === 'number' ? h.totalMarks : 20,
        scorePercent: typeof h.scorePercent === 'number' ? h.scorePercent : 0,
        passed: Boolean(h.passed),
        submittedAt: String(h.submittedAt || ''),
      });
    });
    rows.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    testHistory = rows;
  } catch {
    // Non-fatal if user has no test history subcollection yet
  }

  const rawShowTamil =
    typeof data.showTamilExplanations === 'boolean' ? data.showTamilExplanations : true;
  const explanationLanguage = sanitizeExplanationLang(
    data.explanationLanguage,
    rawShowTamil,
  );
  const teacherCharacter: TeacherGender =
    data.teacherCharacter === 'female' ? 'female' : 'male';
  const teacherAge = sanitizeTeacherAge(data.teacherAge);
  const germanLevel = sanitizeGermanLevel(data.germanLevel);
  const playbackSpeed = sanitizePlaybackSpeed(data.playbackSpeed);
  const fullName =
    typeof data.fullName === 'string' && data.fullName.trim().length > 0
      ? data.fullName.trim().slice(0, 120)
      : typeof data.displayName === 'string' && data.displayName.trim().length > 0
      ? data.displayName.trim().slice(0, 120)
      : undefined;
  const learnerAge =
    typeof data.learnerAge === 'number' && data.learnerAge >= 5 && data.learnerAge <= 100
      ? Math.round(data.learnerAge)
      : undefined;

  const rawOnboardingAnswers =
    data.onboardingAnswers && typeof data.onboardingAnswers === 'object'
      ? (data.onboardingAnswers as OnboardingAnswersMap)
      : undefined;
  const rawAvatarId =
    typeof data.avatarId === 'string' && parseTeacherMcqValue(data.avatarId)
      ? data.avatarId
      : undefined;

  const hydratedAnswers = hydrateOnboardingAnswersFromLegacyProfile({
    onboardingAnswers: rawOnboardingAnswers,
    preferredLanguages,
    knownLanguages,
    collegeCourse: typeof data.collegeCourse === 'string' ? data.collegeCourse : undefined,
    teacherCharacter,
    teacherAge,
    avatarId: rawAvatarId,
    hasSelectedTeacher: data.teacherCharacter === 'male' || data.teacherCharacter === 'female',
    onboardingCompleted: Boolean(data.onboardingCompleted),
  });

  const avatarId =
    rawAvatarId ??
    parseTeacherMcqValue(hydratedAnswers.q10)?.avatarId;

  const hasCompletedAll10 =
    Boolean(data.onboardingCompleted) && areAllOnboardingMcqsAnswered(hydratedAnswers);

  const state: AppProgressState = {
    ...base,
    activeLanguageId,
    hasSelectedCourses: hasCompletedAll10,
    selectedLanguageIds: preferredLanguages,
    fullName,
    learnerAge,
    germanLevel,
    collegeCourse:
      typeof data.collegeCourse === 'string' ? data.collegeCourse : undefined,
    knownLanguages,
    onboardingAnswers:
      Object.keys(hydratedAnswers).length > 0 ? hydratedAnswers : rawOnboardingAnswers,
    showTamilExplanations: explanationLanguage !== 'english',
    explanationLanguage,
    teacherCharacter,
    teacherAge,
    avatarId,
    hasSelectedTeacher: data.teacherCharacter === 'male' || data.teacherCharacter === 'female',
    playbackSpeed,
    speechRate: data.speechRate === 'slow' ? 'slow' : 'normal',
    totalXp: typeof data.totalXp === 'number' ? data.totalXp : 0,
    dailyGoalXp:
      typeof data.dailyGoalXp === 'number' && data.dailyGoalXp >= 10
        ? data.dailyGoalXp
        : DEFAULT_DAILY_GOAL_XP,
    todayDate: todayKey,
    todayXp: computeTodayXp({ todayXp: savedTodayXp, todayDate: savedTodayDate }, todayKey),
    streakDays: computeEffectiveStreak({ streakDays: rawStreak, lastStudyDate }, todayKey),
    lastStudyDate,
    studiedDates: Array.isArray(data.studiedDates) ? data.studiedDates.slice(-30) : [],
    reminderEnabled:
      typeof data.reminderEnabled === 'boolean' ? data.reminderEnabled : true,
    reminderTime: typeof data.reminderTime === 'string' ? data.reminderTime : '19:00',
    testHistory,
    languages,
  };

  return { exists: true, state };
}

export async function saveOnboardingProfileToCloud(
  user: User,
  nextState: AppProgressState,
  prefs: BuiltOnboardingPreferences,
  docExists: boolean,
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userDocRef = doc(db, 'users', user.uid);
  const safeActiveId = sanitizeCourseId(nextState.activeLanguageId);
  const safeEmail = (user.email || `${user.uid}@google-user.local`).slice(0, 254);
  const safeFullName = (
    prefs.fullName?.trim() ||
    user.displayName?.trim() ||
    'FLUENTIX Learner'
  ).slice(0, 120);
  const safeDisplayName = safeFullName;
  const safeLearnerAge = Math.min(100, Math.max(5, Math.round(prefs.learnerAge || 20)));
  const safeCollegeCourse =
    prefs.collegeCourse && prefs.collegeCourse.trim().length >= 2
      ? prefs.collegeCourse.trim().slice(0, 100)
      : 'Independent Learner';
  const safeKnownLanguages = Array.isArray(prefs.knownLanguages)
    ? prefs.knownLanguages
        .filter((lang): lang is string => typeof lang === 'string' && lang.trim().length > 0)
        .map((lang) => lang.trim().slice(0, 50))
        .slice(0, 10)
    : [];
  const safePreferredLanguages = Array.isArray(prefs.preferredLanguages)
    ? prefs.preferredLanguages
        .filter((id): id is string => (ALLOWED_COURSE_IDS as readonly string[]).includes(id))
        .slice(0, 4)
    : [];
  const resolvedPreferredLanguages =
    safePreferredLanguages.length > 0 || Boolean(prefs.onboardingAnswers?.q2)
      ? safePreferredLanguages
      : [safeActiveId];
  const safeDailyGoalXp = sanitizeDailyGoalXp(prefs.dailyGoalXp);
  const safeReminderTime = sanitizeReminderTime(prefs.reminderTime);
  const safeTodayDate = sanitizeDateKey(nextState.todayDate, getLocalDateKey())!;
  const safeLastStudyDate = sanitizeDateKey(nextState.lastStudyDate);
  const safeStudiedDates = sanitizeStudiedDates(nextState.studiedDates);
  const safePlaybackSpeed = sanitizePlaybackSpeed(nextState.playbackSpeed);
  const safeExplanationLang = sanitizeExplanationLang(
    prefs.explanationLanguage,
    prefs.showTamilExplanations,
  );
  const safeTeacherCharacter: TeacherGender =
    prefs.teacherCharacter === 'female' ? 'female' : 'male';
  const safeTeacherAge = sanitizeTeacherAge(prefs.teacherAge);

  let alreadyExists = docExists;
  if (!alreadyExists) {
    try {
      const existingSnap = await getDoc(userDocRef);
      alreadyExists = existingSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }

  if (!alreadyExists) {
    const createPayload = {
      ...stripUndefinedDeep({
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        fullName: safeFullName,
        learnerAge: safeLearnerAge,
        germanLevel: sanitizeGermanLevel(prefs.germanLevel),
        collegeCourse: safeCollegeCourse,
        knownLanguages: safeKnownLanguages,
        preferredLanguages: resolvedPreferredLanguages,
        onboardingAnswers: prefs.onboardingAnswers ?? {},
        onboardingCompleted: true,
        activeLanguageId: safeActiveId,
        showTamilExplanations: prefs.showTamilExplanations,
        explanationLanguage: safeExplanationLang,
        teacherCharacter: safeTeacherCharacter,
        teacherAge: safeTeacherAge,
        ...(prefs.avatarId ? { avatarId: prefs.avatarId.slice(0, 50) } : {}),
        playbackSpeed: safePlaybackSpeed,
        speechRate: nextState.speechRate === 'slow' ? 'slow' : 'normal',
        totalXp: Math.max(0, Math.round(nextState.totalXp)),
        dailyGoalXp: safeDailyGoalXp,
        todayXp: Math.max(0, Math.round(nextState.todayXp)),
        todayDate: safeTodayDate,
        streakDays: Math.max(0, Math.round(nextState.streakDays)),
        ...(safeLastStudyDate ? { lastStudyDate: safeLastStudyDate } : {}),
        studiedDates: safeStudiedDates,
        reminderEnabled: Boolean(nextState.reminderEnabled),
        reminderTime: safeReminderTime,
      }),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userDocRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const updatePayload = {
    ...stripUndefinedDeep({
      displayName: safeDisplayName,
      fullName: safeFullName,
      learnerAge: safeLearnerAge,
      germanLevel: sanitizeGermanLevel(prefs.germanLevel),
      email: safeEmail,
      collegeCourse: safeCollegeCourse,
      knownLanguages: safeKnownLanguages,
      preferredLanguages: resolvedPreferredLanguages,
      onboardingAnswers: prefs.onboardingAnswers ?? {},
      onboardingCompleted: true,
      activeLanguageId: safeActiveId,
      showTamilExplanations: prefs.showTamilExplanations,
      explanationLanguage: safeExplanationLang,
      teacherCharacter: safeTeacherCharacter,
      teacherAge: safeTeacherAge,
      ...(prefs.avatarId ? { avatarId: prefs.avatarId.slice(0, 50) } : {}),
      playbackSpeed: safePlaybackSpeed,
      speechRate: nextState.speechRate === 'slow' ? 'slow' : 'normal',
      dailyGoalXp: safeDailyGoalXp,
      reminderEnabled: Boolean(nextState.reminderEnabled),
      reminderTime: safeReminderTime,
    }),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(userDocRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function ensureUserProfileToCloud(
  user: User,
  state: AppProgressState,
): Promise<void> {
  if (!state.hasSelectedCourses) return;
  const userPath = `users/${user.uid}`;
  const userDocRef = doc(db, 'users', user.uid);
  let existingSnap;
  try {
    existingSnap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
  if (existingSnap.exists()) return;

  const safeActiveId = sanitizeCourseId(state.activeLanguageId);
  const safeEmail = (user.email || `${user.uid}@google-user.local`).slice(0, 254);
  const safeFullName = (
    state.fullName?.trim() ||
    user.displayName?.trim() ||
    'FLUENTIX Learner'
  ).slice(0, 120);
  const safeCollegeCourse =
    state.collegeCourse && state.collegeCourse.trim().length >= 2
      ? state.collegeCourse.trim().slice(0, 100)
      : 'Independent Learner';
  const safeKnownLanguages = Array.isArray(state.knownLanguages)
    ? state.knownLanguages
        .filter((lang) => typeof lang === 'string' && lang.trim().length > 0)
        .map((lang) => lang.trim().slice(0, 50))
        .slice(0, 10)
    : [];
  const safePreferredLanguages = state.selectedLanguageIds
    .filter((id) => (ALLOWED_COURSE_IDS as readonly string[]).includes(id))
    .slice(0, 4);
  const hasQ2Answer = Boolean(state.onboardingAnswers?.q2);
  const resolvedPreferredLanguages =
    safePreferredLanguages.length > 0 || hasQ2Answer
      ? safePreferredLanguages
      : [safeActiveId];
  const safeLearnerAge =
    typeof state.learnerAge === 'number'
      ? Math.min(100, Math.max(5, Math.round(state.learnerAge)))
      : 20;
  const safeTodayDate = sanitizeDateKey(state.todayDate, getLocalDateKey())!;
  const safeLastStudyDate = sanitizeDateKey(state.lastStudyDate);
  const safeStudiedDates = sanitizeStudiedDates(state.studiedDates);
  const safeReminderTime = sanitizeReminderTime(state.reminderTime);

  const createPayload = {
    ...stripUndefinedDeep({
      uid: user.uid,
      email: safeEmail,
      displayName: safeFullName,
      fullName: safeFullName,
      learnerAge: safeLearnerAge,
      germanLevel: sanitizeGermanLevel(state.germanLevel),
      collegeCourse: safeCollegeCourse,
      knownLanguages: safeKnownLanguages,
      preferredLanguages: resolvedPreferredLanguages,
      onboardingAnswers: state.onboardingAnswers ?? {},
      onboardingCompleted: true,
      activeLanguageId: safeActiveId,
      showTamilExplanations: state.showTamilExplanations,
      explanationLanguage: sanitizeExplanationLang(
        state.explanationLanguage,
        state.showTamilExplanations,
      ),
      teacherCharacter: state.teacherCharacter === 'female' ? 'female' : 'male',
      teacherAge: sanitizeTeacherAge(state.teacherAge),
      ...(state.avatarId ? { avatarId: state.avatarId.slice(0, 50) } : {}),
      playbackSpeed: sanitizePlaybackSpeed(state.playbackSpeed),
      speechRate: state.speechRate === 'slow' ? 'slow' : 'normal',
      totalXp: Math.max(0, Math.round(state.totalXp)),
      dailyGoalXp: sanitizeDailyGoalXp(state.dailyGoalXp),
      todayXp: Math.max(0, Math.round(state.todayXp)),
      todayDate: safeTodayDate,
      streakDays: Math.max(0, Math.round(state.streakDays)),
      ...(safeLastStudyDate ? { lastStudyDate: safeLastStudyDate } : {}),
      studiedDates: safeStudiedDates,
      reminderEnabled: Boolean(state.reminderEnabled),
      reminderTime: safeReminderTime,
    }),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userDocRef, createPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }
}

export async function syncProgressSummaryToCloud(
  uid: string,
  state: AppProgressState,
  user?: User | null,
): Promise<void> {
  if (!state.hasSelectedCourses) return;
  const userPath = `users/${uid}`;
  const trimmedFullName = state.fullName?.trim();
  const safeTodayDate = sanitizeDateKey(state.todayDate, getLocalDateKey())!;
  const safeLastStudyDate = sanitizeDateKey(state.lastStudyDate);
  const safeStudiedDates = sanitizeStudiedDates(state.studiedDates);
  const safeReminderTime = sanitizeReminderTime(state.reminderTime);
  const payload = {
    ...stripUndefinedDeep({
      ...(trimmedFullName ? { fullName: trimmedFullName.slice(0, 120) } : {}),
      ...(typeof state.learnerAge === 'number'
        ? { learnerAge: Math.min(100, Math.max(5, Math.round(state.learnerAge))) }
        : {}),
      ...(state.germanLevel ? { germanLevel: sanitizeGermanLevel(state.germanLevel) } : {}),
      activeLanguageId: sanitizeCourseId(state.activeLanguageId),
      showTamilExplanations: state.showTamilExplanations,
      explanationLanguage: sanitizeExplanationLang(
        state.explanationLanguage,
        state.showTamilExplanations,
      ),
      teacherCharacter: state.teacherCharacter === 'female' ? 'female' : 'male',
      teacherAge: sanitizeTeacherAge(state.teacherAge),
      ...(state.avatarId ? { avatarId: state.avatarId.slice(0, 50) } : {}),
      playbackSpeed: sanitizePlaybackSpeed(state.playbackSpeed),
      speechRate: state.speechRate === 'slow' ? 'slow' : 'normal',
      totalXp: Math.max(0, Math.round(state.totalXp)),
      dailyGoalXp: sanitizeDailyGoalXp(state.dailyGoalXp),
      todayXp: Math.max(0, Math.round(state.todayXp)),
      todayDate: safeTodayDate,
      streakDays: Math.max(0, Math.round(state.streakDays)),
      ...(safeLastStudyDate ? { lastStudyDate: safeLastStudyDate } : {}),
      studiedDates: safeStudiedDates,
      reminderEnabled: Boolean(state.reminderEnabled),
      reminderTime: safeReminderTime,
    }),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    const errCode = (error as { code?: string })?.code ?? '';
    const errMsg = error instanceof Error ? error.message : String(error);
    if (
      user &&
      (errCode === 'not-found' ||
        errMsg.includes('not-found') ||
        errMsg.includes('No document to update'))
    ) {
      await ensureUserProfileToCloud(user, state);
      return;
    }
    if (user && (errCode === 'permission-denied' || errMsg.includes('insufficient permissions'))) {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (!snap.exists()) {
          await ensureUserProfileToCloud(user, state);
          return;
        }
      } catch {
        // Fall through and report original update error
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncCourseProgressToCloud(
  uid: string,
  languageId: string,
  progress: LanguageProgress,
): Promise<void> {
  const safeLanguageId = sanitizeCourseId(languageId);
  const docPath = `users/${uid}/courseProgress/${safeLanguageId}`;
  const payload = {
    ...stripUndefinedDeep({
      uid,
      languageId: safeLanguageId,
      lessons: progress.lessons,
      flashcards: progress.flashcards,
    }),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'courseProgress', safeLanguageId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function saveTestHistoryAttempt(
  uid: string,
  attempt: TestHistoryRecord,
): Promise<void> {
  if (!isRegisteredLearnerUid(uid)) return;
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const docPath = `users/${uid}/testHistory/${safeId}`;
  const payload = {
    ...stripUndefinedDeep({
      uid,
      languageId: sanitizeCourseId(attempt.languageId),
      lessonId: attempt.lessonId.slice(0, 80),
      lessonTitle: attempt.lessonTitle.slice(0, 150),
      scoreMarks: Math.max(0, Math.round(attempt.scoreMarks)),
      totalMarks: Math.max(1, Math.round(attempt.totalMarks)),
      scorePercent: Math.min(100, Math.max(0, Math.round(attempt.scorePercent))),
      passed: Boolean(attempt.passed),
      submittedAt: attempt.submittedAt.slice(0, 40),
    }),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'testHistory', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function syncLeaderboardEntry(
  user: User,
  state: AppProgressState,
): Promise<void> {
  if (!state.hasSelectedCourses || !isRegisteredLearnerUid(user.uid)) return;
  const docPath = `leaderboard/${user.uid}`;
  const safeDisplayName = (
    state.fullName ||
    user.displayName ||
    'FLUENTIX Learner'
  ).slice(0, 120);
  const safePhotoUrl = sanitizeSafeHttpsUrl(user.photoURL) ?? '';
  const safeCollegeCourse = (state.collegeCourse || 'College Student').slice(0, 100);
  const safeLanguageId = sanitizeCourseId(state.activeLanguageId);

  const payload = {
    ...stripUndefinedDeep({
      uid: user.uid,
      displayName: safeDisplayName,
      photoUrl: safePhotoUrl,
      collegeCourse: safeCollegeCourse,
      activeLanguageId: safeLanguageId,
      totalXp: Math.max(0, Math.round(state.totalXp)),
      streakDays: Math.max(0, Math.round(state.streakDays)),
      completedLessonsCount: countCompletedLessonsAcrossState(state),
      mascotAvatar: getAvatarMeta(
        state.avatarId,
        state.teacherCharacter,
        state.teacherAge ?? 25,
      ).portraitVariant,
    }),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'leaderboard', user.uid), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchLeaderboard(maxLimit = 50): Promise<LeaderboardEntry[]> {
  if (!auth?.currentUser) {
    return [];
  }
  const collectionPath = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('totalXp', 'desc'),
      limit(maxLimit),
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const entryUid = typeof data.uid === 'string' && data.uid ? data.uid : d.id;
      if (!isRegisteredLearnerUid(entryUid)) {
        return;
      }
      entries.push({
        uid: entryUid,
        displayName: data.displayName || 'Learner',
        photoUrl: sanitizeSafeHttpsUrl(data.photoUrl),
        collegeCourse: data.collegeCourse || 'College Student',
        activeLanguageId: sanitizeCourseId(data.activeLanguageId),
        totalXp: typeof data.totalXp === 'number' ? data.totalXp : 0,
        streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
        completedLessonsCount:
          typeof data.completedLessonsCount === 'number' ? data.completedLessonsCount : 0,
        mascotAvatar: data.mascotAvatar || 'male_teacher',
        updatedAt: data.updatedAt,
      });
    });
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}
