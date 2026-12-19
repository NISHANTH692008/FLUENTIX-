# Security Summary

## Reviewed Files

- `firestore.rules`: Authentication, ownership, schema validation, field immutability, and URL safety rules across `/users/{userId}`, `courseProgress`, `testHistory`, and `/leaderboard/{userId}`.
- `src/services/firebaseSync.ts`: Firestore read/write serialization, profile creation, offline-to-online sync recovery, and leaderboard sanitation.
- `src/components/LeaderboardView.tsx`: Registered learner avatar rendering and public ranking display.
- `src/utils/security.ts` & `src/utils/security.test.ts`: Strict URL validation helper and automated boundary tests.
- `src/App.tsx`: Google Firebase Sign-In lifecycle, preview gate boundaries, and per-user isolated state synchronization.
- `vite.config.ts`, `index.html`, `public/assets/aistudio/*`: PWA manifest, offline precache configuration, and mobile touch viewport hardening.

## Issues Resolved

1. **Unsafe Image URI Acceptance in Leaderboard Avatars**: Both `firestore.rules` (`isValidLeaderboardEntry`) and `src/services/firebaseSync.ts` previously allowed arbitrary strings up to 500 characters for `photoUrl`, which could permit `javascript:`, `data:`, or plaintext `http://` schemes to be persisted and passed to `<img>`. Resolved by adding `sanitizeSafeHttpsUrl` in `src/utils/security.ts`, applying it in `firebaseSync.ts`, `App.tsx`, and `LeaderboardView.tsx` (with `referrerPolicy="no-referrer"`), and enforcing `^https://...` matching in `firestore.rules`.
2. **Offline Onboarding Cloud Profile Recovery**: When a learner finished onboarding offline, subsequent online sync calls invoked `updateDoc` on `/users/{uid}` before the document existed, risking repeated update failures. Resolved by adding `ensureUserProfileToCloud` in `src/services/firebaseSync.ts` plus automatic `online` retry recovery in `src/App.tsx`.

## Safeguards Verified

- **Strict Database Authorization**: Default-deny catch-all rule (`allow read, write: if false;`), owner-only verified-email checks (`isVerifiedUser() && isOwner(userId)`), immutable field checks (`uid`, `createdAt`), strict `affectedKeys().hasOnly(...)` guards, and registered-users-only leaderboard writes (`isRegisteredLearnerUid`).
- **Dependency Hygiene**: Zero critical, high, or runtime dependency vulnerabilities (`bun audit`; 4 moderate dev-only transitive advisories in `eslint` and `workbox-build` CLI globbing, none shipped in the production client bundle).
- **Safe Client Rendering**: Zero `dangerouslySetInnerHTML`, zero dynamic `eval`/`Function` sinks, and sanitized `https:` image links.

## PoC Verification

- Verified `sanitizeSafeHttpsUrl` via unit tests (`src/utils/security.test.ts`) confirming rejection of `javascript:alert(1)`, `data:text/html,...`, `http://`, control characters, and oversized strings while accepting valid `https://` Google avatar URLs.
- Verified `firestore.rules` syntax and security-rule static checks via `npx eslint firestore.rules` with zero warnings or errors.
