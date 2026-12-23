import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import {
  QuestionItem,
  UserAnswerRecord,
  EducationLevel,
  ExamSetCategory,
  DifficultyLevel,
  DbExamAttemptRecord,
  DbAttemptAnswerRecord,
  SavedSimulationSession
} from './types';
import { EXAM_SETS, SUBCATS } from './constants';
import { ALL_QUESTIONS, COMBINED_QUESTION_POOL, SUBCAT_TO_GPA } from './questionBankService';
import { PAST_EXAM_2565_SET, PAST_EXAM_2565_QUESTIONS } from './pastExam2565';

const LOCAL_ATTEMPTS_KEY = 'kpor_local_exam_attempts_v1';
const LOCAL_ANSWERS_KEY = 'kpor_local_attempt_answers_v1';
const LOCAL_SAVED_SIM_KEY = 'kpor_saved_sim_session_v1';
const LOCAL_SAVED_ARCHIVE_KEY = 'kpor_saved_archive_session_v1';
const LOCAL_SAVED_CATEGORY_KEY = 'kpor_saved_category_session_v1';
export const SAVED_SIM_SESSION_ID = 'simulation_active';
export const SAVED_ARCHIVE_SESSION_ID = 'archive_active';
export const SAVED_CATEGORY_SESSION_ID = 'category_active';

export const EDUCATION_LEVELS: EducationLevel[] = [
  'ปวช.',
  'ปวส.',
  'ปริญญาตรี',
  'ปริญญาโท',
  'ปริญญาเอก',
  'อื่นๆ'
];

export interface UserProfileData {
  id: string;
  display_name: string;
  email: string;
  education_level?: EducationLevel;
  total_attempts: number;
  best_score: number;
  total_exp: number;
  role: 'admin' | 'user';
}

export interface AttemptRow {
  id?: string;
  user_id: string;
  set_id?: string;
  mode: string;
  score: number;
  total_score?: number;
  total_questions: number;
  score_percentage?: number;
  is_passed?: boolean;
  exp_gained: number;
  start_time?: string;
  finished_at: string;
  duration_seconds: number;
  instant_reveal: boolean;
  question_ids: string[];
  user_answers: number[];
  flagged_question_ids?: string[];
  answers?: {
    qid: string;
    subCat?: string;
    selectedOption: number;
    isCorrect: boolean;
    flagged?: boolean;
    answeredAt: string;
  }[];
}

export interface TopicStat {
  name: string;
  subCat?: string;
  acc: number;
  total: number;
  correct: number;
}

function isPermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string })?.code;
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = (raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function mapSetIdToCategory(setId: string): ExamSetCategory {
  if (setId === 'SIM002' || setId === 'START_PART2') return 'ENGLISH';
  if (setId === 'SIM003' || setId === 'START_PART3') return 'LAW_CIVIL';
  if (setId === 'SIM001' || setId === 'SIM_THAI' || setId === 'START_PART1') return 'MATH_THAI';
  if (setId.startsWith('cat_')) return 'CATEGORY';
  if (setId.startsWith('workshop')) return 'CUSTOM';
  return 'ALL';
}

function mapDifficulty(diff?: string): DifficultyLevel {
  const d = (diff || '').toUpperCase();
  if (d === 'EASY') return 'EASY';
  if (d === 'HARD') return 'HARD';
  return 'MEDIUM';
}

function createUuidLikeId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return sanitizeId(`${prefix}_${ts}_${rand}`, `${prefix}_${ts}`);
}

const REQUIRED_USER_KEYS = [
  'userName',
  'email',
  'createdAt',
  'total_attempts',
  'best_score',
  'total_exp',
  'role'
] as const;

const ALLOWED_USER_KEYS = new Set<string>([
  'userName',
  'email',
  'educationLevel',
  'createdAt',
  'last_attempt_at',
  'total_attempts',
  'best_score',
  'total_exp',
  'role'
]);

function isFirestoreTimestamp(val: unknown): boolean {
  return Boolean(
    val &&
      typeof val === 'object' &&
      typeof (val as { toMillis?: unknown }).toMillis === 'function'
  );
}

function isValidEmailStr(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    val.length > 0 &&
    val.length <= 200 &&
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val)
  );
}

function isCanonicalUserDoc(data: Record<string, unknown>): boolean {
  if (!data || typeof data !== 'object') return false;
  for (const k of REQUIRED_USER_KEYS) {
    if (!(k in data)) return false;
  }
  for (const k of Object.keys(data)) {
    if (!ALLOWED_USER_KEYS.has(k)) return false;
  }
  if (typeof data.userName !== 'string' || data.userName.length < 1 || data.userName.length > 100) {
    return false;
  }
  if (!isValidEmailStr(data.email)) return false;
  if (
    'educationLevel' in data &&
    (typeof data.educationLevel !== 'string' ||
      !EDUCATION_LEVELS.includes(data.educationLevel as EducationLevel))
  ) {
    return false;
  }
  if (!isFirestoreTimestamp(data.createdAt)) return false;
  if ('last_attempt_at' in data && !isFirestoreTimestamp(data.last_attempt_at)) {
    return false;
  }
  if (
    typeof data.total_attempts !== 'number' ||
    !Number.isFinite(data.total_attempts) ||
    data.total_attempts < 0 ||
    data.total_attempts > 1000000
  ) {
    return false;
  }
  if (
    typeof data.best_score !== 'number' ||
    !Number.isFinite(data.best_score) ||
    data.best_score < 0 ||
    data.best_score > 10000
  ) {
    return false;
  }
  if (
    typeof data.total_exp !== 'number' ||
    !Number.isFinite(data.total_exp) ||
    data.total_exp < 0 ||
    data.total_exp > 100000000
  ) {
    return false;
  }
  if (data.role !== 'user' && data.role !== 'admin') return false;
  return true;
}

export async function ensureUserProfileDoc(
  userId: string,
  options?: {
    preferredName?: string;
    educationLevel?: EducationLevel | '';
    attemptStats?: {
      score: number;
      expGained: number;
    };
  }
): Promise<void> {
  if (!userId) return;
  const userDocRef = doc(db, 'users', userId);
  const snap = await getDoc(userDocRef);

  const authUser = auth.currentUser;
  const fallbackName =
    (
      options?.preferredName ||
      authUser?.displayName ||
      authUser?.email?.split('@')[0] ||
      'User'
    )
      .trim()
      .slice(0, 100) || 'User';
  const authEmail = isValidEmailStr(authUser?.email?.trim())
    ? authUser!.email!.trim().slice(0, 200)
    : 'user@example.com';
  const isVerifiedAdmin =
    authUser?.email === 'kunklangdon@gmail.com' && authUser?.emailVerified === true;

  if (!snap.exists()) {
    const newEdu =
      options?.educationLevel && EDUCATION_LEVELS.includes(options.educationLevel)
        ? options.educationLevel
        : undefined;
    const stats = options?.attemptStats;
    await setDoc(userDocRef, {
      userName: fallbackName,
      email: authEmail,
      ...(newEdu ? { educationLevel: newEdu } : {}),
      createdAt: serverTimestamp(),
      ...(stats ? { last_attempt_at: serverTimestamp() } : {}),
      total_attempts: stats ? 1 : 0,
      best_score: stats ? Math.min(10000, Math.max(0, stats.score)) : 0,
      total_exp: stats ? Math.min(100000000, Math.max(0, stats.expGained)) : 0,
      role: isVerifiedAdmin ? 'admin' : 'user'
    });
    return;
  }

  const cur = snap.data() as Record<string, unknown>;
  const stats = options?.attemptStats;
  const newEdu =
    options?.educationLevel && EDUCATION_LEVELS.includes(options.educationLevel)
      ? options.educationLevel
      : undefined;

  if (isCanonicalUserDoc(cur)) {
    const updates: Record<string, unknown> = {};
    if (options?.preferredName && options.preferredName.trim()) {
      const nextName = options.preferredName.trim().slice(0, 100);
      if (nextName && nextName !== cur.userName) {
        updates.userName = nextName;
      }
    }
    if (newEdu && newEdu !== cur.educationLevel) {
      updates.educationLevel = newEdu;
    }
    if (stats) {
      updates.total_attempts = Math.min(
        1000000,
        Math.max(0, (Number(cur.total_attempts) || 0) + 1)
      );
      updates.best_score = Math.min(
        10000,
        Math.max(0, Number(cur.best_score) || 0, stats.score)
      );
      updates.total_exp = Math.min(
        100000000,
        Math.max(0, (Number(cur.total_exp) || 0) + stats.expGained)
      );
      updates.last_attempt_at = serverTimestamp();
    }
    if (Object.keys(updates).length > 0) {
      await updateDoc(userDocRef, updates);
    }
    return;
  }

  // Repair/normalize legacy or incomplete user document to canonical User blueprint
  const rawName =
    typeof cur.userName === 'string' && cur.userName.trim()
      ? cur.userName
      : typeof cur.display_name === 'string' && cur.display_name.trim()
        ? cur.display_name
        : typeof cur.name === 'string' && cur.name.trim()
          ? cur.name
          : fallbackName;
  const safeName = rawName.trim().slice(0, 100) || 'User';
  const safeEmail = isValidEmailStr(typeof cur.email === 'string' ? cur.email.trim() : '')
    ? (cur.email as string).trim().slice(0, 200)
    : authEmail;

  const existingEduCandidate =
    typeof cur.educationLevel === 'string'
      ? cur.educationLevel
      : typeof cur.education_level === 'string'
        ? cur.education_level
        : undefined;
  const resolvedEdu =
    newEdu ||
    (existingEduCandidate && EDUCATION_LEVELS.includes(existingEduCandidate as EducationLevel)
      ? (existingEduCandidate as EducationLevel)
      : undefined);

  const baseAttempts = Math.min(1000000, Math.max(0, Number(cur.total_attempts) || 0));
  const baseBest = Math.min(10000, Math.max(0, Number(cur.best_score) || 0));
  const baseExp = Math.min(100000000, Math.max(0, Number(cur.total_exp) || 0));
  const preservedRole =
    cur.role === 'admin' || cur.role === 'user'
      ? cur.role
      : isVerifiedAdmin
        ? 'admin'
        : 'user';

  await setDoc(userDocRef, {
    userName: safeName,
    email: safeEmail,
    ...(resolvedEdu ? { educationLevel: resolvedEdu } : {}),
    createdAt: isFirestoreTimestamp(cur.createdAt) ? cur.createdAt : serverTimestamp(),
    ...(stats
      ? { last_attempt_at: serverTimestamp() }
      : isFirestoreTimestamp(cur.last_attempt_at)
        ? { last_attempt_at: cur.last_attempt_at }
        : {}),
    total_attempts: stats ? Math.min(1000000, baseAttempts + 1) : baseAttempts,
    best_score: stats ? Math.min(10000, Math.max(baseBest, stats.score)) : baseBest,
    total_exp: stats ? Math.min(100000000, baseExp + stats.expGained) : baseExp,
    role: preservedRole
  });
}

/**
 * Update the current user's education level in Users table
 */
export async function updateUserEducationLevel(userId: string, educationLevel: EducationLevel): Promise<boolean> {
  if (!userId) return false;
  const userPath = `users/${userId}`;
  try {
    await ensureUserProfileDoc(userId, { educationLevel });
    return true;
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
    console.warn('Update educationLevel notice:', err);
    return false;
  }
}

/**
 * Save completed exam atomically to the normalized 6-table Firestore schema:
 *  - /examAttempts/{attemptId}              (ExamAttempts header)
 *  - /examAttempts/{attemptId}/answers/{r}  (AttemptAnswers per-question rows)
 *  - /users/{userId}                        (Users summary stats update)
 * Plus local backup for offline resilience.
 */
export async function saveExamAttempt({
  userId,
  setId,
  mode,
  passPct = 60,
  isPassedOverride,
  startTimeIso,
  questions,
  answers,
  flaggedIds,
  elapsedSec,
  isPractice
}: {
  userId?: string | null;
  setId?: string | null;
  mode: string;
  passPct?: number;
  isPassedOverride?: boolean;
  startTimeIso?: string;
  questions: QuestionItem[];
  answers: Record<string, UserAnswerRecord>;
  flaggedIds?: Set<string>;
  elapsedSec: number;
  isPractice: boolean;
}) {
  if (!userId || questions.length === 0) return;

  const boundedQuestions = questions.slice(0, 200);
  const safeSetId = sanitizeId(setId || mode || 'GPA3001', 'GPA3001');
  const safeMode = (mode || 'simulation').trim().slice(0, 50) || 'simulation';
  const safeDuration = Math.min(86400, Math.max(0, Math.round(elapsedSec || 0)));
  const submitTime = new Date().toISOString().slice(0, 64);
  const startTime = (
    startTimeIso || new Date(Date.now() - safeDuration * 1000).toISOString()
  ).slice(0, 64);
  const attemptId = createUuidLikeId('att');

  const questionIds = boundedQuestions.map(q => String(q.id).slice(0, 128));
  const userAnswers = boundedQuestions.map(q => {
    const a = answers[q.id];
    const raw = a && a.sel !== null && a.sel !== undefined ? Number(a.sel) : -1;
    return Number.isFinite(raw) ? Math.min(9, Math.max(-1, Math.round(raw))) : -1;
  });

  const answerRows = boundedQuestions.map((q, i) => {
    const a = answers[q.id];
    const raw = a && a.sel !== null && a.sel !== undefined ? Number(a.sel) : -1;
    const selectedOption = Number.isFinite(raw) ? Math.min(9, Math.max(-1, Math.round(raw))) : -1;
    const isCorrect = selectedOption >= 0 && selectedOption === q.correct;
    const responseId = sanitizeId(`r_${i + 1}`, `r_${i + 1}`);
    return {
      responseId,
      qid: String(q.id).slice(0, 128),
      subCat: (q.subCat || '').slice(0, 32),
      selectedOption,
      isCorrect,
      flagged: Boolean(flaggedIds?.has?.(q.id)),
      answeredAt: (a?.answeredAt || submitTime).slice(0, 64)
    };
  });

  const correctCount = answerRows.reduce((n, r) => n + (r.isCorrect ? 1 : 0), 0);
  const totalQuestions = boundedQuestions.length;
  const totalScore = totalQuestions;
  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;
  const isPassed = typeof isPassedOverride === 'boolean' ? isPassedOverride : scorePercentage >= passPct;
  const expGained = Math.min(100000, Math.max(0, correctCount * 10));
  const flaggedList = boundedQuestions
    .filter(q => flaggedIds?.has?.(q.id))
    .map(q => String(q.id).slice(0, 128))
    .slice(0, 200);

  const localAttemptRow: AttemptRow = {
    id: attemptId,
    user_id: userId,
    set_id: safeSetId,
    mode: safeMode,
    score: correctCount,
    total_score: totalScore,
    total_questions: totalQuestions,
    score_percentage: scorePercentage,
    is_passed: isPassed,
    exp_gained: expGained,
    start_time: startTime,
    finished_at: submitTime,
    duration_seconds: safeDuration,
    instant_reveal: Boolean(isPractice),
    question_ids: questionIds,
    user_answers: userAnswers,
    flagged_question_ids: flaggedList,
    answers: answerRows.map(r => ({
      qid: r.qid,
      subCat: r.subCat,
      selectedOption: r.selectedOption,
      isCorrect: r.isCorrect,
      flagged: r.flagged,
      answeredAt: r.answeredAt
    }))
  };

  // 1. Local backup (keeps offline history & per-question analytics intact)
  try {
    const localStr = localStorage.getItem(`${LOCAL_ATTEMPTS_KEY}_${userId}`);
    const localList: AttemptRow[] = localStr ? JSON.parse(localStr) : [];
    localList.unshift(localAttemptRow);
    localStorage.setItem(`${LOCAL_ATTEMPTS_KEY}_${userId}`, JSON.stringify(localList.slice(0, 50)));

    const ansStr = localStorage.getItem(`${LOCAL_ANSWERS_KEY}_${userId}`);
    const ansMap: Record<string, typeof localAttemptRow.answers> = ansStr ? JSON.parse(ansStr) : {};
    ansMap[attemptId] = localAttemptRow.answers;
    localStorage.setItem(`${LOCAL_ANSWERS_KEY}_${userId}`, JSON.stringify(ansMap));
  } catch (e) {
    console.warn('Local attempt save notice:', e);
  }

  // 2. Ensure canonical User profile exists BEFORE batch (required by ExamAttempts Master Gate)
  const userDocPath = `users/${userId}`;
  const userDocRef = doc(db, 'users', userId);
  let curAttempts = 0;
  let curBest = 0;
  let curExp = 0;
  try {
    await ensureUserProfileDoc(userId);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists()) {
      const ud = userSnap.data();
      curAttempts = Math.max(0, Number(ud.total_attempts) || 0);
      curBest = Math.max(0, Number(ud.best_score) || 0);
      curExp = Math.max(0, Number(ud.total_exp) || 0);
    }
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.WRITE, userDocPath);
    }
    console.warn('Firestore user profile ensure notice:', err);
  }

  // 3. Atomic batch write: ExamAttempts header + AttemptAnswers subcollection + Users summary stats
  const attemptPath = `examAttempts/${attemptId}`;
  try {
    const batch = writeBatch(db);
    const attemptRef = doc(db, 'examAttempts', attemptId);
    const attemptPayload: DbExamAttemptRecord = {
      attemptId,
      userId,
      setId: safeSetId,
      mode: safeMode,
      startTime,
      submitTime,
      durationSeconds: safeDuration,
      score: correctCount,
      totalScore,
      totalQuestions,
      scorePercentage,
      isPassed,
      expGained,
      instantReveal: Boolean(isPractice),
      createdAt: serverTimestamp()
    };
    batch.set(attemptRef, attemptPayload);

    answerRows.forEach(r => {
      const ansRef = doc(db, 'examAttempts', attemptId, 'answers', r.responseId);
      const ansPayload: DbAttemptAnswerRecord = {
        responseId: r.responseId,
        attemptId,
        userId,
        qid: r.qid,
        ...(r.subCat ? { subCat: r.subCat } : {}),
        selectedOption: r.selectedOption,
        isCorrect: r.isCorrect,
        flagged: r.flagged,
        answeredAt: r.answeredAt,
        createdAt: serverTimestamp()
      };
      batch.set(ansRef, ansPayload);
    });

    batch.update(userDocRef, {
      total_attempts: Math.min(1000000, curAttempts + 1),
      best_score: Math.min(10000, Math.max(curBest, correctCount)),
      total_exp: Math.min(100000000, curExp + expGained),
      last_attempt_at: serverTimestamp()
    });

    await batch.commit();
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.CREATE, attemptPath);
    }
    console.warn('Firestore normalized examAttempt save error:', err);
  }
}

export async function getUserProfile(userId: string, defaultEmail?: string | null): Promise<UserProfileData> {
  const isVerifiedAdminEmail =
    auth.currentUser?.uid === userId &&
    auth.currentUser?.email === 'kunklangdon@gmail.com' &&
    auth.currentUser?.emailVerified === true;
  let profile: UserProfileData = {
    id: userId,
    display_name: auth.currentUser?.displayName || defaultEmail?.split('@')[0] || 'ผู้ใช้งาน',
    email: defaultEmail || '',
    total_attempts: 0,
    best_score: 0,
    total_exp: 0,
    role: isVerifiedAdminEmail ? 'admin' : 'user'
  };

  const userPath = `users/${userId}`;
  try {
    const uRef = doc(db, 'users', userId);
    const snap = await getDoc(uRef);
    let hasAdminDoc = false;
    if (!isVerifiedAdminEmail && auth.currentUser?.uid === userId) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', userId));
        hasAdminDoc = adminSnap.exists();
      } catch {
        hasAdminDoc = false;
      }
    }
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        id: userId,
        display_name: d.userName || auth.currentUser?.displayName || defaultEmail?.split('@')[0] || 'ผู้ใช้งาน',
        email: d.email || defaultEmail || '',
        education_level: d.educationLevel as EducationLevel | undefined,
        total_attempts: d.total_attempts || 0,
        best_score: d.best_score || 0,
        total_exp: d.total_exp || 0,
        role: d.role === 'admin' || isVerifiedAdminEmail || hasAdminDoc ? 'admin' : 'user'
      };
    } else if (hasAdminDoc) {
      profile.role = 'admin';
    }
  } catch (e) {
    if (isPermissionError(e)) {
      handleFirestoreError(e, OperationType.GET, userPath);
    }
    console.warn('Profile fetch notice:', e);
  }

  return profile;
}

/**
 * Fetch normalized ExamAttempts (bounded to 50), falling back to legacy /attempts and localStorage.
 */
export async function getUserAttempts(userId: string): Promise<AttemptRow[]> {
  const attempts: AttemptRow[] = [];
  const seenIds = new Set<string>();

  // 1. Normalized Table 5: /examAttempts
  try {
    const q = query(
      collection(db, 'examAttempts'),
      where('userId', '==', userId),
      limit(50)
    );
    const snapshot = await getDocs(q);
    snapshot.docs.forEach(docSnap => {
      const d = docSnap.data() as DbExamAttemptRecord;
      seenIds.add(docSnap.id);
      attempts.push({
        id: docSnap.id,
        user_id: d.userId,
        set_id: d.setId,
        mode: d.mode,
        score: d.score,
        total_score: d.totalScore,
        total_questions: d.totalQuestions,
        score_percentage: d.scorePercentage,
        is_passed: d.isPassed,
        exp_gained: d.expGained,
        start_time: d.startTime,
        finished_at: d.submitTime,
        duration_seconds: d.durationSeconds,
        instant_reveal: d.instantReveal,
        question_ids: [],
        user_answers: []
      });
    });
  } catch (e) {
    if (isPermissionError(e)) {
      handleFirestoreError(e, OperationType.LIST, 'examAttempts');
    }
    console.warn('Firestore examAttempts query failed:', e);
  }

  // 2. Legacy fallback: /attempts (only if normalized list is empty)
  if (attempts.length === 0) {
    try {
      const legacyQ = query(
        collection(db, 'attempts'),
        where('user_id', '==', userId),
        limit(50)
      );
      const legacySnap = await getDocs(legacyQ);
      legacySnap.docs.forEach(docSnap => {
        if (seenIds.has(docSnap.id)) return;
        const d = docSnap.data() as AttemptRow;
        const pct = d.total_questions > 0 ? Math.round((d.score / d.total_questions) * 1000) / 10 : 0;
        attempts.push({
          ...d,
          id: docSnap.id,
          total_score: d.total_questions,
          score_percentage: pct,
          is_passed: pct >= 60
        });
      });
    } catch (e) {
      if (isPermissionError(e)) {
        handleFirestoreError(e, OperationType.LIST, 'attempts');
      }
      console.warn('Legacy attempts query notice:', e);
    }
  }

  // 3. LocalStorage fallback
  if (attempts.length === 0) {
    try {
      const localStr = localStorage.getItem(`${LOCAL_ATTEMPTS_KEY}_${userId}`);
      if (localStr) {
        return JSON.parse(localStr);
      }
    } catch (e) {
      console.warn('Local attempts read error:', e);
    }
  }

  attempts.sort((a, b) => (b.finished_at || '').localeCompare(a.finished_at || ''));
  return attempts;
}

/**
 * Fetch normalized Table 6: AttemptAnswers for a specific attempt
 */
export async function getAttemptAnswers(userId: string, attemptId: string): Promise<DbAttemptAnswerRecord[]> {
  if (!userId || !attemptId) return [];
  const path = `examAttempts/${attemptId}/answers`;
  try {
    const q = query(
      collection(db, 'examAttempts', attemptId, 'answers'),
      where('userId', '==', userId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as DbAttemptAnswerRecord);
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
    try {
      const ansStr = localStorage.getItem(`${LOCAL_ANSWERS_KEY}_${userId}`);
      if (ansStr) {
        const parsed = JSON.parse(ansStr) as Record<string, any[]>;
        if (parsed[attemptId]) {
          return parsed[attemptId].map((r, i) => ({
            responseId: `r_${i + 1}`,
            attemptId,
            userId,
            qid: r.qid,
            subCat: r.subCat,
            selectedOption: r.selectedOption,
            isCorrect: r.isCorrect,
            flagged: r.flagged,
            answeredAt: r.answeredAt
          }));
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    return [];
  }
}

/**
 * Compute real per-subcategory weakness stats from normalized AttemptAnswers
 * across the user's most recent attempts (bounded to latest 5 attempts to protect read quota).
 */
export async function computeWeaknessStats(userId: string, attempts: AttemptRow[]): Promise<TopicStat[]> {
  const counts: Record<string, { total: number; correct: number }> = {};

  const addAnswer = (subCat: string | undefined, isCorrect: boolean) => {
    const key = subCat || 'OTHER';
    if (!counts[key]) counts[key] = { total: 0, correct: 0 };
    counts[key].total += 1;
    if (isCorrect) counts[key].correct += 1;
  };

  const recent = attempts.slice(0, 5);
  for (const att of recent) {
    if (att.answers && att.answers.length > 0) {
      att.answers.forEach(a => addAnswer(a.subCat, a.isCorrect));
    } else if (att.id && userId) {
      const rows = await getAttemptAnswers(userId, att.id);
      rows.forEach(r => addAnswer(r.subCat, r.isCorrect));
    }
  }

  const labelMap = new Map<string, string>();
  SUBCATS.forEach(s => {
    labelMap.set(s.id, `${s.icon} ${s.name}`);
  });
  labelMap.set('SC_T2', '📄 บทความภาษาไทย');
  labelMap.set('GPA_MATH', '🧮 วิชาความสามารถในการคิดวิเคราะห์');
  labelMap.set('GPA_THAI', '📝 วิชาภาษาไทย');
  labelMap.set('GPA_ENG', '🇬🇧 วิชาภาษาอังกฤษ');
  labelMap.set('GPA_LAW', '⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี');
  labelMap.set('OTHER', '📌 หมวดอื่นๆ');

  const stats: TopicStat[] = Object.entries(counts)
    .filter(([, v]) => v.total > 0)
    .map(([subCat, v]) => ({
      subCat,
      name: labelMap.get(subCat) || subCat,
      total: v.total,
      correct: v.correct,
      acc: Math.round((v.correct / v.total) * 100)
    }))
    .sort((a, b) => a.acc - b.acc);

  return stats;
}

/**
 * Manual Admin Action: Seed/sync the normalized ExamSets, QuestionGroups, and Questions
 * tables from the local curated bank and official past exam into Firestore.
 * Preserves existing createdAt timestamps on re-sync so updates satisfy firestore.rules.
 */
export async function syncCatalogToFirestore(): Promise<{
  examSets: number;
  questionGroups: number;
  questions: number;
}> {
  let setCount = 0;
  let groupCount = 0;
  let questionCount = 0;

  const commitChunkedOps = async (
    ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
    errPath: string
  ) => {
    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK_SIZE).forEach(fn => fn(batch));
      try {
        await batch.commit();
      } catch (err) {
        if (isPermissionError(err)) {
          handleFirestoreError(err, OperationType.WRITE, errPath);
        }
        throw err;
      }
    }
  };

  // 1. Seed/Update ExamSets (Table 2) — all official OCSC sets, subject sets, custom workshop & category sets
  const catalogSets = [
    ...EXAM_SETS.map(s => ({
      setId: sanitizeId(s.id, s.id),
      title: s.name.slice(0, 200),
      category: mapSetIdToCategory(sanitizeId(s.id, s.id)),
      timeLimitMinutes: s.time ?? 180,
      passScore: Math.min(100, Math.max(0, parseInt(s.pct, 10) || 60)),
      description: `ชุดข้อสอบมาตรฐาน ก.พ. จำนวน ${s.q} ข้อ เกณฑ์ผ่าน ${s.pct}`,
      totalQuestions: s.q
    })),
    {
      setId: sanitizeId(PAST_EXAM_2565_SET.id, PAST_EXAM_2565_SET.id),
      title: PAST_EXAM_2565_SET.name.slice(0, 200),
      category: 'ALL' as ExamSetCategory,
      timeLimitMinutes: PAST_EXAM_2565_SET.time ?? 180,
      passScore: 60,
      description: 'ข้อสอบจริง ก.พ. ภาค ก. ระดับ 3 (29 พ.ค. 2565 Paper เช้า) ครบ 3 ส่วน 100 ข้อ',
      totalQuestions: PAST_EXAM_2565_SET.q
    },
    {
      setId: 'GPA3001',
      title: 'แบบทดสอบเสมือนจริง ก.พ. ภาค ก (100 ข้อ)',
      category: 'ALL' as ExamSetCategory,
      timeLimitMinutes: 180,
      passScore: 60,
      description: 'ชุดข้อสอบมาตรฐาน ก.พ. ภาค ก. ระดับ 3 ครบทั้ง 3 ส่วน 100 ข้อ',
      totalQuestions: 100
    },
    {
      setId: 'SIM001',
      title: 'วิชาความสามารถในการคิดวิเคราะห์ (25 ข้อ)',
      category: 'MATH_THAI' as ExamSetCategory,
      timeLimitMinutes: 55,
      passScore: 60,
      description: 'อนุกรม, คณิตศาสตร์ทั่วไป, โอเปอเรต, ตาราง, อุปมาอุปไมย, เงื่อนไขสัญลักษณ์ และเงื่อนไขภาษา',
      totalQuestions: 25
    },
    {
      setId: 'SIM_THAI',
      title: 'วิชาภาษาไทย (25 ข้อ)',
      category: 'MATH_THAI' as ExamSetCategory,
      timeLimitMinutes: 50,
      passScore: 60,
      description: 'ประโยคสนทนาภาษาไทย, เรียงประโยค, บทความสั้นภาษาไทย และบทความยาวภาษาไทย',
      totalQuestions: 25
    },
    {
      setId: 'SIM002',
      title: 'วิชาภาษาอังกฤษ (25 ข้อ)',
      category: 'ENGLISH' as ExamSetCategory,
      timeLimitMinutes: 50,
      passScore: 50,
      description: 'ประโยคสนทนาภาษาอังกฤษ, คำศัพท์และสำนวน, โครงสร้างประโยค และอ่านจับใจความภาษาอังกฤษ',
      totalQuestions: 25
    },
    {
      setId: 'SIM003',
      title: 'วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี (25 ข้อ)',
      category: 'LAW_CIVIL' as ExamSetCategory,
      timeLimitMinutes: 50,
      passScore: 60,
      description: 'พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน, พ.ร.ฎ.บริหารบ้านเมืองที่ดี, พ.ร.บ.วิธีปฏิบัติราชการทางปกครอง, พ.ร.บ.ความรับผิดทางละเมิดฯ, พ.ร.บ.มาตรฐานทางจริยธรรม และประมวลกฎหมายอาญา มาตรา 157',
      totalQuestions: 25
    },
    {
      setId: 'workshop_custom',
      title: 'แบบฝึกหัดกำหนดเอง (Workshop)',
      category: 'CUSTOM' as ExamSetCategory,
      timeLimitMinutes: 60,
      passScore: 60,
      description: 'ชุดแบบฝึกหัดแบบเลือกหมวดและกำหนดจำนวนข้อด้วยตนเอง',
      totalQuestions: 20
    },
    {
      setId: 'cat_ALL',
      title: 'ฝึกตามหมวดวิชา (รวมทุกหมวด)',
      category: 'CATEGORY' as ExamSetCategory,
      timeLimitMinutes: 30,
      passScore: 60,
      description: 'ฝึกสุ่มข้อสอบจากทุกหมวดวิชาในคลัง',
      totalQuestions: 20
    },
    ...SUBCATS.map(sc => {
      const catQCount = COMBINED_QUESTION_POOL.filter(q => q.subCat === sc.id).length;
      return {
        setId: sanitizeId(`cat_${sc.id}`, `cat_${sc.id}`),
        title: `ฝึกตามหมวด ${sc.name}`.slice(0, 200),
        category: 'CATEGORY' as ExamSetCategory,
        timeLimitMinutes: 30,
        passScore: 60,
        description: `${sc.g} — หมวด${sc.name} (คลัง ${catQCount} ข้อ)`,
        totalQuestions: Math.min(1000, catQCount)
      };
    })
  ];

  const existingSetCreatedAt = new Map<string, unknown>();
  try {
    const existingSetsSnap = await getDocs(query(collection(db, 'examSets'), limit(100)));
    existingSetsSnap.docs.forEach(d => {
      const data = d.data();
      if (isFirestoreTimestamp(data.createdAt)) {
        existingSetCreatedAt.set(d.id, data.createdAt);
      }
    });
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'examSets');
    }
  }

  const setOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  for (const s of catalogSets) {
    const setRef = doc(db, 'examSets', s.setId);
    const preservedCreatedAt = existingSetCreatedAt.get(s.setId);
    setOps.push(batch => {
      batch.set(setRef, {
        setId: s.setId,
        title: s.title,
        category: s.category,
        timeLimitMinutes: s.timeLimitMinutes,
        passScore: s.passScore,
        status: 'ACTIVE',
        description: s.description.slice(0, 1000),
        totalQuestions: s.totalQuestions,
        createdAt: preservedCreatedAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    setCount += 1;
  }
  await commitChunkedOps(setOps, 'examSets');

  // 2. Seed/Update QuestionGroups (Table 3) & Questions (Table 4) under official & subject ExamSets
  const syncQuestionsForSet = async (targetSetId: string, sourceQuestions: QuestionItem[]) => {
    const existingGroupCreatedAt = new Map<string, unknown>();
    const existingQuestionCreatedAt = new Map<string, unknown>();

    try {
      const grpSnap = await getDocs(
        query(collection(db, 'examSets', targetSetId, 'questionGroups'), limit(200))
      );
      grpSnap.docs.forEach(d => {
        const data = d.data();
        if (isFirestoreTimestamp(data.createdAt)) {
          existingGroupCreatedAt.set(d.id, data.createdAt);
        }
      });
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.LIST, `examSets/${targetSetId}/questionGroups`);
      }
    }

    try {
      const qSnap = await getDocs(
        query(collection(db, 'examSets', targetSetId, 'questions'), limit(500))
      );
      qSnap.docs.forEach(d => {
        const data = d.data();
        if (isFirestoreTimestamp(data.createdAt)) {
          existingQuestionCreatedAt.set(d.id, data.createdAt);
        }
      });
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.LIST, `examSets/${targetSetId}/questions`);
      }
    }

    const passageMap = new Map<string, { groupId: string; title: string; content: string }>();
    sourceQuestions.forEach(q => {
      const passage = (q.passage || '').trim();
      if (passage.length > 0 && !passageMap.has(passage)) {
        const gId = `grp_${passageMap.size + 1}`;
        passageMap.set(passage, {
          groupId: gId,
          title: `กลุ่มคำถาม/เงื่อนไขที่ ${passageMap.size + 1} (${q.subCat})`.slice(0, 300),
          content: passage.slice(0, 20000)
        });
      }
    });

    if (passageMap.size > 0) {
      const grpOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
      let gOrder = 1;
      for (const grp of passageMap.values()) {
        const orderNum = gOrder++;
        const gRef = doc(db, 'examSets', targetSetId, 'questionGroups', grp.groupId);
        const preservedCreatedAt = existingGroupCreatedAt.get(grp.groupId);
        grpOps.push(batch => {
          batch.set(gRef, {
            groupId: grp.groupId,
            setId: targetSetId,
            passageTitle: grp.title,
            passageContent: grp.content,
            instructionText: 'จงใช้ข้อมูล/เงื่อนไขข้างต้นในการตอบคำถามที่เกี่ยวข้อง',
            order: orderNum,
            createdAt: preservedCreatedAt || serverTimestamp()
          });
        });
        groupCount += 1;
      }
      await commitChunkedOps(grpOps, `examSets/${targetSetId}/questionGroups`);
    }

    const qOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    sourceQuestions.forEach((q, idx) => {
      const qid = sanitizeId(String(q.id), `q_${idx + 1}`);
      const passage = (q.passage || '').trim();
      const grp = passage ? passageMap.get(passage) : undefined;
      const opts = (q.choices && q.choices.length >= 2 ? q.choices : ['ก', 'ข', 'ค', 'ง']).slice(0, 10);
      const correctIdx = Math.min(opts.length - 1, Math.max(0, Number(q.correct) || 0));
      const qRef = doc(db, 'examSets', targetSetId, 'questions', qid);
      const preservedCreatedAt = existingQuestionCreatedAt.get(qid);

      qOps.push(batch => {
        batch.set(qRef, {
          qid,
          setId: targetSetId,
          ...(grp ? { groupId: grp.groupId } : {}),
          questionNumber: idx + 1,
          stemText: (q.text || 'โจทย์คำถาม').slice(0, 5000),
          options: opts,
          correctIndex: correctIdx,
          ...(q.explanation ? { explanation: q.explanation.slice(0, 5000) } : {}),
          difficultyLevel: mapDifficulty(q.difficulty),
          subCat: (q.subCat || '').slice(0, 32),
          createdAt: preservedCreatedAt || serverTimestamp()
        });
      });
      questionCount += 1;
    });
    await commitChunkedOps(qOps, `examSets/${targetSetId}/questions`);
  };

  await syncQuestionsForSet(sanitizeId(PAST_EXAM_2565_SET.id, PAST_EXAM_2565_SET.id), PAST_EXAM_2565_QUESTIONS);
  await syncQuestionsForSet('START_PART1', ALL_QUESTIONS);
  await syncQuestionsForSet('SIM001', COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_MATH'));
  await syncQuestionsForSet('SIM_THAI', COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_THAI'));
  await syncQuestionsForSet('SIM002', COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_ENG'));
  await syncQuestionsForSet('SIM003', COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_LAW'));

  return { examSets: setCount, questionGroups: groupCount, questions: questionCount };
}

function getLocalSessionKey(sessionId: string, userId: string): string {
  const base =
    sessionId === SAVED_ARCHIVE_SESSION_ID
      ? LOCAL_SAVED_ARCHIVE_KEY
      : sessionId === SAVED_CATEGORY_SESSION_ID
        ? LOCAL_SAVED_CATEGORY_KEY
        : `${LOCAL_SAVED_SIM_KEY}_${sessionId}`;
  return sessionId === SAVED_SIM_SESSION_ID ? `${LOCAL_SAVED_SIM_KEY}_${userId}` : `${base}_${userId}`;
}

/**
 * Save in-progress simulation or archive exam state to Firestore (/users/{userId}/savedSessions/{sessionId})
 * and localStorage for instant resume & offline resilience.
 */
export async function saveSimulationSession({
  userId,
  setId,
  mode = 'simulation',
  sessionId = SAVED_SIM_SESSION_ID,
  currentIndex,
  elapsedSeconds,
  startTimeIso,
  questions,
  answers,
  flaggedIds,
  instantReveal,
  timeLimitMinutes
}: {
  userId?: string | null;
  setId?: string | null;
  mode?: string;
  sessionId?: string;
  currentIndex: number;
  elapsedSeconds: number;
  startTimeIso: string;
  questions: QuestionItem[];
  answers: Record<string, UserAnswerRecord>;
  flaggedIds: Set<string>;
  instantReveal?: boolean;
  timeLimitMinutes?: number | null;
}): Promise<SavedSimulationSession | null> {
  if (!userId || questions.length === 0) return null;

  const safeSessionId = sanitizeId(sessionId || SAVED_SIM_SESSION_ID, SAVED_SIM_SESSION_ID);
  const boundedQuestions = questions.slice(0, 200);
  const safeSetId = sanitizeId(setId || 'START_PART1', 'START_PART1');
  const safeMode = (mode || 'simulation').trim().slice(0, 50) || 'simulation';
  const safeIdx = Math.min(boundedQuestions.length - 1, Math.max(0, Math.floor(currentIndex || 0)));
  const safeElapsed = Math.min(86400, Math.max(0, Math.round(elapsedSeconds || 0)));
  const safeStartTime = (startTimeIso || new Date().toISOString()).slice(0, 64);
  const savedAt = new Date().toISOString().slice(0, 64);

  const questionIds = boundedQuestions.map(q => String(q.id).slice(0, 128));
  const userAnswers = boundedQuestions.map(q => {
    const a = answers[q.id];
    const raw = a && a.sel !== null && a.sel !== undefined ? Number(a.sel) : -1;
    return Number.isFinite(raw) ? Math.min(9, Math.max(-1, Math.round(raw))) : -1;
  });
  const flaggedList = boundedQuestions
    .filter(q => flaggedIds.has(q.id))
    .map(q => String(q.id).slice(0, 128))
    .slice(0, 200);

  const normalizedTimeLimit =
    timeLimitMinutes === null
      ? 0
      : typeof timeLimitMinutes === 'number' && Number.isFinite(timeLimitMinutes)
        ? Math.min(600, Math.max(0, Math.round(timeLimitMinutes)))
        : undefined;

  const sessionData: SavedSimulationSession = {
    sessionId: safeSessionId,
    userId,
    setId: safeSetId,
    mode: safeMode,
    currentIndex: safeIdx,
    elapsedSeconds: safeElapsed,
    startTime: safeStartTime,
    savedAt,
    questionIds,
    userAnswers,
    flaggedIds: flaggedList,
    ...(typeof instantReveal === 'boolean' ? { instantReveal } : {}),
    ...(normalizedTimeLimit !== undefined ? { timeLimitMinutes: normalizedTimeLimit } : {})
  };

  // 1. Always write localStorage first for instant resume & offline fallback
  try {
    localStorage.setItem(getLocalSessionKey(safeSessionId, userId), JSON.stringify(sessionData));
  } catch (e) {
    console.warn('Local exam session save notice:', e);
  }

  // 2. Ensure parent /users/{userId} doc exists and matches canonical blueprint (required by Master Gate)
  try {
    await ensureUserProfileDoc(userId);
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
    }
    console.warn('Ensure user doc notice:', err);
  }

  // 3. Persist to Firestore subcollection
  const docPath = `users/${userId}/savedSessions/${safeSessionId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'savedSessions', safeSessionId), {
      ...sessionData,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.WRITE, docPath);
    }
    console.warn('Firestore saved exam session notice:', err);
  }

  return sessionData;
}

/**
 * Retrieve the user's saved in-progress simulation or archive exam session (if any).
 * Compares Firestore and localStorage and returns the most recently saved copy.
 */
export async function getSavedSimulationSession(
  userId?: string | null,
  sessionId: string = SAVED_SIM_SESSION_ID
): Promise<SavedSimulationSession | null> {
  if (!userId) return null;
  const safeSessionId = sanitizeId(sessionId || SAVED_SIM_SESSION_ID, SAVED_SIM_SESSION_ID);

  let localSession: SavedSimulationSession | null = null;
  try {
    const raw = localStorage.getItem(getLocalSessionKey(safeSessionId, userId));
    if (raw) {
      const parsed = JSON.parse(raw) as SavedSimulationSession;
      if (parsed && Array.isArray(parsed.questionIds) && parsed.questionIds.length > 0) {
        localSession = parsed;
      }
    }
  } catch {
    localSession = null;
  }

  let remoteSession: SavedSimulationSession | null = null;
  const docPath = `users/${userId}/savedSessions/${safeSessionId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'savedSessions', safeSessionId));
    if (snap.exists()) {
      const d = snap.data();
      if (Array.isArray(d.questionIds) && d.questionIds.length > 0) {
        remoteSession = {
          sessionId: String(d.sessionId || safeSessionId),
          userId: String(d.userId || userId),
          setId: String(d.setId || 'START_PART1'),
          mode: String(d.mode || 'simulation'),
          currentIndex: Math.min(d.questionIds.length - 1, Math.max(0, Number(d.currentIndex) || 0)),
          elapsedSeconds: Math.max(0, Number(d.elapsedSeconds) || 0),
          startTime: String(d.startTime || new Date().toISOString()),
          savedAt: String(d.savedAt || ''),
          questionIds: d.questionIds.map(String),
          userAnswers: Array.isArray(d.userAnswers) ? d.userAnswers.map(Number) : [],
          flaggedIds: Array.isArray(d.flaggedIds) ? d.flaggedIds.map(String) : [],
          ...(typeof d.instantReveal === 'boolean' ? { instantReveal: d.instantReveal } : {}),
          ...(typeof d.timeLimitMinutes === 'number' ? { timeLimitMinutes: d.timeLimitMinutes } : {})
        };
      }
    }
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.GET, docPath);
    }
    console.warn('Firestore load saved session notice:', err);
  }

  if (remoteSession && localSession) {
    return (remoteSession.savedAt || '') >= (localSession.savedAt || '') ? remoteSession : localSession;
  }
  return remoteSession || localSession || null;
}

/**
 * Clear a saved in-progress exam session (after submitting or discarding).
 */
export async function clearSavedSimulationSession(
  userId?: string | null,
  sessionId: string = SAVED_SIM_SESSION_ID
): Promise<void> {
  if (!userId) return;
  const safeSessionId = sanitizeId(sessionId || SAVED_SIM_SESSION_ID, SAVED_SIM_SESSION_ID);

  try {
    localStorage.removeItem(getLocalSessionKey(safeSessionId, userId));
  } catch {
    // ignore localStorage removal errors
  }

  const docPath = `users/${userId}/savedSessions/${safeSessionId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'savedSessions', safeSessionId));
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    }
    console.warn('Firestore delete saved session notice:', err);
  }
}
