# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Owner-Only Profile & PII Isolation**: A `/users/{userId}` document contains PII (`email`, `displayName`) and can ONLY be `get`, `create`, or `update`d by a verified user (`request.auth.token.email_verified == true`) whose `request.auth.uid == userId`. Collection `list` on `/users` is strictly denied (`false`).
2. **Valid Course, Teacher & Onboarding State**: When `onboardingCompleted == true`, `collegeCourse` must be a non-empty string (`<= 100` chars), `knownLanguages` must contain 1..6 strings, `preferredLanguages` must contain 1..4 valid course IDs (`spanish`, `japanese`, `french`, `german`), `teacherCharacter` (when provided) must be `'male'` or `'female'`, `teacherAge` (when provided) must be `25` or `35`, `germanLevel` (when provided) must be `'Complete Beginner'`, `'Beginner'`, or `'Intermediate'`, `learnerAge` (when provided) must be an integer `5..100`, `fullName` (when provided) must be `1..120` chars, `explanationLanguage` (when provided) must be `'tamil'`, `'english'`, `'hindi'`, `'telugu'`, `'malayalam'`, or `'bilingual'`, and `onboardingAnswers` must be a bounded map (`<= 12` keys).
3. **Immutable Identity & Server Timestamps**: `uid` and `createdAt` cannot be changed after creation; `createdAt` (on create) and `updatedAt` (on create/update) MUST equal `request.time`.
4. **Master Gate on Subcollections**: `/users/{userId}/courseProgress/{languageId}` and `/users/{userId}/testHistory/{attemptId}` writes require the parent `/users/{userId}` document to exist with `uid == request.auth.uid`. `testHistory` records are immutable (`update, delete: false`).
5. **Registered-Users-Only Leaderboard (`/leaderboard/{userId}`)**: Exposes only real authenticated learners (`displayName`, `photoUrl`, `collegeCourse`, `activeLanguageId`, `totalXp`, `streakDays`, `completedLessonsCount`, `mascotAvatar`). Allows `list` and `get` for all signed-in learners, and mutations strictly restricted to the verified document owner (`request.auth.uid == userId`) with strict schema boundaries.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/alice` or writing `/leaderboard/alice`.
2. **Unverified Email Write**: `request.auth.token.email_verified == false` creating `/users/alice` or `/leaderboard/alice`.
3. **Cross-User PII Read**: Authenticated `bob` calling `get(/users/alice)`.
4. **Users Collection Scrape (`list`)**: Authenticated `bob` listing `/users`.
5. **Identity Spoofing on Create**: `bob` creating `/users/bob` with `uid: "alice"`, `/users/bob/testHistory/t1` with `uid: "alice"`, or `/leaderboard/bob` with `uid: "alice"`.
6. **Shadow / Ghost Field Injection**: `alice` creating `/users/alice` with `{ isAdmin: true }` or `/leaderboard/alice` with `{ scoreMultiplier: 10 }`.
7. **ID Poisoning**: Creating `/users/a...<150 chars>` or `/users/alice/courseProgress/invalid-course`.
8. **Type / Array Poisoning**: Setting `preferredLanguages: [123]` or `teacherCharacter: "robot"`.
9. **Denial of Wallet String Exhaustion**: Setting `collegeCourse` to a 5,000-character string or `photoUrl` > 500 chars.
10. **Immortal Field Mutation**: Updating `createdAt` or `uid` on `/users/alice`, or mutating `/users/alice/testHistory/{attemptId}`.
11. **Client-Spoofed Timestamp**: Setting `updatedAt` to a client `Timestamp` instead of `request.time`.
12. **Cross-Owner Leaderboard Hijack**: `bob` updating or deleting `/leaderboard/alice`.
