import { UserRole } from '../types/user';
import {
  ClassifiedCategory,
  VigyapanAdFormat,
  VigyapanApprovalStatus,
  VigyapanCampaign,
  VigyapanPlacement,
  VigyapanPricingSnapshot,
  VigyapanRateCard,
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_FORMAT_MAP,
  PaymentCollectionStatus,
  canApproveVigyapan,
  canManageVigyapan,
  getEffectiveVigyapanStatus,
  isVigyapanLive,
  sanitizeMediaUrl,
} from '../types/vigyapan';

const CAMPAIGNS_STORAGE_KEY = 'vartenora_vigyapan_campaigns_v1';
const RATE_CARD_STORAGE_KEY = 'vartenora_vigyapan_rate_card_v1';
export const VIGYAPAN_EVENT_NAME = 'vartenora_vigyapan_updated';

export const DEFAULT_RATE_CARD: VigyapanRateCard = {
  dailyRates: {
    classified_only: 150,
    homepage_spotlight: 450,
    sidebar: 650,
    in_article: 800,
    header_banner: 1200,
    footer: 500,
  },
  formatAddonDaily: {
    text: 0,
    image_text: 250,
    video_text: 600,
  },
  featuredAddonDaily: 200,
  gstPct: 18,
  commissionPctByRole: {
    user: 0,
    reporter: 20, // Freelancer / Field Reporter 20%
    correspondent: 25, // Bureau Head / Senior Correspondent 25%
    editor: 10,
    admin: 0,
    super_admin: 0,
  },
  updatedBy: 'Vartenora System Rate Card',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const emitUpdate = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VIGYAPAN_EVENT_NAME));
  }
};

export function getRateCard(): VigyapanRateCard {
  try {
    const raw = localStorage.getItem(RATE_CARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_RATE_CARD,
        ...parsed,
        dailyRates: { ...DEFAULT_RATE_CARD.dailyRates, ...(parsed.dailyRates || {}) },
        formatAddonDaily: {
          ...DEFAULT_RATE_CARD.formatAddonDaily,
          ...(parsed.formatAddonDaily || {}),
        },
        commissionPctByRole: {
          ...DEFAULT_RATE_CARD.commissionPctByRole,
          ...(parsed.commissionPctByRole || {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RATE_CARD;
}

const safeFinite = (val: unknown, fallback = 0): number => {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const clampNumber = (val: unknown, min: number, max: number, fallback: number): number => {
  const num = safeFinite(val, fallback);
  return Math.max(min, Math.min(max, num));
};

export function updateRateCard(next: VigyapanRateCard, actorName: string): VigyapanRateCard {
  const dailyRates = { ...DEFAULT_RATE_CARD.dailyRates };
  (Object.keys(dailyRates) as VigyapanPlacement[]).forEach((placement) => {
    dailyRates[placement] = Math.max(
      0,
      Math.round(safeFinite(next.dailyRates?.[placement], DEFAULT_RATE_CARD.dailyRates[placement]))
    );
  });

  const commissionPctByRole = { ...DEFAULT_RATE_CARD.commissionPctByRole };
  (Object.keys(commissionPctByRole) as UserRole[]).forEach((role) => {
    commissionPctByRole[role] = clampNumber(
      next.commissionPctByRole?.[role],
      0,
      60,
      DEFAULT_RATE_CARD.commissionPctByRole[role]
    );
  });

  const saved: VigyapanRateCard = {
    ...next,
    dailyRates,
    formatAddonDaily: {
      text: Math.max(0, Math.round(safeFinite(next.formatAddonDaily?.text, 0))),
      image_text: Math.max(0, Math.round(safeFinite(next.formatAddonDaily?.image_text, 250))),
      video_text: Math.max(0, Math.round(safeFinite(next.formatAddonDaily?.video_text, 600))),
    },
    featuredAddonDaily: Math.max(
      0,
      Math.round(safeFinite(next.featuredAddonDaily, DEFAULT_RATE_CARD.featuredAddonDaily))
    ),
    gstPct: clampNumber(next.gstPct, 0, 28, DEFAULT_RATE_CARD.gstPct),
    commissionPctByRole,
    updatedBy: actorName,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(RATE_CARD_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // ignore storage quota/sandbox errors
  }
  emitUpdate();
  return saved;
}

export function calculateVigyapanPricing(
  placement: VigyapanPlacement,
  category: ClassifiedCategory,
  durationDays: number,
  submitterRole: UserRole,
  rateCard: VigyapanRateCard = getRateCard(),
  isFeatured: boolean = false,
  adFormat: VigyapanAdFormat = 'text'
): VigyapanPricingSnapshot {
  const safeDays = Math.max(1, Math.min(365, Math.round(safeFinite(durationDays, 1) || 1)));
  const dailyRate = Math.max(
    0,
    Math.round(safeFinite(rateCard.dailyRates?.[placement], DEFAULT_RATE_CARD.dailyRates[placement] ?? 150))
  );
  const formatDailyAddon = Math.max(
    0,
    Math.round(
      safeFinite(
        rateCard.formatAddonDaily?.[adFormat],
        VIGYAPAN_FORMAT_MAP[adFormat]?.defaultDailyAddon ?? 0
      )
    )
  );
  const featuredDaily = Math.max(
    0,
    Math.round(safeFinite(rateCard.featuredAddonDaily, DEFAULT_RATE_CARD.featuredAddonDaily))
  );
  const catMeta = VIGYAPAN_CATEGORIES.find((c) => c.id === category);
  const categorySurchargePct = clampNumber(catMeta?.baseSurchargePct, 0, 100, 0);

  const subtotalDaily = dailyRate * safeDays;
  const surcharge = Math.round((subtotalDaily * categorySurchargePct) / 100);
  const formatAddonAmount = formatDailyAddon * safeDays;
  const featuredAddonAmount = isFeatured ? featuredDaily * safeDays : 0;
  const baseAmount = subtotalDaily + surcharge + formatAddonAmount + featuredAddonAmount;

  const gstPct = clampNumber(rateCard.gstPct, 0, 28, DEFAULT_RATE_CARD.gstPct);
  const gstAmount = Math.round((baseAmount * gstPct) / 100);
  const grossTotal = baseAmount + gstAmount;

  const commissionRatePct = clampNumber(
    rateCard.commissionPctByRole?.[submitterRole],
    0,
    60,
    0
  );
  // Commission calculated on net base revenue (before GST)
  const commissionAmount = Math.round((baseAmount * commissionRatePct) / 100);
  const netPortalRevenue = Math.max(0, baseAmount - commissionAmount);

  return {
    adFormat,
    dailyRate,
    formatDailyAddon,
    durationDays: safeDays,
    categorySurchargePct,
    categorySurchargeAmount: surcharge,
    formatAddonAmount,
    featuredAddonAmount,
    baseAmount,
    gstPct,
    gstAmount,
    grossTotal,
    commissionRatePct,
    commissionAmount,
    netPortalRevenue,
  };
}

function buildSeededCampaigns(): VigyapanCampaign[] {
  const now = new Date();
  const isoDays = (offset: number) => new Date(now.getTime() + offset * 86400000).toISOString();
  const rc = DEFAULT_RATE_CARD;

  const make = (
    idx: number,
    partial: Omit<
      VigyapanCampaign,
      'id' | 'referenceCode' | 'pricing' | 'impressions' | 'clicks' | 'inquiries' | 'updatedAt' | 'endorsements'
    > & { impressions?: number; clicks?: number; inquiries?: number }
  ): VigyapanCampaign => ({
    ...partial,
    id: `vig-seed-${idx}`,
    referenceCode: `VN-AD-2026-${String(100 + idx).padStart(4, '0')}`,
    pricing: calculateVigyapanPricing(
      partial.placement,
      partial.category,
      partial.durationDays,
      partial.submittedByRole,
      rc,
      partial.isFeatured,
      partial.adFormat
    ),
    endorsements: [],
    impressions: partial.impressions ?? 1200 + idx * 430,
    clicks: partial.clicks ?? 38 + idx * 14,
    inquiries: partial.inquiries ?? 4 + (idx % 6),
    updatedAt: partial.approvedAt || partial.submittedAt,
  });

  const approvedMeta = (
    role: UserRole = 'reporter',
    approverRole: UserRole = 'editor',
    submitOffset = -5,
    approveOffset = -4,
    endOffset = 18
  ) => ({
    startDate: isoDays(approveOffset),
    endDate: isoDays(endOffset),
    paymentStatus: 'paid_verified' as PaymentCollectionStatus,
    commissionPayoutStatus: 'payable' as const,
    submittedByUid: `staff-${role}`,
    submittedByName:
      role === 'correspondent'
        ? 'वरिष्ठ विशेष संवाददाता (Senior Bureau)'
        : 'क्षेत्रीय संवाददाता (Field Reporter)',
    submittedByEmail: `${role}@vartenora.com`,
    submittedByRole: role,
    submittedAt: isoDays(submitOffset),
    status: 'approved' as const,
    factVerified: true,
    complianceChecked: true,
    approvedByUid: `staff-${approverRole}`,
    approvedByName:
      approverRole === 'admin'
        ? 'न्यूजरूम व्यवस्थापक (Admin)'
        : approverRole === 'correspondent'
        ? 'वरिष्ठ विशेष संवाददाता (Senior Bureau)'
        : 'मुख्य संपादक (Chief Editor)',
    approvedByRole: approverRole,
    approvedAt: isoDays(approveOffset),
  });

  return [
    // === 1. PROPERTY (video_text, image_text, text) ===
    make(1, {
      title: 'एमपी नगर मेन रोड पर प्राइम कॉमर्शियल शॉप व ऑफिस स्पेस उपलब्ध',
      description: 'भोपाल के प्रमुख व्यापारिक क्षेत्र में 650–1200 वर्ग फुट के रेडी-टू-मूव शोरूम व ऑफिस। पार्किंग, लिफ्ट एवं 24 घंटे सुरक्षा सुविधा सहित।',
      category: 'property',
      placement: 'header_banner',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'शिवांश रियल्टर्स प्रा. लि.',
      advertiserPhone: '+91 98260 11223',
      advertiserWhatsapp: '919826011223',
      targetUrl: '#classifieds',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '0:45 वीडियो टूर',
      ctaLabel: 'साइट विज़िट बुक करें',
      highlights: ['650–1200 वर्ग फुट रेडी स्पेस', 'मुख्य मार्ग फ्रंट व पार्किंग', 'बैंक लोन एवं रजिस्ट्री तैयार'],
      priceDisplay: '₹42 लाख से शुरू',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'भोपाल',
      durationDays: 15,
      ...approvedMeta('correspondent', 'admin', -6, -5, 16),
      paymentRef: 'UPI-VN-904512',
      commissionPayoutStatus: 'paid',
      commissionPaidRef: 'NEFT-COM-7741',
      commissionPaidAt: isoDays(-2),
      impressions: 24800,
      clicks: 642,
      inquiries: 28,
    }),
    make(10, {
      title: 'विजय नगर मुख्य कॉलोनी में 3 BHK लग्ज़री डुप्लेक्स — तुरंत पजेशन',
      description: 'गेटेड कॉलोनी, मॉड्यूलर किचन, सोलर वॉटर हीटर व पार्क फेसिंग लोकेशन। 80% तक प्रमुख बैंकों से होम लोन उपलब्ध।',
      category: 'property',
      placement: 'classified_only',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'ओमकार प्रॉपर्टीज, इंदौर',
      advertiserPhone: '+91 94253 11449',
      advertiserWhatsapp: '919425311449',
      ctaLabel: 'फ़ोटो व प्लान देखें',
      highlights: ['1650 वर्ग फुट बिल्ट-अप', 'गेटेड सुरक्षा व पार्क फेसिंग'],
      priceDisplay: '₹68 लाख',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'इंदौर',
      durationDays: 14,
      ...approvedMeta('reporter', 'editor', -4, -3, 21),
      paymentRef: 'UPI-VN-951002',
    }),
    make(11, {
      title: 'मुख्य बाज़ार में 400 वर्ग फुट गोदाम व दुकान किराए पर उपलब्ध',
      description: 'थोक व खुदरा व्यापार के लिए उपयुक्त, अलग बिजली मीटर व लोडिंग वाहन पहुँच सुविधा। केवल गंभीर किरायेदार संपर्क करें।',
      category: 'property',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'अग्रवाल ट्रेडर्स',
      advertiserPhone: '+91 98262 70811',
      priceDisplay: '₹14,000 / माह',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'सतना',
      durationDays: 10,
      ...approvedMeta('reporter', 'editor', -3, -2, 14),
      paymentRef: 'UPI-VN-951011',
    }),

    // === 2. EDUCATION (video_text, image_text, text) ===
    make(2, {
      title: 'संकल्प सिविल सेवा एवं एमपीपीएससी नया फाउंडेशन बैच — 2027',
      description: 'अनुभवी शिक्षकों द्वारा मार्गदर्शन, साप्ताहिक टेस्ट सीरीज, प्रिंटेड नोट्स व सीमित सीटें। पहले 50 विद्यार्थियों को छात्रवृत्ति सुविधा।',
      category: 'education',
      placement: 'sidebar',
      adFormat: 'image_text',
      isFeatured: true,
      advertiserName: 'संकल्प अकादमी, इंदौर',
      advertiserPhone: '+91 94250 33445',
      advertiserWhatsapp: '919425033445',
      ctaLabel: 'डेमो क्लास रजिस्टर करें',
      highlights: ['साप्ताहिक टेस्ट सीरीज व मॉक इंटरव्यू', 'प्रिंटेड हिंदी/इंग्लिश नोट्स शामिल'],
      priceDisplay: '₹18,500 / बैच',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'इंदौर',
      durationDays: 30,
      ...approvedMeta('reporter', 'editor', -9, -8, 22),
      paymentRef: 'UPI-VN-908812',
      impressions: 18400,
      clicks: 412,
      inquiries: 19,
    }),
    make(12, {
      title: 'NEET व IIT-JEE 2027 इंटीग्रेटेड क्लासरूम + वीडियो कोर्स — स्कॉलरशिप टेस्ट',
      description: 'लाइव डाउट क्लियरिंग, स्मार्ट डिजिटल लैब, हॉस्टल सुविधा व राष्ट्रीय रैंकर्स फैकल्टी टीम के साथ संपूर्ण तैयारी।',
      category: 'education',
      placement: 'homepage_spotlight',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'प्रज्ञा साइंस इंस्टीट्यूट',
      advertiserPhone: '+91 94140 55821',
      advertiserWhatsapp: '919414055821',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '1:05 कैंपस झलक',
      ctaLabel: 'स्कॉलरशिप आवेदन करें',
      highlights: ['90% तक मेरिट छात्रवृत्ति', 'दैनिक प्रैक्टिस शीट व पैरेंट ऐप', 'सीमित 40 विद्यार्थी प्रति बैच'],
      priceDisplay: '₹2,500/माह EMI',
      geoScope: 'national',
      stateId: 'rajasthan',
      districtName: 'कोटा / जयपुर',
      durationDays: 21,
      ...approvedMeta('correspondent', 'admin', -5, -4, 24),
      paymentRef: 'NEFT-VN-952012',
      impressions: 19600,
      clicks: 488,
      inquiries: 34,
    }),
    make(13, {
      title: 'स्पोकन इंग्लिश, कंप्यूटर (DCA/PGDCA) एवं टेली प्राइम नया बैच प्रारंभ',
      description: 'सरकारी मान्यता प्राप्त सर्टिफिकेट कोर्स। सुबह व शाम के अलग-अलग बैच, प्रैक्टिकल लैब व प्लेसमेंट सहायता उपलब्ध।',
      category: 'education',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'कौशल डिजिटल सेंटर',
      advertiserPhone: '+91 97520 33099',
      priceDisplay: '₹1,200 / माह',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'सागर',
      durationDays: 14,
      ...approvedMeta('reporter', 'editor', -2, -1, 18),
      paymentRef: 'CASH-VN-951013',
    }),

    // === 3. BUSINESS & SERVICES (video_text, image_text, text) ===
    make(3, {
      title: 'सोलर रूफटॉप सिस्टम — सरकारी सब्सिडी व आसान किस्तों पर स्थापना',
      description: 'घर, स्कूल, दुकान व कारखानों के लिए 3KW से 50KW तक के प्रमाणित सोलर पैनल। 25 वर्ष प्रदर्शन वारंटी एवं निःशुल्क साइट सर्वे।',
      category: 'business',
      placement: 'in_article',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'सूर्यशक्ति एनर्जी सॉल्यूशंस',
      advertiserPhone: '+91 98100 55667',
      advertiserWhatsapp: '919810055667',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '0:50 इंस्टॉलेशन वीडियो',
      ctaLabel: 'निःशुल्क सर्वे बुक करें',
      highlights: ['पीएम सूर्य घर ₹78,000 सब्सिडी सहायता', '25 वर्ष आउटपुट वारंटी', '48 घंटे में साइट निरीक्षण'],
      priceDisplay: '₹78,000 सब्सिडी तक',
      geoScope: 'national',
      stateId: 'madhya-pradesh',
      districtName: 'जयपुर / भोपाल',
      durationDays: 20,
      ...approvedMeta('reporter', 'admin', -5, -4, 20),
      paymentRef: 'NEFT-VN-652019',
      impressions: 15200,
      clicks: 389,
      inquiries: 24,
    }),
    make(14, {
      title: 'FMCG एवं कृषि उपकरण जिला डिस्ट्रीब्यूटरशिप / फ्रेंचाइज़ी अवसर',
      description: 'तेज़ी से बढ़ते ब्रांड से जुड़ें और अपने जिले या ब्लॉक में अधिकृत डीलरशिप शुरू करें। मार्केटिंग व ट्रेनिंग कंपनी द्वारा निःशुल्क।',
      category: 'business',
      placement: 'classified_only',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'नवभारत एग्रो इंडस्ट्रीज',
      advertiserPhone: '+91 98290 66214',
      advertiserWhatsapp: '919829066214',
      ctaLabel: 'डीलरशिप ब्रोशर मंगाएं',
      highlights: ['आकर्षक 18–24% रिटेल मार्जिन', 'जिला एक्सक्लूसिव अधिकार'],
      priceDisplay: '₹1.5 लाख निवेश से',
      geoScope: 'national',
      stateId: 'uttar-pradesh',
      districtName: 'लखनऊ / कानपुर',
      durationDays: 15,
      ...approvedMeta('correspondent', 'admin', -3, -2, 22),
      paymentRef: 'UPI-VN-951014',
    }),
    make(15, {
      title: 'GST रजिस्ट्रेशन, इनकम टैक्स रिटर्न (ITR) व MSME उद्योग पंजीयन सेवा',
      description: 'छोटे व्यापारियों, ठेकेदारों व स्टार्टअप्स के लिए तेज़, पारदर्शी ऑनलाइन फाइलिंग एवं अकाउंटिंग परामर्श।',
      category: 'business',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'त्रिपाठी टैक्स कंसल्टेंसी',
      advertiserPhone: '+91 94251 88770',
      priceDisplay: '₹499 से शुरू',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'रीवा',
      durationDays: 14,
      ...approvedMeta('reporter', 'editor', -2, -1, 16),
      paymentRef: 'UPI-VN-951015',
    }),

    // === 4. JOBS & HIRING (video_text, image_text, text) ===
    make(4, {
      title: 'जिला स्तर पर अकाउंटेंट, सेल्स एग्जीक्यूटिव व ग्राफिक डिजाइनर भर्ती',
      description: 'प्रतिष्ठित ऑटोमोबाइल डीलरशिप समूह में 12 पदों पर तत्काल भर्ती। वेतन अनुभव अनुसार ₹18,000 – ₹45,000 प्रति माह + प्रोत्साहन राशि।',
      category: 'jobs',
      placement: 'homepage_spotlight',
      adFormat: 'image_text',
      isFeatured: true,
      advertiserName: 'नर्मदा मोटर्स ग्रुप',
      advertiserPhone: '+91 97555 88990',
      advertiserWhatsapp: '919755588990',
      ctaLabel: 'इंटरव्यू स्लॉट लें',
      highlights: ['12 रिक्त पद — तत्काल जॉइनिंग', 'वेतन + PF/ESI व इंसेंटिव'],
      priceDisplay: '₹18K–₹45K / माह',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'जबलपुर',
      durationDays: 14,
      ...approvedMeta('reporter', 'correspondent', -4, -3, 18),
      paymentRef: 'UPI-VN-912041',
      commissionPayoutStatus: 'paid',
      commissionPaidRef: 'UPI-COM-3302',
      commissionPaidAt: isoDays(-1),
      impressions: 9600,
      clicks: 291,
      inquiries: 31,
    }),
    make(16, {
      title: 'मेगा जॉब ड्राइव 2027 — टेक, मार्केटिंग व डिजिटल मीडिया में 35+ भर्ती',
      description: 'वर्क-फ्रॉम-होम एवं हाइब्रिड दोनों विकल्प उपलब्ध। फ्रेशर्स और अनुभवी अभ्यर्थियों के लिए सीधे ऑनलाइन साक्षात्कार व ऑनबोर्डिंग।',
      category: 'jobs',
      placement: 'classified_only',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'भारत कौशल एम्प्लॉयमेंट हब',
      advertiserPhone: '+91 98111 44552',
      advertiserWhatsapp: '919811144552',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '0:40 भर्ती गाइड',
      ctaLabel: 'ऑनलाइन आवेदन भेजें',
      highlights: ['35+ पद · WFH व ऑफिस विकल्प', 'मासिक वेतन + प्रोजेक्ट बोनस', 'सप्ताह के अंत में सीधा इंटरव्यू'],
      priceDisplay: '₹22K–₹60K / माह',
      geoScope: 'national',
      stateId: 'delhi',
      districtName: 'नई दिल्ली / ऑनलाइन',
      durationDays: 14,
      ...approvedMeta('correspondent', 'admin', -3, -2, 22),
      paymentRef: 'NEFT-VN-952016',
      impressions: 14100,
      clicks: 365,
      inquiries: 42,
    }),
    make(17, {
      title: 'स्थानीय क्लिनिक हेतु रिसेप्शनिस्ट एवं मेडिकल स्टोर फार्मासिस्ट चाहिए',
      description: 'कंप्यूटर का बुनियादी ज्ञान अनिवार्य। समय प्रातः 10 से सायं 7 बजे तक। स्थायी रोजगार व रविवार अवकाश।',
      category: 'jobs',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'संजीवनी हेल्थकेयर',
      advertiserPhone: '+91 94254 22190',
      priceDisplay: '₹12K–₹18K / माह',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'भोपाल',
      durationDays: 7,
      ...approvedMeta('reporter', 'editor', -2, -1, 14),
      paymentRef: 'UPI-VN-951017',
    }),

    // === 5. HEALTHCARE (video_text, image_text, text) ===
    make(5, {
      title: 'आदर्श मल्टी-स्पेशलिटी अस्पताल — निःशुल्क नेत्र व हृदय जांच शिविर',
      description: 'आगामी रविवार सुबह 9 बजे से दोपहर 3 बजे तक वरिष्ठ चिकित्सकों द्वारा निःशुल्क परामर्श, बीपी, शुगर व ईसीजी जांच सुविधा।',
      category: 'healthcare',
      placement: 'footer',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'आदर्श हॉस्पिटल ट्रस्ट',
      advertiserPhone: '+91 98930 77881',
      advertiserWhatsapp: '919893077881',
      ctaLabel: 'शिविर में पंजीयन करें',
      highlights: ['वरिष्ठ कार्डियोलॉजिस्ट व नेत्र रोग विशेषज्ञ', 'निःशुल्क शुगर, BP व ECG जांच'],
      priceDisplay: 'निःशुल्क शिविर',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'उज्जैन',
      durationDays: 7,
      ...approvedMeta('reporter', 'editor', -2, -1, 16),
      paymentRef: 'CASH-REC-4410',
      impressions: 6400,
      clicks: 118,
      inquiries: 11,
    }),
    make(18, {
      title: 'स्वास्थ्य केंद्र मल्टी-स्पेशलिटी — 24×7 इमरजेंसी व आधुनिक डायग्नोस्टिक टूर',
      description: 'आयुष्मान भारत कार्ड धारकों के लिए कैशलेस उपचार। डिजिटल एक्स-रे, पैथोलॉजी लैब, ICU व अनुभवी महिला एवं शिशु रोग विशेषज्ञ।',
      category: 'healthcare',
      placement: 'classified_only',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'मंगलम आरोग्य अस्पताल',
      advertiserPhone: '+91 98260 44100',
      advertiserWhatsapp: '919826044100',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '0:55 अस्पताल टूर',
      ctaLabel: 'डॉक्टर अपॉइंटमेंट लें',
      highlights: ['आयुष्मान भारत कैशलेस सुविधा', '24×7 ट्रॉमा एवं आधुनिक लैब', 'वरिष्ठ विशेषज्ञ प्रतिदिन उपलब्ध'],
      priceDisplay: 'OPD ₹200 से शुरू',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'इंदौर',
      durationDays: 21,
      ...approvedMeta('correspondent', 'admin', -4, -3, 25),
      paymentRef: 'UPI-VN-952018',
      impressions: 11200,
      clicks: 245,
      inquiries: 26,
    }),
    make(19, {
      title: 'घर बैठे फुल-बॉडी ब्लड टेस्ट पैकेज — निःशुल्क सैंपल कलेक्शन',
      description: '65+ पैरामीटर (शुगर, थायराइड, लिवर, किडनी, कोलेस्ट्रॉल) की 12 घंटे में डिजिटल रिपोर्ट WhatsApp पर प्राप्त करें।',
      category: 'healthcare',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'लाइफकेयर पैथोलॉजी लैब',
      advertiserPhone: '+91 93001 55229',
      priceDisplay: '₹999 पैकेज',
      geoScope: 'district',
      stateId: 'uttar-pradesh',
      districtName: 'वाराणसी',
      durationDays: 10,
      ...approvedMeta('reporter', 'editor', -2, -1, 15),
      paymentRef: 'UPI-VN-951019',
    }),

    // === 6. VEHICLES & AUTO (video_text, image_text, text) ===
    make(6, {
      title: '2023 मॉडल सिंगल-ओनर SUV कार बिक्री हेतु उपलब्ध (लो-माइलेज)',
      description: 'केवल 22,000 किमी चली, कंपनी सर्विस रिकॉर्ड, नया बीमा व सभी दस्तावेज पूर्ण। तत्काल ट्रांसफर सुविधा उपलब्ध।',
      category: 'vehicles',
      placement: 'classified_only',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'राजेश ऑटो कंसल्टेंसी',
      advertiserPhone: '+91 98270 66112',
      advertiserWhatsapp: '919827066112',
      ctaLabel: 'टेस्ट ड्राइव बुक करें',
      highlights: ['सिंगल ओनर · 22,000 किमी', 'जीरो-डेप बीमा व सर्विस हिस्ट्री'],
      priceDisplay: '₹9.80 लाख',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'ग्वालियर',
      durationDays: 10,
      ...approvedMeta('reporter', 'editor', -3, -2, 18),
      paymentRef: 'UPI-VN-921144',
    }),
    make(20, {
      title: 'नए EV स्कूटर व कॉम्पैक्ट SUV पर फ़ेस्टिव एक्सचेंज बोनस व शून्य डाउन पेमेंट',
      description: 'पुरानी गाड़ी पर सर्वाधिक रीसेल वैल्यू, 5 साल बैटरी वारंटी व मौके पर बैंक फ़ाइनेंस स्वीकृति। आज ही शोरूम विज़िट करें।',
      category: 'vehicles',
      placement: 'classified_only',
      adFormat: 'video_text',
      isFeatured: true,
      advertiserName: 'विकास ऑटोमोबाइल्स शोरूम',
      advertiserPhone: '+91 98265 99001',
      advertiserWhatsapp: '919826599001',
      videoUrl: 'editorial_reel',
      videoDurationLabel: '0:42 वॉकअराउंड वीडियो',
      ctaLabel: 'ऑफर मूल्य पूछें',
      highlights: ['₹25,000 तक एक्सचेंज बोनस', 'स्पॉट लोन अप्रूवल (7.99% से)', 'फ्री 3 सर्विस एवं एक्सेसरीज़'],
      priceDisplay: '₹1,999/माह EMI',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'भोपाल / इंदौर',
      durationDays: 14,
      ...approvedMeta('correspondent', 'admin', -3, -2, 21),
      paymentRef: 'UPI-VN-952020',
      impressions: 12900,
      clicks: 318,
      inquiries: 29,
    }),
    make(21, {
      title: 'महिंद्रा 575 DI ट्रैक्टर व ट्रॉली अच्छी स्थिति में तुरंत बिक्री हेतु',
      description: '2021 मॉडल, नए पिछले टायर, किसान ओनर, सभी कागज़ात व NOC तैयार। खेती एवं ढुलाई कार्य के लिए एकदम उपयुक्त।',
      category: 'vehicles',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'पटेल कृषि यंत्र केंद्र',
      advertiserPhone: '+91 99260 33118',
      priceDisplay: '₹4.65 लाख',
      geoScope: 'district',
      stateId: 'madhya-pradesh',
      districtName: 'सीहोर',
      durationDays: 10,
      ...approvedMeta('reporter', 'editor', -2, -1, 14),
      paymentRef: 'CASH-VN-951021',
    }),

    // === 7. ELECTRONICS (image_text, video_text, pending) ===
    make(8, {
      title: 'नई इलेक्ट्रॉनिक्स व होम अप्लायंस मेगा शोरूम ओपनिंग ऑफर — 40% तक छूट',
      description: 'दीपोत्सव एवं नववर्ष विशेष सेल: टीवी, फ्रिज, वाशिंग मशीन व लैपटॉप पर शून्य डाउन पेमेंट और आकर्षक एक्सचेंज बोनस।',
      category: 'electronics',
      placement: 'sidebar',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'महाकाल इलेक्ट्रॉनिक्स हब',
      advertiserPhone: '+91 98261 44559',
      priceDisplay: '40% तक छूट',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'इंदौर',
      durationDays: 10,
      startDate: isoDays(0),
      endDate: isoDays(10),
      paymentStatus: 'paid_verified',
      paymentRef: 'UPI-VN-944019',
      commissionPayoutStatus: 'pending_approval',
      submittedByUid: 'staff-correspondent',
      submittedByName: 'वरिष्ठ विशेष संवाददाता (Senior Bureau)',
      submittedByEmail: 'correspondent@vartenora.com',
      submittedByRole: 'correspondent',
      submittedAt: isoDays(0),
      status: 'pending_review',
      factVerified: true,
      complianceChecked: false,
      impressions: 0,
      clicks: 0,
      inquiries: 0,
    }),
    make(22, {
      title: 'स्मार्ट 4K LED टीवी, लैपटॉप व CCTV सुरक्षा पैकेज — 1 दिन में इंस्टॉलेशन',
      description: 'घर, दुकान व ऑफिस हेतु 4-कैमरा HD नाइट विजन CCTV किट तथा ब्रांडेड इलेक्ट्रॉनिक्स पर GST बिल व वारंटी सुविधा।',
      category: 'electronics',
      placement: 'classified_only',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'टेकज़ोन डिजिटल स्टोर',
      advertiserPhone: '+91 98180 77420',
      ctaLabel: 'कोटेशन प्राप्त करें',
      highlights: ['मोबाइल लाइव व्यू CCTV सेटअप', '2 वर्ष ऑन-साइट वारंटी'],
      priceDisplay: '₹11,999 पैकेज',
      geoScope: 'national',
      stateId: 'maharashtra',
      districtName: 'पुणे / नागपुर',
      durationDays: 14,
      ...approvedMeta('reporter', 'editor', -2, -1, 18),
      paymentRef: 'UPI-VN-951022',
    }),

    // === 8. MATRIMONIAL (text) ===
    make(9, {
      title: 'सुशिक्षित इंजीनियर वर हेतु सुयोग्य वधु चाहिए (वैवाहिक परिचय)',
      description: 'प्रतिष्ठित परिवार, 28 वर्ष, एम.टेक, मल्टीनेशनल कंपनी बेंगलुरु में वरिष्ठ पद पर कार्यरत। संपर्क सायंकाल 6 से 9 बजे तक।',
      category: 'matrimonial',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'शर्मा परिवार (सत्यापित)',
      advertiserPhone: '+91 94240 22991',
      priceDisplay: 'सत्यापित प्रोफ़ाइल',
      geoScope: 'national',
      stateId: 'rajasthan',
      districtName: 'जयपुर',
      durationDays: 14,
      ...approvedMeta('correspondent', 'admin', -2, -1, 18),
      paymentRef: 'UPI-VN-933102',
    }),

    // === 9. LEGAL / TENDER (pending + live text) ===
    make(7, {
      title: 'नगर परिषद सड़क मरम्मत एवं स्ट्रीट लाइट निविदा सूचना (2026-27)',
      description: 'पंजीकृत ठेकेदारों से ऑनलाइन ई-टेंडर आमंत्रित हैं। अंतिम तिथि 15 दिन। विस्तृत नियम एवं शर्तें कार्यालयीन समय में देखें।',
      category: 'legal_tender',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: true,
      advertiserName: 'नगर परिषद निर्माण विभाग',
      advertiserPhone: '+91 75525 11002',
      priceDisplay: 'अनुमानित ₹48 लाख',
      geoScope: 'state',
      stateId: 'uttar-pradesh',
      districtName: 'लखनऊ',
      durationDays: 15,
      startDate: isoDays(0),
      endDate: isoDays(15),
      paymentStatus: 'advance_paid',
      paymentRef: 'CHQ-LP-88401',
      commissionPayoutStatus: 'pending_approval',
      submittedByUid: 'staff-reporter',
      submittedByName: 'क्षेत्रीय संवाददाता (Field Reporter)',
      submittedByEmail: 'reporter@vartenora.com',
      submittedByRole: 'reporter',
      submittedAt: isoDays(-1),
      status: 'pending_review',
      factVerified: false,
      complianceChecked: false,
      impressions: 0,
      clicks: 0,
      inquiries: 0,
    }),
    make(23, {
      title: 'सार्वजनिक निविदा सूचना: ग्रामीण पेयजल पाइपलाइन विस्तार कार्य (चरण-2)',
      description: 'श्रेणी A/B पंजीकृत फर्मों से मुहरबंद/ई-निविदाएं आमंत्रित। निविदा प्रपत्र वेबसाइट व जिला कार्यालय से प्राप्त करें।',
      category: 'legal_tender',
      placement: 'classified_only',
      adFormat: 'text',
      isFeatured: false,
      advertiserName: 'जनपद लोक निर्माण कार्यालय',
      advertiserPhone: '+91 75524 88109',
      priceDisplay: 'EMD ₹65,000',
      geoScope: 'state',
      stateId: 'madhya-pradesh',
      districtName: 'भोपाल',
      durationDays: 20,
      ...approvedMeta('correspondent', 'admin', -3, -2, 20),
      paymentRef: 'NEFT-VN-951023',
    }),

    // === 10. PUBLIC NOTICE (image_text + video_text) ===
    make(24, {
      title: 'अखिल भारतीय व्यापारी सम्मेलन एवं स्थानीय उद्योग सम्मान समारोह 2027',
      description: 'आगामी 15 तारीख को टाउन हॉल में उद्योगपतियों, स्टार्टअप्स व महिला उद्यमियों का महासम्मेलन। प्रवेश पंजीयन निःशुल्क।',
      category: 'public_notice',
      placement: 'classified_only',
      adFormat: 'image_text',
      isFeatured: false,
      advertiserName: 'चेंबर ऑफ कॉमर्स एंड ट्रेड',
      advertiserPhone: '+91 98260 55412',
      ctaLabel: 'निःशुल्क पास बुक करें',
      highlights: ['उत्कृष्ट व्यवसायी सम्मान समारोह', 'MSME ऋण व सब्सिडी मार्गदर्शन सत्र'],
      priceDisplay: 'निःशुल्क प्रवेश',
      geoScope: 'national',
      stateId: 'madhya-pradesh',
      districtName: 'भोपाल',
      durationDays: 14,
      ...approvedMeta('reporter', 'editor', -2, -1, 18),
      paymentRef: 'UPI-VN-951024',
    }),
  ];
}

function normalizeCampaign(raw: any): VigyapanCampaign {
  const adFormat: VigyapanAdFormat =
    raw.adFormat === 'image_text' || raw.adFormat === 'video_text' || raw.adFormat === 'text'
      ? raw.adFormat
      : raw.videoUrl
      ? 'video_text'
      : raw.imageUrl
      ? 'image_text'
      : 'text';
  return {
    ...raw,
    adFormat,
    imageUrl: sanitizeMediaUrl(raw.imageUrl, true),
    videoPosterUrl: sanitizeMediaUrl(raw.videoPosterUrl, true),
    targetUrl: sanitizeMediaUrl(raw.targetUrl, false),
  };
}

export function getAllVigyapan(): VigyapanCampaign[] {
  const seeded = buildSeededCampaigns();
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed
          .filter(
            (c: any) =>
              c &&
              typeof c === 'object' &&
              typeof c.id === 'string' &&
              typeof c.title === 'string' &&
              c.pricing &&
              typeof c.pricing === 'object' &&
              typeof c.status === 'string' &&
              typeof c.commissionPayoutStatus === 'string'
          )
          .map(normalizeCampaign);

        // Non-destructively upgrade old seeded ads missing new format/media fields and add new seed entries
        const seedById = new Map(seeded.map((s) => [s.id, s]));
        const seen = new Set<string>();
        const merged: VigyapanCampaign[] = valid.map((c) => {
          seen.add(c.id);
          const seed = seedById.get(c.id);
          if (seed && c.id.startsWith('vig-seed-')) {
            const wasEdited = Boolean(c.editCount && c.editCount > 0);
            if (wasEdited) return c;
            return {
              ...seed,
              ...c,
              adFormat: c.adFormat === 'text' && seed.adFormat !== 'text' ? seed.adFormat : c.adFormat,
              videoUrl: c.videoUrl || seed.videoUrl,
              videoDurationLabel: c.videoDurationLabel || seed.videoDurationLabel,
              ctaLabel: c.ctaLabel || seed.ctaLabel,
              highlights: c.highlights?.length ? c.highlights : seed.highlights,
              clicks: Math.max(c.clicks || 0, seed.clicks || 0),
              inquiries: Math.max(c.inquiries || 0, seed.inquiries || 0),
            };
          }
          return c;
        });

        for (const s of seeded) {
          if (!seen.has(s.id)) {
            merged.push(s);
          }
        }
        return merged;
      }
    }
  } catch {
    // ignore storage errors
  }
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage errors
  }
  return seeded;
}

function saveAllVigyapan(list: VigyapanCampaign[]): void {
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  emitUpdate();
}

export interface SubmitVigyapanInput {
  title: string;
  description: string;
  category: ClassifiedCategory;
  placement: VigyapanPlacement;
  adFormat?: VigyapanAdFormat;
  isFeatured: boolean;
  advertiserName: string;
  advertiserPhone: string;
  advertiserEmail?: string;
  advertiserWhatsapp?: string;
  targetUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  videoDurationLabel?: string;
  ctaLabel?: string;
  highlights?: string[];
  priceDisplay?: string;
  geoScope: 'national' | 'state' | 'district';
  stateId?: string;
  districtName?: string;
  blockName?: string;
  durationDays: number;
  paymentStatus: PaymentCollectionStatus;
  paymentRef?: string;
  submittedByUid: string;
  submittedByName: string;
  submittedByEmail: string;
  submittedByRole: UserRole;
  autoPublishIfSuperAdmin?: boolean;
  autoPublishIfAdmin?: boolean;
  replacedFromId?: string;
  replacedFromRef?: string;
}

export function submitVigyapan(input: SubmitVigyapanInput): VigyapanCampaign {
  const all = getAllVigyapan();
  const rateCard = getRateCard();
  const adFormat: VigyapanAdFormat = input.adFormat || 'text';
  const pricing = calculateVigyapanPricing(
    input.placement,
    input.category,
    input.durationDays,
    input.submittedByRole,
    rateCard,
    input.isFeatured,
    adFormat
  );

  const now = new Date();
  const end = new Date(now.getTime() + pricing.durationDays * 86400000);
  const seq = 100 + all.length + 1;
  const shouldAutoPublish = Boolean(
    (input.autoPublishIfSuperAdmin && input.submittedByRole === 'super_admin') ||
      (input.autoPublishIfAdmin && (input.submittedByRole === 'admin' || input.submittedByRole === 'super_admin'))
  );

  const safeHighlights = (input.highlights || [])
    .map((h) => h.trim())
    .filter(Boolean)
    .slice(0, 4);

  const safeVideoRaw = input.videoUrl?.trim() || '';
  const safeVideoUrl =
    adFormat === 'video_text'
      ? safeVideoRaw
        ? sanitizeMediaUrl(safeVideoRaw, false) || 'editorial_reel'
        : 'editorial_reel'
      : undefined;

  const record: VigyapanCampaign = {
    id: `vig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    referenceCode: `VN-AD-2026-${String(seq).padStart(4, '0')}`,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    placement: input.placement,
    adFormat,
    isFeatured: input.isFeatured,
    advertiserName: input.advertiserName.trim(),
    advertiserPhone: input.advertiserPhone.trim(),
    advertiserEmail: input.advertiserEmail?.trim() || undefined,
    advertiserWhatsapp: input.advertiserWhatsapp?.replace(/[^\d]/g, '') || undefined,
    targetUrl: sanitizeMediaUrl(input.targetUrl, false),
    imageUrl: sanitizeMediaUrl(input.imageUrl, true),
    videoUrl: safeVideoUrl,
    videoPosterUrl: sanitizeMediaUrl(input.videoPosterUrl, true),
    videoDurationLabel:
      adFormat === 'video_text'
        ? input.videoDurationLabel?.trim() || 'वीडियो स्पॉटलाइट'
        : undefined,
    ctaLabel: input.ctaLabel?.trim() || undefined,
    highlights: safeHighlights.length > 0 ? safeHighlights : undefined,
    priceDisplay: input.priceDisplay?.trim() || undefined,
    geoScope: input.geoScope,
    stateId: input.stateId || undefined,
    districtName: input.districtName?.trim() || undefined,
    blockName: input.blockName?.trim() || undefined,
    durationDays: pricing.durationDays,
    startDate: now.toISOString(),
    endDate: end.toISOString(),
    pricing,
    paymentStatus: input.paymentStatus,
    paymentRef: input.paymentRef?.trim() || undefined,
    commissionPayoutStatus: shouldAutoPublish ? 'payable' : 'pending_approval',
    submittedByUid: input.submittedByUid,
    submittedByName: input.submittedByName,
    submittedByEmail: input.submittedByEmail,
    submittedByRole: input.submittedByRole,
    submittedAt: now.toISOString(),
    status: shouldAutoPublish ? 'approved' : 'pending_review',
    factVerified: shouldAutoPublish,
    complianceChecked: shouldAutoPublish,
    endorsements: [],
    approvedByUid: shouldAutoPublish ? input.submittedByUid : undefined,
    approvedByName: shouldAutoPublish ? input.submittedByName : undefined,
    approvedByRole: shouldAutoPublish ? input.submittedByRole : undefined,
    approvedAt: shouldAutoPublish ? now.toISOString() : undefined,
    impressions: 0,
    clicks: 0,
    inquiries: 0,
    replacedFromId: input.replacedFromId,
    replacedFromRef: input.replacedFromRef,
    updatedAt: now.toISOString(),
  };

  saveAllVigyapan([record, ...all]);
  return record;
}

export function endorseVigyapan(
  id: string,
  reviewer: { uid: string; name: string; role: UserRole },
  note: string
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  const updated: VigyapanCampaign = {
    ...current,
    status: current.status === 'pending_review' ? 'endorsed' : current.status,
    endorsements: [
      ...current.endorsements,
      {
        byUid: reviewer.uid,
        byName: reviewer.name,
        byRole: reviewer.role,
        note: note.trim() || 'प्रारंभिक सत्यापन पूर्ण।',
        at: new Date().toISOString(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function approveAndPublishVigyapan(
  id: string,
  approver: { uid: string; name: string; role: UserRole },
  note?: string
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  if (!canApproveVigyapan(approver.role, current.submittedByRole)) {
    throw new Error('इस विज्ञापन को स्वीकृत करने हेतु आपके ऊपर के अधिकारी की अनुमति आवश्यक है।');
  }
  const now = new Date();
  const end = new Date(now.getTime() + current.durationDays * 86400000);
  const updated: VigyapanCampaign = {
    ...current,
    status: 'approved',
    factVerified: true,
    complianceChecked: true,
    startDate: now.toISOString(),
    endDate: end.toISOString(),
    approvedByUid: approver.uid,
    approvedByName: approver.name,
    approvedByRole: approver.role,
    approvedAt: now.toISOString(),
    reviewNote: note?.trim() || 'स्वीकृत एवं तुरंत लाइव प्रकाशित।',
    commissionPayoutStatus:
      current.pricing.commissionAmount > 0 && current.commissionPayoutStatus !== 'paid'
        ? 'payable'
        : current.commissionPayoutStatus,
    updatedAt: now.toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function requestRevisionVigyapan(
  id: string,
  reviewer: { uid: string; name: string; role: UserRole },
  note: string
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  const updated: VigyapanCampaign = {
    ...current,
    status: 'revision_requested',
    reviewNote: note.trim() || 'कृपया आवश्यक विवरण या भुगतान संदर्भ सुधारकर पुनः भेजें।',
    endorsements: [
      ...current.endorsements,
      {
        byUid: reviewer.uid,
        byName: reviewer.name,
        byRole: reviewer.role,
        note: `संशोधन अनुरोध: ${note.trim()}`,
        at: new Date().toISOString(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function rejectVigyapan(
  id: string,
  reviewer: { uid: string; name: string; role: UserRole },
  reason: string
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  const updated: VigyapanCampaign = {
    ...current,
    status: 'rejected',
    commissionPayoutStatus: 'held',
    reviewNote: reason.trim() || 'नीति मानकों के अनुरूप नहीं।',
    approvedByUid: reviewer.uid,
    approvedByName: reviewer.name,
    approvedByRole: reviewer.role,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function resubmitVigyapan(id: string): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const updated: VigyapanCampaign = {
    ...all[idx],
    status: 'pending_review',
    reviewNote: undefined,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export interface VigyapanActor {
  uid: string;
  name: string;
  email?: string;
  role: UserRole;
}

export interface UpdateVigyapanInput {
  title?: string;
  description?: string;
  category?: ClassifiedCategory;
  placement?: VigyapanPlacement;
  adFormat?: VigyapanAdFormat;
  isFeatured?: boolean;
  advertiserName?: string;
  advertiserPhone?: string;
  advertiserEmail?: string;
  advertiserWhatsapp?: string;
  targetUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  videoDurationLabel?: string;
  ctaLabel?: string;
  highlights?: string[];
  priceDisplay?: string;
  geoScope?: 'national' | 'state' | 'district';
  stateId?: string;
  districtName?: string;
  blockName?: string;
  durationDays?: number;
  startDate?: string;
  endDate?: string;
  paymentStatus?: PaymentCollectionStatus;
  paymentRef?: string;
  /** When true, resets startDate to now and sets endDate = now + durationDays */
  restartSchedule?: boolean;
}

function assertCanManage(current: VigyapanCampaign, actor: VigyapanActor): void {
  if (!canManageVigyapan(current, actor)) {
    throw new Error('इस विज्ञापन को बदलने या बंद करने की अनुमति केवल स्वामी (Owner), एडमिन या सुपर एडमिन को है।');
  }
}

export function updateVigyapan(
  id: string,
  updates: UpdateVigyapanInput,
  actor: VigyapanActor
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  assertCanManage(current, actor);

  const isPrivileged = actor.role === 'super_admin' || (actor.role === 'admin' && current.submittedByRole !== 'super_admin');
  const nextAdFormat: VigyapanAdFormat = updates.adFormat ?? current.adFormat ?? 'text';
  const nextCategory = updates.category ?? current.category;
  const nextPlacement = updates.placement ?? current.placement;
  const nextIsFeatured = updates.isFeatured ?? current.isFeatured;
  const nextDurationDays = Math.max(1, Math.min(365, Math.round(updates.durationDays ?? current.durationDays)));

  const rateCard = getRateCard();
  const pricing = calculateVigyapanPricing(
    nextPlacement,
    nextCategory,
    nextDurationDays,
    current.submittedByRole,
    rateCard,
    nextIsFeatured,
    nextAdFormat
  );

  const now = new Date();
  let nextStartDate = updates.startDate ?? current.startDate;
  let nextEndDate = updates.endDate ?? current.endDate;
  if (updates.restartSchedule) {
    nextStartDate = now.toISOString();
    nextEndDate = new Date(now.getTime() + nextDurationDays * 86400000).toISOString();
  } else if (updates.durationDays !== undefined && updates.durationDays !== current.durationDays && !updates.endDate) {
    const startMs = new Date(nextStartDate).getTime();
    const baseMs = Number.isFinite(startMs) ? startMs : now.getTime();
    nextEndDate = new Date(baseMs + nextDurationDays * 86400000).toISOString();
  }

  const nextHighlights =
    updates.highlights !== undefined
      ? updates.highlights.map((h) => h.trim()).filter(Boolean).slice(0, 4)
      : current.highlights;

  const rawVideoUrl = updates.videoUrl !== undefined ? updates.videoUrl.trim() : (current.videoUrl || '');
  const safeVideoUrl =
    nextAdFormat === 'video_text'
      ? rawVideoUrl
        ? sanitizeMediaUrl(rawVideoUrl, false) || 'editorial_reel'
        : 'editorial_reel'
      : undefined;

  const nextImageUrl =
    nextAdFormat === 'text'
      ? undefined
      : updates.imageUrl !== undefined
      ? sanitizeMediaUrl(updates.imageUrl, true)
      : current.imageUrl;

  const nextPosterUrl =
    nextAdFormat === 'video_text'
      ? updates.videoPosterUrl !== undefined
        ? sanitizeMediaUrl(updates.videoPosterUrl, true)
        : current.videoPosterUrl
      : undefined;

  // Non-admin owners editing a currently live ad route back to pending_review for verification
  let nextStatus: VigyapanApprovalStatus = current.status;
  let nextReviewNote = current.reviewNote;
  if (!isPrivileged && current.status === 'approved') {
    nextStatus = 'pending_review';
    nextReviewNote = `स्वामी (${actor.name}) द्वारा सामग्री बदली गई — पुनः अनुमोदन लंबित।`;
  } else if (isPrivileged && (current.status === 'expired' || current.status === 'revision_requested') && updates.restartSchedule) {
    nextStatus = 'approved';
    nextReviewNote = `अधिकारी (${actor.name}) द्वारा अपडेट एवं पुनः प्रकाशित।`;
  }

  const updated: VigyapanCampaign = {
    ...current,
    title: updates.title !== undefined ? updates.title.trim() : current.title,
    description: updates.description !== undefined ? updates.description.trim() : current.description,
    category: nextCategory,
    placement: nextPlacement,
    adFormat: nextAdFormat,
    isFeatured: nextIsFeatured,
    advertiserName: updates.advertiserName !== undefined ? updates.advertiserName.trim() : current.advertiserName,
    advertiserPhone: updates.advertiserPhone !== undefined ? updates.advertiserPhone.trim() : current.advertiserPhone,
    advertiserEmail: updates.advertiserEmail !== undefined ? updates.advertiserEmail.trim() || undefined : current.advertiserEmail,
    advertiserWhatsapp:
      updates.advertiserWhatsapp !== undefined
        ? updates.advertiserWhatsapp.replace(/[^\d]/g, '') || undefined
        : current.advertiserWhatsapp,
    targetUrl: updates.targetUrl !== undefined ? sanitizeMediaUrl(updates.targetUrl, false) : current.targetUrl,
    imageUrl: nextImageUrl,
    videoUrl: safeVideoUrl,
    videoPosterUrl: nextPosterUrl,
    videoDurationLabel:
      nextAdFormat === 'video_text'
        ? (updates.videoDurationLabel !== undefined ? updates.videoDurationLabel.trim() : current.videoDurationLabel) || 'वीडियो स्पॉटलाइट'
        : undefined,
    ctaLabel: updates.ctaLabel !== undefined ? updates.ctaLabel.trim() || undefined : current.ctaLabel,
    highlights: nextHighlights && nextHighlights.length > 0 ? nextHighlights : undefined,
    priceDisplay: updates.priceDisplay !== undefined ? updates.priceDisplay.trim() || undefined : current.priceDisplay,
    geoScope: updates.geoScope ?? current.geoScope,
    stateId:
      updates.geoScope === 'national'
        ? undefined
        : updates.stateId !== undefined
        ? updates.stateId || undefined
        : current.stateId,
    districtName: updates.districtName !== undefined ? updates.districtName.trim() || undefined : current.districtName,
    blockName: updates.blockName !== undefined ? updates.blockName.trim() || undefined : current.blockName,
    durationDays: nextDurationDays,
    startDate: nextStartDate,
    endDate: nextEndDate,
    pricing,
    paymentStatus: updates.paymentStatus ?? current.paymentStatus,
    paymentRef: updates.paymentRef !== undefined ? updates.paymentRef.trim() || undefined : current.paymentRef,
    status: nextStatus,
    reviewNote: nextReviewNote,
    updatedByUid: actor.uid,
    updatedByName: actor.name,
    updatedByRole: actor.role,
    editCount: (current.editCount || 0) + 1,
    updatedAt: now.toISOString(),
  };

  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function setVigyapanStatus(
  id: string,
  nextStatus: 'paused' | 'closed' | 'approved',
  actor: VigyapanActor,
  reason?: string
): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  assertCanManage(current, actor);

  if (nextStatus === 'approved' && !canApproveVigyapan(actor.role, current.submittedByRole)) {
    throw new Error('विज्ञापन को पुनः लाइव करने हेतु संपादक / एडमिन / सुपर एडमिन की अनुमति आवश्यक है।');
  }

  const now = new Date();
  let startDate = current.startDate;
  let endDate = current.endDate;
  if (nextStatus === 'approved' && new Date(current.endDate).getTime() < now.getTime()) {
    startDate = now.toISOString();
    endDate = new Date(now.getTime() + current.durationDays * 86400000).toISOString();
  }

  const updated: VigyapanCampaign = {
    ...current,
    status: nextStatus,
    startDate,
    endDate,
    closedAt: nextStatus === 'closed' ? now.toISOString() : undefined,
    closedByName: nextStatus === 'closed' ? actor.name : undefined,
    closedReason: nextStatus === 'closed' ? reason?.trim() || 'विज्ञापन बंद किया गया।' : undefined,
    reviewNote:
      nextStatus === 'paused'
        ? reason?.trim() || `${actor.name} द्वारा अस्थायी रूप से रोका गया।`
        : nextStatus === 'closed'
        ? reason?.trim() || `${actor.name} द्वारा बंद किया गया।`
        : `${actor.name} द्वारा पुनः लाइव किया गया।`,
    updatedByUid: actor.uid,
    updatedByName: actor.name,
    updatedByRole: actor.role,
    editCount: (current.editCount || 0) + 1,
    updatedAt: now.toISOString(),
  };

  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function renewVigyapan(
  id: string,
  durationDays: number,
  actor: VigyapanActor,
  paymentRef?: string
): VigyapanCampaign {
  const safeDays = Math.max(1, Math.min(365, Math.round(durationDays || 7)));
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const current = all[idx];
  assertCanManage(current, actor);

  const canDirectApprove = canApproveVigyapan(actor.role, current.submittedByRole);
  const now = new Date();
  const rateCard = getRateCard();
  const pricing = calculateVigyapanPricing(
    current.placement,
    current.category,
    safeDays,
    current.submittedByRole,
    rateCard,
    current.isFeatured,
    current.adFormat || 'text'
  );

  const updated: VigyapanCampaign = {
    ...current,
    durationDays: safeDays,
    startDate: now.toISOString(),
    endDate: new Date(now.getTime() + safeDays * 86400000).toISOString(),
    pricing,
    paymentRef: paymentRef?.trim() || current.paymentRef,
    paymentStatus: paymentRef?.trim() ? 'advance_paid' : current.paymentStatus,
    status: canDirectApprove ? 'approved' : 'pending_review',
    closedAt: undefined,
    closedByName: undefined,
    closedReason: undefined,
    approvedByUid: canDirectApprove ? actor.uid : current.approvedByUid,
    approvedByName: canDirectApprove ? actor.name : current.approvedByName,
    approvedByRole: canDirectApprove ? actor.role : current.approvedByRole,
    approvedAt: canDirectApprove ? now.toISOString() : current.approvedAt,
    reviewNote: canDirectApprove
      ? `${actor.name} द्वारा ${safeDays} दिन के लिए नवीनीकृत एवं लाइव किया गया।`
      : `${actor.name} द्वारा ${safeDays} दिन नवीनीकरण अनुरोध भेजा गया।`,
    updatedByUid: actor.uid,
    updatedByName: actor.name,
    updatedByRole: actor.role,
    editCount: (current.editCount || 0) + 1,
    updatedAt: now.toISOString(),
  };

  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function replaceVigyapanInSlot(
  oldId: string,
  newInput: SubmitVigyapanInput,
  actor: VigyapanActor
): { closedOld: VigyapanCampaign; createdNew: VigyapanCampaign } {
  const all = getAllVigyapan();
  const oldIdx = all.findIndex((c) => c.id === oldId);
  if (oldIdx < 0) throw new Error('पुराना विज्ञापन नहीं मिला।');
  const oldCampaign = all[oldIdx];
  assertCanManage(oldCampaign, actor);

  const createdNew = submitVigyapan({
    ...newInput,
    placement: newInput.placement || oldCampaign.placement,
    replacedFromId: oldCampaign.id,
    replacedFromRef: oldCampaign.referenceCode,
    autoPublishIfSuperAdmin: actor.role === 'super_admin',
    autoPublishIfAdmin: actor.role === 'admin' && oldCampaign.submittedByRole !== 'super_admin',
  });

  // Reload list because submitVigyapan saved createdNew at the top
  const freshAll = getAllVigyapan();
  const idx = freshAll.findIndex((c) => c.id === oldId);
  const nowIso = new Date().toISOString();
  const closedOld: VigyapanCampaign = {
    ...freshAll[idx],
    status: 'closed',
    closedAt: nowIso,
    closedByName: actor.name,
    closedReason: `इस स्थान पर नया विज्ञापन ${createdNew.referenceCode} लगाया गया।`,
    replacedById: createdNew.id,
    replacedByRef: createdNew.referenceCode,
    reviewNote: `नया विज्ञापन ${createdNew.referenceCode} प्रतिस्थापित (Replaced) किया गया।`,
    updatedByUid: actor.uid,
    updatedByName: actor.name,
    updatedByRole: actor.role,
    editCount: (freshAll[idx].editCount || 0) + 1,
    updatedAt: nowIso,
  };
  freshAll[idx] = closedOld;
  saveAllVigyapan(freshAll);

  return { closedOld, createdNew };
}

export function togglePauseVigyapan(id: string, actor?: VigyapanActor): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const cur = all[idx];
  const nextStatus = cur.status === 'approved' ? 'paused' : 'approved';
  if (actor) {
    return setVigyapanStatus(id, nextStatus, actor);
  }
  const updated: VigyapanCampaign = {
    ...cur,
    status: nextStatus,
    editCount: (cur.editCount || 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function markCommissionPaid(id: string, payoutRef: string): VigyapanCampaign {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('विज्ञापन नहीं मिला।');
  const updated: VigyapanCampaign = {
    ...all[idx],
    commissionPayoutStatus: 'paid',
    commissionPaidRef: payoutRef.trim() || `PAY-${Date.now()}`,
    commissionPaidAt: new Date().toISOString(),
    paymentStatus: 'paid_verified',
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllVigyapan(all);
  return updated;
}

export function deleteVigyapan(id: string): void {
  const all = getAllVigyapan().filter((c) => c.id !== id);
  saveAllVigyapan(all);
}

export function getLiveAdsForPlacement(
  placement: VigyapanPlacement,
  stateId?: string
): VigyapanCampaign[] {
  const now = Date.now();
  const all = getAllVigyapan().filter((c) => {
    if (!isVigyapanLive(c, now)) return false;
    if (c.placement !== placement) return false;
    if (stateId && stateId !== 'national' && c.geoScope !== 'national' && c.stateId && c.stateId !== stateId) {
      return false;
    }
    return true;
  });
  return all.sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
    return new Date(b.updatedAt || b.approvedAt || b.submittedAt).getTime() - new Date(a.updatedAt || a.approvedAt || a.submittedAt).getTime();
  });
}

export function getPublishedClassifieds(): VigyapanCampaign[] {
  const now = Date.now();
  const formatWeight: Record<VigyapanAdFormat, number> = {
    video_text: 3,
    image_text: 2,
    text: 1,
  };
  return getAllVigyapan()
    .filter((c) => isVigyapanLive(c, now))
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
      const fw = (formatWeight[b.adFormat] || 1) - (formatWeight[a.adFormat] || 1);
      if (fw !== 0) return fw;
      return new Date(b.approvedAt || b.submittedAt).getTime() - new Date(a.approvedAt || a.submittedAt).getTime();
    });
}

export { getEffectiveVigyapanStatus };

export function recordVigyapanClick(id: string): void {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], clicks: (all[idx].clicks || 0) + 1 };
    try {
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore storage errors
    }
  }
}

export function recordVigyapanInquiry(id: string): void {
  const all = getAllVigyapan();
  const idx = all.findIndex((c) => c.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], inquiries: (all[idx].inquiries || 0) + 1 };
    try {
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore storage errors
    }
  }
}

export interface VigyapanFinancialSummary {
  totalAds: number;
  liveAds: number;
  pendingAds: number;
  endorsedAds: number;
  revisionAds: number;
  rejectedAds: number;
  pausedAds: number;
  closedAds: number;
  expiredAds: number;
  grossRevenue: number;
  baseRevenue: number;
  gstCollected: number;
  totalCommission: number;
  commissionPayable: number;
  commissionPaid: number;
  netPortalEarnings: number;
  totalImpressions: number;
  totalClicks: number;
  totalInquiries: number;
}

export function getVigyapanFinancialSummary(list: VigyapanCampaign[] = getAllVigyapan()): VigyapanFinancialSummary {
  const summary: VigyapanFinancialSummary = {
    totalAds: list.length,
    liveAds: 0,
    pendingAds: 0,
    endorsedAds: 0,
    revisionAds: 0,
    rejectedAds: 0,
    pausedAds: 0,
    closedAds: 0,
    expiredAds: 0,
    grossRevenue: 0,
    baseRevenue: 0,
    gstCollected: 0,
    totalCommission: 0,
    commissionPayable: 0,
    commissionPaid: 0,
    netPortalEarnings: 0,
    totalImpressions: 0,
    totalClicks: 0,
    totalInquiries: 0,
  };

  for (const c of list) {
    const effStatus = getEffectiveVigyapanStatus(c);
    if (effStatus === 'approved') summary.liveAds += 1;
    else if (effStatus === 'pending_review') summary.pendingAds += 1;
    else if (effStatus === 'endorsed') summary.endorsedAds += 1;
    else if (effStatus === 'revision_requested') summary.revisionAds += 1;
    else if (effStatus === 'rejected') summary.rejectedAds += 1;
    else if (effStatus === 'paused') summary.pausedAds += 1;
    else if (effStatus === 'closed') summary.closedAds += 1;
    else if (effStatus === 'expired') summary.expiredAds += 1;

    summary.totalImpressions += Math.max(0, safeFinite(c.impressions, 0));
    summary.totalClicks += Math.max(0, safeFinite(c.clicks, 0));
    summary.totalInquiries += Math.max(0, safeFinite(c.inquiries, 0));

    if (effStatus !== 'rejected') {
      const gross = Math.max(0, safeFinite(c.pricing?.grossTotal, 0));
      const base = Math.max(0, safeFinite(c.pricing?.baseAmount, 0));
      const gst = Math.max(0, safeFinite(c.pricing?.gstAmount, 0));
      const commission = Math.max(0, safeFinite(c.pricing?.commissionAmount, 0));
      const net = Math.max(0, safeFinite(c.pricing?.netPortalRevenue, 0));

      summary.grossRevenue += gross;
      summary.baseRevenue += base;
      summary.gstCollected += gst;
      summary.totalCommission += commission;
      summary.netPortalEarnings += net;
      if (c.commissionPayoutStatus === 'payable') summary.commissionPayable += commission;
      if (c.commissionPayoutStatus === 'paid') summary.commissionPaid += commission;
    }
  }
  return summary;
}

export function exportVigyapanCsv(list: VigyapanCampaign[] = getAllVigyapan()): string {
  const headers = [
    'Ref',
    'Title',
    'Category',
    'AdFormat',
    'Placement',
    'Advertiser',
    'Phone',
    'GeoScope',
    'District',
    'DurationDays',
    'BaseAmount_INR',
    'GST_INR',
    'GrossTotal_INR',
    'CommissionPct',
    'Commission_INR',
    'NetPortal_INR',
    'Submitter',
    'SubmitterRole',
    'Status',
    'PayoutStatus',
    'ApprovedBy',
    'PaymentRef',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = list.map((c) =>
    [
      c.referenceCode,
      c.title,
      c.category,
      c.adFormat || 'text',
      c.placement,
      c.advertiserName,
      c.advertiserPhone,
      c.geoScope,
      c.districtName || '',
      c.durationDays,
      c.pricing.baseAmount,
      c.pricing.gstAmount,
      c.pricing.grossTotal,
      c.pricing.commissionRatePct,
      c.pricing.commissionAmount,
      c.pricing.netPortalRevenue,
      c.submittedByName,
      c.submittedByRole,
      getEffectiveVigyapanStatus(c),
      c.commissionPayoutStatus,
      c.approvedByName || '',
      c.paymentRef || '',
    ]
      .map(esc)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
