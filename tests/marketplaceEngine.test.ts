import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptOrRejectWork,
  advanceCompletionAndSimulatedPayment,
  applyForWork,
  assignFreelancer,
  createSeededMarketplaceStore,
  createWorkPost,
  getWorkDetailForActor,
  listPublicWorks,
  MarketplaceActor,
  raiseDispute,
  requestAgreedAmountChange,
  requestRevision,
  resolveDispute,
  respondToAgreedAmountChange,
  shortlistApplicant,
  startAssignedWork,
  submitDeliverable,
  submitWorkFeedback,
  transitionWorkPostPublishStatus,
  validateDeliverableFiles,
} from '../server/marketplaceEngine';
import { WORK_CATEGORIES } from '../src/types/marketplace';

const client: MarketplaceActor = { uid: 'client_1', role: 'user', displayName: 'Client One' };
const freelancerA: MarketplaceActor = { uid: 'free_a', role: 'user', displayName: 'Freelancer A' };
const freelancerB: MarketplaceActor = { uid: 'free_b', role: 'user', displayName: 'Freelancer B' };
const outsider: MarketplaceActor = { uid: 'outsider', role: 'user', displayName: 'Outsider' };
const admin: MarketplaceActor = { uid: 'admin_1', role: 'admin', displayName: 'Admin One' };

test('17 required work categories are registered and seeded test listings exist', () => {
  assert.equal(WORK_CATEGORIES.length, 17);
  const store = createSeededMarketplaceStore();
  const page1 = listPublicWorks(store, { page: 1, limit: 4 });
  assert.equal(page1.total, 6);
  assert.equal(page1.items.length, 4);
  assert.equal(page1.totalPages, 2);
  assert.ok(page1.items.every((w) => w.isTestData === true));

  // Hyphen / underscore state filter tolerance
  const mp = listPublicWorks(store, { stateId: 'madhya_pradesh' });
  assert.equal(mp.total, 2);
  const mpHyphen = listPublicWorks(store, { stateId: 'madhya-pradesh' });
  assert.equal(mpHyphen.total, 2);
});

test('Full lifecycle DRAFT -> PUBLISHED -> APPLICATIONS_OPEN -> ASSIGNED -> IN_PROGRESS -> SUBMITTED -> REVISION_REQUESTED -> SUBMITTED -> ACCEPTED -> COMPLETED -> PAYMENT_PROCESSING -> PAID', () => {
  const store = createSeededMarketplaceStore();

  const post = createWorkPost(store, client, {
    title: 'District Agriculture Feature Story & Photos',
    description: 'Write a factual 900-word Hindi feature story with 5 original high-resolution photographs.',
    category: 'agriculture_services',
    workMode: 'field',
    stateId: 'madhya-pradesh',
    districtName: 'Sehore',
    skillsRequired: ['Hindi writing', 'Field photography'],
    budgetMinPaise: 200000,
    budgetMaxPaise: 350000,
    deadlineDate: '2027-02-01',
    initialStatus: 'DRAFT',
  });
  assert.equal(post.status, 'DRAFT');

  transitionWorkPostPublishStatus(store, client, post.id, 'PUBLISHED');
  assert.equal(post.status, 'PUBLISHED');

  // Cannot apply before APPLICATIONS_OPEN
  assert.throws(
    () =>
      applyForWork(store, freelancerA, post.id, {
        coverLetter: 'I have 5 years experience covering district agriculture beats.',
        quotedAmountPaise: 280000,
        estimatedDays: 5,
      }),
    /APPLICATIONS_CLOSED/
  );

  transitionWorkPostPublishStatus(store, client, post.id, 'APPLICATIONS_OPEN');
  assert.equal(post.status, 'APPLICATIONS_OPEN');

  const appA = applyForWork(store, freelancerA, post.id, {
    coverLetter: 'I have 5 years experience covering district agriculture beats.',
    quotedAmountPaise: 280000,
    estimatedDays: 5,
    portfolioUrl: 'https://example.com/portfolio-a',
  });
  const appB = applyForWork(store, freelancerB, post.id, {
    coverLetter: 'Experienced rural photojournalist available across Sehore district.',
    quotedAmountPaise: 300000,
    estimatedDays: 4,
  });

  // Duplicate application blocked
  assert.throws(
    () =>
      applyForWork(store, freelancerA, post.id, {
        coverLetter: 'Trying to apply a second time for the same work post.',
        quotedAmountPaise: 250000,
        estimatedDays: 3,
      }),
    /DUPLICATE_APPLICATION/
  );

  // Outsider cannot shortlist or assign
  assert.throws(() => shortlistApplicant(store, outsider, post.id, appA.id), /FORBIDDEN/);
  assert.throws(() => assignFreelancer(store, outsider, post.id, appA.id), /FORBIDDEN/);

  shortlistApplicant(store, client, post.id, appA.id, 'Strong portfolio');
  assert.equal(appA.status, 'shortlisted');

  assignFreelancer(store, client, post.id, appA.id);
  assert.equal(post.status, 'ASSIGNED');
  assert.equal(post.agreedAmountPaise, 280000);
  assert.equal(store.applications[appA.id].status, 'assigned');
  assert.equal(store.applications[appB.id].status, 'rejected');

  startAssignedWork(store, freelancerA, post.id);
  assert.equal(post.status, 'IN_PROGRESS');

  submitDeliverable(store, freelancerA, post.id, {
    summary: 'Submitted draft v1 Hindi article and 5 raw JPEG photos.',
    files: [{ name: 'story_v1.pdf', mimeType: 'application/pdf', sizeBytes: 420_000 }],
  });
  assert.equal(post.status, 'SUBMITTED');

  // Freelancer cannot accept or review their own deliverable
  assert.throws(
    () => acceptOrRejectWork(store, freelancerA, post.id, 'accept', 'Self approve'),
    /FORBIDDEN_SELF_ACCEPT/
  );
  assert.throws(
    () => requestRevision(store, freelancerA, post.id, 'Self revision'),
    /FORBIDDEN/
  );

  requestRevision(store, client, post.id, 'Please add farmer quote and compress photos under 2 MB.');
  assert.equal(post.status, 'REVISION_REQUESTED');

  submitDeliverable(store, freelancerA, post.id, {
    summary: 'Submitted revised v2 article with verified farmer quotes and optimized photos.',
    files: [{ name: 'story_v2.pdf', mimeType: 'application/pdf', sizeBytes: 380_000 }],
  });
  assert.equal(post.status, 'SUBMITTED');
  assert.equal(post.deliverablesCount, 2);

  acceptOrRejectWork(store, client, post.id, 'accept', 'Clean reporting and quotes verified.');
  assert.equal(post.status, 'ACCEPTED');

  // Feedback blocked before COMPLETED
  assert.throws(() => submitWorkFeedback(store, client, post.id, 5, 'Too early'), /INVALID_STATE/);

  advanceCompletionAndSimulatedPayment(store, client, post.id, 'COMPLETED');
  assert.equal(post.status, 'COMPLETED');

  advanceCompletionAndSimulatedPayment(store, client, post.id, 'PAYMENT_PROCESSING');
  assert.equal(post.status, 'PAYMENT_PROCESSING');

  // Non-admin cannot mark simulated settlement PAID
  assert.throws(() => advanceCompletionAndSimulatedPayment(store, client, post.id, 'PAID'), /FORBIDDEN/);
  advanceCompletionAndSimulatedPayment(store, admin, post.id, 'PAID');
  assert.equal(post.status, 'PAID');

  // Both parties can submit feedback after completion
  const fb = submitWorkFeedback(store, client, post.id, 5, 'Timely delivery and accurate ground report.');
  assert.equal(fb.rating, 5);
});

test('Agreed payment amount cannot be changed unilaterally — requires mutual agreement', () => {
  const store = createSeededMarketplaceStore();
  const work = store.works['work_seed_01'];
  const app = applyForWork(store, freelancerA, work.id, {
    coverLetter: 'Ready for Bhopal civic drainage reporting with camera gear.',
    quotedAmountPaise: 300000,
    estimatedDays: 3,
  });
  assignFreelancer(store, { uid: work.clientUid, role: 'user' }, work.id, app.id);
  assert.equal(work.agreedAmountPaise, 300000);

  requestAgreedAmountChange(
    store,
    { uid: work.clientUid, role: 'user' },
    work.id,
    350000,
    'Added extra ward coverage and evening interviews.'
  );
  const rev = work.agreedAmountHistory[0];
  assert.equal(work.agreedAmountPaise, 300000); // unchanged until counterparty agrees

  // Requester cannot self-approve
  assert.throws(
    () =>
      respondToAgreedAmountChange(
        store,
        { uid: work.clientUid, role: 'user' },
        work.id,
        rev.id,
        'accept'
      ),
    /FORBIDDEN/
  );

  respondToAgreedAmountChange(store, freelancerA, work.id, rev.id, 'accept');
  assert.equal(work.agreedAmountPaise, 350000);
});

test('Deliverable file validation blocks unsafe MIME types, oversized files, and >5 attachments', () => {
  assert.throws(
    () => validateDeliverableFiles([{ name: 'bad.exe', mimeType: 'application/x-msdownload', sizeBytes: 1024 }]),
    /INVALID_FILE_TYPE/
  );
  assert.throws(
    () => validateDeliverableFiles([{ name: 'huge.mp4', mimeType: 'video/mp4', sizeBytes: 20 * 1024 * 1024 }]),
    /INVALID_FILE_SIZE/
  );
  assert.throws(
    () =>
      validateDeliverableFiles(
        Array.from({ length: 6 }, (_, i) => ({ name: `f${i}.pdf`, mimeType: 'application/pdf', sizeBytes: 1000 }))
      ),
    /TOO_MANY_FILES/
  );
  const ok = validateDeliverableFiles([{ name: 'report.pdf', mimeType: 'application/pdf', sizeBytes: 2000 }]);
  assert.equal(ok.length, 1);
});

test('Privacy isolation and dispute resolution enforce strict role checks', () => {
  const store = createSeededMarketplaceStore();
  const work = store.works['work_seed_02'];
  const appA = applyForWork(store, freelancerA, work.id, {
    coverLetter: 'Product photography studio with lighting setup in Indore.',
    quotedAmountPaise: 420000,
    estimatedDays: 4,
  });
  applyForWork(store, freelancerB, work.id, {
    coverLetter: 'Commercial photographer available for organic pack shoots.',
    quotedAmountPaise: 450000,
    estimatedDays: 5,
  });

  // Public anonymous detail strips history and hides applicants
  const pubView = getWorkDetailForActor(store, work.id, null);
  assert.equal('history' in pubView.work, false);
  assert.equal(pubView.applications.length, 0);

  // Applicant only sees their own application
  const freeView = getWorkDetailForActor(store, work.id, freelancerA);
  assert.equal(freeView.applications.length, 1);
  assert.equal(freeView.applications[0].applicantUid, freelancerA.uid);

  // Assign & raise dispute
  assignFreelancer(store, { uid: work.clientUid, role: 'user' }, work.id, appA.id);
  const { dispute } = raiseDispute(
    store,
    freelancerA,
    work.id,
    'Client changed pack count from 25 to 40 after assignment.',
    'https://example.com/chat-log'
  );
  assert.equal(work.status, 'DISPUTED');

  // Non-admin cannot resolve dispute
  assert.throws(
    () => resolveDispute(store, freelancerA, dispute.id, 'resolved_freelancer', 'Self resolving'),
    /FORBIDDEN/
  );

  // Admin resolves dispute
  resolveDispute(store, admin, dispute.id, 'resolved_freelancer', 'Verified scope expansion; moving to settlement.');
  assert.equal(dispute.status, 'resolved_freelancer');
  assert.equal(work.status, 'PAYMENT_PROCESSING');
});
