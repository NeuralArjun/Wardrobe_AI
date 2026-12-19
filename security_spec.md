# WARDROBE AI Security Specification

## 1. Data Invariants
1. Every document lives under `/users/{userId}` and belongs exclusively to the authenticated user matching `userId`.
2. Private PII (`email`, `city`, profile preferences) is readable and writable ONLY by the owning verified user (`request.auth.uid == userId`). No blanket `isSignedIn()` reads or collection-group `list` access exist anywhere.
3. All document IDs (`userId`, `garmentId`, `logId`, `entryId`, `tripId`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1..128) on single-document operations (`get`, `create`, `update`, `delete`).
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` must equal `request.time` on create and `updatedAt` must equal `request.time` on update.
5. Every `create` strictly enforces `hasAll(...)` and `hasOnly(...)` keys; every `update` uses `affectedKeys().hasOnly(...)` wrapped inside `isValid[Entity](incoming())`.
6. Every write requires `request.auth.token.email_verified == true`.
7. Arrays (`preferredAesthetics`, `garmentIds`, `itinerary`) are strictly bounded in size and type-checked on the first element when non-empty.
8. Strings are bounded with `.size() <= MAX` and numbers are bounded to valid non-negative ranges.

## 2. Dirty Dozen Malicious Payloads
1. **Unauthenticated garment read**: Unauthenticated client requests `GET /users/maya/garments/g1` -> `PERMISSION_DENIED`.
2. **Cross-user profile read (PII leak)**: User `alice` requests `GET /users/bob` -> `PERMISSION_DENIED`.
3. **Unverified email write**: Signed-in user with `email_verified: false` creates garment -> `PERMISSION_DENIED`.
4. **Identity spoofing on create**: User `alice` creates `/users/alice/garments/g1` with `ownerId: "bob"` -> `PERMISSION_DENIED`.
5. **Shadow field injection**: User `alice` creates garment with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
6. **ID poisoning**: User `alice` writes `/users/alice/garments/${"a".repeat(200)}` -> `PERMISSION_DENIED`.
7. **Timestamp spoofing**: User `alice` creates garment with client-supplied past `createdAt` -> `PERMISSION_DENIED`.
8. **Immutable field tampering**: User `alice` updates garment `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Value poisoning on update**: User `alice` updates garment `price: -500` or `status: "hacked"` -> `PERMISSION_DENIED`.
10. **Array flooding**: User `alice` creates wear log with `garmentIds` array of size 50 -> `PERMISSION_DENIED`.
11. **Oversized string Denial-of-Wallet**: User `alice` updates garment `careNote` to a 5000-char string -> `PERMISSION_DENIED`.
12. **Cross-user list query**: User `alice` runs `list` on `/users/bob/garments` -> `PERMISSION_DENIED`.
