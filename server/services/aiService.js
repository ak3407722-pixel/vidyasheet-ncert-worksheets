/**
 * AI Worksheet, Practice Sheet & Revision Notes Generation Service
 * Supports Google Gemini native REST API (generateContent) and OpenAI API.
 * Accepts either server environment keys (GEMINI_API_KEY / OPENAI_API_KEY)
 * or a user-supplied browser session key via request header (never logged or stored).
 */

const PREFERRED_GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
];
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || PREFERRED_GEMINI_MODELS[0];
const DEFAULT_OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

// Cache discovered models per API key fingerprint for 15 minutes
const discoveredModelCache = new Map();

export class AiConfigurationError extends Error {
  constructor(message, code = 'AI_NOT_CONFIGURED', status = 503) {
    super(message);
    this.name = 'AiConfigurationError';
    this.code = code;
    this.status = status;
  }
}

function getKeyFingerprint(apiKey) {
  return `${apiKey.slice(0, 6)}:${apiKey.slice(-4)}:${apiKey.length}`;
}

function isUsableTextGeminiModel(m) {
  const methods = m?.supportedGenerationMethods || [];
  if (!methods.includes('generateContent')) return false;
  const id = (m.name || '').replace(/^models\//, '').toLowerCase();
  if (!id.startsWith('gemini-')) return false;
  // Exclude specialized non-text-JSON models
  const blocked = ['tts', 'image', 'embedding', 'live', 'audio', 'transcribe', 'robotics', 'decision', 'omni', 'veo', 'lyria'];
  return !blocked.some((token) => id.includes(token));
}

async function discoverGeminiModels(apiKey) {
  const fp = getKeyFingerprint(apiKey);
  const cached = discoveredModelCache.get(fp);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
    return cached.models;
  }

  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
      {
        headers: { 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(7000),
      }
    );
    if (!res.ok) return PREFERRED_GEMINI_MODELS;
    const data = await res.json();
    const availableIds = (data.models || [])
      .filter(isUsableTextGeminiModel)
      .map((m) => (m.name || '').replace(/^models\//, ''));

    if (availableIds.length === 0) return PREFERRED_GEMINI_MODELS;

    // Order: preferred current Flash models first, then any other flash models (newest first), then remaining text models
    const ordered = [];
    for (const pref of PREFERRED_GEMINI_MODELS) {
      if (availableIds.includes(pref)) ordered.push(pref);
    }
    const otherFlash = availableIds
      .filter((id) => !ordered.includes(id) && id.includes('flash'))
      .sort()
      .reverse();
    const otherGeneral = availableIds
      .filter((id) => !ordered.includes(id) && !id.includes('flash'))
      .sort()
      .reverse();

    const finalList = [...ordered, ...otherFlash, ...otherGeneral].slice(0, 6);
    discoveredModelCache.set(fp, { ts: Date.now(), models: finalList });
    return finalList;
  } catch {
    return PREFERRED_GEMINI_MODELS;
  }
}

function getProviderConfig(apiKeyOverride = '') {
  const override = (apiKeyOverride || '').trim();
  if (override) {
    if (override.startsWith('sk-')) {
      return { provider: 'openai', apiKey: override, model: DEFAULT_OPENAI_MODEL, source: 'browser' };
    }
    return { provider: 'gemini', apiKey: override, model: DEFAULT_GEMINI_MODEL, source: 'browser' };
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    return { provider: 'gemini', apiKey: geminiKey, model: DEFAULT_GEMINI_MODEL, source: 'server' };
  }
  if (openaiKey) {
    return { provider: 'openai', apiKey: openaiKey, model: DEFAULT_OPENAI_MODEL, source: 'server' };
  }
  return null;
}

export async function verifyApiKey(apiKey) {
  const cfg = getProviderConfig(apiKey);
  if (!cfg) {
    return {
      configured: false,
      ready: false,
      provider: null,
      code: 'AI_NOT_CONFIGURED',
      message: 'Connect your free Google Gemini API key to generate AI worksheets and revision notes.',
    };
  }

  try {
    if (cfg.provider === 'gemini') {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
        {
          headers: { 'x-goog-api-key': cfg.apiKey },
          signal: AbortSignal.timeout(7000),
        }
      );
      if (res.ok) {
        const models = await discoverGeminiModels(cfg.apiKey);
        const activeModel = process.env.GEMINI_MODEL || models[0] || DEFAULT_GEMINI_MODEL;
        return {
          configured: true,
          ready: true,
          provider: 'gemini',
          model: activeModel,
          source: cfg.source,
          message: `Google Gemini AI is connected and ready (${activeModel}).`,
        };
      }
      const errText = await res.text();
      return {
        configured: true,
        ready: false,
        provider: 'gemini',
        model: cfg.model,
        source: cfg.source,
        code: 'AI_KEY_INVALID',
        message: errText.includes('API key') || res.status === 400 || res.status === 403
          ? 'This Gemini API key was rejected by Google. Please check or create a fresh key from Google AI Studio.'
          : `Gemini API check returned HTTP ${res.status}.`,
      };
    } else {
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        signal: AbortSignal.timeout(7000),
      });
      return {
        configured: true,
        ready: res.ok,
        provider: 'openai',
        model: cfg.model,
        source: cfg.source,
        code: res.ok ? null : 'AI_KEY_INVALID',
        message: res.ok
          ? 'OpenAI API is connected and ready.'
          : 'This OpenAI API key was rejected. Please verify your key.',
      };
    }
  } catch (err) {
    return {
      configured: true,
      ready: false,
      provider: cfg.provider,
      source: cfg.source,
      code: 'AI_NETWORK_ERROR',
      message: `Unable to reach AI provider: ${err.message}`,
    };
  }
}

export async function checkAiHealth(apiKeyOverride = '') {
  return verifyApiKey(apiKeyOverride);
}

/**
 * Call Gemini Native generateContent endpoint with dynamic active model discovery,
 * minimal thinking latency optimization, and automatic fallback.
 */
async function callGeminiNative({
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  jsonMode = true,
  inlineImage = null,
  inlineImages = null,
}) {
  const discovered = await discoverGeminiModels(apiKey);
  const candidates = [];
  if (process.env.GEMINI_MODEL) candidates.push(process.env.GEMINI_MODEL);
  for (const m of discovered) {
    if (!candidates.includes(m)) candidates.push(m);
  }
  for (const m of PREFERRED_GEMINI_MODELS) {
    if (!candidates.includes(m)) candidates.push(m);
  }
  if (model && !candidates.includes(model)) candidates.push(model);

  const tryModel = async (targetModel, useFastThinking = true) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;
    const parts = [{ text: userPrompt }];
    if (inlineImage) {
      parts.push({
        inlineData: {
          mimeType: inlineImage.mimeType,
          data: inlineImage.base64,
        },
      });
    }
    if (Array.isArray(inlineImages)) {
      for (const img of inlineImages) {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64,
          },
        });
      }
    }

    // Use minimal thinking on Gemini 3+ for 4x-6x faster responses
    const supportsThinkingLevel = /gemini-(3|4|helium)/i.test(targetModel);
    const generationConfig = {
      maxOutputTokens: 65536,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      ...(useFastThinking && supportsThinkingLevel
        ? { thinkingConfig: { thinkingLevel: 'minimal' } }
        : {}),
    };

    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig,
    };
    if (systemPrompt) {
      body.systemInstruction = { parts: [{ text: systemPrompt }] };
    }

    return fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    });
  };

  let lastRes = null;
  let lastRaw = '';

  for (const candidate of candidates.slice(0, 5)) {
    let res = await tryModel(candidate, true);
    // If a specific model rejects thinkingConfig with HTTP 400 (non-API-key error), retry once without thinkingConfig
    if (res.status === 400) {
      const peek = await res.text();
      if (!peek.includes('API_KEY_INVALID') && !peek.includes('API key') && peek.toLowerCase().includes('thinking')) {
        res = await tryModel(candidate, false);
      } else {
        lastRes = res;
        lastRaw = peek;
        break;
      }
    }

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      if (!text) {
        throw new AiConfigurationError('Gemini returned an empty response. Please try again.', 'AI_EMPTY_RESPONSE', 502);
      }
      return text;
    }

    lastRes = res;
    lastRaw = await res.text();

    // Retry next active model automatically on 404 (unavailable), 429 (quota), or 5xx (temporary high demand)
    if ([404, 429, 500, 502, 503, 504].includes(res.status)) {
      await new Promise((r) => setTimeout(r, 250));
      continue;
    }
    break;
  }

  const status = lastRes?.status || 502;
  if (status === 400 || status === 401 || status === 403 || lastRaw.includes('API_KEY_INVALID') || lastRaw.includes('API key')) {
    throw new AiConfigurationError(
      'Your Gemini API key was rejected by Google. Please open "Connect AI Key" and enter a valid Gemini API key from Google AI Studio.',
      'AI_KEY_INVALID',
      401
    );
  }
  if (status === 429) {
    throw new AiConfigurationError(
      'Gemini API rate limit reached on all available models. Please wait 20–30 seconds and try again.',
      'AI_RATE_LIMITED',
      429
    );
  }
  if ([500, 502, 503, 504].includes(status)) {
    throw new AiConfigurationError(
      'Google Gemini servers are experiencing temporary high demand across fallback models. Please click Generate again in 10 seconds.',
      'AI_TEMP_UNAVAILABLE',
      503
    );
  }
  throw new AiConfigurationError(
    `Gemini AI error (HTTP ${status}): ${lastRaw.slice(0, 240)}`,
    'AI_UPSTREAM_ERROR',
    502
  );
}

/**
 * Low-level LLM JSON call
 */
async function callAiJson({ systemPrompt, userPrompt, temperature = 0.4, apiKeyOverride = '' }) {
  const cfg = getProviderConfig(apiKeyOverride);
  if (!cfg) {
    throw new AiConfigurationError(
      'AI API key required. Click "Connect Free AI Key" at the top to add your Google Gemini API key.',
      'AI_NOT_CONFIGURED',
      401
    );
  }

  let content = '';
  if (cfg.provider === 'gemini') {
    content = await callGeminiNative({
      apiKey: cfg.apiKey,
      model: cfg.model,
      systemPrompt,
      userPrompt,
      temperature,
      jsonMode: true,
    });
  } else {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const raw = await res.text();
      if (res.status === 401 || res.status === 403) {
        throw new AiConfigurationError(
          'Your OpenAI API key was rejected. Please update your key in AI Key Settings.',
          'AI_KEY_INVALID',
          401
        );
      }
      if (res.status === 429) {
        throw new AiConfigurationError('OpenAI rate limit reached. Please wait and try again.', 'AI_RATE_LIMITED', 429);
      }
      throw new AiConfigurationError(`OpenAI error (HTTP ${res.status}): ${raw.slice(0, 240)}`, 'AI_UPSTREAM_ERROR', 502);
    }

    const data = await res.json();
    content = data?.choices?.[0]?.message?.content || '';
  }

  const cleaned = content
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new AiConfigurationError(
      `Failed to parse structured JSON from AI response: ${err.message}`,
      'AI_PARSE_ERROR',
      502
    );
  }
}

/**
 * Multimodal Vision OCR for textbook page images (falls back cleanly to Tesseract.js if unavailable)
 */
export async function callVisionExtract({ buffer, mimeType, ocrLanguage, apiKeyOverride = '' }) {
  const cfg = getProviderConfig(apiKeyOverride);
  if (!cfg) {
    throw new AiConfigurationError('No AI key for vision OCR', 'AI_NOT_CONFIGURED', 503);
  }

  const base64 = buffer.toString('base64');
  const langHint =
    ocrLanguage === 'hin'
      ? 'Hindi (Devanagari script)'
      : ocrLanguage === 'eng+hin'
        ? 'English and Hindi'
        : 'English';

  const prompt = `Transcribe ALL textbook text from this scanned/photographed page accurately in ${langHint}. Preserve headings, numbered lists, definitions, tables, and key boxed notes. Do not add commentary — return only the transcribed textbook text.`;

  if (cfg.provider === 'gemini') {
    return callGeminiNative({
      apiKey: cfg.apiKey,
      model: cfg.model,
      userPrompt: prompt,
      temperature: 0.1,
      jsonMode: false,
      inlineImage: { mimeType: mimeType || 'image/png', base64 },
    });
  }

  const dataUrl = `data:${mimeType || 'image/png'};base64,${base64}`;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.1,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Vision OCR failed with HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

/**
 * Fast Batch Multimodal Vision OCR: transcribes multiple textbook page photos in ONE single AI request
 */
export async function callVisionBatchExtract({ images = [], ocrLanguage = 'eng', apiKeyOverride = '' }) {
  if (!images.length) return [];
  if (images.length === 1) {
    const single = await callVisionExtract({
      buffer: images[0].buffer,
      mimeType: images[0].mimeType,
      ocrLanguage,
      apiKeyOverride,
    });
    return [single];
  }

  const cfg = getProviderConfig(apiKeyOverride);
  if (!cfg) {
    throw new AiConfigurationError('No AI key for vision OCR', 'AI_NOT_CONFIGURED', 503);
  }

  const langHint =
    ocrLanguage === 'hin'
      ? 'Hindi (Devanagari script)'
      : ocrLanguage === 'eng+hin'
        ? 'English and Hindi'
        : 'English';

  const prompt = `Transcribe ALL textbook text from each of the ${images.length} attached pages accurately in ${langHint} in exact order. Preserve headings, definitions, numbered lists, and key facts.
Return ONLY valid JSON: { "pages": ["text of image 1", "text of image 2", ...] } with exactly ${images.length} entries.`;

  if (cfg.provider === 'gemini') {
    const raw = await callGeminiNative({
      apiKey: cfg.apiKey,
      model: cfg.model,
      userPrompt: prompt,
      jsonMode: true,
      inlineImages: images.map((img) => ({
        mimeType: img.mimeType || 'image/jpeg',
        base64: img.buffer.toString('base64'),
      })),
    });
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed.pages) && parsed.pages.length === images.length) {
      return parsed.pages.map((p) => String(p || ''));
    }
    return [String(parsed.pages?.[0] || raw)];
  }

  // OpenAI parallel fallback
  return Promise.all(
    images.map((img) =>
      callVisionExtract({
        buffer: img.buffer,
        mimeType: img.mimeType,
        ocrLanguage,
        apiKeyOverride,
      })
    )
  );
}

const QUESTION_TYPE_LABELS = {
  mcq: 'Multiple Choice Questions (MCQs)',
  fill_blanks: 'Fill in the Blanks',
  true_false: 'True or False',
  match_following: 'Match the Following',
  choose_correct: 'Choose the Correct Answer',
  one_word: 'One-Word Answers',
  very_short: 'Very Short Answer Questions',
  short_answer: 'Short Answer Questions',
  long_answer: 'Long Answer Questions',
  give_reasons: 'Give Reasons',
  complete_sentences: 'Complete the Sentences',
};

const OBJECTIVE_TYPES = ['mcq', 'true_false', 'fill_blanks', 'match_following', 'choose_correct', 'one_word'];

export async function generateEducationalContent(params) {
  const {
    classNum,
    subject,
    textbookTitle,
    editionName,
    chapters = [],
    mode = 'mixed',
    difficulty = 'Medium',
    outputLanguage = 'English',
    includeAnswerKey = true,
    includeMarks = true,
    worksheetTitle,
    schoolName = '',
    questionBreakdown = {},
    totalQuestions = 15,
    uploadedText = '',
    apiKeyOverride = '',
    notesSections = [
      'summary',
      'definitions',
      'keyPoints',
      'importantFacts',
      'termsAndMeanings',
      'importantQA',
      'quickRevision',
      'memoryTips',
    ],
  } = params;

  const hasUploaded = Boolean(uploadedText && uploadedText.trim().length > 20);
  const hasChapters = Array.isArray(chapters) && chapters.length > 0;

  if (!hasUploaded && !hasChapters) {
    throw new AiConfigurationError(
      'Please select at least one NCERT chapter or upload chapter images/PDF before generating.',
      'MISSING_SOURCE_CONTENT',
      400
    );
  }

  const chapterSummary = chapters
    .map((c) => `Chapter ${c.number}: ${c.displayTitle || c.title}${c.unit ? ` (${c.unit})` : ''}${c.bookPart ? ` [${c.bookPart}]` : ''}`)
    .join('\n');

  const sourceBlock = [
    hasChapters
      ? `NCERT Textbook Context:\n- Class: Class ${classNum}\n- Subject: ${subject}\n- Textbook: ${textbookTitle || 'NCERT Textbook'} (${editionName || 'NCERT'})\n- Selected Chapter(s):\n${chapterSummary}`
      : `Class: Class ${classNum || 'Primary/Middle School'}\nSubject: ${subject || 'General Studies'}`,
    hasUploaded
      ? `\nPRIORITY UPLOADED TEXTBOOK CONTENT (You MUST base questions/notes primarily on this exact text — do NOT invent unrelated facts or questions outside this content):\n"""\n${uploadedText.slice(0, 120000)}\n"""`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (mode === 'notes') {
    const systemPrompt = `You are a senior Indian NCERT curriculum teacher and textbook editor for Classes 1 to 8.
Create clear, accurate, age-appropriate chapter revision notes strictly aligned to the NCERT textbook or uploaded chapter text.
Rules:
1. Write EVERYTHING in ${outputLanguage} language (${outputLanguage === 'Hindi' ? 'use pure, clear Hindi in Devanagari script' : outputLanguage === 'Sanskrit' ? 'use Sanskrit with clear explanations' : 'use simple, clear Indian school English'}).
2. Vocabulary and depth MUST match Class ${classNum || 5}.
3. Do NOT fabricate facts, stories, or definitions not found in the NCERT chapter or uploaded text.
4. Return ONLY valid JSON matching the exact schema requested.`;

    const userPrompt = `${sourceBlock}

Generate comprehensive Revision Notes in ${outputLanguage} for Class ${classNum || 5}.
Include these requested sections: ${notesSections.join(', ')}.

Return ONLY a valid JSON object with this exact structure:
{
  "title": "${worksheetTitle || `Revision Notes — ${chapters.map((c) => c.title).join(', ') || 'Uploaded Chapter'}`}",
  "subtitle": "Class ${classNum || ''} • ${subject || 'Study Notes'}",
  "summary": "Clear 2-3 paragraph chapter summary in simple student-friendly language",
  "definitions": [
    { "term": "Term name", "definition": "Clear age-appropriate definition" }
  ],
  "keyPoints": [
    "Key point 1...",
    "Key point 2..."
  ],
  "importantFacts": [
    "Important fact 1...",
    "Important fact 2..."
  ],
  "termsAndMeanings": [
    { "term": "Word or concept", "meaning": "Simple meaning or example" }
  ],
  "importantQA": [
    { "question": "Important exam question?", "answer": "Complete model answer suitable for Class ${classNum || 5}." }
  ],
  "quickRevision": [
    "1-line quick bullet for last-minute revision"
  ],
  "memoryTips": [
    "Helpful mnemonic, trick, or everyday connection to remember concepts"
  ]
}`;

    const parsed = await callAiJson({ systemPrompt, userPrompt, temperature: 0.35, apiKeyOverride });
    return {
      kind: 'notes',
      title: parsed.title || worksheetTitle || 'Chapter Revision Notes',
      subtitle: parsed.subtitle || `Class ${classNum || ''} • ${subject || ''}`,
      schoolName,
      notes: {
        summary: parsed.summary || '',
        definitions: Array.isArray(parsed.definitions) ? parsed.definitions : [],
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        importantFacts: Array.isArray(parsed.importantFacts) ? parsed.importantFacts : [],
        termsAndMeanings: Array.isArray(parsed.termsAndMeanings) ? parsed.termsAndMeanings : [],
        importantQA: Array.isArray(parsed.importantQA) ? parsed.importantQA : [],
        quickRevision: Array.isArray(parsed.quickRevision) ? parsed.quickRevision : [],
        memoryTips: Array.isArray(parsed.memoryTips) ? parsed.memoryTips : [],
      },
    };
  }

  const isObjectiveOnly = mode === 'objective';
  const requestedCounts = {};
  let sumCounts = 0;

  for (const [key, val] of Object.entries(questionBreakdown || {})) {
    const count = Math.max(0, Math.floor(Number(val) || 0));
    if (count <= 0) continue;
    if (isObjectiveOnly && !OBJECTIVE_TYPES.includes(key)) continue;
    requestedCounts[key] = count;
    sumCounts += count;
  }

  if (sumCounts === 0) {
    const target = Math.max(1, Math.floor(Number(totalQuestions) || 15));
    if (isObjectiveOnly) {
      requestedCounts.mcq = Math.max(1, Math.round(target * 0.35));
      requestedCounts.fill_blanks = Math.max(0, Math.round(target * 0.25));
      requestedCounts.true_false = Math.max(0, Math.round(target * 0.2));
      requestedCounts.one_word = Math.max(
        0,
        target - requestedCounts.mcq - requestedCounts.fill_blanks - requestedCounts.true_false
      );
    } else {
      requestedCounts.mcq = Math.max(1, Math.round(target * 0.25));
      requestedCounts.fill_blanks = Math.max(0, Math.round(target * 0.15));
      requestedCounts.true_false = Math.max(0, Math.round(target * 0.15));
      requestedCounts.short_answer = Math.max(0, Math.round(target * 0.25));
      requestedCounts.long_answer = Math.max(
        0,
        target - requestedCounts.mcq - requestedCounts.fill_blanks - requestedCounts.true_false - requestedCounts.short_answer
      );
    }
    sumCounts = Object.values(requestedCounts).reduce((a, b) => a + b, 0);
  }

  // Split large question requests into batches of up to 35 questions and run up to 3 batches in parallel
  const BATCH_SIZE = 35;
  const batches = [];
  let currentBatch = {};
  let currentBatchTotal = 0;

  for (const [type, totalForType] of Object.entries(requestedCounts)) {
    let remaining = totalForType;
    while (remaining > 0) {
      const space = BATCH_SIZE - currentBatchTotal;
      const take = Math.min(remaining, space);
      currentBatch[type] = (currentBatch[type] || 0) + take;
      currentBatchTotal += take;
      remaining -= take;

      if (currentBatchTotal >= BATCH_SIZE) {
        batches.push(currentBatch);
        currentBatch = {};
        currentBatchTotal = 0;
      }
    }
  }
  if (currentBatchTotal > 0) batches.push(currentBatch);

  const systemPrompt = `You are an expert Indian NCERT teacher and school examination paper setter for Classes 1 to 8.
Generate a high-quality, factually 100% accurate, printable ${mode === 'practice' ? 'Practice Sheet' : isObjectiveOnly ? 'Objective Question Paper' : 'Worksheet'}.

STRICT EDUCATIONAL RULES:
1. Follow the exact NCERT textbook and selected chapter(s). If uploaded textbook content is provided, STRICTLY prioritize questions from the uploaded text.
2. Language: Write ALL headings, instructions, questions, options, and answers in ${outputLanguage} (${outputLanguage === 'Hindi' ? 'Devanagari Hindi' : outputLanguage === 'Sanskrit' ? 'Sanskrit' : 'clear Indian school English'}).
3. Age-Appropriate Level: Calibrate reading level and question complexity for Class ${classNum || 5} at "${difficulty}" difficulty.
4. Zero Repetition: Every single question must test a distinct concept/fact from the chapter.
5. ${isObjectiveOnly ? 'OBJECTIVE ONLY: Include ONLY objective questions (mcq, true_false, fill_blanks, match_following, choose_correct, one_word). NEVER include descriptive, short_answer, long_answer, or give_reasons questions!' : 'Include the exact requested mix of question types.'}
6. For "match_following", provide "pairs": [{"left": "...", "right": "..."}] (4 to 5 pairs) where "answer" lists the exact correct matching pairs (e.g., "1-c, 2-a, 3-d, 4-b") and right items are shuffled.
7. For "mcq" and "choose_correct", provide exactly 4 clear options in "options": ["...", "...", "...", "..."].
8. Keep explanations super brief (max 1 short phrase or empty string) for fast output; always include accurate "answer".
9. Return ONLY valid JSON.`;

  const mergedByType = new Map();
  const seenNormalized = new Set();
  const generatedStems = [];
  let resolvedTitle = worksheetTitle || '';
  let resolvedInstructions = null;
  let resolvedTime = '';

  const PARALLEL_WAVES = 3;
  for (let waveStart = 0; waveStart < batches.length; waveStart += PARALLEL_WAVES) {
    const waveBatches = batches.slice(waveStart, waveStart + PARALLEL_WAVES);
    const avoidSnapshot = generatedStems.slice(-50);

    const waveResults = await Promise.all(
      waveBatches.map((batchCounts, offset) => {
        const bIdx = waveStart + offset;
        const breakdownLines = Object.entries(batchCounts)
          .map(([type, count]) => `- ${type} (${QUESTION_TYPE_LABELS[type] || type}): exactly ${count} question(s)`)
          .join('\n');

        const focusHint =
          batches.length > 1
            ? `\nFocus uniquely on distinct subtopics/angles for Set ${bIdx + 1} of ${batches.length} (e.g., ${
                bIdx % 3 === 0
                  ? 'core concepts, definitions, and textbook facts'
                  : bIdx % 3 === 1
                    ? 'application, real-life examples, and reasoning'
                    : 'comparisons, experiments, key terms, and tricky exam details'
              }).`
            : '';

        const avoidBlock =
          avoidSnapshot.length > 0
            ? `\nDO NOT repeat any of these already-generated questions:\n${avoidSnapshot
                .map((t, i) => `${i + 1}. ${t}`)
                .join('\n')}\n`
            : '';

        const userPrompt = `${sourceBlock}

Generation Specifications (Part ${bIdx + 1} of ${batches.length}):${focusHint}
- Mode: ${mode}
- Difficulty: ${difficulty}
- Output Language: ${outputLanguage}
- Include Marks: ${includeMarks ? 'Yes (1 mark for objective/one-word/fill/T-F, 2 marks for very short/give reasons, 3 marks for short answer, 4-5 marks for long answer/match)' : 'No'}
- Exact Question Breakdown Required in this part:
${breakdownLines}
${avoidBlock}
Return ONLY a valid JSON object with this exact schema:
{
  "title": "${worksheetTitle || `${mode === 'practice' ? 'Practice Sheet' : isObjectiveOnly ? 'Objective Assessment' : 'Chapter Worksheet'}`}",
  "instructions": [
    "Read all questions carefully before answering.",
    "All questions are compulsory."
  ],
  "estimatedTime": "${Math.max(20, Math.round(sumCounts * 2))} Minutes",
  "sections": [
    {
      "id": "sec-1",
      "type": "mcq",
      "heading": "Section A: Multiple Choice Questions",
      "instruction": "Tick (✓) the correct option.",
      "questions": [
        {
          "id": "q-1",
          "type": "mcq",
          "text": "Question text here?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "pairs": [],
          "marks": 1,
          "answer": "(b) Option B",
          "explanation": ""
        }
      ]
    }
  ]
}`;

        return callAiJson({ systemPrompt, userPrompt, temperature: 0.4, apiKeyOverride });
      })
    );

    for (const parsed of waveResults) {
      if (!resolvedTitle && parsed.title) resolvedTitle = parsed.title;
      if (!resolvedInstructions && Array.isArray(parsed.instructions)) resolvedInstructions = parsed.instructions;
      if (!resolvedTime && parsed.estimatedTime) resolvedTime = parsed.estimatedTime;

      const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
      for (const sec of rawSections) {
        const secType = sec.type || sec.questions?.[0]?.type || 'short_answer';
        if (isObjectiveOnly && !OBJECTIVE_TYPES.includes(secType)) continue;
        const qs = (Array.isArray(sec.questions) ? sec.questions : []).filter(
          (q) => !isObjectiveOnly || OBJECTIVE_TYPES.includes(q.type || secType)
        );
        if (qs.length === 0) continue;

        if (!mergedByType.has(secType)) {
          mergedByType.set(secType, {
            type: secType,
            heading: sec.heading || QUESTION_TYPE_LABELS[secType] || 'Questions',
            instruction: sec.instruction || '',
            questions: [],
          });
        }
        const bucket = mergedByType.get(secType);
        for (const q of qs) {
          const norm = (q.text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '').slice(0, 75);
          if (norm && seenNormalized.has(norm)) continue;
          if (norm) seenNormalized.add(norm);
          if (q.text) generatedStems.push(q.text.slice(0, 120));
          bucket.questions.push({
            type: q.type || secType,
            text: q.text || '',
            options: Array.isArray(q.options) ? q.options : [],
            pairs: Array.isArray(q.pairs) ? q.pairs : [],
            marks: Number(q.marks) || (OBJECTIVE_TYPES.includes(q.type || secType) ? 1 : 2),
            answer: q.answer || '',
            explanation: q.explanation || '',
          });
        }
      }
    }
  }

  let qCounter = 1;
  const sections = Array.from(mergedByType.values()).map((sec, sIdx) => {
    const letter = String.fromCharCode(65 + (sIdx % 26));
    const cleanTitle = sec.heading.replace(/^Section\s+[A-Z]\s*[:\-–]\s*/i, '');
    return {
      id: `sec-${sIdx + 1}`,
      type: sec.type,
      heading: `Section ${letter}: ${cleanTitle}`,
      instruction: sec.instruction,
      questions: sec.questions.map((q) => ({
        ...q,
        id: `q-${qCounter++}`,
      })),
    };
  });

  const totalMarks = sections.reduce(
    (sum, s) => sum + s.questions.reduce((qs, q) => qs + (Number(q.marks) || 1), 0),
    0
  );

  return {
    kind: 'worksheet',
    title: resolvedTitle || worksheetTitle || 'NCERT Worksheet',
    schoolName,
    instructions: resolvedInstructions || [
      'Read every question carefully before answering.',
      'Write neat and complete answers.',
    ],
    estimatedTime: resolvedTime || `${Math.max(20, Math.round(sumCounts * 2.5))} Minutes`,
    totalMarks,
    includeAnswerKey,
    includeMarks,
    sections,
  };
}

export async function regenerateSingleQuestion({
  classNum,
  subject,
  textbookTitle,
  chapters = [],
  questionType = 'short_answer',
  difficulty = 'Medium',
  outputLanguage = 'English',
  marks = 1,
  existingQuestions = [],
  uploadedText = '',
  apiKeyOverride = '',
}) {
  const chapterNames = chapters.map((c) => `Chapter ${c.number}: ${c.displayTitle || c.title}`).join(', ');
  const existingList = existingQuestions.slice(0, 25).map((q, i) => `${i + 1}. ${q}`).join('\n');

  const systemPrompt = `You are an expert NCERT teacher for Classes 1–8. Generate ONE brand-new, factually accurate ${QUESTION_TYPE_LABELS[questionType] || questionType} question in ${outputLanguage} that does NOT repeat any existing question. Return ONLY valid JSON.`;

  const userPrompt = `Class: Class ${classNum || 5}
Subject: ${subject || ''}
Textbook: ${textbookTitle || 'NCERT'}
Chapter(s): ${chapterNames || 'Uploaded Chapter Content'}
Difficulty: ${difficulty}
Question Type: ${questionType}
Marks: ${marks}
${uploadedText ? `Uploaded Textbook Text (prioritize this):\n"""\n${uploadedText.slice(0, 6000)}\n"""` : ''}

Existing questions to AVOID repeating:
${existingList || 'None'}

Return ONLY valid JSON:
{
  "type": "${questionType}",
  "text": "New question text",
  "options": ${['mcq', 'choose_correct'].includes(questionType) ? '["Option A", "Option B", "Option C", "Option D"]' : '[]'},
  "pairs": ${questionType === 'match_following' ? '[{"left":"A","right":"B"},{"left":"C","right":"D"},{"left":"E","right":"F"},{"left":"G","right":"H"}]' : '[]'},
  "marks": ${Number(marks) || 1},
  "answer": "Accurate answer",
  "explanation": "Brief explanation"
}`;

  const q = await callAiJson({ systemPrompt, userPrompt, temperature: 0.7, apiKeyOverride });
  return {
    type: q.type || questionType,
    text: q.text || '',
    options: Array.isArray(q.options) ? q.options : [],
    pairs: Array.isArray(q.pairs) ? q.pairs : [],
    marks: Number(q.marks) || Number(marks) || 1,
    answer: q.answer || '',
    explanation: q.explanation || '',
  };
}
