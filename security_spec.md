# Security Specification & Payload-First Rule Verification

## 1. Data Invariants
1. Published `/benches/{benchId}` records are publicly readable without PII and may only be created, updated, or deleted by verified admins (`schwatara@gmail.com` or `/admins/{uid}`).
2. `/submissions/{submissionId}` records must originate from an email-verified authenticated user (`submitterId == request.auth.uid`), start with `status == 'pending'`, and use server timestamps (`request.time`).
3. Non-admin users can only read/list their own submissions (`resource.data.submitterId == request.auth.uid`) and delete only their own `pending` submissions; status transitions (`pending` -> `approved` / `rejected`) are strictly admin-only.
4. `/users/{userId}/bookmarks/{benchId}` and `/users/{userId}/notes/{noteId}` are strictly isolated to `request.auth.uid == userId && request.auth.token.email_verified == true`.
5. Every document ID path parameter is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string has explicit `.size()` bounds, and every create/update checks exact `keys().hasAll(...)` / `keys().hasOnly(...)` or `affectedKeys().hasOnly(...)`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Identity Spoofing on Submission Create**: Authenticated user A sends `submitterId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **State Shortcutting on Submission Create**: Authenticated user creates submission directly with `status: "approved"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection**: User includes `isAdmin: true` or `extraField: 1` on submission create. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write**: User with `email_verified: false` (even matching admin email) attempts to create a bench or submission. Expected: `PERMISSION_DENIED`.
5. **Document ID Poisoning**: Client writes to `/submissions/../../../bad$id` or 500-char ID. Expected: `PERMISSION_DENIED`.
6. **Oversized String Denial-of-Wallet**: Client submits 50KB `memo` to `/users/{uid}/notes/{noteId}`. Expected: `PERMISSION_DENIED`.
7. **Timestamp Spoofing**: Client sets `createdAt` to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Cross-User Note Read/List**: User A queries `/users/userB/notes`. Expected: `PERMISSION_DENIED`.
9. **Unauthorized Submission List Scraping**: Non-admin user lists `/submissions` without `where('submitterId', '==', uid)`. Expected: `PERMISSION_DENIED`.
10. **Non-Admin Moderation Bypass**: Submitter updates their own submission `status` from `'pending'` to `'approved'`. Expected: `PERMISSION_DENIED`.
11. **Non-Admin Direct Bench Publish**: Non-admin attempts `setDoc` on `/benches/my-bench`. Expected: `PERMISSION_DENIED`.
12. **Immutable Field Tampering**: User updates `spotId` or `createdAt` on an existing note. Expected: `PERMISSION_DENIED`.
