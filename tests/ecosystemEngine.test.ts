import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultEcosystemState,
  createBusinessProfile,
  addBusinessProduct,
  setBusinessVerification,
  createInquiry,
  addBusinessReview,
  listBusinesses,
  createFarmerProduct,
  listFarmerProducts,
  createAgriServiceRequest,
  enrollInCourse,
  completeCourseModule,
  verifySkillCertificate,
  computeOpportunityIntelligence,
  upsertPassport,
  getPublicPassportByHandle,
  openSupportDispute,
  decideSupportDispute,
  appealSupportDispute,
  unifiedEcosystemSearch,
  runNewsroomAssist,
  type EcosystemActor,
} from '../server/ecosystemEngine.js';

const ownerActor: EcosystemActor = { uid: 'biz-owner-1', role: 'user', displayName: 'Asha Traders' };
const customerActor: EcosystemActor = { uid: 'cust-1', role: 'user', displayName: 'Ravi Kumar' };
const adminActor: EcosystemActor = { uid: 'admin-1', role: 'admin', displayName: 'Desk Admin' };
const farmerActor: EcosystemActor = { uid: 'farmer-1', role: 'user', displayName: 'Mohan Patel' };

test('business profile blocks self-verification, blocks self-review, enforces owner-only product edits', () => {
  const state = createDefaultEcosystemState();
  const biz = createBusinessProfile(state, ownerActor, {
    businessName: 'Narmada Solar Pumps',
    category: 'Solar & Agri Tech',
    description: 'Rooftop and irrigation solar pump installation and maintenance.',
    stateId: 'madhya-pradesh',
    districtName: 'Hoshangabad',
  });

  // Never self-verified at creation
  assert.equal(biz.verificationStatus, 'unverified');

  // Non-admin cannot mark verified
  assert.throws(() => setBusinessVerification(state, ownerActor, biz.id, 'verified'), /FORBIDDEN_ADMIN_ONLY/);
  // Owner may request pending verification
  setBusinessVerification(state, ownerActor, biz.id, 'pending');
  assert.equal(biz.verificationStatus, 'pending');
  // Admin can verify
  setBusinessVerification(state, adminActor, biz.id, 'verified');
  assert.equal(biz.verificationStatus, 'verified');

  // Non-owner cannot add product
  assert.throws(
    () => addBusinessProduct(state, customerActor, biz.id, { name: 'Fake Item', priceInr: 100 }),
    /FORBIDDEN_NOT_OWNER/
  );
  const product = addBusinessProduct(state, ownerActor, biz.id, { name: '5HP Solar Pump', priceInr: 85000 });
  assert.equal(product.priceInr, 85000);

  // Self-review blocked
  assert.throws(() => addBusinessReview(state, ownerActor, biz.id, 5, 'Best shop ever!'), /SELF_REVIEW_FORBIDDEN/);
  // Valid customer review succeeds
  addBusinessReview(state, customerActor, biz.id, 4, 'Timely installation and clear quote.');
  assert.equal(biz.ratingCount, 1);
  assert.equal(biz.ratingSum, 4);

  // Inquiry works and business appears in verified filter
  const inq = createInquiry(state, customerActor, 'business', biz.id, 'Need a quote for 5HP pump.');
  assert.equal(inq.ownerUid, ownerActor.uid);
  const filtered = listBusinesses(state, { verifiedOnly: true, q: 'Narmada' });
  assert.equal(filtered.total, 1);
});

test('farmer digital market includes disclaimer and validates agri service requests', () => {
  const state = createDefaultEcosystemState();
  const crop = createFarmerProduct(state, farmerActor, {
    cropName: 'Kala Namak Rice',
    category: 'grains',
    quantityValue: 40,
    quantityUnit: 'quintal',
    indicativePriceMinInr: 4200,
    indicativePriceMaxInr: 4800,
    stateId: 'uttar-pradesh',
    districtName: 'Siddharthnagar',
  });
  assert.equal(crop.farmerUid, farmerActor.uid);

  const list = listFarmerProducts(state, { stateId: 'uttar-pradesh', q: 'Kala Namak' });
  assert.equal(list.total, 1);
  assert.match(list.disclaimer, /no buyer.*guaranteed/i);

  assert.throws(
    () => createAgriServiceRequest(state, farmerActor, { serviceType: 'invalid', details: 'Need help' }),
    /INVALID_SERVICE_REQUEST/
  );
  const req = createAgriServiceRequest(state, farmerActor, {
    serviceType: 'transport',
    details: 'Need mini truck for 40 quintal wheat to Bhopal mandi.',
    stateId: 'madhya-pradesh',
    districtName: 'Sehore',
  });
  assert.equal(req.status, 'open');
});

test('skills courses track module completion, issue certificate, and verify with minimal PII', () => {
  const state = createDefaultEcosystemState();
  const courseId = Object.keys(state.courses)[0];
  const course = state.courses[courseId];
  assert.ok(course && course.modules.length >= 2);

  const enrollment = enrollInCourse(state, customerActor, courseId);
  assert.equal(enrollment.progressPercent, 0);

  let issuedCode: string | undefined;
  for (const mod of course.modules) {
    const res = completeCourseModule(state, customerActor, courseId, mod.id);
    if (res.certificate) issuedCode = res.certificate.code;
  }
  assert.ok(issuedCode, 'Certificate should be issued at 100% completion');

  const verified = verifySkillCertificate(state, issuedCode!);
  assert.equal(verified.valid, true);
  assert.equal(verified.holderDisplayName, customerActor.displayName);
  // Zero private fields leaked
  assert.equal('holderUid' in verified, false);
  assert.equal('email' in verified, false);
  assert.equal('phone' in verified, false);

  const invalid = verifySkillCertificate(state, 'VRT-SKL-DOESNOTEXIST');
  assert.equal(invalid.valid, false);
});

test('opportunity intelligence suppresses public state cells below sampleSize >= 5', () => {
  const state = createDefaultEcosystemState();
  // Create a fresh state with only 1 business in Goa so sampleSize < 5
  const smallBiz = createBusinessProfile(state, ownerActor, {
    businessName: 'Coastal Digital Studio',
    category: 'Media',
    description: 'Local photography and editing.',
    stateId: 'goa',
    districtName: 'North Goa',
  });
  assert.ok(smallBiz.id);

  const intel = computeOpportunityIntelligence(state, {
    openGigsCount: 2,
    completedGigsCount: 1,
    byState: { goa: 1, 'uttar-pradesh': 6 },
  });
  assert.equal(intel.privacyThreshold, 5);
  assert.equal(intel.isEstimate, false);

  const goaCell = intel.regionalBreakdown.find((r) => r.stateId === 'goa');
  assert.ok(goaCell);
  assert.equal(goaCell.suppressed, true);
  assert.equal(goaCell.metrics, null);

  const upCell = intel.regionalBreakdown.find((r) => r.stateId === 'uttar-pradesh');
  assert.ok(upCell);
  assert.equal(upCell.suppressed, false);
  assert.ok(upCell.metrics);
});

test('reputation passport respects private visibility and leaks zero PII/earnings', () => {
  const state = createDefaultEcosystemState();
  const passport = upsertPassport(state, customerActor, {
    displayName: 'Ravi Kumar',
    headline: 'Field Photographer & Editor',
    skills: ['Photography', 'Hindi Editing'],
    stateId: 'madhya-pradesh',
    districtName: 'Bhopal',
    visibility: 'public',
  });

  const pub = getPublicPassportByHandle(state, passport.handle, () => 7);
  assert.ok(pub);
  assert.equal(pub.completedAssignmentsCount, 7);
  assert.equal('uid' in pub, false);
  assert.equal('email' in pub, false);
  assert.equal('earnings' in pub, false);

  // Switching to private hides public view
  upsertPassport(state, customerActor, { visibility: 'private' });
  assert.equal(getPublicPassportByHandle(state, passport.handle, () => 7), null);
});

test('unified dispute workflow enforces admin-only decisions and complainant-only appeals', () => {
  const state = createDefaultEcosystemState();
  const ticket = openSupportDispute(state, customerActor, {
    category: 'incomplete_work',
    relatedEntityType: 'assignment',
    relatedEntityId: 'gig-101',
    summary: 'Delivered files were missing final approved graphics as agreed.',
  });
  assert.equal(ticket.status, 'SUBMITTED');

  // Cannot appeal before decision
  assert.throws(
    () => appealSupportDispute(state, customerActor, ticket.id, 'Requesting reconsideration of complaint.'),
    /APPEAL_ONLY_AFTER_DECISION/
  );
  // Non-admin cannot issue decision
  assert.throws(
    () => decideSupportDispute(state, customerActor, ticket.id, 'Self approved decision', 'DECISION_ISSUED'),
    /FORBIDDEN_REVIEWER_ONLY/
  );

  // Admin issues decision
  decideSupportDispute(state, adminActor, ticket.id, 'Reviewed files; partial rework requested.', 'DECISION_ISSUED');
  assert.equal(ticket.status, 'DECISION_ISSUED');

  // Third party cannot appeal
  assert.throws(
    () => appealSupportDispute(state, ownerActor, ticket.id, 'Trying to appeal someone else ticket.'),
    /FORBIDDEN_NOT_COMPLAINANT/
  );
  // Complainant appeals validly
  appealSupportDispute(state, customerActor, ticket.id, 'Uploading additional timestamped evidence for appeal review.');
  assert.equal(ticket.status, 'APPEALED');
  assert.equal(ticket.auditTrail.length, 3);
});

test('unified smart search paginates results and excludes private passports', () => {
  const state = createDefaultEcosystemState();
  upsertPassport(state, ownerActor, {
    displayName: 'Hidden User Alpha',
    visibility: 'private',
    stateId: 'madhya-pradesh',
    districtName: 'Bhopal',
  });
  upsertPassport(state, customerActor, {
    displayName: 'Public Reporter Beta',
    visibility: 'public',
    stateId: 'madhya-pradesh',
    districtName: 'Bhopal',
  });

  const privSearch = unifiedEcosystemSearch(state, { q: 'Hidden User Alpha', type: 'passport' });
  assert.equal(privSearch.total, 0);

  const pubSearch = unifiedEcosystemSearch(state, { q: 'Public Reporter Beta', type: 'passport' });
  assert.equal(pubSearch.total, 1);

  const paged = unifiedEcosystemSearch(state, { page: 1, limit: 2 });
  assert.ok(paged.items.length <= 2);
  assert.ok(paged.totalPages >= 1);
});

test('editorial newsroom assist enforces human approval flag and flags duplicates/unverified wording', () => {
  const result = runNewsroomAssist({
    title: 'भोपाल में नई मेट्रो लाइन ट्रायल शुरू',
    body: 'वायरल मैसेज में बताया जा रहा है कि कल से ट्रेन चलेगी। सूत्रों के अनुसार सब तैयार है।',
    existingTitles: ['भोपाल में नई मेट्रो लाइन ट्रायल शुरू हुई'],
  });

  assert.equal(result.isAiSuggestion, true);
  assert.equal(result.humanEditorialApprovalRequired, true);
  assert.ok(result.duplicateAlerts.length >= 1, 'Expected duplicate alert for near-identical headline');
  assert.ok(result.factCheckFlags.length >= 2, 'Expected fact-check flags for viral wording, missing numbers, short copy');
  assert.equal(result.suggestedHeadlines.length, 3);
});
