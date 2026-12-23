/**
 * Firestore Security Rules — Static Payload Verification Specs
 * Normalized 6-Table KPOR e-Exam Schema (Users, ExamSets, QuestionGroups, Questions, ExamAttempts, AttemptAnswers)
 *
 * Run against Firebase Local Emulator Suite when available:
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_SPECS = [
  {
    id: 1,
    name: "Unauthenticated User Read",
    op: "GET",
    path: "users/user_1",
    auth: null,
    expected: "PERMISSION_DENIED"
  },
  {
    id: 2,
    name: "Cross-User PII Read",
    op: "GET",
    path: "users/victim_uid",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 3,
    name: "Blanket User List Scraping",
    op: "LIST",
    path: "users",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 4,
    name: "Role Escalation on Create/Update",
    op: "CREATE",
    path: "users/attacker_uid",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    payload: {
      userName: "Attacker",
      email: "attacker@example.com",
      role: "admin",
      total_attempts: 0,
      best_score: 0,
      total_exp: 0,
      createdAt: "SERVER_TIME"
    },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 5,
    name: "Shadow Field Injection on ExamSet",
    op: "CREATE",
    path: "examSets/set_1",
    auth: { uid: "admin_uid", email: "kunklangdon@gmail.com", email_verified: true },
    payload: {
      setId: "set_1",
      title: "Fake",
      category: "ALL",
      timeLimitMinutes: 180,
      passScore: 60,
      status: "ACTIVE",
      isOfficial: true,
      createdAt: "SERVER_TIME"
    },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 6,
    name: "Non-Admin Catalog Write",
    op: "CREATE",
    path: "examSets/set_1",
    auth: { uid: "student_1", email: "student@example.com", email_verified: true },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 7,
    name: "Orphaned Question (Missing Parent ExamSet)",
    op: "CREATE",
    path: "examSets/missing_set/questions/q_1",
    auth: { uid: "admin_uid", email: "kunklangdon@gmail.com", email_verified: true },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 8,
    name: "Attempt Identity Spoofing",
    op: "CREATE",
    path: "examAttempts/att_spoof",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    payload: { userId: "victim_uid", attemptId: "att_spoof", setId: "GPA3001" },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 9,
    name: "Attempt & Answer Score Tampering (Update)",
    op: "UPDATE",
    path: "examAttempts/att_1",
    auth: { uid: "student_1", email: "student@example.com", email_verified: true },
    payload: { score: 100 },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 10,
    name: "Cross-User Answer Injection",
    op: "CREATE",
    path: "examAttempts/victim_att/answers/r_1",
    auth: { uid: "attacker_uid", email: "attacker@example.com", email_verified: true },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 11,
    name: "Forged Score > TotalScore or Past Timestamp",
    op: "CREATE",
    path: "examAttempts/att_bad",
    auth: { uid: "student_1", email: "student@example.com", email_verified: true },
    payload: { score: 150, totalScore: 100, createdAt: "2020-01-01T00:00:00Z" },
    expected: "PERMISSION_DENIED"
  },
  {
    id: 12,
    name: "Email Spoofing Admin Bypass",
    op: "CREATE",
    path: "examSets/set_spoof",
    auth: { uid: "spoof_uid", email: "kunklangdon@gmail.com", email_verified: false },
    expected: "PERMISSION_DENIED"
  }
];
