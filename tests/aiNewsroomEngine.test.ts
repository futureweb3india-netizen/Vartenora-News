import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededNewsroomStore,
  createStorySubmission,
  transitionStoryStage,
  addPostPublicationCorrection,
  detectDuplicatesAndSimilar,
  searchEditorialArchive,
  transcribeNewsroomMedia,
  runAiNewsroomTask,
  SUPPORTED_INDIAN_LANGUAGES,
  MAX_TRANSCRIPTION_BYTES,
} from '../server/aiNewsroomEngine.ts';

describe('Phase 3 AI Newsroom Engine & Safeguards', () => {
  it('supports at least 14 Indian languages including Hindi and English', () => {
    assert.ok(SUPPORTED_INDIAN_LANGUAGES.length >= 14);
    const codes = new Set(SUPPORTED_INDIAN_LANGUAGES.map((l) => l.code));
    for (const req of ['hi', 'en', 'bn', 'mr', 'te', 'ta', 'gu', 'ur', 'pa', 'bho']) {
      assert.ok(codes.has(req as any), `Missing language code: ${req}`);
    }
  });

  it('preserves immutable originalTitle and originalBody across edits and stage transitions', () => {
    const store = createSeededNewsroomStore();
    const reporter = { uid: 'rep_1', role: 'reporter', displayName: 'राहुल शर्मा' };
    const editor = { uid: 'ed_1', role: 'editor', displayName: 'सीमा वर्मा' };

    const story = createStorySubmission(store, reporter, {
      title: 'मूल शीर्षक: भोपाल मेट्रो ट्रायल अपडेट',
      body: 'आधिकारिक विज्ञप्ति के अनुसार आज प्राथमिक रूट पर सुरक्षा जांच पूरी हुई।',
      deskId: 'regional',
      language: 'hi',
    });

    const origTitle = story.originalTitle;
    const origBody = story.originalBody;

    transitionStoryStage(store, reporter, story.id, 'ai_assist', 'AI ड्राफ्ट सहायता ली गई', {
      editedTitle: 'संशोधित शीर्षक: भोपाल मेट्रो ट्रायल',
      editedBody: 'संपादित कॉपी: सुरक्षा जांच के बाद अगला चरण तय होगा।',
      sourceMode: 'ai_assisted_human_saved',
    });

    transitionStoryStage(store, editor, story.id, 'approved', 'तथ्य जांचे गए');
    transitionStoryStage(store, editor, story.id, 'published', 'प्रकाशन स्वीकृत');

    assert.equal(story.originalTitle, origTitle);
    assert.equal(story.originalBody, origBody);
    assert.equal(story.title, 'संशोधित शीर्षक: भोपाल मेट्रो ट्रायल');
    assert.equal(story.stage, 'published');
    assert.equal(story.aiAssistCount, 1);
    assert.equal(story.revisions.length, 4);
  });

  it('blocks non-editors from approving, publishing, or logging post-publication corrections', () => {
    const store = createSeededNewsroomStore();
    const reporter = { uid: 'rep_2', role: 'reporter', displayName: 'अमित' };
    const correspondent = { uid: 'cor_1', role: 'correspondent', displayName: 'विकास' };
    const editor = { uid: 'ed_2', role: 'editor', displayName: 'कविता' };

    const story = createStorySubmission(store, reporter, {
      title: 'जिला शिक्षा समीक्षा बैठक',
      body: 'कलेक्टर कार्यालय में आज वार्षिक समीक्षा बैठक संपन्न हुई।',
      deskId: 'regional',
    });

    assert.throws(
      () => transitionStoryStage(store, reporter, story.id, 'approved', 'self approve'),
      /EDITOR_APPROVAL_REQUIRED/
    );
    assert.throws(
      () => transitionStoryStage(store, correspondent, story.id, 'published', 'self publish'),
      /EDITOR_APPROVAL_REQUIRED/
    );
    assert.throws(
      () => addPostPublicationCorrection(store, reporter, story.id, 'सुधार', 'कारण'),
      /EDITOR_APPROVAL_REQUIRED/
    );

    transitionStoryStage(store, editor, story.id, 'published', 'संपादकीय स्वीकृति');
    const updated = addPostPublicationCorrection(
      store,
      editor,
      story.id,
      'बैठक में 14 नहीं बल्कि 16 स्कूलों के आंकड़े पेश किए गए।',
      'जिला शिक्षा अधिकारी का आधिकारिक स्पष्टीकरण'
    );
    assert.equal(updated.corrections.length, 1);
    assert.equal(updated.corrections[0].editorUid, editor.uid);
  });

  it('enforces mandatory sponsor disclosure label when content is sponsored', () => {
    const store = createSeededNewsroomStore();
    const editor = { uid: 'ed_3', role: 'editor', displayName: 'संपादक' };

    const story = createStorySubmission(store, editor, {
      title: 'नया सौर ऊर्जा पैकेज',
      body: 'प्रायोजित व्यावसायिक घोषणा।',
      isSponsored: true,
      sponsorLabel: '',
    });
    assert.ok(story.sponsorLabel && story.sponsorLabel.length > 0);

    assert.throws(
      () =>
        transitionStoryStage(store, editor, story.id, 'editor_review', 'review', {
          isSponsored: true,
          sponsorLabel: '   ',
        }),
      /SPONSOR_LABEL_REQUIRED/
    );
  });

  it('detects duplicate risks and similar articles accurately', () => {
    const store = createSeededNewsroomStore();
    const existing = Object.values(store.stories)[0];

    const dupResult = detectDuplicatesAndSimilar(store, existing.title, existing.body);
    assert.ok(dupResult.duplicates.length >= 1, 'Expected at least 1 duplicate risk');
    assert.ok(dupResult.duplicates[0].overlapScore >= 60);

    const partialResult = detectDuplicatesAndSimilar(
      store,
      existing.title.split(' ').slice(0, 4).join(' '),
      'विभिन्न पहलुओं पर नया विश्लेषण तैयार किया गया है।',
      undefined,
      [{ id: 'ext_1', title: existing.title, category: 'portal' }]
    );
    assert.ok(
      partialResult.duplicates.length + partialResult.similar.length >= 1,
      'Expected portal archive match'
    );
  });

  it('filters editorial archive by query, desk, stage, and sponsored flag', () => {
    const store = createSeededNewsroomStore();
    const editor = { uid: 'ed_4', role: 'editor', displayName: 'Editor' };
    createStorySubmission(store, editor, {
      title: 'अनोखा प्रायोजित विज्ञान मेला २०२६',
      body: 'विस्तृत प्रायोजित प्रदर्शनी रिपोर्ट।',
      deskId: 'business',
      isSponsored: true,
      sponsorLabel: 'Sponsored by Vigyan Trust',
    });

    const sponsored = searchEditorialArchive(store, { sponsoredOnly: true });
    assert.ok(sponsored.total >= 1);
    assert.ok(sponsored.items.every((s) => s.isSponsored));

    const queryHit = searchEditorialArchive(store, { q: 'विज्ञान मेला', deskId: 'business' });
    assert.equal(queryHit.total, 1);
  });

  it('validates media MIME type, empty payload, and 15 MB cap before transcription', async () => {
    await assert.rejects(
      () =>
        transcribeNewsroomMedia({
          base64Data: 'AAAA',
          mimeType: 'application/pdf',
          mode: 'audio',
        }),
      /UNSUPPORTED_MEDIA_TYPE/
    );

    await assert.rejects(
      () =>
        transcribeNewsroomMedia({
          base64Data: '',
          mimeType: 'audio/mp3',
          mode: 'audio',
        }),
      /EMPTY_MEDIA_DATA/
    );

    const oversizedLen = Math.ceil(((MAX_TRANSCRIPTION_BYTES + 1024) * 4) / 3);
    const oversized = 'A'.repeat(oversizedLen);
    await assert.rejects(
      () =>
        transcribeNewsroomMedia({
          base64Data: oversized,
          mimeType: 'audio/wav',
          mode: 'audio',
        }),
      /MEDIA_TOO_LARGE_MAX_15MB/
    );
  });

  it('always returns non-auto-publishable AI safeguards and flags unverified claims', async () => {
    const store = createSeededNewsroomStore();
    const res = await runAiNewsroomTask({
      store,
      task: 'fact_check',
      title: 'वायरल दावा: बिना पुष्टि की घोषणा',
      body: 'सूत्रों के अनुसार बताया जा रहा है कि कल से नियम बदल रहे हैं।',
      targetLanguage: 'en',
      sources: [],
    });

    assert.equal(res.isAiSuggestion, true);
    assert.equal(res.humanEditorialApprovalRequired, true);
    assert.equal(res.canAutoPublish, false);
    assert.ok(res.factCheckFlags.length >= 2, 'Should flag viral wording and missing source');
    assert.ok(res.suggestedHeadlines.length >= 1);
    assert.ok(res.socialCaptions.whatsapp.length > 0);
  });
});
