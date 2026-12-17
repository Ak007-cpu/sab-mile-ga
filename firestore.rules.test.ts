import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rule & Dirty-Dozen Invariant Verification Suite for SAB MILE GA.
 * Validates schema boundaries, blueprint synchronicity, and rule coverage.
 */

const root = process.cwd();
const rulesPath = path.join(root, 'firestore.rules');
const draftPath = path.join(root, 'DRAFT_firestore.rules');
const activeRulesPath = fs.existsSync(rulesPath) ? rulesPath : draftPath;
const rulesContent = fs.readFileSync(activeRulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));

// 1. Verify all blueprint collections have explicit match blocks
const requiredCollections = [
  'users',
  'private',
  'favorites',
  'admins',
  'categories',
  'ads',
  'chats',
  'messages',
  'reports',
  'banners',
  'settings',
  'activity',
  'site_stats',
];

for (const col of requiredCollections) {
  assert.ok(
    rulesContent.includes(`match /${col}/`),
    `Missing Firestore rules match block for collection: ${col}`
  );
}

// 2. Verify Dirty Dozen invariants are encoded in rules
assert.ok(rulesContent.includes('allow read, write: if false;'), 'Global default-deny missing');
assert.ok(rulesContent.includes("incoming().status == 'pending'"), 'Self-approval guard missing');
assert.ok(rulesContent.includes('incoming().featured == false'), 'Self-feature guard missing');
assert.ok(rulesContent.includes('incoming().ownerId == request.auth.uid'), 'Owner spoofing guard missing');
assert.ok(rulesContent.includes('keys().hasOnly('), 'Shadow ghost field guard missing');
assert.ok(rulesContent.includes('isOwner(userId) || isAdmin()'), 'PII isolation guard missing');
assert.ok(rulesContent.includes('email_verified == true'), 'Admin email verification guard missing');
assert.ok(rulesContent.includes("existing().status == 'approved'"), 'Pending ad list scraping guard missing');
assert.ok(rulesContent.includes('parentChat().buyerId == request.auth.uid'), 'Chat Master Gate missing');
assert.ok(rulesContent.includes('isValidId('), 'ID poisoning guard missing');
assert.ok(rulesContent.includes('request.time'), 'Temporal integrity timestamp guard missing');
assert.ok(rulesContent.includes('isNotSuspended()'), 'Suspended user lockout guard missing');

// 3. Verify blueprint entities align with required fields
const adProps = blueprint.entities.Advertisement.properties;
assert.equal(adProps.title.maxLength, 120, 'Ad title maxLength mismatch');
assert.equal(adProps.description.maxLength, 4000, 'Ad description maxLength mismatch');
assert.ok(rulesContent.includes('data.title.size() <= 120'), 'Rules title maxLength out of sync');
assert.ok(rulesContent.includes('data.description.size() <= 4000'), 'Rules description maxLength out of sync');

console.log('All 12 security invariants and blueprint synchronicity checks passed.');
