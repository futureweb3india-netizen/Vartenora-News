export type CareerDepartment =
  | 'editorial'
  | 'field-network'
  | 'revenue-growth'
  | 'video-multimedia'
  | 'technology';

export type CareerWorkMode = 'Remote' | 'Hybrid' | 'Field' | 'On-Site';

export type CareerEmploymentType =
  | 'Full-Time'
  | 'Freelance'
  | 'Commission + Retainer'
  | 'Part-Time'
  | 'Internship';

export type JobApplicationStatus =
  | 'new'
  | 'shortlisted'
  | 'interview'
  | 'hired'
  | 'rejected';

export interface CareerJobOpening {
  id: string;
  code: string;
  titleHi: string;
  titleEn: string;
  department: CareerDepartment;
  workMode: CareerWorkMode;
  employmentType: CareerEmploymentType;
  location: string;
  openingsCount: number;
  compensation: string;
  experience: string;
  summaryHi: string;
  summaryEn: string;
  whyNeededHi: string;
  responsibilities: string[];
  requirements: string[];
  growthPath: string;
  isFeatured?: boolean;
  isOpen: boolean;
  createdAt: string;
  createdBy?: string;
}

export interface CareerJobApplication {
  id: string;
  referenceNo: string;
  jobId: string;
  jobCode: string;
  jobTitleHi: string;
  jobTitleEn: string;
  department: CareerDepartment;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  state: string;
  district: string;
  blockOrCity: string;
  experienceYears: string;
  currentRole: string;
  expectedCompensation: string;
  portfolioOrResumeUrl: string;
  coverNote: string;
  languages: string;
  availability: string;
  status: JobApplicationStatus;
  hrNote?: string;
  submittedAt: string;
  updatedAt: string;
  notificationTargetEmail: string;
  emailDispatchMode: 'smtp_sent' | 'logged_for_admin';
}

export interface CareersStoreState {
  jobs: CareerJobOpening[];
  applications: CareerJobApplication[];
  notificationEmail: string;
}

export const CAREER_DEPARTMENT_META: Record<
  CareerDepartment,
  { labelHi: string; labelEn: string; descHi: string }
> = {
  editorial: {
    labelHi: 'संपादन व पत्रकारिता',
    labelEn: 'Editorial & Fact-Check',
    descHi: 'सटीक समाचार, बहुभाषी कॉपी एडिटिंग व विश्वसनीय तथ्य-जांच',
  },
  'field-network': {
    labelHi: 'फील्ड नेटवर्क व ब्यूरो',
    labelEn: 'Field Network & Bureaus',
    descHi: 'राज्य, जिला, ब्लॉक व ग्राम स्तर तक पैन-इंडिया रिपोर्टिंग विस्तार',
  },
  'revenue-growth': {
    labelHi: 'विज्ञापन, राजस्व व ग्रोथ',
    labelEn: 'Ads, Revenue & Growth',
    descHi: 'क्लासीफाइड, स्थानीय विज्ञापन नेटवर्क, सोशल मीडिया व रेवेन्यू मॉडल',
  },
  'video-multimedia': {
    labelHi: 'वीडियो व मल्टीमीडिया',
    labelEn: 'Video & Studio',
    descHi: 'डिजिटल एंकरिंग, रील्स/शॉर्ट्स, थंबनेल व विज़ुअल स्टोरीटेलिंग',
  },
  technology: {
    labelHi: 'टेक्नोलॉजी व डेटा',
    labelEn: 'Tech, SEO & Ops',
    descHi: 'वेब/ऐप विकास, ऑटोमेशन, SEO और सुरक्षित स्केलेबल सिस्टम',
  },
};

export const APPLICATION_STATUS_META: Record<
  JobApplicationStatus,
  { labelHi: string; labelEn: string; badgeClass: string }
> = {
  new: {
    labelHi: 'नया आवेदन',
    labelEn: 'New',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  shortlisted: {
    labelHi: 'शॉर्टलिस्टेड',
    labelEn: 'Shortlisted',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  interview: {
    labelHi: 'इंटरव्यू',
    labelEn: 'Interview',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  hired: {
    labelHi: 'चयनित (Hired)',
    labelEn: 'Hired',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rejected: {
    labelHi: 'अस्वीकृत',
    labelEn: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const DEFAULT_NOTIFICATION_EMAIL = 'futureweb3india@gmail.com';

export const createInitialCareerJobs = (): CareerJobOpening[] => {
  const now = new Date().toISOString();
  return [
    {
      id: 'job-chief-editor',
      code: 'VN-ED-01',
      titleHi: 'वरिष्ठ समाचार संपादक / डेस्क लीड',
      titleEn: 'Senior News Editor / Desk Lead',
      department: 'editorial',
      workMode: 'Hybrid',
      employmentType: 'Full-Time',
      location: 'भोपाल / दिल्ली / रिमोट विकल्प',
      openingsCount: 2,
      compensation: '₹35,000 – ₹65,000 / माह + प्रदर्शन बोनस',
      experience: '3–6 वर्ष',
      summaryHi: 'राष्ट्रीय, राज्य और जिला स्तर के संवाददाताओं की खबरों का संपादन, गुणवत्ता जांच और ब्रेकिंग न्यूज़ समन्वय।',
      summaryEn: 'Lead editorial desks, review district reports, and uphold journalistic standards.',
      whyNeededHi: 'पूरे भारत से आने वाली खबरों को तेज़, निष्पक्ष और त्रुटिरहित प्रकाशित करने के लिए मजबूत केंद्रीय डेस्क अनिवार्य है।',
      responsibilities: [
        'रोज़ाना की ब्रेकिंग न्यूज़, लीड स्टोरी और संपादकीय योजना तैयार करना',
        'संवाददाताओं की कॉपी संपादित कर SEO-अनुकूल हेडलाइन लिखना',
        'आचार संहिता 2021 और न्यूज़ रूम नीतियों का पालन सुनिश्चित करना',
      ],
      requirements: [
        'पत्रकारिता या जनसंचार में स्नातक/स्नातकोत्तर (या समकक्ष अनुभव)',
        'हिन्दी व अंग्रेज़ी में उत्कृष्ट लेखन एवं संपादन कौशल',
        'डिजिटल CMS और तेज़ डेडलाइन में कार्य करने का अनुभव',
      ],
      growthPath: 'Chief Editor → Executive Editorial Director',
      isFeatured: true,
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-fact-check',
      code: 'VN-ED-02',
      titleHi: 'तथ्य-जांच एवं वेरिफ़िकेशन विशेषज्ञ',
      titleEn: 'Fact-Check & Verification Specialist',
      department: 'editorial',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      location: 'भारत भर से (Work From Home)',
      openingsCount: 3,
      compensation: '₹22,000 – ₹40,000 / माह',
      experience: '1–4 वर्ष',
      summaryHi: 'वायरल दावों, तस्वीरों और वीडियो की वैज्ञानिक व स्रोत-आधारित जांच कर विश्वसनीय फ़ैक्ट-चेक रिपोर्ट तैयार करना।',
      summaryEn: 'Verify viral claims, media authenticity, and maintain portal Trust Score.',
      whyNeededHi: 'ब्रांड की सबसे बड़ी पूंजी भरोसा (Trust) है — फ़ैक्ट-चेक टीम फेक न्यूज़ से पोर्टल की साख सुरक्षित रखती है।',
      responsibilities: [
        'सोशल मीडिया पर वायरल दावों व अफ़वाहों की रिवर्स इमेज व स्रोत जांच',
        'सरकारी प्रेस रिलीज़, कोर्ट रिकॉर्ड और आधिकारिक डेटा का सत्यापन',
        'संपादकीय ट्रस्ट स्कोर डेस्क के लिए साप्ताहिक रिपोर्ट तैयार करना',
      ],
      requirements: [
        'OSINT टूल्स, रिवर्स इमेज सर्च और वीडियो वेरिफ़िकेशन की समझ',
        'निष्पक्ष शोध और प्रमाण के साथ सरल भाषा में लेखन',
        'राजनीति, अर्थव्यवस्था या स्थानीय प्रशासन की अच्छी समझ',
      ],
      growthPath: 'Senior Fact-Checker → Head of Trust & Verification',
      isFeatured: true,
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-multilingual-editor',
      code: 'VN-ED-03',
      titleHi: 'बहुभाषी कॉपी संपादक (क्षेत्रीय भाषाएं)',
      titleEn: 'Multilingual Copy Editor (Regional)',
      department: 'editorial',
      workMode: 'Remote',
      employmentType: 'Freelance',
      location: 'अखिल भारतीय (सभी 36 राज्य/UT)',
      openingsCount: 12,
      compensation: '₹150 – ₹400 प्रति लेख / ₹18,000+ मासिक पैकेज',
      experience: '1–3 वर्ष',
      summaryHi: 'हिन्दी/अंग्रेज़ी समाचारों का मराठी, गुजराती, बांग्ला, तमिल, तेलुगु, पंजाबी या उर्दू में सटीक स्थानीय अनुवाद।',
      summaryEn: 'Adapt national and regional coverage accurately into major Indian languages.',
      whyNeededHi: 'भारत के हर कोने के पाठक को उसकी अपनी भाषा में खबर देने पर रीडरशिप और विज्ञापन आय कई गुना बढ़ती है।',
      responsibilities: [
        'प्रतिदिन 5–10 प्रमुख खबरों का सांस्कृतिक व भाषायी रूप से सटीक अनुवाद',
        'क्षेत्रीय कीवर्ड और स्थानीय संवेदनाओं का ध्यान रखना',
      ],
      requirements: [
        'किसी एक क्षेत्रीय भाषा में उत्कृष्ट पकड़ व तेज़ टाइपिंग',
        'हिन्दी या अंग्रेज़ी से अनुवाद का अनुभव',
      ],
      growthPath: 'Language Lead → Regional Edition Head',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-state-head',
      code: 'VN-FN-01',
      titleHi: 'राज्य फ्रैंचाइज़ी व नेटवर्क प्रमुख',
      titleEn: 'State Franchise & Network Head',
      department: 'field-network',
      workMode: 'Field',
      employmentType: 'Commission + Retainer',
      location: 'सभी 28 राज्य व 8 केंद्र शासित प्रदेश',
      openingsCount: 20,
      compensation: 'फिक्स्ड रिटेनर + राज्य विज्ञापन राजस्व का 15%–25% शेयर',
      experience: '3+ वर्ष (मीडिया/सेल्स/नेटवर्क)',
      summaryHi: 'अपने पूरे राज्य में संभाग, जिला और ब्लॉक ब्यूरो की स्थापना, नियुक्ति अनुमोदन और राज्य विज्ञापन लक्ष्य का नेतृत्व।',
      summaryEn: 'Build and oversee division, district, and block bureaus across your state.',
      whyNeededHi: 'पैन-इंडिया विस्तार बिना स्थानीय राज्य नेतृत्व के संभव नहीं — यही पद पूरे राज्य के रेवेन्यू और टीम की रीढ़ है।',
      responsibilities: [
        'राज्य के प्रमुख जिलों में ब्यूरो प्रमुखों व संवाददाताओं का चयन व मार्गदर्शन',
        'सरकारी/कॉर्पोरेट एवं संस्थागत विज्ञापन साझेदारियां विकसित करना',
        'सुपर एडमिन डायरेक्टरी में रिक्त पदों को समयबद्ध तरीके से भरना',
      ],
      requirements: [
        'स्थानीय मीडिया, सेल्स, इवेंट या डिस्ट्रीब्यूशन नेटवर्क का मज़बूत अनुभव',
        'टीम निर्माण और नेतृत्व क्षमता',
        'स्वच्छ छवि व डिजिटल पोर्टल संचालन की बुनियादी समझ',
      ],
      growthPath: 'State Head → Zonal Vice President',
      isFeatured: true,
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-district-chief',
      code: 'VN-FN-02',
      titleHi: 'जिला ब्यूरो प्रमुख (District Bureau Chief)',
      titleEn: 'District Bureau Chief',
      department: 'field-network',
      workMode: 'Field',
      employmentType: 'Commission + Retainer',
      location: 'भारत के सभी जिले (750+ जिलों में रिक्तियां)',
      openingsCount: 150,
      compensation: '₹10,000–₹25,000 लक्ष्य आधारित + 20%–30% विज्ञापन कमीशन',
      experience: '1–5 वर्ष (या ऊर्जावान फ्रेशर/उद्यमी)',
      summaryHi: 'अपने जिले की खबरों, प्रशासनिक बैठकों, जनसमस्याओं और स्थानीय क्लासीफाइड विज्ञापनों का पूरा प्रबंधन।',
      summaryEn: 'Manage news coverage, block stringers, and local ads in your district.',
      whyNeededHi: 'जिला स्तर पर मज़बूत ब्यूरो ही ग्राम/ब्लॉक के रिपोर्टरों को प्रशिक्षित कर पोर्टल की ज़मीनी पकड़ बनाता है।',
      responsibilities: [
        'जिले के ब्लॉक व ग्राम संवाददाताओं के काम की निगरानी व अनुमोदन',
        'स्थानीय व्यापारियों, स्कूलों व अस्पतालों से विज्ञापन व क्लासीफाइड बुकिंग',
        'अधिकृत प्रेस आईडी कार्ड के साथ निष्पक्ष ज़मीनी रिपोर्टिंग',
      ],
      requirements: [
        'स्मार्टफ़ोन, इंटरनेट और स्थानीय शहर/जिले में अच्छी पहचान',
        'हिन्दी या क्षेत्रीय भाषा में साफ-सुथरा लेखन व वीडियो बाइट लेना',
        'जिले के कम से कम 3–5 ब्लॉकों में संपर्क नेटवर्क लाभदायक',
      ],
      growthPath: 'District Chief → Division Head → State Head',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-block-stringer',
      code: 'VN-FN-03',
      titleHi: 'ब्लॉक / ग्राम संवाददाता (फ्रीलांस स्ट्रिंगर)',
      titleEn: 'Block / Village Stringer (Freelance)',
      department: 'field-network',
      workMode: 'Field',
      employmentType: 'Freelance',
      location: 'तहसील, ब्लॉक, नगर पालिका व ग्राम पंचायत',
      openingsCount: 500,
      compensation: 'प्रति स्वीकृत खबर बोनस + स्थानीय विज्ञापन पर 20%–35% कमीशन + मासिक पुरस्कार',
      experience: 'फ्रेशर स्वागत (0–3 वर्ष)',
      summaryHi: 'सेकेंडरी इनकम के लिए शानदार अवसर — अपने क्षेत्र की सच्ची खबर भेजें और स्थानीय विज्ञापन बुक कर सीधी कमाई करें।',
      summaryEn: 'Flexible local reporting & classifieds booking opportunity for secondary income.',
      whyNeededHi: 'हर गांव व ब्लॉक की आवाज़ उठाने से Vartenora को भारत का सबसे बड़ा हाइपर-लोकल नेटवर्क बनाता है।',
      responsibilities: [
        'अपने ब्लॉक/गांव की जनसमस्याओं, उपलब्धियों और ताज़ा घटनाओं की रिपोर्टिंग',
        'स्थानीय शुभकामना संदेश, दुकान, स्कूल या शादी के क्लासीफाइड विज्ञापन पोर्टल पर डालना',
        'जिला ब्यूरो से मिले वेरिफ़िकेशन असाइनमेंट पूरे करना',
      ],
      requirements: [
        'आयु 18+ वर्ष, स्मार्टफोन और बेसिक टाइपिंग/फ़ोटो-वीडियो कौशल',
        'ईमानदारी, स्थानीय जानकारी और समय की पाबंदी',
      ],
      growthPath: 'Stringer → Verified Reporter → District Bureau Chief',
      isFeatured: true,
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-ad-sales',
      code: 'VN-RG-01',
      titleHi: 'विज्ञापन व क्लासीफाइड बिक्री अधिकारी',
      titleEn: 'Vigyapan & Classifieds Sales Executive',
      department: 'revenue-growth',
      workMode: 'Hybrid',
      employmentType: 'Commission + Retainer',
      location: 'प्रमुख शहर / जिला स्तर / रिमोट',
      openingsCount: 40,
      compensation: '₹12,000–₹28,000 बेस + हर विज्ञापन बुकिंग पर 15%–30% कमीशन',
      experience: '0–4 वर्ष (सेल्स / मार्केटिंग)',
      summaryHi: 'ब्रांड्स, कोचिंग संस्थानों, अस्पतालों, रियल एस्टेट और स्थानीय व्यापारियों को डिजिटल विज्ञापन व क्लासीफाइड पैकेज बेचना।',
      summaryEn: 'Drive revenue via classifieds, sponsored stories, and display banner packages.',
      whyNeededHi: 'न्यूज़रूम को आत्मनिर्भर और तेज़ गति से बढ़ाने के लिए निरंतर विज्ञापन व क्लासीफाइड रेवेन्यू सबसे ज़रूरी स्तंभ है।',
      responsibilities: [
        'प्रतिदिन नए क्लाइंट्स से संपर्क कर रेट कार्ड व ऑफर साझा करना',
        'विज्ञापन डैशबोर्ड पर कैंपेन सबमिट कर अनुमोदन व पेमेंट फॉलो-अप',
        'मासिक राजस्व और क्लाइंट रिटेंशन लक्ष्य पूरा करना',
      ],
      requirements: [
        'बेहतरीन बातचीत कौशल, CRM/WhatsApp बिज़नेस की समझ',
        'लक्ष्य-उन्मुख (target-driven) कार्यशैली',
      ],
      growthPath: 'Sales Executive → Regional Ad Manager → Revenue Head',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-growth-social',
      code: 'VN-RG-02',
      titleHi: 'डिजिटल ग्रोथ व सोशल मीडिया मैनेजर',
      titleEn: 'Digital Growth & Social Media Strategist',
      department: 'revenue-growth',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      location: 'रिमोट / हाइब्रिड (भारत)',
      openingsCount: 3,
      compensation: '₹20,000 – ₹45,000 / माह + ट्रैफ़िक ग्रोथ इंसेंटिव',
      experience: '1–4 वर्ष',
      summaryHi: 'YouTube, Instagram, Facebook, X और WhatsApp चैनलों पर पोर्टल की पहुंच, सब्सक्राइबर्स और पाठक सहभागिता बढ़ाना।',
      summaryEn: 'Scale audience reach across YouTube, Instagram, X, and WhatsApp channels.',
      whyNeededHi: 'अच्छी खबरों को लाखों लोगों तक पहुंचाने और विज्ञापनदाताओं को उच्च रीच देने के लिए मजबूत डिस्ट्रीब्यूशन आवश्यक है।',
      responsibilities: [
        'ब्रेकिंग न्यूज़ और शॉर्ट वीडियो के लिए वायरल हुक व कैप्शन तैयार करना',
        'WhatsApp/Telegram न्यूज़ कम्युनिटी और न्यूज़लेटर ग्रोथ चलाना',
        'साप्ताहिक ऑडियंस एनालिटिक्स व CTR रिपोर्ट प्रस्तुत करना',
      ],
      requirements: [
        'Instagram Reels, YouTube Shorts और Meta Ads की व्यावहारिक समझ',
        'ट्रेंड पहचानने की तेज़ क्षमता और Canva/डिज़ाइन बेसिक्स',
      ],
      growthPath: 'Social Strategist → Head of Digital Growth',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-video-anchor',
      code: 'VN-VM-01',
      titleHi: 'वीडियो जर्नलिस्ट एवं डिजिटल एंकर',
      titleEn: 'Video Journalist & Digital Anchor',
      department: 'video-multimedia',
      workMode: 'Hybrid',
      employmentType: 'Full-Time',
      location: 'भोपाल / इंदौर / लखनऊ / दिल्ली / रिमोट',
      openingsCount: 8,
      compensation: '₹20,000 – ₹48,000 / माह',
      experience: '1–5 वर्ष',
      summaryHi: 'डेली न्यूज़ बुलेटिन, ग्राउंड इंटरव्यू, एक्सप्लेनर वीडियो और लाइव डिबेट होस्ट करना।',
      summaryEn: 'Present daily bulletins, conduct interviews, and produce ground video stories.',
      whyNeededHi: 'आज के दर्शक पढ़ने के साथ वीडियो देखना पसंद करते हैं — दमदार एंकर ब्रांड की पहचान व स्पॉन्सरशिप बढ़ाते हैं।',
      responsibilities: [
        'टेलीप्रॉम्प्टर के साथ या बिना स्पष्ट हिन्दी में न्यूज़ बुलेटिन प्रस्तुत करना',
        'ज़मीनी रिपोर्टिंग, पब्लिक रिएक्शन और विशेषज्ञ इंटरव्यू लेना',
      ],
      requirements: [
        'आत्मविश्वासी कैमरा प्रेज़ेंस, शुद्ध उच्चारण और समसामयिक ज्ञान',
        'मोबाइल/DSLR रिकॉर्डिंग व बेसिक स्क्रिप्टिंग कौशल',
      ],
      growthPath: 'Anchor → Senior Broadcast Host → Studio Lead',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-video-editor',
      code: 'VN-VM-02',
      titleHi: 'वीडियो एडिटर व ग्राफ़िक्स डिज़ाइनर',
      titleEn: 'Video Editor & Motion Graphics Designer',
      department: 'video-multimedia',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      location: 'रिमोट (भारत भर से)',
      openingsCount: 5,
      compensation: '₹18,000 – ₹40,000 / माह (या प्रोजेक्ट आधारित)',
      experience: '1–4 वर्ष',
      summaryHi: 'आकर्षक थंबनेल, लोअर थर्ड, इन्फोग्राफिक्स, रील्स और ब्रेकिंग न्यूज़ पैकेज तेज़ी से एडिट करना।',
      summaryEn: 'Edit crisp bulletins, reels, thumbnails, and editorial infographics.',
      whyNeededHi: 'प्रीमियम विज़ुअल पहचान से YouTube/सोशल CTR और ब्रांड विज्ञापन वैल्यू सीधे बढ़ती है।',
      responsibilities: [
        'YouTube और Instagram Reels के लिए तेज़-रफ़्तार न्यूज़ वीडियो एडिटिंग',
        'ब्रांड थीम के अनुसार थंबनेल, पोस्टर और विज्ञापन बैनर बनाना',
      ],
      requirements: [
        'Premiere Pro / DaVinci / CapCut और Photoshop / Canva में दक्षता',
        'पोर्टफोलियो या 3 सैंपल वीडियो/थंबनेल लिंक अनिवार्य',
      ],
      growthPath: 'Editor → Creative Lead',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-fullstack-dev',
      code: 'VN-TC-01',
      titleHi: 'फुल-स्टैक वेब व मोबाइल ऐप डेवलपर',
      titleEn: 'Full-Stack Web & App Engineer',
      department: 'technology',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      location: 'रिमोट / हाइब्रिड (भारत)',
      openingsCount: 2,
      compensation: '₹40,000 – ₹90,000 / माह (या इक्विटी विकल्प)',
      experience: '2–5 वर्ष',
      summaryHi: 'Vartenora पोर्टल, विज्ञापन/कमीशन इंजन, प्रेस आईडी सिस्टम, मोबाइल ऐप और एडमिन कंसोल का तकनीकी विकास।',
      summaryEn: 'Build scalable web, mobile app, ad-tech, and newsroom workflow systems.',
      whyNeededHi: 'नेटवर्क बढ़ने पर हाई-स्पीड, सुरक्षित और ऑटोमेटेड सिस्टम के बिना संचालन करना असंभव हो जाता है।',
      responsibilities: [
        'React, TypeScript, Node/Express और क्लाउड डेटाबेस पर नए फ़ीचर्स विकसित करना',
        'पेज स्पीड, मोबाइल रिस्पॉन्सिवनेस, सुरक्षा व पेमेंट गेटवे इंटीग्रेशन संभालना',
      ],
      requirements: [
        'React / TypeScript / Tailwind CSS / Node.js का ठोस अनुभव',
        'REST APIs, ऑथेंटिकेशन और Git वर्कफ़्लो की गहरी समझ',
      ],
      growthPath: 'Senior Engineer → Tech Lead / CTO',
      isOpen: true,
      createdAt: now,
    },
    {
      id: 'job-seo-data',
      code: 'VN-TC-02',
      titleHi: 'SEO, एनालिटिक्स व ऑटोमेशन विशेषज्ञ',
      titleEn: 'SEO, Analytics & Automation Specialist',
      department: 'technology',
      workMode: 'Remote',
      employmentType: 'Part-Time',
      location: 'रिमोट (भारत)',
      openingsCount: 2,
      compensation: '₹15,000 – ₹35,000 / माह',
      experience: '1–3 वर्ष',
      summaryHi: 'Google Discover, Google News रैंकिंग, Schema डेटा, कोर वेब वाइटल्स और न्यूज़रूम रिपोर्टिंग ऑटोमेशन।',
      summaryEn: 'Optimize Google News, Discover visibility, Core Web Vitals, and dashboards.',
      whyNeededHi: 'ऑर्गेनिक ट्रैफ़िक ही दीर्घकालिक और सबसे किफ़ायती पाठक स्रोत है — SEO विशेषज्ञ ग्रोथ को ऑटो-पायलट पर लाते हैं।',
      responsibilities: [
        'Google News, Discover और लोकल कीवर्ड रैंकिंग सुधारना',
        'सुपर एडमिन के लिए मासिक ट्रैफ़िक, CTR व विज्ञापन प्रदर्शन रिपोर्ट तैयार करना',
      ],
      requirements: [
        'GA4, Google Search Console और न्यूज़ SEO स्कीमा की समझ',
        'डेटा विश्लेषण और ऑटोमेशन टूल्स में रुचि',
      ],
      growthPath: 'SEO Specialist → Growth & Analytics Head',
      isOpen: true,
      createdAt: now,
    },
  ];
};

export const createEmptyCareersStore = (
  notificationEmail = DEFAULT_NOTIFICATION_EMAIL
): CareersStoreState => ({
  jobs: createInitialCareerJobs(),
  applications: [],
  notificationEmail,
});
