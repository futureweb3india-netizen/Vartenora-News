/**
 * Vartenora Integrated Network — Mandatory Firebase Emulator Suite Tests
 *
 * Runs strictly against LOCAL emulators (`demo-vartenora-local`) configured in
 * `firebase.emulator.json` (`DRAFT_firestore.rules`, `DRAFT_storage.rules`,
 * `DRAFT_firestore.indexes.json`). NEVER connects to production Firebase.
 *
 * Run:
 *   npm run test:emulators
 * (Requires Java JDK 11+/21+ installed locally or in CI.)
 */

import test, { before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

const PROJECT_ID = 'demo-vartenora-local';
let testEnv: RulesTestEnvironment;

const seedPersonasAndFixtures = async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const now = '2026-12-28T00:00:00.000Z';

    const users = [
      { uid: 'reader_a', role: 'user', status: 'active', assignedStateId: 'madhya_pradesh', assignedDistrictId: 'bhopal' },
      { uid: 'reader_b', role: 'user', status: 'active', assignedStateId: 'uttar_pradesh', assignedDistrictId: 'lucknow' },
      { uid: 'suspended_u', role: 'reporter', status: 'suspended', assignedStateId: 'madhya_pradesh', assignedDistrictId: 'bhopal' },
      { uid: 'reporter_mp', role: 'reporter', status: 'active', assignedStateId: 'madhya_pradesh', assignedDistrictId: 'bhopal' },
      { uid: 'editor_mp', role: 'editor', status: 'active', assignedStateId: 'madhya_pradesh', assignedDistrictId: null },
      { uid: 'admin_1', role: 'admin', status: 'active', assignedStateId: null, assignedDistrictId: null },
      { uid: 'super_admin_1', role: 'super_admin', status: 'active', assignedStateId: null, assignedDistrictId: null },
    ];

    for (const u of users) {
      await setDoc(doc(db, 'users', u.uid), {
        uid: u.uid,
        name: u.uid,
        email: `${u.uid}@example.test`,
        role: u.role,
        status: u.status,
        assignedStateId: u.assignedStateId,
        assignedDistrictId: u.assignedDistrictId,
        createdAt: now,
        updatedAt: now,
      });
    }

    await setDoc(doc(db, 'users', 'reader_a', 'private', 'kyc'), {
      docType: 'pan',
      docLast4: '1234',
      status: 'pending',
    });

    await setDoc(doc(db, 'users', 'reader_a', 'private', 'payout_profile'), {
      upiMasked: 'r***@upi',
      bankLast4: '4321',
    });

    await setDoc(doc(db, 'news', 'pub_article_1'), {
      title: 'Published National Report',
      status: 'published',
      authorId: 'reporter_mp',
      views: 100,
      likes: 10,
      createdAt: now,
      publishedAt: now,
    });

    await setDoc(doc(db, 'news', 'draft_article_1'), {
      title: 'Internal Draft',
      status: 'draft',
      authorId: 'reporter_mp',
      views: 0,
      likes: 0,
      createdAt: now,
    });

    await setDoc(doc(db, 'earning_wallets', 'reader_a'), {
      userId: 'reader_a',
      currency: 'INR',
      availableBalancePaise: 50000,
      pendingBalancePaise: 0,
      escrowHeldPaise: 0,
      totalEarnedPaise: 50000,
      totalWithdrawnPaise: 0,
      updatedAt: now,
      version: 1,
    });

    await setDoc(doc(db, 'freelance_contracts', 'contract_1'), {
      gigId: 'gig_1',
      proposalId: 'prop_1',
      clientUid: 'reader_b',
      freelancerUid: 'reader_a',
      totalAmountPaise: 250000,
      status: 'active',
      createdAt: now,
    });

    await setDoc(doc(db, 'vacancy_applications', 'app_bhopal_1'), {
      slotId: 'dir_mp_dt_bpl',
      applicantUserId: 'reader_a',
      applicantName: 'Reader A',
      stateId: 'madhya_pradesh',
      districtId: 'bhopal',
      experienceSummary: 'Five years local reporting experience in Bhopal district.',
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'vacancy_applications', 'app_lucknow_1'), {
      slotId: 'dir_up_dt_lko',
      applicantUserId: 'reader_b',
      applicantName: 'Reader B',
      stateId: 'uttar_pradesh',
      districtId: 'lucknow',
      experienceSummary: 'Local bureau experience in Lucknow district.',
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'skill_courses', 'course_1'), {
      title: 'Digital Journalism Fundamentals',
      instructorUid: 'editor_mp',
      status: 'published',
      createdAt: now,
    });

    await setDoc(doc(db, 'skill_courses', 'course_1', 'modules', 'mod_paid_1'), {
      title: 'Advanced Verification',
      isPreviewFree: false,
      orderIndex: 2,
    });

    await setDoc(doc(db, 'skill_enrollments', 'course_1_reader_a'), {
      courseId: 'course_1',
      userId: 'reader_a',
      status: 'active',
    });
  });
};

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8'),
    },
    storage: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_storage.rules'), 'utf8'),
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedPersonasAndFixtures();
});

test('Guest reads published news, cannot read drafts or tamper counters', async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(guestDb, 'news', 'pub_article_1')));
  await assertFails(getDoc(doc(guestDb, 'news', 'draft_article_1')));
  await assertFails(updateDoc(doc(guestDb, 'news', 'pub_article_1'), { views: 0 }));
});

test('Guest cannot spam-create unauthenticated comments', async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(
    setDoc(doc(guestDb, 'comments', 'spam_1'), {
      articleId: 'pub_article_1',
      userId: null,
      content: 'Spam message',
      status: 'pending',
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    })
  );
});

test('Suspended user is denied writes and staff reads', async () => {
  const db = testEnv.authenticatedContext('suspended_u').firestore();
  await assertFails(getDoc(doc(db, 'news', 'draft_article_1')));
  await assertFails(
    setDoc(doc(db, 'comments', 'c_susp'), {
      articleId: 'pub_article_1',
      userId: 'suspended_u',
      content: 'Trying while suspended',
      status: 'pending',
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    })
  );
});

test('User cannot self-elevate role or delete protected assignment fields', async () => {
  const db = testEnv.authenticatedContext('reader_a').firestore();
  await assertFails(updateDoc(doc(db, 'users', 'reader_a'), { role: 'super_admin' }));
  await assertFails(updateDoc(doc(db, 'users', 'reader_a'), { assignedStateId: 'delhi' }));
  await assertSucceeds(updateDoc(doc(db, 'users', 'reader_a'), { name: 'Updated Reader Name', bio: 'Citizen journalist' }));
});

test('PII isolation: reader_b and editor_mp cannot read reader_a private KYC or payout profile', async () => {
  const otherDb = testEnv.authenticatedContext('reader_b').firestore();
  const editorDb = testEnv.authenticatedContext('editor_mp').firestore();
  const ownerDb = testEnv.authenticatedContext('reader_a').firestore();

  await assertSucceeds(getDoc(doc(ownerDb, 'users', 'reader_a', 'private', 'kyc')));
  await assertFails(getDoc(doc(otherDb, 'users', 'reader_a', 'private', 'kyc')));
  await assertFails(getDoc(doc(otherDb, 'users', 'reader_a', 'private', 'payout_profile')));
  await assertFails(getDoc(doc(editorDb, 'users', 'reader_a', 'private', 'kyc')));
});

test('Four-way ledger isolation: even admin client cannot modify wallets, ledgers, points, trust, or audit logs', async () => {
  const readerDb = testEnv.authenticatedContext('reader_a').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  await assertSucceeds(getDoc(doc(readerDb, 'earning_wallets', 'reader_a')));
  await assertFails(updateDoc(doc(readerDb, 'earning_wallets', 'reader_a'), { availableBalancePaise: 99999999 }));
  await assertFails(updateDoc(doc(adminDb, 'earning_wallets', 'reader_a'), { availableBalancePaise: 99999999 }));

  await assertFails(
    setDoc(doc(adminDb, 'earning_ledgers', 'fake_entry'), {
      userId: 'reader_a',
      amountPaise: 100000,
      sourceType: 'referral_bonus',
    })
  );
  await assertFails(setDoc(doc(readerDb, 'performance_audit_logs', 'forged_1'), { actor_id: 'reader_a' }));
  await assertFails(setDoc(doc(adminDb, 'payment_records', 'fake_pay'), { status: 'captured' }));
  await assertFails(setDoc(doc(adminDb, 'skill_certificates', 'fake_cert'), { status: 'valid' }));
});

test('Regional ABAC: Bhopal reporter can read Bhopal application only, not Lucknow', async () => {
  const repDb = testEnv.authenticatedContext('reporter_mp').firestore();
  await assertSucceeds(getDoc(doc(repDb, 'vacancy_applications', 'app_bhopal_1')));
  await assertFails(getDoc(doc(repDb, 'vacancy_applications', 'app_lucknow_1')));
});

test('Unfiltered private list query denied; owner-filtered query allowed', async () => {
  const readerDb = testEnv.authenticatedContext('reader_a').firestore();
  await assertFails(getDocs(collection(readerDb, 'vacancy_applications')));
  await assertSucceeds(
    getDocs(query(collection(readerDb, 'vacancy_applications'), where('applicantUserId', '==', 'reader_a')))
  );
});

test('Skills Master Gate: enrolled learner reads paid module, unenrolled user denied', async () => {
  const enrolledDb = testEnv.authenticatedContext('reader_a').firestore();
  const otherDb = testEnv.authenticatedContext('reader_b').firestore();
  await assertSucceeds(getDoc(doc(enrolledDb, 'skill_courses', 'course_1', 'modules', 'mod_paid_1')));
  await assertFails(getDoc(doc(otherDb, 'skill_courses', 'course_1', 'modules', 'mod_paid_1')));
});

test('Storage rules: private KYC & contracts blocked from outsiders; SVG rejected', async () => {
  const ownerStorage = testEnv.authenticatedContext('reader_a').storage();
  const otherStorage = testEnv.authenticatedContext('reader_b').storage();
  const guestStorage = testEnv.unauthenticatedContext().storage();

  const jpgBytes = new Uint8Array([255, 216, 255, 224]);
  await assertSucceeds(uploadBytes(ref(ownerStorage, 'private/kyc/reader_a/pan.jpg'), jpgBytes, { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(ownerStorage, 'private/kyc/reader_a/xss.svg'), jpgBytes, { contentType: 'image/svg+xml' }));

  await assertSucceeds(getBytes(ref(ownerStorage, 'private/kyc/reader_a/pan.jpg')));
  await assertFails(getBytes(ref(otherStorage, 'private/kyc/reader_a/pan.jpg')));
  await assertFails(getBytes(ref(guestStorage, 'private/kyc/reader_a/pan.jpg')));

  await assertSucceeds(uploadBytes(ref(ownerStorage, 'private/contracts/contract_1/deliverable.pdf'), jpgBytes, { contentType: 'application/pdf' }));
  await assertSucceeds(getBytes(ref(otherStorage, 'private/contracts/contract_1/deliverable.pdf'))); // client_uid == reader_b
  await assertFails(getBytes(ref(guestStorage, 'private/contracts/contract_1/deliverable.pdf')));
});

test('Delete denied on immutable audit/financial records even for super_admin', async () => {
  const saDb = testEnv.authenticatedContext('super_admin_1').firestore();
  await assertFails(deleteDoc(doc(saDb, 'earning_wallets', 'reader_a')));
});
