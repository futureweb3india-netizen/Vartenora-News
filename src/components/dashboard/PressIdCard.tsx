import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { UserProfile, UserRole } from '../../types/user';
import { VartenoraLogo } from '../common/VartenoraLogo';

import portraitSuperAdmin from '../../assets/images/portrait_super_admin_1798480479202.jpg';
import portraitAdmin from '../../assets/images/portrait_admin_1798480479932.jpg';
import portraitEditor from '../../assets/images/portrait_editor_1798480480299.jpg';
import portraitCorrespondent from '../../assets/images/portrait_correspondent_1798480481746.jpg';
import portraitReporter from '../../assets/images/portrait_reporter_1798480481584.jpg';
import portraitReader from '../../assets/images/portrait_reader_1798480482243.jpg';

const PHOTO_STORAGE_PREFIX = 'vartenora_press_photo_';

export interface RoleCardTheme {
  role: UserRole;
  codePrefix: string;
  defaultIdNum: string;
  passLabelEn: string;
  passLabelHi: string;
  clearance: string;
  clearanceHi: string;
  tierTag: string;
  defaultName: string;
  defaultDesignation: string;
  defaultBeat: string;
  defaultPortrait: string;
  isLightCard: boolean;
  headerBg: string;
  bodyBg: string;
  cardBorder: string;
  accentBar: string;
  badgeBg: string;
  badgeText: string;
  photoRing: string;
  labelText: string;
  valueText: string;
  accentText: string;
  panelBg: string;
  panelBorder: string;
  divider: string;
  sealStroke: string;
  sealFill: string;
  chipGrad: string;
  patternType: 'guilloche' | 'diagonal' | 'editorial' | 'meridian' | 'broadcast' | 'minimal';
  accessScope: string[];
  signatureTitle: string;
  validTill: string;
}

export const ROLE_CARD_THEMES: Record<UserRole, RoleCardTheme> = {
  super_admin: {
    role: 'super_admin',
    codePrefix: 'VN-CMD',
    defaultIdNum: 'VN-CMD-2026-001',
    passLabelEn: 'EXECUTIVE COMMAND',
    passLabelHi: 'सर्वोच्च कार्यकारी पास',
    clearance: 'LEVEL 100 · ALL ACCESS',
    clearanceHi: 'स्तर 100 · पूर्ण अधिकार',
    tierTag: 'SOVEREIGN EDITION',
    defaultName: 'विक्रम आदित्य सिंह',
    defaultDesignation: 'प्रबंध निदेशक एवं सुपर व्यवस्थापक',
    defaultBeat: 'राष्ट्रीय मुख्यालय · नई दिल्ली',
    defaultPortrait: portraitSuperAdmin,
    isLightCard: false,
    headerBg: 'bg-gradient-to-r from-[#090A0D] via-[#17130A] to-[#090A0D]',
    bodyBg: 'bg-gradient-to-br from-[#07080B] via-[#121318] to-[#1D1609]',
    cardBorder: 'border-amber-400/70 ring-1 ring-amber-500/20',
    accentBar: 'bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-600',
    badgeBg: 'bg-gradient-to-r from-amber-500 to-yellow-400',
    badgeText: 'text-[#120D03]',
    photoRing: 'ring-2 ring-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.28)]',
    labelText: 'text-amber-200/70',
    valueText: 'text-white',
    accentText: 'text-amber-300',
    panelBg: 'bg-white/[0.04]',
    panelBorder: 'border-amber-400/25',
    divider: 'border-amber-400/25',
    sealStroke: '#F59E0B',
    sealFill: 'rgba(245,158,11,0.12)',
    chipGrad: 'from-amber-200 via-yellow-400 to-amber-600',
    patternType: 'guilloche',
    accessScope: ['National Command', 'Broadcast Control', 'Financial Audit', 'Editorial Override'],
    signatureTitle: 'बोर्ड ऑफ डायरेक्टर्स',
    validTill: '31 दिसंबर 2028',
  },
  admin: {
    role: 'admin',
    codePrefix: 'VN-ADM',
    defaultIdNum: 'VN-ADM-2026-014',
    passLabelEn: 'OPERATIONS CONTROL',
    passLabelHi: 'राष्ट्रीय संचालन पास',
    clearance: 'LEVEL 80 · NETWORK ADMIN',
    clearanceHi: 'स्तर 80 · नेटवर्क प्रबंधन',
    tierTag: 'TITANIUM SERIES',
    defaultName: 'अनन्या देशमुख',
    defaultDesignation: 'राष्ट्रीय संचालन व्यवस्थापक',
    defaultBeat: 'ऑल इंडिया न्यूज़रूम संचालन',
    defaultPortrait: portraitAdmin,
    isLightCard: false,
    headerBg: 'bg-gradient-to-r from-[#2D0810] via-[#4A0D18] to-[#1A080C]',
    bodyBg: 'bg-gradient-to-br from-[#160A0E] via-[#1C1D24] to-[#0E1015]',
    cardBorder: 'border-rose-400/50 ring-1 ring-white/10',
    accentBar: 'bg-gradient-to-r from-red-700 via-rose-400 to-slate-300',
    badgeBg: 'bg-red-700 border border-rose-400/40',
    badgeText: 'text-white',
    photoRing: 'ring-2 ring-rose-400/90 shadow-[0_0_18px_rgba(225,29,72,0.25)]',
    labelText: 'text-slate-400',
    valueText: 'text-white',
    accentText: 'text-rose-300',
    panelBg: 'bg-white/[0.05]',
    panelBorder: 'border-white/15',
    divider: 'border-white/15',
    sealStroke: '#FB7185',
    sealFill: 'rgba(225,29,72,0.14)',
    chipGrad: 'from-slate-200 via-slate-300 to-slate-500',
    patternType: 'diagonal',
    accessScope: ['User Management', 'Vigyapan Approval', 'Regional Control', 'Reports & Insights'],
    signatureTitle: 'मुख्य संचालन अधिकारी',
    validTill: '31 दिसंबर 2027',
  },
  editor: {
    role: 'editor',
    codePrefix: 'VN-EDT',
    defaultIdNum: 'VN-EDT-2026-022',
    passLabelEn: 'EDITOR-IN-CHIEF',
    passLabelHi: 'मुख्य संपादक क्रेडेंशियल',
    clearance: 'LEVEL 60 · EDITORIAL DESK',
    clearanceHi: 'स्तर 60 · संपादकीय अधिकार',
    tierTag: 'ARCHIVAL BROADSHEET',
    defaultName: 'आलोक कुमार त्रिपाठी',
    defaultDesignation: 'प्रधान संपादक (Editor-in-Chief)',
    defaultBeat: 'केंद्रीय संपादकीय एवं तथ्य-जाँच',
    defaultPortrait: portraitEditor,
    isLightCard: true,
    headerBg: 'bg-gradient-to-r from-[#3A0C16] via-[#531220] to-[#3A0C16]',
    bodyBg: 'bg-gradient-to-br from-[#FBF9F4] via-[#F4EFE5] to-[#ECE4D5]',
    cardBorder: 'border-[#531220]/40 ring-1 ring-amber-700/20',
    accentBar: 'bg-gradient-to-r from-[#531220] via-amber-600 to-[#531220]',
    badgeBg: 'bg-amber-400',
    badgeText: 'text-[#2B0910]',
    photoRing: 'ring-2 ring-[#531220] shadow-md',
    labelText: 'text-stone-500',
    valueText: 'text-[#181412]',
    accentText: 'text-[#6B1526]',
    panelBg: 'bg-white/75',
    panelBorder: 'border-stone-300/90',
    divider: 'border-stone-300',
    sealStroke: '#7C2D12',
    sealFill: 'rgba(180,83,9,0.09)',
    chipGrad: 'from-amber-200 via-amber-400 to-amber-700',
    patternType: 'editorial',
    accessScope: ['Publish Approval', 'Fact-Check Seal', 'Editorial Charter', 'Bureau Review'],
    signatureTitle: 'संपादकीय परिषद अध्यक्ष',
    validTill: '31 दिसंबर 2027',
  },
  correspondent: {
    role: 'correspondent',
    codePrefix: 'VN-BUR',
    defaultIdNum: 'VN-BUR-2026-047',
    passLabelEn: 'SENIOR BUREAU PRESS',
    passLabelHi: 'विशेष संवाददाता ब्यूरो',
    clearance: 'LEVEL 40 · BUREAU CHIEF',
    clearanceHi: 'स्तर 40 · राज्य एवं संभाग',
    tierTag: 'NETWORK BUREAU',
    defaultName: 'मीनाक्षी वर्मा',
    defaultDesignation: 'वरिष्ठ विशेष संवाददाता',
    defaultBeat: 'राज्य एवं संसद ब्यूरो डेस्क',
    defaultPortrait: portraitCorrespondent,
    isLightCard: false,
    headerBg: 'bg-gradient-to-r from-[#07152E] via-[#0F2A56] to-[#081730]',
    bodyBg: 'bg-gradient-to-br from-[#061124] via-[#0B1F3F] to-[#10294F]',
    cardBorder: 'border-indigo-300/50 ring-1 ring-sky-400/20',
    accentBar: 'bg-gradient-to-r from-sky-400 via-white to-indigo-400',
    badgeBg: 'bg-sky-400',
    badgeText: 'text-[#061327]',
    photoRing: 'ring-2 ring-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.28)]',
    labelText: 'text-sky-200/70',
    valueText: 'text-white',
    accentText: 'text-sky-300',
    panelBg: 'bg-white/[0.06]',
    panelBorder: 'border-sky-300/25',
    divider: 'border-sky-300/25',
    sealStroke: '#7DD3FC',
    sealFill: 'rgba(56,189,248,0.12)',
    chipGrad: 'from-slate-100 via-sky-200 to-slate-400',
    patternType: 'meridian',
    accessScope: ['Assembly & Press Conf', 'Investigative Filing', 'Vigyapan Intake', 'Franchise Ops'],
    signatureTitle: 'ब्यूरो प्रमुख (National Desk)',
    validTill: '31 दिसंबर 2026',
  },
  reporter: {
    role: 'reporter',
    codePrefix: 'VN-REP',
    defaultIdNum: 'VN-REP-2026-089',
    passLabelEn: 'FIELD PRESS ID',
    passLabelHi: 'अधिकृत फील्ड प्रेस कार्ड',
    clearance: 'LEVEL 30 · GROUND UNIT',
    clearanceHi: 'स्तर 30 · जिला एवं क्षेत्र',
    tierTag: 'ON-AIR PRESS',
    defaultName: 'राजेश कुमार शर्मा',
    defaultDesignation: 'क्षेत्रीय संवाददाता (Field Reporter)',
    defaultBeat: 'भोपाल ग्रामीण संभाग, म.प्र.',
    defaultPortrait: portraitReporter,
    isLightCard: false,
    headerBg: 'bg-gradient-to-r from-[#0B1220] via-[#162338] to-[#0B1220]',
    bodyBg: 'bg-gradient-to-br from-[#0A101B] via-[#101C2E] to-[#092032]',
    cardBorder: 'border-cyan-400/50 ring-1 ring-white/10',
    accentBar: 'bg-gradient-to-r from-red-600 via-amber-400 to-cyan-400',
    badgeBg: 'bg-red-600',
    badgeText: 'text-white',
    photoRing: 'ring-2 ring-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.28)]',
    labelText: 'text-slate-400',
    valueText: 'text-white',
    accentText: 'text-cyan-300',
    panelBg: 'bg-slate-900/75',
    panelBorder: 'border-cyan-500/25',
    divider: 'border-slate-700/80',
    sealStroke: '#22D3EE',
    sealFill: 'rgba(6,182,212,0.12)',
    chipGrad: 'from-cyan-100 via-sky-300 to-slate-400',
    patternType: 'broadcast',
    accessScope: ['Field Reporting', 'Police & Admin Entry', 'Photo/Video Filing', 'Live Ground Bytes'],
    signatureTitle: 'मुख्य संपादक · फील्ड सेल',
    validTill: '31 दिसंबर 2026',
  },
  user: {
    role: 'user',
    codePrefix: 'VN-MBR',
    defaultIdNum: 'VN-MBR-2026-108',
    passLabelEn: 'CITIZEN PRESS PASS',
    passLabelHi: 'नागरिक पत्रकार व पाठक पास',
    clearance: 'LEVEL 10 · VERIFIED READER',
    clearanceHi: 'स्तर 10 · सत्यापित सदस्य',
    tierTag: 'COMMUNITY EDITION',
    defaultName: 'प्रिया पटेल',
    defaultDesignation: 'सत्यापित पाठक एवं नागरिक पत्रकार',
    defaultBeat: 'सामुदायिक समाचार योगदान',
    defaultPortrait: portraitReader,
    isLightCard: true,
    headerBg: 'bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#04392B]',
    bodyBg: 'bg-gradient-to-br from-[#F9FBFA] via-[#F0F5F2] to-[#E6EFEA]',
    cardBorder: 'border-emerald-700/35 ring-1 ring-emerald-500/15',
    accentBar: 'bg-gradient-to-r from-emerald-700 via-teal-400 to-emerald-700',
    badgeBg: 'bg-white',
    badgeText: 'text-emerald-900',
    photoRing: 'ring-2 ring-emerald-700 shadow-md',
    labelText: 'text-emerald-900/60',
    valueText: 'text-[#0F1F18]',
    accentText: 'text-emerald-800',
    panelBg: 'bg-white/80',
    panelBorder: 'border-emerald-800/15',
    divider: 'border-emerald-900/15',
    sealStroke: '#047857',
    sealFill: 'rgba(4,120,87,0.10)',
    chipGrad: 'from-emerald-200 via-teal-300 to-emerald-600',
    patternType: 'minimal',
    accessScope: ['News Tip Submission', 'Community Desk', 'Saved Articles', 'Verified Comments'],
    signatureTitle: 'सामुदायिक संपादकीय डेस्क',
    validTill: '31 दिसंबर 2027',
  },
};

const ROLE_ORDER: UserRole[] = ['super_admin', 'admin', 'editor', 'correspondent', 'reporter', 'user'];

const CardBackgroundPattern: React.FC<{ type: RoleCardTheme['patternType']; light: boolean }> = ({
  type,
  light,
}) => {
  const stroke = light ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)';
  if (type === 'guilloche') {
    return (
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="340" cy="40" r="140" fill="none" stroke="rgba(245,158,11,0.12)" strokeWidth="0.8" />
        <circle cx="340" cy="40" r="110" fill="none" stroke="rgba(245,158,11,0.09)" strokeWidth="0.7" strokeDasharray="3 4" />
        <circle cx="340" cy="40" r="80" fill="none" stroke="rgba(245,158,11,0.14)" strokeWidth="0.8" />
        <path d="M0 210 Q120 150 240 210 T400 180" fill="none" stroke="rgba(245,158,11,0.10)" strokeWidth="1" />
        <path d="M0 230 Q140 175 260 225 T400 200" fill="none" stroke="rgba(245,158,11,0.07)" strokeWidth="0.8" />
      </svg>
    );
  }
  if (type === 'meridian') {
    return (
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <ellipse cx="330" cy="140" rx="110" ry="110" fill="none" stroke="rgba(125,211,252,0.11)" strokeWidth="0.9" />
        <ellipse cx="330" cy="140" rx="60" ry="110" fill="none" stroke="rgba(125,211,252,0.09)" strokeWidth="0.8" />
        <ellipse cx="330" cy="140" rx="110" ry="42" fill="none" stroke="rgba(125,211,252,0.09)" strokeWidth="0.8" />
        <line x1="220" y1="140" x2="400" y2="140" stroke="rgba(125,211,252,0.08)" strokeWidth="0.7" />
      </svg>
    );
  }
  if (type === 'diagonal') {
    return (
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
        <path d="M260 0 L400 0 L400 180 Z" fill="rgba(225,29,72,0.08)" />
        <line x1="230" y1="0" x2="400" y2="210" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <line x1="255" y1="0" x2="400" y2="180" stroke="rgba(244,63,94,0.18)" strokeWidth="0.9" />
      </svg>
    );
  }
  if (type === 'editorial') {
    return (
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
        <rect x="12" y="12" width="376" height="236" rx="14" fill="none" stroke="rgba(83,18,32,0.10)" strokeWidth="0.8" />
        <line x1="0" y1="220" x2="400" y2="220" stroke={stroke} strokeWidth="0.7" />
      </svg>
    );
  }
  if (type === 'broadcast') {
    return (
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M310 170 m-35 0 a35 35 0 1 0 70 0 a35 35 0 1 0 -70 0" fill="none" stroke="rgba(34,211,238,0.10)" strokeWidth="1" />
        <path d="M310 170 m-65 0 a65 65 0 1 0 130 0 a65 65 0 1 0 -130 0" fill="none" stroke="rgba(34,211,238,0.07)" strokeWidth="0.8" strokeDasharray="4 4" />
        <line x1="0" y1="196" x2="400" y2="196" stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
      <circle cx="360" cy="230" r="95" fill="rgba(4,120,87,0.06)" />
      <circle cx="360" cy="230" r="65" fill="none" stroke="rgba(4,120,87,0.10)" strokeWidth="0.8" />
    </svg>
  );
};

/** Authentic metallic EMV-style broadcast smart chip */
const SmartChip: React.FC<{ grad: string }> = ({ grad }) => (
  <div
    className={`h-7 w-9 rounded-md bg-gradient-to-br ${grad} border border-black/25 p-1 shadow-inner shrink-0`}
    aria-hidden="true"
  >
    <div className="h-full w-full rounded-[3px] border border-black/30 grid grid-cols-3 grid-rows-2 gap-[1px]">
      <div className="border-r border-b border-black/25" />
      <div className="border-r border-b border-black/25" />
      <div className="border-b border-black/25" />
      <div className="border-r border-black/25" />
      <div className="border-r border-black/25" />
      <div />
    </div>
  </div>
);

/** Crisp vector holographic press verification seal */
const HologramSeal: React.FC<{ stroke: string; fill: string }> = ({ stroke, fill }) => (
  <svg viewBox="0 0 56 56" className="h-11 w-11 shrink-0" aria-hidden="true">
    <circle cx="28" cy="28" r="26" fill={fill} stroke={stroke} strokeWidth="1.2" />
    <circle cx="28" cy="28" r="21" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2 2" />
    <path
      d="M20 28.5l5.2 5.2L36.5 22"
      fill="none"
      stroke={stroke}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Deterministic compact QR-style SVG matrix */
const VerificationQr: React.FC<{ seed: string }> = ({ seed }) => {
  const cells = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const grid: boolean[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
        if (isCorner) {
          const inner = (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1);
          const edge =
            r === 0 || r === 2 || c === 0 || c === 2 ||
            r === 6 || r === 8 || c === 6 || c === 8;
          grid.push(inner || edge);
        } else {
          hash = (hash * 1664525 + 1013904223) >>> 0;
          grid.push((hash & 3) !== 0);
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <div className="h-12 w-12 rounded-md bg-white p-1 border border-slate-300 shadow-xs shrink-0">
      <div className="grid grid-cols-9 gap-[1px] h-full w-full">
        {cells.map((on, i) => (
          <div key={i} className={on ? 'bg-slate-900 rounded-[0.5px]' : 'bg-white'} />
        ))}
      </div>
    </div>
  );
};

/** Safe localStorage helpers for persisted custom user portrait */
const getStoredPhoto = (uid?: string): string | null => {
  if (!uid) return null;
  try {
    return localStorage.getItem(`${PHOTO_STORAGE_PREFIX}${uid}`);
  } catch {
    return null;
  }
};

const saveStoredPhoto = (uid: string | undefined, dataUrl: string | null) => {
  if (!uid) return;
  try {
    if (dataUrl) {
      localStorage.setItem(`${PHOTO_STORAGE_PREFIX}${uid}`, dataUrl);
    } else {
      localStorage.removeItem(`${PHOTO_STORAGE_PREFIX}${uid}`);
    }
  } catch {
    // ignore storage quota errors
  }
};

interface PressIdCardProps {
  profile?: Partial<UserProfile> | null;
  roleOverride?: UserRole;
  mode?: 'compact' | 'full';
  beatLabel?: string;
  bloodGroup?: string;
  onExpand?: () => void;
  showControls?: boolean;
  className?: string;
}

export const PressIdCard: React.FC<PressIdCardProps> = ({
  profile,
  roleOverride,
  mode = 'full',
  beatLabel,
  bloodGroup = 'O +ve',
  onExpand,
  showControls = true,
  className = '',
}) => {
  const role: UserRole = roleOverride || profile?.role || 'reporter';
  const theme = ROLE_CARD_THEMES[role] || ROLE_CARD_THEMES.reporter;

  const [flipped, setFlipped] = useState(false);
  const [customPhoto, setCustomPhoto] = useState<string | null>(() =>
    getStoredPhoto(profile?.uid)
  );
  const [imgError, setImgError] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const displayName = profile?.name || theme.defaultName;
  const designation = profile?.designation || theme.defaultDesignation;
  const beat =
    beatLabel ||
    profile?.assignedDistrictId ||
    profile?.assignedStateId ||
    theme.defaultBeat;
  const idNumber = profile?.uid
    ? `${theme.codePrefix}-2026-${profile.uid.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase().padStart(3, '0')}`
    : theme.defaultIdNum;

  const photoSrc = !imgError
    ? customPhoto || profile?.photoURL || theme.defaultPortrait
    : theme.defaultPortrait;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPhoto(reader.result);
        setImgError(false);
        saveStoredPhoto(profile?.uid || `role_${role}`, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetPhoto = () => {
    setCustomPhoto(null);
    setImgError(false);
    saveStoredPhoto(profile?.uid || `role_${role}`, null);
  };

  const handlePrint = () => {
    window.print();
    setPrintNotice('प्रिंट / PDF डायलॉग खुल गया है — "Save as PDF" चुनें।');
    setTimeout(() => setPrintNotice(null), 4000);
  };

  /* ── COMPACT DASHBOARD PREVIEW CARD ── */
  if (mode === 'compact') {
    return (
      <div
        className={`relative rounded-2xl border ${theme.cardBorder} ${theme.bodyBg} overflow-hidden shadow-lg w-full max-w-full ${className}`}
      >
        <CardBackgroundPattern type={theme.patternType} light={theme.isLightCard} />
        <div className={`h-1.5 w-full ${theme.accentBar}`} />

        {/* Header Band */}
        <div className={`${theme.headerBg} px-4 py-3 flex items-center justify-between gap-2 min-w-0 relative`}>
          <VartenoraLogo variant="white" size="xs" showTagline={false} className="min-w-0" />
          <span
            className={`shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-[9px] font-black tracking-wider ${theme.badgeBg} ${theme.badgeText}`}
          >
            {theme.passLabelEn}
          </span>
        </div>

        <div className="relative p-4 space-y-3.5">
          {/* Portrait + Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <div className={`relative h-16 w-14 rounded-xl overflow-hidden shrink-0 ${theme.photoRing} bg-slate-800`}>
              <img
                src={photoSrc}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-[10px] font-bold tracking-wider ${theme.accentText} truncate`}>
                {theme.clearance}
              </p>
              <h4 className={`font-editorial font-bold text-sm ${theme.valueText} leading-snug truncate mt-0.5`}>
                {displayName}
              </h4>
              <p className={`text-[11px] ${theme.labelText} truncate`}>{designation}</p>
              <p className={`text-[10px] font-mono ${theme.accentText} mt-0.5`}>{idNumber}</p>
            </div>
          </div>

          {/* Compact Details Grid */}
          <div className={`rounded-xl border ${theme.panelBorder} ${theme.panelBg} px-3 py-2.5 space-y-1.5 text-[11px]`}>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.labelText}>क्षेत्र (Beat)</span>
              <strong className={`${theme.valueText} text-right truncate`}>{beat}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.labelText}>रक्त समूह</span>
              <strong className={`${theme.valueText} text-right tabular-nums`}>{bloodGroup}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.labelText}>वैधता</span>
              <strong className={`${theme.accentText} text-right`}>{theme.validTill}</strong>
            </div>
          </div>

          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className={`w-full rounded-xl py-2.5 px-3 text-xs font-bold transition-transform duration-150 hover:scale-[1.01] cursor-pointer flex items-center justify-center gap-1.5 ${
                theme.isLightCard
                  ? 'bg-[#14161B] text-white hover:bg-slate-800'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
              }`}
            >
              <span>पूरा प्रेस कार्ड देखें व प्रिंट करें</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ── FULL WORLD-CLASS INTERACTIVE PRESS ID CARD (FRONT / BACK) ── */
  return (
    <div className={`w-full max-w-[460px] mx-auto space-y-4 ${className}`}>
      <div
        id="reporter-press-card"
        className={`relative rounded-2xl border-2 ${theme.cardBorder} ${theme.bodyBg} shadow-2xl overflow-hidden transition-all duration-300`}
      >
        <CardBackgroundPattern type={theme.patternType} light={theme.isLightCard} />
        <div className={`h-2 w-full ${theme.accentBar}`} />

        {!flipped ? (
          /* ═══════════ FRONT FACE ═══════════ */
          <>
            {/* Network Masthead Header */}
            <div className={`${theme.headerBg} relative px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b ${theme.divider}`}>
              <VartenoraLogo variant="white" size="sm" showTagline={false} className="min-w-0" />
              <div className="text-left sm:text-right shrink-0">
                <span
                  className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-[9.5px] font-black tracking-[0.12em] uppercase ${theme.badgeBg} ${theme.badgeText}`}
                >
                  {theme.passLabelEn}
                </span>
                <p className="text-[9px] text-white/70 font-mono mt-0.5 tracking-wider">
                  {theme.tierTag}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="relative p-4 sm:p-5 space-y-4">
              {/* Role Pass Hindi Strip + Smart Chip */}
              <div className="flex items-center justify-between gap-3">
                <SmartChip grad={theme.chipGrad} />
                <div className="text-right min-w-0">
                  <p className={`text-[11px] font-bold tracking-wide ${theme.accentText} truncate`}>
                    {theme.passLabelHi}
                  </p>
                  <p className={`text-[10px] font-mono ${theme.labelText} tabular-nums`}>
                    {theme.clearance}
                  </p>
                </div>
              </div>

              {/* Portrait & Core Identity */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                <div className="relative shrink-0 group">
                  <div className={`h-32 w-28 rounded-xl overflow-hidden ${theme.photoRing} bg-slate-800`}>
                    <img
                      src={photoSrc}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <span
                    className={`mt-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold whitespace-nowrap ${
                      theme.isLightCard
                        ? 'bg-emerald-800 text-white'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                    सत्यापित सदस्य
                  </span>
                </div>

                <div className="flex-1 w-full min-w-0 space-y-2">
                  <div>
                    <p className={`text-[10px] uppercase tracking-wider ${theme.labelText}`}>
                      धारक का नाम (Holder)
                    </p>
                    <h3 className={`font-editorial text-xl font-bold leading-tight ${theme.valueText} break-words`}>
                      {displayName}
                    </h3>
                  </div>

                  <div>
                    <p className={`text-[10px] uppercase tracking-wider ${theme.labelText}`}>
                      पदनाम (Designation)
                    </p>
                    <p className={`text-xs font-bold ${theme.accentText}`}>{designation}</p>
                  </div>

                  <div className={`grid grid-cols-2 gap-2.5 rounded-xl border ${theme.panelBorder} ${theme.panelBg} p-2.5 text-left`}>
                    <div>
                      <p className={`text-[9px] uppercase ${theme.labelText}`}>कार्ड संख्या</p>
                      <p className={`font-mono text-[11px] font-bold ${theme.valueText} break-all tabular-nums`}>
                        {idNumber}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[9px] uppercase ${theme.labelText}`}>रक्त समूह</p>
                      <p className={`text-[11px] font-bold ${theme.valueText} tabular-nums`}>{bloodGroup}</p>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-current/10">
                      <p className={`text-[9px] uppercase ${theme.labelText}`}>कार्यक्षेत्र (Jurisdiction)</p>
                      <p className={`text-[11px] font-semibold ${theme.valueText}`}>{beat}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer: QR + Hologram Seal + Editor Signature */}
              <div className={`pt-3.5 border-t ${theme.divider} flex flex-wrap items-center justify-between gap-3`}>
                <div className="flex items-center gap-2.5">
                  <VerificationQr seed={`${idNumber}-${role}-${displayName}`} />
                  <HologramSeal stroke={theme.sealStroke} fill={theme.sealFill} />
                </div>

                <div className="text-right ml-auto">
                  <p className={`font-serif italic text-sm font-semibold ${theme.accentText}`}>
                    वार्तेनोरा संपादकीय
                  </p>
                  <p className={`text-[9.5px] ${theme.labelText}`}>{theme.signatureTitle}</p>
                  <p className={`text-[9.5px] font-semibold ${theme.valueText} tabular-nums mt-0.5`}>
                    वैधता: {theme.validTill}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ═══════════ BACK FACE ═══════════ */
          <>
            <div className={`${theme.headerBg} relative px-5 py-3 flex items-center justify-between border-b ${theme.divider}`}>
              <span className="text-[10px] font-bold tracking-[0.16em] text-white uppercase">
                OFFICIAL AUTHORISATION · अधिकृत प्रमाणपत्र
              </span>
              <span className="text-[10px] font-mono text-white/75">{idNumber}</span>
            </div>

            <div className="relative p-5 space-y-4">
              {/* Access Privileges */}
              <div className="space-y-2">
                <p className={`text-[10px] font-bold uppercase tracking-wider ${theme.accentText}`}>
                  अधिकृत प्रवेश एवं कार्य अधिकार (Clearance)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {theme.accessScope.map((scope) => (
                    <div
                      key={scope}
                      className={`rounded-lg border ${theme.panelBorder} ${theme.panelBg} px-2.5 py-2 text-[10.5px] font-medium ${theme.valueText} flex items-center gap-1.5`}
                    >
                      <CheckCircle2 className={`h-3 w-3 shrink-0 ${theme.accentText}`} />
                      <span className="truncate">{scope}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terms & Declaration */}
              <div className={`rounded-xl border ${theme.panelBorder} ${theme.panelBg} p-3 text-[10px] leading-relaxed ${theme.labelText} space-y-1`}>
                <p className={`font-bold ${theme.valueText}`}>महत्वपूर्ण सूचना (Official Notice):</p>
                <p>
                  यह पहचान पत्र वार्टेनोरा न्यूज़ एंड मीडिया नेटवर्क की संपत्ति है। इसका उपयोग केवल अधिकृत पत्रकारिता, कवरेज एवं प्रशासनिक सत्यापन हेतु किया जा सकता है। कार्ड खोने की स्थिति में तत्काल मुख्यालय को सूचित करें।
                </p>
                <p className="pt-1 font-mono text-[9.5px]">
                  Verify: desk@vartenora.news · HQ Helpline: +91-11-4000-2026
                </p>
              </div>

              {/* Barcode Strip */}
              <div className="bg-white rounded-lg px-4 py-2.5 flex flex-col items-center justify-center border border-slate-300">
                <div className="flex items-stretch justify-center gap-[2px] h-9 w-full max-w-[260px]" aria-hidden="true">
                  {Array.from({ length: 42 }).map((_, i) => (
                    <span
                      key={i}
                      className="bg-slate-900"
                      style={{
                        width: i % 5 === 0 ? '3px' : i % 3 === 0 ? '2px' : '1px',
                        opacity: i % 7 === 0 ? 0.35 : 1,
                      }}
                    />
                  ))}
                </div>
                <p className="font-mono text-[9px] tracking-[0.22em] text-slate-700 mt-1">
                  {idNumber.replace(/-/g, ' ')}
                </p>
              </div>

              <div className="flex items-center justify-between text-[9.5px]">
                <span className={theme.labelText}>पंजीकरण: RNI/IND-NEWS/2026</span>
                <span className={`font-bold ${theme.accentText}`}>{theme.clearanceHi}</span>
              </div>
            </div>
          </>
        )}

        <div className={`h-1 w-full ${theme.accentBar}`} />
      </div>

      {/* Interactive Card Controls */}
      {showControls && (
        <div className="no-print space-y-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
              <span>{flipped ? 'सामने का भाग देखें (Front)' : 'पिछला भाग देखें (Back)'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 cursor-pointer transition-colors"
            >
              {customPhoto ? <Camera className="h-3.5 w-3.5 text-sky-600" /> : <Upload className="h-3.5 w-3.5 text-sky-600" />}
              <span>{customPhoto ? 'फोटो बदलें' : 'अपनी फोटो लगाएं'}</span>
            </button>

            {customPhoto && (
              <button
                type="button"
                onClick={handleResetPhoto}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700 cursor-pointer transition-colors"
              >
                डिफ़ॉल्ट फोटो
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white cursor-pointer transition-colors shadow-sm"
            >
              <Printer className="h-3.5 w-3.5 text-amber-400" />
              <span>प्रिंट / PDF</span>
            </button>
          </div>

          {printNotice && (
            <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-center text-[11px] font-semibold text-emerald-900">
              {printNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/* ── GALLERY OF ALL 6 UNIQUE ROLE PRESS ID CARD DESIGNS ── */
export const PressCardDesignShowcase: React.FC<{ activeRole?: UserRole }> = ({ activeRole }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(activeRole || 'super_admin');

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>6 पृथक पद-वार प्रेस कार्ड डिज़ाइन</span>
        </p>
        <h3 className="font-editorial text-xl font-bold text-slate-900">
          प्रत्येक पैनल के लिए अलग प्रीमियम कार्ड थीम
        </h3>
      </div>

      {/* Role Selector Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {ROLE_ORDER.map((r) => {
          const t = ROLE_CARD_THEMES[r];
          const active = selectedRole === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedRole(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.passLabelEn}
            </button>
          );
        })}
      </div>

      <PressIdCard roleOverride={selectedRole} mode="full" />
    </div>
  );
};

/* ── MODAL WRAPPER FOR ANY DASHBOARD (USED BY RoleDashboardShell) ── */
export const PressIdCardModal: React.FC<{
  open: boolean;
  onClose: () => void;
  profile?: Partial<UserProfile> | null;
}> = ({ open, onClose, profile }) => {
  const [showAll, setShowAll] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Official Press ID Card"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#F6F4EF] border border-stone-300 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#12151B] text-white border-b border-amber-500/25">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
              Vartenora Press Credentials
            </p>
            <h3 className="font-editorial text-lg font-bold truncate">
              {showAll ? 'सभी 6 पैनल प्रेस कार्ड डिज़ाइन' : 'आपका आधिकारिक डिजिटल प्रेस कार्ड'}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-[11px] font-bold text-amber-200 cursor-pointer whitespace-nowrap"
            >
              {showAll ? 'मेरा कार्ड देखें' : 'सभी 6 डिज़ाइन देखें'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close press card modal"
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-8 max-h-[82vh] overflow-y-auto">
          {showAll ? (
            <PressCardDesignShowcase activeRole={profile?.role} />
          ) : (
            <PressIdCard profile={profile} mode="full" />
          )}
        </div>
      </div>
    </div>
  );
};
