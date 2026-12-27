import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';

const DATA_DIR = process.env.K_SERVICE
  ? '/tmp/vidyasheet-data'
  : path.resolve(process.cwd(), 'data');
const SQLITE_PATH = path.join(DATA_DIR, 'ncert_studio.db');

let mode = 'sqlite';
let sqliteDb = null;
let mongoClient = null;
let mongoDb = null;

export async function initDatabase() {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      mongoClient = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 4000 });
      await mongoClient.connect();
      mongoDb = mongoClient.db();
      await mongoDb.collection('worksheets').createIndex({ createdAt: -1 });
      await mongoDb.collection('worksheets').createIndex({ classNum: 1, subject: 1 });
      mode = 'mongodb';
      console.log('Database connected: MongoDB');
      return { mode };
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local SQLite:', err.message);
    }
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  sqliteDb.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS worksheets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      school_name TEXT DEFAULT '',
      class_num INTEGER,
      language TEXT DEFAULT 'English',
      edition TEXT DEFAULT 'classic_rationalised',
      subject TEXT DEFAULT '',
      textbook_title TEXT DEFAULT '',
      chapters_json TEXT DEFAULT '[]',
      chapters_text TEXT DEFAULT '',
      mode TEXT NOT NULL,
      difficulty TEXT DEFAULT 'Medium',
      source_type TEXT DEFAULT 'ncert',
      upload_id TEXT,
      customization_json TEXT DEFAULT '{}',
      content_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      files_json TEXT NOT NULL,
      ocr_language TEXT DEFAULT 'eng',
      extracted_text TEXT NOT NULL,
      analysis_json TEXT DEFAULT '{}',
      engine TEXT DEFAULT 'tesseract',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_chapters (
      id TEXT PRIMARY KEY,
      edition TEXT NOT NULL,
      class_num INTEGER NOT NULL,
      language TEXT NOT NULL,
      subject TEXT NOT NULL,
      textbook_title TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      chapter_title TEXT NOT NULL,
      unit TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  mode = 'sqlite';
  console.log(`Database connected: SQLite (${SQLITE_PATH})`);
  return { mode };
}

export function getDbMode() {
  return mode;
}

function rowToWorksheet(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    schoolName: row.school_name || '',
    classNum: row.class_num,
    language: row.language,
    edition: row.edition,
    subject: row.subject,
    textbookTitle: row.textbook_title || '',
    chapters: JSON.parse(row.chapters_json || '[]'),
    mode: row.mode,
    difficulty: row.difficulty,
    sourceType: row.source_type,
    uploadId: row.upload_id || null,
    customization: JSON.parse(row.customization_json || '{}'),
    content: JSON.parse(row.content_json || '{}'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listWorksheets({ classNum, subject, mode: filterMode, search } = {}) {
  if (mode === 'mongodb') {
    const query = {};
    if (classNum) query.classNum = Number(classNum);
    if (subject) query.subject = subject;
    if (filterMode) query.mode = filterMode;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { subject: regex },
        { chaptersText: regex },
        { textbookTitle: regex },
      ];
    }
    const docs = await mongoDb.collection('worksheets').find(query).sort({ updatedAt: -1 }).limit(100).toArray();
    return docs.map(({ _id, ...rest }) => rest);
  }

  const clauses = [];
  const params = [];

  if (classNum) {
    clauses.push('class_num = ?');
    params.push(Number(classNum));
  }
  if (subject) {
    clauses.push('subject = ?');
    params.push(subject);
  }
  if (filterMode) {
    clauses.push('mode = ?');
    params.push(filterMode);
  }
  if (search && search.trim()) {
    clauses.push('(LOWER(title) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(chapters_text) LIKE ? OR LOWER(textbook_title) LIKE ?)');
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const stmt = sqliteDb.prepare(`SELECT * FROM worksheets ${where} ORDER BY updated_at DESC LIMIT 100`);
  return stmt.all(...params).map(rowToWorksheet);
}

export async function getWorksheetById(id) {
  if (mode === 'mongodb') {
    const doc = await mongoDb.collection('worksheets').findOne({ id });
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  }
  const stmt = sqliteDb.prepare('SELECT * FROM worksheets WHERE id = ?');
  return rowToWorksheet(stmt.get(id));
}

export async function saveWorksheet(data) {
  const now = new Date().toISOString();
  const id = data.id || uuidv4();
  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  const chaptersText = chapters.map((c) => (typeof c === 'string' ? c : c.title || c.displayTitle || '')).join(', ');

  const record = {
    id,
    title: data.title || 'Untitled Worksheet',
    schoolName: data.schoolName || '',
    classNum: data.classNum ? Number(data.classNum) : null,
    language: data.language || 'English',
    edition: data.edition || 'classic_rationalised',
    subject: data.subject || '',
    textbookTitle: data.textbookTitle || '',
    chapters,
    chaptersText,
    mode: data.mode || 'mixed',
    difficulty: data.difficulty || 'Medium',
    sourceType: data.sourceType || 'ncert',
    uploadId: data.uploadId || null,
    customization: data.customization || {},
    content: data.content || {},
    createdAt: data.createdAt || now,
    updatedAt: now,
  };

  if (mode === 'mongodb') {
    await mongoDb.collection('worksheets').updateOne({ id }, { $set: record }, { upsert: true });
    return record;
  }

  const stmt = sqliteDb.prepare(`
    INSERT INTO worksheets (
      id, title, school_name, class_num, language, edition, subject, textbook_title,
      chapters_json, chapters_text, mode, difficulty, source_type, upload_id,
      customization_json, content_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      school_name = excluded.school_name,
      class_num = excluded.class_num,
      language = excluded.language,
      edition = excluded.edition,
      subject = excluded.subject,
      textbook_title = excluded.textbook_title,
      chapters_json = excluded.chapters_json,
      chapters_text = excluded.chapters_text,
      mode = excluded.mode,
      difficulty = excluded.difficulty,
      source_type = excluded.source_type,
      upload_id = excluded.upload_id,
      customization_json = excluded.customization_json,
      content_json = excluded.content_json,
      updated_at = excluded.updated_at
  `);

  stmt.run(
    record.id,
    record.title,
    record.schoolName,
    record.classNum,
    record.language,
    record.edition,
    record.subject,
    record.textbookTitle,
    JSON.stringify(record.chapters),
    record.chaptersText,
    record.mode,
    record.difficulty,
    record.sourceType,
    record.uploadId,
    JSON.stringify(record.customization),
    JSON.stringify(record.content),
    record.createdAt,
    record.updatedAt
  );

  return getWorksheetById(id);
}

export async function deleteWorksheet(id) {
  if (mode === 'mongodb') {
    const res = await mongoDb.collection('worksheets').deleteOne({ id });
    return res.deletedCount > 0;
  }
  const stmt = sqliteDb.prepare('DELETE FROM worksheets WHERE id = ?');
  const res = stmt.run(id);
  return res.changes > 0;
}

export async function saveUploadRecord(data) {
  const id = data.id || uuidv4();
  const createdAt = new Date().toISOString();
  const record = {
    id,
    files: data.files || [],
    ocrLanguage: data.ocrLanguage || 'eng',
    extractedText: data.extractedText || '',
    analysis: data.analysis || {},
    engine: data.engine || 'tesseract',
    createdAt,
  };

  if (mode === 'mongodb') {
    await mongoDb.collection('uploads').insertOne(record);
    return record;
  }

  const stmt = sqliteDb.prepare(`
    INSERT INTO uploads (id, files_json, ocr_language, extracted_text, analysis_json, engine, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    record.id,
    JSON.stringify(record.files),
    record.ocrLanguage,
    record.extractedText,
    JSON.stringify(record.analysis),
    record.engine,
    record.createdAt
  );
  return record;
}

export async function getUploadById(id) {
  if (mode === 'mongodb') {
    const doc = await mongoDb.collection('uploads').findOne({ id });
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  }
  const stmt = sqliteDb.prepare('SELECT * FROM uploads WHERE id = ?');
  const row = stmt.get(id);
  if (!row) return null;
  return {
    id: row.id,
    files: JSON.parse(row.files_json || '[]'),
    ocrLanguage: row.ocr_language,
    extractedText: row.extracted_text,
    analysis: JSON.parse(row.analysis_json || '{}'),
    engine: row.engine,
    createdAt: row.created_at,
  };
}

export async function listUploads() {
  if (mode === 'mongodb') {
    const docs = await mongoDb.collection('uploads').find({}).sort({ createdAt: -1 }).limit(30).toArray();
    return docs.map(({ _id, ...rest }) => rest);
  }
  const stmt = sqliteDb.prepare('SELECT * FROM uploads ORDER BY created_at DESC LIMIT 30');
  return stmt.all().map((row) => ({
    id: row.id,
    files: JSON.parse(row.files_json || '[]'),
    ocrLanguage: row.ocr_language,
    extractedText: row.extracted_text,
    analysis: JSON.parse(row.analysis_json || '{}'),
    engine: row.engine,
    createdAt: row.created_at,
  }));
}

export async function listCustomChapters({ edition, classNum, subject } = {}) {
  if (mode === 'mongodb') {
    const query = {};
    if (edition) query.edition = edition;
    if (classNum) query.classNum = Number(classNum);
    if (subject) query.subject = subject;
    const docs = await mongoDb.collection('custom_chapters').find(query).sort({ chapterNumber: 1 }).toArray();
    return docs.map(({ _id, ...rest }) => rest);
  }
  const clauses = [];
  const params = [];
  if (edition) {
    clauses.push('edition = ?');
    params.push(edition);
  }
  if (classNum) {
    clauses.push('class_num = ?');
    params.push(Number(classNum));
  }
  if (subject) {
    clauses.push('subject = ?');
    params.push(subject);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const stmt = sqliteDb.prepare(`SELECT * FROM custom_chapters ${where} ORDER BY chapter_number ASC`);
  return stmt.all(...params).map((r) => ({
    id: r.id,
    edition: r.edition,
    classNum: r.class_num,
    language: r.language,
    subject: r.subject,
    textbookTitle: r.textbook_title,
    number: r.chapter_number,
    title: r.chapter_title,
    displayTitle: r.chapter_title,
    unit: r.unit || 'Syllabus Update',
    isCustomUpdate: true,
    createdAt: r.created_at,
  }));
}

export async function addCustomChapter(entry) {
  const record = {
    id: `custom-${uuidv4().slice(0, 8)}`,
    edition: entry.edition || 'ncf_2024',
    classNum: Number(entry.classNum),
    language: entry.language || 'English',
    subject: entry.subject,
    textbookTitle: entry.textbookTitle || 'Updated NCERT Edition',
    number: Number(entry.chapterNumber),
    title: entry.chapterTitle.trim(),
    unit: entry.unit?.trim() || 'Revised Syllabus Update',
    createdAt: new Date().toISOString(),
  };

  if (mode === 'mongodb') {
    await mongoDb.collection('custom_chapters').insertOne(record);
    return { ...record, displayTitle: record.title, isCustomUpdate: true };
  }

  const stmt = sqliteDb.prepare(`
    INSERT INTO custom_chapters (
      id, edition, class_num, language, subject, textbook_title,
      chapter_number, chapter_title, unit, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    record.id,
    record.edition,
    record.classNum,
    record.language,
    record.subject,
    record.textbookTitle,
    record.number,
    record.title,
    record.unit,
    record.createdAt
  );
  return { ...record, displayTitle: record.title, isCustomUpdate: true };
}
