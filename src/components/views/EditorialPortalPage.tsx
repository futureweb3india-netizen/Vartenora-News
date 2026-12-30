import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Home,
  Search,
  Filter,
  Eye,
  SlidersHorizontal,
  Layers,
  Key,
  Check,
  Send,
  Sparkles,
  Edit3,
  LayoutDashboard,
  ClipboardList,
  Megaphone
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { ROLE_LABELS, ROLE_SPECIFICATIONS, UserRole } from '../../types/user';
import { EditorialTrustReviewPanel } from '../performance/trust/EditorialTrustReviewPanel';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';

interface SubmittedStory {
  id: string;
  title: string;
  category: string;
  location: string;
  content: string;
  authorName: string;
  authorRole: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'revision';
  revisionNote?: string;
}

interface EditorialPortalPageProps {
  initialTab?: 'dashboard' | 'pending' | 'review';
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

export const EditorialPortalPage: React.FC<EditorialPortalPageProps> = ({
  initialTab = 'dashboard',
  onBack,
  onNavigate,
}) => {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pending' | 'review' | 'assignments' | 'vigyapan' | 'trust-review' | 'rights'>(initialTab);
  const [assignments, setAssignments] = useState<Array<{ id: string; title: string; assignee: string; deadline: string; priority: 'normal' | 'urgent'; createdAt: string }>>(() => {
    try {
      const raw = localStorage.getItem('vartenora_editorial_assignments');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [assignTitle, setAssignTitle] = useState('');
  const [assignTo, setAssignTo] = useState('जिला संवाददाता');
  const [assignDeadline, setAssignDeadline] = useState('');
  const [assignPriority, setAssignPriority] = useState<'normal' | 'urgent'>('normal');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [selectedStory, setSelectedStory] = useState<SubmittedStory | null>(null);
  const [editorialNote, setEditorialNote] = useState('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const role: UserRole = (profile?.role === 'editor' || profile?.role === 'super_admin' || profile?.role === 'admin')
    ? profile.role
    : 'editor';
  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS.editor;
  const roleSpec = ROLE_SPECIFICATIONS.editor;

  // Review Queue state
  const [stories, setStories] = useState<SubmittedStory[]>(() => {
    const raw = localStorage.getItem('vartenora_submitted_stories');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    }
    return [
      {
        id: 'sub-101',
        title: 'प्रदेश भर में नवीन ग्रामीण डिजिटल सेवा केंद्रों का विस्तार',
        category: 'विकास एवं जनसमस्या',
        location: 'जबलपुर, म.प्र.',
        content: 'ग्रामीण क्षेत्रों में शासन की कल्याणकारी योजनाओं को त्वरित गति से आमजन तक पहुंचाने हेतु विशेष डिजिटल केंद्र प्रारंभ किए गए हैं।',
        authorName: 'राजेश शर्मा',
        authorRole: 'फील्ड रिपोर्टर',
        submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        status: 'pending',
      },
      {
        id: 'sub-102',
        title: 'कृषि उपज मंडी में डिजिटल तौल एवं ई-भुगतान प्रणाली लागू',
        category: 'जिला समाचार',
        location: 'उज्जैन, म.प्र.',
        content: 'किसानों की सुविधा हेतु मंडी प्रांगण में आधुनिक इलेक्ट्रॉनिक कांटे व त्वरित बैंक अंतरण का शुभारंभ किया गया।',
        authorName: 'अमित वर्मा',
        authorRole: 'जिला संवाददाता',
        submittedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        status: 'pending',
      }
    ];
  });

  const saveStories = (newItems: SubmittedStory[]) => {
    setStories(newItems);
    localStorage.setItem('vartenora_submitted_stories', JSON.stringify(newItems));
  };

  const handleApproveStory = (storyId: string) => {
    const updated = stories.map((s) => (s.id === storyId ? { ...s, status: 'approved' as const } : s));
    saveStories(updated);
    setActionSuccess('समाचार सफलतापूर्वक स्वीकृत एवं पोर्टल पर प्रकाशित कर दिया गया है!');
    setTimeout(() => {
      setActionSuccess(null);
      if (selectedStory?.id === storyId) setSelectedStory(null);
    }, 2000);
  };

  const handleRequestRevision = (storyId: string) => {
    const updated = stories.map((s) =>
      s.id === storyId
        ? { ...s, status: 'revision' as const, revisionNote: editorialNote || 'कृपया तथ्य एवं वर्तनी सुधार कर पुनः प्रेषित करें।' }
        : s
    );
    saveStories(updated);
    setActionSuccess('संशोधन अनुरोध संवाददाता को भेज दिया गया है!');
    setEditorialNote('');
    setTimeout(() => {
      setActionSuccess(null);
      if (selectedStory?.id === storyId) setSelectedStory(null);
    }, 2000);
  };

  const pendingStories = stories.filter((s) => s.status === 'pending');
  const approvedStories = stories.filter((s) => s.status === 'approved');
  const revisionStories = stories.filter((s) => s.status === 'revision');

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle.trim()) return;
    const item = {
      id: `asg-${Date.now()}`,
      title: assignTitle.trim(),
      assignee: assignTo.trim() || 'फील्ड टीम',
      deadline: assignDeadline || 'आज शाम',
      priority: assignPriority,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...assignments];
    setAssignments(next);
    localStorage.setItem('vartenora_editorial_assignments', JSON.stringify(next));
    setAssignTitle('');
    setAssignDeadline('');
    setActionSuccess('नया कवरेज असाइनमेंट सफलतापूर्वक जारी किया गया!');
    setTimeout(() => setActionSuccess(null), 2500);
  };

  const editorialNavItems: DashboardNavItem[] = [
    { id: 'dashboard', label: 'संपादकीय अवलोकन', icon: LayoutDashboard },
    { id: 'pending', label: 'लंबित कतार', icon: Clock, count: pendingStories.length },
    { id: 'review', label: 'समीक्षा एवं संपादन', icon: FileCheck },
    { id: 'assignments', label: 'असाइनमेंट आवंटन', icon: ClipboardList, count: assignments.length },
    { id: 'vigyapan', label: 'विज्ञापन अनुमोदन', icon: Megaphone },
    { id: 'trust-review', label: 'ट्रस्ट स्कोर समीक्षा', icon: ShieldCheck },
    { id: 'rights', label: 'खाता व अधिकार', icon: Key },
  ];

  return (
    <RoleDashboardShell
      panelRole="editor"
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
      navItems={editorialNavItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('ai-newsroom')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>AI न्यूज़रूम डेस्क</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Queue ({pendingStories.length})</span>
          </button>
        </div>
      }
    >
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <p className="text-xs font-bold text-purple-700">
          मुख्य संपादकीय डेस्क · Level 60
        </p>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          {profile?.name || currentUser?.displayName || 'डेस्क संपादक'}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {profile?.email || currentUser?.email || 'Editorial Desk'} · गुणवत्ता नियंत्रण, तथ्य-जांच, अनुमोदन एवं असाइनमेंट आवंटन
        </p>
      </div>

      {actionSuccess && (
        <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Tab 1: Dashboard Overview */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">समीक्षाधीन कतार</span>
              <p className="mt-2 text-2xl font-bold text-amber-600">{pendingStories.length}</p>
              <p className="mt-0.5 text-xs text-slate-400">संवाददाताओं से प्राप्त ड्राफ्ट</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">स्वीकृत समाचार</span>
              <p className="mt-2 text-2xl font-bold text-emerald-600">{approvedStories.length}</p>
              <p className="mt-0.5 text-xs text-slate-400">पोर्टल पर प्रकाशित</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">सुधार हेतु लौटाए गए</span>
              <p className="mt-2 text-2xl font-bold text-rose-600">{revisionStories.length}</p>
              <p className="mt-0.5 text-xs text-slate-400">संशोधन अनुरोध भेजे गए</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">संपादकीय अधिकार स्तर</span>
              <p className="mt-2 text-sm font-bold text-purple-700">पूर्ण अनुमोदन शक्ति</p>
              <p className="mt-0.5 text-xs text-slate-400">क्रेडेंशियल लेवल: 80</p>
            </div>
          </div>

          {/* Role Special Rights Card */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Key className="h-4 w-4 text-purple-700" />
              <h2 className="text-sm font-bold text-purple-950">
                संपादक के विशेष अधिकार (Editor's Special Rights - {roleSpec.titleHi})
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {roleSpec.specialRights.map((right, idx) => (
                <div key={idx} className="p-3 bg-white rounded-lg border border-purple-100 flex items-start gap-2 shadow-2xs">
                  <Check className="h-4 w-4 text-purple-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900">{right.title}</span>
                    <p className="text-slate-600 text-[11px] mt-0.5">{right.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">संपादकीय नीति एवं सत्यापन चेकलिस्ट</h2>
            <p className="mt-1 text-xs text-slate-500">
              प्रत्येक समाचार को लाइव करने से पूर्व निम्नलिखित 4 चरणों का अनुपालन अनिवार्य है:
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <span className="font-bold text-slate-900">1. स्रोत एवं तथ्य सत्यापन (Fact-Check)</span>
                <p className="mt-1 text-slate-600">विश्वसनीय स्रोतों, प्रेस विज्ञप्तियों या पुलिस रिकॉर्ड से पुष्टि।</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <span className="font-bold text-slate-900">2. भाषा व वर्तनी शुद्धता (Copy Editing)</span>
                <p className="mt-1 text-slate-600">व्याकरण, शीर्षक शैली और वर्तनी की पूर्ण शुद्धता सुनिश्चित करना।</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <span className="font-bold text-slate-900">3. कानूनी व मानहानि सुरक्षा (Legal Compliance)</span>
                <p className="mt-1 text-slate-600">पॉक्सो, मानहानि या संवेदनशील पहचान दिशानिर्देशों का कठोर पालन।</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <span className="font-bold text-slate-900">4. मल्टीमीडिया कॉपीराइट (Media Rights)</span>
                <p className="mt-1 text-slate-600">चित्र व वीडियो के सर्वाधिकार व क्रेडिट की पुष्टि।</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Pending News */}
      {activeTab === 'pending' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">लंबित समाचार कतार (Pending Queue - {pendingStories.length})</h2>
              <p className="mt-0.5 text-xs text-slate-500">फील्ड रिपोर्टर्स एवं संवाददाताओं द्वारा प्रेषित आलेख</p>
            </div>
          </div>

          {pendingStories.length === 0 ? (
            <div className="mt-6 rounded-lg bg-slate-50 p-8 text-center text-xs text-slate-500">
              कतार में कोई अप्रूव न किया गया समाचार शेष नहीं है। सभी प्रस्तुतियां अद्यतन हैं।
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {pendingStories.map((story) => (
                <div key={story.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{story.title}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        समीक्षाधीन
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                      <span className="font-medium text-slate-700">{story.authorName} ({story.authorRole})</span>
                      <span>•</span>
                      <span>{story.category}</span>
                      <span>•</span>
                      <span>{story.location}</span>
                      <span>•</span>
                      <span>{new Date(story.submittedAt).toLocaleString('hi-IN')}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{story.content}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStory(story);
                        setActiveTab('review');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-purple-200 text-purple-700 hover:bg-purple-50 text-xs font-bold transition-colors cursor-pointer"
                    >
                      समीक्षा करें
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveStory(story.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      त्वरित स्वीकृत करें
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Review News */}
      {activeTab === 'review' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">समाचार समीक्षा एवं संपादन कक्ष</h2>
              <p className="mt-0.5 text-xs text-slate-500">आलेखों की विस्तृत समीक्षा, संशोधन और प्रकाशन निर्णय</p>
            </div>
          </div>

          {!selectedStory ? (
            <div className="mt-6 rounded-lg bg-slate-50 p-8 text-center text-xs text-slate-500">
              समीक्षा हेतु किसी समाचार का चयन करने के लिए "लंबित कतार" टैब पर जाएं और "समीक्षा करें" बटन दबाएं।
            </div>
          ) : (
            <div className="mt-6 space-y-5 text-xs max-w-4xl">
              <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-purple-900">संवाददाता विवरण</span>
                  <span className="text-[11px] text-slate-500">{new Date(selectedStory.submittedAt).toLocaleString('hi-IN')}</span>
                </div>
                <div className="mt-1 flex items-center gap-3 text-slate-700 font-medium">
                  <span>{selectedStory.authorName}</span>
                  <span>({selectedStory.authorRole})</span>
                  <span>• स्थान: {selectedStory.location}</span>
                  <span>• श्रेणी: {selectedStory.category}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">समाचार शीर्षक</label>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-sm font-bold text-slate-900">
                  {selectedStory.title}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">समाचार विवरण (Full Text)</label>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedStory.content}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">संपादकीय टिप्पणी / सुधार निर्देश (वैकल्पिक)</label>
                <textarea
                  rows={3}
                  value={editorialNote}
                  onChange={(e) => setEditorialNote(e.target.value)}
                  placeholder="यदि सुधार आवश्यक है तो रिपोर्टर के लिए निर्देश लिखें..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleApproveStory(selectedStory.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>स्वीकृत कर लाइव करें (Approve & Publish)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestRevision(selectedStory.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-5 py-2.5 font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <AlertCircle className="h-4 w-4" />
                  <span>संशोधन हेतु वापस भेजें (Request Revision)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStory(null)}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                >
                  रद्द करें
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateAssignment} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-xl font-bold text-slate-900">Dispatch Coverage Assignment</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Title</label>
              <input
                type="text"
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="e.g. Ground report on district hospital upgrade"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign To</label>
              <input
                type="text"
                value={assignTo}
                onChange={(e) => setAssignTo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline</label>
                <input
                  type="text"
                  value={assignDeadline}
                  onChange={(e) => setAssignDeadline(e.target.value)}
                  placeholder="Today 5:00 PM"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={assignPriority}
                  onChange={(e) => setAssignPriority(e.target.value as 'normal' | 'urgent')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="normal">Standard</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-purple-700 hover:bg-purple-800 text-white py-2 text-xs font-bold cursor-pointer"
            >
              Issue Assignment
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="font-editorial text-xl font-bold text-slate-900 mb-4">Active Dispatches</h2>
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No assignments dispatched yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {assignments.map((a) => (
                  <li key={a.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {a.assignee} · Due {a.deadline} · {a.priority === 'urgent' ? 'Urgent' : 'Standard'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'vigyapan' && (
        <VigyapanPanel
          profile={profile}
          mode="editor"
          onOpenClassifieds={() => onNavigate('classifieds')}
        />
      )}
      {activeTab === 'trust-review' && <EditorialTrustReviewPanel />}
      {activeTab === 'rights' && <AccountRightsPanel panelRole="editor" profile={profile} />}
    </RoleDashboardShell>
  );
};
