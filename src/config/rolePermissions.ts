import { UserRole } from '../types/user';

export interface RoleRightItem {
  id: string;
  labelHi: string;
  labelEn: string;
  detail: string;
  exclusive?: boolean;
}

export interface RolePanelTheme {
  accentText: string;
  accentBg: string;
  accentSoftBg: string;
  accentBorder: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  headerRule: string;
  avatarBg: string;
}

export interface RolePanelConfig {
  role: UserRole;
  level: number;
  levelCode: string;
  panelTitleHi: string;
  panelTitleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  dashboardRoute: string;
  theme: RolePanelTheme;
  allowedRights: RoleRightItem[];
  restrictedRights: RoleRightItem[];
}

export const ROLE_PANEL_CONFIGS: Record<UserRole, RolePanelConfig> = {
  user: {
    role: 'user',
    level: 10,
    levelCode: 'Level 10',
    panelTitleHi: 'पाठक पैनल',
    panelTitleEn: 'Reader Workspace',
    subtitleHi: 'व्यक्तिगत पठन, बुकमार्क, नागरिक टिप्स और प्राथमिकताएं',
    subtitleEn: 'Personalized reading, bookmarks, citizen tips, and alerts',
    dashboardRoute: 'user-dashboard',
    theme: {
      accentText: 'text-emerald-700',
      accentBg: 'bg-emerald-700',
      accentSoftBg: 'bg-emerald-50',
      accentBorder: 'border-emerald-200',
      sidebarActiveBg: 'bg-emerald-50',
      sidebarActiveText: 'text-emerald-900',
      headerRule: 'border-emerald-600',
      avatarBg: 'bg-emerald-800',
    },
    allowedRights: [
      { id: 'read-bookmark', labelHi: 'बुकमार्क और संग्रह', labelEn: 'Bookmarks & Library', detail: 'समाचार सहेजना, खोजना और पठन इतिहास प्रबंधित करना।' },
      { id: 'topics-alerts', labelHi: 'विषय और अलर्ट नियंत्रण', labelEn: 'Topics & Alerts', detail: 'पसंदीदा श्रेणियां, ई-पेपर और जिला अलर्ट चुनना।' },
      { id: 'citizen-tip', labelHi: 'नागरिक समाचार टिप', labelEn: 'Citizen News Tips', detail: 'अपने क्षेत्र की जनसमस्या या खबर न्यूजरूम को भेजना।' },
      { id: 'public-boards', labelHi: 'सार्वजनिक लीडरबोर्ड व पुरस्कार', labelEn: 'Public Rankings', detail: 'सत्यापित लीडरबोर्ड और मासिक विजेताओं की सूची देखना।' },
    ],
    restrictedRights: [
      { id: 'no-publish', labelHi: 'समाचार सबमिशन / प्रकाशन', labelEn: 'Story Dispatch & Publish', detail: 'रिपोर्टर, संपादक या व्यवस्थापक पद हेतु आरक्षित।' },
      { id: 'no-review', labelHi: 'फैक्ट-चेक एवं अनुमोदन', labelEn: 'Editorial Review', detail: 'केवल मुख्य संपादक व व्यवस्थापक को अनुमति।' },
      { id: 'no-trust', labelHi: 'ट्रस्ट स्कोर प्रबंधन', labelEn: 'Trust Score Review', detail: 'केवल अधिकृत संपादकीय समीक्षक देख सकते हैं।' },
      { id: 'no-admin', labelHi: 'सिस्टम और भूमिका नियंत्रण', labelEn: 'Admin & Role Controls', detail: 'एडमिन व सुपर व्यवस्थापक के लिए प्रतिबंधित।' },
    ],
  },
  reporter: {
    role: 'reporter',
    level: 30,
    levelCode: 'Level 30',
    panelTitleHi: 'फील्ड रिपोर्टर डेस्क',
    panelTitleEn: 'Field Reporter Desk',
    subtitleHi: 'ग्राउंड रिपोर्टिंग, डिजिटल प्रेस आईडी और व्यक्तिगत प्रदर्शन',
    subtitleEn: 'Ground reporting, digital press credentials, and personal standings',
    dashboardRoute: 'reporter-dashboard',
    theme: {
      accentText: 'text-sky-700',
      accentBg: 'bg-sky-700',
      accentSoftBg: 'bg-sky-50',
      accentBorder: 'border-sky-200',
      sidebarActiveBg: 'bg-sky-50',
      sidebarActiveText: 'text-sky-900',
      headerRule: 'border-sky-600',
      avatarBg: 'bg-sky-800',
    },
    allowedRights: [
      { id: 'field-dispatch', labelHi: 'ग्राउंड खबर भेजना', labelEn: 'Field Story Dispatch', detail: 'जिला व तहसील की रिपोर्ट प्रत्यक्षदर्शी बयानों सहित डेस्क को भेजना।' },
      { id: 'press-id', labelHi: 'डिजिटल प्रेस आईडी कार्ड', labelEn: 'Digital Press ID', detail: 'अधिकृत पहचान पत्र देखना व प्रिंट करना।' },
      { id: 'own-performance', labelHi: 'स्वयं का प्रदर्शन व ट्रस्ट स्कोर', labelEn: 'My Points & Trust', detail: 'केवल अपने अंक, रैंक, सुझाव व अपील स्थिति देखना।' },
      { id: 'safety-desk', labelHi: 'सुरक्षा एवं हेल्पलाइन', labelEn: 'Field Safety Helpline', detail: 'आपातकालीन न्यूजरूम व विधिक सहायता संपर्क।' },
    ],
    restrictedRights: [
      { id: 'no-self-approve', labelHi: 'स्वयं की खबर स्वीकृत करना', labelEn: 'Self-Approval Blocked', detail: 'बिना संपादकीय अनुमोदन कोई खबर लाइव या अंक-पात्र नहीं होती।' },
      { id: 'no-trust-edit', labelHi: 'ट्रस्ट स्कोर में बदलाव', labelEn: 'Trust Score Modification', detail: 'कोई रिपोर्टर अपना या अन्य का ट्रस्ट स्कोर नहीं बदल सकता।' },
      { id: 'no-franchise', labelHi: 'ब्यूरो / टीम एनालिटिक्स', labelEn: 'Bureau Oversight', detail: 'विशेष संवाददाता या फ्रेंचाइज़ी प्रमुख तक सीमित।' },
      { id: 'no-roles', labelHi: 'उपयोगकर्ता भूमिका प्रबंधन', labelEn: 'Role Assignment', detail: 'सुपर एडमिन का विशिष्ट अधिकार।' },
    ],
  },
  correspondent: {
    role: 'correspondent',
    level: 40,
    levelCode: 'Level 40',
    panelTitleHi: 'विशेष संवाददाता ब्यूरो',
    panelTitleEn: 'Correspondent Bureau',
    subtitleHi: 'प्राथमिकता बीट, खोजी रिपोर्टिंग और फ्रेंचाइज़ी संचालन',
    subtitleEn: 'Priority investigative beats, bureau dispatches, and franchise metrics',
    dashboardRoute: 'correspondent-dashboard',
    theme: {
      accentText: 'text-indigo-700',
      accentBg: 'bg-indigo-700',
      accentSoftBg: 'bg-indigo-50',
      accentBorder: 'border-indigo-200',
      sidebarActiveBg: 'bg-indigo-50',
      sidebarActiveText: 'text-indigo-900',
      headerRule: 'border-indigo-600',
      avatarBg: 'bg-indigo-800',
    },
    allowedRights: [
      { id: 'priority-dispatch', labelHi: 'प्राथमिकता समाचार सबमिशन', labelEn: 'Priority Beat Filing', detail: 'खोजी और राज्य/राष्ट्रीय बीट रिपोर्ट उच्च प्राथमिकता से भेजना।' },
      { id: 'bureau-overview', labelHi: 'ब्यूरो एवं फ्रेंचाइज़ी डैशबोर्ड', labelEn: 'Franchise & Team Board', detail: 'सक्रिय टीम सदस्य, विज्ञापन राजस्व और मासिक लक्ष्य देखना।' },
      { id: 'team-trust-agg', labelHi: 'सामूहिक ट्रस्ट संकेतक', labelEn: 'Aggregate Trust Health', detail: 'केवल समग्र टीम स्वास्थ्य (बिना गोपनीय नोट्स)।' },
      { id: 'official-byline', labelHi: 'वरिष्ठ प्रेस बायलाइन', labelEn: 'Verified Bureau Byline', detail: 'अधिकृत संवाददाता पहचान के साथ प्रकाशन।' },
    ],
    restrictedRights: [
      { id: 'no-reduce-trust', labelHi: 'रिपोर्टर का ट्रस्ट स्कोर घटाना', labelEn: 'Cannot Reduce Trust Score', detail: 'फ्रेंचाइज़ी या संवाददाता किसी का ट्रस्ट स्कोर नहीं घटा सकते।' },
      { id: 'no-confidential-notes', labelHi: 'गोपनीय अनुशासनात्मक रिकॉर्ड', labelEn: 'Confidential Records Locked', detail: 'केवल अधिकृत संपादकीय समीक्षकों को पहुँच।' },
      { id: 'no-final-publish', labelHi: 'सीधा होमपेज प्रकाशन', labelEn: 'Direct Publishing Blocked', detail: 'प्रकाशन हेतु संपादकीय या व्यवस्थापक अनुमोदन अनिवार्य।' },
      { id: 'no-system-ads', labelHi: 'विज्ञापन स्लॉट व सिस्टम सेटिंग्स', labelEn: 'Platform Ads & Roles', detail: 'एडमिन व सुपर एडमिन तक सीमित।' },
    ],
  },
  editor: {
    role: 'editor',
    level: 60,
    levelCode: 'Level 60',
    panelTitleHi: 'मुख्य संपादकीय डेस्क',
    panelTitleEn: 'Editorial Command Desk',
    subtitleHi: 'समाचार स्वीकृति, तथ्य-जांच, असाइनमेंट और ट्रस्ट समीक्षा',
    subtitleEn: 'Story approval queue, fact-checking, assignments, and trust review',
    dashboardRoute: 'editorial-dashboard',
    theme: {
      accentText: 'text-purple-700',
      accentBg: 'bg-purple-700',
      accentSoftBg: 'bg-purple-50',
      accentBorder: 'border-purple-200',
      sidebarActiveBg: 'bg-purple-50',
      sidebarActiveText: 'text-purple-900',
      headerRule: 'border-purple-600',
      avatarBg: 'bg-purple-800',
    },
    allowedRights: [
      { id: 'story-approval', labelHi: 'समाचार अनुमोदन व प्रकाशन', labelEn: 'Approve & Publish Stories', detail: 'रिपोर्टर व संवाददाताओं की खबरों को जांचकर लाइव करना।' },
      { id: 'revision-dispatch', labelHi: 'संशोधन निर्देश भेजना', labelEn: 'Request Revisions', detail: 'अपुष्ट ड्राफ्ट को टिप्पणी सहित वापस लौटाना।' },
      { id: 'fact-check-rating', labelHi: 'तथ्य-जांच रेटिंग', labelEn: 'Fact-Check Verification', detail: 'सत्य / भ्रामक / फर्जी दावे सत्यापित कर टैग करना।' },
      { id: 'assignment-dispatch', labelHi: 'रिपोर्टर असाइनमेंट आवंटन', labelEn: 'Assign Coverage Tasks', detail: 'फील्ड टीम को विशेष बीट कार्य सौंपना।' },
      { id: 'trust-review', labelHi: 'ट्रस्ट स्कोर समीक्षा डेस्क', labelEn: 'Authorized Trust Review', detail: 'साक्ष्य आधारित शिकायत जांच और अपील निस्तारण।' },
    ],
    restrictedRights: [
      { id: 'no-self-trust', labelHi: 'स्वयं का ट्रस्ट मूल्यांकन', labelEn: 'No Self-Evaluation', detail: 'समीक्षक अपना स्वयं का मूल्यांकन नहीं कर सकते।' },
      { id: 'no-monetization', labelHi: 'AdSense व भुगतान नियंत्रण', labelEn: 'Ads & Revenue Config', detail: 'केवल व्यवस्थापक व सुपर एडमिन हेतु आरक्षित।' },
      { id: 'no-role-assign', labelHi: 'उपयोगकर्ता पद आवंटन', labelEn: 'Role Assignment Locked', detail: 'केवल सुपर व्यवस्थापक ही पद बदल सकते हैं।' },
      { id: 'no-emergency', labelHi: 'आपातकालीन सिस्टम ब्रॉडकास्ट', labelEn: 'Emergency Override Locked', detail: 'केवल सुपर व्यवस्थापक का विशेषाधिकार।' },
    ],
  },
  admin: {
    role: 'admin',
    level: 80,
    levelCode: 'Level 80',
    panelTitleHi: 'व्यवस्थापक न्यूजरूम कंसोल',
    panelTitleEn: 'Newsroom Admin Console',
    subtitleHi: 'सीधा प्रकाशन, राष्ट्रीय एनालिटिक्स, नियम, पुरस्कार और विज्ञापन',
    subtitleEn: 'Direct publishing, national analytics, point rules, rewards, and ads',
    dashboardRoute: 'admin',
    theme: {
      accentText: 'text-red-700',
      accentBg: 'bg-red-700',
      accentSoftBg: 'bg-red-50',
      accentBorder: 'border-red-200',
      sidebarActiveBg: 'bg-red-50',
      sidebarActiveText: 'text-red-900',
      headerRule: 'border-red-600',
      avatarBg: 'bg-red-800',
    },
    allowedRights: [
      { id: 'direct-publish', labelHi: 'सीधा समाचार प्रकाशन', labelEn: 'Direct Publishing', detail: 'होमपेज लीड व ब्रेकिंग समाचार सीधे प्रकाशित करना।' },
      { id: 'national-analytics', labelHi: 'राष्ट्रीय प्रदर्शन एनालिटिक्स', labelEn: 'National Analytics', detail: 'राज्य, जिला, फ्रेंचाइज़ी और रिपोर्टर तुलना।' },
      { id: 'points-config', labelHi: 'पॉइंट्स नियम कॉन्फ़िगरेशन', labelEn: 'Scoring Rules Engine', detail: 'दैनिक/मासिक सीमा और गतिविधि अंक निर्धारित करना।' },
      { id: 'rewards-manage', labelHi: 'मासिक पुरस्कार प्रबंधन', labelEn: 'Rewards Management', detail: 'बजट, पात्रता नियम व अनुमोदन कार्यप्रवाह।' },
      { id: 'ads-locations', labelHi: 'श्रेणियां, क्षेत्र एवं विज्ञापन', labelEn: 'Categories, Geo & Ads', detail: '36 राज्य/UT, मीडिया लाइब्रेरी और AdSense स्लॉट।' },
    ],
    restrictedRights: [
      { id: 'no-super-admin-edit', labelHi: 'सुपर एडमिन खाता बदलना', labelEn: 'Super Admin Protected', detail: 'एडमिन किसी सुपर एडमिन को बदल या निलंबित नहीं कर सकता।' },
      { id: 'no-emergency-lock', labelHi: 'वैश्विक आपातकालीन ब्रॉडकास्ट', labelEn: 'Emergency Broadcast Locked', detail: 'सुपर व्यवस्थापक (Level 100) हेतु आरक्षित।', exclusive: true },
      { id: 'no-security-override', labelHi: 'सिस्टम सुरक्षा ऑडिट व ओवरराइड', labelEn: 'Security Core Locked', detail: 'केवल सुपर व्यवस्थापक ही निष्पादित कर सकते हैं।', exclusive: true },
    ],
  },
  super_admin: {
    role: 'super_admin',
    level: 100,
    levelCode: 'Level 100',
    panelTitleHi: 'सुपर एडमिन कमांड सेंटर',
    panelTitleEn: 'Super Admin Command Center',
    subtitleHi: 'सर्वोच्च प्रणाली नियंत्रण, भूमिका आवंटन, सुरक्षा और आपातकालीन प्रसारण',
    subtitleEn: 'Universal governance, role assignment, security audit, and emergency broadcast',
    dashboardRoute: 'super-admin',
    theme: {
      accentText: 'text-amber-700',
      accentBg: 'bg-slate-900',
      accentSoftBg: 'bg-amber-50',
      accentBorder: 'border-amber-300',
      sidebarActiveBg: 'bg-amber-50',
      sidebarActiveText: 'text-amber-950',
      headerRule: 'border-amber-500',
      avatarBg: 'bg-slate-900',
    },
    allowedRights: [
      { id: 'universal-role', labelHi: 'उपयोगकर्ता भूमिका व स्थिति नियंत्रण', labelEn: 'Universal Role Control', detail: 'किसी भी सदस्य का पद आवंटित, संशोधित या निलंबित करना।', exclusive: true },
      { id: 'emergency-broadcast', labelHi: 'आपातकालीन पोर्टल ब्रॉडकास्ट', labelEn: 'Emergency Alert Broadcast', detail: 'पूरे पोर्टल पर तुरंत शीर्ष आपातकालीन सूचना जारी करना।', exclusive: true },
      { id: 'security-audit', labelHi: 'सुरक्षा ऑडिट और अधिकार मैट्रिक्स', labelEn: 'Security & RBAC Audit', detail: 'सभी 6 पैनलों के अधिकारों व प्रशासनिक लॉग की निगरानी।', exclusive: true },
      { id: 'universal-override', labelHi: 'सार्वभौमिक संपादकीय व नियम अधिभार', labelEn: 'Universal Override', detail: 'सभी डैशबोर्ड, अंक नियम, पुरस्कार व प्रकाशन पर पूर्ण नियंत्रण।', exclusive: true },
    ],
    restrictedRights: [],
  },
};

export interface RbacMatrixRow {
  capability: string;
  description: string;
  roles: Record<UserRole, boolean>;
}

export const RBAC_PERMISSION_MATRIX: RbacMatrixRow[] = [
  {
    capability: 'Bookmarks & Citizen Tips',
    description: 'Save stories, tune reading alerts, submit public tips',
    roles: { user: true, reporter: true, correspondent: true, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Field Dispatch & Press ID',
    description: 'Submit field reports and access digital press credentials',
    roles: { user: false, reporter: true, correspondent: true, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Franchise & Bureau Overview',
    description: 'View team standings, targets, and ad revenue summary',
    roles: { user: false, reporter: false, correspondent: true, editor: false, admin: true, super_admin: true },
  },
  {
    capability: 'Editorial Approval & Fact-Check',
    description: 'Approve stories, request revisions, assign coverage',
    roles: { user: false, reporter: false, correspondent: false, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Authorized Trust Score Review',
    description: 'Investigate verified evidence and resolve appeals',
    roles: { user: false, reporter: false, correspondent: false, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Vigyapan Submission & Commission',
    description: 'Submit classified campaigns and track personal commission',
    roles: { user: false, reporter: true, correspondent: true, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Vigyapan Content Approval',
    description: 'Review and approve or reject submitted classified ads',
    roles: { user: false, reporter: false, correspondent: false, editor: true, admin: true, super_admin: true },
  },
  {
    capability: 'Scoring Rules & Rewards Admin',
    description: 'Configure points engine caps and approve monthly awards',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: true, super_admin: true },
  },
  {
    capability: 'Ads Pricing, Categories & Direct Publish',
    description: 'Manage AdSense slots, locations, ad tiers, and direct news publishing',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: true, super_admin: true },
  },
  {
    capability: 'Earnings Ledger Finance Admin',
    description: 'Approve payable amounts, record settlements, refunds, and resolve disputes',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: true, super_admin: true },
  },
  {
    capability: 'Network Directory & Hiring Admin',
    description: 'Manage all 36 States/UTs posts, placements, and career applications',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: true, super_admin: true },
  },
  {
    capability: 'Role Assignment & Suspension',
    description: 'Promote, demote, or suspend any account including Admins',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: false, super_admin: true },
  },
  {
    capability: 'Emergency Portal Broadcast',
    description: 'Publish or clear global top-banner emergency alerts',
    roles: { user: false, reporter: false, correspondent: false, editor: false, admin: false, super_admin: true },
  },
];
