import Tesseract from 'tesseract.js';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { callVisionBatchExtract } from './aiService.js';

/**
 * Lightweight local concept/definition/fact extractor over OCR text
 * so even without vision AI, uploaded chapter text is cleanly analyzed.
 */
function analyzeExtractedTextLocally(rawText) {
  const cleaned = rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const sentences = cleaned
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20 && s.length <= 280);

  const definitions = [];
  const defRegex = /^([A-Z][A-Za-z0-9\s-]{1,40}|[\u0900-\u097F\s]{2,40})\s+(is defined as|is a|is an|is the|means|refers to|are called|कहलाता है|कहलाती है|किसे कहते हैं)\s+(.+)$/i;
  for (const s of sentences) {
    const m = s.match(defRegex);
    if (m && definitions.length < 8) {
      definitions.push({ term: m[1].trim(), definition: s });
    }
  }

  const stopWords = new Set([
    'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'which', 'their',
    'they', 'been', 'were', 'when', 'what', 'where', 'there', 'about', 'into',
    'more', 'some', 'such', 'only', 'also', 'than', 'then', 'them', 'these',
    'those', 'very', 'your', 'will', 'would', 'could', 'should', 'because',
    'chapter', 'page', 'figure', 'activity', 'question', 'answer',
  ]);
  const freq = new Map();
  const words = cleaned.match(/[A-Za-z]{4,}|[\u0900-\u097F]{3,}/g) || [];
  for (const w of words) {
    const key = w.toLowerCase();
    if (stopWords.has(key)) continue;
    freq.set(key, (freq.get(key) || 0) + 1);
  }
  const keyTerms = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([term]) => term.charAt(0).toUpperCase() + term.slice(1));

  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const keyConcepts = lines
    .filter((l) => l.length >= 4 && l.length <= 75 && !/[.!?]$/.test(l))
    .slice(0, 8);

  const importantFacts = sentences.slice(0, 8);

  return {
    chapterTitleGuess: lines[0]?.slice(0, 90) || 'Uploaded Chapter Content',
    wordCount: cleaned ? cleaned.split(/\s+/).length : 0,
    keyConcepts: keyConcepts.length ? keyConcepts : keyTerms.slice(0, 5),
    definitions,
    keyTerms,
    importantFacts,
  };
}

/**
 * High-speed OCR & PDF extractor:
 *  - PDFs: parsed concurrently via pdf-parse.
 *  - Images: batched up to 4 images per single Gemini Vision call (3x–6x faster!).
 *  - Fallback: reuses a single warm Tesseract.js worker across all remaining images
 *    so WASM & language models load only ONCE instead of per photo.
 */
export async function processUploadedFiles(files, ocrLanguage = 'eng', apiKeyOverride = '') {
  const resultsByIndex = new Array(files.length);
  const pdfJobs = [];
  const imageItems = [];
  let usedEngine = 'tesseract';

  files.forEach((file, idx) => {
    const mime = file.mimetype || '';
    const isPdf = mime === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      pdfJobs.push({ file, idx, mime });
    } else {
      imageItems.push({ file, idx, mime: mime || 'image/jpeg' });
    }
  });

  // 1. Parse all PDFs in parallel
  await Promise.all(
    pdfJobs.map(async ({ file, idx, mime }) => {
      try {
        const parsed = await pdfParse(file.buffer);
        const text = (parsed.text || '').trim();
        resultsByIndex[idx] = {
          filename: file.originalname,
          mimeType: mime,
          size: file.size,
          pages: parsed.numpages || 1,
          engine: text ? 'pdf-parse' : 'pdf-parse (no embedded text)',
          characterCount: text.length,
          text,
          warning: text
            ? null
            : 'This PDF appears to be a scanned image without selectable text. Upload page photos (PNG/JPG) for OCR extraction.',
        };
      } catch (err) {
        resultsByIndex[idx] = {
          filename: file.originalname,
          mimeType: mime,
          size: file.size,
          engine: 'pdf-parse',
          characterCount: 0,
          text: '',
          warning: `Could not parse PDF: ${err.message}`,
        };
      }
    })
  );

  // 2. Try fast batched Gemini Vision OCR (4 pages per call, up to 2 parallel waves)
  const fallbackToTesseract = [];
  if (imageItems.length > 0) {
    const VISION_BATCH = 4;
    const batches = [];
    for (let i = 0; i < imageItems.length; i += VISION_BATCH) {
      batches.push(imageItems.slice(i, i + VISION_BATCH));
    }

    let visionEnabled = true;
    for (let w = 0; w < batches.length; w += 2) {
      const wave = batches.slice(w, w + 2);
      if (!visionEnabled) {
        for (const b of wave) fallbackToTesseract.push(...b);
        continue;
      }

      await Promise.all(
        wave.map(async (batch) => {
          try {
            const pageTexts = await callVisionBatchExtract({
              images: batch.map((item) => ({
                buffer: item.file.buffer,
                mimeType: item.mime,
                filename: item.file.originalname,
              })),
              ocrLanguage,
              apiKeyOverride,
            });
            usedEngine = 'ai-vision';
            batch.forEach((item, bIdx) => {
              const extracted = (pageTexts[bIdx] || '').trim();
              if (extracted.length > 10) {
                resultsByIndex[item.idx] = {
                  filename: item.file.originalname,
                  mimeType: item.mime,
                  size: item.file.size,
                  engine: 'ai-vision (fast batch)',
                  characterCount: extracted.length,
                  text: extracted,
                  warning: null,
                };
              } else {
                fallbackToTesseract.push(item);
              }
            });
          } catch {
            visionEnabled = false;
            fallbackToTesseract.push(...batch);
          }
        })
      );
    }
  }

  // 3. Reuse ONE warm Tesseract.js worker for any images not processed by Vision AI
  if (fallbackToTesseract.length > 0) {
    const langCode = ocrLanguage === 'hin' ? 'hin' : ocrLanguage === 'eng+hin' ? 'eng+hin' : 'eng';
    const worker = await Tesseract.createWorker(langCode);
    try {
      for (const item of fallbackToTesseract) {
        const res = await worker.recognize(item.file.buffer);
        const extracted = (res?.data?.text || '').trim();
        resultsByIndex[item.idx] = {
          filename: item.file.originalname,
          mimeType: item.mime,
          size: item.file.size,
          engine: `tesseract (${langCode})`,
          characterCount: extracted.length,
          text: extracted,
          warning:
            extracted.length < 15
              ? 'Very little text was detected in this image. Ensure the textbook page photo is well-lit and sharp.'
              : null,
        };
      }
    } finally {
      await worker.terminate();
    }
  }

  const perFileResults = resultsByIndex.filter(Boolean);
  const allTexts = perFileResults
    .map((r, i) => (r.text ? `--- Page ${i + 1}: ${r.filename} ---\n${r.text}` : ''))
    .filter(Boolean);

  const combinedText = allTexts.join('\n\n').trim();
  const analysis = analyzeExtractedTextLocally(combinedText);

  return {
    engine: usedEngine,
    extractedText: combinedText,
    files: perFileResults,
    analysis,
  };
}
