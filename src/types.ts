export type EducationLevel =
  | "ปวช."
  | "ปวส."
  | "ปริญญาตรี"
  | "ปริญญาโท"
  | "ปริญญาเอก"
  | "อื่นๆ";

export type ExamSetCategory =
  | "MATH_THAI"
  | "LAW_CIVIL"
  | "ENGLISH"
  | "ALL"
  | "CUSTOM"
  | "CATEGORY";

export type ExamSetStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";

// ==============================================================================
// Normalized 6-Table KPOR e-Exam Database Interfaces (3NF Firestore Mapping)
// ==============================================================================

/** 1. Users (/users/{userId}) — userId is the document ID, not stored inside the document */
export interface DbUserRecord {
  userId?: string;
  userName: string;
  email: string;
  educationLevel?: EducationLevel;
  role: "admin" | "user";
  total_attempts: number;
  best_score: number;
  total_exp: number;
  createdAt?: unknown;
  last_attempt_at?: unknown;
}

/** 2. ExamSets (/examSets/{setId}) */
export interface DbExamSetRecord {
  setId: string;
  title: string;
  category: ExamSetCategory;
  timeLimitMinutes: number;
  passScore: number; // percentage 0-100
  status: ExamSetStatus;
  description?: string;
  totalQuestions?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/** 3. QuestionGroups (/examSets/{setId}/questionGroups/{groupId}) */
export interface DbQuestionGroupRecord {
  groupId: string;
  setId: string;
  passageTitle: string;
  passageContent: string;
  instructionText?: string;
  order?: number;
  createdAt?: unknown;
}

/** 4. Questions (/examSets/{setId}/questions/{questionId}) */
export interface DbQuestionRecord {
  qid: string;
  setId: string;
  groupId?: string;
  questionNumber: number;
  stemText: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  difficultyLevel: DifficultyLevel;
  subCat?: string;
  createdAt?: unknown;
}

/** 5. ExamAttempts (/examAttempts/{attemptId}) */
export interface DbExamAttemptRecord {
  attemptId: string;
  userId: string;
  setId: string;
  mode: string;
  startTime: string;
  submitTime: string;
  durationSeconds: number;
  score: number;
  totalScore: number;
  totalQuestions: number;
  scorePercentage: number;
  isPassed: boolean;
  expGained: number;
  instantReveal: boolean;
  createdAt?: unknown;
}

/** 6. AttemptAnswers (/examAttempts/{attemptId}/answers/{responseId}) */
export interface DbAttemptAnswerRecord {
  responseId: string;
  attemptId: string;
  userId: string;
  qid: string;
  subCat?: string;
  selectedOption: number;
  isCorrect: boolean;
  flagged?: boolean;
  answeredAt: string;
  createdAt?: unknown;
}

// ==============================================================================
// UI / App Domain Types
// ==============================================================================

export interface QuestionItem {
  id: string;
  subCat: string; // e.g. "GPA_MATH", "SC_M2", "SC_R1"
  groupId?: string;
  text: string;
  passage?: string;
  choices: string[];
  correct: number;
  explanation?: string;
  table_data?: any;
  difficulty?: "easy" | "medium" | "hard";
}

export interface SubCategory {
  id: string;
  g: string;
  name: string;
  icon: string;
}

export interface SectionSpec {
  label: string;
  ids: string[];
  q: number;
  maxScore: number;
  passScore: number;
  icon: string;
  desc: string;
  failMsg: string;
}

export interface ExamSetSpec {
  id: string;
  name: string;
  q: number;
  score: number;
  pass: number;
  pct: string;
  time: number | null;
  isGPA3?: boolean;
  sections?: SectionSpec[];
  ids?: string[];
  workshopItems?: { id: string; count: number }[];
  orderedGroupKeys?: string[];
  instantReveal?: boolean;
  subcatId?: string;
  count?: number;
  preferGrouped?: boolean;
}

export interface UserAnswerRecord {
  sel: number | null;
  revealed?: boolean;
  subCat?: string;
  isCorrect?: boolean;
  answeredAt?: string;
}

export interface ExamAttemptRecord {
  id?: string;
  user_id: string;
  set_id?: string;
  mode: string;
  category_id?: string | null;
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
  flagged_question_ids?: string[];
  question_ids?: string[];
  user_answers?: number[];
}

export interface SavedSimulationSession {
  sessionId: string;
  userId: string;
  setId: string;
  mode: string;
  currentIndex: number;
  elapsedSeconds: number;
  startTime: string;
  savedAt: string;
  questionIds: string[];
  userAnswers: number[];
  flaggedIds: string[];
  instantReveal?: boolean;
  timeLimitMinutes?: number | null;
}
