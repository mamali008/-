# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Owner-Only PII Isolation**: A `UserProfile` at `/users/{userId}` contains `email` and may only be read (`get`), created, updated, or deleted when `request.auth != null && request.auth.uid == userId`. Collection-level `list` on `/users` is strictly forbidden.
2. **Email Verification & Identity Binding**: Creating or updating a `UserProfile` requires `request.auth.token.email_verified == true`, `incoming().uid == userId`, and `incoming().email == request.auth.token.email`.
3. **Immutable Fields & Temporal Integrity**: `uid`, `email`, and `createdAt` cannot be modified after creation. `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
4. **Master Gate on Subcollections**: A `LoginEvent` at `/users/{userId}/loginHistory/{eventId}` cannot be created unless the parent `/users/{userId}` document exists, and `incoming().uid == request.auth.uid == userId`. `LoginEvent` records are immutable (`update, delete: if false`).
5. **Strict Key & Size Enforcement**: Every write enforces `keys().hasAll(...)`, `keys().hasOnly(...)` (or `affectedKeys().hasOnly(...)` on updates), `isValidId()` regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and explicit `.size()` bounds on all strings.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/userA` with `auth == null`.
2. **Cross-User PII Read**: `GET /users/userA` authenticated as `userB`.
3. **Collection Scraping**: `LIST /users` authenticated as `userA`.
4. **Identity Spoofing on Create**: `CREATE /users/userA` as `userB` with `uid: "userA"`.
5. **Unverified Email Write**: `CREATE /users/userA` as `userA` with `email_verified: false`.
6. **Email Spoofing**: `CREATE /users/userA` as `userA` with `email: "admin@example.com"` when `token.email` is `"userA@example.com"`.
7. **Shadow Field Injection**: `CREATE /users/userA` including extra ghost field `isAdmin: true`.
8. **Client Timestamp Forgery**: `CREATE /users/userA` with `createdAt` set to a past client timestamp instead of `request.time`.
9. **Immortal Field Mutation**: `UPDATE /users/userA` attempting to alter `createdAt` or `email`.
10. **Value Poisoning**: `UPDATE /users/userA` setting `displayName` to a 500-char string (exceeds `<= 80`).
11. **Path ID Poisoning**: `CREATE /users/invalid$id/loginHistory/evt..1` with non-alphanumeric ID characters.
12. **Orphaned Subcollection Write / Mutation**: `CREATE /users/userA/loginHistory/evt1` before `/users/userA` exists, or `UPDATE /users/userA/loginHistory/evt1`.
