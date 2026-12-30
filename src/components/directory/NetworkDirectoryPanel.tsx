import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MapPin,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { UserProfile } from '../../types/user';
import {
  INDIA_GEOGRAPHY_DATA,
  getMergedBlocks,
  getMergedDistricts,
  getMergedDivisionsForState,
} from '../../data/indiaGeography';
import {
  AppointmentStatus,
  DIRECTORY_EVENT_NAME,
  NETWORK_LEVELS,
  NETWORK_LEVEL_META,
  NetworkDirectoryEntry,
  NetworkLevel,
  VacancyApplication,
  addDirectorySlot,
  approveVacancyApplication,
  canActorApproveLevel,
  exportDirectoryCsv,
  getDirectoryEntries,
  getDirectorySummary,
  getVacancyApplications,
  rejectVacancyApplication,
  submitVacancyApplication,
  updateDirectorySlot,
  vacateDirectorySlot,
} from '../../services/networkDirectoryService';

const CUSTOM_OPTION = '__custom__';

interface NetworkDirectoryPanelProps {
  profile?: Partial<UserProfile> | null;
  mode?: 'super_admin' | 'authority' | 'public';
  onActionLog?: (action: string, target: string) => void;
}

export const NetworkDirectoryPanel: React.FC<NetworkDirectoryPanelProps> = ({
  profile,
  mode = 'super_admin',
  onActionLog,
}) => {
  const [entries, setEntries] = useState<NetworkDirectoryEntry[]>(() => getDirectoryEntries());
  const [apps, setApps] = useState<VacancyApplication[]>(() => getVacancyApplications());

  // Cascading hierarchical filters
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | NetworkLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>(
    mode === 'public' ? 'vacant' : 'all'
  );
  const [stateFilter, setStateFilter] = useState('all');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [blockFilter, setBlockFilter] = useState('all');
  const [villageFilter, setVillageFilter] = useState('all');

  const [sectionView, setSectionView] = useState<'directory' | 'approvals'>('directory');
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit Slot or Direct Appointment Modal (Super Admin)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [newLevel, setNewLevel] = useState<NetworkLevel>('block');
  const [newState, setNewState] = useState('Madhya Pradesh');
  const [newDivision, setNewDivision] = useState('');
  const [newDivisionCustom, setNewDivisionCustom] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newDistrictCustom, setNewDistrictCustom] = useState('');
  const [newBlock, setNewBlock] = useState('');
  const [newBlockCustom, setNewBlockCustom] = useState('');
  const [newVillage, setNewVillage] = useState('');
  const [newStatus, setNewStatus] = useState<AppointmentStatus>('vacant');
  const [newName, setNewName] = useState('');
  const [newIdCode, setNewIdCode] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRequirement, setNewRequirement] = useState('');
  const [newPlacementNote, setNewPlacementNote] = useState('');

  // Vacancy Application Modal (Public or Direct)
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applySlot, setApplySlot] = useState<NetworkDirectoryEntry | null>(null);
  const [appLevel, setAppLevel] = useState<NetworkLevel>('block');
  const [appState, setAppState] = useState('Madhya Pradesh');
  const [appDivision, setAppDivision] = useState('');
  const [appDistrict, setAppDistrict] = useState('');
  const [appBlock, setAppBlock] = useState('');
  const [appVillage, setAppVillage] = useState('');
  const [appName, setAppName] = useState(profile?.name || '');
  const [appPhone, setAppPhone] = useState(profile?.phone || '');
  const [appEmail, setAppEmail] = useState(profile?.email || '');
  const [appExp, setAppExp] = useState('');
  const [appMotivation, setAppMotivation] = useState('');
  const [appRequirement, setAppRequirement] = useState('');

  useEffect(() => {
    const sync = () => {
      setEntries(getDirectoryEntries());
      setApps(getVacancyApplications());
    };
    window.addEventListener(DIRECTORY_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DIRECTORY_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const summary = useMemo(() => getDirectorySummary(entries, apps), [entries, apps]);

  // Master India geography (ALL 28 States + 8 UTs) merged with live directory records
  const stateGroups = useMemo(() => {
    const statesList = INDIA_GEOGRAPHY_DATA.filter((s) => s.type === 'state');
    const utsList = INDIA_GEOGRAPHY_DATA.filter((s) => s.type === 'ut');
    const known = new Set(INDIA_GEOGRAPHY_DATA.map((s) => s.stateEn.toLowerCase()));
    const extraStates = Array.from(
      new Set(
        entries
          .map((e) => e.state)
          .filter((s) => s && s !== 'All India' && !known.has(s.toLowerCase()))
      )
    ).sort();
    return { statesList, utsList, extraStates };
  }, [entries]);

  const divisionOptions = useMemo(() => {
    const pool = stateFilter === 'all' ? entries : entries.filter((e) => e.state === stateFilter);
    return getMergedDivisionsForState(stateFilter, pool.map((e) => e.division));
  }, [entries, stateFilter]);

  const districtOptions = useMemo(() => {
    const pool = entries.filter(
      (e) =>
        (stateFilter === 'all' || e.state === stateFilter) &&
        (divisionFilter === 'all' || e.division === divisionFilter)
    );
    return getMergedDistricts(stateFilter, divisionFilter, pool.map((e) => e.district));
  }, [entries, stateFilter, divisionFilter]);

  const blockOptions = useMemo(() => {
    const pool = entries.filter(
      (e) =>
        (stateFilter === 'all' || e.state === stateFilter) &&
        (divisionFilter === 'all' || e.division === divisionFilter) &&
        (districtFilter === 'all' || e.district === districtFilter)
    );
    return getMergedBlocks(districtFilter, pool.map((e) => e.block));
  }, [entries, stateFilter, divisionFilter, districtFilter]);

  const villageOptions = useMemo(() => {
    const pool = entries.filter(
      (e) =>
        (stateFilter === 'all' || e.state === stateFilter) &&
        (divisionFilter === 'all' || e.division === divisionFilter) &&
        (districtFilter === 'all' || e.district === districtFilter) &&
        (blockFilter === 'all' || e.block === blockFilter)
    );
    return Array.from(new Set(pool.map((e) => e.village).filter(Boolean))).sort();
  }, [entries, stateFilter, divisionFilter, districtFilter, blockFilter]);

  // Cascading dropdown options inside the Add/Edit modal
  const modalDivisionOptions = useMemo(
    () =>
      getMergedDivisionsForState(
        newState,
        entries.filter((e) => e.state === newState).map((e) => e.division)
      ),
    [entries, newState]
  );

  const modalDistrictOptions = useMemo(
    () =>
      getMergedDistricts(
        newState,
        newDivision && newDivision !== CUSTOM_OPTION ? newDivision : 'all',
        entries.filter((e) => e.state === newState).map((e) => e.district)
      ),
    [entries, newState, newDivision]
  );

  const modalBlockOptions = useMemo(
    () =>
      getMergedBlocks(
        newDistrict && newDistrict !== CUSTOM_OPTION ? newDistrict : 'all',
        entries
          .filter((e) => e.state === newState && (!newDistrict || e.district === newDistrict))
          .map((e) => e.block)
      ),
    [entries, newState, newDistrict]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (levelFilter !== 'all' && e.level !== levelFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (stateFilter !== 'all' && e.state !== stateFilter) return false;
      if (divisionFilter !== 'all' && e.division !== divisionFilter) return false;
      if (districtFilter !== 'all' && e.district !== districtFilter) return false;
      if (blockFilter !== 'all' && e.block !== blockFilter) return false;
      if (villageFilter !== 'all' && e.village !== villageFilter) return false;
      if (!q) return true;
      return [
        e.postTitleHi,
        e.postTitleEn,
        e.state,
        e.division,
        e.district,
        e.block,
        e.village,
        e.appointeeName || '',
        e.appointeeIdCode || '',
        e.requirement || '',
        e.placementNote || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [
    entries,
    levelFilter,
    statusFilter,
    stateFilter,
    divisionFilter,
    districtFilter,
    blockFilter,
    villageFilter,
    searchQuery,
  ]);

  const visibleApplications = useMemo(() => {
    if (mode === 'super_admin' || profile?.role === 'super_admin') return apps;
    return apps.filter((a) => canActorApproveLevel(profile?.role, a.level));
  }, [apps, mode, profile?.role]);

  const pendingApprovalsCount = useMemo(
    () => visibleApplications.filter((a) => a.status === 'pending').length,
    [visibleApplications]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setLevelFilter('all');
    setStatusFilter(mode === 'public' ? 'vacant' : 'all');
    setStateFilter('all');
    setDivisionFilter('all');
    setDistrictFilter('all');
    setBlockFilter('all');
    setVillageFilter('all');
  };

  const openAddModalWithFilters = () => {
    setEditingSlotId(null);
    setNewLevel(levelFilter !== 'all' ? levelFilter : 'block');
    setNewState(stateFilter !== 'all' ? stateFilter : 'Madhya Pradesh');
    setNewDivision(divisionFilter !== 'all' ? divisionFilter : '');
    setNewDivisionCustom('');
    setNewDistrict(districtFilter !== 'all' ? districtFilter : '');
    setNewDistrictCustom('');
    setNewBlock(blockFilter !== 'all' ? blockFilter : '');
    setNewBlockCustom('');
    setNewVillage(villageFilter !== 'all' ? villageFilter : '');
    setNewStatus('vacant');
    setNewName('');
    setNewIdCode('');
    setNewPhone('');
    setNewEmail('');
    setNewRequirement('');
    setNewPlacementNote('');
    setAddModalOpen(true);
  };

  const openEditSlotModal = (slot: NetworkDirectoryEntry) => {
    setEditingSlotId(slot.id);
    setNewLevel(slot.level);
    setNewState(slot.state === 'All India' ? 'Delhi NCR' : slot.state);
    setNewDivision(slot.division);
    setNewDivisionCustom('');
    setNewDistrict(slot.district);
    setNewDistrictCustom('');
    setNewBlock(slot.block);
    setNewBlockCustom('');
    setNewVillage(slot.village);
    setNewStatus(slot.status);
    setNewName(slot.appointeeName || '');
    setNewIdCode(slot.appointeeIdCode || '');
    setNewPhone(slot.appointeePhone || '');
    setNewEmail(slot.appointeeEmail || '');
    setNewRequirement(slot.requirement || '');
    setNewPlacementNote(slot.placementNote || '');
    setAddModalOpen(true);
  };

  const openApplyForSlot = (slot?: NetworkDirectoryEntry) => {
    setApplySlot(slot || null);
    setAppLevel(slot?.level || (levelFilter !== 'all' ? levelFilter : 'block'));
    setAppState(
      slot?.state && slot.state !== 'All India'
        ? slot.state
        : stateFilter !== 'all'
        ? stateFilter
        : 'Madhya Pradesh'
    );
    setAppDivision(slot?.division || (divisionFilter !== 'all' ? divisionFilter : ''));
    setAppDistrict(slot?.district || (districtFilter !== 'all' ? districtFilter : ''));
    setAppBlock(slot?.block || (blockFilter !== 'all' ? blockFilter : ''));
    setAppVillage(slot?.village || (villageFilter !== 'all' ? villageFilter : ''));
    setAppName(profile?.name || '');
    setAppPhone(profile?.phone || '');
    setAppEmail(profile?.email || '');
    setAppExp('');
    setAppMotivation('');
    setAppRequirement(slot?.requirement || '');
    setApplyModalOpen(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDivision = newDivision === CUSTOM_OPTION ? newDivisionCustom.trim() : newDivision.trim();
    const resolvedDistrict = newDistrict === CUSTOM_OPTION ? newDistrictCustom.trim() : newDistrict.trim();
    const resolvedBlock = newBlock === CUSTOM_OPTION ? newBlockCustom.trim() : newBlock.trim();

    if (editingSlotId) {
      const updated = updateDirectorySlot(editingSlotId, {
        level: newLevel,
        state: newState,
        division: resolvedDivision || resolvedDistrict,
        district: resolvedDistrict,
        block: resolvedBlock,
        village: newVillage,
        status: newStatus,
        appointeeName: newName,
        appointeeIdCode: newIdCode,
        appointeePhone: newPhone,
        appointeeEmail: newEmail,
        approvedBy: profile?.name || 'सुपर एडमिन',
        requirement: newRequirement,
        placementNote: newPlacementNote,
      });
      setAddModalOpen(false);
      setEditingSlotId(null);
      if (updated) {
        onActionLog?.('Updated Directory Placement', `${updated.postTitleHi} · ${updated.district} (${updated.state})`);
        flash(`डायरेक्टरी विवरण अपडेट हो गया: ${updated.district}, ${updated.state}`);
      }
      return;
    }

    const created = addDirectorySlot({
      level: newLevel,
      state: newState,
      division: resolvedDivision || resolvedDistrict,
      district: resolvedDistrict,
      block: resolvedBlock,
      village: newVillage,
      status: newStatus,
      appointeeName: newName,
      appointeePhone: newPhone,
      appointeeEmail: newEmail,
      approvedBy: profile?.name || 'सुपर एडमिन',
      requirement: newRequirement,
      placementNote: newPlacementNote,
    });
    setAddModalOpen(false);
    setNewDivision('');
    setNewDivisionCustom('');
    setNewDistrict('');
    setNewDistrictCustom('');
    setNewBlock('');
    setNewBlockCustom('');
    setNewVillage('');
    setNewName('');
    setNewIdCode('');
    setNewPhone('');
    setNewEmail('');
    setNewRequirement('');
    setNewPlacementNote('');
    onActionLog?.(
      newStatus === 'filled' ? 'Direct Appointment Created' : 'New Vacancy Slot Added',
      `${created.postTitleHi} · ${created.district} (${created.state})`
    );
    flash(
      newStatus === 'filled'
        ? `नियुक्ति दर्ज हो गई: ${created.appointeeName} (${created.appointeeIdCode})`
        : `नया रिक्त पद जुड़ गया: ${created.postTitleHi} · ${created.district}`
    );
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = submitVacancyApplication({
      slotId: applySlot?.id,
      level: appLevel,
      state: appState,
      division: appDivision,
      district: appDistrict,
      block: appBlock,
      village: appVillage,
      applicantName: appName,
      applicantPhone: appPhone,
      applicantEmail: appEmail,
      experience: appExp,
      motivation: appMotivation,
      requirement: appRequirement,
    });
    setApplyModalOpen(false);
    onActionLog?.('Vacancy Application Submitted', `${created.applicantName} → ${created.district} (${created.level})`);
    flash(
      `आवेदन सफलतापूर्वक भेज दिया गया! अनुमोदन हेतु भेजा गया: ${created.routedToLabelHi}`
    );
  };

  const handleApprove = (app: VacancyApplication) => {
    const actor = profile?.name || 'सुपर एडमिन';
    const res = approveVacancyApplication(app.id, actor);
    if (res) {
      onActionLog?.('Approved Appointment', `${res.entry.appointeeName} (${res.entry.appointeeIdCode}) · ${res.entry.district}`);
      flash(`नियुक्ति स्वीकृत! ${res.entry.appointeeName} को पद आवंटित (${res.entry.appointeeIdCode})`);
    }
  };

  const handleReject = (app: VacancyApplication) => {
    const actor = profile?.name || 'सुपर एडमिन';
    rejectVacancyApplication(app.id, actor, 'उच्च अधिकारी समीक्षा में अस्वीकृत।');
    onActionLog?.('Rejected Vacancy Application', `${app.applicantName} · ${app.district}`);
    flash(`आवेदन अस्वीकृत किया गया: ${app.applicantName}`);
  };

  const handleVacate = (slot: NetworkDirectoryEntry) => {
    vacateDirectorySlot(slot.id);
    onActionLog?.('Vacated Network Post', `${slot.postTitleHi} · ${slot.district}`);
    flash(`पद अब रिक्त (Vacant) हो गया है — कोई भी नया आवेदन कर सकता है।`);
  };

  const isPrivileged = mode === 'super_admin' || mode === 'authority';

  return (
    <div className="space-y-6">
      {/* Header & Top Action Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
              राष्ट्रीय नेटवर्क नियंत्रण · State → Division → District → Block → Village
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {mode === 'public'
                ? 'रिक्त पद एवं सीधी नियुक्ति आवेदन केंद्र'
                : 'संपूर्ण नियुक्ति एवं रिक्त पद डायरेक्टरी'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              किस राज्य, संभाग, जिले, ब्लॉक या ग्राम में किस पद पर नियुक्ति हो चुकी है और कहाँ स्थान रिक्त है — पूरा विवरण और सीधी आवेदन/अनुमोदन प्रणाली।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openApplyForSlot()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>रिक्त पद हेतु आवेदन करें</span>
            </button>
            {mode === 'super_admin' && (
              <>
                <button
                  type="button"
                  onClick={openAddModalWithFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 text-amber-400" />
                  <span>नया पद / प्लेसमेंट जोड़ें</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportDirectoryCsv(filteredEntries)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs tabular-nums">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-slate-500">कुल पद (Total Posts)</p>
            <p className="font-brand text-2xl font-bold text-slate-900 mt-1">{summary.total}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-emerald-800">नियुक्त (Filled)</p>
            <p className="font-brand text-2xl font-bold text-emerald-900 mt-1">{summary.filled}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <p className="text-amber-900">रिक्त स्थान (Vacant)</p>
            <p className="font-brand text-2xl font-bold text-amber-900 mt-1">{summary.vacant}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
            <p className="text-sky-900">लंबित आवेदन (Pending)</p>
            <p className="font-brand text-2xl font-bold text-sky-900 mt-1">{summary.pendingApps}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
            <p className="text-slate-500">कवर क्षेत्र (States / Dist.)</p>
            <p className="font-brand text-2xl font-bold text-slate-900 mt-1">
              {summary.coveredStates} / {summary.coveredDistricts}
            </p>
          </div>
        </div>

        {/* Post-wise Breakdown Mini Strip */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3 border-t border-slate-100 text-xs tabular-nums">
          {summary.byLevel.map((b) => (
            <button
              key={b.level}
              type="button"
              onClick={() => {
                setSectionView('directory');
                setLevelFilter(b.level);
              }}
              className="text-left hover:text-red-700 transition-colors cursor-pointer"
            >
              <span className="font-bold text-slate-800">{b.labelHi}:</span>{' '}
              <span className="text-emerald-700 font-semibold">{b.filled}</span>
              <span className="text-slate-400"> / </span>
              <span className="text-amber-700 font-semibold">{b.vacant} रिक्त</span>
            </button>
          ))}
        </div>

        {/* Directory vs Approvals Switch */}
        {isPrivileged && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSectionView('directory')}
              className={`rounded-lg px-4 py-2 cursor-pointer transition-colors ${
                sectionView === 'directory'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              संपूर्ण डायरेक्टरी सूची ({filteredEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionView('approvals')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 cursor-pointer transition-colors ${
                sectionView === 'approvals'
                  ? 'bg-red-700 text-white'
                  : 'bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              <span>लंबित आवेदन व अनुमोदन कतार</span>
              {pendingApprovalsCount > 0 && (
                <span className="rounded bg-white text-red-800 px-1.5 py-0.5 text-[10px] font-black tabular-nums">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* DIRECTORY VIEW */}
      {sectionView === 'directory' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 shadow-xs">
          {/* Search + Cascading Geo Filters */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="नाम, पद, ID कोड, राज्य, जिला, ब्लॉक या ग्राम खोजें..."
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-xs text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                फ़िल्टर रीसेट करें
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs">
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as 'all' | NetworkLevel)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by Post Level"
              >
                <option value="all">सभी पद (All Posts)</option>
                {NETWORK_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {NETWORK_LEVEL_META[lv].labelHi}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by Status"
              >
                <option value="all">सभी स्थिति</option>
                <option value="filled">नियुक्त (Filled)</option>
                <option value="vacant">रिक्त (Vacant)</option>
              </select>

              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setDivisionFilter('all');
                  setDistrictFilter('all');
                  setBlockFilter('all');
                  setVillageFilter('all');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by State"
              >
                <option value="all">सभी राज्य व UT (36)</option>
                <optgroup label="राज्य (28 States)">
                  {stateGroups.statesList.map((st) => (
                    <option key={st.code} value={st.stateEn}>
                      {st.stateHi} ({st.stateEn})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="केंद्र शासित प्रदेश (8 UTs)">
                  {stateGroups.utsList.map((st) => (
                    <option key={st.code} value={st.stateEn}>
                      {st.stateHi} ({st.stateEn})
                    </option>
                  ))}
                </optgroup>
                {stateGroups.extraStates.length > 0 && (
                  <optgroup label="अन्य प्रविष्टियाँ">
                    {stateGroups.extraStates.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </optgroup>
                )}
              </select>

              <select
                value={divisionFilter}
                onChange={(e) => {
                  setDivisionFilter(e.target.value);
                  setDistrictFilter('all');
                  setBlockFilter('all');
                  setVillageFilter('all');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by Division"
              >
                <option value="all">सभी संभाग</option>
                {divisionOptions.map((dv) => (
                  <option key={dv} value={dv}>{dv}</option>
                ))}
              </select>

              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setBlockFilter('all');
                  setVillageFilter('all');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by District"
              >
                <option value="all">सभी जिला</option>
                {districtOptions.map((dt) => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>

              <select
                value={blockFilter}
                onChange={(e) => {
                  setBlockFilter(e.target.value);
                  setVillageFilter('all');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                aria-label="Filter by Block"
              >
                <option value="all">सभी ब्लॉक</option>
                {blockOptions.map((bl) => (
                  <option key={bl} value={bl}>{bl}</option>
                ))}
              </select>

              <select
                value={villageFilter}
                onChange={(e) => setVillageFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 col-span-2 sm:col-span-1"
                aria-label="Filter by Village or Ward"
              >
                <option value="all">सभी ग्राम पंचायत / वार्ड</option>
                {villageOptions.map((vl) => (
                  <option key={vl} value={vl}>{vl}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Results Table */}
          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center space-y-3">
              <MapPin className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                इस फ़िल्टर के लिए अभी कोई पद रिकॉर्ड दर्ज नहीं है
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                यदि कोई संभाग, जिला, ब्लॉक या ग्राम पंचायत सूची में नहीं है या नया प्लेसमेंट जोड़ना चाहते हैं, तो नीचे से सीधे कस्टम फ़ील्ड में दर्ज कर सकते हैं।
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {mode === 'super_admin' && (
                  <button
                    type="button"
                    onClick={openAddModalWithFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-400" />
                    <span>इस स्थान के लिए पद / प्लेसमेंट जोड़ें</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openApplyForSlot()}
                  className="rounded-lg bg-red-700 hover:bg-red-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  इस क्षेत्र के लिए नया आवेदन दर्ज करें
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 pr-3">स्तर / पद</th>
                    <th className="py-2.5 pr-3">राज्य → संभाग → जिला</th>
                    <th className="py-2.5 pr-3">ब्लॉक / ग्राम पंचायत-वार्ड</th>
                    <th className="py-2.5 pr-3">नियुक्त प्रतिनिधि / आवश्यकता</th>
                    <th className="py-2.5 pr-3">स्थिति</th>
                    <th className="py-2.5 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => {
                    const meta = NETWORK_LEVEL_META[entry.level];
                    const isFilled = entry.status === 'filled';
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 pr-3">
                          <p className="font-bold text-slate-900">{entry.postTitleHi}</p>
                          <p className="text-[11px] text-slate-500">{meta.labelHi} · अनुमोदन: {meta.approverLabelHi}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-800">{entry.district}, {entry.state}</p>
                          <p className="text-[11px] text-slate-500">संभाग: {entry.division}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="text-slate-800 font-medium">{entry.block}</p>
                          <p className="text-[11px] text-slate-500">{entry.village}</p>
                        </td>
                        <td className="py-3 pr-3">
                          {isFilled ? (
                            <div>
                              <p className="font-bold text-slate-900 flex items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                                <span>{entry.appointeeName}</span>
                              </p>
                              <p className="text-[10.5px] text-slate-500 font-mono">
                                {entry.appointeeIdCode}
                                {mode === 'super_admin' && entry.appointeePhone ? ` · ${entry.appointeePhone}` : ''}
                              </p>
                            </div>
                          ) : (
                            <span className="text-amber-700 font-medium">रिक्त — आवेदन के लिए खुला</span>
                          )}
                          {entry.requirement && (
                            <p className="text-[10.5px] text-slate-600 mt-0.5">
                              <span className="font-semibold text-slate-700">आवश्यकता:</span> {entry.requirement}
                            </p>
                          )}
                          {entry.placementNote && (
                            <p className="text-[10.5px] text-slate-500 mt-0.5">
                              <span className="font-semibold text-slate-600">प्लेसमेंट नोट:</span> {entry.placementNote}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              isFilled ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isFilled ? 'नियुक्त' : 'रिक्त स्थान'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {mode === 'super_admin' && (
                              <button
                                type="button"
                                onClick={() => openEditSlotModal(entry)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                                title="स्थान, प्लेसमेंट या आवश्यकता संपादित करें"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>अपडेट</span>
                              </button>
                            )}
                            {isFilled ? (
                              mode === 'super_admin' && entry.level !== 'national' ? (
                                <button
                                  type="button"
                                  onClick={() => handleVacate(entry)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                                >
                                  <UserMinus className="h-3 w-3" />
                                  <span>रिक्त करें</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">सक्रिय</span>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={() => openApplyForSlot(entry)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-700 hover:bg-red-800 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                <UserPlus className="h-3 w-3" />
                                <span>आवेदन करें</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[11px] text-slate-500">
            * भारत के सभी <strong>28 राज्य व 8 केंद्र शासित प्रदेश (36)</strong> और उनके संभाग व जिले सूची में शामिल हैं। यदि कोई ब्लॉक या ग्राम पंचायत सूची में न दिखे, तो &ldquo;नया पद / प्लेसमेंट जोड़ें&rdquo; या &ldquo;अपडेट&rdquo; में <strong>अन्य / कस्टम दर्ज करें</strong> चुनकर सीधे नाम, आवश्यकता और नियुक्त व्यक्ति का विवरण जोड़ सकते हैं।
          </p>
        </div>
      )}

      {/* APPROVALS QUEUE VIEW */}
      {sectionView === 'approvals' && isPrivileged && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-red-700" />
                <span>पदानुक्रमित आवेदन अनुमोदन कतार (Hierarchical Approvals)</span>
              </h3>
              <p className="text-slate-500 mt-0.5">
                ग्राम → ब्लॉक समन्वयक | ब्लॉक → जिला प्रभारी | जिला → संभाग ब्यूरो | संभाग → राज्य एडमिन | राज्य → सुपर एडमिन
              </p>
            </div>
          </div>

          {visibleApplications.length === 0 ? (
            <p className="text-slate-500 py-8 text-center">अभी कोई आवेदन लंबित नहीं है।</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {visibleApplications.map((app) => (
                <div key={app.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{app.applicantName}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-red-700">{app.postTitleHi}</span>
                      <span className="text-slate-400">·</span>
                      <span
                        className={`font-bold ${
                          app.status === 'approved'
                            ? 'text-emerald-700'
                            : app.status === 'rejected'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {app.status === 'approved' ? 'स्वीकृत' : app.status === 'rejected' ? 'अस्वीकृत' : 'लंबित'}
                      </span>
                    </div>
                    <p className="text-slate-700">
                      <strong>स्थान:</strong> {app.village}, {app.block}, {app.district} ({app.division}) — {app.state}
                    </p>
                    <p className="text-slate-600">
                      <strong>अनुभव:</strong> {app.experience || 'उल्लेख नहीं'} · <strong>रूटिंग:</strong> {app.routedToLabelHi}
                    </p>
                    <p className="text-slate-500 font-mono text-[11px]">
                      संपर्क: {app.applicantPhone} · {app.applicantEmail}
                    </p>
                    {app.reviewNote && (
                      <p className="text-emerald-800 text-[11px] font-semibold">समीक्षा टिप्पणी: {app.reviewNote}</p>
                    )}
                  </div>

                  {app.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApprove(app)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>नियुक्ति स्वीकृत करें</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(app)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 px-3 py-2 font-bold cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>अस्वीकार</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT SLOT & DIRECT APPOINTMENT MODAL */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => {
            setAddModalOpen(false);
            setEditingSlotId(null);
          }}
        >
          <form
            onSubmit={handleAddSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4 text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-slate-900">
                  {editingSlotId ? 'प्लेसमेंट / पद विवरण अपडेट करें' : 'नया पद, आवश्यकता या प्लेसमेंट जोड़ें'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  सूची में कोई संभाग, जिला या ब्लॉक न मिले तो &ldquo;अन्य / कस्टम दर्ज करें&rdquo; चुनकर स्वयं लिखें।
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddModalOpen(false);
                  setEditingSlotId(null);
                }}
                className="p-1 text-slate-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">पद स्तर (Level)</label>
                <select value={newLevel} onChange={(e) => setNewLevel(e.target.value as NetworkLevel)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white">
                  {NETWORK_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>{NETWORK_LEVEL_META[lv].postTitleHi}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">स्थिति (Status)</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as AppointmentStatus)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white">
                  <option value="vacant">रिक्त स्थान (Vacant)</option>
                  <option value="filled">प्लेसमेंट हो चुका / नियुक्त (Filled)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">राज्य / केंद्र शासित प्रदेश (36)</label>
                <select
                  value={newState}
                  onChange={(e) => {
                    setNewState(e.target.value);
                    setNewDivision('');
                    setNewDivisionCustom('');
                    setNewDistrict('');
                    setNewDistrictCustom('');
                    setNewBlock('');
                    setNewBlockCustom('');
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <optgroup label="राज्य (28 States)">
                    {stateGroups.statesList.map((s) => (
                      <option key={s.code} value={s.stateEn}>{s.stateHi} ({s.stateEn})</option>
                    ))}
                  </optgroup>
                  <optgroup label="केंद्र शासित प्रदेश (8 UTs)">
                    {stateGroups.utsList.map((s) => (
                      <option key={s.code} value={s.stateEn}>{s.stateHi} ({s.stateEn})</option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">संभाग / रीज़न</label>
                <select
                  value={newDivision && modalDivisionOptions.includes(newDivision) ? newDivision : newDivision ? CUSTOM_OPTION : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewDivision(val);
                    if (val !== CUSTOM_OPTION) setNewDivisionCustom('');
                    setNewDistrict('');
                    setNewDistrictCustom('');
                    setNewBlock('');
                    setNewBlockCustom('');
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <option value="">संभाग चुनें...</option>
                  {modalDivisionOptions.map((dv) => (
                    <option key={dv} value={dv}>{dv}</option>
                  ))}
                  <option value={CUSTOM_OPTION}>+ अन्य / कस्टम संभाग दर्ज करें</option>
                </select>
                {(newDivision === CUSTOM_OPTION || (newDivision && !modalDivisionOptions.includes(newDivision))) && (
                  <input
                    type="text"
                    required
                    value={newDivision === CUSTOM_OPTION ? newDivisionCustom : newDivision}
                    onChange={(e) => {
                      setNewDivision(CUSTOM_OPTION);
                      setNewDivisionCustom(e.target.value);
                    }}
                    placeholder="नया संभाग / रीज़न नाम लिखें..."
                    className="mt-1.5 w-full rounded-lg border border-amber-400 bg-amber-50/40 px-2.5 py-1.5"
                  />
                )}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">जिला (District)</label>
                <select
                  value={newDistrict && modalDistrictOptions.includes(newDistrict) ? newDistrict : newDistrict ? CUSTOM_OPTION : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewDistrict(val);
                    if (val !== CUSTOM_OPTION) setNewDistrictCustom('');
                    setNewBlock('');
                    setNewBlockCustom('');
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <option value="">जिला चुनें...</option>
                  {modalDistrictOptions.map((dt) => (
                    <option key={dt} value={dt}>{dt}</option>
                  ))}
                  <option value={CUSTOM_OPTION}>+ अन्य / कस्टम जिला दर्ज करें</option>
                </select>
                {(newDistrict === CUSTOM_OPTION || (newDistrict && !modalDistrictOptions.includes(newDistrict))) && (
                  <input
                    type="text"
                    required
                    value={newDistrict === CUSTOM_OPTION ? newDistrictCustom : newDistrict}
                    onChange={(e) => {
                      setNewDistrict(CUSTOM_OPTION);
                      setNewDistrictCustom(e.target.value);
                    }}
                    placeholder="नया जिला नाम लिखें..."
                    className="mt-1.5 w-full rounded-lg border border-amber-400 bg-amber-50/40 px-2.5 py-1.5"
                  />
                )}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ब्लॉक / तहसील</label>
                <select
                  value={newBlock && modalBlockOptions.includes(newBlock) ? newBlock : newBlock ? CUSTOM_OPTION : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewBlock(val);
                    if (val !== CUSTOM_OPTION) setNewBlockCustom('');
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
                >
                  <option value="">ब्लॉक चुनें...</option>
                  {modalBlockOptions.map((bl) => (
                    <option key={bl} value={bl}>{bl}</option>
                  ))}
                  <option value={CUSTOM_OPTION}>+ अन्य / कस्टम ब्लॉक दर्ज करें</option>
                </select>
                {(newBlock === CUSTOM_OPTION || (newBlock && !modalBlockOptions.includes(newBlock))) && (
                  <input
                    type="text"
                    required
                    value={newBlock === CUSTOM_OPTION ? newBlockCustom : newBlock}
                    onChange={(e) => {
                      setNewBlock(CUSTOM_OPTION);
                      setNewBlockCustom(e.target.value);
                    }}
                    placeholder="ब्लॉक / तहसील नाम लिखें..."
                    className="mt-1.5 w-full rounded-lg border border-amber-400 bg-amber-50/40 px-2.5 py-1.5"
                  />
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">ग्राम पंचायत / वार्ड (कस्टम नाम दर्ज करें)</label>
                <input
                  type="text"
                  required
                  value={newVillage}
                  onChange={(e) => setNewVillage(e.target.value)}
                  placeholder="उदा. ग्राम पंचायत कोठरी / वार्ड-5 / नगर पंचायत"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">आवश्यकता / योग्यता (Requirement)</label>
                <input
                  type="text"
                  value={newRequirement}
                  onChange={(e) => setNewRequirement(e.target.value)}
                  placeholder="उदा. 2 वर्ष स्थानीय रिपोर्टिंग, स्मार्टफोन वीडियो, हिंदी/स्थानीय भाषा..."
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">अतिरिक्त प्लेसमेंट विवरण (कहाँ प्लेसमेंट / विशेष नोट)</label>
                <input
                  type="text"
                  value={newPlacementNote}
                  onChange={(e) => setNewPlacementNote(e.target.value)}
                  placeholder="उदा. तहसील कार्यालय क्षेत्र कवरेज / पूर्व कार्यक्षेत्र / विशेष ज़िम्मेदारी..."
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
            </div>

            {newStatus === 'filled' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">नियुक्त व्यक्ति का नाम (कौन व्यक्ति है)</label>
                  <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ID कोड (वैकल्पिक)</label>
                  <input type="text" value={newIdCode} onChange={(e) => setNewIdCode(e.target.value)} placeholder="ऑटो-जेनरेट होगा" className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                  <input type="tel" required value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">ईमेल</label>
                  <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAddModalOpen(false);
                  setEditingSlotId(null);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 font-bold cursor-pointer"
              >
                रद्द करें
              </button>
              <button type="submit" className="rounded-lg bg-slate-900 text-white px-5 py-2 font-bold cursor-pointer">
                {editingSlotId ? 'अपडेट सुरक्षित करें' : 'सुरक्षित करें'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VACANCY APPLICATION MODAL */}
      {applyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setApplyModalOpen(false)}
        >
          <form
            onSubmit={handleApplySubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-slate-900">रिक्त पद हेतु सीधा आवेदन</h3>
                <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
                  यह आवेदन स्वतः अनुमोदन हेतु जाएगा: {NETWORK_LEVEL_META[appLevel].approverLabelHi}
                </p>
              </div>
              <button type="button" onClick={() => setApplyModalOpen(false)} className="p-1 text-slate-500 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">पद स्तर चुनें</label>
                <select value={appLevel} onChange={(e) => setAppLevel(e.target.value as NetworkLevel)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white disabled:bg-slate-100">
                  {NETWORK_LEVELS.filter((l) => l !== 'national').map((lv) => (
                    <option key={lv} value={lv}>{NETWORK_LEVEL_META[lv].postTitleHi}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">राज्य / केंद्र शासित प्रदेश (36)</label>
                <select value={appState} onChange={(e) => setAppState(e.target.value)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white disabled:bg-slate-100">
                  <optgroup label="राज्य (28 States)">
                    {stateGroups.statesList.map((s) => (
                      <option key={s.code} value={s.stateEn}>{s.stateHi} ({s.stateEn})</option>
                    ))}
                  </optgroup>
                  <optgroup label="केंद्र शासित प्रदेश (8 UTs)">
                    {stateGroups.utsList.map((s) => (
                      <option key={s.code} value={s.stateEn}>{s.stateHi} ({s.stateEn})</option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">संभाग / रीज़न</label>
                <input type="text" required value={appDivision} onChange={(e) => setAppDivision(e.target.value)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 disabled:bg-slate-100" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">जिला (District)</label>
                <input type="text" required value={appDistrict} onChange={(e) => setAppDistrict(e.target.value)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 disabled:bg-slate-100" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ब्लॉक / तहसील</label>
                <input type="text" required value={appBlock} onChange={(e) => setAppBlock(e.target.value)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 disabled:bg-slate-100" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ग्राम पंचायत / वार्ड</label>
                <input type="text" required value={appVillage} onChange={(e) => setAppVillage(e.target.value)} disabled={Boolean(applySlot)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 disabled:bg-slate-100" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">आवश्यकता / कौशल (Requirement)</label>
                <input type="text" value={appRequirement} onChange={(e) => setAppRequirement(e.target.value)} placeholder="उदा. कौन सा कार्य/क्षेत्र कवर करेंगे..." className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                <label className="block font-bold text-slate-700 mb-1">आवेदक का पूरा नाम</label>
                <input type="text" required value={appName} onChange={(e) => setAppName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                <input type="tel" required value={appPhone} onChange={(e) => setAppPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ईमेल</label>
                <input type="email" required value={appEmail} onChange={(e) => setAppEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">अनुभव / योग्यता</label>
                <input type="text" required value={appExp} onChange={(e) => setAppExp(e.target.value)} placeholder="उदा. 2 वर्ष रिपोर्टिंग, वीडियो शूटिंग, लोकल नेटवर्क" className="w-full rounded-lg border border-slate-300 px-2.5 py-2" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">क्यों जुड़ना चाहते हैं?</label>
                <textarea rows={2} required value={appMotivation} onChange={(e) => setAppMotivation(e.target.value)} className="w-full rounded-lg border border-slate-300 p-2.5" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setApplyModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 font-bold cursor-pointer">रद्द करें</button>
              <button type="submit" className="rounded-lg bg-red-700 hover:bg-red-800 text-white px-5 py-2 font-bold cursor-pointer">आवेदन भेजें</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
