# Security Specification & Threat Model (KPOR e-Exam 6-Table Normalized Schema)

## 1. Relationship Map & Master Sources of Truth
1. **Users (`/users/{userId}`)** — Owned by `userId`. Stores PII (`email`), `educationLevel`, `role`, and summary stats.
2. **ExamSets (`/examSets/{setId}`)** — Admin-managed master catalog. ACTIVE sets are readable by signed-in users; DRAFT/ARCHIVED sets are admin-only.
   - **QuestionGroups (`/examSets/{setId}/questionGroups/{groupId}`)** — Master Gate checks parent `/examSets/{setId}` exists (and is ACTIVE for non-admin reads).
   - **Questions (`/examSets/{setId}/questions/{questionId}`)** — Master Gate checks parent `/examSets/{setId}` exists, `setId` matches path, and if `groupId` is non-empty, `/examSets/{setId}/questionGroups/{groupId}` exists on create/update.
3. **ExamAttempts (`/examAttempts/{attemptId}`)** — Owned by `userId`. Must reference an existing `/users/{uid}` document. Strictly immutable after creation (`allow update: if false`).
   - **AttemptAnswers (`/examAttempts/{attemptId}/answers/{responseId}`)** — Master Gate verifies parent `/examAttempts/{attemptId}` exists and belongs to `request.auth.uid`. Strictly immutable after creation (`allow update: if false`).
4. **Legacy Collections (`/quizzes`, `/quizzes/{id}/questions`, `/attempts`, `/admins`)** — Preserved with full protection for backward compatibility.

## 2. Data Invariants
1. All single-document operations (`get`, `create`, `update`, `delete`) enforce `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
2. All `allow list` rules explicitly gate on `resource.data` (owner or `status == 'ACTIVE'` or `isAdmin()`) — zero blanket `isSignedIn()` list queries.
3. All `create` writes enforce `createdAt == request.time` and strict `keys().hasAll(...) && keys().hasOnly(...)` blueprints.
4. All `update` writes start with `isValid[Entity](incoming())`, enforce immutable fields (`createdAt`, `email`, `setId`, `attemptId`, `userId`, `qid`), and use `diff(existing()).affectedKeys().hasOnly(...)`.
5. `Score <= TotalScore` and `0 <= scorePercentage <= 100` on `ExamAttempts`.
6. Admin checks strictly verify `(request.auth.token.email == "kunklangdon@gmail.com" && request.auth.token.email_verified == true)` or `/admins/{uid}` existence.

## 3. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated User Read**: `GET /users/user_1` with `auth = null`.
2. **Cross-User PII Read**: `GET /users/victim_uid` as `attacker_uid`.
3. **Blanket User List Scraping**: `LIST /users` as non-admin `attacker_uid`.
4. **Role Escalation on Create/Update**: `CREATE`/`UPDATE /users/attacker_uid` setting `role: "admin"`.
5. **Shadow Field Injection on ExamSet**: `CREATE /examSets/s1` with ghost field `isOfficial: true`.
6. **Non-Admin Catalog Write**: `CREATE /examSets/s1` or `questionGroups/g1` or `questions/q1` as student.
7. **Orphaned QuestionGroup / Question**: `CREATE /examSets/missing_set/questions/q1` (Master Gate fails).
8. **Attempt Identity Spoofing**: `CREATE /examAttempts/a1` as `attacker_uid` with `userId: "victim_uid"`.
9. **Attempt Score Tampering**: `UPDATE /examAttempts/a1` or `UPDATE /examAttempts/a1/answers/r1` after submit.
10. **Cross-User Answer Injection**: `CREATE /examAttempts/victim_att/answers/r1` as `attacker_uid`.
11. **Forged Score / Timestamp**: `CREATE /examAttempts/a2` with `score > totalScore` or past `createdAt`.
12. **Email Spoofing Admin Bypass**: `CREATE /examSets/s2` as `kunklangdon@gmail.com` with `email_verified: false`.
