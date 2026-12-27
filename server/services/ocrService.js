import Tesseract from 'tesseract.js';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { callVisionExtract } from './aiService.js';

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

  // Detect definitions ("X is ...", "X means ...", "X refers to ...", "X कहलाता है")
  const definitions = [];
  const defRegex = /^([A-Z][A-Za-z0-9\s-]{1,40}|[\u0900-\u097F\s]{2,40})\s+(is defined as|is a|is an|is the|means|refers to|are called|कहलाता है|कहलाती है|किसे कहते हैं)\s+(.+)$/i;
  for (const s of sentences) {
    const m = s.match(defRegex);
    if (m && definitions.length < 8) {
      definitions.push({ term: m[1].trim(), definition: s });
    }
  }

  // Extract frequent meaningful words as key terms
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

  // Headings / short capitalized lines as key concepts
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
 * Extracts text from uploaded images and PDFs.
 * Strategy:
 *  - PDFs: extract native text via pdf-parse.
 *  - Images: try Gemini Multimodal Vision OCR if AI is configured and active;
 *    always fall back to real local Tesseract.js OCR (supports English & Hindi).
 */
export async function processUploadedFiles(files, ocrLanguage = 'eng', apiKeyOverride = '') {
  const perFileResults = [];
  const allTexts = [];
  let usedEngine = 'tesseract';
  let visionAvailable = true;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const mime = file.mimetype || '';
    const isPdf = mime === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      try {
        const parsed = await pdfParse(file.buffer);
        const text = (parsed.text || '').trim();
        perFileResults.push({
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
        });
        if (text) allTexts.push(`--- Page/File: ${file.originalname} ---\n${text}`);
      } catch (err) {
        perFileResults.push({
          filename: file.originalname,
          mimeType: mime,
          size: file.size,
          engine: 'pdf-parse',
          characterCount: 0,
          text: '',
          warning: `Could not parse PDF: ${err.message}`,
        });
      }
      continue;
    }

    // Image file: try AI Vision first (higher accuracy for complex textbook layouts & Hindi),
    // and seamlessly run Tesseract.js local OCR if AI Vision is unavailable or errors.
    let extracted = '';
    let fileEngine = 'tesseract';

    if (visionAvailable) {
      try {
        const visionText = await callVisionExtract({
          buffer: file.buffer,
          mimeType: mime || 'image/png',
          ocrLanguage,
          apiKeyOverride,
        });
        if (visionText && visionText.trim().length > 10) {
          extracted = visionText.trim();
          fileEngine = 'ai-vision';
          usedEngine = 'ai-vision';
        }
      } catch {
        visionAvailable = false;
      }
    }

    if (!extracted) {
      const langCode = ocrLanguage === 'hin' ? 'hin' : ocrLanguage === 'eng+hin' ? 'eng+hin' : 'eng';
      const result = await Tesseract.recognize(file.buffer, langCode);
      extracted = (result?.data?.text || '').trim();
      fileEngine = `tesseract (${langCode})`;
    }

    perFileResults.push({
      filename: file.originalname,
      mimeType: mime,
      size: file.size,
      engine: fileEngine,
      characterCount: extracted.length,
      text: extracted,
      warning:
        extracted.length < 15
          ? 'Very little text was detected in this image. Ensure the textbook page photo is well-lit and sharp.'
          : null,
    });

    if (extracted) {
      allTexts.push(`--- Page ${i + 1}: ${file.originalname} ---\n${extracted}`);
    }
  }

  const combinedText = allTexts.join('\n\n').trim();
  const analysis = analyzeExtractedTextLocally(combinedText);

  return {
    engine: usedEngine,
    extractedText: combinedText,
    files: perFileResults,
    analysis,
  };
}
