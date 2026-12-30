import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Paperclip,
  Send,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  advanceMarketplaceStatus,
  applyForMarketplaceWork,
  assignMarketplaceFreelancer,
  fetchWorkDetail,
  MarketplaceAuthActor,
  MarketplaceWorkDetailResponse,
  publishMarketplaceWork,
  raiseMarketplaceDispute,
  requestMarketplaceRevision,
  requestPaymentRevision,
  resolveMarketplaceDispute,
  respondPaymentRevision,
  reviewMarketplaceWork,
  shortlistMarketplaceApplicant,
  startMarketplaceWork,
  submitMarketplaceDeliverable,
  submitMarketplaceFeedback,
  uploadDeliverableToStorageIfAvailable,
  validateClientDeliverableFile,
} from '../../services/marketplaceApiClient';
import {
  DeliverableFileMeta,
  formatInrFromPaise,
  WORK_CATEGORY_MAP,
  WORK_STATUS_LABELS,
  WorkLifecycleStatus,
  WorkPost,
} from '../../types/marketplace';

interface WorkDetailModalProps {
  workId: string;
  actor: MarketplaceAuthActor | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onChanged: () => void;
}

const LIFECYCLE_STEPS: WorkLifecycleStatus[] = [
  'DRAFT',
  'PUBLISHED',
  'APPLICATIONS_OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'SUBMITTED',
  'ACCEPTED',
  'COMPLETED',
  'PAYMENT_PROCESSING',
  'PAID',
];

const statusTextTone = (status: WorkLifecycleStatus): string => {
  if (status === 'DISPUTED') return 'text-red-700';
  if (status === 'REVISION_REQUESTED') return 'text-amber-700';
  if (status === 'ACCEPTED' || status === 'COMPLETED' || status === 'PAID') return 'text-emerald-700';
  if (status === 'APPLICATIONS_OPEN' || status === 'IN_PROGRESS' || status === 'SUBMITTED') return 'text-red-700';
  return 'text-slate-700';
};

const isFullWorkPost = (w: MarketplaceWorkDetailResponse['work']): w is WorkPost =>
  'history' in w && Array.isArray(w.history);

export const WorkDetailModal: React.FC<WorkDetailModalProps> = ({
  workId,
  actor,
  onClose,
  onOpenAuth,
  onChanged,
}) => {
  const [detail, setDetail] = useState<MarketplaceWorkDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Apply form
  const [coverLetter, setCoverLetter] = useState('');
  const [quotedRupees, setQuotedRupees] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('7');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Assign override
  const [assignOverrideRupees, setAssignOverrideRupees] = useState<Record<string, string>>({});

  // Deliverable form
  const [delivSummary, setDelivSummary] = useState('');
  const [delivUrl, setDelivUrl] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Review / revision form
  const [reviewNote, setReviewNote] = useState('');

  // Mutual agreed payment revision form
  const [showPayRevForm, setShowPayRevForm] = useState(false);
  const [revAmountRupees, setRevAmountRupees] = useState('');
  const [revReason, setRevReason] = useState('');

  // Dispute form
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeEvidenceUrl, setDisputeEvidenceUrl] = useState('');

  // Admin dispute resolution
  const [resolveOutcome, setResolveOutcome] = useState<'resolved_client' | 'resolved_freelancer' | 'resolved_split'>('resolved_split');
  const [resolveNote, setResolveNote] = useState('');

  // Feedback form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWorkDetail(workId, actor);
      setDetail(res);
      if (!quotedRupees && res.work.budgetMinPaise) {
        setQuotedRupees(String(Math.round(res.work.budgetMinPaise / 100)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load work post details.');
    } finally {
      setLoading(false);
    }
  }, [workId, actor]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    if (!actor) {
      onOpenAuth();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(successMessage);
      await loadDetail();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length) return;
    if (pendingFiles.length + chosen.length > 5) {
      setError('Maximum 5 deliverable files allowed per submission.');
      e.target.value = '';
      return;
    }
    for (const file of chosen) {
      const validationError = validateClientDeliverableFile(file);
      if (validationError) {
        setError(validationError);
        e.target.value = '';
        return;
      }
    }
    setError(null);
    setPendingFiles((prev) => [...prev, ...chosen]);
    e.target.value = '';
  };

  const work = detail?.work;
  const fullWork = work && isFullWorkPost(work) ? work : null;
  const perms = detail?.permissions;
  const myExistingApp = actor
    ? detail?.applications.find((a) => a.applicantUid === actor.uid)
    : undefined;
  const myFeedback = actor
    ? detail?.feedbacks.find((f) => f.reviewerUid === actor.uid)
    : undefined;
  const activeStepIndex = work ? LIFECYCLE_STEPS.indexOf(work.status) : -1;
  const categoryMeta = work ? WORK_CATEGORY_MAP[work.category] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Work post details"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 max-h-[92vh] overflow-y-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-white border-b border-slate-200 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            {work && (
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {categoryMeta?.labelEn || work.category} · {work.districtName} · {work.workMode}
                {work.isTestData ? ' · Test listing' : ''}
              </p>
            )}
            <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {work ? work.title : 'Loading work post...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close work details"
            className="shrink-0 flex h-10 w-10 items-center justify-center border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-5 sm:px-7 sm:py-6 space-y-6">
          {/* Status / Error / Notice */}
          {error && (
            <div className="flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="flex items-start gap-2.5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading work brief and permissions...</div>
          ) : !work ? (
            <div className="py-12 text-center text-sm text-slate-600">Work post could not be found.</div>
          ) : (
            <>
              {/* Key Facts Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</p>
                  <p className={`mt-1 text-sm font-bold ${statusTextTone(work.status)}`}>
                    {WORK_STATUS_LABELS[work.status].en}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Budget Range</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {formatInrFromPaise(work.budgetMinPaise)} – {formatInrFromPaise(work.budgetMaxPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {work.agreedAmountPaise !== null ? 'Locked Agreed Pay' : 'Deadline'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900 flex items-center gap-1">
                    {work.agreedAmountPaise !== null ? (
                      <>
                        <Lock className="h-3.5 w-3.5 text-emerald-700" />
                        {formatInrFromPaise(work.agreedAmountPaise)}
                      </>
                    ) : (
                      work.deadlineDate
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Client</p>
                  <p className="mt-1 text-sm font-medium text-slate-900 truncate">{work.clientDisplayName}</p>
                </div>
              </div>

              {/* Lifecycle progress strip */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Workflow Progress
                </p>
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {LIFECYCLE_STEPS.map((step, idx) => {
                    const reached =
                      work.status === 'REVISION_REQUESTED'
                        ? idx <= LIFECYCLE_STEPS.indexOf('SUBMITTED')
                        : work.status === 'DISPUTED'
                        ? false
                        : activeStepIndex >= idx;
                    return (
                      <div key={step} className="flex-1 min-w-[68px]">
                        <div className={`h-1.5 w-full ${reached ? 'bg-red-700' : 'bg-slate-200'}`} />
                        <p className={`mt-1 text-[10px] leading-tight ${reached ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          {step.replace(/_/g, ' ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                  Simulated payment ledger only — no real money transfers are executed in this phase.
                </p>
              </div>

              {/* Brief & Skills */}
              <div className="border-t border-slate-200 pt-5 space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Work Brief</h3>
                <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{work.description}</p>
                {work.skillsRequired.length > 0 && (
                  <p className="text-xs text-slate-600 pt-1">
                    <span className="font-semibold text-slate-800">Skills:</span> {work.skillsRequired.join(' · ')}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Posted deadline: {work.deadlineDate} · Applications received: {work.applicationsCount} · Deliverables submitted: {work.deliverablesCount}
                </p>
              </div>

              {/* Draft Publish Controls (Client or Admin) */}
              {(perms?.isClient || perms?.isAdmin) && ['DRAFT', 'PUBLISHED'].includes(work.status) && (
                <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center gap-3">
                  {work.status === 'DRAFT' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => publishMarketplaceWork(work.id, 'PUBLISHED', actor!).then(() => {}),
                          'Work post moved to PUBLISHED.'
                        )
                      }
                      className="min-h-[42px] px-4 border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      Publish Brief
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => publishMarketplaceWork(work.id, 'APPLICATIONS_OPEN', actor!).then(() => {}),
                        'Applications are now open.'
                      )
                    }
                    className="min-h-[42px] px-5 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                  >
                    Open for Applications
                  </button>
                </div>
              )}

              {/* Apply Section (Public or Signed-in non-owner) */}
              {work.status === 'APPLICATIONS_OPEN' && !perms?.isClient && (
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Apply for This Work</h3>
                  {!actor ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-[#FAF9F7] px-4 py-4">
                      <p className="text-sm text-slate-700">Sign in with your account to submit one proposal for this job.</p>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="min-h-[42px] px-5 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
                      >
                        Sign In to Apply
                      </button>
                    </div>
                  ) : myExistingApp ? (
                    <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                      <p className="font-semibold">
                        You have already applied · Status: {myExistingApp.status.toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        Quote: {formatInrFromPaise(myExistingApp.quotedAmountPaise)} · Delivery estimate: {myExistingApp.estimatedDays} days
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(
                          async () => {
                            await applyForMarketplaceWork(
                              work.id,
                              {
                                coverLetter,
                                quotedAmountRupees: Number(quotedRupees),
                                estimatedDays: Number(estimatedDays),
                                portfolioUrl: portfolioUrl.trim() || undefined,
                              },
                              actor
                            );
                            setCoverLetter('');
                            setPortfolioUrl('');
                          },
                          'Your proposal was submitted.'
                        );
                      }}
                      className="space-y-3 border border-slate-200 bg-[#FAF9F7] p-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700">Your Quote (INR)</span>
                          <input
                            type="number"
                            min={100}
                            required
                            value={quotedRupees}
                            onChange={(e) => setQuotedRupees(e.target.value)}
                            className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700">Estimated Days</span>
                          <input
                            type="number"
                            min={1}
                            max={365}
                            required
                            value={estimatedDays}
                            onChange={(e) => setEstimatedDays(e.target.value)}
                            className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-slate-700">Portfolio URL (optional)</span>
                          <input
                            type="url"
                            placeholder="https://..."
                            value={portfolioUrl}
                            onChange={(e) => setPortfolioUrl(e.target.value)}
                            className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">Approach & Relevant Experience</span>
                        <textarea
                          rows={3}
                          required
                          minLength={15}
                          value={coverLetter}
                          onChange={(e) => setCoverLetter(e.target.value)}
                          placeholder="Briefly explain how you will complete this assignment and your relevant work..."
                          className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[42px] inline-flex items-center gap-2 px-5 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                        Submit Proposal
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Client / Admin Applicants Management */}
              {(perms?.isClient || perms?.isAdmin) && detail && (
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    Applicants ({detail.applications.length})
                  </h3>
                  {detail.applications.length === 0 ? (
                    <p className="text-sm text-slate-500">No applications submitted yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200">
                      {detail.applications.map((app) => (
                        <div key={app.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-bold text-slate-900">
                              {app.applicantName}{' '}
                              <span className="font-semibold text-xs uppercase text-slate-500">· {app.status}</span>
                            </p>
                            <p className="text-xs font-medium text-slate-700">
                              Quote: {formatInrFromPaise(app.quotedAmountPaise)} · {app.estimatedDays} days
                              {app.portfolioUrl && (
                                <>
                                  {' · '}
                                  <a
                                    href={app.portfolioUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-red-700 underline inline-flex items-center gap-0.5"
                                  >
                                    Portfolio <ExternalLink className="h-3 w-3" />
                                  </a>
                                </>
                              )}
                            </p>
                            <p className="text-sm text-slate-600">{app.coverLetter}</p>
                          </div>
                          {work.status === 'APPLICATIONS_OPEN' && ['submitted', 'shortlisted'].includes(app.status) && (
                            <div className="shrink-0 flex flex-col sm:items-end gap-2">
                              <input
                                type="number"
                                min={100}
                                placeholder={`Agreed ₹ (${Math.round(app.quotedAmountPaise / 100)})`}
                                value={assignOverrideRupees[app.id] ?? ''}
                                onChange={(e) =>
                                  setAssignOverrideRupees((prev) => ({ ...prev, [app.id]: e.target.value }))
                                }
                                className="w-full sm:w-44 border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                              />
                              <div className="flex items-center gap-2">
                                {app.status === 'submitted' && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      runAction(
                                        () =>
                                          shortlistMarketplaceApplicant(work.id, app.id, 'Shortlisted for review', actor!).then(
                                            () => {}
                                          ),
                                        `${app.applicantName} shortlisted.`
                                      )
                                    }
                                    className="min-h-[38px] px-3 border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Shortlist
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runAction(
                                      () => {
                                        const override = assignOverrideRupees[app.id]
                                          ? Number(assignOverrideRupees[app.id])
                                          : undefined;
                                        return assignMarketplaceFreelancer(work.id, app.id, override, actor!).then(
                                          () => {}
                                        );
                                      },
                                      `${app.applicantName} assigned and agreed amount locked.`
                                    )
                                  }
                                  className="min-h-[38px] px-3.5 bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                                >
                                  Assign & Lock Pay
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Assigned Freelancer Controls */}
              {perms?.isFreelancer && work.status === 'ASSIGNED' && (
                <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-700">
                    You are assigned to this job. Locked agreed amount:{' '}
                    <strong>{formatInrFromPaise(work.agreedAmountPaise || 0)}</strong>
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => startMarketplaceWork(work.id, actor!).then(() => {}),
                        'Work marked IN PROGRESS.'
                      )
                    }
                    className="min-h-[42px] px-5 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
                  >
                    Start Work
                  </button>
                </div>
              )}

              {/* Submit Deliverable Form (Assigned Freelancer only) */}
              {perms?.isFreelancer && ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(work.status) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(async () => {
                      const uploaded: DeliverableFileMeta[] = [];
                      for (const file of pendingFiles) {
                        uploaded.push(await uploadDeliverableToStorageIfAvailable(work.id, file));
                      }
                      await submitMarketplaceDeliverable(
                        work.id,
                        { summary: delivSummary, externalUrl: delivUrl.trim() || undefined, files: uploaded },
                        actor!
                      );
                      setDelivSummary('');
                      setDelivUrl('');
                      setPendingFiles([]);
                    }, 'Deliverable submitted for client review.');
                  }}
                  className="border-t border-slate-200 pt-5 space-y-3"
                >
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    Submit Deliverable
                  </h3>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={delivSummary}
                    onChange={(e) => setDelivSummary(e.target.value)}
                    placeholder="Summarize completed work, links, or notes addressing any revision requests..."
                    className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">External Preview URL (optional)</span>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={delivUrl}
                        onChange={(e) => setDelivUrl(e.target.value)}
                        className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Attach Files (max 5 · 15 MB each)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.txt,.doc,.docx"
                        onChange={handleFilePick}
                        className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                      />
                    </label>
                  </div>
                  {pendingFiles.length > 0 && (
                    <div className="space-y-1 text-xs text-slate-600">
                      {pendingFiles.map((f, idx) => (
                        <div key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <Paperclip className="h-3.5 w-3.5" />
                            {f.name} ({(f.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                          <button
                            type="button"
                            onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-700 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[42px] px-5 bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    Submit Deliverable for Review
                  </button>
                </form>
              )}

              {/* Deliverables List (Parties & Admin only) */}
              {detail && detail.deliverables.length > 0 && (
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    Submitted Deliverables ({detail.deliverables.length})
                  </h3>
                  <div className="divide-y divide-slate-200 border border-slate-200">
                    {detail.deliverables.map((d) => (
                      <div key={d.id} className="p-4 space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Version {d.version} · {d.submittedByName} · {d.status.replace(/_/g, ' ')}
                        </p>
                        <p className="text-sm text-slate-800">{d.summary}</p>
                        {d.externalUrl && (
                          <a
                            href={d.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 underline"
                          >
                            Open Deliverable Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {d.files.length > 0 && (
                          <ul className="text-xs text-slate-600 space-y-0.5 pt-1">
                            {d.files.map((f, i) => (
                              <li key={`${d.id}-f-${i}`} className="flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 text-slate-400" />
                                {f.name} ({(f.sizeBytes / 1024).toFixed(0)} KB)
                              </li>
                            ))}
                          </ul>
                        )}
                        {d.reviewerNote && (
                          <p className="pt-1 text-xs text-amber-800">
                            <span className="font-semibold">Reviewer note:</span> {d.reviewerNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Client / Admin Review Controls on SUBMITTED Work (blocks self-accept!) */}
              {(perms?.isClient || perms?.isAdmin) && !perms?.isFreelancer && work.status === 'SUBMITTED' && (
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Review Deliverable</h3>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Feedback or required revision details..."
                    className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => reviewMarketplaceWork(work.id, 'accept', reviewNote, actor!).then(() => setReviewNote('')),
                          'Deliverable accepted.'
                        )
                      }
                      className="min-h-[42px] px-4 bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
                    >
                      Accept Work
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => requestMarketplaceRevision(work.id, reviewNote, actor!).then(() => setReviewNote('')),
                          'Revision requested from freelancer.'
                        )
                      }
                      className="min-h-[42px] px-4 border border-amber-600 text-amber-800 text-sm font-semibold hover:bg-amber-50 cursor-pointer"
                    >
                      Request Revision
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => reviewMarketplaceWork(work.id, 'reject', reviewNote, actor!).then(() => setReviewNote('')),
                          'Deliverable rejected and returned for revision.'
                        )
                      }
                      className="min-h-[42px] px-4 border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Completion & Simulated Payment Ledger Controls */}
              {(perms?.isClient || perms?.isAdmin) &&
                ['ACCEPTED', 'COMPLETED', 'PAYMENT_PROCESSING'].includes(work.status) && (
                  <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-600">
                      <p className="font-semibold text-slate-900 text-sm">Completion & Simulated Settlement</p>
                      <p>Updates ledger status only. No real bank or UPI transfer is performed.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {work.status === 'ACCEPTED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => advanceMarketplaceStatus(work.id, 'COMPLETED', actor!).then(() => {}),
                              'Work marked COMPLETED.'
                            )
                          }
                          className="min-h-[42px] px-4 bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {work.status === 'COMPLETED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => advanceMarketplaceStatus(work.id, 'PAYMENT_PROCESSING', actor!).then(() => {}),
                              'Simulated payment processing started.'
                            )
                          }
                          className="min-h-[42px] px-4 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
                        >
                          Start Simulated Payment
                        </button>
                      )}
                      {work.status === 'PAYMENT_PROCESSING' && perms?.isAdmin && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => advanceMarketplaceStatus(work.id, 'PAID', actor!).then(() => {}),
                              'Marked PAID in simulated ledger.'
                            )
                          }
                          className="min-h-[42px] px-4 bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
                        >
                          Admin: Mark Paid (Simulated)
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Mutual Agreed Payment Revision Lock */}
              {fullWork &&
                fullWork.agreedAmountPaise !== null &&
                (perms?.isClient || perms?.isFreelancer) &&
                !['PAID', 'DISPUTED'].includes(fullWork.status) && (
                  <div className="border-t border-slate-200 pt-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                          Agreed Payment Protection
                        </h3>
                        <p className="text-xs text-slate-600">
                          Locked at {formatInrFromPaise(fullWork.agreedAmountPaise)}. Neither party can alter it unilaterally.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPayRevForm((v) => !v)}
                        className="text-xs font-semibold text-red-700 underline cursor-pointer"
                      >
                        {showPayRevForm ? 'Hide revision form' : 'Propose mutual revision'}
                      </button>
                    </div>

                    {fullWork.agreedAmountHistory.length > 0 && (
                      <div className="divide-y divide-slate-200 border border-slate-200">
                        {fullWork.agreedAmountHistory.map((rev) => (
                          <div key={rev.id} className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {formatInrFromPaise(rev.previousAmountPaise)} → {formatInrFromPaise(rev.proposedAmountPaise)} · {rev.status.toUpperCase()}
                              </p>
                              <p className="text-slate-600 mt-0.5">{rev.reason}</p>
                            </div>
                            {rev.status === 'pending' && actor && rev.requestedByUid !== actor.uid && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runAction(
                                      () => respondPaymentRevision(fullWork.id, rev.id, 'accept', actor).then(() => {}),
                                      'Mutual payment revision accepted.'
                                    )
                                  }
                                  className="px-3 py-1.5 bg-emerald-700 text-white font-semibold cursor-pointer"
                                >
                                  Agree
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runAction(
                                      () => respondPaymentRevision(fullWork.id, rev.id, 'reject', actor).then(() => {}),
                                      'Payment revision rejected; original amount stays locked.'
                                    )
                                  }
                                  className="px-3 py-1.5 border border-slate-300 text-slate-800 font-semibold cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {showPayRevForm && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          runAction(
                            () =>
                              requestPaymentRevision(fullWork.id, Number(revAmountRupees), revReason, actor!).then(() => {
                                setRevAmountRupees('');
                                setRevReason('');
                                setShowPayRevForm(false);
                              }),
                            'Payment revision proposed; awaiting counterparty agreement.'
                          );
                        }}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border border-slate-200 bg-[#FAF9F7] p-3"
                      >
                        <input
                          type="number"
                          min={100}
                          required
                          placeholder="Proposed amount (INR)"
                          value={revAmountRupees}
                          onChange={(e) => setRevAmountRupees(e.target.value)}
                          className="border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                        <input
                          type="text"
                          minLength={10}
                          required
                          placeholder="Documented reason (scope change...)"
                          value={revReason}
                          onChange={(e) => setRevReason(e.target.value)}
                          className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="sm:col-span-3 justify-self-start min-h-[38px] px-4 bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          Send Revision Proposal
                        </button>
                      </form>
                    )}
                  </div>
                )}

              {/* Dispute Management */}
              {(perms?.isClient || perms?.isFreelancer || perms?.isAdmin) && detail && (
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                      Disputes ({detail.disputes.length})
                    </h3>
                    {(perms?.isClient || perms?.isFreelancer) &&
                      ['ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'ACCEPTED', 'COMPLETED', 'PAYMENT_PROCESSING'].includes(work.status) && (
                        <button
                          type="button"
                          onClick={() => setShowDisputeForm((v) => !v)}
                          className="text-xs font-semibold text-red-700 underline cursor-pointer"
                        >
                          {showDisputeForm ? 'Cancel dispute form' : 'Raise a dispute'}
                        </button>
                      )}
                  </div>

                  {showDisputeForm && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(
                          () =>
                            raiseMarketplaceDispute(work.id, disputeReason, disputeEvidenceUrl, actor!).then(() => {
                              setDisputeReason('');
                              setDisputeEvidenceUrl('');
                              setShowDisputeForm(false);
                            }),
                          'Dispute recorded and flagged for administrator review.'
                        );
                      }}
                      className="space-y-2.5 border border-red-200 bg-red-50/40 p-4"
                    >
                      <textarea
                        rows={2}
                        minLength={15}
                        required
                        placeholder="Explain the issue factually (min 15 characters)..."
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                      <input
                        type="url"
                        placeholder="Evidence URL (optional)"
                        value={disputeEvidenceUrl}
                        onChange={(e) => setDisputeEvidenceUrl(e.target.value)}
                        className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[38px] px-4 bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Submit Dispute
                      </button>
                    </form>
                  )}

                  {detail.disputes.map((dsp) => (
                    <div key={dsp.id} className="border border-slate-200 p-4 space-y-2 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {dsp.status.replace(/_/g, ' ')} · Raised by {dsp.raisedByName}
                      </p>
                      <p className="text-slate-800">{dsp.reason}</p>
                      {dsp.evidenceUrl && (
                        <a href={dsp.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-red-700 underline">
                          View evidence link
                        </a>
                      )}
                      {dsp.resolutionNote && (
                        <p className="text-xs text-emerald-800">
                          <span className="font-semibold">Admin resolution:</span> {dsp.resolutionNote}
                        </p>
                      )}
                      {perms?.isAdmin && dsp.status === 'open' && (
                        <div className="pt-2 border-t border-slate-200 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              value={resolveOutcome}
                              onChange={(e) => setResolveOutcome(e.target.value as typeof resolveOutcome)}
                              className="border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                            >
                              <option value="resolved_split">Split / Mutual resolution</option>
                              <option value="resolved_freelancer">In favor of freelancer</option>
                              <option value="resolved_client">In favor of client</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Written resolution summary..."
                              value={resolveNote}
                              onChange={(e) => setResolveNote(e.target.value)}
                              className="sm:col-span-2 border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  resolveMarketplaceDispute(dsp.id, resolveOutcome, resolveNote, actor!).then(() =>
                                    setResolveNote('')
                                  ),
                                'Dispute resolved.'
                              )
                            }
                            className="min-h-[38px] px-4 bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            Resolve Dispute
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Feedback */}
              <div className="border-t border-slate-200 pt-5 space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Feedback ({detail?.feedbacks.length || 0})
                </h3>
                {detail && detail.feedbacks.length > 0 ? (
                  <div className="divide-y divide-slate-200 border border-slate-200">
                    {detail.feedbacks.map((fb) => (
                      <div key={fb.id} className="p-3.5 text-sm">
                        <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          {fb.rating}/5 · {fb.reviewerName}
                        </p>
                        <p className="mt-1 text-slate-700">{fb.comment}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No feedback recorded yet.</p>
                )}

                {['COMPLETED', 'PAYMENT_PROCESSING', 'PAID'].includes(work.status) &&
                  (perms?.isClient || perms?.isFreelancer) &&
                  !myFeedback && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(
                          () => submitMarketplaceFeedback(work.id, rating, comment, actor!).then(() => setComment('')),
                          'Feedback saved.'
                        );
                      }}
                      className="space-y-2.5 border border-slate-200 bg-[#FAF9F7] p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">Rating:</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            className={`h-8 w-8 border text-xs font-bold cursor-pointer ${
                              rating >= n ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-slate-300 bg-white text-slate-500'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        required
                        minLength={5}
                        placeholder="Write concise client/freelancer feedback..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[38px] px-4 bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Submit Feedback
                      </button>
                    </form>
                  )}
              </div>

              {/* Chronological Work History (parties & admin only) */}
              {fullWork && fullWork.history.length > 0 && (
                <div className="border-t border-slate-200 pt-5 space-y-2.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-500" />
                    Work History
                  </h3>
                  <ol className="divide-y divide-slate-100 border border-slate-200">
                    {[...fullWork.history].reverse().map((h) => (
                      <li key={h.id} className="px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div>
                          <span className="font-semibold text-slate-900">{h.action}</span>
                          <span className="text-slate-500"> · {h.actorLabel}</span>
                          {h.note && <p className="text-slate-600 mt-0.5">{h.note}</p>}
                        </div>
                        <span className="text-slate-400 shrink-0">{new Date(h.at).toLocaleString()}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
