import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  initDatabase,
  getDbMode,
  listWorksheets,
  getWorksheetById,
  saveWorksheet,
  deleteWorksheet,
  saveUploadRecord,
  getUploadById,
  listUploads,
  listCustomChapters,
  addCustomChapter,
} from './server/db.js';
import {
  getCurriculumSummary,
  getSubjectsForSelection,
  getChaptersForSelection,
  EDITIONS,
} from './server/data/ncertCurriculum.js';
import { processUploadedFiles } from './server/services/ocrService.js';
import {
  generateEducationalContent,
  regenerateSingleQuestion,
  checkAiHealth,
  verifyApiKey,
  AiConfigurationError,
} from './server/services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || (process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1');

app.use(cors());
app.use(express.json({ limit: '50mb' }));

function getRequestAiKey(req) {
  const hdr = req.headers['x-ai-api-key'];
  return typeof hdr === 'string' ? hdr.trim() : '';
}

// Configure Multer in-memory upload for images & PDFs (unlimited/up to 100 files, 25MB each)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 100 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/bmp',
      'application/pdf',
    ];
    if (allowed.includes(file.mimetype) || /\.(png|jpe?g|webp|bmp|pdf)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload PNG, JPG, WebP, BMP, or PDF files.'));
    }
  },
});

// ---------------------------------------------------------------------------
// Health & System Status
// ---------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  const ai = await checkAiHealth(getRequestAiKey(req));
  res.json({
    status: 'ok',
    database: getDbMode(),
    ai,
    curriculum: getCurriculumSummary(),
  });
});

app.post('/api/ai/verify', async (req, res) => {
  const apiKey = (req.body?.apiKey || getRequestAiKey(req) || '').trim();
  const result = await verifyApiKey(apiKey);
  res.status(result.ready ? 200 : 400).json(result);
});

// ---------------------------------------------------------------------------
// NCERT Curriculum APIs (Classes 1–8, Dynamic Subjects & Chapters + Updates)
// ---------------------------------------------------------------------------
app.get('/api/curriculum/summary', (_req, res) => {
  res.json(getCurriculumSummary());
});

app.get('/api/curriculum/subjects', (req, res) => {
  const { classNum = 5, language = 'English', edition = 'classic_rationalised' } = req.query;
  const subjects = getSubjectsForSelection({ classNum, language, edition });
  res.json({ classNum: Number(classNum), language, edition, subjects });
});

app.get('/api/curriculum/chapters', async (req, res) => {
  try {
    const { classNum = 5, language = 'English', subject = 'EVS', edition = 'classic_rationalised' } = req.query;
    const result = getChaptersForSelection({ classNum, language, subject, edition });

    // Merge any saved revised syllabus/custom chapter updates for this selection
    const custom = await listCustomChapters({ edition: result.edition || edition, classNum, subject });
    const chapters = [...result.chapters, ...custom].sort((a, b) => a.number - b.number);

    res.json({
      ...result,
      chapters,
      totalChapters: chapters.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/curriculum/custom-chapter', async (req, res) => {
  try {
    const { edition, classNum, language, subject, textbookTitle, chapterNumber, chapterTitle, unit } = req.body;
    if (!classNum || !subject || !chapterNumber || !chapterTitle?.trim()) {
      return res.status(400).json({
        error: 'classNum, subject, chapterNumber, and chapterTitle are required.',
      });
    }
    const created = await addCustomChapter({
      edition,
      classNum,
      language,
      subject,
      textbookTitle,
      chapterNumber,
      chapterTitle,
      unit,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Upload Chapter Images / PDFs + Real OCR Extraction
// ---------------------------------------------------------------------------
app.post('/api/ocr/extract', upload.array('files', 100), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one image or PDF file.' });
    }
    const ocrLanguage = req.body?.ocrLanguage || 'eng';
    const result = await processUploadedFiles(req.files, ocrLanguage, getRequestAiKey(req));

    const saved = await saveUploadRecord({
      files: result.files.map((f) => ({
        filename: f.filename,
        mimeType: f.mimeType,
        size: f.size,
        engine: f.engine,
        characterCount: f.characterCount,
        warning: f.warning,
      })),
      ocrLanguage,
      extractedText: result.extractedText,
      analysis: result.analysis,
      engine: result.engine,
    });

    res.json({
      uploadId: saved.id,
      engine: result.engine,
      extractedText: result.extractedText,
      files: result.files,
      analysis: result.analysis,
      createdAt: saved.createdAt,
    });
  } catch (err) {
    console.error('OCR extraction error:', err);
    res.status(500).json({ error: err.message || 'Failed to process uploaded chapter files.' });
  }
});

app.get('/api/uploads', async (_req, res) => {
  try {
    const uploads = await listUploads();
    res.json({ uploads });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/uploads/:id', async (req, res) => {
  try {
    const item = await getUploadById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Upload record not found.' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// AI Worksheet, Practice Sheet, Objective & Revision Notes Generation
// ---------------------------------------------------------------------------
app.post('/api/generate', async (req, res) => {
  try {
    const payload = req.body || {};
    let uploadedText = payload.uploadedText || '';
    if (!uploadedText && payload.uploadId) {
      const uploadRec = await getUploadById(payload.uploadId);
      if (uploadRec) uploadedText = uploadRec.extractedText || '';
    }

    const editionObj = EDITIONS.find((e) => e.id === payload.edition);
    const generated = await generateEducationalContent({
      ...payload,
      editionName: editionObj?.name || payload.edition,
      uploadedText,
      apiKeyOverride: getRequestAiKey(req),
    });

    // Automatically persist every generated worksheet/notes to History DB!
    const sourceType =
      uploadedText && payload.chapters?.length
        ? 'combined'
        : uploadedText
          ? 'upload'
          : 'ncert';

    const saved = await saveWorksheet({
      title: payload.worksheetTitle?.trim() || generated.title,
      schoolName: payload.schoolName || '',
      classNum: payload.classNum ? Number(payload.classNum) : null,
      language: payload.outputLanguage || payload.language || 'English',
      edition: payload.edition || 'classic_rationalised',
      subject: payload.subject || (sourceType === 'upload' ? 'Uploaded Chapter' : ''),
      textbookTitle: payload.textbookTitle || '',
      chapters: payload.chapters || [],
      mode: payload.mode || 'mixed',
      difficulty: payload.difficulty || 'Medium',
      sourceType,
      uploadId: payload.uploadId || null,
      customization: {
        includeAnswerKey: payload.includeAnswerKey !== false,
        includeMarks: payload.includeMarks !== false,
        includeStudentFields: payload.includeStudentFields !== false,
        fontSize: payload.fontSize || 'medium',
        questionBreakdown: payload.questionBreakdown || {},
      },
      content: generated,
    });

    res.status(201).json({ worksheet: saved });
  } catch (err) {
    if (err instanceof AiConfigurationError) {
      return res.status(err.status).json({ error: err.message, code: err.code });
    }
    console.error('Generation error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate educational content.' });
  }
});

app.post('/api/regenerate-question', async (req, res) => {
  try {
    const payload = req.body || {};
    let uploadedText = payload.uploadedText || '';
    if (!uploadedText && payload.uploadId) {
      const uploadRec = await getUploadById(payload.uploadId);
      if (uploadRec) uploadedText = uploadRec.extractedText || '';
    }

    const question = await regenerateSingleQuestion({
      ...payload,
      uploadedText,
      apiKeyOverride: getRequestAiKey(req),
    });
    res.json({ question });
  } catch (err) {
    if (err instanceof AiConfigurationError) {
      return res.status(err.status).json({ error: err.message, code: err.code });
    }
    console.error('Regenerate question error:', err);
    res.status(500).json({ error: err.message || 'Failed to regenerate question.' });
  }
});

// ---------------------------------------------------------------------------
// Saved Worksheets / History CRUD APIs
// ---------------------------------------------------------------------------
app.get('/api/worksheets', async (req, res) => {
  try {
    const { classNum, subject, mode, search } = req.query;
    const worksheets = await listWorksheets({ classNum, subject, mode, search });
    res.json({ worksheets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/worksheets/:id', async (req, res) => {
  try {
    const worksheet = await getWorksheetById(req.params.id);
    if (!worksheet) return res.status(404).json({ error: 'Worksheet not found.' });
    res.json({ worksheet });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/worksheets', async (req, res) => {
  try {
    const saved = await saveWorksheet(req.body);
    res.status(201).json({ worksheet: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/worksheets/:id', async (req, res) => {
  try {
    const existing = await getWorksheetById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Worksheet not found.' });
    const updated = await saveWorksheet({ ...existing, ...req.body, id: req.params.id });
    res.json({ worksheet: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/worksheets/:id', async (req, res) => {
  try {
    const deleted = await deleteWorksheet(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Worksheet not found.' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Multer & global error handler
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Serve Built Frontend (dist/) in Production / Unified Run
// ---------------------------------------------------------------------------
const distPath = path.resolve(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Start server
await initDatabase();
app.listen(PORT, HOST, () => {
  console.log(`VidyaSheet NCERT Server running at http://localhost:${PORT}`);
});
