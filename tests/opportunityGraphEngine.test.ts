import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeRegionalOpportunityGaps,
  computeUserRecommendations,
  createEmptyOpportunityPrefsStore,
  recordOpportunityFeedback,
} from '../server/opportunityGraphEngine';
import { createDefaultEcosystemState, upsertPassport } from '../server/ecosystemEngine';
import { createSeededMarketplaceStore } from '../server/marketplaceEngine';

test('opportunity graph recommends skill/geo matches with reasons and excludes own/private items', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();
  const prefs = createEmptyOpportunityPrefsStore();

  // Private passport of another user must never leak into supply gaps
  upsertPassport(eco, { uid: 'other-priv', role: 'user' }, {
    displayName: 'Hidden User',
    headline: 'Secret Video Editor',
    skills: ['video_editing'],
    stateId: 'rajasthan',
    districtName: 'Jaipur',
    visibility: 'private',
  });

  // Requesting user's own passport provides skills/region context
  upsertPassport(eco, { uid: 'u-1', role: 'user' }, {
    displayName: 'Meera',
    headline: 'Video Editor & Motion Artist',
    skills: ['video editing'],
    stateId: 'rajasthan',
    districtName: 'Jaipur',
    visibility: 'public',
  });

  // Add open marketplace work matching skill + district
  mkt.works['w-match'] = {
    id: 'w-match',
    clientUid: 'client-1',
    clientDisplayName: 'Jaipur News Desk',
    title: 'Short Reel Video Editing',
    description: 'Edit 5 Hindi news reels',
    category: 'video_editing' as any,
    workMode: 'remote',
    stateId: 'rajasthan',
    districtName: 'Jaipur',
    skillsRequired: ['video editing'],
    budgetMinPaise: 50000,
    budgetMaxPaise: 150000,
    agreedAmountPaise: null,
    agreedAmountHistory: [],
    deadlineDate: '2027-01-15',
    status: 'APPLICATIONS_OPEN',
    assignedFreelancerUid: null,
    assignedFreelancerName: null,
    assignedApplicationId: null,
    applicationsCount: 0,
    deliverablesCount: 0,
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Add user's own posted work (must NOT be recommended back to them)
  mkt.works['w-own'] = { ...mkt.works['w-match'], id: 'w-own', clientUid: 'u-1', title: 'My Own Work' };

  const res = computeUserRecommendations({
    uid: 'u-1',
    ecosystem: eco,
    marketplace: mkt,
    prefsStore: prefs,
  });

  assert.equal(res.dataType, 'actual_verified');
  assert.ok(res.disclaimer.toLowerCase().includes('do not guarantee'));
  const workIds = res.recommendations.filter((r) => r.itemType === 'work').map((r) => r.targetId);
  assert.ok(workIds.includes('w-match'));
  assert.ok(!workIds.includes('w-own'));
  const matchedWork = res.recommendations.find((r) => r.targetId === 'w-match')!;
  assert.ok(matchedWork.reasonsHi.length > 0 && matchedWork.reasonsEn.length > 0);
  assert.ok(matchedWork.matchScore >= 50 && matchedWork.matchScore <= 100);
});

test('opportunity feedback supports save/unsave/dismiss/restore per user', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();
  const prefs = createEmptyOpportunityPrefsStore();

  const first = computeUserRecommendations({ uid: 'u-2', ecosystem: eco, marketplace: mkt, prefsStore: prefs });
  assert.ok(first.recommendations.length > 0, 'seeded courses should appear');
  const target = first.recommendations[0];

  recordOpportunityFeedback(prefs, 'u-2', target.id, 'save');
  const afterSave = computeUserRecommendations({ uid: 'u-2', ecosystem: eco, marketplace: mkt, prefsStore: prefs });
  assert.equal(afterSave.recommendations[0].id, target.id);
  assert.equal(afterSave.recommendations[0].saved, true);

  recordOpportunityFeedback(prefs, 'u-2', target.id, 'dismiss');
  const afterDismiss = computeUserRecommendations({ uid: 'u-2', ecosystem: eco, marketplace: mkt, prefsStore: prefs });
  assert.equal(afterDismiss.recommendations.some((r) => r.id === target.id), false);

  recordOpportunityFeedback(prefs, 'u-2', target.id, 'restore');
  const afterRestore = computeUserRecommendations({ uid: 'u-2', ecosystem: eco, marketplace: mkt, prefsStore: prefs });
  assert.equal(afterRestore.recommendations.some((r) => r.id === target.id), true);
});

test('regional opportunity gaps suppress cells below minimum sample size of 5', () => {
  const eco = createDefaultEcosystemState();
  const mkt = createSeededMarketplaceStore();

  for (let i = 0; i < 3; i++) {
    eco.agriServiceRequests[`small-${i}`] = {
      id: `small-${i}`,
      farmerUid: `f-${i}`,
      serviceType: 'transport',
      details: 'Need tractor transport',
      stateId: 'goa',
      districtName: 'Panaji',
      status: 'open',
      createdAt: new Date().toISOString(),
    } as any;
  }
  for (let i = 0; i < 6; i++) {
    eco.agriServiceRequests[`large-${i}`] = {
      id: `large-${i}`,
      farmerUid: `f-l-${i}`,
      serviceType: 'packaging',
      details: 'Need grain bags',
      stateId: 'punjab',
      districtName: 'Ludhiana',
      status: 'open',
      createdAt: new Date().toISOString(),
    } as any;
  }

  const res = computeRegionalOpportunityGaps({ ecosystem: eco, marketplace: mkt });
  const goaCell = res.gaps.find((g) => g.stateId === 'goa');
  const punjabCell = res.gaps.find((g) => g.stateId === 'punjab');

  assert.ok(goaCell);
  assert.equal(goaCell!.suppressed, true);
  assert.equal(goaCell!.demandCount, 0);

  assert.ok(punjabCell);
  assert.equal(punjabCell!.suppressed, false);
  assert.equal(punjabCell!.demandCount, 6);
});
