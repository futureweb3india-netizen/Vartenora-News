import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileAudio,
  FileCheck2,
  Globe,
  Home,
  LayoutGrid,
  ListChecks,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  newsroomApi,
  type EditorialStage,
  type NewsroomClientActor,
  type NewsroomDeskId,
  type NewsroomTask,
} from '../../services/newsroomApiClient';
import type { NewsArticle } from '../../types/news';

type WorkspaceTab = 'plan' | 'timeline' | 'ai_desk' | 'transcribe' | 'archive' | 'feeds';

interface AiNewsroomCommandDeskProps {
  articles?: NewsArticle[];
  onBack: () => void;
}

const DESK_COLUMNS: Array<{
  id: NewsroomDeskId;
  titleHi: string;
  titleEn: string;
  accentClass: string;
}> = [
  { id: 'national', titleHi: 'राष्ट्रीय समाचार', titleEn: 'National News', accentClass: 'bg-sky-500' },
  { id: 'regional', titleHi: 'राज्य एवं क्षेत्रीय', titleEn: 'Regional Desk', accentClass: 'bg-emerald-500' },
  { id: 'business', titleHi: 'कारोबार व अर्थव्यवस्था', titleEn: 'Business', accentClass: 'bg-amber-500' },
  { id: 'sports', titleHi: 'खेल समाचार', titleEn: 'Sports', accentClass: 'bg-violet-500' },
  { id: 'fact_check', titleHi: 'फैक्ट-चेक डेस्क', titleEn: 'Fact-Check', accentClass: 'bg-rose-500' },
];

const STAGE_LABEL_HI: Record<EditorialStage, string> = {
  submission: 'सबमिशन',
  ai_assist: 'AI सहायता',
  editor_review: 'संपादक समीक्षा',
  fact_check: 'फैक्ट-चेक',
  revision: 'सुधार आवश्यक',
  approved: 'स्वीकृत',
  published: 'प्रकाशित',
};

const STAGE_ORDER: EditorialStage[] = [
  'submission',
  'ai_assist',
  'editor_review',
  'fact_check',
  'revision',
  'approved',
  'published',
];

const AI_TASKS: Array<{ id: NewsroomTask; labelHi: string }> = [
  { id: 'full_review', labelHi: 'संपूर्ण समीक्षा' },
  { id: 'headlines', labelHi: 'हेडलाइन सुझाव' },
  { id: 'summary', labelHi: 'सारांश' },
  { id: 'translate', labelHi: 'अनुवाद' },
  { id: 'grammar', labelHi: 'व्याकरण सुधार' },
  { id: 'script', labelHi: 'न्यूज़ स्क्रिप्ट' },
  { id: 'social_captions', labelHi: 'सोशल कैप्शन' },
  { id: 'video_description', labelHi: 'वीडियो विवरण' },
  { id: 'categorize', labelHi: 'श्रेणी सुझाव' },
  { id: 'source_verify', labelHi: 'स्रोत जांच' },
  { id: 'fact_check', labelHi: 'तथ्य-जांच' },
];

export const AiNewsroomCommandDesk: React.FC<AiNewsroomCommandDeskProps> = ({
  articles = [],
  onBack,
}) => {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();

  const actor: NewsroomClientActor | null =
    currentUser?.uid || profile?.uid
      ? {
          uid: currentUser?.uid || profile!.uid,
          role: profile?.role || 'reporter',
          displayName: profile?.name || currentUser?.displayName || 'Newsroom Staff',
        }
      : null;

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('plan');
  const [rangeMode, setRangeMode] = useState<'day' | 'week' | 'month'>('day');
  const [deskFilter, setDeskFilter] = useState<string>('all');
  const [deskMenuOpen, setDeskMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour12: false })
  );

  const [stories, setStories] = useState<any[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);
  const [languages, setLanguages] = useState<Array<{ code: string; label: string }>>([]);
  const [canApproveOrPublish, setCanApproveOrPublish] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Selected story & AI Workbench state
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftSources, setDraftSources] = useState('');
  const [targetLang, setTargetLang] = useState('en');
  const [activeTask, setActiveTask] = useState<NewsroomTask>('full_review');
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [stageNote, setStageNote] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');

  // Collapsed buckets inside Kanban columns
  const [collapsedCols, setCollapsedCols] = useState<Record<string, boolean>>({});

  // New Story modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newDesk, setNewDesk] = useState<NewsroomDeskId>('national');
  const [newBucket, setNewBucket] = useState<'top_stories' | 'stories'>('top_stories');
  const [newLocation, setNewLocation] = useState('नई दिल्ली');
  const [newLang, setNewLang] = useState('hi');
  const [newSources, setNewSources] = useState('');
  const [newSponsored, setNewSponsored] = useState(false);
  const [newSponsorLabel, setNewSponsorLabel] = useState('प्रायोजित सामग्री / Sponsored Content');

  // Transcription state
  const [txFile, setTxFile] = useState<File | null>(null);
  const [txMode, setTxMode] = useState<'audio' | 'video' | 'interview'>('audio');
  const [txLangHint, setTxLangHint] = useState('Hindi/English');
  const [txBusy, setTxBusy] = useState(false);
  const [txResult, setTxResult] = useState<any>(null);

  // Archive & duplicate check state
  const [archiveQ, setArchiveQ] = useState('');
  const [archiveDesk, setArchiveDesk] = useState('all');
  const [archiveStage, setArchiveStage] = useState('all');
  const [archiveSponsoredOnly, setArchiveSponsoredOnly] = useState(false);
  const [archiveItems, setArchiveItems] = useState<any[]>([]);
  const [dupResult, setDupResult] = useState<any>(null);

  // Keep live tabular clock ticking gently
  useEffect(() => {
    const t = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString('en-IN', { hour12: false }));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const flash = (msg: string) => {
    setError(null);
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadDesk = useCallback(async () => {
    if (!actor) return;
    setLoading(true);
    setError(null);
    try {
      const res = await newsroomApi.getDesk(actor);
      setStories(res.stories || []);
      setCalendarEvents(res.calendarEvents || []);
      setLanguages(res.languages || []);
      setCanApproveOrPublish(Boolean(res.canApproveOrPublish));
      setArchiveItems(res.stories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'न्यूज़रूम डेटा लोड नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  }, [actor?.uid, actor?.role]);

  useEffect(() => {
    void loadDesk();
  }, [loadDesk]);

  const selectedStory = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) || null,
    [stories, selectedStoryId]
  );

  const openStoryInWorkbench = (story: any) => {
    setSelectedStoryId(story.id);
    setDraftTitle(story.title || '');
    setDraftBody(story.body || '');
    setDraftSources((story.sources || []).join(', '));
    setAiResult(null);
    setWorkspaceTab('ai_desk');
  };

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      if (deskFilter !== 'all' && s.deskId !== deskFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.body} ${s.authorName} ${s.location} ${s.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stories, deskFilter, searchQuery]);

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    setError(null);
    try {
      const res = await newsroomApi.createStory(actor, {
        title: newTitle,
        body: newBody,
        deskId: newDesk,
        sectionBucket: newBucket,
        location: newLocation,
        language: newLang,
        sources: newSources.split(',').map((x) => x.trim()).filter(Boolean),
        isSponsored: newSponsored,
        sponsorLabel: newSponsored ? newSponsorLabel : undefined,
      });
      setNewModalOpen(false);
      setNewTitle('');
      setNewBody('');
      setNewSources('');
      setNewSponsored(false);
      flash('नई स्टोरी सबमिशन में जोड़ी गई (मूल रिपोर्ट सुरक्षित)।');
      await loadDesk();
      if (res.story) openStoryInWorkbench(res.story);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'स्टोरी जोड़ने में त्रुटि।');
    }
  };

  const handleRunAiTask = async (taskToRun: NewsroomTask = activeTask) => {
    if (!actor) return;
    setActiveTask(taskToRun);
    setAiBusy(true);
    setError(null);
    try {
      const res = await newsroomApi.runAssist(actor, {
        task: taskToRun,
        title: draftTitle,
        body: draftBody,
        targetLanguage: targetLang,
        sources: draftSources.split(',').map((x) => x.trim()).filter(Boolean),
        excludeStoryId: selectedStoryId || undefined,
        extraArchiveItems: articles.slice(0, 60).map((a) => ({
          id: a.id,
          title: a.title,
          category: a.category,
        })),
      });
      setAiResult(res);
      flash(
        res.mode === 'gemini_live'
          ? 'Gemini AI समीक्षा पूर्ण — प्रकाशन से पहले संपादकीय जांच करें।'
          : 'नियम-आधारित सहायक समीक्षा पूर्ण (मानव जांच अनिवार्य)।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI सहायता चलाने में समस्या।');
    } finally {
      setAiBusy(false);
    }
  };

  const handleTransition = async (nextStage: EditorialStage, sourceMode: 'human' | 'ai_assisted_human_saved' = 'human') => {
    if (!actor || !selectedStoryId) return;
    setError(null);
    try {
      await newsroomApi.transitionStory(actor, selectedStoryId, {
        nextStage,
        note: stageNote || `चरण अपडेट: ${STAGE_LABEL_HI[nextStage]}`,
        editedTitle: draftTitle,
        editedBody: draftBody,
        factCheckStatus:
          nextStage === 'fact_check' && aiResult?.factCheckFlags?.length > 0
            ? 'flagged'
            : nextStage === 'approved' || nextStage === 'published'
              ? 'verified'
              : undefined,
        unverifiedFlags: aiResult?.factCheckFlags || undefined,
        sourceMode,
      });
      setStageNote('');
      flash(`स्टोरी चरण अपडेट हुआ: ${STAGE_LABEL_HI[nextStage]}`);
      await loadDesk();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'चरण अपडेट नहीं हो सका।');
    }
  };

  const handleAddCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !selectedStoryId) return;
    setError(null);
    try {
      await newsroomApi.addCorrection(actor, selectedStoryId, correctionText, correctionReason);
      setCorrectionText('');
      setCorrectionReason('');
      flash('संपादकीय सुधार (Correction) लॉग दर्ज हो गया।');
      await loadDesk();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'सुधार दर्ज नहीं हो सका।');
    }
  };

  const handleTranscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !txFile) return;
    if (txFile.size > 15 * 1024 * 1024) {
      setError('फ़ाइल का आकार 15 MB से कम होना चाहिए।');
      return;
    }
    setTxBusy(true);
    setError(null);
    setTxResult(null);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('फ़ाइल पढ़ी नहीं जा सकी।'));
        reader.readAsDataURL(txFile);
      });
      const res = await newsroomApi.transcribeMedia(actor, {
        base64Data,
        mimeType: txFile.type || (txMode === 'video' ? 'video/mp4' : 'audio/mp3'),
        mode: txMode,
        languageHint: txLangHint,
      });
      setTxResult(res);
      flash('ट्रांसक्रिप्शन तैयार — कृपया मूल मीडिया से उद्धरण सत्यापित करें।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ट्रांसक्रिप्शन असफल रहा।');
    } finally {
      setTxBusy(false);
    }
  };

  const handleArchiveSearch = async () => {
    if (!actor) return;
    setError(null);
    try {
      const res = await newsroomApi.searchArchive(actor, {
        q: archiveQ,
        deskId: archiveDesk,
        stage: archiveStage,
        sponsoredOnly: archiveSponsoredOnly,
      });
      setArchiveItems(res.items || []);
      if (archiveQ.trim()) {
        const dRes = await newsroomApi.checkDuplicates(actor, {
          title: archiveQ,
          body: '',
          extraArchiveItems: articles.slice(0, 60).map((a) => ({
            id: a.id,
            title: a.title,
            category: a.category,
          })),
        });
        setDupResult(dRes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'आर्काइव खोज विफल रही।');
    }
  };

  const visibleColumns = DESK_COLUMNS.filter((c) => deskFilter === 'all' || c.id === deskFilter);
  const formattedDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#0d1522] text-slate-100 flex flex-col font-sans">
      {/* Top Broadcast Navigation Bar */}
      <header className="h-12 bg-[#0a1019] border-b border-[#1f2e43] flex items-center justify-between px-3 sm:px-4 gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            title="पोर्टल पर वापस जाएँ"
            className="h-7 w-7 rounded bg-orange-600 hover:bg-orange-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <span className="text-xs font-bold tracking-wide text-slate-200 whitespace-nowrap hidden sm:inline">
            Vartenora AI Newsroom
          </span>
        </div>

        <nav className="flex items-center gap-1 sm:gap-4 overflow-x-auto text-[11px] font-semibold tracking-wider">
          {[
            { id: 'home', label: 'HOME', onClick: onBack },
            { id: 'plan', label: 'PLAN', onClick: () => setWorkspaceTab('plan') },
            { id: 'timeline', label: 'TIMELINE', onClick: () => setWorkspaceTab('timeline') },
            { id: 'ai_desk', label: 'AI DESK', onClick: () => setWorkspaceTab('ai_desk') },
            { id: 'transcribe', label: 'TRANSCRIBE', onClick: () => setWorkspaceTab('transcribe') },
            { id: 'archive', label: 'ARCHIVE', onClick: () => setWorkspaceTab('archive') },
            { id: 'feeds', label: 'FEEDS', onClick: () => setWorkspaceTab('feeds') },
          ].map((item) => {
            const isActive = workspaceTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`py-3 px-1.5 border-b-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'border-sky-400 text-sky-300'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void loadDesk()}
            aria-label="ताज़ा करें"
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <span className="font-mono text-xs tabular-nums text-amber-400 hidden sm:inline">
            {clockText}
          </span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Slim Left Icon Rail */}
        <aside className="w-11 sm:w-12 bg-[#0a1019] border-r border-[#1f2e43] flex flex-col items-center py-3 gap-3 shrink-0">
          <button
            type="button"
            onClick={onBack}
            title="मुख्य पोर्टल"
            className="h-8 w-8 rounded flex items-center justify-center text-slate-400 hover:bg-[#192638] hover:text-white cursor-pointer"
          >
            <Home className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            title="नई रिपोर्ट सबमिट करें"
            className="h-8 w-8 rounded bg-orange-600 hover:bg-orange-500 text-white flex items-center justify-center cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('plan')}
            title="डेस्क प्लान बोर्ड"
            className={`h-8 w-8 rounded flex items-center justify-center cursor-pointer ${
              workspaceTab === 'plan' ? 'bg-[#1d334f] text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('ai_desk')}
            title="AI संपादकीय सहायक"
            className={`h-8 w-8 rounded flex items-center justify-center cursor-pointer ${
              workspaceTab === 'ai_desk' ? 'bg-[#1d334f] text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('transcribe')}
            title="ऑडियो / वीडियो ट्रांसक्रिप्शन"
            className={`h-8 w-8 rounded flex items-center justify-center cursor-pointer ${
              workspaceTab === 'transcribe' ? 'bg-[#1d334f] text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Mic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('archive')}
            title="आर्काइव व डुप्लिकेट जांच"
            className={`h-8 w-8 rounded flex items-center justify-center cursor-pointer ${
              workspaceTab === 'archive' ? 'bg-[#1d334f] text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Archive className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('feeds')}
            title="फैक्ट-चेक कतार"
            className={`h-8 w-8 rounded flex items-center justify-center cursor-pointer ${
              workspaceTab === 'feeds' ? 'bg-[#1d334f] text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
        </aside>

        {/* Main Command Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Toolbar Row */}
          <div className="bg-[#111c2d] border-b border-[#1f2e43] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 relative">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDeskMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded border border-[#2c405c] bg-[#162338] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-sky-500 cursor-pointer"
                >
                  <Globe className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {deskFilter === 'all'
                      ? 'Global Desks (सभी डेस्क)'
                      : DESK_COLUMNS.find((d) => d.id === deskFilter)?.titleHi || deskFilter}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
                {deskMenuOpen && (
                  <div className="absolute left-0 mt-1 w-60 rounded-md border border-[#2b3f5c] bg-[#121c2c] shadow-xl z-40 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setDeskFilter('all');
                        setDeskMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#1e2f49] text-slate-100 cursor-pointer"
                    >
                      Global Desks (सभी डेस्क)
                    </button>
                    {DESK_COLUMNS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setDeskFilter(d.id);
                          setDeskMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#1e2f49] text-slate-200 cursor-pointer"
                      >
                        {d.titleHi} · {d.titleEn}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="स्टोरी, रिपोर्टर या शहर खोजें..."
                  className="w-48 sm:w-64 rounded border border-[#2a3d57] bg-[#0d1522] pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex rounded border border-[#2a3d57] bg-[#0d1522] p-0.5 text-xs">
                {(['day', 'week', 'month'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRangeMode(m)}
                    className={`px-3 py-1 rounded-sm capitalize cursor-pointer ${
                      rangeMode === m ? 'bg-[#1d74e8] text-white font-semibold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="hidden md:flex items-center gap-1 rounded border border-[#2a3d57] bg-[#162338] px-2 py-1 text-xs text-slate-200 font-mono tabular-nums">
                <ChevronLeft className="h-3.5 w-3.5 text-slate-400" />
                <Calendar className="h-3.5 w-3.5 text-sky-400 mx-0.5" />
                <span>{formattedDate}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Alerts / Notices */}
          {(notice || error) && (
            <div className="px-4 pt-3">
              {notice && (
                <div className="rounded border border-emerald-700/60 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}
              {error && (
                <div className="rounded border border-rose-700/60 bg-rose-950/60 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}

          {/* Safeguard Strip */}
          <div className="px-4 py-2 text-[11px] text-slate-400 border-b border-[#1c2a3e] flex flex-wrap items-center justify-between gap-2 bg-[#0f1827]">
            <span>
              सुरक्षा नियम: AI कभी भी स्वतः समाचार प्रकाशित नहीं करता · मूल रिपोर्टिंग सुरक्षित रहती है · मानव संपादक की स्वीकृति अनिवार्य
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              {canApproveOrPublish ? 'अधिकार: संपादकीय अनुमोदन सक्रिय' : 'अधिकार: रिपोर्टर ड्राफ्ट व AI सहायता'}
            </span>
          </div>

          {/* VIEW 1: PLAN (Multi-Column Story Desk Kanban + Bottom Calendar Strip) */}
          {workspaceTab === 'plan' && (
            <div className="flex-1 flex flex-col gap-3 p-3 overflow-hidden">
              <div className="flex-1 flex gap-2.5 overflow-x-auto pb-2 min-h-[380px]">
                {visibleColumns.map((col) => {
                  const colStories = filteredStories.filter((s) => s.deskId === col.id);
                  const topStories = colStories.filter((s) => s.sectionBucket === 'top_stories');
                  const otherStories = colStories.filter((s) => s.sectionBucket !== 'top_stories');
                  const isTopCollapsed = Boolean(collapsedCols[`${col.id}_top`]);
                  return (
                    <section
                      key={col.id}
                      className="w-[272px] sm:w-[290px] shrink-0 rounded-md border border-[#23344a] bg-[#131e30] flex flex-col overflow-hidden"
                    >
                      <div className={`h-1 w-full ${col.accentClass}`} />
                      <div className="px-3 py-2 bg-[#1a2940] border-b border-[#243650] flex items-center justify-between">
                        <h2 className="text-xs font-bold text-slate-100 truncate">
                          {col.titleHi}
                        </h2>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {colStories.length}
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto p-2 space-y-3">
                        {/* Top stories */}
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedCols((prev) => ({
                                ...prev,
                                [`${col.id}_top`]: !prev[`${col.id}_top`],
                              }))
                            }
                            className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 px-1 py-1 cursor-pointer"
                          >
                            <span>शीर्ष समाचार (Top stories)</span>
                            <span className="font-mono tabular-nums">{topStories.length}</span>
                          </button>
                          {!isTopCollapsed && (
                            <div className="space-y-2 mt-1">
                              {topStories.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => openStoryInWorkbench(s)}
                                  className="w-full text-left rounded border border-[#263852] bg-[#19263a] hover:border-sky-400 p-3 space-y-1.5 transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                    <span>{STAGE_LABEL_HI[s.stage as EditorialStage] || s.stage}</span>
                                    <span className="font-mono tabular-nums">{s.language?.toUpperCase()}</span>
                                  </div>
                                  <h3 className="text-xs font-bold text-slate-100 leading-snug line-clamp-2">
                                    {s.title}
                                  </h3>
                                  <p className="text-[11px] text-slate-400 line-clamp-2">{s.body}</p>
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] text-slate-400">
                                    <span>{s.authorName}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{s.location}</span>
                                  </div>
                                  {s.isSponsored && (
                                    <div className="text-[10px] font-semibold text-amber-300">
                                      {s.sponsorLabel || 'प्रायोजित सामग्री / Sponsored'}
                                    </div>
                                  )}
                                  {s.unverifiedFlags?.length > 0 && (
                                    <div className="text-[10px] text-rose-300">
                                      तथ्य-जांच चेतावनी: {s.unverifiedFlags.length}
                                    </div>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Regular stories */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 py-1">
                            <span>स्टोरीज़ (Stories)</span>
                            <span className="font-mono tabular-nums">{otherStories.length}</span>
                          </div>
                          <div className="space-y-2 mt-1">
                            {otherStories.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => openStoryInWorkbench(s)}
                                className="w-full text-left rounded border border-[#24354e] bg-[#162234] hover:border-sky-400 p-2.5 space-y-1 transition-colors cursor-pointer"
                              >
                                <div className="text-[10px] text-slate-400">
                                  {STAGE_LABEL_HI[s.stage as EditorialStage] || s.stage} · {s.location}
                                </div>
                                <div className="text-xs font-semibold text-slate-100 line-clamp-2">
                                  {s.title}
                                </div>
                                {s.isSponsored && (
                                  <div className="text-[10px] text-amber-300">प्रायोजित / Sponsored</div>
                                )}
                              </button>
                            ))}
                            {colStories.length === 0 && (
                              <div className="text-[11px] text-slate-500 px-2 py-4 text-center">
                                इस डेस्क में अभी कोई स्टोरी नहीं है
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Bottom Editorial Calendar Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 shrink-0">
                {[
                  { key: 'national', title: 'राष्ट्रीय कैलेंडर', bar: 'bg-sky-500' },
                  { key: 'regional', title: 'क्षेत्रीय डेस्क', bar: 'bg-emerald-500' },
                  { key: 'sports', title: 'खेल व प्रोडक्शन', bar: 'bg-violet-500' },
                  { key: 'business', title: 'व्यापार व तथ्य-जांच', bar: 'bg-amber-500' },
                  { key: 'internal', title: 'संपादकीय इवेंट्स', bar: 'bg-slate-400' },
                ].map((cal) => {
                  const evs = calendarEvents.filter((e) => e.calendarDesk === cal.key);
                  return (
                    <div
                      key={cal.key}
                      className="rounded-md border border-[#23344a] bg-[#131e30] overflow-hidden"
                    >
                      <div className={`h-0.5 w-full ${cal.bar}`} />
                      <div className="px-3 py-1.5 bg-[#1a2940] flex items-center justify-between text-[11px] font-semibold text-slate-200">
                        <span>{cal.title}</span>
                        <span className="font-mono tabular-nums text-slate-400">{evs.length}</span>
                      </div>
                      <div className="p-2 space-y-1.5 text-[11px]">
                        {evs.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded border border-[#263852] bg-[#19263a] px-2.5 py-2"
                          >
                            <div className="font-medium text-slate-100 truncate">{ev.title}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {ev.ownerName} · {ev.priority === 'urgent' ? 'तत्काल' : 'नियमित'}
                            </div>
                          </div>
                        ))}
                        {evs.length === 0 && (
                          <div className="text-[10px] text-slate-500 px-1 py-2">कोई निर्धारित कार्यक्रम नहीं</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: TIMELINE (6-Stage Editorial Workflow) */}
          {workspaceTab === 'timeline' && (
            <div className="flex-1 p-4 overflow-x-auto">
              <div className="flex gap-3 min-w-max">
                {STAGE_ORDER.map((stage) => {
                  const list = filteredStories.filter((s) => s.stage === stage);
                  return (
                    <div
                      key={stage}
                      className="w-64 rounded-md border border-[#23344a] bg-[#131e30] flex flex-col"
                    >
                      <div className="px-3 py-2 bg-[#1a2940] border-b border-[#243650] flex items-center justify-between text-xs font-bold">
                        <span>{STAGE_LABEL_HI[stage]}</span>
                        <span className="font-mono tabular-nums text-sky-300">{list.length}</span>
                      </div>
                      <div className="p-2 space-y-2">
                        {list.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => openStoryInWorkbench(s)}
                            className="w-full text-left rounded border border-[#263852] bg-[#19263a] hover:border-sky-400 p-2.5 text-xs space-y-1 cursor-pointer"
                          >
                            <div className="font-semibold text-slate-100 line-clamp-2">{s.title}</div>
                            <div className="text-[10px] text-slate-400">{s.authorName} · {s.location}</div>
                          </button>
                        ))}
                        {list.length === 0 && (
                          <div className="text-[11px] text-slate-500 text-center py-6">खाली</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 3: AI DESK (All 17 Editorial Functions + Original Preservation + History) */}
          {workspaceTab === 'ai_desk' && (
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-y-auto">
              {/* Left Editor Pane */}
              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-md border border-[#23344a] bg-[#131e30] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-white">संपादकीय ड्राफ्ट व AI वर्कबेंच</h2>
                    <select
                      value={selectedStoryId || ''}
                      onChange={(e) => {
                        const found = stories.find((x) => x.id === e.target.value);
                        if (found) openStoryInWorkbench(found);
                      }}
                      className="rounded border border-[#2c405c] bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-200 max-w-[240px]"
                    >
                      <option value="">ड्राफ्ट चुनें...</option>
                      {stories.map((s) => (
                        <option key={s.id} value={s.id}>
                          [{STAGE_LABEL_HI[s.stage as EditorialStage]}] {s.title.slice(0, 36)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="समाचार शीर्षक (Headline)..."
                    className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-sm text-white placeholder:text-slate-500"
                  />
                  <textarea
                    rows={8}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    placeholder="मूल समाचार रिपोर्ट यहाँ लिखें या पेस्ट करें..."
                    className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draftSources}
                      onChange={(e) => setDraftSources(e.target.value)}
                      placeholder="स्रोत (कॉमा से अलग: PIB, प्रेस विज्ञप्ति)"
                      className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                    />
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      aria-label="अनुवाद भाषा चुनें"
                      className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100"
                    >
                      {(languages.length > 0
                        ? languages
                        : [
                            { code: 'en', label: 'English' },
                            { code: 'hi', label: 'हिन्दी (Hindi)' },
                          ]
                      ).map((l) => (
                        <option key={l.code} value={l.code}>
                          अनुवाद: {l.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* AI Task Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {AI_TASKS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        disabled={aiBusy || (!draftTitle.trim() && !draftBody.trim())}
                        onClick={() => void handleRunAiTask(t.id)}
                        className={`rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-40 transition-colors ${
                          activeTask === t.id
                            ? 'bg-[#1d74e8] text-white'
                            : 'bg-[#1b2b42] text-slate-200 hover:bg-[#253a57]'
                        }`}
                      >
                        {t.labelHi}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Human Editorial Stage Controls */}
                {selectedStory && (
                  <div className="rounded-md border border-[#23344a] bg-[#131e30] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-100">
                        संपादकीय कार्यप्रवाह ({STAGE_LABEL_HI[selectedStory.stage as EditorialStage]})
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        मूल रिपोर्ट सुरक्षित ({selectedStory.revisions?.length || 0} संशोधन)
                      </span>
                    </div>
                    <input
                      type="text"
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="संपादकीय टिप्पणी / फैक्ट-चेक नोट..."
                      className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100"
                    />
                    <div className="flex flex-wrap gap-2">
                      {[
                        { s: 'ai_assist' as EditorialStage, label: 'AI सहायता में भेजें', editorOnly: false },
                        { s: 'editor_review' as EditorialStage, label: 'संपादक समीक्षा', editorOnly: false },
                        { s: 'fact_check' as EditorialStage, label: 'फैक्ट-चेक', editorOnly: false },
                        { s: 'revision' as EditorialStage, label: 'सुधार हेतु लौटाएँ', editorOnly: false },
                        { s: 'approved' as EditorialStage, label: 'स्वीकृत करें', editorOnly: true },
                        { s: 'published' as EditorialStage, label: 'प्रकाशित करें (मानव)', editorOnly: true },
                      ].map((btn) => (
                        <button
                          key={btn.s}
                          type="button"
                          disabled={btn.editorOnly && !canApproveOrPublish}
                          onClick={() => void handleTransition(btn.s, aiResult ? 'ai_assisted_human_saved' : 'human')}
                          className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-35 ${
                            btn.s === 'published'
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : btn.s === 'approved'
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-[#1f314a] hover:bg-[#2a4162] text-slate-100'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    {/* Immutable Original Reporting Snapshot */}
                    <details className="text-xs text-slate-300 border-t border-[#23344a] pt-2">
                      <summary className="cursor-pointer text-slate-400 hover:text-slate-200">
                        मूल रिपोर्टर ड्राफ्ट देखें (अपरिवर्तनीय रिकॉर्ड)
                      </summary>
                      <div className="mt-2 rounded bg-[#0d1522] border border-[#243650] p-2.5 space-y-1">
                        <div className="font-semibold text-slate-200">{selectedStory.originalTitle}</div>
                        <p className="text-slate-400 whitespace-pre-wrap">{selectedStory.originalBody}</p>
                      </div>
                    </details>

                    {/* Post-Publication Correction Form */}
                    {canApproveOrPublish && (
                      <form onSubmit={handleAddCorrection} className="border-t border-[#23344a] pt-3 space-y-2">
                        <div className="text-[11px] font-semibold text-slate-300">
                          प्रकाशन उपरांत सुधार दर्ज करें (Correction Log)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={correctionText}
                            onChange={(e) => setCorrectionText(e.target.value)}
                            placeholder="सही तथ्य विवरण..."
                            className="rounded border border-[#2a3d57] bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={correctionReason}
                            onChange={(e) => setCorrectionReason(e.target.value)}
                            placeholder="सुधार का कारण..."
                            className="rounded border border-[#2a3d57] bg-[#0d1522] px-2.5 py-1.5 text-xs text-slate-100"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={!correctionText.trim()}
                          className="rounded bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          सुधार दर्ज करें
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Right AI Output Pane */}
              <div className="lg:col-span-6 rounded-md border border-[#23344a] bg-[#131e30] p-4 space-y-4 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-[#23344a] pb-2">
                  <h2 className="text-sm font-bold text-white">AI सहायता आउटपुट</h2>
                  {aiResult && (
                    <span className="text-[11px] font-mono text-sky-300">
                      {aiResult.mode === 'gemini_live' ? 'Gemini Live' : 'Deterministic Fallback'} · {aiResult.modelUsed}
                    </span>
                  )}
                </div>

                {aiBusy ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    विश्लेषण जारी है... (कोई नकली उद्धरण नहीं जोड़े जाएंगे)
                  </div>
                ) : !aiResult ? (
                  <div className="py-12 text-center text-xs text-slate-400 space-y-1">
                    <p>बाईं ओर कोई स्टोरी चुनें या टेक्स्ट लिखकर ऊपर दिए गए किसी भी AI बटन पर क्लिक करें।</p>
                    <p className="text-slate-500">सभी 17 फीचर्स मानव संपादक की समीक्षा के साथ सुरक्षित रूप से काम करते हैं।</p>
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div className="rounded border border-amber-700/60 bg-amber-950/40 px-3 py-2 text-amber-200 flex items-start gap-2">
                      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{aiResult.warning}</span>
                    </div>

                    {/* Headlines */}
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-slate-200">हेडलाइन सुझाव</h3>
                      {(aiResult.suggestedHeadlines || []).map((h: string, i: number) => (
                        <div key={i} className="flex items-center justify-between gap-2 rounded bg-[#0d1522] border border-[#243650] px-3 py-2">
                          <span className="text-slate-100">{h}</span>
                          <button
                            type="button"
                            onClick={() => setDraftTitle(h)}
                            className="text-sky-400 hover:underline shrink-0 cursor-pointer"
                          >
                            लागू करें
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Summary */}
                    {aiResult.summaryBullets?.length > 0 && (
                      <div className="space-y-1">
                        <h3 className="font-semibold text-slate-200">सारांश (Summary)</h3>
                        <ul className="list-disc list-inside space-y-1 text-slate-300">
                          {aiResult.summaryBullets.map((b: string, i: number) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Translation */}
                    {aiResult.translatedText && (
                      <div className="space-y-1">
                        <h3 className="font-semibold text-slate-200">अनुवाद ({targetLang.toUpperCase()})</h3>
                        <div className="rounded bg-[#0d1522] border border-[#243650] p-3 text-slate-200 whitespace-pre-wrap">
                          {aiResult.translatedText}
                        </div>
                      </div>
                    )}

                    {/* Grammar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-slate-200">व्याकरण व प्रूफरीडिंग</h3>
                        {aiResult.correctedText && (
                          <button
                            type="button"
                            onClick={() => setDraftBody(aiResult.correctedText)}
                            className="text-sky-400 hover:underline cursor-pointer"
                          >
                            संशोधित कॉपी लागू करें
                          </button>
                        )}
                      </div>
                      {(aiResult.grammarNotes || []).map((n: string, i: number) => (
                        <div key={i} className="text-slate-300">· {n}</div>
                      ))}
                    </div>

                    {/* Script & Video Description */}
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-200 mb-1">न्यूज़ स्क्रिप्ट (Broadcast Script)</h3>
                        <pre className="rounded bg-[#0d1522] border border-[#243650] p-3 text-slate-300 whitespace-pre-wrap font-sans text-xs">
                          {aiResult.newsScript}
                        </pre>
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-200 mb-1">वीडियो विवरण (Video Description)</h3>
                        <div className="rounded bg-[#0d1522] border border-[#243650] p-3 text-slate-300 whitespace-pre-wrap">
                          {aiResult.videoDescription}
                        </div>
                      </div>
                    </div>

                    {/* Social Captions */}
                    <div className="space-y-1">
                      <h3 className="font-semibold text-slate-200">सोशल मीडिया कैप्शन</h3>
                      <div className="space-y-1.5 text-slate-300">
                        <div className="rounded bg-[#0d1522] border border-[#243650] p-2">
                          <span className="text-slate-400">WhatsApp: </span>{aiResult.socialCaptions?.whatsapp}
                        </div>
                        <div className="rounded bg-[#0d1522] border border-[#243650] p-2">
                          <span className="text-slate-400">Instagram: </span>{aiResult.socialCaptions?.instagram}
                        </div>
                        <div className="rounded bg-[#0d1522] border border-[#243650] p-2">
                          <span className="text-slate-400">X: </span>{aiResult.socialCaptions?.x}
                        </div>
                      </div>
                    </div>

                    {/* Category, Source Check, Fact-check & Duplicates */}
                    <div className="space-y-2 border-t border-[#23344a] pt-3">
                      <div className="text-slate-200">
                        सुझाई गई श्रेणी: <span className="font-semibold text-sky-300">{aiResult.suggestedCategory}</span>
                      </div>
                      {(aiResult.factCheckFlags || []).length > 0 && (
                        <div className="rounded border border-rose-700/60 bg-rose-950/40 p-2.5 space-y-1 text-rose-200">
                          <div className="font-semibold">अपुष्ट दावे / तथ्य-जांच चेतावनी</div>
                          {aiResult.factCheckFlags.map((f: string, i: number) => (
                            <div key={i}>· {f}</div>
                          ))}
                        </div>
                      )}
                      {(aiResult.sourceVerificationChecklist || []).length > 0 && (
                        <div className="space-y-1 text-slate-300">
                          <div className="font-semibold text-slate-200">स्रोत सत्यापन चेकलिस्ट</div>
                          {aiResult.sourceVerificationChecklist.map((c: string, i: number) => (
                            <div key={i}>· {c}</div>
                          ))}
                        </div>
                      )}
                      {(aiResult.duplicateCheck?.duplicates?.length > 0 || aiResult.duplicateCheck?.similar?.length > 0) && (
                        <div className="rounded border border-amber-700/60 bg-amber-950/40 p-2.5 space-y-1 text-amber-200">
                          <div className="font-semibold">डुप्लिकेट / समान समाचार संकेत</div>
                          {[...(aiResult.duplicateCheck.duplicates || []), ...(aiResult.duplicateCheck.similar || [])].map((d: any, i: number) => (
                            <div key={i}>· {d.overlapScore}% मिलान — {d.title} ({d.source})</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 4: TRANSCRIBE (Audio / Video / Interview) */}
          {workspaceTab === 'transcribe' && (
            <div className="flex-1 p-4 max-w-4xl w-full mx-auto space-y-4">
              <form onSubmit={handleTranscribe} className="rounded-md border border-[#23344a] bg-[#131e30] p-5 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <FileAudio className="h-4 w-4 text-sky-400" />
                    <span>ऑडियो, वीडियो व इंटरव्यू ट्रांसक्रिप्शन</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    अधिकतम 15 MB · मूल ऑडियो/वीडियो से उद्धरण सत्यापित करना अनिवार्य है · AI स्वतः प्रकाशित नहीं करेगा।
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'audio', label: 'ऑडियो ट्रांसक्रिप्शन' },
                    { id: 'video', label: 'वीडियो ट्रांसक्रिप्शन' },
                    { id: 'interview', label: 'इंटरव्यू (स्पीकर लेबल)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTxMode(m.id as any)}
                      className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                        txMode === m.id ? 'bg-[#1d74e8] text-white' : 'bg-[#1b2b42] text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center justify-center gap-2 rounded border border-dashed border-[#344d70] bg-[#0d1522] px-4 py-6 text-xs text-slate-300 hover:border-sky-400 cursor-pointer">
                    <Upload className="h-4 w-4 text-sky-400" />
                    <span className="truncate">{txFile ? txFile.name : 'ऑडियो/वीडियो फ़ाइल चुनें...'}</span>
                    <input
                      type="file"
                      accept="audio/*,video/*"
                      className="sr-only"
                      onChange={(e) => setTxFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  <select
                    value={txLangHint}
                    onChange={(e) => setTxLangHint(e.target.value)}
                    className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100 h-11 self-center"
                  >
                    <option value="Hindi/English">भाषा संकेत: हिन्दी / English</option>
                    <option value="Hindi">हिन्दी (Hindi)</option>
                    <option value="English">English</option>
                    <option value="Marathi">मराठी (Marathi)</option>
                    <option value="Bengali">বাংলা (Bengali)</option>
                    <option value="Tamil">தமிழ் (Tamil)</option>
                    <option value="Telugu">తెలుగు (Telugu)</option>
                    <option value="Gujarati">ગુજરાતી (Gujarati)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!txFile || txBusy}
                  className="inline-flex items-center gap-2 rounded bg-[#1d74e8] hover:bg-sky-500 text-white px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{txBusy ? 'ट्रांसक्राइब हो रहा है...' : 'ट्रांसक्रिप्शन शुरू करें'}</span>
                </button>
              </form>

              {txResult && (
                <div className="rounded-md border border-[#23344a] bg-[#131e30] p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">परिणाम ({txResult.modelUsed})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTitle('ऑडियो/वीडियो ट्रांसक्रिप्ट ड्राफ्ट');
                        setDraftBody(txResult.transcript || '');
                        setWorkspaceTab('ai_desk');
                      }}
                      className="rounded bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      AI वर्कबेंच में भेजें
                    </button>
                  </div>
                  <p className="text-amber-300">{txResult.warning}</p>
                  <pre className="rounded bg-[#0d1522] border border-[#243650] p-3 text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                    {txResult.transcript || '(कोई स्पष्ट संवाद नहीं मिला)'}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* VIEW 5: ARCHIVE & DUPLICATE CHECK */}
          {workspaceTab === 'archive' && (
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
              <div className="rounded-md border border-[#23344a] bg-[#131e30] p-4 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={archiveQ}
                  onChange={(e) => setArchiveQ(e.target.value)}
                  placeholder="आर्काइव में खोजें व डुप्लिकेट जांचें..."
                  className="flex-1 min-w-[200px] rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100"
                />
                <select
                  value={archiveDesk}
                  onChange={(e) => setArchiveDesk(e.target.value)}
                  className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="all">सभी डेस्क</option>
                  {DESK_COLUMNS.map((d) => (
                    <option key={d.id} value={d.id}>{d.titleHi}</option>
                  ))}
                </select>
                <select
                  value={archiveStage}
                  onChange={(e) => setArchiveStage(e.target.value)}
                  className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-xs text-slate-100"
                >
                  <option value="all">सभी चरण</option>
                  {STAGE_ORDER.map((s) => (
                    <option key={s} value={s}>{STAGE_LABEL_HI[s]}</option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 px-2">
                  <input
                    type="checkbox"
                    checked={archiveSponsoredOnly}
                    onChange={(e) => setArchiveSponsoredOnly(e.target.checked)}
                  />
                  <span>केवल प्रायोजित</span>
                </label>
                <button
                  type="button"
                  onClick={() => void handleArchiveSearch()}
                  className="rounded bg-[#1d74e8] hover:bg-sky-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  खोजें
                </button>
              </div>

              {dupResult && (dupResult.duplicates?.length > 0 || dupResult.similar?.length > 0) && (
                <div className="rounded-md border border-amber-700/60 bg-amber-950/40 p-4 space-y-1 text-xs text-amber-200">
                  <div className="font-bold">डुप्लिकेट व समान समाचार परिणाम (जांचे गए: {dupResult.checkedCount})</div>
                  {[...(dupResult.duplicates || []), ...(dupResult.similar || [])].map((d: any, i: number) => (
                    <div key={i}>· {d.overlapScore}% — {d.title} [{d.source}]</div>
                  ))}
                </div>
              )}

              <div className="rounded-md border border-[#23344a] bg-[#131e30] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#1a2940] text-slate-300 border-b border-[#243650]">
                    <tr>
                      <th className="px-4 py-2.5">शीर्षक</th>
                      <th className="px-4 py-2.5">डेस्क</th>
                      <th className="px-4 py-2.5">चरण</th>
                      <th className="px-4 py-2.5">रिपोर्टर</th>
                      <th className="px-4 py-2.5">संपादकीय स्थिति</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#203047]">
                    {archiveItems.map((s) => (
                      <tr key={s.id} className="hover:bg-[#19263a]">
                        <td className="px-4 py-2.5 font-medium text-slate-100">
                          <button
                            type="button"
                            onClick={() => openStoryInWorkbench(s)}
                            className="text-left hover:text-sky-300 cursor-pointer"
                          >
                            {s.title}
                          </button>
                          {s.isSponsored && (
                            <span className="ml-2 text-[10px] text-amber-300">(प्रायोजित)</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400">{s.deskId}</td>
                        <td className="px-4 py-2.5 text-slate-300">{STAGE_LABEL_HI[s.stage as EditorialStage]}</td>
                        <td className="px-4 py-2.5 text-slate-400">{s.authorName}</td>
                        <td className="px-4 py-2.5 text-slate-400 font-mono tabular-nums">
                          {s.revisions?.length || 0} rev · {s.corrections?.length || 0} corr
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 6: FEEDS (Fact-Check Queue & Sponsored Compliance) */}
          {workspaceTab === 'feeds' && (
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-md border border-[#23344a] bg-[#131e30] p-4 space-y-3">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-rose-400" />
                    <span>फैक्ट-चेक व अपुष्ट दावा कतार</span>
                  </h2>
                  {stories.filter((s) => s.factCheckStatus === 'flagged' || s.unverifiedFlags?.length > 0 || s.stage === 'fact_check').map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openStoryInWorkbench(s)}
                      className="w-full text-left rounded border border-rose-800/60 bg-[#1c2335] hover:border-rose-400 p-3 space-y-1 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white">{s.title}</div>
                      <div className="text-[11px] text-rose-300">
                        {(s.unverifiedFlags || []).join(' · ') || 'फैक्ट-चेक समीक्षा प्रतीक्षित'}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="rounded-md border border-[#23344a] bg-[#131e30] p-4 space-y-3">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-amber-400" />
                    <span>प्रायोजित सामग्री लेबल जांच (Sponsored Disclosure)</span>
                  </h2>
                  {stories.filter((s) => s.isSponsored).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openStoryInWorkbench(s)}
                      className="w-full text-left rounded border border-amber-700/60 bg-[#232230] hover:border-amber-400 p-3 space-y-1 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white">{s.title}</div>
                      <div className="text-[11px] text-amber-300">लेबल: {s.sponsorLabel}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Story Submission Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateStory}
            className="w-full max-w-lg rounded-lg border border-[#2c405c] bg-[#131e30] p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">नई रिपोर्टर स्टोरी जमा करें</h2>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="शीर्षक (Headline)"
              className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
            />
            <textarea
              required
              rows={5}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="मूल रिपोर्टिंग टेक्स्ट (अपरिवर्तनीय रिकॉर्ड के रूप में सुरक्षित रहेगा)"
              className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newDesk}
                onChange={(e) => setNewDesk(e.target.value as NewsroomDeskId)}
                className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
              >
                {DESK_COLUMNS.map((d) => (
                  <option key={d.id} value={d.id}>{d.titleHi}</option>
                ))}
              </select>
              <select
                value={newBucket}
                onChange={(e) => setNewBucket(e.target.value as any)}
                className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
              >
                <option value="top_stories">शीर्ष समाचार (Top stories)</option>
                <option value="stories">सामान्य स्टोरी (Stories)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="स्थान (शहर/राज्य)"
                className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
              />
              <select
                value={newLang}
                onChange={(e) => setNewLang(e.target.value)}
                className="rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
              >
                {(languages.length > 0 ? languages : [{ code: 'hi', label: 'हिन्दी (Hindi)' }, { code: 'en', label: 'English' }]).map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={newSources}
              onChange={(e) => setNewSources(e.target.value)}
              placeholder="सत्यापित स्रोत (कॉमा से अलग)"
              className="w-full rounded border border-[#2a3d57] bg-[#0d1522] px-3 py-2 text-slate-100"
            />
            <label className="flex items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={newSponsored}
                onChange={(e) => setNewSponsored(e.target.checked)}
              />
              <span>यह प्रायोजित सामग्री (Sponsored Content) है</span>
            </label>
            {newSponsored && (
              <input
                type="text"
                required
                value={newSponsorLabel}
                onChange={(e) => setNewSponsorLabel(e.target.value)}
                placeholder="प्रायोजित प्रकटीकरण लेबल (अनिवार्य)"
                className="w-full rounded border border-amber-700 bg-[#0d1522] px-3 py-2 text-amber-200"
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="rounded border border-[#2a3d57] px-3 py-2 text-slate-300 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 font-semibold cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>जमा करें</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AiNewsroomCommandDesk;
