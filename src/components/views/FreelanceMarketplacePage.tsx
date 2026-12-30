import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import heroImage from '../../assets/images/freelance_marketplace_hero_1798519501348.jpg';
import { INDIAN_STATES_CONFIG } from '../../data/indiaStates';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  createMarketplaceWork,
  fetchMarketplaceDashboard,
  fetchPublicWorks,
  MarketplaceAuthActor,
  MarketplaceDashboardResponse,
  MarketplaceListResponse,
} from '../../services/marketplaceApiClient';
import {
  formatInrFromPaise,
  WORK_CATEGORIES,
  WORK_CATEGORY_MAP,
  WORK_STATUS_LABELS,
  WorkCategoryId,
  WorkMode,
} from '../../types/marketplace';
import { WorkDetailModal } from '../marketplace/WorkDetailModal';

interface FreelanceMarketplacePageProps {
  onBack: () => void;
  onOpenAuth: () => void;
}

type MarketplaceTab = 'browse' | 'create' | 'freelancer' | 'client' | 'admin';

const stateNameById = (stateId: string): string => {
  if (!stateId || stateId === 'all_india') return 'Pan-India';
  const norm = (s: string) => s.toLowerCase().replace(/[-_]/g, '');
  const found = INDIAN_STATES_CONFIG.find((st) => norm(st.id) === norm(stateId));
  return found ? found.nameEn : stateId;
};

export const FreelanceMarketplacePage: React.FC<FreelanceMarketplacePageProps> = ({
  onBack,
  onOpenAuth,
}) => {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();

  const actor: MarketplaceAuthActor | null = useMemo(() => {
    if (!currentUser) return null;
    return {
      uid: currentUser.uid,
      role: profile?.role || 'user',
      displayName: profile?.name || currentUser.displayName || currentUser.email?.split('@')[0] || 'Member',
    };
  }, [currentUser, profile]);

  const isAdmin = actor?.role === 'admin' || actor?.role === 'super_admin';

  const [tab, setTab] = useState<MarketplaceTab>('browse');
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);

  // Browse filters & pagination
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [stateId, setStateId] = useState('all');
  const [workMode, setWorkMode] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [minBudget, setMinBudget] = useState('');
  const [page, setPage] = useState(1);

  const [listData, setListData] = useState<MarketplaceListResponse | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Dashboard state
  const [dashboard, setDashboard] = useState<MarketplaceDashboardResponse | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);

  // Create work post state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState<WorkCategoryId>('news_reporting');
  const [newWorkMode, setNewWorkMode] = useState<WorkMode>('remote');
  const [newStateId, setNewStateId] = useState('madhya-pradesh');
  const [newDistrict, setNewDistrict] = useState('');
  const [newSkills, setNewSkills] = useState('');
  const [budgetMinRupees, setBudgetMinRupees] = useState('1500');
  const [budgetMaxRupees, setBudgetMaxRupees] = useState('3500');
  const [deadlineDate, setDeadlineDate] = useState('2027-02-15');
  const [initialStatus, setInitialStatus] = useState<'DRAFT' | 'PUBLISHED' | 'APPLICATIONS_OPEN'>('APPLICATIONS_OPEN');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await fetchPublicWorks({
        search: appliedSearch,
        category,
        stateId,
        workMode,
        status: statusFilter,
        minBudget,
        page,
        limit: 6,
      });
      setListData(res);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to load work posts.');
    } finally {
      setListLoading(false);
    }
  }, [appliedSearch, category, stateId, workMode, statusFilter, minBudget, page]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const loadDashboard = useCallback(async () => {
    if (!actor) {
      setDashboard(null);
      return;
    }
    setDashLoading(true);
    setDashError(null);
    try {
      const res = await fetchMarketplaceDashboard(actor);
      setDashboard(res);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Unable to load your dashboard.');
    } finally {
      setDashLoading(false);
    }
  }, [actor]);

  useEffect(() => {
    if (tab === 'freelancer' || tab === 'client' || tab === 'admin') {
      loadDashboard();
    }
  }, [tab, loadDashboard]);

  const handleDataChanged = () => {
    loadListings();
    if (actor) loadDashboard();
  };

  const handleResetFilters = () => {
    setSearch('');
    setAppliedSearch('');
    setCategory('all');
    setStateId('all');
    setWorkMode('all');
    setStatusFilter('all');
    setMinBudget('');
    setPage(1);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) {
      onOpenAuth();
      return;
    }
    setCreating(true);
    setCreateError(null);
    setCreateSuccess(null);
    try {
      const res = await createMarketplaceWork(
        {
          title,
          description,
          category: newCategory,
          workMode: newWorkMode,
          stateId: newStateId,
          districtName: newDistrict.trim() || 'Remote / Pan-India',
          skillsRequired: newSkills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          budgetMinRupees: Number(budgetMinRupees),
          budgetMaxRupees: Number(budgetMaxRupees),
          deadlineDate,
          initialStatus,
        },
        actor
      );
      setTitle('');
      setDescription('');
      setNewDistrict('');
      setNewSkills('');
      setCreateSuccess(`Work post created (${WORK_STATUS_LABELS[res.work.status].en}).`);
      handleDataChanged();
      setSelectedWorkId(res.work.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create work post.');
    } finally {
      setCreating(false);
    }
  };

  const navTabs: { id: MarketplaceTab; label: string }[] = [
    { id: 'browse', label: 'Browse Work' },
    { id: 'create', label: 'Create Work Post' },
    { id: 'freelancer', label: 'Freelancer Dashboard' },
    { id: 'client', label: 'Client Dashboard' },
    ...(isAdmin ? [{ id: 'admin' as MarketplaceTab, label: 'Admin Disputes' }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      {/* Editorial Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-5 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Portal Home
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-700">
                Vartenora Network · Freelance Work Marketplace
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-[1.12] tracking-tight">
                Local media, creative, digital and field assignments — managed end to end.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                Post structured work across 17 categories, review applicant proposals, lock agreed payments
                against unilateral edits, track deliverable revisions, and resolve disputes transparently.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setTab('create')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Post a Work Assignment
                </button>
                <button
                  type="button"
                  onClick={() => setTab('freelancer')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  My Work Dashboard
                </button>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
                <ShieldCheck className="h-4 w-4 text-slate-600 shrink-0" />
                Test phase: seeded listings are sample test data and payment statuses are simulated only (no real money transfers).
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden border border-slate-200 bg-slate-100 aspect-video">
                <img
                  src={heroImage}
                  alt="Indian reporters, photographers, and digital creators collaborating on freelance assignments"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Underline Tab Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-20" aria-label="Marketplace sections">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 overflow-x-auto">
          {navTabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-red-700 text-red-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* TAB 1: BROWSE WORK */}
        {tab === 'browse' && (
          <div className="space-y-6">
            {/* Search & Filters */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedSearch(search);
                setPage(1);
              }}
              className="bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title, skill, district, or description..."
                    className="w-full min-h-[42px] border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[42px] px-4 border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by category"
                  className="min-h-[40px] border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  <option value="all">All 17 Categories</option>
                  {WORK_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelEn}
                    </option>
                  ))}
                </select>

                <select
                  value={stateId}
                  onChange={(e) => {
                    setStateId(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by state"
                  className="min-h-[40px] border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  <option value="all">All States & UTs</option>
                  {INDIAN_STATES_CONFIG.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nameEn}
                    </option>
                  ))}
                </select>

                <select
                  value={workMode}
                  onChange={(e) => {
                    setWorkMode(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by work mode"
                  className="min-h-[40px] border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  <option value="all">Any Work Mode</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">Onsite</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="field">Field</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                  className="min-h-[40px] border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  <option value="all">All Public Statuses</option>
                  <option value="APPLICATIONS_OPEN">Open for Applications</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="PAID">Paid (Simulated)</option>
                </select>

                <input
                  type="number"
                  min={0}
                  placeholder="Min budget (INR)"
                  value={minBudget}
                  onChange={(e) => {
                    setMinBudget(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-[40px] border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </div>
            </form>

            {/* Result summary */}
            {!listLoading && listData && (
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Showing {listData.items.length} of {listData.total} work posts · Page {listData.page} of {listData.totalPages}
              </p>
            )}

            {listError && (
              <div className="flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{listError}</span>
              </div>
            )}

            {listLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-56 bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : !listData || listData.items.length === 0 ? (
              <div className="bg-white border border-slate-200 p-10 text-center space-y-3">
                <p className="font-editorial text-xl font-bold text-slate-900">No matching work posts found</p>
                <p className="text-sm text-slate-600">Try clearing one or more filters or post a new assignment.</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[42px] px-5 border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {listData.items.map((w) => {
                  const cat = WORK_CATEGORY_MAP[w.category];
                  return (
                    <article
                      key={w.id}
                      className="flex flex-col bg-white border border-slate-200 p-5 hover:border-slate-400 transition-colors"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {cat?.labelEn || w.category} · {w.workMode}
                        {w.isTestData ? ' · Test' : ''}
                      </p>
                      <h2 className="mt-2 font-editorial text-lg font-bold text-slate-900 leading-snug line-clamp-2">
                        {w.title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-3 flex-1">{w.description}</p>

                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2 text-slate-700">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            {w.districtName}, {stateNameById(w.stateId)}
                          </span>
                          <span className="font-bold text-slate-900 shrink-0">
                            {formatInrFromPaise(w.budgetMinPaise)} – {formatInrFromPaise(w.budgetMaxPaise)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-600">
                            {WORK_STATUS_LABELS[w.status].en} · {w.applicationsCount} applicants
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(w.id)}
                            className="inline-flex items-center gap-1 font-bold text-red-700 hover:text-red-900 cursor-pointer"
                          >
                            Open <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {listData && listData.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-[40px] px-4 border border-slate-300 bg-white text-sm font-semibold text-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="text-xs font-semibold text-slate-600">
                  Page {listData.page} of {listData.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= listData.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="min-h-[40px] px-4 border border-slate-300 bg-white text-sm font-semibold text-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CREATE WORK POST */}
        {tab === 'create' && (
          <div className="max-w-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-slate-900">Create a New Work Post</h2>
              <p className="mt-1 text-sm text-slate-600">
                Save as draft to review internally, publish for visibility, or open immediately for applications.
              </p>
            </div>

            {!actor && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-[#FAF9F7] p-4">
                <p className="text-sm text-slate-700">Sign in to publish and manage work assignments.</p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[42px] px-5 bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            {createError && (
              <div className="flex items-start gap-2 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{createError}</span>
              </div>
            )}
            {createSuccess && (
              <div className="flex items-start gap-2 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{createSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Assignment Title</span>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Hindi Video Editing for District Agri Feature"
                  className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Description & Deliverables</span>
                <textarea
                  rows={4}
                  required
                  minLength={20}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify scope, expected format, quality standards, and delivery notes..."
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Category</span>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as WorkCategoryId)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelEn} ({c.labelHi})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Work Mode</span>
                  <select
                    value={newWorkMode}
                    onChange={(e) => setNewWorkMode(e.target.value as WorkMode)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="field">Field</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">State / UT</span>
                  <select
                    value={newStateId}
                    onChange={(e) => setNewStateId(e.target.value)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all_india">All India / Remote</option>
                    {INDIAN_STATES_CONFIG.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.nameEn}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">District / City</span>
                  <input
                    type="text"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    placeholder="e.g. Bhopal"
                    className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Min Budget (INR)</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={budgetMinRupees}
                    onChange={(e) => setBudgetMinRupees(e.target.value)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Max Budget (INR)</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={budgetMaxRupees}
                    onChange={(e) => setBudgetMaxRupees(e.target.value)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Deadline</span>
                  <input
                    type="date"
                    required
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Skills (comma separated)</span>
                  <input
                    type="text"
                    value={newSkills}
                    onChange={(e) => setNewSkills(e.target.value)}
                    placeholder="Hindi writing, Photography, Subtitles"
                    className="mt-1 w-full min-h-[42px] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">Initial Workflow Status</span>
                  <select
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value as typeof initialStatus)}
                    className="mt-1 w-full min-h-[42px] border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="APPLICATIONS_OPEN">Open for Applications</option>
                    <option value="PUBLISHED">Published (applications later)</option>
                    <option value="DRAFT">Save as Draft</option>
                  </select>
                </label>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="min-h-[44px] px-6 bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Creating...' : 'Create Work Post'}
              </button>
            </form>
          </div>
        )}

        {/* DASHBOARD TABS (FREELANCER / CLIENT / ADMIN) */}
        {(tab === 'freelancer' || tab === 'client' || tab === 'admin') && (
          <div className="space-y-6">
            {!actor ? (
              <div className="bg-white border border-slate-200 p-10 text-center space-y-3">
                <p className="font-editorial text-xl font-bold text-slate-900">Sign in to view your dashboard</p>
                <p className="text-sm text-slate-600">
                  Your applications, assigned contracts, posted work, and disputes are private to your account.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[44px] px-6 bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : dashError ? (
              <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{dashError}</div>
            ) : dashLoading || !dashboard ? (
              <div className="bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                Loading your records...
              </div>
            ) : tab === 'freelancer' ? (
              <div className="space-y-8">
                <section className="space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    Assigned Works ({dashboard.assignedWorks.length})
                  </h2>
                  {dashboard.assignedWorks.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      No assignments active yet. Browse open work posts and submit a proposal.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.assignedWorks.map((w) => (
                        <div key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-900">{w.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {WORK_STATUS_LABELS[w.status].en} · Agreed pay:{' '}
                              {w.agreedAmountPaise !== null ? formatInrFromPaise(w.agreedAmountPaise) : 'Pending'} · Due {w.deadlineDate}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(w.id)}
                            className="min-h-[38px] px-4 border border-slate-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                          >
                            Manage Work
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    My Applications ({dashboard.myApplications.length})
                  </h2>
                  {dashboard.myApplications.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      You have not applied to any work posts yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.myApplications.map((a) => (
                        <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              {a.status} · Quote {formatInrFromPaise(a.quotedAmountPaise)} · {a.estimatedDays} days
                            </p>
                            <p className="text-sm text-slate-800 mt-0.5 line-clamp-1">{a.coverLetter}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(a.workId)}
                            className="min-h-[38px] px-4 border border-slate-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                          >
                            View Job
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            ) : tab === 'client' ? (
              <div className="space-y-8">
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-editorial text-2xl font-bold text-slate-900">
                      My Posted Work ({dashboard.clientWorks.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('create')}
                      className="min-h-[40px] px-4 bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      New Work Post
                    </button>
                  </div>
                  {dashboard.clientWorks.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      You have not posted any work yet. Create your first assignment to receive proposals.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.clientWorks.map((w) => (
                        <div key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-900">{w.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {WORK_STATUS_LABELS[w.status].en} · {w.applicationsCount} applicants · {w.deliverablesCount} deliverables
                              {w.agreedAmountPaise !== null ? ` · Locked ${formatInrFromPaise(w.agreedAmountPaise)}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(w.id)}
                            className="min-h-[38px] px-4 border border-slate-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                          >
                            Review & Manage
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    Incoming Proposals ({dashboard.clientApplications.length})
                  </h2>
                  {dashboard.clientApplications.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      No proposals received on your work posts yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.clientApplications.map((a) => (
                        <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-900 text-sm">
                              {a.applicantName}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                · {a.status.toUpperCase()} · {formatInrFromPaise(a.quotedAmountPaise)}
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{a.coverLetter}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(a.workId)}
                            className="min-h-[38px] px-4 border border-slate-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                          >
                            Open Brief
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <div className="space-y-8">
                <section className="space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    Disputes Queue ({dashboard.adminDisputes.length})
                  </h2>
                  {dashboard.adminDisputes.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      No disputes filed in the marketplace.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.adminDisputes.map((d) => (
                        <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-900">{d.workTitle}</p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {d.status.toUpperCase()} · Raised by {d.raisedByName}
                            </p>
                            <p className="text-sm text-slate-700 mt-1">{d.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(d.workId)}
                            className="min-h-[38px] px-4 bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            Open & Resolve
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    Simulated Settlement Queue ({dashboard.adminPendingPayments.length})
                  </h2>
                  {dashboard.adminPendingPayments.length === 0 ? (
                    <p className="bg-white border border-slate-200 p-6 text-sm text-slate-600">
                      No works awaiting completion settlement.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 bg-white border border-slate-200">
                      {dashboard.adminPendingPayments.map((w) => (
                        <div key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-900">{w.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {WORK_STATUS_LABELS[w.status].en} · Agreed:{' '}
                              {w.agreedAmountPaise !== null ? formatInrFromPaise(w.agreedAmountPaise) : '-'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedWorkId(w.id)}
                            className="min-h-[38px] px-4 border border-slate-300 text-xs font-semibold text-slate-900 cursor-pointer"
                          >
                            Update Ledger
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {selectedWorkId && (
        <WorkDetailModal
          workId={selectedWorkId}
          actor={actor}
          onClose={() => setSelectedWorkId(null)}
          onOpenAuth={onOpenAuth}
          onChanged={handleDataChanged}
        />
      )}
    </div>
  );
};
