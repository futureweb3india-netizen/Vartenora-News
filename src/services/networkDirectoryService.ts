import { UserRole } from '../types/user';
import { INDIA_GEOGRAPHY_DATA } from '../data/indiaGeography';

export type NetworkLevel =
  | 'national'
  | 'state'
  | 'division'
  | 'district'
  | 'block'
  | 'village';

export type AppointmentStatus = 'filled' | 'vacant';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface NetworkDirectoryEntry {
  id: string;
  level: NetworkLevel;
  postTitleHi: string;
  postTitleEn: string;
  roleKey: UserRole;
  state: string;
  division: string;
  district: string;
  block: string;
  village: string;
  status: AppointmentStatus;
  appointeeName?: string;
  appointeeIdCode?: string;
  appointeePhone?: string;
  appointeeEmail?: string;
  appointedAt?: string;
  approvedBy?: string;
  monthlyTarget?: string;
  requirement?: string;
  placementNote?: string;
  isDemo?: boolean;
}

export interface VacancyApplication {
  id: string;
  slotId?: string;
  level: NetworkLevel;
  postTitleHi: string;
  state: string;
  division: string;
  district: string;
  block: string;
  village: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string;
  experience: string;
  motivation: string;
  requirement?: string;
  routedToRole: UserRole;
  routedToLabelHi: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export const DIRECTORY_EVENT_NAME = 'vartenora_directory_updated';
const ENTRIES_STORAGE_KEY = 'vartenora_network_directory_v1';
const APPS_STORAGE_KEY = 'vartenora_vacancy_applications_v1';

export const NETWORK_LEVEL_META: Record<
  NetworkLevel,
  {
    order: number;
    labelHi: string;
    labelEn: string;
    postTitleHi: string;
    postTitleEn: string;
    roleKey: UserRole;
    prefix: string;
    approverRole: UserRole;
    approverLabelHi: string;
  }
> = {
  national: {
    order: 0,
    labelHi: 'राष्ट्रीय',
    labelEn: 'National',
    postTitleHi: 'राष्ट्रीय प्रमुख / सुपर एडमिन',
    postTitleEn: 'National Head',
    roleKey: 'super_admin',
    prefix: 'VN-NAT',
    approverRole: 'super_admin',
    approverLabelHi: 'सुपर एडमिन (मुख्यालय)',
  },
  state: {
    order: 1,
    labelHi: 'राज्य',
    labelEn: 'State',
    postTitleHi: 'राज्य प्रभारी (State Head)',
    postTitleEn: 'State Head',
    roleKey: 'admin',
    prefix: 'VN-ST',
    approverRole: 'super_admin',
    approverLabelHi: 'सुपर एडमिन (राष्ट्रीय प्रमुख)',
  },
  division: {
    order: 2,
    labelHi: 'संभाग / रीज़न',
    labelEn: 'Division / Region',
    postTitleHi: 'संभाग ब्यूरो प्रमुख',
    postTitleEn: 'Division Bureau Chief',
    roleKey: 'correspondent',
    prefix: 'VN-DV',
    approverRole: 'admin',
    approverLabelHi: 'राज्य प्रभारी / एडमिन',
  },
  district: {
    order: 3,
    labelHi: 'जिला',
    labelEn: 'District',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    prefix: 'VN-DT',
    approverRole: 'correspondent',
    approverLabelHi: 'संभाग ब्यूरो प्रमुख / संपादक',
  },
  block: {
    order: 4,
    labelHi: 'ब्लॉक / तहसील',
    labelEn: 'Block / Tehsil',
    postTitleHi: 'ब्लॉक समन्वयक',
    postTitleEn: 'Block Coordinator',
    roleKey: 'reporter',
    prefix: 'VN-BL',
    approverRole: 'correspondent',
    approverLabelHi: 'जिला प्रभारी (District Desk)',
  },
  village: {
    order: 5,
    labelHi: 'ग्राम / वार्ड',
    labelEn: 'Village / Ward',
    postTitleHi: 'ग्राम / वार्ड संवाददाता',
    postTitleEn: 'Village / Ward Contributor',
    roleKey: 'reporter',
    prefix: 'VN-VL',
    approverRole: 'reporter',
    approverLabelHi: 'ब्लॉक समन्वयक / जिला प्रभारी',
  },
};

export const NETWORK_LEVELS: NetworkLevel[] = [
  'national',
  'state',
  'division',
  'district',
  'block',
  'village',
];

/** Check whether an actor role has authority to approve an application at a given level */
export const canActorApproveLevel = (actorRole: UserRole | undefined, level: NetworkLevel): boolean => {
  if (!actorRole) return false;
  if (actorRole === 'super_admin') return true;
  if (actorRole === 'admin') return level !== 'national';
  if (actorRole === 'editor') return level === 'district' || level === 'block' || level === 'village';
  if (actorRole === 'correspondent') return level === 'district' || level === 'block' || level === 'village';
  if (actorRole === 'reporter') return level === 'village';
  return false;
};

const SEED_ENTRIES: NetworkDirectoryEntry[] = [
  {
    id: 'dir-nat-01',
    level: 'national',
    postTitleHi: 'राष्ट्रीय प्रमुख / सुपर व्यवस्थापक',
    postTitleEn: 'National Head',
    roleKey: 'super_admin',
    state: 'All India',
    division: 'National HQ',
    district: 'New Delhi',
    block: 'Central Delhi',
    village: 'Parliament Street',
    status: 'filled',
    appointeeName: 'विक्रम आदित्य सिंह',
    appointeeIdCode: 'VN-CMD-2026-001',
    appointeePhone: '+91 98100 00101',
    appointeeEmail: 'superadmin@vartenora.com',
    appointedAt: '2025-01-10',
    approvedBy: 'Board of Directors',
    isDemo: true,
  },
  // Madhya Pradesh
  {
    id: 'dir-mp-st',
    level: 'state',
    postTitleHi: 'राज्य प्रभारी (State Head)',
    postTitleEn: 'State Head',
    roleKey: 'admin',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Bhopal Urban',
    village: 'MP Nagar Zone-2',
    status: 'filled',
    appointeeName: 'अनन्या देशमुख',
    appointeeIdCode: 'VN-ST-MP-011',
    appointeePhone: '+91 98260 11223',
    appointeeEmail: 'mp.head@vartenora.com',
    appointedAt: '2025-03-04',
    approvedBy: 'विक्रम आदित्य सिंह',
    isDemo: true,
  },
  {
    id: 'dir-mp-dv-bpl',
    level: 'division',
    postTitleHi: 'संभाग ब्यूरो प्रमुख',
    postTitleEn: 'Division Bureau Chief',
    roleKey: 'correspondent',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Bhopal HQ',
    village: 'Arera Colony',
    status: 'filled',
    appointeeName: 'मीनाक्षी वर्मा',
    appointeeIdCode: 'VN-DV-BPL-021',
    appointeePhone: '+91 94250 33441',
    appointeeEmail: 'bhopal.bureau@vartenora.com',
    appointedAt: '2025-04-12',
    approvedBy: 'अनन्या देशमुख',
    isDemo: true,
  },
  {
    id: 'dir-mp-dt-bpl',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Huzur',
    village: 'Kolar Road',
    status: 'filled',
    appointeeName: 'राजेश कुमार शर्मा',
    appointeeIdCode: 'VN-DT-BPL-089',
    appointeePhone: '+91 98930 77881',
    appointeeEmail: 'reporter@vartenora.com',
    appointedAt: '2025-05-01',
    approvedBy: 'मीनाक्षी वर्मा',
    isDemo: true,
  },
  {
    id: 'dir-mp-bl-berasia',
    level: 'block',
    postTitleHi: 'ब्लॉक समन्वयक',
    postTitleEn: 'Block Coordinator',
    roleKey: 'reporter',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Berasia',
    village: 'Berasia Town',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-mp-vl-ratibad',
    level: 'village',
    postTitleHi: 'ग्राम / वार्ड संवाददाता',
    postTitleEn: 'Village / Ward Contributor',
    roleKey: 'reporter',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Phanda',
    village: 'Ratibad Gram',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-mp-dv-ind',
    level: 'division',
    postTitleHi: 'संभाग ब्यूरो प्रमुख',
    postTitleEn: 'Division Bureau Chief',
    roleKey: 'correspondent',
    state: 'Madhya Pradesh',
    division: 'Indore',
    district: 'Indore',
    block: 'Indore Urban',
    village: 'Vijay Nagar',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-mp-dt-ujj',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Madhya Pradesh',
    division: 'Ujjain',
    district: 'Ujjain',
    block: 'Ujjain HQ',
    village: 'Freeganj',
    status: 'filled',
    appointeeName: 'सौरभ जोशी',
    appointeeIdCode: 'VN-DT-UJJ-044',
    appointeePhone: '+91 97520 55412',
    appointeeEmail: 'ujjain.desk@vartenora.com',
    appointedAt: '2025-07-19',
    approvedBy: 'अनन्या देशमुख',
    isDemo: true,
  },
  // Uttar Pradesh
  {
    id: 'dir-up-st',
    level: 'state',
    postTitleHi: 'राज्य प्रभारी (State Head)',
    postTitleEn: 'State Head',
    roleKey: 'admin',
    state: 'Uttar Pradesh',
    division: 'Lucknow',
    district: 'Lucknow',
    block: 'Lucknow Urban',
    village: 'Hazratganj',
    status: 'filled',
    appointeeName: 'प्रशांत शुक्ला',
    appointeeIdCode: 'VN-ST-UP-009',
    appointeePhone: '+91 94150 66201',
    appointeeEmail: 'up.head@vartenora.com',
    appointedAt: '2025-02-15',
    approvedBy: 'विक्रम आदित्य सिंह',
    isDemo: true,
  },
  {
    id: 'dir-up-dt-vns',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Uttar Pradesh',
    division: 'Varanasi',
    district: 'Varanasi',
    block: 'Kashi Vidyapeeth',
    village: 'Sigra Ward',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-up-bl-mohanlalganj',
    level: 'block',
    postTitleHi: 'ब्लॉक समन्वयक',
    postTitleEn: 'Block Coordinator',
    roleKey: 'reporter',
    state: 'Uttar Pradesh',
    division: 'Lucknow',
    district: 'Lucknow',
    block: 'Mohanlalganj',
    village: 'Nigoha',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-up-dt-pryj',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Uttar Pradesh',
    division: 'Prayagraj',
    district: 'Prayagraj',
    block: 'Civil Lines',
    village: 'Civil Lines Ward-4',
    status: 'filled',
    appointeeName: 'डॉ. कविता मिश्रा',
    appointeeIdCode: 'VN-DT-PRYJ-032',
    appointeePhone: '+91 94500 90123',
    appointeeEmail: 'prayagraj@vartenora.com',
    appointedAt: '2025-06-21',
    approvedBy: 'प्रशांत शुक्ला',
    isDemo: true,
  },
  // Maharashtra
  {
    id: 'dir-mh-st',
    level: 'state',
    postTitleHi: 'राज्य प्रभारी (State Head)',
    postTitleEn: 'State Head',
    roleKey: 'admin',
    state: 'Maharashtra',
    division: 'Mumbai',
    district: 'Mumbai',
    block: 'Andheri',
    village: 'Andheri West',
    status: 'vacant',
    isDemo: true,
  },
  {
    id: 'dir-mh-dt-pun',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Maharashtra',
    division: 'Pune',
    district: 'Pune',
    block: 'Haveli',
    village: 'Shivajinagar',
    status: 'filled',
    appointeeName: 'रोहित कुलकर्णी',
    appointeeIdCode: 'VN-DT-PUN-058',
    appointeePhone: '+91 98220 33118',
    appointeeEmail: 'pune.desk@vartenora.com',
    appointedAt: '2025-08-05',
    approvedBy: 'विक्रम आदित्य सिंह',
    isDemo: true,
  },
  // Rajasthan
  {
    id: 'dir-rj-st',
    level: 'state',
    postTitleHi: 'राज्य प्रभारी (State Head)',
    postTitleEn: 'State Head',
    roleKey: 'admin',
    state: 'Rajasthan',
    division: 'Jaipur',
    district: 'Jaipur',
    block: 'Sanganer',
    village: 'Malviya Nagar',
    status: 'filled',
    appointeeName: 'महेश राठौड़',
    appointeeIdCode: 'VN-ST-RJ-017',
    appointeePhone: '+91 98290 44123',
    appointeeEmail: 'rj.head@vartenora.com',
    appointedAt: '2025-05-14',
    approvedBy: 'विक्रम आदित्य सिंह',
    isDemo: true,
  },
  {
    id: 'dir-rj-bl-amber',
    level: 'block',
    postTitleHi: 'ब्लॉक समन्वयक',
    postTitleEn: 'Block Coordinator',
    roleKey: 'reporter',
    state: 'Rajasthan',
    division: 'Jaipur',
    district: 'Jaipur',
    block: 'Amber',
    village: 'Kukas Gram',
    status: 'vacant',
    isDemo: true,
  },
  // Bihar
  {
    id: 'dir-br-dv-pat',
    level: 'division',
    postTitleHi: 'संभाग ब्यूरो प्रमुख',
    postTitleEn: 'Division Bureau Chief',
    roleKey: 'correspondent',
    state: 'Bihar',
    division: 'Patna',
    district: 'Patna',
    block: 'Patna Sadar',
    village: 'Boring Road',
    status: 'filled',
    appointeeName: 'अविनाश कुमार',
    appointeeIdCode: 'VN-DV-PAT-026',
    appointeePhone: '+91 99340 88210',
    appointeeEmail: 'patna.bureau@vartenora.com',
    appointedAt: '2025-09-02',
    approvedBy: 'विक्रम आदित्य सिंह',
    isDemo: true,
  },
  {
    id: 'dir-br-vl-danapur',
    level: 'village',
    postTitleHi: 'ग्राम / वार्ड संवाददाता',
    postTitleEn: 'Village / Ward Contributor',
    roleKey: 'reporter',
    state: 'Bihar',
    division: 'Patna',
    district: 'Patna',
    block: 'Danapur',
    village: 'Khagaul Ward-8',
    status: 'vacant',
    isDemo: true,
  },
  // Gujarat
  {
    id: 'dir-gj-dt-amd',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Gujarat',
    division: 'Ahmedabad',
    district: 'Ahmedabad',
    block: 'Navrangpura',
    village: 'CG Road Ward',
    status: 'vacant',
    isDemo: true,
  },
  // Chhattisgarh
  {
    id: 'dir-cg-dt-rpr',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    postTitleEn: 'District Incharge',
    roleKey: 'correspondent',
    state: 'Chhattisgarh',
    division: 'Raipur',
    district: 'Raipur',
    block: 'Arang',
    village: 'Mandir Hasaud',
    status: 'vacant',
    isDemo: true,
  },
];

const SEED_APPLICATIONS: VacancyApplication[] = [
  {
    id: 'app-seed-01',
    slotId: 'dir-mp-bl-berasia',
    level: 'block',
    postTitleHi: 'ब्लॉक समन्वयक',
    state: 'Madhya Pradesh',
    division: 'Bhopal',
    district: 'Bhopal',
    block: 'Berasia',
    village: 'Berasia Town',
    applicantName: 'दीपक तिवारी',
    applicantPhone: '+91 98270 61234',
    applicantEmail: 'deepak.tiwari@example.com',
    experience: '4 वर्ष स्थानीय पत्रकारिता एवं मोबाइल रिपोर्टिंग',
    motivation: 'बेरसिया ब्लॉक की जनसमस्याएँ, कृषि एवं शिक्षा रिपोर्टिंग नियमित रूप से कवर करना चाहता हूँ।',
    routedToRole: 'correspondent',
    routedToLabelHi: 'जिला प्रभारी (District Desk)',
    status: 'pending',
    submittedAt: '2026-12-26T09:30:00.000Z',
  },
  {
    id: 'app-seed-02',
    slotId: 'dir-up-dt-vns',
    level: 'district',
    postTitleHi: 'जिला प्रभारी / रिपोर्टर',
    state: 'Uttar Pradesh',
    division: 'Varanasi',
    district: 'Varanasi',
    block: 'Kashi Vidyapeeth',
    village: 'Sigra Ward',
    applicantName: 'नेहा सिंह',
    applicantPhone: '+91 94510 88421',
    applicantEmail: 'neha.vns@example.com',
    experience: '6 वर्ष डिजिटल न्यूज़ एवं वीडियो एंकरिंग',
    motivation: 'वाराणसी में सक्रिय रिपोर्टर टीम तैयार करके सत्यापित ग्राउंड कवरेज बढ़ाना चाहती हूँ।',
    routedToRole: 'correspondent',
    routedToLabelHi: 'संभाग ब्यूरो प्रमुख / संपादक',
    status: 'pending',
    submittedAt: '2026-12-27T11:15:00.000Z',
  },
];

const dispatchUpdate = () => {
  try {
    window.dispatchEvent(new Event(DIRECTORY_EVENT_NAME));
  } catch {
    // ignore SSR
  }
};

/**
 * Ensures all 28 States + 8 Union Territories (36 total) appear in the directory
 * without deleting or overwriting any existing user-created or filled entries.
 */
const ensureAllStatesCovered = (entries: NetworkDirectoryEntry[]): NetworkDirectoryEntry[] => {
  const existingStateKeys = new Set(
    entries.map((e) => e.state.trim().toLowerCase())
  );
  const additions: NetworkDirectoryEntry[] = [];
  for (const st of INDIA_GEOGRAPHY_DATA) {
    if (!existingStateKeys.has(st.stateEn.toLowerCase())) {
      const firstDiv = Object.keys(st.divisions)[0] || `${st.stateEn} HQ`;
      const firstDist = st.divisions[firstDiv]?.[0] || st.hqCity;
      additions.push({
        id: `dir-st-${st.code.toLowerCase()}`,
        level: 'state',
        postTitleHi: st.type === 'ut' ? 'केंद्र शासित प्रदेश प्रभारी' : 'राज्य प्रभारी (State Head)',
        postTitleEn: st.type === 'ut' ? 'UT Head' : 'State Head',
        roleKey: 'admin',
        state: st.stateEn,
        division: firstDiv,
        district: firstDist,
        block: `${st.hqCity} HQ`,
        village: 'State HQ Ward',
        status: 'vacant',
        requirement: st.type === 'ut'
          ? 'क्षेत्रीय संवाद नेटवर्क व स्थानीय रिपोर्टिंग अनुभव'
          : 'राज्य स्तरीय टीम समन्वय व डिजिटल न्यूज़ नेतृत्व अनुभव',
        isDemo: true,
      });
    }
  }
  return additions.length > 0 ? [...entries, ...additions] : entries;
};

export const getDirectoryEntries = (): NetworkDirectoryEntry[] => {
  try {
    const raw = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) {
      const complete = ensureAllStatesCovered([...SEED_ENTRIES]);
      localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(complete));
      return complete;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.level) {
      const merged = ensureAllStatesCovered(parsed);
      if (merged.length !== parsed.length) {
        localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    }
    const complete = ensureAllStatesCovered([...SEED_ENTRIES]);
    localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(complete));
    return complete;
  } catch {
    return ensureAllStatesCovered([...SEED_ENTRIES]);
  }
};

export const getVacancyApplications = (): VacancyApplication[] => {
  try {
    const raw = localStorage.getItem(APPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(SEED_APPLICATIONS));
      return [...SEED_APPLICATIONS];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [...SEED_APPLICATIONS];
  } catch {
    return [...SEED_APPLICATIONS];
  }
};

const saveEntries = (entries: NetworkDirectoryEntry[]) => {
  try {
    localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota errors
  }
  dispatchUpdate();
};

const saveApplications = (apps: VacancyApplication[]) => {
  try {
    localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(apps));
  } catch {
    // ignore quota errors
  }
  dispatchUpdate();
};

export const getDirectorySummary = (
  entries: NetworkDirectoryEntry[],
  apps: VacancyApplication[]
) => {
  const filled = entries.filter((e) => e.status === 'filled').length;
  const vacant = entries.filter((e) => e.status === 'vacant').length;
  const pendingApps = apps.filter((a) => a.status === 'pending').length;
  const statesSet = new Set(entries.filter((e) => e.state && e.state !== 'All India').map((e) => e.state));
  const districtsSet = new Set(entries.filter((e) => e.district && e.state !== 'All India').map((e) => `${e.state}::${e.district}`));
  const byLevel = NETWORK_LEVELS.map((level) => {
    const list = entries.filter((e) => e.level === level);
    return {
      level,
      labelHi: NETWORK_LEVEL_META[level].labelHi,
      total: list.length,
      filled: list.filter((e) => e.status === 'filled').length,
      vacant: list.filter((e) => e.status === 'vacant').length,
    };
  });
  return {
    total: entries.length,
    filled,
    vacant,
    pendingApps,
    coveredStates: statesSet.size,
    coveredDistricts: districtsSet.size,
    byLevel,
  };
};

export const addDirectorySlot = (input: {
  level: NetworkLevel;
  state: string;
  division: string;
  district: string;
  block: string;
  village: string;
  status: AppointmentStatus;
  appointeeName?: string;
  appointeePhone?: string;
  appointeeEmail?: string;
  approvedBy?: string;
  requirement?: string;
  placementNote?: string;
}): NetworkDirectoryEntry => {
  const meta = NETWORK_LEVEL_META[input.level];
  const entries = getDirectoryEntries();
  const codeSuffix = String(entries.length + 1).padStart(3, '0');
  const entry: NetworkDirectoryEntry = {
    id: `dir-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    level: input.level,
    postTitleHi: meta.postTitleHi,
    postTitleEn: meta.postTitleEn,
    roleKey: meta.roleKey,
    state: input.state.trim(),
    division: input.division.trim() || input.district.trim() || input.state.trim(),
    district: input.district.trim() || input.state.trim(),
    block: input.block.trim() || `${input.district.trim() || input.state.trim()} HQ`,
    village: input.village.trim() || 'Central Ward',
    status: input.status,
    appointeeName: input.status === 'filled' ? input.appointeeName?.trim() : undefined,
    appointeeIdCode:
      input.status === 'filled' ? `${meta.prefix}-2026-${codeSuffix}` : undefined,
    appointeePhone: input.status === 'filled' ? input.appointeePhone?.trim() : undefined,
    appointeeEmail: input.status === 'filled' ? input.appointeeEmail?.trim() : undefined,
    appointedAt: input.status === 'filled' ? new Date().toISOString().slice(0, 10) : undefined,
    approvedBy: input.status === 'filled' ? input.approvedBy || 'सुपर एडमिन' : undefined,
    requirement: input.requirement?.trim() || undefined,
    placementNote: input.placementNote?.trim() || undefined,
  };
  saveEntries([entry, ...entries]);
  return entry;
};

export const updateDirectorySlot = (
  slotId: string,
  patch: {
    level?: NetworkLevel;
    state?: string;
    division?: string;
    district?: string;
    block?: string;
    village?: string;
    status?: AppointmentStatus;
    appointeeName?: string;
    appointeeIdCode?: string;
    appointeePhone?: string;
    appointeeEmail?: string;
    approvedBy?: string;
    requirement?: string;
    placementNote?: string;
  }
): NetworkDirectoryEntry | null => {
  const entries = getDirectoryEntries();
  const idx = entries.findIndex((e) => e.id === slotId);
  if (idx < 0) return null;
  const current = entries[idx];
  const nextLevel = patch.level || current.level;
  const meta = NETWORK_LEVEL_META[nextLevel];
  const nextStatus = patch.status || current.status;
  const codeSuffix = String(idx + 1).padStart(3, '0');
  const updated: NetworkDirectoryEntry = {
    ...current,
    level: nextLevel,
    postTitleHi: meta.postTitleHi,
    postTitleEn: meta.postTitleEn,
    roleKey: meta.roleKey,
    state: patch.state !== undefined ? patch.state.trim() || current.state : current.state,
    division: patch.division !== undefined ? patch.division.trim() || current.division : current.division,
    district: patch.district !== undefined ? patch.district.trim() || current.district : current.district,
    block: patch.block !== undefined ? patch.block.trim() || current.block : current.block,
    village: patch.village !== undefined ? patch.village.trim() || current.village : current.village,
    status: nextStatus,
    appointeeName: nextStatus === 'filled' ? (patch.appointeeName ?? current.appointeeName)?.trim() : undefined,
    appointeeIdCode:
      nextStatus === 'filled'
        ? (patch.appointeeIdCode?.trim() || current.appointeeIdCode || `${meta.prefix}-2026-${codeSuffix}`)
        : undefined,
    appointeePhone: nextStatus === 'filled' ? (patch.appointeePhone ?? current.appointeePhone)?.trim() : undefined,
    appointeeEmail: nextStatus === 'filled' ? (patch.appointeeEmail ?? current.appointeeEmail)?.trim() : undefined,
    appointedAt: nextStatus === 'filled' ? current.appointedAt || new Date().toISOString().slice(0, 10) : undefined,
    approvedBy: nextStatus === 'filled' ? (patch.approvedBy || current.approvedBy || 'सुपर एडमिन') : undefined,
    requirement: patch.requirement !== undefined ? patch.requirement.trim() || undefined : current.requirement,
    placementNote: patch.placementNote !== undefined ? patch.placementNote.trim() || undefined : current.placementNote,
  };
  entries[idx] = updated;
  saveEntries(entries);
  return updated;
};

export const submitVacancyApplication = (input: {
  slotId?: string;
  level: NetworkLevel;
  state: string;
  division: string;
  district: string;
  block: string;
  village: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string;
  experience: string;
  motivation: string;
  requirement?: string;
}): VacancyApplication => {
  const meta = NETWORK_LEVEL_META[input.level];
  const apps = getVacancyApplications();
  const app: VacancyApplication = {
    id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    slotId: input.slotId,
    level: input.level,
    postTitleHi: meta.postTitleHi,
    state: input.state.trim(),
    division: input.division.trim() || input.district.trim() || input.state.trim(),
    district: input.district.trim() || input.state.trim(),
    block: input.block.trim() || `${input.district.trim() || input.state.trim()} HQ`,
    village: input.village.trim() || 'Central Ward',
    applicantName: input.applicantName.trim(),
    applicantPhone: input.applicantPhone.trim(),
    applicantEmail: input.applicantEmail.trim(),
    experience: input.experience.trim(),
    motivation: input.motivation.trim(),
    requirement: input.requirement?.trim() || undefined,
    routedToRole: meta.approverRole,
    routedToLabelHi: meta.approverLabelHi,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  saveApplications([app, ...apps]);
  return app;
};

export const approveVacancyApplication = (
  appId: string,
  approverName: string
): { app: VacancyApplication; entry: NetworkDirectoryEntry } | null => {
  const apps = getVacancyApplications();
  const target = apps.find((a) => a.id === appId);
  if (!target) return null;

  const meta = NETWORK_LEVEL_META[target.level];
  const entries = getDirectoryEntries();
  const codeSuffix = String(entries.length + 1).padStart(3, '0');
  const idCode = `${meta.prefix}-2026-${codeSuffix}`;
  const today = new Date().toISOString().slice(0, 10);

  let updatedEntry: NetworkDirectoryEntry;
  const existingIdx = target.slotId ? entries.findIndex((e) => e.id === target.slotId) : -1;

  if (existingIdx >= 0) {
    updatedEntry = {
      ...entries[existingIdx],
      status: 'filled',
      appointeeName: target.applicantName,
      appointeeIdCode: idCode,
      appointeePhone: target.applicantPhone,
      appointeeEmail: target.applicantEmail,
      appointedAt: today,
      approvedBy: approverName,
    };
    entries[existingIdx] = updatedEntry;
    saveEntries(entries);
  } else {
    updatedEntry = {
      id: `dir-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      level: target.level,
      postTitleHi: target.postTitleHi,
      postTitleEn: meta.postTitleEn,
      roleKey: meta.roleKey,
      state: target.state,
      division: target.division,
      district: target.district,
      block: target.block,
      village: target.village,
      status: 'filled',
      appointeeName: target.applicantName,
      appointeeIdCode: idCode,
      appointeePhone: target.applicantPhone,
      appointeeEmail: target.applicantEmail,
      appointedAt: today,
      approvedBy: approverName,
    };
    saveEntries([updatedEntry, ...entries]);
  }

  const nextApps = apps.map((a) =>
    a.id === appId
      ? {
          ...a,
          status: 'approved' as ApplicationStatus,
          reviewedBy: approverName,
          reviewedAt: new Date().toISOString(),
          reviewNote: `नियुक्ति स्वीकृत · ID: ${idCode}`,
        }
      : a
  );
  saveApplications(nextApps);

  return {
    app: nextApps.find((a) => a.id === appId)!,
    entry: updatedEntry,
  };
};

export const rejectVacancyApplication = (
  appId: string,
  approverName: string,
  reason: string
): VacancyApplication | null => {
  const apps = getVacancyApplications();
  const target = apps.find((a) => a.id === appId);
  if (!target) return null;
  const nextApps = apps.map((a) =>
    a.id === appId
      ? {
          ...a,
          status: 'rejected' as ApplicationStatus,
          reviewedBy: approverName,
          reviewedAt: new Date().toISOString(),
          reviewNote: reason.trim() || 'पात्रता मानक पूर्ण नहीं।',
        }
      : a
  );
  saveApplications(nextApps);
  return nextApps.find((a) => a.id === appId) || null;
};

export const vacateDirectorySlot = (slotId: string): NetworkDirectoryEntry | null => {
  const entries = getDirectoryEntries();
  const idx = entries.findIndex((e) => e.id === slotId);
  if (idx < 0) return null;
  const updated: NetworkDirectoryEntry = {
    ...entries[idx],
    status: 'vacant',
    appointeeName: undefined,
    appointeeIdCode: undefined,
    appointeePhone: undefined,
    appointeeEmail: undefined,
    appointedAt: undefined,
    approvedBy: undefined,
  };
  entries[idx] = updated;
  saveEntries(entries);
  return updated;
};

export const exportDirectoryCsv = (entries: NetworkDirectoryEntry[]) => {
  const header = [
    'Level',
    'Post',
    'State',
    'Division',
    'District',
    'Block',
    'Gram_Panchayat_Ward',
    'Status',
    'Requirement',
    'Placement_Note',
    'Appointee_Name',
    'ID_Code',
    'Phone',
    'Email',
    'Appointed_At',
    'Approved_By',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = entries.map((e) =>
    [
      e.level,
      e.postTitleHi,
      e.state,
      e.division,
      e.district,
      e.block,
      e.village,
      e.status,
      e.requirement || '',
      e.placementNote || '',
      e.appointeeName || '',
      e.appointeeIdCode || '',
      e.appointeePhone || '',
      e.appointeeEmail || '',
      e.appointedAt || '',
      e.approvedBy || '',
    ]
      .map(esc)
      .join(',')
  );
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vartenora_network_directory_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
