import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe2,
  Laptop,
  Mail,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Video,
  X,
} from 'lucide-react';
import heroBannerImg from '../../assets/images/future_with_us_hero_1798482593091.jpg';
import { ALL_INDIAN_STATES } from '../../data/indiaStates';
import {
  CAREER_DEPARTMENT_META,
  CareerDepartment,
  CareerJobOpening,
  CareerWorkMode,
  createInitialCareerJobs,
  DEFAULT_NOTIFICATION_EMAIL,
} from '../../services/careersEngine';
import {
  CAREERS_EVENT_NAME,
  fetchPublicCareerJobs,
  submitCareerApplication,
  SubmitApplicationResponse,
} from '../../services/careersApiClient';

interface FutureWithUsPageProps {
  onBack: () => void;
  onNavigate?: (view: string, payload?: any) => void;
}

const DEPARTMENT_ORDER: CareerDepartment[] = [
  'editorial',
  'field-network',
  'revenue-growth',
  'video-multimedia',
  'technology',
];

const DEPT_ICON: Record<CareerDepartment, React.ElementType> = {
  editorial: ShieldCheck,
  'field-network': MapPin,
  'revenue-growth': TrendingUp,
  'video-multimedia': Video,
  technology: Laptop,
};

export const FutureWithUsPage: React.FC<FutureWithUsPageProps> = ({ onBack, onNavigate }) => {
  const [jobs, setJobs] = useState<CareerJobOpening[]>(() => createInitialCareerJobs());
  const [notificationEmail, setNotificationEmail] = useState<string>(DEFAULT_NOTIFICATION_EMAIL);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDept, setSelectedDept] = useState<'all' | CareerDepartment>('all');
  const [selectedMode, setSelectedMode] = useState<'all' | CareerWorkMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Detail modal
  const [inspectJob, setInspectJob] = useState<CareerJobOpening | null>(null);

  // Application modal
  const [applyingJob, setApplyingJob] = useState<CareerJobOpening | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<SubmitApplicationResponse | null>(null);

  // Form fields
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [district, setDistrict] = useState('');
  const [blockOrCity, setBlockOrCity] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [currentRole, setCurrentRole] = useState('');
  const [expectedCompensation, setExpectedCompensation] = useState('');
  const [languages, setLanguages] = useState('हिन्दी, English');
  const [availability, setAvailability] = useState('तुरंत उपलब्ध (Immediate)');
  const [portfolioOrResumeUrl, setPortfolioOrResumeUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPublicCareerJobs();
      setJobs(data.jobs);
      if (data.notificationEmail) setNotificationEmail(data.notificationEmail);
    } catch {
      setLoadError('लाइव पद सूची लोड करने में अस्थायी समस्या आई — डिफ़ॉल्ट ओपनिंग दिखाई जा रही हैं।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    const sync = () => loadJobs();
    window.addEventListener(CAREERS_EVENT_NAME, sync);
    return () => window.removeEventListener(CAREERS_EVENT_NAME, sync);
  }, []);

  const selectedStateMeta = useMemo(
    () => ALL_INDIAN_STATES.find((s) => s.nameEn === stateName) || ALL_INDIAN_STATES[0],
    [stateName]
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (!job.isOpen) return false;
      if (selectedDept !== 'all' && job.department !== selectedDept) return false;
      if (selectedMode !== 'all' && job.workMode !== selectedMode) return false;
      if (q) {
        const haystack = [
          job.titleHi,
          job.titleEn,
          job.code,
          job.summaryHi,
          job.location,
          job.compensation,
          CAREER_DEPARTMENT_META[job.department].labelHi,
          ...job.requirements,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, selectedDept, selectedMode, searchQuery]);

  const totalOpenings = useMemo(
    () => jobs.filter((j) => j.isOpen).reduce((sum, j) => sum + Math.max(0, j.openingsCount || 1), 0),
    [jobs]
  );

  const openApplyModal = (job: CareerJobOpening) => {
    setInspectJob(null);
    setApplyingJob(job);
    setSubmitError(null);
    setSubmittedResult(null);
    if (!district && selectedStateMeta?.districts[0]) {
      setDistrict(selectedStateMeta.districts[0]);
    }
  };

  const resetForm = () => {
    setApplicantName('');
    setApplicantEmail('');
    setApplicantPhone('');
    setBlockOrCity('');
    setExperienceYears('');
    setCurrentRole('');
    setExpectedCompensation('');
    setPortfolioOrResumeUrl('');
    setCoverNote('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await submitCareerApplication({
        jobId: applyingJob.id,
        applicantName,
        applicantEmail,
        applicantPhone,
        state: stateName,
        district: district.trim() || selectedStateMeta?.districts[0] || stateName,
        blockOrCity,
        experienceYears,
        currentRole,
        expectedCompensation,
        portfolioOrResumeUrl,
        coverNote,
        languages,
        availability,
      });
      setSubmittedResult(response);
      resetForm();
    } catch (err: any) {
      setSubmitError(err?.message || 'आवेदन जमा करने में त्रुटि हुई। कृपया सभी विवरण जांचें।');
    } finally {
      setSubmitting(false);
    }
  };

  const buildMailtoHref = (res: SubmitApplicationResponse) => {
    const a = res.application;
    const subject = encodeURIComponent(
      `Vartenora Career Application [${res.referenceNo}] - ${a.jobTitleEn} - ${a.applicantName}`
    );
    const body = encodeURIComponent(
      [
        `Reference No: ${res.referenceNo}`,
        `Post: ${a.jobTitleHi} (${a.jobTitleEn})`,
        `Applicant Name: ${a.applicantName}`,
        `Phone: ${a.applicantPhone}`,
        `Email: ${a.applicantEmail}`,
        `Location: ${[a.blockOrCity, a.district, a.state].filter(Boolean).join(', ')}`,
        `Experience: ${a.experienceYears || '-'}`,
        `Current Role: ${a.currentRole || '-'}`,
        `Expected Compensation: ${a.expectedCompensation || '-'}`,
        `Languages: ${a.languages || '-'}`,
        `Portfolio / Resume: ${a.portfolioOrResumeUrl || '-'}`,
        ``,
        `Cover Note:`,
        a.coverNote || '-',
      ].join('\n')
    );
    return `mailto:${res.notificationTargetEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] text-slate-900">
      {/* Editorial Obsidian Hero Banner */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <img
          src={heroBannerImg}
          alt="Vartenora Newsroom Team"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/55" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-16">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>पोर्टल होम पर वापस</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <p className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Future With Us · Vartenora Careers &amp; Network</span>
              </p>
              <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight text-balance">
                भारत के अगले सबसे विश्वसनीय डिजिटल न्यूज़ नेटवर्क का निर्माण करें
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                संपादन, तथ्य-जांच, वीडियो स्टूडियो, टेक्नोलॉजी, विज्ञापन बिक्री और हर राज्य-जिला-ब्लॉक में फ्रीलांस रिपोर्टिंग — अपनी प्रतिभा के अनुसार सही भूमिका चुनें और सीधे ऑनलाइन आवेदन करें।
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#open-positions"
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-2.5 text-sm font-bold transition-colors"
                >
                  <span>खुले पद देखें ({jobs.filter((j) => j.isOpen).length})</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('classifieds')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-500/70 bg-slate-900/60 hover:bg-slate-800 text-white px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors"
                  >
                    <span>विज्ञापन व कमीशन मॉडल देखें</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 gap-3 border-t lg:border-t-0 lg:border-l border-slate-700/70 pt-5 lg:pt-0 lg:pl-6">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums">
                  {jobs.filter((j) => j.isOpen).length}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">प्रमुख पद श्रेणियां</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {totalOpenings}+
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">कुल अनुमानित अवसर</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums">5</p>
                <p className="text-[11px] text-slate-300 mt-0.5">कोर विकास विभाग</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">36</p>
                <p className="text-[11px] text-slate-300 mt-0.5">राज्य व केंद्र शासित प्रदेश</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:py-12 space-y-12">
        {/* Strategic Growth Pillars: Why & What Vartenora Needs */}
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                Growth Blueprint · सिस्टम विस्तार की आवश्यकताएं
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Vartenora को आगे बढ़ाने के 5 मुख्य स्तंभ
              </h2>
            </div>
            <p className="text-xs text-slate-600 max-w-md">
              हर विभाग का सीधा असर पाठकों के भरोसे, कवरेज विस्तार और आत्मनिर्भर विज्ञापन आय पर पड़ता है। नीचे किसी भी विभाग पर क्लिक करके उससे जुड़े पद देखें।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {DEPARTMENT_ORDER.map((dept) => {
              const meta = CAREER_DEPARTMENT_META[dept];
              const Icon = DEPT_ICON[dept];
              const count = jobs.filter((j) => j.isOpen && j.department === dept).length;
              const isSelected = selectedDept === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => {
                    setSelectedDept(isSelected ? 'all' : dept);
                    document.getElementById('open-positions')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                      : 'border-slate-200 bg-white hover:border-amber-700/60 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${
                        isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-red-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isSelected ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {count} पद
                    </span>
                  </div>
                  <div>
                    <h3 className="font-editorial text-base font-bold leading-snug">{meta.labelHi}</h3>
                    <p
                      className={`text-[11px] mt-1 leading-relaxed ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {meta.descHi}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Open Positions Section */}
        <section id="open-positions" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                वर्तमान जॉब ओपनिंग (Open Positions)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                सभी आवेदन सीधे हमारे एडमिन व सुपर एडमिन पैनल में सुरक्षित रूप से दर्ज होते हैं।
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Mail className="h-4 w-4 text-red-700 shrink-0" />
              <span>
                आवेदन डेस्क: <strong className="text-slate-900">{notificationEmail}</strong>
              </span>
            </div>
          </div>

          {loadError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              {loadError}
            </div>
          )}

          {/* Filter Rail */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="पद का नाम, कौशल, शहर या कमीशन/वेतन खोजें..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-hidden"
                />
              </div>
              <select
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value as 'all' | CareerWorkMode)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-hidden"
              >
                <option value="all">सभी कार्य मोड (All Modes)</option>
                <option value="Remote">Remote (वर्क फ्रॉम होम)</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Field">Field (ब्यूरो / ग्राउंड)</option>
                <option value="On-Site">On-Site (कार्यालय)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedDept('all')}
                className={`shrink-0 whitespace-nowrap pb-1.5 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  selectedDept === 'all'
                    ? 'border-red-700 text-red-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                सभी विभाग ({jobs.filter((j) => j.isOpen).length})
              </button>
              {DEPARTMENT_ORDER.map((dept) => {
                const count = jobs.filter((j) => j.isOpen && j.department === dept).length;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`shrink-0 whitespace-nowrap pb-1.5 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                      selectedDept === dept
                        ? 'border-red-700 text-red-700'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {CAREER_DEPARTMENT_META[dept].labelHi} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">पद लोड हो रहे हैं...</div>
          ) : filteredJobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Briefcase className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="font-editorial text-lg font-bold text-slate-800">
                इस फ़िल्टर के अनुसार कोई पद नहीं मिला
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedDept('all');
                  setSelectedMode('all');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                सभी पद दिखाएं
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredJobs.map((job) => {
                const deptMeta = CAREER_DEPARTMENT_META[job.department];
                return (
                  <article
                    key={job.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-slate-900 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <span className="font-mono text-slate-500">{job.code}</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-red-700">{deptMeta.labelHi}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 tabular-nums">
                          {job.openingsCount} रिक्तियां · {job.workMode}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-editorial text-xl font-bold text-slate-900 leading-snug">
                          {job.titleHi}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 mt-0.5">{job.titleEn}</p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {job.summaryHi}
                      </p>

                      <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">यह पद क्यों ज़रूरी है: </span>
                        {job.whyNeededHi}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 pt-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{job.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {job.employmentType} · {job.experience}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-bold text-emerald-800 bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-3 py-2">
                        {job.compensation}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-slate-950 cursor-pointer"
                      >
                        <span>आवश्यकताएं व विवरण</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openApplyModal(job)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 hover:bg-red-700 text-white px-4 py-2 text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>आवेदन करें (Apply)</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Hiring Process Strip */}
        <section className="rounded-2xl bg-slate-950 text-white p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Simple Hiring Flow
              </p>
              <h2 className="font-editorial text-2xl font-bold mt-1">चयन प्रक्रिया कैसे काम करती है?</h2>
            </div>
            <span className="text-xs text-slate-400">पारदर्शी, तेज़ और पूरी तरह डिजिटल</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border-t border-slate-800 pt-5">
            {[
              { step: '01', title: 'ऑनलाइन आवेदन', desc: 'पसंदीदा पद चुनें और 2 मिनट में विवरण व लिंक जमा करें।' },
              { step: '02', title: 'एडमिन डेस्क समीक्षा', desc: 'आवेदन तुरंत रेफ़रेंस नंबर सहित एडमिन/सुपर एडमिन पैनल में दर्ज होता है।' },
              { step: '03', title: 'कॉल / इंटरव्यू', desc: 'शॉर्टलिस्ट होने पर हमारी टीम फ़ोन या ऑनलाइन मीट पर संपर्क करेगी।' },
              { step: '04', title: 'ऑनबोर्डिंग व आईडी', desc: 'चयन के बाद डिजिटल प्रेस आईडी, डैशबोर्ड लॉगिन और प्रशिक्षण मिलेगा।' },
            ].map((item) => (
              <div key={item.step} className="space-y-1.5">
                <p className="font-mono text-sm font-bold text-amber-400">{item.step}</p>
                <h3 className="font-editorial text-lg font-bold">{item.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Role Details Modal */}
      {inspectJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-slate-950 text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono text-amber-400">
                  {inspectJob.code} · {CAREER_DEPARTMENT_META[inspectJob.department].labelHi}
                </p>
                <h3 className="font-editorial text-xl sm:text-2xl font-bold mt-0.5">
                  {inspectJob.titleHi}
                </h3>
                <p className="text-xs text-slate-300">{inspectJob.titleEn}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectJob(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-slate-100 pb-4">
                <div>
                  <span className="text-slate-500 block">कार्य मोड</span>
                  <strong className="text-slate-900">{inspectJob.workMode}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">प्रकार</span>
                  <strong className="text-slate-900">{inspectJob.employmentType}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">अनुभव</span>
                  <strong className="text-slate-900">{inspectJob.experience}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">रिक्तियां</span>
                  <strong className="text-slate-900">{inspectJob.openingsCount}</strong>
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900">
                पैकेज / आय संरचना: {inspectJob.compensation}
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-amber-700" />
                  <span>सिस्टम के लिए यह भूमिका क्यों ज़रूरी है</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {inspectJob.whyNeededHi}
                </p>
              </div>

              {inspectJob.responsibilities.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900">मुख्य ज़िम्मेदारियां</h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                    {inspectJob.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {inspectJob.requirements.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900">आवश्यक योग्यता व कौशल</h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                    {inspectJob.requirements.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs flex items-center gap-2 text-slate-700">
                <Globe2 className="h-4 w-4 text-red-700 shrink-0" />
                <span>
                  <strong>करियर ग्रोथ:</strong> {inspectJob.growthPath}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInspectJob(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  बंद करें
                </button>
                <button
                  type="button"
                  onClick={() => openApplyModal(inspectJob)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>इस पद के लिए आवेदन करें</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Application Modal */}
      {applyingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-slate-950 text-white px-6 py-4 flex items-start justify-between gap-4 z-10">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Apply Online · {applyingJob.code}
                </p>
                <h3 className="font-editorial text-xl font-bold mt-0.5">{applyingJob.titleHi}</h3>
                <p className="text-xs text-slate-300">{applyingJob.compensation}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submittedResult ? (
              <div className="p-6 sm:p-8 text-center space-y-4">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <h4 className="font-editorial text-2xl font-bold text-slate-900">
                  आपका आवेदन सफलतापूर्वक दर्ज हो गया!
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  आपका आवेदन तुरंत हमारे <strong>एडमिन व सुपर एडमिन पैनल</strong> में भेज दिया गया है। हमारी भर्ती टीम जल्द ही आपसे संपर्क करेगी।
                </p>

                <div className="inline-block rounded-xl border border-slate-200 bg-slate-50 px-5 py-3">
                  <span className="text-[11px] text-slate-500 block">आवेदन संदर्भ क्रमांक (Reference No.)</span>
                  <strong className="font-mono text-lg text-slate-900 tracking-wide">
                    {submittedResult.referenceNo}
                  </strong>
                </div>

                <div className="text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-xl p-3.5 max-w-lg mx-auto">
                  {submittedResult.emailDispatchMode === 'smtp_sent' ? (
                    <span>
                      आवेदन की प्रति <strong>{submittedResult.notificationTargetEmail}</strong> पर ईमेल द्वारा भेज दी गई है।
                    </span>
                  ) : (
                    <span>
                      आवेदन <strong>एडमिन व सुपर एडमिन डैशबोर्ड</strong> में सुरक्षित सेव हो गया है। तुरंत ईमेल प्रति भेजने हेतु नीचे दिए गए बटन का उपयोग कर सकते हैं ({submittedResult.notificationTargetEmail})।
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={buildMailtoHref(submittedResult)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2 text-xs font-bold"
                  >
                    <Mail className="h-3.5 w-3.5 text-red-700" />
                    <span>ईमेल कॉपी भेजें</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setApplyingJob(null);
                      setSubmittedResult(null);
                    }}
                    className="rounded-lg bg-slate-950 hover:bg-slate-800 text-white px-5 py-2 text-xs font-bold cursor-pointer"
                  >
                    अन्य पद देखें
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs sm:text-sm">
                {submitError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">पूरा नाम (Full Name) *</span>
                    <input
                      type="text"
                      required
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="उदा. राजेश शर्मा"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">मोबाइल / WhatsApp नंबर *</span>
                    <input
                      type="tel"
                      required
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-xs font-bold text-slate-700">ईमेल पता (Email) *</span>
                    <input
                      type="email"
                      required
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">राज्य (State) *</span>
                    <select
                      value={stateName}
                      onChange={(e) => {
                        setStateName(e.target.value);
                        setDistrict('');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    >
                      {ALL_INDIAN_STATES.map((st) => (
                        <option key={st.id} value={st.nameEn}>
                          {st.nameHi} ({st.nameEn})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">जिला / शहर (District) *</span>
                    <input
                      type="text"
                      required
                      list="career-district-options"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="अपना जिला लिखें या चुनें"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                    <datalist id="career-district-options">
                      {(selectedStateMeta?.districts || []).map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">ब्लॉक / तहसील / नगर</span>
                    <input
                      type="text"
                      value={blockOrCity}
                      onChange={(e) => setBlockOrCity(e.target.value)}
                      placeholder="वैकल्पिक"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">कुल अनुभव (Experience)</span>
                    <input
                      type="text"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      placeholder="उदा. फ्रेशर / 2 वर्ष"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">वर्तमान कार्य / व्यवसाय</span>
                    <input
                      type="text"
                      value={currentRole}
                      onChange={(e) => setCurrentRole(e.target.value)}
                      placeholder="उदा. फ्रीलांस रिपोर्टर / छात्र"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">अपेक्षित वेतन / आय</span>
                    <input
                      type="text"
                      value={expectedCompensation}
                      onChange={(e) => setExpectedCompensation(e.target.value)}
                      placeholder="उदा. ₹25,000/माह या कमीशन"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">भाषाएं (Languages)</span>
                    <input
                      type="text"
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                      placeholder="हिन्दी, English..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">उपलब्धता (Joining)</span>
                    <select
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    >
                      <option>तुरंत उपलब्ध (Immediate)</option>
                      <option>15 दिनों के अंदर</option>
                      <option>30 दिनों के अंदर</option>
                      <option>पार्ट-टाइम / वीकेंड</option>
                    </select>
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-xs font-bold text-slate-700">
                      रिज़्यूमे / पोर्टफोलियो / सोशल लिंक (Google Drive, LinkedIn आदि)
                    </span>
                    <input
                      type="url"
                      value={portfolioOrResumeUrl}
                      onChange={(e) => setPortfolioOrResumeUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-xs font-bold text-slate-700">
                      आप Vartenora से क्यों जुड़ना चाहते हैं? (Short Introduction)
                    </span>
                    <textarea
                      rows={3}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="अपने अनुभव, नेटवर्क या किसी विशेष उपलब्धि के बारे में संक्षेप में लिखें..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Users className="h-3.5 w-3.5 text-emerald-700" />
                    <span>आवेदन सीधे एडमिन डेस्क पर भेजा जाएगा</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setApplyingJob(null)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      रद्द करें
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{submitting ? 'जमा हो रहा है...' : 'आवेदन जमा करें'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FutureWithUsPage;
