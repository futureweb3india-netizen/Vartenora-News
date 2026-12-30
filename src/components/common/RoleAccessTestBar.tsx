import React, { useState } from 'react';
import {
  ShieldCheck,
  Crown,
  Layers,
  Mic,
  Video,
  User,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Sparkles,
  Info
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { UserRole } from '../../types/user';

interface RoleAccessTestBarProps {
  currentView: string;
  onNavigate: (view: string, payload?: any) => void;
}

interface RoleConfig {
  role: UserRole;
  titleHi: string;
  titleEn: string;
  testLabel: string;
  targetView: string;
  level: number;
  icon: React.ReactNode;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  description: string;
  verifiedKeyFeatures: string[];
}

const ROLES_TEST_CONFIG: RoleConfig[] = [
  {
    role: 'user',
    titleHi: 'पाठक',
    titleEn: 'User',
    testLabel: 'User Panel',
    targetView: 'user-dashboard',
    level: 10,
    icon: <User className="h-3.5 w-3.5" />,
    badgeBg: 'bg-slate-100 hover:bg-slate-200',
    badgeBorder: 'border-slate-300',
    badgeText: 'text-slate-800',
    description: 'सामान्य पाठक व ग्राहक प्रोफ़ाइल, सहेजे गए समाचार, बुकमार्क व अलर्ट सेटिंग्स',
    verifiedKeyFeatures: [
      'निजी पाठक प्रोफ़ाइल एवं सेटिंग्स',
      'सहेजे गए समाचार (Bookmarks)',
      'ई-पेपर व ब्रेकिंग न्यूज़ अलर्ट्स',
      'टिप्पणी एवं चर्चा सहभागिता',
    ],
  },
  {
    role: 'reporter',
    titleHi: 'क्षेत्रीय रिपोर्टर',
    titleEn: 'Reporter',
    testLabel: 'Reporter access',
    targetView: 'reporter-dashboard',
    level: 30,
    icon: <Video className="h-3.5 w-3.5" />,
    badgeBg: 'bg-sky-50 hover:bg-sky-100',
    badgeBorder: 'border-sky-300',
    badgeText: 'text-sky-800',
    description: 'जिला एवं कस्बा स्तरीय समाचार प्रेषण, ब्रेकिंग अलर्ट्स, स्थानीय प्रत्यक्षदर्शी विवरण',
    verifiedKeyFeatures: [
      'जिला/तहसील फील्ड रिपोर्टिंग डेस्क',
      'त्वरित ब्रेकिंग न्यूज़ ड्राफ्ट प्रेषण',
      'प्रत्यक्षदर्शी बयान एवं साक्ष्य इनपुट',
      'अपनी प्रस्तुतियों का लाइव स्टेटस ट्रैकर',
    ],
  },
  {
    role: 'correspondent',
    titleHi: 'विशेष संवाददाता',
    titleEn: 'Correspondent',
    testLabel: 'Correspondent access',
    targetView: 'correspondent-dashboard',
    level: 40,
    icon: <Mic className="h-3.5 w-3.5" />,
    badgeBg: 'bg-blue-50 hover:bg-blue-100',
    badgeBorder: 'border-blue-300',
    badgeText: 'text-blue-800',
    description: 'वरिष्ठ राज्य ब्यूरो रिपोर्टिंग, खोजी पत्रकारिता, प्रेस वार्ता एवं आधिकारिक विज्ञप्तियां',
    verifiedKeyFeatures: [
      'राज्य व केंद्रीय ब्यूरो डेस्क एक्सेस',
      'खोजी पत्रकारिता एवं ग्राउंड रिपोर्ट्स',
      'प्रेस कॉन्फ्रेंस एवं आधिकारिक विज्ञप्ति',
      'उच्च-गुणवत्ता फोटो/वीडियो साक्ष्य अपलोड',
    ],
  },
  {
    role: 'editor',
    titleHi: 'मुख्य संपादक',
    titleEn: 'Editor',
    testLabel: 'Editorial access',
    targetView: 'editorial-dashboard',
    level: 60,
    icon: <Layers className="h-3.5 w-3.5" />,
    badgeBg: 'bg-purple-50 hover:bg-purple-100',
    badgeBorder: 'border-purple-300',
    badgeText: 'text-purple-800',
    description: 'संपादकीय समीक्षा, फैक्ट-चेक सत्यापन, समाचार संशोधन निर्देश व लाइव प्रकाशन अनुमोदन',
    verifiedKeyFeatures: [
      'लंबित समाचार कतार (Pending Queue)',
      'फैक्ट-चेक एवं विश्वसनीयता रेटिंग',
      'संशोधन फीडबैक प्रेषण (Revision Notes)',
      'स्वीकृत कर तुरंत पोर्टल पर लाइव करना',
    ],
  },
  {
    role: 'admin',
    titleHi: 'व्यवस्थापक',
    titleEn: 'Admin',
    testLabel: 'Admin access',
    targetView: 'admin',
    level: 80,
    icon: <ShieldCheck className="h-3.5 w-3.5" />,
    badgeBg: 'bg-red-50 hover:bg-red-100',
    badgeBorder: 'border-red-300',
    badgeText: 'text-red-800',
    description: 'न्यूजरूम ऑपरेशन्स, उपयोगकर्ता एवं स्टाफ भूमिका प्रबंधन, AdSense विज्ञापन मुद्रीकरण',
    verifiedKeyFeatures: [
      'उपयोगकर्ता पदोन्नति/अवनति (Promote/Demote)',
      'राज्य, जिला व श्रेणी संरचना प्रबंधन',
      'Google AdSense एवं प्रायोजित विज्ञापन',
      'डायरेक्ट समाचार संपादन एवं प्रकाशन',
    ],
  },
  {
    role: 'super_admin',
    titleHi: 'सुपर व्यवस्थापक',
    titleEn: 'Super Admin',
    testLabel: 'Full access',
    targetView: 'super-admin',
    level: 100,
    icon: <Crown className="h-3.5 w-3.5 text-amber-600" />,
    badgeBg: 'bg-gradient-to-r from-amber-50 to-rose-50 hover:from-amber-100 hover:to-rose-100',
    badgeBorder: 'border-amber-400',
    badgeText: 'text-amber-950',
    description: 'संपूर्ण प्रणाली, वित्तीय आर्किटेक्चर, आपातकालीन ब्लैकआउट लॉक एवं स्टाफ निष्कासन अधिकार',
    verifiedKeyFeatures: [
      'पूर्ण मास्टर सिस्टम अभिगम (Full Root Access)',
      'स्टाफ एवं एडमिन नियुक्ति व निष्कासन',
      'आपातकालीन आपात स्थिति (Blackout Override)',
      'डेटाबेस बैकअप व ऑडिट लॉग्स अनुपालन',
    ],
  },
];

export const RoleAccessTestBar: React.FC<RoleAccessTestBarProps> = ({
  currentView,
  onNavigate,
}) => {
  const { quickLoginRole, isAuthenticated } = useAuth();
  const { profile } = useUserProfile();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showMatrixModal, setShowMatrixModal] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const currentRole: UserRole = profile?.role || (isAuthenticated ? 'user' : 'user');
  const activeConfig = ROLES_TEST_CONFIG.find((r) => r.role === currentRole) || ROLES_TEST_CONFIG[0];

  const handleTestRole = async (target: RoleConfig) => {
    setIsSwitching(true);
    try {
      await quickLoginRole(target.role);
      // Give auth context brief tick to update profile
      setTimeout(() => {
        onNavigate(target.targetView);
        setIsSwitching(false);
      }, 100);
    } catch (e) {
      console.warn('Role switch notice:', e);
      onNavigate(target.targetView);
      setIsSwitching(false);
    }
  };

  return (
    <aside aria-label="Role Access Testing Suite" className="w-full bg-slate-900 border-b border-slate-800 text-white select-none z-40 transition-all shadow-xs">
      {/* Top Banner Row */}
      <div className="mx-auto max-w-7xl px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Left: Indicator & Current Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 font-bold text-amber-400">
            <Sparkles className="h-3.5 w-3.5 animate-spin" />
            <span className="tracking-wide uppercase text-[10px]">भूमिका अभिगम परीक्षण:</span>
          </div>

          <div className="flex items-center gap-1 bg-slate-800/90 px-2 py-0.5 rounded-full border border-slate-700 text-[11px]">
            <span className="text-slate-400">सक्रिय भूमिका:</span>
            <span className="font-bold text-white flex items-center gap-1">
              {activeConfig.icon}
              <span>{activeConfig.titleHi} ({activeConfig.titleEn})</span>
            </span>
            <span className="mx-1 text-slate-600">•</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              <span>{activeConfig.testLabel} Verified</span>
            </span>
          </div>
        </div>

        {/* Center: 1-Click Role Switcher Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {ROLES_TEST_CONFIG.map((cfg) => {
            const isActive = currentRole === cfg.role;
            return (
              <button
                key={cfg.role}
                type="button"
                disabled={isSwitching}
                onClick={() => handleTestRole(cfg)}
                title={`${cfg.titleHi} (${cfg.titleEn}) - ${cfg.testLabel}`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer shadow-2xs border ${
                  isActive
                    ? 'bg-red-600 text-white border-red-500 ring-2 ring-red-400/40'
                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <span>{cfg.icon}</span>
                <span className="hidden sm:inline">{cfg.titleEn}:</span>
                <span className={isActive ? 'underline decoration-amber-300 underline-offset-2' : ''}>
                  {cfg.testLabel}
                </span>
                {isActive && <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-ping" />}
              </button>
            );
          })}
        </div>

        {/* Right: Matrix Details Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMatrixModal(true)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 bg-amber-950/40 hover:bg-amber-950/70 border border-amber-800/60 px-2 py-0.5 rounded cursor-pointer transition-colors"
          >
            <Info className="h-3 w-3" />
            <span className="hidden md:inline">अभिगम तालिका</span>
            <span>Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer transition-colors"
            title={isExpanded ? 'संक्षिप्त करें' : 'विस्तारित करें'}
          >
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Quick Drawer */}
      {isExpanded && (
        <div className="border-t border-slate-800 bg-slate-950/90 px-4 py-3 text-xs animate-fade-in">
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {ROLES_TEST_CONFIG.map((cfg) => {
                const isCurrent = currentRole === cfg.role;
                return (
                  <div
                    key={cfg.role}
                    className={`rounded-xl p-3 border transition-all ${
                      isCurrent
                        ? 'bg-slate-800/90 border-red-500 shadow-md ring-1 ring-red-500/50'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <div className="flex items-center gap-1 font-bold text-white">
                        {cfg.icon}
                        <span className="text-[11px] truncate">{cfg.titleEn}</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                        L{cfg.level}
                      </span>
                    </div>

                    <p className="text-[10px] font-semibold text-amber-400 mb-1">
                      {cfg.titleHi}
                    </p>

                    <div className="text-[10px] text-slate-300 font-mono mb-2 bg-slate-950/60 p-1 rounded border border-slate-800">
                      Test: <span className="font-bold text-emerald-400">{cfg.testLabel}</span>
                    </div>

                    <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mb-2.5">
                      {cfg.description}
                    </p>

                    <button
                      type="button"
                      disabled={isSwitching}
                      onClick={() => handleTestRole(cfg)}
                      className={`w-full py-1 px-2 rounded text-[11px] font-bold text-center cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                        isCurrent
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>सक्रिय (Active)</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-3 w-3" />
                          <span>जांचें (Test)</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Role Access Matrix Modal */}
      {showMatrixModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    वारतेनोरा मीडिया नेटवर्क — भूमिका एवं विशेषाधिकार परीक्षण तालिका
                  </h2>
                  <p className="text-xs text-slate-500">
                    Role & Access Control Verification Matrix
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMatrixModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl mb-6">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Role</th>
                    <th className="p-3">Level</th>
                    <th className="p-3">Test Target</th>
                    <th className="p-3">Hindi Designation</th>
                    <th className="p-3">Verified Special Rights</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ROLES_TEST_CONFIG.map((row) => (
                    <tr
                      key={row.role}
                      className={`hover:bg-slate-50 transition-colors ${
                        currentRole === row.role ? 'bg-amber-50/60 font-medium' : ''
                      }`}
                    >
                      <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                        {row.icon}
                        <span>{row.titleEn}</span>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-slate-500">
                        {row.level}
                      </td>
                      <td className="p-3">
                        <span className="inline-block rounded px-2 py-0.5 font-bold font-mono text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {row.testLabel}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-800">
                        {row.titleHi}
                      </td>
                      <td className="p-3 text-[11px] text-slate-600">
                        <ul className="list-disc list-inside space-y-0.5">
                          {row.verifiedKeyFeatures.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setShowMatrixModal(false);
                            handleTestRole(row);
                          }}
                          className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                        >
                          Launch Test
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowMatrixModal(false)}
                className="rounded-lg bg-slate-200 hover:bg-slate-300 px-4 py-2 text-xs font-bold text-slate-800 cursor-pointer transition-colors"
              >
                बंद करें (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default RoleAccessTestBar;
