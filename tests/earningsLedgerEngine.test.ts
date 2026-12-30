import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approveEarningsPayable,
  assertNoForbiddenPaymentCredentials,
  createEmptyEarningsStore,
  createEarningsRecord,
  getEarningsRecordForActor,
  listEarningsForActor,
  markEarningsPaid,
  markEarningsProcessing,
  openEarningsDispute,
  recordEarningsAdjustment,
  recordEarningsRefund,
  resolveEarningsDispute,
} from '../server/earningsLedgerEngine';
import { NO_ESCROW_WALLET_NOTICE } from '../src/types/earnings';

const FINANCE_ADMIN = { uid: 'fin-admin-1', role: 'finance_operator' as const };
const SUPER_ADMIN = { uid: 'super-1', role: 'super_admin' as const };
const PAYEE = { uid: 'freelancer-1', role: 'user' as const };
const OTHER_USER = { uid: 'freelancer-2', role: 'user' as const };

test('1. Integer-paise fee math, append-only history, and no-escrow notice', () => {
  assert.match(NO_ESCROW_WALLET_NOTICE, /no escrow, stored-value wallet/i);
  const store = createEmptyEarningsStore(); // 10% default fee (1000 bps)

  const rec = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_rec_001',
    payeeUid: PAYEE.uid,
    workId: 'work_101',
    workTitle: 'District Election Ground Report',
    agreedAmountPaise: 250000, // ₹2,500.00
  });

  assert.equal(rec.agreedAmountPaise, 250000);
  assert.equal(rec.platformFeeBps, 1000);
  assert.equal(rec.platformFeePaise, 25000); // ₹250.00
  assert.equal(rec.grossPayablePaise, 225000); // ₹2,250.00
  assert.equal(rec.approvedPayablePaise, 0);
  assert.equal(rec.status, 'unpaid');
  assert.equal(store.transactions.length, 2); // agreed_recorded + fee_assessed
  assert.equal(store.transactions[0].type, 'agreed_recorded');
  assert.equal(store.transactions[1].type, 'fee_assessed');
  assert.equal(store.transactions[1].amountPaise, -25000);
});

test('2. Rejects forbidden raw payment credentials anywhere in payload', () => {
  const store = createEmptyEarningsStore();
  for (const key of ['upiPin', 'bankPassword', 'cardNumber', 'cvv', 'mpin', 'otp']) {
    assert.throws(
      () => assertNoForbiddenPaymentCredentials({ nested: { [key]: '1234' } }),
      /FORBIDDEN_CREDENTIAL_FIELD/
    );
  }
  assert.throws(
    () =>
      createEarningsRecord(store, FINANCE_ADMIN, {
        idempotencyKey: 'earn_cred_01',
        payeeUid: PAYEE.uid,
        workId: 'work_102',
        workTitle: 'Photography Shoot',
        agreedAmountPaise: 150000,
        upiPin: '9988',
      } as any),
    /FORBIDDEN_CREDENTIAL_FIELD/
  );
  assert.equal(Object.keys(store.records).length, 0);
});

test('3. Blocks non-finance mutation, self-approval, and self-settlement', () => {
  const store = createEmptyEarningsStore();

  assert.throws(
    () =>
      createEarningsRecord(store, PAYEE, {
        idempotencyKey: 'earn_unauth_01',
        payeeUid: PAYEE.uid,
        workId: 'work_103',
        workTitle: 'Video Edit',
        agreedAmountPaise: 100000,
      }),
    /FORBIDDEN/
  );

  // Finance admin creates a record payable to themselves -> cannot self-approve or self-pay
  const selfRec = createEarningsRecord(store, SUPER_ADMIN, {
    idempotencyKey: 'earn_self_01',
    payeeUid: FINANCE_ADMIN.uid,
    workId: 'work_104',
    workTitle: 'Editorial Feature',
    agreedAmountPaise: 120000,
  });

  assert.throws(
    () => approveEarningsPayable(store, FINANCE_ADMIN, selfRec.id, 'appr_self_01'),
    /FORBIDDEN_SELF_APPROVAL/
  );

  // Super admin approves, but finance admin still cannot mark their own record paid
  approveEarningsPayable(store, SUPER_ADMIN, selfRec.id, 'appr_super_01');
  markEarningsProcessing(store, SUPER_ADMIN, selfRec.id, 'proc_super_01');
  assert.throws(
    () => markEarningsPaid(store, FINANCE_ADMIN, selfRec.id, 'UTR-SELF-01', 'paid_self_01'),
    /FORBIDDEN_SELF_APPROVAL/
  );
});

test('4. Duplicate idempotency keys & duplicate txReference are rejected', () => {
  const store = createEmptyEarningsStore();
  const r1 = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_dup_01',
    payeeUid: PAYEE.uid,
    workId: 'work_201',
    workTitle: 'Story One',
    agreedAmountPaise: 100000,
  });
  const r2 = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_dup_02',
    payeeUid: PAYEE.uid,
    workId: 'work_202',
    workTitle: 'Story Two',
    agreedAmountPaise: 100000,
  });

  assert.throws(
    () =>
      createEarningsRecord(store, FINANCE_ADMIN, {
        idempotencyKey: 'earn_dup_01',
        payeeUid: PAYEE.uid,
        workId: 'work_203',
        workTitle: 'Duplicate Attempt',
        agreedAmountPaise: 100000,
      }),
    /DUPLICATE_EVENT/
  );

  approveEarningsPayable(store, FINANCE_ADMIN, r1.id, 'appr_dup_01');
  markEarningsProcessing(store, FINANCE_ADMIN, r1.id, 'proc_dup_01');
  markEarningsPaid(store, FINANCE_ADMIN, r1.id, 'UTR-UNIQUE-9001', 'paid_dup_01');

  approveEarningsPayable(store, FINANCE_ADMIN, r2.id, 'appr_dup_02');
  markEarningsProcessing(store, FINANCE_ADMIN, r2.id, 'proc_dup_02');
  assert.throws(
    () => markEarningsPaid(store, FINANCE_ADMIN, r2.id, 'UTR-UNIQUE-9001', 'paid_dup_02'),
    /DUPLICATE_TX_REFERENCE/
  );
});

test('5. Adjustments enforce reason, non-negative net, and lock after settlement', () => {
  const store = createEmptyEarningsStore();
  const rec = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_adj_01',
    payeeUid: PAYEE.uid,
    workId: 'work_301',
    workTitle: 'Translation Assignment',
    agreedAmountPaise: 100000, // net 90000
  });

  assert.throws(
    () => recordEarningsAdjustment(store, FINANCE_ADMIN, rec.id, -5000, 'short', 'adj_bad_reason'),
    /INVALID_REASON/
  );
  assert.throws(
    () =>
      recordEarningsAdjustment(
        store,
        FINANCE_ADMIN,
        rec.id,
        -100000,
        'Exceeds net payable amount',
        'adj_neg_01'
      ),
    /INVALID_AMOUNT/
  );

  recordEarningsAdjustment(
    store,
    FINANCE_ADMIN,
    rec.id,
    10000,
    'Approved urgent overnight delivery bonus',
    'adj_bonus_01'
  );
  approveEarningsPayable(store, FINANCE_ADMIN, rec.id, 'appr_adj_01');
  assert.equal(rec.approvedPayablePaise, 100000); // 90000 + 10000

  markEarningsProcessing(store, FINANCE_ADMIN, rec.id, 'proc_adj_01');
  markEarningsPaid(store, FINANCE_ADMIN, rec.id, 'UTR-ADJ-301', 'paid_adj_01');

  assert.throws(
    () =>
      recordEarningsAdjustment(
        store,
        FINANCE_ADMIN,
        rec.id,
        -5000,
        'Attempting direct post-settlement edit',
        'adj_after_paid'
      ),
    /INVALID_STATE/
  );
});

test('6. Refunds are append-only and capped at approved payable amount', () => {
  const store = createEmptyEarningsStore();
  const rec = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_ref_01',
    payeeUid: PAYEE.uid,
    workId: 'work_401',
    workTitle: 'Graphic Design Package',
    agreedAmountPaise: 200000, // net 180000
  });
  approveEarningsPayable(store, FINANCE_ADMIN, rec.id, 'appr_ref_01');
  markEarningsProcessing(store, FINANCE_ADMIN, rec.id, 'proc_ref_01');
  markEarningsPaid(store, FINANCE_ADMIN, rec.id, 'UTR-REF-401', 'paid_ref_01');

  recordEarningsRefund(
    store,
    FINANCE_ADMIN,
    rec.id,
    80000,
    'Partial deliverable cancellation refund',
    'ref_part_01',
    'RFD-401-A'
  );
  assert.equal(rec.refundedTotalPaise, 80000);
  assert.equal(rec.status, 'paid');

  assert.throws(
    () =>
      recordEarningsRefund(
        store,
        FINANCE_ADMIN,
        rec.id,
        120000,
        'Attempt refund exceeding remaining payable',
        'ref_over_01'
      ),
    /INVALID_REFUND_EXCEEDS_PAYABLE/
  );

  recordEarningsRefund(
    store,
    FINANCE_ADMIN,
    rec.id,
    100000,
    'Remaining full cancellation refund approved',
    'ref_full_02',
    'RFD-401-B'
  );
  assert.equal(rec.refundedTotalPaise, 180000);
  assert.equal(rec.status, 'refunded');
});

test('7. Disputes freeze status and admin resolution restores prior status', () => {
  const store = createEmptyEarningsStore();
  const rec = createEarningsRecord(store, FINANCE_ADMIN, {
    idempotencyKey: 'earn_dsp_01',
    payeeUid: PAYEE.uid,
    workId: 'work_501',
    workTitle: 'Event Video Coverage',
    agreedAmountPaise: 300000,
  });
  approveEarningsPayable(store, FINANCE_ADMIN, rec.id, 'appr_dsp_01');

  const dispute = openEarningsDispute(
    store,
    PAYEE,
    rec.id,
    'Agreed travel allowance reimbursement not reflected in approval.',
    'https://example.com/receipt-proof'
  );
  assert.equal(rec.status, 'disputed');
  assert.equal(rec.statusBeforeDispute, 'approved');

  // Cannot move disputed record into processing
  assert.throws(
    () => markEarningsProcessing(store, FINANCE_ADMIN, rec.id, 'proc_while_disputed'),
    /INVALID_STATE/
  );

  assert.throws(
    () => resolveEarningsDispute(store, PAYEE, dispute.id, 'resolved_payee', 'Self-resolving dispute'),
    /FORBIDDEN/
  );

  const resolved = resolveEarningsDispute(
    store,
    FINANCE_ADMIN,
    dispute.id,
    'resolved_payee',
    'Reviewed receipt proof and approved dispute resolution.'
  );
  assert.equal(resolved.record.status, 'approved');
  assert.equal(resolved.dispute.status, 'resolved_payee');
});

test('8. Cross-user reads are blocked & audit-logged; pagination works', () => {
  const store = createEmptyEarningsStore();
  const createdIds: string[] = [];
  for (let i = 1; i <= 5; i++) {
    const r = createEarningsRecord(store, FINANCE_ADMIN, {
      idempotencyKey: `earn_pg_${i}`,
      payeeUid: PAYEE.uid,
      workId: `work_pg_${i}`,
      workTitle: `Paginated Work ${i}`,
      agreedAmountPaise: 100000 + i * 1000,
    });
    createdIds.push(r.id);
  }

  assert.throws(() => getEarningsRecordForActor(store, OTHER_USER, createdIds[0]), /FORBIDDEN/);
  assert.equal(
    store.auditLogs.some((l) => l.action === 'read_earnings_record' && l.outcome === 'blocked'),
    true
  );

  assert.throws(() => listEarningsForActor(store, PAYEE, { scope: 'all' }), /FORBIDDEN/);

  const page1 = listEarningsForActor(store, PAYEE, { page: 1, limit: 2, scope: 'own' });
  const page3 = listEarningsForActor(store, PAYEE, { page: 3, limit: 2, scope: 'own' });
  assert.equal(page1.total, 5);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.items.length, 2);
  assert.equal(page3.items.length, 1);
});
