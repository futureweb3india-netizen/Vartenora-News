import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ToggleLeft,
  ToggleRight,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../../types/user';
import {
  APPLICATION_STATUS_META,
  CAREER_DEPARTMENT_META,
  CareerDepartment,
  CareerEmploymentType,
  CareerJobApplication,
  CareerJobOpening,
  CareerWorkMode,
  JobApplicationStatus,
} from '../../services/careersEngine';
import {
  AdminCareersOverviewPayload,
  CAREERS_EVENT_NAME,
  createAdminCareerJob,
  fetchAdminCareersOverview,
  updateAdminCareerApplication,
  updateAdminCareerJob,
  updateAdminCareerSettings,
} from '../../services/careersApiClient';

interface CareersAdminPanelProps {
  profile: Partial<UserProfile> | null | undefined;
  onActionLog?: (action: string, target: string) => void;
}

const STATUS_KEYS: JobApplicationStatus[] = ['new', 'shortlisted', 'interview', 'hired', 'rejected'];

export const CareersAdminPanel: React.FC<CareersAdminPanelProps> = ({ profile, onActionLog }) => {
  const auth = useMemo(() => {
    if (!profile?.uid || !profile?.role) return null;
    if (profile.role !== 'admin' && profile.role !== 'super_admin') return null;
    return { uid: profile.uid, role: profile.role };
  }, [profile?.uid, profile?.role]);

  const [data, setData] = useState<AdminCareersOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [subTab, setSubTab] = useState<'applications' | 'jobs'>('applications');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | JobApplicationStatus>('all');
  const [selectedApp, setSelectedApp] = useState<CareerJobApplication | null>(null);
  const [hrNoteDraft, setHrNoteDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const [notifyEmailInput, setNotifyEmailInput] = useState('');
  const [newJobOpen, setNewJobOpen] = useState(false);
  const [jobTitleHi, setJobTitleHi] = useState('');
  const [jobTitleEn, setJobTitleEn] = useState('');
  const [jobDept, setJobDept] = useState<CareerDepartment>('field-network');
  const [jobMode, setJobMode] = useState<CareerWorkMode>('Field');
  const [jobType, setJobType] = useState<CareerEmploymentType>('Commission + Retainer');
  const [jobLocation, setJobLocation] = useState('अखिल भारतीय / जिला स्तर');
  const [jobOpenings, setJobOpenings] = useState(10);
  const [jobComp, setJobComp] = useState('');
  const [jobExp, setJobExp] = useState('0–3 वर्ष');
  const [jobSummary, setJobSummary] = useState('');
  const [jobWhy, setJobWhy] = useState('');
  const [jobResp, setJobResp] = useState('');
  const [jobReq, setJobReq] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadOverview = async () => {
    if (!auth) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchAdminCareersOverview(auth);
      setData(payload);
      setNotifyEmailInput(payload.notificationEmail);
    } catch (err: any) {
      setError(err?.message || 'आवेदन डेटा लोड करने में समस्या आई।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    const sync = () => loadOverview();
    window.addEventListener(CAREERS_EVENT_NAME, sync);
    return () => window.removeEventListener(CAREERS_EVENT_NAME, sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.uid, auth?.role]);

  const filteredApps = useMemo(() => {
    const list = data?.applications || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (q) {
        const hay = [
          a.referenceNo,
          a.applicantName,
          a.applicantEmail,
          a.applicantPhone,
          a.jobTitleHi,
          a.jobTitleEn,
          a.state,
          a.district,
          a.blockOrCity,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data?.applications, searchQuery, statusFilter]);

  const handleUpdateApplication = async (
    app: CareerJobApplication,
    status: JobApplicationStatus,
    hrNote?: string
  ) => {
    if (!auth) return;
    setSaving(true);
    try {
      const res = await updateAdminCareerApplication(app.id, { status, hrNote }, auth);
      onActionLog?.(`Career app ${status}`, `${app.referenceNo} - ${app.applicantName}`);
      showToast(`आवेदन स्थिति '${APPLICATION_STATUS_META[status].labelHi}' अपडेट की गई।`);
      if (selectedApp?.id === app.id) {
        setSelectedApp(res.application);
      }
      await loadOverview();
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'अपडेट असफल'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleJob = async (job: CareerJobOpening) => {
    if (!auth) return;
    try {
      await updateAdminCareerJob(job.id, { isOpen: !job.isOpen }, auth);
      onActionLog?.(job.isOpen ? 'Closed job opening' : 'Reopened job opening', job.titleHi);
      showToast(job.isOpen ? 'जॉब ओपनिंग बंद की गई।' : 'जॉब ओपनिंग पुनः चालू की गई।');
      await loadOverview();
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'बदलाव असफल'}`);
    }
  };

  const handleSaveNotifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    try {
      await updateAdminCareerSettings(notifyEmailInput.trim(), auth);
      onActionLog?.('Updated career notification email', notifyEmailInput.trim());
      showToast('नोटिफिकेशन ईमेल सफलतापूर्वक अपडेट किया गया।');
      await loadOverview();
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'अमान्य ईमेल'}`);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setSaving(true);
    try {
      await createAdminCareerJob(
        {
          titleHi: jobTitleHi.trim(),
          titleEn: jobTitleEn.trim() || jobTitleHi.trim(),
          department: jobDept,
          workMode: jobMode,
          employmentType: jobType,
          location: jobLocation.trim(),
          openingsCount: Number(jobOpenings) || 1,
          compensation: jobComp.trim() || 'अनुभव / प्रदर्शन के अनुसार',
          experience: jobExp.trim() || '0–3 वर्ष',
          summaryHi: jobSummary.trim() || jobTitleHi.trim(),
          whyNeededHi: jobWhy.trim() || undefined,
          responsibilities: jobResp,
          requirements: jobReq,
        },
        auth
      );
      onActionLog?.('Created job opening', jobTitleHi.trim());
      showToast('नई जॉब ओपनिंग Future With Us पेज पर प्रकाशित हो गई।');
      setNewJobOpen(false);
      setJobTitleHi('');
      setJobTitleEn('');
      setJobComp('');
      setJobSummary('');
      setJobWhy('');
      setJobResp('');
      setJobReq('');
      await loadOverview();
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'जॉब बनाने में त्रुटि'}`);
    } finally {
      setSaving(false);
    }
  };

  if (!auth) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-900">
        यह अनुभाग केवल Admin और Super Admin भूमिका के लिए उपलब्ध है।
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-slate-950 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Future With Us · Hiring &amp; Talent Desk
            </p>
            <h2 className="font-editorial text-2xl font-bold mt-1">
              जॉब ओपनिंग व आवेदन प्रबंधन
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              सभी नए उम्मीदवार सीधे यहाँ दिखते हैं — शॉर्टलिस्ट करें, नोट्स जोड़ें, कॉल या ईमेल करें, और नई पोस्ट प्रकाशित करें।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>रिफ्रेश</span>
            </button>
            <button
              type="button"
              onClick={() => setNewJobOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>नई जॉब पोस्ट करें</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-800">
          <div>
            <p className="text-[11px] text-slate-400">कुल आवेदन</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {data?.counts.totalApps ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">नए (New)</p>
            <p className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
              {data?.counts.newApps ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">शॉर्टलिस्टेड</p>
            <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">
              {data?.counts.shortlisted ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">इंटरव्यू</p>
            <p className="font-mono text-2xl font-bold text-violet-300 tabular-nums">
              {data?.counts.interview ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">चयनित</p>
            <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {data?.counts.hired ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">खुले पद</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {data?.counts.openJobs ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Notification email config */}
      <form
        onSubmit={handleSaveNotifyEmail}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="space-y-0.5 text-xs">
          <p className="font-bold text-slate-900 flex items-center gap-1.5">
            <Mail className="h-4 w-4 text-red-700" />
            <span>आवेदन सूचना ईमेल (Notification Email)</span>
          </p>
          <p className="text-slate-500">
            {data?.emailConfigured
              ? 'ऑटो ईमेल गेटवे सक्रिय है — नए आवेदन की सूचना तुरंत इस ईमेल पर भेजी जाएगी।'
              : 'सभी आवेदन इस पैनल में तुरंत सेव होते हैं। ऑटोमैटिक मेल के लिए सर्वर में RESEND_API_KEY सेट करें (तब तक 1-क्लिक ईमेल बटन उपलब्ध है)।'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="email"
            required
            value={notifyEmailInput}
            onChange={(e) => setNotifyEmailInput(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 w-60"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            सेव करें
          </button>
        </div>
      </form>

      {/* Sub Tabs */}
      <div className="flex items-center gap-5 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setSubTab('applications')}
          className={`pb-2.5 text-xs font-bold border-b-2 cursor-pointer inline-flex items-center gap-1.5 ${
            subTab === 'applications'
              ? 'border-red-700 text-red-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>प्राप्त आवेदन ({data?.applications.length ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('jobs')}
          className={`pb-2.5 text-xs font-bold border-b-2 cursor-pointer inline-flex items-center gap-1.5 ${
            subTab === 'jobs'
              ? 'border-red-700 text-red-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" />
          <span>जॉब ओपनिंग ({data?.jobs.length ?? 0})</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">डेटा लोड हो रहा है...</div>
      ) : subTab === 'applications' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="नाम, फ़ोन, ईमेल, संदर्भ नंबर या जिला खोजें..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-slate-900 focus:outline-hidden"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | JobApplicationStatus)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-hidden"
            >
              <option value="all">सभी स्थिति (All)</option>
              {STATUS_KEYS.map((s) => (
                <option key={s} value={s}>
                  {APPLICATION_STATUS_META[s].labelHi}
                </option>
              ))}
            </select>
          </div>

          {filteredApps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              अभी कोई जॉब आवेदन प्राप्त नहीं हुआ है। जब कोई उम्मीदवार &ldquo;Future With Us&rdquo; पेज से आवेदन करेगा, तो वह तुरंत यहाँ दिखाई देगा।
            </div>
          ) : (
            <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-bold">उम्मीदवार / संदर्भ</th>
                    <th className="px-4 py-3 font-bold">पद</th>
                    <th className="px-4 py-3 font-bold">स्थान</th>
                    <th className="px-4 py-3 font-bold">संपर्क</th>
                    <th className="px-4 py-3 font-bold">स्थिति</th>
                    <th className="px-4 py-3 font-bold text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.map((app) => {
                    const meta = APPLICATION_STATUS_META[app.status];
                    return (
                      <tr key={app.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{app.applicantName}</p>
                          <p className="font-mono text-[10px] text-slate-500">{app.referenceNo}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{app.jobTitleHi}</p>
                          <p className="text-[10px] text-slate-500">{app.jobCode}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {[app.blockOrCity, app.district, app.state].filter(Boolean).join(', ')}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <p>{app.applicantPhone}</p>
                          <p className="text-[10px] text-slate-500">{app.applicantEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                            {meta.labelHi}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedApp(app);
                              setHrNoteDraft(app.hrNote || '');
                            }}
                            className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                          >
                            देखें / अपडेट करें
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.jobs || []).map((job) => (
            <div
              key={job.id}
              className={`rounded-xl border p-4 bg-white flex flex-col justify-between gap-3 ${
                job.isOpen ? 'border-slate-200' : 'border-slate-200 opacity-65'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-slate-500">
                    {job.code} · {CAREER_DEPARTMENT_META[job.department].labelHi}
                  </span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded ${
                      job.isOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {job.isOpen ? 'सक्रिय (Open)' : 'बंद (Closed)'}
                  </span>
                </div>
                <h3 className="font-editorial text-lg font-bold text-slate-900 mt-1">{job.titleHi}</h3>
                <p className="text-xs text-slate-500">{job.location} · {job.openingsCount} रिक्तियां</p>
                <p className="text-xs text-emerald-800 font-semibold mt-1">{job.compensation}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">{job.workMode} · {job.employmentType}</span>
                <button
                  type="button"
                  onClick={() => handleToggleJob(job)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 hover:text-red-700 cursor-pointer"
                >
                  {job.isOpen ? (
                    <>
                      <ToggleRight className="h-4 w-4 text-emerald-600" />
                      <span>बंद करें</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="h-4 w-4 text-slate-400" />
                      <span>चालू करें</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Application Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="bg-slate-950 text-white px-5 py-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] text-amber-400">{selectedApp.referenceNo}</p>
                <h3 className="font-editorial text-xl font-bold">{selectedApp.applicantName}</h3>
                <p className="text-xs text-slate-300">{selectedApp.jobTitleHi}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div>
                  <span className="text-slate-500 block">फ़ोन</span>
                  <strong>{selectedApp.applicantPhone}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">ईमेल</span>
                  <strong className="break-all">{selectedApp.applicantEmail}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">स्थान</span>
                  <strong>{[selectedApp.blockOrCity, selectedApp.district, selectedApp.state].filter(Boolean).join(', ')}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">अनुभव / उपलब्धता</span>
                  <strong>{selectedApp.experienceYears || '-'} · {selectedApp.availability || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">अपेक्षित आय</span>
                  <strong>{selectedApp.expectedCompensation || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">भाषाएं</span>
                  <strong>{selectedApp.languages || '-'}</strong>
                </div>
              </div>

              {selectedApp.portfolioOrResumeUrl && (
                <a
                  href={selectedApp.portfolioOrResumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-red-700 font-bold hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>रिज़्यूमे / पोर्टफोलियो लिंक खोलें</span>
                </a>
              )}

              {selectedApp.coverNote && (
                <div className="space-y-1">
                  <span className="font-bold text-slate-700">परिचय (Cover Note):</span>
                  <p className="rounded-lg border border-slate-200 p-3 text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {selectedApp.coverNote}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${selectedApp.applicantPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-700" />
                  <span>कॉल करें</span>
                </a>
                <a
                  href={`mailto:${selectedApp.applicantEmail}?subject=${encodeURIComponent(
                    `Vartenora Careers Update [${selectedApp.referenceNo}] - ${selectedApp.jobTitleEn}`
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Mail className="h-3.5 w-3.5 text-red-700" />
                  <span>ईमेल भेजें</span>
                </a>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700 block">HR नोट्स / इंटरव्यू फीडबैक</label>
                <textarea
                  rows={2}
                  value={hrNoteDraft}
                  onChange={(e) => setHrNoteDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  placeholder="उम्मीदवार के बारे में नोट्स लिखें..."
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {STATUS_KEYS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdateApplication(selectedApp, st, hrNoteDraft)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                      selectedApp.status === st
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {APPLICATION_STATUS_META[st].labelHi}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Job Modal */}
      {newJobOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
          >
            <div className="sticky top-0 bg-slate-950 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-editorial text-xl font-bold">नई जॉब ओपनिंग प्रकाशित करें</h3>
              <button type="button" onClick={() => setNewJobOpen(false)} className="text-slate-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-700">पद का नाम (हिन्दी) *</span>
                <input required value={jobTitleHi} onChange={(e) => setJobTitleHi(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Role Title (English)</span>
                <input value={jobTitleEn} onChange={(e) => setJobTitleEn(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">विभाग</span>
                <select value={jobDept} onChange={(e) => setJobDept(e.target.value as CareerDepartment)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  {(Object.keys(CAREER_DEPARTMENT_META) as CareerDepartment[]).map((d) => (
                    <option key={d} value={d}>{CAREER_DEPARTMENT_META[d].labelHi}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">कार्य मोड</span>
                <select value={jobMode} onChange={(e) => setJobMode(e.target.value as CareerWorkMode)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Field">Field</option>
                  <option value="On-Site">On-Site</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">प्रकार</span>
                <select value={jobType} onChange={(e) => setJobType(e.target.value as CareerEmploymentType)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="Full-Time">Full-Time</option>
                  <option value="Freelance">Freelance</option>
                  <option value="Commission + Retainer">Commission + Retainer</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Internship">Internship</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">रिक्तियों की संख्या</span>
                <input type="number" min={1} max={5000} value={jobOpenings} onChange={(e) => setJobOpenings(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">स्थान</span>
                <input value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">अनुभव</span>
                <input value={jobExp} onChange={(e) => setJobExp(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700">वेतन / कमीशन संरचना *</span>
                <input required value={jobComp} onChange={(e) => setJobComp(e.target.value)} placeholder="उदा. ₹20,000/माह + 20% कमीशन" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700">संक्षिप्त विवरण</span>
                <textarea rows={2} value={jobSummary} onChange={(e) => setJobSummary(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700">यह पद क्यों आवश्यक है?</span>
                <textarea rows={2} value={jobWhy} onChange={(e) => setJobWhy(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700">मुख्य ज़िम्मेदारियां (हर लाइन में एक)</span>
                <textarea rows={3} value={jobResp} onChange={(e) => setJobResp(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700">आवश्यक योग्यता / कौशल (हर लाइन में एक)</span>
                <textarea rows={3} value={jobReq} onChange={(e) => setJobReq(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setNewJobOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold cursor-pointer">
                  रद्द करें
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-red-700 hover:bg-red-800 text-white px-5 py-2 font-bold cursor-pointer">
                  {saving ? 'सेव हो रहा है...' : 'प्रकाशित करें'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
