# Security Specification — CalcuLab Firestore Rules

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`calculations`, `graphs`, `aiSolutions`) belongs strictly to `userId == request.auth.uid` and `data.ownerId == request.auth.uid`.
2. **Master Gate Relational Integrity**: No subcollection document (`calculations`, `graphs`, `aiSolutions`) can be created or updated unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Zero PII Exposure**: No PII fields (email, phone, address) are stored in Firestore; all user documents are owner-only (`request.auth.uid == userId`).
4. **Verified Users Only**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Audit Fields & Server Timestamps**: `ownerId` and `createdAt` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Volumetric & Key Hardening**: Every string enforces explicit `.size()` bounds; every array enforces `.size()` bounds and index-0 element validation; every write uses `hasAll`/`hasOnly` or `affectedKeys().hasOnly(...)` to block shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read/Write**: User B attempts to read or write `/users/userA/calculations/calc1`. -> `PERMISSION_DENIED`.
2. **Identity Spoofing**: User A creates `/users/userA/calculations/calc1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/users/userA`. -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (Create)**: User A creates `/users/userA` with extra field `isAdmin: true`. -> `PERMISSION_DENIED`.
5. **Shadow Field Injection (Update)**: User A updates `/users/userA/calculations/calc1` adding `ghostField: "hack"`. -> `PERMISSION_DENIED`.
6. **ID Poisoning**: User A writes to `/users/userA/calculations/` with a 200-char or invalid-char document ID (`../bad!id`). -> `PERMISSION_DENIED`.
7. **Orphan Subcollection Write**: User A writes `/users/userA/graphs/g1` when `/users/userA` parent doc does not exist. -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: User A updates `createdAt` or `ownerId` on an existing calculation. -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User A creates a calculation with a past client timestamp instead of `serverTimestamp()`. -> `PERMISSION_DENIED`.
10. **Value Poisoning / Oversized String**: User A updates `note` with a 10,000-char string or boolean value. -> `PERMISSION_DENIED`.
11. **Array Exhaustion**: User A creates an `aiSolutions` doc with 50 `steps` or non-string `keyConcepts[0]`. -> `PERMISSION_DENIED`.
12. **Unscoped List Query**: User B queries `/users/userA/calculations` without matching `ownerId == request.auth.uid`. -> `PERMISSION_DENIED`.
