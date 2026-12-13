# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified document path is denied all reads and writes via the catch-all rule.
2. **Verified or Anonymous Identity**: Admin and privileged writes strictly require `request.auth != null && request.auth.token.email_verified == true`. User-owned playlist/profile persistence (`/users/{userId}`) permits verified accounts OR zero-interaction Firebase Anonymous Auth sessions (`sign_in_provider == 'anonymous'`), while rejecting unverified email/password accounts (`email_verified == false`).
3. **Public Non-PII Catalog (`portalSettings/publicCatalog`)**: Visitors may `get` non-PII website items (`admin_console_link`, `custom_projects`, `custom_anime`, `custom_games`, `shadow_master_tutorials`, `custom_tools`, `deleted_item_ids`). All `create` and `update` mutations are strictly restricted to verified admins (`isAdmin()`), and `list`/`delete` are denied.
4. **Private Admin & PII Boundary (`portalSettings/globalConfigs`)**: Because `globalConfigs` stores sensitive user submissions and records (`user_suggestions`, `user_appointments`, `user_activity_logs`, `chatbot_passcodes`), both `get` and `write` are strictly restricted to verified admins (`isAdmin()`). `list` and `delete` are denied.
5. **Music Catalog (`portalSettings/musicLibrary`)**: Non-PII music metadata and playlist labels may be read via `get` so visitors see admin-published music updates immediately; only verified admins may `create`, `update`, or `delete` the music library.
6. **User Profile PII Isolation (`/users/{userId}`)**: Users (verified or anonymous owner) can only read or write their own profile where `userId == request.auth.uid`, and `uid` and `createdAt` remain immutable after creation. Self-escalation via `role`/`isAdmin` shadow keys is blocked by strict `keys().hasOnly(...)`.
7. **User-Owned Playlists (`/users/{userId}/playlists/{playlistId}`)**:
   - Playlists belong strictly to the authenticated user (`/users/{userId}` must exist on create, and `ownerUid == userId == request.auth.uid`).
   - Only the owner (`isOwner(userId) && canPersistOwnedUserData()`) or verified admin (`isAdmin()`) can `get`, `list`, `create`, `update`, or `delete`.
   - `list` queries explicitly enforce `resource.data.ownerUid == userId` so no unauthorized cross-user query scraping is possible.
   - `id`, `ownerUid`, `isSystem`, and `createdAt` are immutable after creation, `trackCount == tracks.size()` is enforced, `tracks` is bounded to `<= 500` map elements, and updates follow the Action-Based `affectedKeys().hasOnly(...)` pattern.
8. **Public Shared Playlists (`/publicPlaylists/{playlistId}`)**:
   - Publicly readable (`get` by valid ID, `list` only when `resource.data.isPublic == true`) so visitors without an account receive published playlists; strictly writable (`create`, `update`, `delete`) only by verified admins (`isAdmin()`).
9. **Temporal & Structural Integrity**: `updatedAt == request.time`, `createdAt == request.time`, strict key allowlists (`hasAll` + `hasOnly`), `isValidId()` regex checks on dynamic document IDs, and explicit `.size()` bounds on every string and list.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of PII config**: `GET /portalSettings/globalConfigs` with `auth == null` -> DENIED.
2. **Anonymous or non-admin read of PII config**: `GET /portalSettings/globalConfigs` as `visitor@example.com` or anonymous UID -> DENIED by `isAdmin()`.
3. **Cross-user playlist read**: `GET /users/victim_uid/playlists/pl_1` as `attacker_uid` -> DENIED by `isOwner(userId)`.
4. **Cross-user playlist list**: `LIST /users/victim_uid/playlists` as `attacker_uid` -> DENIED by `isOwner(userId)` + `resource.data.ownerUid == userId`.
5. **Playlist ownerUid spoofing on create**: `CREATE /users/attacker_uid/playlists/pl_1` with `ownerUid: "victim_uid"` -> DENIED by `data.ownerUid == userId && data.ownerUid == request.auth.uid`.
6. **Ghost field injection on UserPlaylist**: `CREATE /users/u1/playlists/pl_1` with `isAdmin: true` or `extra: 1` -> DENIED by `keys().hasOnly(...)`.
7. **Unverified non-anonymous email playlist write**: `CREATE /users/u1/playlists/pl_1` with `provider: 'password', email_verified: false` -> DENIED by `canPersistOwnedUserData()`.
8. **Track count tampering / oversized array on UserPlaylist**: `CREATE /users/u1/playlists/pl_1` with `tracks.size() > 500` or `trackCount != tracks.size()` -> DENIED.
9. **Immutable playlist field tampering**: `UPDATE /users/u1/playlists/pl_1` changing `id`, `ownerUid`, `createdAt`, or `isSystem` -> DENIED.
10. **Non-admin public playlist write**: `CREATE /publicPlaylists/pl_1` as anonymous or regular signed-in user -> DENIED by `isAdmin()`.
11. **ID poisoning**: `GET /users/u1/playlists/../../etc/passwd` or 500-char doc ID -> DENIED by `isValidId(playlistId)`.
12. **Client-forged timestamp**: `CREATE /users/u1/playlists/pl_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
