import { Timestamp } from 'firebase/firestore';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'editor'
  | 'correspondent'
  | 'reporter'
  | 'user';

export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  assignedCountryId?: string | null;
  assignedStateId?: string | null;
  assignedDistrictId?: string | null;
  assignedTalukaId?: string | null;
  assignedCategories?: string[];
  bio?: string | null;
  designation?: string | null;
  lastLoginAt?: Timestamp | string | number | null;
  createdAt: Timestamp | string | number;
  updatedAt: Timestamp | string | number;
}

export interface CreateUserProfileInput {
  uid: string;
  name?: string | null;
  email: string;
  photoURL?: string | null;
  phone?: string | null;
  emailVerified?: boolean;
  role?: UserRole;
  status?: UserStatus;
  assignedCountryId?: string | null;
  assignedStateId?: string | null;
  assignedDistrictId?: string | null;
  assignedTalukaId?: string | null;
  assignedCategories?: string[];
  bio?: string | null;
  designation?: string | null;
}

export interface UpdateUserProfileInput {
  name?: string;
  photoURL?: string | null;
  phone?: string | null;
  emailVerified?: boolean;
  assignedCountryId?: string | null;
  assignedStateId?: string | null;
  assignedDistrictId?: string | null;
  assignedTalukaId?: string | null;
  assignedCategories?: string[];
  bio?: string | null;
  designation?: string | null;
  lastLoginAt?: Timestamp | string | number | null;
}

// User-friendly role and status mappings (Hindi & English)
export const ROLE_LABELS: Record<UserRole, { hi: string; en: string }> = {
  super_admin: { hi: 'सुपर व्यवस्थापक', en: 'Super Admin' },
  admin: { hi: 'व्यवस्थापक', en: 'Admin' },
  editor: { hi: 'संपादक', en: 'Editor' },
  correspondent: { hi: 'विशेष संवाददाता', en: 'Correspondent' },
  reporter: { hi: 'संवाददाता', en: 'Reporter' },
  user: { hi: 'पाठक', en: 'Reader' },
};

export const STATUS_LABELS: Record<UserStatus, { hi: string; en: string }> = {
  active: { hi: 'सक्रिय', en: 'Active' },
  inactive: { hi: 'निष्क्रिय', en: 'Inactive' },
  suspended: { hi: 'निलंबित', en: 'Suspended' },
};

export interface RoleSpecification {
  key: UserRole;
  titleHi: string;
  titleEn: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  descriptionHi: string;
  descriptionEn: string;
  dashboardRoute: string;
  dashboardName: string;
  hierarchyLevel: number;
  specialRights: {
    title: string;
    description: string;
    isExclusive?: boolean;
  }[];
}

export const ROLE_SPECIFICATIONS: Record<UserRole, RoleSpecification> = {
  super_admin: {
    key: 'super_admin',
    titleHi: 'सुपर व्यवस्थापक',
    titleEn: 'Super Admin',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-200',
    descriptionHi: 'वार्तेनोरा नेटवर्क का सर्वोच्च प्रशासनिक व तकनीकी नियंत्रक पद।',
    descriptionEn: 'Supreme authority with universal system, role, and editorial override clearance.',
    dashboardRoute: 'super-admin',
    dashboardName: 'सुपर एडमिन कमांड सेंटर',
    hierarchyLevel: 100,
    specialRights: [
      {
        title: 'उपयोगकर्ता पद व अधिकार आवंटन (Role Assignment)',
        description: 'किसी भी सदस्य को एडमिन, एडिटर, संवाददाता या रिपोर्टर पद आवंटित अथवा निरस्त करना।',
        isExclusive: true,
      },
      {
        title: 'आपातकालीन ब्रेकिंग अलर्ट ब्रॉडकास्ट (Emergency Broadcast)',
        description: 'संपूर्ण पोर्टल व ऐप्स पर तुरंत शीर्ष आपातकालीन स्क्रॉलर जारी करना।',
        isExclusive: true,
      },
      {
        title: 'सिस्टम कॉन्फ़िगरेशन व सुरक्षा ऑडिट (System & Security Logs)',
        description: 'API, सुरक्षा नियम, प्रमाणीकरण एवं डेटाबेस का पूर्ण नियंत्रण।',
        isExclusive: true,
      },
      {
        title: 'सार्वभौमिक संपादकीय अधिभार (Universal Editorial Override)',
        description: 'किसी भी समय किसी भी लेख को बिना पूर्व सूचना के प्रकाशित, संशोधित या पूर्णतः डिलीट करना।',
        isExclusive: true,
      },
    ],
  },
  admin: {
    key: 'admin',
    titleHi: 'व्यवस्थापक / एडमिन',
    titleEn: 'Admin',
    badgeBg: 'bg-red-50',
    badgeText: 'text-red-700',
    badgeBorder: 'border-red-200',
    descriptionHi: 'न्यूजरूम, पोर्टल श्रेणियां, प्रादेशिक नेटवर्क एवं मुद्रीकरण प्रबंधक।',
    descriptionEn: 'Portal newsroom administrator, content publisher, category and ads manager.',
    dashboardRoute: 'admin',
    dashboardName: 'व्यवस्थापक न्यूजरूम कंसोल',
    hierarchyLevel: 80,
    specialRights: [
      {
        title: 'सीधा समाचार प्रकाशन (Direct Publishing)',
        description: 'बिना संपादकीय कतार के सीधे होमपेज व लीड सेक्शन में समाचार व ब्रेकिंग न्यूज प्रकाशित करना।',
      },
      {
        title: 'श्रेणी व भौगोलिक क्षेत्र प्रबंधन (Category & Locations)',
        description: 'राज्य, जिला, तहसील और समाचार श्रेणियों का विन्यास एवं प्राथमिकताओं का निर्धारण।',
      },
      {
        title: 'Google AdSense एवं मुद्रीकरण नियंत्रण (Ads & Monetization)',
        description: 'वेबसाइट पर विज्ञापन स्लॉट्स, ads.txt एवं प्रायोजित सामग्री का प्रबंधन।',
      },
      {
        title: 'पाठक रिपोर्ट व सुधार समीक्षा (Reported Corrections Desk)',
        description: 'पाठकों द्वारा रिपोर्ट की गई विसंगतियों और तथ्य सुधारों की समीक्षा व समाधान।',
      },
    ],
  },
  editor: {
    key: 'editor',
    titleHi: 'मुख्य संपादक / एडिटर',
    titleEn: 'Editor',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    badgeBorder: 'border-purple-200',
    descriptionHi: 'समाचार सत्यता जांच, गुणवत्ता नियंत्रण, अनुमोदन एवं संपादकीय डेस्क प्रमुख।',
    descriptionEn: 'Editorial lead responsible for story approvals, revisions, fact-checking and reporter beats.',
    dashboardRoute: 'editorial-dashboard',
    dashboardName: 'संपादकीय समीक्षा एवं डेस्क',
    hierarchyLevel: 60,
    specialRights: [
      {
        title: 'समाचार अनुमोदन व प्रकाशन स्वीकृति (Story Approval)',
        description: 'संवाददाताओं और रिपोर्टरों द्वारा भेजी गई खबरों को स्वीकृत कर लाइव करना।',
      },
      {
        title: 'संशोधन एवं फीडबैक प्रेषण (Revision Dispatch)',
        description: 'अधूरी या अपुष्ट खबरों को सुधार हेतु रिपोर्टर को वापस भेजना।',
      },
      {
        title: 'सत्यता परीक्षण डेस्क (Fact-Check & Credibility Rating)',
        description: 'दावों की सत्यता जांचना और सत्य/भ्रामक/फेक रेटिंग टैग जोड़ना।',
      },
      {
        title: 'रिपोर्टर कार्य आवंटन (Reporter Assignment Dispatch)',
        description: 'विशेष घटनाओं की कवरेज हेतु संवाददाताओं को असाइनमेंट जारी करना।',
      },
    ],
  },
  correspondent: {
    key: 'correspondent',
    titleHi: 'विशेष संवाददाता',
    titleEn: 'Correspondent',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700',
    badgeBorder: 'border-blue-200',
    descriptionHi: 'राज्य एवं राष्ट्रीय स्तर पर वरिष्ठ जांच पत्रकारिता व ब्यूरो प्रमुख।',
    descriptionEn: 'Senior bureau journalist covering state/national beats and investigative stories.',
    dashboardRoute: 'correspondent-dashboard',
    dashboardName: 'संवाददाता डेस्क (Bureau)',
    hierarchyLevel: 40,
    specialRights: [
      {
        title: 'प्राथमिकता समाचार सबमिशन (Priority Beat Submission)',
        description: 'विशेष एवं खोजी खबरों को उच्च प्राथमिकता के साथ संपादकीय डेस्क को भेजना।',
      },
      {
        title: 'मल्टीमीडिया ग्राउंड रिपोर्ट (HD Media & Video Upload)',
        description: 'ग्राउंड वीडियो बाइट्स, ऑडियो रिपोर्ट्स एवं उच्च गुणवत्ता चित्र संलग्न करना।',
      },
      {
        title: 'असाइनमेंट ट्रैकिंग व सीधे संपर्क (Direct Assignment Access)',
        description: 'संपादक द्वारा सौंपे गए विशिष्ट अनुसंधानात्मक विषयों पर कवरेज करना।',
      },
      {
        title: 'आधिकारिक प्रेस बायलाइन (Official Press Byline)',
        description: 'सत्यापित विशेष संवाददाता बैज के साथ प्रकाशित खबरों में नाम प्रदर्शन।',
      },
    ],
  },
  reporter: {
    key: 'reporter',
    titleHi: 'संवाददाता / रिपोर्टर',
    titleEn: 'Reporter',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    badgeBorder: 'border-sky-200',
    descriptionHi: 'जिला एवं तहसील स्तर पर स्थानीय घटनाओं की त्वरित ग्राउंड रिपोर्टिंग।',
    descriptionEn: 'Field journalist covering local district beats, breaking alerts, and community reports.',
    dashboardRoute: 'reporter-dashboard',
    dashboardName: 'रिपोर्टर फील्ड डेस्क',
    hierarchyLevel: 30,
    specialRights: [
      {
        title: 'ग्राउंड स्टोरी सबमिशन (Field Story Dispatch)',
        description: 'जिला व तहसील से स्थानीय घटनाओं का त्वरित विवरण डेस्क को भेजना।',
      },
      {
        title: 'त्वरित ब्रेकिंग अलर्ट (Instant Breaking Alert)',
        description: 'ताज़ा घटनाओं की प्रारंभिक सूचना सीधे संपादकीय टीम तक पहुँचाना।',
      },
      {
        title: 'सबमिशन स्थिति ट्रैकिंग (Live Submission Status)',
        description: 'लंबित, समीक्षारत, स्वीकृत अथवा अस्वीकृत खबरों का लाइव स्टेटस देखना।',
      },
      {
        title: 'संवाददाता डिजिटल पहचान पत्र (Press ID Card)',
        description: 'वार्तेनोरा अधिकृत फील्ड रिपोर्टर डिजिटल कार्ड व बैज।',
      },
    ],
  },
  user: {
    key: 'user',
    titleHi: 'पाठक / नागरिक',
    titleEn: 'Reader',
    badgeBg: 'bg-slate-50',
    badgeText: 'text-slate-700',
    badgeBorder: 'border-slate-200',
    descriptionHi: 'वार्तेनोरा का सामान्य पाठक व पंजीकृत नागरिक।',
    descriptionEn: 'Registered reader with access to personalized bookmarks, comments, and citizen tips.',
    dashboardRoute: 'user-dashboard',
    dashboardName: 'पाठक डैशबोर्ड',
    hierarchyLevel: 10,
    specialRights: [
      {
        title: 'समाचार वाचन व बुकमार्क (Reading & Bookmarks)',
        description: 'पसंदीदा समाचारों को सहेजना और पढ़ने का इतिहास देखना।',
      },
      {
        title: 'सत्यापित टिप्पणी (Verified Comments)',
        description: 'समाचारों पर मर्यादित विचार व प्रतिक्रिया व्यक्त करना।',
      },
      {
        title: 'नागरिक समाचार टिप (Public News Tip)',
        description: 'अपने क्षेत्र की जनसमस्याएं एवं खबरें न्यूजरूम को भेजना।',
      },
    ],
  },
};
