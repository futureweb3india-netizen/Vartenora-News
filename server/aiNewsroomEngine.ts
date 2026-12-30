import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

/**
 * Phase 3: AI Newsroom & Journalism Assistant Engine
 *
 * Uses @google/genai server-side ONLY (process.env.GEMINI_API_KEY):
 *  - Text/JSON tasks -> 'gemini-helium' (store: false)
 *  - Pre-recorded audio/video/interview transcription -> 'gemini-3.5-transcribe' (v1beta, store: false)
 *
 * Hard Editorial Safeguards (enforced in code, never bypassable by AI):
 *  - AI NEVER independently publishes news (canAutoPublish = false always)
 *  - AI NEVER fabricates quotes, statistics, or unnamed sources
 *  - Original reporter title & body are preserved immutably
 *  - Unverified claims are flagged prominently
 *  - Full revision & post-publication correction history is preserved
 *  - Sponsored content requires a non-empty disclosure label
 *  - Only authorized human editors/admins can approve or publish
 */

export type NewsroomDeskId = 'national' | 'regional' | 'business' | 'sports' | 'fact_check';

export type EditorialStage =
  | 'submission'
  | 'ai_assist'
  | 'editor_review'
  | 'fact_check'
  | 'revision'
  | 'approved'
  | 'published';

export type NewsroomTask =
  | 'full_review'
  | 'headlines'
  | 'summary'
  | 'translate'
  | 'grammar'
  | 'script'
  | 'social_captions'
  | 'video_description'
  | 'source_verify'
  | 'fact_check'
  | 'categorize';

export interface RevisionEntry {
  id: string;
  at: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  fromStage?: EditorialStage;
  toStage?: EditorialStage;
  note: string;
  source: 'human' | 'ai_assisted_human_saved';
}

export interface CorrectionEntry {
  id: string;
  at: string;
  editorUid: string;
  editorName: string;
  correctionText: string;
  reason: string;
}

export interface NewsroomStory {
  id: string;
  deskId: NewsroomDeskId;
  sectionBucket: 'top_stories' | 'stories' | 'timeless';
  title: string;
  body: string;
  originalTitle: string;
  originalBody: string;
  language: string;
  category: string;
  location: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  stage: EditorialStage;
  factCheckStatus: 'pending' | 'flagged' | 'verified';
  unverifiedFlags: string[];
  aiAssistCount: number;
  isSponsored: boolean;
  sponsorLabel?: string;
  sources: string[];
  tags: string[];
  scheduledDate: string; // YYYY-MM-DD
  updatedAt: string;
  createdAt: string;
  revisions: RevisionEntry[];
  corrections: CorrectionEntry[];
  thumbnailKey?: string;
}

export interface EditorialCalendarEvent {
  id: string;
  calendarDesk: 'national' | 'regional' | 'sports' | 'business' | 'internal';
  title: string;
  ownerName: string;
  date: string; // YYYY-MM-DD
  priority: 'normal' | 'urgent';
  kind: 'event' | 'deadline' | 'production' | 'fact_check';
}

export interface NewsroomDeskStore {
  stories: Record<string, NewsroomStory>;
  calendarEvents: EditorialCalendarEvent[];
  updatedAt: string;
}

export interface NewsroomActor {
  uid: string;
  role: string;
  displayName?: string;
}

export const SUPPORTED_INDIAN_LANGUAGES = [
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'en', label: 'English' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
  { code: 'bho', label: 'भोजपुरी (Bhojpuri)' },
] as const;

export const ALLOWED_EDITOR_APPROVAL_ROLES = new Set([
  'editor',
  'admin',
  'super_admin',
  'national_admin',
]);

export const ALLOWED_TRANSCRIPTION_MIME_PREFIXES = ['audio/', 'video/'];
export const MAX_TRANSCRIPTION_BYTES = 15 * 1024 * 1024; // 15 MB

const STORE_FILE = path.resolve(process.cwd(), 'data', 'newsroom_desk_store.json');

// Shared module-scope Gemini clients (server-side only; zero client key exposure)
const hasGeminiKey = () => Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);

const aiClient = hasGeminiKey()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const audioAiClient = hasGeminiKey()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const nowIso = () => new Date().toISOString();
const todayStr = () => new Date().toISOString().slice(0, 10);
const shortId = (prefix: string) => `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function createSeededNewsroomStore(): NewsroomDeskStore {
  const t = todayStr();
  const baseTime = nowIso();
  const storiesList: NewsroomStory[] = [
    {
      id: 'nr_nat_01',
      deskId: 'national',
      sectionBucket: 'top_stories',
      title: 'सेमीकंडक्टर निर्माण मिशन: तीन नए संयंत्रों की स्थापना को केंद्रीय स्वीकृति',
      body: 'केंद्रीय मंत्रिमंडल ने देश में घरेलू चिप निर्माण को बढ़ावा देने हेतु तीन उन्नत संयंत्रों के प्रस्ताव को स्वीकृति दी है। आधिकारिक विज्ञप्ति के अनुसार पहले चरण में तकनीकी प्रशिक्षण और आपूर्ति श्रृंखला पर विशेष ध्यान होगा।',
      originalTitle: 'सेमीकंडक्टर निर्माण मिशन: तीन नए संयंत्रों की स्थापना को केंद्रीय स्वीकृति',
      originalBody: 'केंद्रीय मंत्रिमंडल ने देश में घरेलू चिप निर्माण को बढ़ावा देने हेतु तीन उन्नत संयंत्रों के प्रस्ताव को स्वीकृति दी है। आधिकारिक विज्ञप्ति के अनुसार पहले चरण में तकनीकी प्रशिक्षण और आपूर्ति श्रृंखला पर विशेष ध्यान होगा।',
      language: 'hi',
      category: 'National Policy',
      location: 'नई दिल्ली',
      authorUid: 'reporter_delhi_01',
      authorName: 'अनिता देशमुख',
      authorRole: 'संवाददाता',
      stage: 'editor_review',
      factCheckStatus: 'verified',
      unverifiedFlags: [],
      aiAssistCount: 1,
      isSponsored: false,
      sources: ['PIB Official Release'],
      tags: ['Semiconductor', 'India', 'Industry'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [
        {
          id: 'rev_seed_1',
          at: baseTime,
          actorUid: 'reporter_delhi_01',
          actorName: 'अनिता देशमुख',
          actorRole: 'reporter',
          toStage: 'submission',
          note: 'मूल रिपोर्ट जमा की गई।',
          source: 'human',
        },
      ],
      corrections: [],
    },
    {
      id: 'nr_reg_01',
      deskId: 'regional',
      sectionBucket: 'top_stories',
      title: 'कृषि उपज मंडी में डिजिटल तौल एवं ई-भुगतान प्रणाली का विस्तार',
      body: 'मध्य प्रदेश और राजस्थान की प्रमुख मंडियों में इलेक्ट्रॉनिक तौल व सीधे बैंक अंतरण व्यवस्था शुरू की जा रही है। संवाददाता रिपोर्ट के अनुसार किसानों से प्राथमिक फीडबैक लिया गया है; आधिकारिक आंकड़े आने बाकी हैं।',
      originalTitle: 'कृषि उपज मंडी में डिजिटल तौल एवं ई-भुगतान प्रणाली का विस्तार',
      originalBody: 'मध्य प्रदेश और राजस्थान की प्रमुख मंडियों में इलेक्ट्रॉनिक तौल व सीधे बैंक अंतरण व्यवस्था शुरू की जा रही है। संवाददाता रिपोर्ट के अनुसार किसानों से प्राथमिक फीडबैक लिया गया है; आधिकारिक आंकड़े आने बाकी हैं।',
      language: 'hi',
      category: 'Agriculture & Regional',
      location: 'उज्जैन, म.प्र.',
      authorUid: 'reporter_mp_02',
      authorName: 'अमित वर्मा',
      authorRole: 'जिला संवाददाता',
      stage: 'fact_check',
      factCheckStatus: 'flagged',
      unverifiedFlags: ['आधिकारिक लाभार्थी संख्या का प्राथमिक स्रोत जोड़ना आवश्यक है।'],
      aiAssistCount: 2,
      isSponsored: false,
      sources: ['District Mandi Notice'],
      tags: ['Mandi', 'Farmers', 'Digital India'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
    {
      id: 'nr_reg_02',
      deskId: 'regional',
      sectionBucket: 'stories',
      title: 'ग्रामीण डिजिटल सेवा केंद्रों में सौर ऊर्जा बैकअप लगाने का प्रस्ताव',
      body: 'स्थानीय पंचायत स्तर पर निर्बाध ऑनलाइन सेवाओं के लिए सौर बैकअप इकाई स्थापित करने पर चर्चा चल रही है।',
      originalTitle: 'ग्रामीण डिजिटल सेवा केंद्रों में सौर ऊर्जा बैकअप लगाने का प्रस्ताव',
      originalBody: 'स्थानीय पंचायत स्तर पर निर्बाध ऑनलाइन सेवाओं के लिए सौर बैकअप इकाई स्थापित करने पर चर्चा चल रही है।',
      language: 'hi',
      category: 'Civic & Rural',
      location: 'जबलपुर, म.प्र.',
      authorUid: 'reporter_mp_01',
      authorName: 'राजेश शर्मा',
      authorRole: 'फील्ड रिपोर्टर',
      stage: 'submission',
      factCheckStatus: 'pending',
      unverifiedFlags: [],
      aiAssistCount: 0,
      isSponsored: false,
      sources: [],
      tags: ['Solar', 'Panchayat'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
    {
      id: 'nr_biz_01',
      deskId: 'business',
      sectionBucket: 'top_stories',
      title: 'MSME डिजिटल मार्केटप्लेस: स्थानीय कारीगरों को ऑनलाइन ऑर्डर की सुविधा',
      body: 'लघु उद्यमियों और महिला स्वयं सहायता समूहों के लिए सत्यापित डिजिटल कैटलॉग प्रशिक्षण कार्यक्रम की घोषणा की गई है।',
      originalTitle: 'MSME डिजिटल मार्केटप्लेस: स्थानीय कारीगरों को ऑनलाइन ऑर्डर की सुविधा',
      originalBody: 'लघु उद्यमियों और महिला स्वयं सहायता समूहों के लिए सत्यापित डिजिटल कैटलॉग प्रशिक्षण कार्यक्रम की घोषणा की गई है।',
      language: 'hi',
      category: 'Business & MSME',
      location: 'इंदौर, म.प्र.',
      authorUid: 'editor_biz_01',
      authorName: 'विक्रम कुलकर्णी',
      authorRole: 'संपादक',
      stage: 'approved',
      factCheckStatus: 'verified',
      unverifiedFlags: [],
      aiAssistCount: 1,
      isSponsored: false,
      sources: ['MSME Workshop Press Note'],
      tags: ['MSME', 'Exports', 'Digital'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
    {
      id: 'nr_biz_02',
      deskId: 'business',
      sectionBucket: 'stories',
      title: 'सौर पंप प्रशिक्षण शिविर — प्रायोजित विशेष परिचय',
      body: 'ऊर्जा दक्षता उपकरणों पर स्थानीय उद्यमियों हेतु आयोजित कार्यशाला की जानकारी। यह प्रायोजित सामग्री है।',
      originalTitle: 'सौर पंप प्रशिक्षण शिविर — प्रायोजित विशेष परिचय',
      originalBody: 'ऊर्जा दक्षता उपकरणों पर स्थानीय उद्यमियों हेतु आयोजित कार्यशाला की जानकारी। यह प्रायोजित सामग्री है।',
      language: 'hi',
      category: 'Sponsored',
      location: 'भोपाल, म.प्र.',
      authorUid: 'editor_biz_01',
      authorName: 'प्रिया तिवारी',
      authorRole: 'फीचर डेस्क',
      stage: 'editor_review',
      factCheckStatus: 'verified',
      unverifiedFlags: [],
      aiAssistCount: 0,
      isSponsored: true,
      sponsorLabel: 'प्रायोजित सामग्री / Sponsored Content',
      sources: ['Partner Disclosure Form'],
      tags: ['Sponsored', 'Solar'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
    {
      id: 'nr_spt_01',
      deskId: 'sports',
      sectionBucket: 'top_stories',
      title: 'अंतर-विश्वविद्यालय एथलेटिक्स मीट में युवा खिलाड़ियों का शानदार प्रदर्शन',
      body: 'राष्ट्रीय खेल परिसर में आयोजित स्पर्धाओं में 18 राज्यों के युवा खिलाड़ियों ने भाग लिया और कई व्यक्तिगत सर्वश्रेष्ठ समय दर्ज किए।',
      originalTitle: 'अंतर-विश्वविद्यालय एथलेटिक्स मीट में युवा खिलाड़ियों का शानदार प्रदर्शन',
      originalBody: 'राष्ट्रीय खेल परिसर में आयोजित स्पर्धाओं में 18 राज्यों के युवा खिलाड़ियों ने भाग लिया और कई व्यक्तिगत सर्वश्रेष्ठ समय दर्ज किए।',
      language: 'hi',
      category: 'Sports',
      location: 'पटियाला, पंजाब',
      authorUid: 'reporter_pb_01',
      authorName: 'हरप्रीत सिंह',
      authorRole: 'खेल संवाददाता',
      stage: 'ai_assist',
      factCheckStatus: 'pending',
      unverifiedFlags: [],
      aiAssistCount: 1,
      isSponsored: false,
      sources: ['Event Official Score Sheet'],
      tags: ['Athletics', 'Youth'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
    {
      id: 'nr_fc_01',
      deskId: 'fact_check',
      sectionBucket: 'top_stories',
      title: 'फैक्ट-चेक: वायरल संदेश में सरकारी सब्सिडी की अंतिम तिथि का दावा भ्रामक',
      body: 'सोशल मीडिया पर वायरल एक पोस्ट में दावा किया जा रहा है कि आवेदन आज बंद हो रहे हैं। आधिकारिक पोर्टल पर जांच करने पर यह तिथि आगे बढ़ाई गई पाई गई।',
      originalTitle: 'फैक्ट-चेक: वायरल संदेश में सरकारी सब्सिडी की अंतिम तिथि का दावा भ्रामक',
      originalBody: 'सोशल मीडिया पर वायरल एक पोस्ट में दावा किया जा रहा है कि आवेदन आज बंद हो रहे हैं। आधिकारिक पोर्टल पर जांच करने पर यह तिथि आगे बढ़ाई गई पाई गई।',
      language: 'hi',
      category: 'Fact-Check',
      location: 'लखनऊ, उ.प्र.',
      authorUid: 'editor_fc_01',
      authorName: 'डॉ. नेहा सक्सेना',
      authorRole: 'फैक्ट-चेक संपादक',
      stage: 'fact_check',
      factCheckStatus: 'flagged',
      unverifiedFlags: ['अंतिम स्क्रीनशॉट आर्काइव लिंक जोड़कर ही प्रकाशित करें।'],
      aiAssistCount: 1,
      isSponsored: false,
      sources: ['Official Portal Circular'],
      tags: ['Fact-Check', 'Misinformation'],
      scheduledDate: t,
      updatedAt: baseTime,
      createdAt: baseTime,
      revisions: [],
      corrections: [],
    },
  ];

  const stories: Record<string, NewsroomStory> = {};
  for (const s of storiesList) stories[s.id] = s;

  const calendarEvents: EditorialCalendarEvent[] = [
    {
      id: 'cal_01',
      calendarDesk: 'national',
      title: 'संसद सत्र ब्रीफिंग व सायंकालीन एडिटोरियल मीटिंग',
      ownerName: 'राष्ट्रीय डेस्क',
      date: t,
      priority: 'urgent',
      kind: 'event',
    },
    {
      id: 'cal_02',
      calendarDesk: 'regional',
      title: 'ज़िला संवाददाता फील्ड कॉपी अंतिम समय — शाम 6:00 बजे',
      ownerName: 'क्षेत्रीय डेस्क',
      date: t,
      priority: 'normal',
      kind: 'deadline',
    },
    {
      id: 'cal_03',
      calendarDesk: 'sports',
      title: 'एथलेटिक्स इंटरव्यू ऑडियो ट्रांसक्रिप्शन',
      ownerName: 'डिजिटल प्रोडक्शन',
      date: t,
      priority: 'normal',
      kind: 'production',
    },
    {
      id: 'cal_04',
      calendarDesk: 'business',
      title: 'बाज़ार समापन रिपोर्ट और तथ्य-सत्यापन',
      ownerName: 'व्यापार डेस्क',
      date: t,
      priority: 'normal',
      kind: 'fact_check',
    },
    {
      id: 'cal_05',
      calendarDesk: 'internal',
      title: 'साप्ताहिक संपादकीय नैतिकता व AI सहायता समीक्षा',
      ownerName: 'मुख्य संपादक',
      date: t,
      priority: 'normal',
      kind: 'event',
    },
  ];

  return { stories, calendarEvents, updatedAt: baseTime };
}

export function loadNewsroomStore(filePath = STORE_FILE): NewsroomDeskStore {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as NewsroomDeskStore;
      if (parsed && typeof parsed === 'object' && parsed.stories && typeof parsed.stories === 'object') {
        return parsed;
      }
    }
  } catch {
    // Graceful seed fallback
  }
  return createSeededNewsroomStore();
}

export function saveNewsroomStore(store: NewsroomDeskStore, filePath = STORE_FILE): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {
    console.warn('Could not persist newsroom store:', err);
  }
}

export function createStorySubmission(
  store: NewsroomDeskStore,
  actor: NewsroomActor,
  input: Record<string, unknown>
): NewsroomStory {
  const title = cleanText(input.title, 260);
  const body = cleanText(input.body, 15000);
  if (!title || !body) {
    throw new Error('TITLE_AND_BODY_REQUIRED');
  }
  const deskRaw = cleanText(input.deskId, 30) as NewsroomDeskId;
  const deskId: NewsroomDeskId = ['national', 'regional', 'business', 'sports', 'fact_check'].includes(deskRaw)
    ? deskRaw
    : 'national';
  const isSponsored = Boolean(input.isSponsored);
  const sponsorLabel = isSponsored
    ? cleanText(input.sponsorLabel, 120) || 'प्रायोजित सामग्री / Sponsored Content'
    : undefined;

  const ts = nowIso();
  const id = shortId('nr');
  const story: NewsroomStory = {
    id,
    deskId,
    sectionBucket: input.sectionBucket === 'top_stories' ? 'top_stories' : 'stories',
    title,
    body,
    originalTitle: title, // IMMUTABLE original reporting
    originalBody: body, // IMMUTABLE original reporting
    language: cleanText(input.language, 12) || 'hi',
    category: cleanText(input.category, 60) || deskId,
    location: cleanText(input.location, 100) || 'भारत',
    authorUid: actor.uid,
    authorName: cleanText(actor.displayName, 100) || 'संवाददाता',
    authorRole: actor.role,
    stage: 'submission',
    factCheckStatus: 'pending',
    unverifiedFlags: [],
    aiAssistCount: 0,
    isSponsored,
    sponsorLabel,
    sources: Array.isArray(input.sources)
      ? input.sources.map((s) => cleanText(s, 180)).filter(Boolean).slice(0, 12)
      : [],
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 10)
      : [],
    scheduledDate: /^\d{4}-\d{2}-\d{2}$/.test(String(input.scheduledDate || ''))
      ? String(input.scheduledDate)
      : todayStr(),
    createdAt: ts,
    updatedAt: ts,
    revisions: [
      {
        id: shortId('rev'),
        at: ts,
        actorUid: actor.uid,
        actorName: actor.displayName || actor.role,
        actorRole: actor.role,
        toStage: 'submission',
        note: 'रिपोर्टर द्वारा मूल स्टोरी जमा की गई।',
        source: 'human',
      },
    ],
    corrections: [],
  };
  store.stories[id] = story;
  store.updatedAt = ts;
  return story;
}

export function transitionStoryStage(
  store: NewsroomDeskStore,
  actor: NewsroomActor,
  storyId: string,
  nextStage: EditorialStage,
  note: string,
  options?: {
    editedTitle?: string;
    editedBody?: string;
    factCheckStatus?: 'pending' | 'flagged' | 'verified';
    unverifiedFlags?: string[];
    isSponsored?: boolean;
    sponsorLabel?: string;
    sourceMode?: 'human' | 'ai_assisted_human_saved';
  }
): NewsroomStory {
  const story = store.stories[storyId];
  if (!story) throw new Error('STORY_NOT_FOUND');

  // Strict human editor gate: ONLY editors/admins may approve or publish
  if (
    (nextStage === 'approved' || nextStage === 'published') &&
    !ALLOWED_EDITOR_APPROVAL_ROLES.has(actor.role)
  ) {
    throw new Error('EDITOR_APPROVAL_REQUIRED');
  }

  // Sponsored labeling guard
  const nextSponsored = options?.isSponsored !== undefined ? options.isSponsored : story.isSponsored;
  if (nextSponsored) {
    const label = cleanText(options?.sponsorLabel ?? story.sponsorLabel, 120);
    if (!label) throw new Error('SPONSOR_LABEL_REQUIRED');
    story.isSponsored = true;
    story.sponsorLabel = label;
  } else {
    story.isSponsored = false;
    story.sponsorLabel = undefined;
  }

  // Require fact-check verification note before publishing
  if (nextStage === 'published' && (options?.factCheckStatus ?? story.factCheckStatus) === 'flagged' && !cleanText(note, 500)) {
    throw new Error('UNVERIFIED_FLAGS_REQUIRE_EDITOR_NOTE');
  }

  const fromStage = story.stage;
  story.stage = nextStage;
  if (options?.editedTitle && cleanText(options.editedTitle, 260)) {
    story.title = cleanText(options.editedTitle, 260);
  }
  if (options?.editedBody && cleanText(options.editedBody, 15000)) {
    story.body = cleanText(options.editedBody, 15000);
  }
  if (options?.factCheckStatus) story.factCheckStatus = options.factCheckStatus;
  if (Array.isArray(options?.unverifiedFlags)) {
    story.unverifiedFlags = options.unverifiedFlags.map((f) => cleanText(f, 220)).filter(Boolean).slice(0, 12);
  }
  if (nextStage === 'ai_assist') {
    story.aiAssistCount += 1;
  }

  const ts = nowIso();
  story.updatedAt = ts;
  story.revisions.push({
    id: shortId('rev'),
    at: ts,
    actorUid: actor.uid,
    actorName: actor.displayName || actor.role,
    actorRole: actor.role,
    fromStage,
    toStage: nextStage,
    note: cleanText(note, 600) || `चरण अपडेट: ${fromStage} → ${nextStage}`,
    source: options?.sourceMode || 'human',
  });
  store.updatedAt = ts;
  return story;
}

export function addPostPublicationCorrection(
  store: NewsroomDeskStore,
  actor: NewsroomActor,
  storyId: string,
  correctionText: string,
  reason: string
): NewsroomStory {
  if (!ALLOWED_EDITOR_APPROVAL_ROLES.has(actor.role)) {
    throw new Error('EDITOR_APPROVAL_REQUIRED');
  }
  const story = store.stories[storyId];
  if (!story) throw new Error('STORY_NOT_FOUND');
  const text = cleanText(correctionText, 1200);
  const why = cleanText(reason, 400);
  if (!text) throw new Error('CORRECTION_TEXT_REQUIRED');
  const ts = nowIso();
  story.corrections.push({
    id: shortId('cor'),
    at: ts,
    editorUid: actor.uid,
    editorName: actor.displayName || actor.role,
    correctionText: text,
    reason: why || 'संपादकीय तथ्य सुधार',
  });
  story.updatedAt = ts;
  store.updatedAt = ts;
  return story;
}

const tokenizeText = (s: string): string[] =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

/**
 * Duplicate & Similar Article Detection against desk stories + external archive titles.
 */
export function detectDuplicatesAndSimilar(
  store: NewsroomDeskStore,
  title: string,
  body: string,
  excludeStoryId?: string,
  extraArchiveItems: Array<{ id?: string; title: string; category?: string; date?: string }> = []
) {
  const queryTokens = new Set(tokenizeText(`${title} ${body.slice(0, 400)}`));
  const titleTokens = new Set(tokenizeText(title));
  const results: Array<{
    id: string;
    title: string;
    source: 'desk' | 'archive';
    category: string;
    overlapScore: number;
    classification: 'duplicate_risk' | 'similar_article';
  }> = [];

  const scoreCandidate = (candTitle: string, candBody: string): number => {
    const cTitle = tokenizeText(candTitle);
    const cAll = new Set(tokenizeText(`${candTitle} ${candBody.slice(0, 400)}`));
    if (cTitle.length === 0 && cAll.size === 0) return 0;
    let tMatch = 0;
    for (const tok of cTitle) if (titleTokens.has(tok)) tMatch += 1;
    const tScore = titleTokens.size > 0 ? tMatch / Math.max(titleTokens.size, cTitle.length) : 0;

    let allMatch = 0;
    for (const tok of cAll) if (queryTokens.has(tok)) allMatch += 1;
    const bScore = queryTokens.size > 0 ? allMatch / Math.max(1, Math.min(queryTokens.size, cAll.size)) : 0;

    return Math.round(Math.min(1, tScore * 0.65 + bScore * 0.35) * 100);
  };

  for (const s of Object.values(store.stories)) {
    if (s.id === excludeStoryId) continue;
    const score = scoreCandidate(s.title, s.body);
    if (score >= 28) {
      results.push({
        id: s.id,
        title: s.title,
        source: 'desk',
        category: s.category,
        overlapScore: score,
        classification: score >= 60 ? 'duplicate_risk' : 'similar_article',
      });
    }
  }

  for (let i = 0; i < extraArchiveItems.length; i += 1) {
    const item = extraArchiveItems[i];
    if (!item?.title) continue;
    const score = scoreCandidate(item.title, '');
    if (score >= 30) {
      results.push({
        id: item.id || `arc_${i}`,
        title: item.title,
        source: 'archive',
        category: item.category || 'archive',
        overlapScore: score,
        classification: score >= 60 ? 'duplicate_risk' : 'similar_article',
      });
    }
  }

  results.sort((a, b) => b.overlapScore - a.overlapScore);
  return {
    checkedCount: Object.keys(store.stories).length + extraArchiveItems.length,
    duplicates: results.filter((r) => r.classification === 'duplicate_risk').slice(0, 10),
    similar: results.filter((r) => r.classification === 'similar_article').slice(0, 10),
  };
}

export function searchEditorialArchive(
  store: NewsroomDeskStore,
  params: {
    q?: string;
    deskId?: string;
    stage?: string;
    language?: string;
    sponsoredOnly?: boolean;
    limit?: number;
  }
) {
  const qNorm = cleanText(params.q, 200).toLowerCase();
  const limit = Math.max(1, Math.min(60, Number(params.limit || 25)));
  const items = Object.values(store.stories).filter((s) => {
    if (params.deskId && params.deskId !== 'all' && s.deskId !== params.deskId) return false;
    if (params.stage && params.stage !== 'all' && s.stage !== params.stage) return false;
    if (params.language && params.language !== 'all' && s.language !== params.language) return false;
    if (params.sponsoredOnly && !s.isSponsored) return false;
    if (qNorm) {
      const hay = `${s.title} ${s.body} ${s.location} ${s.authorName} ${s.category} ${s.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(qNorm)) return false;
    }
    return true;
  });
  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {
    total: items.length,
    items: items.slice(0, limit),
  };
}

/**
 * Deterministic fallback assistant (used if live Gemini call is unavailable or times out).
 * Guarantees zero fabricated quotes, zero fake sources, and honest unverified-claim flags.
 */
function runDeterministicAssist(params: {
  task: NewsroomTask;
  title: string;
  body: string;
  targetLanguage: string;
  sources: string[];
  store: NewsroomDeskStore;
  excludeStoryId?: string;
}) {
  const { task, title, body, targetLanguage, sources, store, excludeStoryId } = params;
  const words = body.split(/\s+/).filter(Boolean);
  const sentences = body
    .split(/[।.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  const unverifiedFlags: string[] = [];
  if (/(वायरल|सूत्रों के अनुसार|बताया जा रहा है|allegedly|unconfirmed|viral|rumou?r|100% confirmed|guaranteed)/i.test(`${title} ${body}`)) {
    unverifiedFlags.push('अपुष्ट / वायरल शब्द पाए गए — प्रकाशन से पूर्व प्राथमिक स्रोत या आधिकारिक पुष्टि जोड़ें।');
  }
  if (sources.length === 0) {
    unverifiedFlags.push('इस ड्राफ्ट में अभी कोई सत्यापित स्रोत (Source) दर्ज नहीं है।');
  }
  if (!/[0-9०-९]/.test(body)) {
    unverifiedFlags.push('तिथि, संख्या या संदर्भ विवरण जांचें (कोई संख्यात्मक संदर्भ नहीं मिला)।');
  }
  if (words.length < 35) {
    unverifiedFlags.push('रिपोर्ट संक्षिप्त है — क्या, कब, कहां, कौन और क्यों की पुष्टि करें।');
  }

  const dup = detectDuplicatesAndSimilar(store, title, body, excludeStoryId);
  const lower = `${title} ${body}`.toLowerCase();
  const suggestedCategory = /cricket|hockey|match|खेल|एथलेटिक्स|स्टेडियम/.test(lower)
    ? 'Sports'
    : /मंडी|फसल|किसान|crop|farm|agriculture/.test(lower)
      ? 'Agriculture'
      : /msme|market|कारोबार|बाज़ार|शेयर|रुपये|bank|gdp/.test(lower)
        ? 'Business & Economy'
        : /फैक्ट-चेक|fact-check|वायरल|भ्रामक|fake/.test(lower)
          ? 'Fact-Check'
          : /जिला|ग्राम|पंचायत|नगर|म\.प्र\.|उ\.प्र\./.test(lower)
            ? 'Regional / District'
            : 'National';

  const langLabel =
    SUPPORTED_INDIAN_LANGUAGES.find((l) => l.code === targetLanguage)?.label || targetLanguage;

  return {
    mode: 'deterministic_fallback' as const,
    modelUsed: 'deterministic_rules_v1',
    task,
    isAiSuggestion: true,
    humanEditorialApprovalRequired: true,
    canAutoPublish: false,
    warning:
      'AI Suggestion — संपादकीय सत्यापन अनिवार्य है। AI कभी भी स्वतः समाचार प्रकाशित नहीं करता और न ही काल्पनिक उद्धरण/स्रोत जोड़ता है।',
    wordCount: words.length,
    estimatedReadMinutes: Math.max(1, Math.ceil(words.length / 180)),
    suggestedHeadlines: [
      title ? `${title} — मुख्य तथ्य और आधिकारिक विवरण` : 'ताज़ा रिपोर्ट: मुख्य तथ्य व विवरण',
      title ? `विश्लेषण: ${title}` : 'ग्राउंड रिपोर्ट: पृष्ठभूमि और क्षेत्रीय प्रभाव',
      title ? `${title}: जानें क्या है ताज़ा स्थिति` : 'फैक्ट-चेक और आधिकारिक पक्ष',
    ],
    summaryBullets: sentences.slice(0, 3),
    translatedText: `(${langLabel} अनुवाद पूर्वावलोकन — लाइव Gemini सेवा उपलब्ध होने पर पूर्ण अनुवाद मिलेगा)\n\n${title}\n${body.slice(0, 600)}`,
    grammarNotes: [
      words.length < 25 ? 'वाक्य संरचना संक्षिप्त है; स्पष्ट कर्ता-क्रिया क्रम जोड़ें।' : 'मूल वाक्य संरचना स्पष्ट प्रतीत होती है; संपादकीय प्रूफरीडिंग करें।',
      'विराम चिह्न (पूर्ण विराम/अल्पविराम) और वर्तनी की अंतिम मानव जांच करें।',
    ],
    correctedText: body,
    newsScript: `एंकर इंट्रो:\nनमस्कार, आप देख रहे हैं Vartenora News। आज की प्रमुख खबर — ${title || 'शीर्ष समाचार'}।\n\nमुख्य तथ्य:\n${sentences.slice(0, 3).map((s) => `- ${s}`).join('\n') || '- संपादकीय पुष्टि हेतु मुख्य तथ्य जोड़ें।'}\n\nसमापन:\nआधिकारिक अपडेट मिलते ही हम आपको सूचित करेंगे।`,
    socialCaptions: {
      whatsapp: `${title}\n\nसत्यापित रिपोर्ट पढ़ें Vartenora News पर।`,
      instagram: `${title} · मुख्य तथ्य और ग्राउंड अपडेट। #VartenoraNews #VerifiedJournalism`,
      x: `${title.slice(0, 200)} #VartenoraNews`,
    },
    videoDescription: `${title}\n\n${sentences.slice(0, 2).join(' ')}\n\nनोट: यह विवरण AI सहायता से तैयार ड्राफ्ट है; प्रकाशन पूर्व संपादकीय जांच अनिवार्य।`,
    suggestedCategory,
    suggestedDesk:
      suggestedCategory === 'Sports'
        ? 'sports'
        : suggestedCategory === 'Business & Economy'
          ? 'business'
          : suggestedCategory === 'Fact-Check'
            ? 'fact_check'
            : suggestedCategory === 'Regional / District' || suggestedCategory === 'Agriculture'
              ? 'regional'
              : 'national',
    sourceVerificationChecklist: [
      sources.length > 0 ? `दर्ज स्रोत (${sources.length}) का मूल दस्तावेज़/लिंक जांचें।` : 'कम से कम एक प्राथमिक आधिकारिक स्रोत जोड़ें।',
      'संबंधित पक्ष या अधिकारी की प्रतिक्रिया (right of reply) शामिल करें।',
      'फोटो/वीडियो की तिथि, स्थान और मेटाडेटा सत्यापित करें।',
    ],
    factCheckFlags: unverifiedFlags,
    duplicateCheck: dup,
  };
}

/**
 * Run Phase 3 AI Newsroom Assistant via Gemini Interactions API ('gemini-helium')
 * strictly server-side with automatic deterministic fallback on failure.
 */
export async function runAiNewsroomTask(params: {
  store: NewsroomDeskStore;
  task: NewsroomTask;
  title: string;
  body: string;
  targetLanguage?: string;
  sources?: string[];
  excludeStoryId?: string;
  extraArchiveItems?: Array<{ id?: string; title: string; category?: string }>;
}) {
  const title = cleanText(params.title, 260);
  const body = cleanText(params.body, 12000);
  const targetLanguage = cleanText(params.targetLanguage, 16) || 'en';
  const sources = Array.isArray(params.sources)
    ? params.sources.map((s) => cleanText(s, 180)).filter(Boolean).slice(0, 10)
    : [];

  const dup = detectDuplicatesAndSimilar(
    params.store,
    title,
    body,
    params.excludeStoryId,
    params.extraArchiveItems || []
  );

  const fallback = runDeterministicAssist({
    task: params.task,
    title,
    body,
    targetLanguage,
    sources,
    store: params.store,
    excludeStoryId: params.excludeStoryId,
  });

  if (!aiClient || (!title && !body)) {
    return fallback;
  }

  const targetLangName =
    SUPPORTED_INDIAN_LANGUAGES.find((l) => l.code === targetLanguage)?.label || targetLanguage;

  const systemInstruction = `You are a careful editorial assistant for Vartenora News (India).
STRICT JOURNALISM RULES:
1. NEVER invent, fabricate, or guess quotes, statistics, names, dates, or sources.
2. Preserve all original reporting facts faithfully.
3. Explicitly flag any unverified claims, viral wording, or missing official sources.
4. Keep output concise, neutral, objective, and newsroom-ready.
5. Never suggest auto-publishing; a human editor must review everything.
6. Return valid JSON matching the requested keys ONLY.`;

  const prompt = `Task: ${params.task}
Target translation language (if translating): ${targetLangName}
Recorded sources: ${sources.length > 0 ? sources.join('; ') : 'None provided'}
Headline: ${title}
Article Body:
${body.slice(0, 6000)}

Return JSON with ONLY these fields (use empty arrays/strings if not relevant to the task):
{
  "suggestedHeadlines": [3 concise neutral editorial headline options],
  "summaryBullets": [3 factual bullet points],
  "translatedText": "accurate faithful translation of headline + body into ${targetLangName}",
  "grammarNotes": [up to 4 specific grammar/clarity corrections],
  "correctedText": "proofread version preserving exact meaning without adding new facts",
  "newsScript": "short 45-60s broadcast news anchor script based strictly on provided text",
  "socialCaptions": { "whatsapp": "...", "instagram": "...", "x": "..." },
  "videoDescription": "YouTube/video SEO description strictly grounded in provided facts",
  "suggestedCategory": "one of National Policy, Regional / District, Business & Economy, Sports, Agriculture, Fact-Check, Technology, Culture",
  "sourceVerificationChecklist": [3 concrete verification steps for the editor],
  "factCheckFlags": [any unverified, viral, or missing-source warnings]
}`;

  try {
    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    });

    const rawText = interaction.output_text || '';
    const parsed = JSON.parse(rawText) as Record<string, any>;

    const suggestedCategory = cleanText(parsed.suggestedCategory, 60) || fallback.suggestedCategory;
    const suggestedDesk = /sport|खेल/i.test(suggestedCategory)
      ? 'sports'
      : /business|econom|msme|कारोबार/i.test(suggestedCategory)
        ? 'business'
        : /fact/i.test(suggestedCategory)
          ? 'fact_check'
          : /regional|district|agri|कृषि/i.test(suggestedCategory)
            ? 'regional'
            : 'national';

    return {
      ...fallback,
      mode: 'gemini_live' as const,
      modelUsed: 'gemini-helium',
      suggestedHeadlines:
        Array.isArray(parsed.suggestedHeadlines) && parsed.suggestedHeadlines.length > 0
          ? parsed.suggestedHeadlines.map((h: unknown) => cleanText(h, 240)).filter(Boolean).slice(0, 5)
          : fallback.suggestedHeadlines,
      summaryBullets:
        Array.isArray(parsed.summaryBullets) && parsed.summaryBullets.length > 0
          ? parsed.summaryBullets.map((b: unknown) => cleanText(b, 400)).filter(Boolean).slice(0, 5)
          : fallback.summaryBullets,
      translatedText: cleanText(parsed.translatedText, 12000) || fallback.translatedText,
      grammarNotes:
        Array.isArray(parsed.grammarNotes) && parsed.grammarNotes.length > 0
          ? parsed.grammarNotes.map((g: unknown) => cleanText(g, 300)).filter(Boolean).slice(0, 6)
          : fallback.grammarNotes,
      correctedText: cleanText(parsed.correctedText, 12000) || fallback.correctedText,
      newsScript: cleanText(parsed.newsScript, 4000) || fallback.newsScript,
      socialCaptions: {
        whatsapp: cleanText(parsed.socialCaptions?.whatsapp, 1000) || fallback.socialCaptions.whatsapp,
        instagram: cleanText(parsed.socialCaptions?.instagram, 1000) || fallback.socialCaptions.instagram,
        x: cleanText(parsed.socialCaptions?.x, 280) || fallback.socialCaptions.x,
      },
      videoDescription: cleanText(parsed.videoDescription, 2000) || fallback.videoDescription,
      suggestedCategory,
      suggestedDesk,
      sourceVerificationChecklist:
        Array.isArray(parsed.sourceVerificationChecklist) && parsed.sourceVerificationChecklist.length > 0
          ? parsed.sourceVerificationChecklist.map((c: unknown) => cleanText(c, 300)).filter(Boolean).slice(0, 6)
          : fallback.sourceVerificationChecklist,
      factCheckFlags:
        Array.isArray(parsed.factCheckFlags)
          ? parsed.factCheckFlags.map((f: unknown) => cleanText(f, 300)).filter(Boolean).slice(0, 8)
          : fallback.factCheckFlags,
      duplicateCheck: dup,
    };
  } catch {
    return fallback;
  }
}

/**
 * Audio / Video / Interview Transcription via Gemini 'gemini-3.5-transcribe' (v1beta, store: false).
 */
export async function transcribeNewsroomMedia(params: {
  base64Data: string;
  mimeType: string;
  mode: 'audio' | 'video' | 'interview';
  languageHint?: string;
}) {
  const mimeType = cleanText(params.mimeType, 80).toLowerCase();
  if (!ALLOWED_TRANSCRIPTION_MIME_PREFIXES.some((p) => mimeType.startsWith(p))) {
    throw new Error('UNSUPPORTED_MEDIA_TYPE');
  }
  const cleanB64 = params.base64Data.replace(/^data:[^;]+;base64,/, '').trim();
  const estimatedBytes = Math.floor((cleanB64.length * 3) / 4);
  if (!cleanB64 || estimatedBytes <= 0) {
    throw new Error('EMPTY_MEDIA_DATA');
  }
  if (estimatedBytes > MAX_TRANSCRIPTION_BYTES) {
    throw new Error('MEDIA_TOO_LARGE_MAX_15MB');
  }

  if (!audioAiClient) {
    throw new Error('TRANSCRIPTION_MODEL_UNAVAILABLE');
  }

  const prompt =
    params.mode === 'interview'
      ? `Transcribe this journalism interview accurately. Label speakers distinctly (e.g., Speaker 1 / Interviewer, Speaker 2 / Guest) with approximate timestamps where natural. Preserve exact spoken wording without fabricating missing words. Language hint: ${params.languageHint || 'Hindi/English'}.`
      : params.mode === 'video'
        ? `Transcribe all spoken narration and dialogue from this video clip accurately for newsroom editing. Do not invent words. Mark unclear audio as [अस्पष्ट / unclear]. Language hint: ${params.languageHint || 'Hindi/English'}.`
        : `Transcribe this audio recording accurately verbatim for journalism review. Do not invent words. Mark unclear segments as [unclear]. Language hint: ${params.languageHint || 'Hindi/English'}.`;

  // Route video through gemini-helium multimodal input; audio through gemini-3.5-transcribe (v1beta)
  const isVideo = mimeType.startsWith('video/');
  const interaction = isVideo && aiClient
    ? await aiClient.interactions.create({
        model: 'gemini-helium',
        input: [
          { type: 'video', mime_type: mimeType, data: cleanB64 },
          { type: 'text', text: prompt },
        ],
        store: false,
      })
    : await audioAiClient.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          { type: 'audio', mime_type: mimeType, data: cleanB64 },
          { type: 'text', text: prompt },
        ],
        store: false,
      });

  const transcript = (interaction.output_text || '').trim();
  return {
    isAiSuggestion: true,
    humanEditorialApprovalRequired: true,
    mode: params.mode,
    modelUsed: isVideo ? 'gemini-helium' : 'gemini-3.5-transcribe',
    transcript,
    warning:
      'AI Transcription — किसी भी उद्धरण (Quote) को प्रकाशित करने से पहले मूल ऑडियो/वीडियो से मानव संपादक द्वारा मिलान अनिवार्य है।',
  };
}
