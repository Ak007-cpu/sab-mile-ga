# Security Specification — SAB MILE GA Marketplace

## 1. Data Invariants
1. **Moderation Gate**: All user-submitted advertisements MUST enter Firestore with `status == "pending"` and `featured == false`. Non-admin users can never self-approve or self-feature listings.
2. **Public Visibility Boundary**: Unauthenticated visitors and non-owners can only read advertisements where `status == "approved"`. Pending, rejected, and sold ads are strictly restricted to the ad owner and authorized admins.
3. **PII Isolation**: User email addresses and account phone numbers live exclusively in `/users/{userId}/private/info`, readable only by the account owner (`request.auth.uid == userId`) and authorized admins. Public `/users/{userId}` documents contain only public seller display attributes (`displayName`, `photoURL`, `city`, `area`, `status`).
4. **Role Escalation Prevention**: Users cannot write to `/admins/{userId}`, cannot set `status: "suspended"` or change their own suspension status, and cannot forge `ownerId`, `buyerId`, `reporterId`, or `senderId` on any document.
5. **Suspended User Lockout**: Accounts marked `status == "suspended"` are blocked from creating or editing advertisements, sending messages, or submitting reports.
6. **Chat Participant Isolation**: Chat threads `/chats/{chatId}` and their `/messages/{messageId}` subcollections are readable and writable strictly by `buyerId` and `sellerId` (verified via parent `get()` on `/chats/{chatId}`), plus admins for moderation.
7. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and `createdAt`/`updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Self-Approval Attack**: User creates `/ads/ad_1` with `status: "approved"` -> Denied (`incoming().status == "pending"` required for non-admin).
2. **Self-Feature Attack**: User creates or updates `/ads/ad_1` with `featured: true` -> Denied (`incoming().featured == false` required for non-admin).
3. **Owner Spoofing**: User A creates `/ads/ad_2` with `ownerId: "user_B"` -> Denied (`ownerId == request.auth.uid`).
4. **Shadow Ghost Field**: User updates `/ads/ad_1` injecting extra undocumented key `isVerifiedAdmin: true` -> Denied (`keys().hasOnly(...)` + `affectedKeys().hasOnly(...)`).
5. **PII Scraping**: User A calls `get` or `list` on `/users/user_B/private/info` -> Denied (`isOwner(userId) || isAdmin()`).
6. **Admin Privilege Escalation**: Non-admin writes `/admins/{uid}` with `role: "super_admin"` -> Denied (Admin-only write).
7. **Unverified Admin Email Spoof**: User with unverified `email_verified: false` matching admin email tries approving `/ads/ad_1` -> Denied (`email_verified == true` required).
8. **Pending Ad Scraping**: Unauthenticated user or Buyer B queries `/ads` without `where("status", "==", "approved")` -> Denied (`allow list` enforces `resource.data.status == 'approved' || ownerId == uid || isAdmin()`).
9. **Chat Intrusion**: User C reads `/chats/ad1_userA/messages/msg1` where User C is neither `buyerId` nor `sellerId` -> Denied (Master Gate `get()` on parent chat).
10. **ID Poisoning**: User attempts to create `/ads/` with a 500-char or slash-containing ID -> Denied (`isValidId()` regex + size check).
11. **Timestamp Forgery**: User creates `/ads/ad_3` with backdated `createdAt` -> Denied (`createdAt == request.time`).
12. **Suspended User Bypass**: User whose `/users/{uid}` has `status == "suspended"` attempts to create `/ads/ad_4` -> Denied (`isNotSuspended()`).
