import assert from 'node:assert/strict';
import test from 'node:test';

// Lightweight in-memory localStorage & window mock for Node test runtime
const memoryStore = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (key: string) => memoryStore.get(key) ?? null,
  setItem: (key: string, val: string) => {
    memoryStore.set(key, String(val));
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => {
    memoryStore.clear();
  },
};
(globalThis as any).window = {
  dispatchEvent: () => true,
};
(globalThis as any).CustomEvent = class {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

import {
  canManageVigyapan,
  getEffectiveVigyapanStatus,
  isVigyapanLive,
} from '../src/types/vigyapan';
import {
  DEFAULT_RATE_CARD,
  approveAndPublishVigyapan,
  calculateVigyapanPricing,
  getAllVigyapan,
  getLiveAdsForPlacement,
  getPublishedClassifieds,
  getVigyapanFinancialSummary,
  renewVigyapan,
  replaceVigyapanInSlot,
  setVigyapanStatus,
  submitVigyapan,
  updateRateCard,
  updateVigyapan,
} from '../src/services/vigyapanService';

const superAdmin = { uid: 'sa-1', name: 'Super Admin', email: 'superadmin@vartenora.com', role: 'super_admin' as const };
const admin = { uid: 'ad-1', name: 'Portal Admin', email: 'admin@vartenora.com', role: 'admin' as const };
const owner = { uid: 'user-owner-1', name: 'Ramesh Owner', email: 'ramesh@example.com', role: 'user' as const };
const otherUser = { uid: 'user-other-2', name: 'Suresh Other', email: 'suresh@example.com', role: 'user' as const };

function resetStore() {
  memoryStore.clear();
}

test('canManageVigyapan enforces strict owner, admin, and super_admin authority', () => {
  const userAd = {
    submittedByUid: owner.uid,
    submittedByEmail: owner.email,
    submittedByRole: 'user' as const,
  };
  const saAd = {
    submittedByUid: superAdmin.uid,
    submittedByEmail: superAdmin.email,
    submittedByRole: 'super_admin' as const,
  };

  assert.equal(canManageVigyapan(userAd, owner), true);
  assert.equal(canManageVigyapan(userAd, otherUser), false);
  assert.equal(canManageVigyapan(userAd, admin), true);
  assert.equal(canManageVigyapan(userAd, superAdmin), true);
  assert.equal(canManageVigyapan(saAd, admin), false);
  assert.equal(canManageVigyapan(saAd, superAdmin), true);
});

test('pause and close immediately remove ad from live placement & classifieds getters', () => {
  resetStore();
  const created = submitVigyapan({
    title: 'Header Banner Test Ad',
    description: 'Testing live banner stop lifecycle',
    category: 'business',
    placement: 'header_banner',
    adFormat: 'image_text',
    isFeatured: true,
    advertiserName: 'Test Corp',
    advertiserPhone: '9876543210',
    geoScope: 'national',
    durationDays: 7,
    paymentStatus: 'paid_verified',
    submittedByUid: owner.uid,
    submittedByName: owner.name,
    submittedByEmail: owner.email,
    submittedByRole: 'user',
  });

  approveAndPublishVigyapan(created.id, admin, 'Approved for test');
  assert.ok(getLiveAdsForPlacement('header_banner').some((a) => a.id === created.id));
  assert.ok(getPublishedClassifieds().some((a) => a.id === created.id));

  // Unauthorized user cannot stop someone else's ad
  assert.throws(() => setVigyapanStatus(created.id, 'closed', otherUser));

  // Owner pauses ad
  const paused = setVigyapanStatus(created.id, 'paused', owner, 'अस्थायी रोक');
  assert.equal(paused.status, 'paused');
  assert.equal(getLiveAdsForPlacement('header_banner').some((a) => a.id === created.id), false);
  assert.equal(getPublishedClassifieds().some((a) => a.id === created.id), false);

  // Admin resumes ad, then closes it
  setVigyapanStatus(created.id, 'approved', admin);
  assert.ok(getLiveAdsForPlacement('header_banner').some((a) => a.id === created.id));

  const closed = setVigyapanStatus(created.id, 'closed', owner, 'अभियान पूर्ण');
  assert.equal(closed.status, 'closed');
  assert.ok(closed.closedAt);
  assert.equal(getLiveAdsForPlacement('header_banner').some((a) => a.id === created.id), false);
  assert.equal(getPublishedClassifieds().some((a) => a.id === created.id), false);
});

test('editing a live ad by non-admin re-routes to pending_review; admin edit stays live', () => {
  resetStore();
  const created = submitVigyapan({
    title: 'Original Title',
    description: 'Original desc',
    category: 'jobs',
    placement: 'sidebar',
    adFormat: 'text',
    isFeatured: false,
    advertiserName: 'Acme Jobs',
    advertiserPhone: '9000000001',
    geoScope: 'national',
    durationDays: 5,
    paymentStatus: 'advance_paid',
    submittedByUid: owner.uid,
    submittedByName: owner.name,
    submittedByEmail: owner.email,
    submittedByRole: 'user',
  });
  approveAndPublishVigyapan(created.id, admin);

  const editedByOwner = updateVigyapan(
    created.id,
    { title: 'Updated by Owner', adFormat: 'image_text' },
    owner
  );
  assert.equal(editedByOwner.title, 'Updated by Owner');
  assert.equal(editedByOwner.adFormat, 'image_text');
  assert.equal(editedByOwner.status, 'pending_review');
  assert.equal(editedByOwner.editCount, 1);

  approveAndPublishVigyapan(created.id, admin);
  const editedByAdmin = updateVigyapan(
    created.id,
    { title: 'Updated by Admin Live', durationDays: 10 },
    admin
  );
  assert.equal(editedByAdmin.title, 'Updated by Admin Live');
  assert.equal(editedByAdmin.status, 'approved');
  assert.equal(editedByAdmin.durationDays, 10);
});

test('expired ad is detected accurately and hidden from live display until renewed', () => {
  resetStore();
  const created = submitVigyapan({
    title: 'Expiring Ad',
    description: 'Will expire shortly',
    category: 'education',
    placement: 'footer',
    adFormat: 'text',
    isFeatured: false,
    advertiserName: 'Coach Hub',
    advertiserPhone: '9111111111',
    geoScope: 'national',
    durationDays: 3,
    paymentStatus: 'paid_verified',
    submittedByUid: owner.uid,
    submittedByName: owner.name,
    submittedByEmail: owner.email,
    submittedByRole: 'user',
  });
  approveAndPublishVigyapan(created.id, admin);

  // Move endDate into the past
  const pastIso = new Date(Date.now() - 86400000 * 2).toISOString();
  const expired = updateVigyapan(created.id, { endDate: pastIso }, admin);
  assert.equal(getEffectiveVigyapanStatus(expired), 'expired');
  assert.equal(isVigyapanLive(expired), false);
  assert.equal(getLiveAdsForPlacement('footer').some((a) => a.id === created.id), false);

  // Admin renews it for 7 days -> immediately live again
  const renewed = renewVigyapan(created.id, 7, admin);
  assert.equal(renewed.status, 'approved');
  assert.equal(isVigyapanLive(renewed), true);
  assert.ok(getLiveAdsForPlacement('footer').some((a) => a.id === created.id));
});

test('replaceVigyapanInSlot closes old ad and publishes replacement in the exact same placement', () => {
  resetStore();
  const oldAd = submitVigyapan({
    title: 'Old Expired Sidebar Ad',
    description: 'First campaign',
    category: 'vehicles',
    placement: 'sidebar',
    adFormat: 'image_text',
    isFeatured: false,
    advertiserName: 'Old Auto',
    advertiserPhone: '9222222222',
    geoScope: 'national',
    durationDays: 7,
    paymentStatus: 'paid_verified',
    submittedByUid: admin.uid,
    submittedByName: admin.name,
    submittedByEmail: admin.email,
    submittedByRole: 'admin',
    autoPublishIfAdmin: true,
  });

  const { closedOld, createdNew } = replaceVigyapanInSlot(
    oldAd.id,
    {
      title: 'New Replacement Sidebar Ad',
      description: 'Second campaign taking exact same slot',
      category: 'property',
      placement: 'sidebar',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'New Builders',
      advertiserPhone: '9333333333',
      geoScope: 'national',
      durationDays: 14,
      paymentStatus: 'paid_verified',
      submittedByUid: admin.uid,
      submittedByName: admin.name,
      submittedByEmail: admin.email,
      submittedByRole: 'admin',
    },
    admin
  );

  assert.equal(closedOld.status, 'closed');
  assert.equal(closedOld.replacedById, createdNew.id);
  assert.equal(closedOld.replacedByRef, createdNew.referenceCode);

  assert.equal(createdNew.status, 'approved');
  assert.equal(createdNew.placement, 'sidebar');
  assert.equal(createdNew.replacedFromId, oldAd.id);
  assert.equal(createdNew.replacedFromRef, oldAd.referenceCode);

  const sidebarLive = getLiveAdsForPlacement('sidebar');
  assert.equal(sidebarLive.some((a) => a.id === oldAd.id), false);
  assert.equal(sidebarLive.some((a) => a.id === createdNew.id), true);
});

test('edited seeded vig-seed-* ad preserves closed status & format change on reload', () => {
  resetStore();
  const seededFirst = getAllVigyapan().find((a) => a.id.startsWith('vig-seed-') && a.adFormat !== 'text');
  assert.ok(seededFirst, 'expected at least one seeded non-text vigyapan');

  const edited = updateVigyapan(
    seededFirst!.id,
    { title: 'Updated Seeded Headline', adFormat: 'text' },
    superAdmin
  );
  setVigyapanStatus(edited.id, 'closed', superAdmin, 'बंद किया गया');

  const reloaded = getAllVigyapan().find((a) => a.id === seededFirst!.id);
  assert.ok(reloaded);
  assert.equal(reloaded!.title, 'Updated Seeded Headline');
  assert.equal(reloaded!.adFormat, 'text');
  assert.equal(reloaded!.status, 'closed');
  assert.equal(getPublishedClassifieds().some((a) => a.id === seededFirst!.id), false);
});

test('calculateVigyapanPricing balances every component exactly and clamps invalid inputs', () => {
  const snap = calculateVigyapanPricing(
    'sidebar',
    'property',
    10,
    'reporter',
    DEFAULT_RATE_CARD,
    true,
    'video_text'
  );
  const subtotalDaily = snap.dailyRate * snap.durationDays;
  assert.equal(
    subtotalDaily + (snap.categorySurchargeAmount ?? 0) + (snap.formatAddonAmount ?? 0) + snap.featuredAddonAmount,
    snap.baseAmount
  );
  assert.equal(snap.baseAmount + snap.gstAmount, snap.grossTotal);
  assert.equal(snap.commissionAmount + snap.netPortalRevenue, snap.baseAmount);

  // Invalid negative / NaN values clamp cleanly without NaN
  const clampedCard = updateRateCard(
    {
      ...DEFAULT_RATE_CARD,
      dailyRates: { ...DEFAULT_RATE_CARD.dailyRates, sidebar: -500, header_banner: Number.NaN },
      formatAddonDaily: { text: -10, image_text: Number.NaN, video_text: -200 },
      featuredAddonDaily: -100,
      gstPct: 99,
      commissionPctByRole: { ...DEFAULT_RATE_CARD.commissionPctByRole, reporter: 95, user: -5 },
    },
    'QA Test'
  );
  assert.equal(clampedCard.dailyRates.sidebar, 0);
  assert.equal(clampedCard.dailyRates.header_banner, DEFAULT_RATE_CARD.dailyRates.header_banner);
  assert.equal(clampedCard.formatAddonDaily.text, 0);
  assert.equal(clampedCard.formatAddonDaily.image_text, 250);
  assert.equal(clampedCard.formatAddonDaily.video_text, 0);
  assert.equal(clampedCard.featuredAddonDaily, 0);
  assert.equal(clampedCard.gstPct, 28);
  assert.equal(clampedCard.commissionPctByRole.reporter, 60);
  assert.equal(clampedCard.commissionPctByRole.user, 0);

  const clampedSnap = calculateVigyapanPricing('sidebar', 'jobs', Number.NaN, 'reporter', clampedCard, true, 'text');
  assert.equal(clampedSnap.durationDays, 1);
  assert.ok(Number.isFinite(clampedSnap.grossTotal));
  assert.ok(Number.isFinite(clampedSnap.netPortalRevenue));
});

test('getVigyapanFinancialSummary separates expired, paused, closed, and liveAds accurately', () => {
  resetStore();
  const basePayload = {
    description: 'Summary test campaign',
    category: 'business' as const,
    placement: 'classified_only' as const,
    adFormat: 'text' as const,
    isFeatured: false,
    advertiserName: 'Summary Biz',
    advertiserPhone: '9000000009',
    geoScope: 'national' as const,
    durationDays: 5,
    paymentStatus: 'paid_verified' as const,
    submittedByUid: owner.uid,
    submittedByName: owner.name,
    submittedByEmail: owner.email,
    submittedByRole: 'user' as const,
  };

  const liveAd = submitVigyapan({ ...basePayload, title: 'Live One' });
  approveAndPublishVigyapan(liveAd.id, admin);

  const expAd = submitVigyapan({ ...basePayload, title: 'Expired One' });
  approveAndPublishVigyapan(expAd.id, admin);
  updateVigyapan(expAd.id, { endDate: new Date(Date.now() - 86400000 * 3).toISOString() }, admin);

  const pausedAd = submitVigyapan({ ...basePayload, title: 'Paused One' });
  approveAndPublishVigyapan(pausedAd.id, admin);
  setVigyapanStatus(pausedAd.id, 'paused', admin);

  const closedAd = submitVigyapan({ ...basePayload, title: 'Closed One' });
  approveAndPublishVigyapan(closedAd.id, admin);
  setVigyapanStatus(closedAd.id, 'closed', admin);

  const pendingAd = submitVigyapan({ ...basePayload, title: 'Pending One' });
  assert.ok(pendingAd.id);

  const list = [liveAd, expAd, pausedAd, closedAd, pendingAd].map(
    (x) => getAllVigyapan().find((row) => row.id === x.id)!
  );
  const summary = getVigyapanFinancialSummary(list);
  assert.equal(summary.totalAds, 5);
  assert.equal(summary.liveAds, 1);
  assert.equal(summary.expiredAds, 1);
  assert.equal(summary.pausedAds, 1);
  assert.equal(summary.closedAds, 1);
  assert.equal(summary.pendingAds, 1);
  assert.equal(
    summary.liveAds +
      summary.pendingAds +
      summary.endorsedAds +
      summary.revisionAds +
      summary.rejectedAds +
      summary.pausedAds +
      summary.closedAds +
      summary.expiredAds,
    summary.totalAds
  );
  assert.equal(summary.baseRevenue + summary.gstCollected, summary.grossRevenue);
  assert.equal(summary.totalCommission + summary.netPortalEarnings, summary.baseRevenue);
});

