/**
 * AI Worksheet, Practice Sheet & Revision Notes Generation Service
 * Supports Google Gemini API (native & OpenAI-compatible) and OpenAI API.
 * Enforces strict NCERT accuracy, uploaded-content grounding, and clean error reporting.
 */

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const DEFAULT_OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export class AiConfigurationError extends Error {
  constructor(message, code = 'AI_NOT_CONFIGURED', status = 503) {
    super(message);
    this.name = 'AiConfigurationError';
    this.code = code;
    this.status = status;
  }
}

function getProviderConfig() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    return { provider: 'gemini', apiKey: geminiKey, model: DEFAULT_GEMINI_MODEL };
  }
  if (openaiKey) {
    return { provider: 'openai', apiKey: openaiKey, model: DEFAULT_OPENAI_MODEL };
  }
  return null;
}

export async function checkAiHealth() {
  const cfg = getProviderConfig();
  if (!cfg) {
    return {
      configured: false,
      ready: false,
      provider: null,
      message: 'No AI API key configured. Set GEMINI_API_KEY (or OPENAI_API_KEY) on the server.',
    };
  }

  try {
    if (cfg.provider === 'gemini') {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/openai/models',
        {
          headers: { Authorization: `Bearer ${cfg.apiKey}` },
          signal: AbortSignal.timeout(6000),
        }
      );
      if (res.ok) {
        return { configured: true, ready: true, provider: 'gemini', model: cfg.model };
      }
      const errText = await res.text();
      return {
        configured: true,
        ready: false,
        provider: 'gemini',
        model: cfg.model,
        code: 'AI_KEY_INVALID',
        message: errText.includes('API key')
          ? 'The configured GEMINI_API_KEY was rejected by Google Gemini API. Please configure a valid Gemini API key.'
          : `Gemini API check returned HTTP ${res.status}.`,
      };
    } else {
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        signal: AbortSignal.timeout(6000),
      });
      return {
        configured: true,
        ready: res.ok,
        provider: 'openai',
        model: cfg.model,
        message: res.ok ? 'Connected' : `OpenAI API check returned HTTP ${res.status}`,
      };
    }
  } catch (err) {
    return {
      configured: true,
      ready: false,
      provider: cfg.provider,
      message: `Unable to reach AI provider: ${err.message}`,
    };
  }
}

/**
 * Low-level LLM JSON call
 */
async function callAiJson({ systemPrompt, userPrompt, temperature = 0.4 }) {
  const cfg = getProviderConfig();
  if (!cfg) {
    throw new AiConfigurationError(
      'AI generation requires a valid GEMINI_API_KEY or OPENAI_API_KEY in the server environment.',
      'AI_NOT_CONFIGURED',
      503
    );
  }

  const endpoint =
    cfg.provider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';

  const res = await fetch(endpoint, {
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
    if (res.status === 400 || res.status === 401 || raw.includes('API key') || raw.includes('API_KEY_INVALID')) {
      throw new AiConfigurationError(
        `Your ${cfg.provider.toUpperCase()} API key was rejected (${res.status}). Please update ${cfg.provider === 'gemini' ? 'GEMINI_API_KEY' : 'OPENAI_API_KEY'} with a valid API key.`,
        'AI_KEY_INVALID',
        401
      );
    }
    if (res.status === 429) {
      throw new AiConfigurationError(
        'AI API rate limit reached. Please wait a moment and try again.',
        'AI_RATE_LIMITED',
        429
      );
    }
    throw new AiConfigurationError(
      `AI generation service error (HTTP ${res.status}): ${raw.slice(0, 240)}`,
      'AI_UPSTREAM_ERROR',
      502
    );
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new AiConfigurationError('AI provider returned an empty response.', 'AI_EMPTY_RESPONSE', 502);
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
 * Multimodal Vision OCR for textbook page images (used first, falls back to Tesseract)
 */
export async function callVisionExtract({ buffer, mimeType, ocrLanguage }) {
  const cfg = getProviderConfig();
  if (!cfg) {
    throw new AiConfigurationError('No AI key for vision OCR', 'AI_NOT_CONFIGURED', 503);
  }

  const base64 = buffer.toString('base64');
  const dataUrl = `data:${mimeType};base64,${base64}`;
  const langHint =
    ocrLanguage === 'hin'
      ? 'Hindi (Devanagari script)'
      : ocrLanguage === 'eng+hin'
        ? 'English and Hindi'
        : 'English';

  const endpoint =
    cfg.provider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';

  const res = await fetch(endpoint, {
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
            {
              type: 'text',
              text: `Transcribe ALL textbook text from this scanned/photographed page accurately in ${langHint}. Preserve headings, numbered lists, definitions, tables, and key boxed notes. Do not add commentary — return only the transcribed textbook text.`,
            },
            {
              type: 'image_url',
              image_url: { url: dataUrl },
            },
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
    mode = 'mixed', // 'mixed' | 'objective' | 'notes' | 'practice'
    difficulty = 'Medium',
    outputLanguage = 'English',
    includeAnswerKey = true,
    includeMarks = true,
    worksheetTitle,
    schoolName = '',
    questionBreakdown = {},
    totalQuestions = 15,
    uploadedText = '',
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
      ? `\nPRIORITY UPLOADED TEXTBOOK CONTENT (You MUST base questions/notes primarily on this exact text — do NOT invent unrelated facts or questions outside this content):\n"""\n${uploadedText.slice(0, 14000)}\n"""`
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

    const parsed = await callAiJson({ systemPrompt, userPrompt, temperature: 0.35 });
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

  // Worksheet / Practice Sheet / Objective / Mixed Mode
  const isObjectiveOnly = mode === 'objective';
  const requestedCounts = {};
  let sumCounts = 0;

  for (const [key, val] of Object.entries(questionBreakdown || {})) {
    const count = Number(val) || 0;
    if (count <= 0) continue;
    if (isObjectiveOnly && !OBJECTIVE_TYPES.includes(key)) continue;
    requestedCounts[key] = count;
    sumCounts += count;
  }

  // Default balanced breakdown if none explicitly specified
  if (sumCounts === 0) {
    const target = Math.max(5, Math.min(40, Number(totalQuestions) || 15));
    if (isObjectiveOnly) {
      requestedCounts.mcq = Math.max(2, Math.round(target * 0.35));
      requestedCounts.fill_blanks = Math.max(1, Math.round(target * 0.25));
      requestedCounts.true_false = Math.max(1, Math.round(target * 0.2));
      requestedCounts.one_word = Math.max(1, target - requestedCounts.mcq - requestedCounts.fill_blanks - requestedCounts.true_false);
    } else {
      requestedCounts.mcq = Math.max(2, Math.round(target * 0.25));
      requestedCounts.fill_blanks = Math.max(2, Math.round(target * 0.15));
      requestedCounts.true_false = Math.max(2, Math.round(target * 0.15));
      requestedCounts.short_answer = Math.max(2, Math.round(target * 0.25));
      requestedCounts.long_answer = Math.max(1, target - requestedCounts.mcq - requestedCounts.fill_blanks - requestedCounts.true_false - requestedCounts.short_answer);
    }
  }

  const breakdownLines = Object.entries(requestedCounts)
    .map(([type, count]) => `- ${type} (${QUESTION_TYPE_LABELS[type] || type}): exactly ${count} question(s)`)
    .join('\n');

  const systemPrompt = `You are an expert Indian NCERT teacher and school examination paper setter for Classes 1 to 8.
Generate a high-quality, factually 100% accurate, printable ${mode === 'practice' ? 'Practice Sheet' : isObjectiveOnly ? 'Objective Question Paper' : 'Worksheet'}.

STRICT EDUCATIONAL RULES:
1. Follow the exact NCERT textbook and selected chapter(s). If uploaded textbook content is provided, STRICTLY prioritize questions from the uploaded text.
2. Language: Write ALL headings, instructions, questions, options, and answers in ${outputLanguage} (${outputLanguage === 'Hindi' ? 'Devanagari Hindi' : outputLanguage === 'Sanskrit' ? 'Sanskrit' : 'clear Indian school English'}).
3. Age-Appropriate Level: Calibrate reading level and question complexity for Class ${classNum || 5} at "${difficulty}" difficulty.
4. Zero Repetition: Every single question must test a distinct concept/fact from the chapter.
5. ${isObjectiveOnly ? 'OBJECTIVE ONLY: Include ONLY objective questions (mcq, true_false, fill_blanks, match_following, choose_correct, one_word). NEVER include descriptive, short_answer, long_answer, or give_reasons questions!' : 'Include the exact requested mix of question types.'}
6. For "match_following", provide "pairs": [{"left": "...", "right": "..."}] (4 to 5 pairs) where "answer" lists the exact correct matching pairs (e.g., "1-c, 2-a, 3-d, 4-b") and "rightColumn" is shuffled.
7. For "mcq" and "choose_correct", provide exactly 4 clear options in "options": ["...", "...", "...", "..."].
8. Always include accurate "answer" (and brief "explanation" if helpful) for every question so the separate Answer Key page is complete and accurate.
9. Return ONLY valid JSON.`;

  const userPrompt = `${sourceBlock}

Generation Specifications:
- Mode: ${mode}
- Difficulty: ${difficulty}
- Output Language: ${outputLanguage}
- Include Marks: ${includeMarks ? 'Yes (assign realistic Indian school marks: 1 mark for objective/one-word/fill/T-F, 2 marks for very short/give reasons, 3 marks for short answer, 4-5 marks for long answer/match)' : 'No'}
- Exact Question Breakdown Required:
${breakdownLines}

Return ONLY a valid JSON object with this exact schema:
{
  "title": "${worksheetTitle || `${mode === 'practice' ? 'Practice Sheet' : isObjectiveOnly ? 'Objective Assessment' : 'Chapter Worksheet'}`}",
  "instructions": [
    "Read all questions carefully before answering.",
    "All questions are compulsory."
  ],
  "estimatedTime": "40 Minutes",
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
          "explanation": "Brief factual explanation"
        }
      ]
    }
  ]
}

For match_following questions, structure each question object as:
{
  "id": "q-m1",
  "type": "match_following",
  "text": "Match the items in Column A with Column B:",
  "pairs": [
    { "left": "Item 1", "right": "Shuffled Match A" },
    { "left": "Item 2", "right": "Shuffled Match B" },
    { "left": "Item 3", "right": "Shuffled Match C" },
    { "left": "Item 4", "right": "Shuffled Match D" }
  ],
  "marks": 4,
  "answer": "1 — Correct Match, 2 — Correct Match, 3 — Correct Match, 4 — Correct Match"
}`;

  const parsed = await callAiJson({ systemPrompt, userPrompt, temperature: 0.4 });

  // Normalize sections & enforce Objective-only constraint defensively
  let qCounter = 1;
  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  const sections = rawSections
    .filter((s) => !isObjectiveOnly || OBJECTIVE_TYPES.includes(s.type))
    .map((sec, sIdx) => {
      const questions = (Array.isArray(sec.questions) ? sec.questions : [])
        .filter((q) => !isObjectiveOnly || OBJECTIVE_TYPES.includes(q.type || sec.type))
        .map((q) => ({
          id: q.id || `q-${qCounter++}`,
          type: q.type || sec.type || 'short_answer',
          text: q.text || '',
          options: Array.isArray(q.options) ? q.options : [],
          pairs: Array.isArray(q.pairs) ? q.pairs : [],
          marks: Number(q.marks) || (OBJECTIVE_TYPES.includes(q.type || sec.type) ? 1 : 2),
          answer: q.answer || '',
          explanation: q.explanation || '',
        }));

      return {
        id: sec.id || `sec-${sIdx + 1}`,
        type: sec.type || questions[0]?.type || 'short_answer',
        heading: sec.heading || QUESTION_TYPE_LABELS[sec.type] || `Section ${String.fromCharCode(65 + sIdx)}`,
        instruction: sec.instruction || '',
        questions,
      };
    })
    .filter((s) => s.questions.length > 0);

  const totalMarks = sections.reduce(
    (sum, s) => sum + s.questions.reduce((qs, q) => qs + (Number(q.marks) || 1), 0),
    0
  );

  return {
    kind: 'worksheet',
    title: parsed.title || worksheetTitle || 'NCERT Worksheet',
    schoolName,
    instructions: Array.isArray(parsed.instructions)
      ? parsed.instructions
      : ['Read every question carefully before answering.', 'Write neat and complete answers.'],
    estimatedTime: parsed.estimatedTime || '45 Minutes',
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

  const q = await callAiJson({ systemPrompt, userPrompt, temperature: 0.7 });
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
