import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileImage,
  FileText,
  X,
  ScanText,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  Lightbulb,
  Tag,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';

export default function UploadChapter({ onOpenAiSettings }) {
  const navigate = useNavigate();

  const [files, setFiles] = useState([]);
  const [ocrLanguage, setOcrLanguage] = useState('eng');
  const [extracting, setExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState('');
  const [result, setResult] = useState(null);
  const [editableText, setEditableText] = useState('');
  const [error, setError] = useState('');

  // Direct quick generation options
  const [classNum, setClassNum] = useState(5);
  const [subject, setSubject] = useState('EVS');
  const [mode, setMode] = useState('mixed');
  const [difficulty, setDifficulty] = useState('Medium');
  const [outputLanguage, setOutputLanguage] = useState('English');
  const [totalQuestions, setTotalQuestions] = useState(15);
  const [generating, setGenerating] = useState(false);

  // Fast client-side image compression for sharp OCR & 10x-30x faster uploads
  const compressImageForOcr = async (file) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf || file.size < 300 * 1024) return file;

    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxDim = 1550;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  };

  const handleFilesAdded = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;
    setError('');
    setFiles((prev) => [...prev, ...incoming].slice(0, 100));
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleExtract = async () => {
    if (files.length === 0) {
      setError('Please select at least one chapter image or PDF file.');
      return;
    }
    setError('');
    setExtracting(true);
    try {
      setExtractStatus(`Optimizing ${files.length} file(s) for fast upload…`);
      const optimizedFiles = await Promise.all(files.map(compressImageForOcr));
      setExtractStatus('Extracting text in parallel…');
      const data = await api.extractChapterFiles(optimizedFiles, ocrLanguage);
      setResult(data);
      setEditableText(data.extractedText || '');
    } catch (err) {
      setError(err.message || 'OCR extraction failed.');
    } finally {
      setExtracting(false);
      setExtractStatus('');
    }
  };

  const handleDirectGenerate = async () => {
    if (!editableText || editableText.trim().length < 20) {
      setError('Please ensure extracted chapter content has enough text before generating.');
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const res = await api.generateContent({
        classNum,
        language: outputLanguage,
        outputLanguage,
        subject,
        chapters: [],
        mode,
        difficulty,
        totalQuestions,
        includeAnswerKey: true,
        includeMarks: true,
        includeStudentFields: true,
        worksheetTitle: `${
          mode === 'notes' ? 'Revision Notes' : mode === 'objective' ? 'Objective Questions' : 'Chapter Worksheet'
        }: ${result?.analysis?.chapterTitleGuess || 'Uploaded Chapter'}`,
        uploadId: result?.uploadId || null,
        uploadedText: editableText,
      });
      navigate(`/editor/${res.worksheet.id}`);
    } catch (err) {
      setError(err.message || 'Failed to generate worksheet from uploaded chapter.');
      if (err.code === 'AI_NOT_CONFIGURED' || err.code === 'AI_KEY_INVALID') {
        onOpenAiSettings?.();
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Upload Your Chapter
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Upload textbook page photos, scanned pages, or PDF files. Our OCR reads the content, identifies key concepts &amp; definitions, and generates worksheets grounded strictly in your pages.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 flex items-start gap-2.5 text-sm text-rose-900">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">{error}</div>
          <button onClick={() => setError('')} className="text-rose-500">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Dropzone Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFilesAdded(e.dataTransfer.files);
          }}
          className="border-2 border-dashed border-brand-300 bg-brand-50/30 hover:bg-brand-50/60 transition-colors rounded-2xl p-8 text-center"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mb-3">
            <Upload className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Drop textbook chapter photos, scanned pages, or PDFs here
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Supports PNG, JPG, WebP, BMP, and PDF • Up to 100 files (25 MB each)
          </p>
          <label className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer shadow-sm">
            <FileImage className="w-4 h-4" />
            Choose Files
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/bmp,application/pdf"
              onChange={(e) => handleFilesAdded(e.target.files)}
              className="hidden"
            />
          </label>
        </div>

        {/* Selected Files List */}
        {files.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Selected Files ({files.length})
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">OCR Language:</label>
                <select
                  value={ocrLanguage}
                  onChange={(e) => setOcrLanguage(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="eng">English</option>
                  <option value="hin">Hindi (हिन्दी)</option>
                  <option value="eng+hin">English + Hindi</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {files.map((file, idx) => {
                const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
                return (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        {isPdf ? (
                          <FileText className="w-4.5 h-4.5 text-rose-600" />
                        ) : (
                          <FileImage className="w-4.5 h-4.5 text-brand-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={extracting}
                onClick={handleExtract}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-bold shadow-sm disabled:opacity-60"
              >
                {extracting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {extractStatus || 'Reading & Extracting Text (OCR)…'}
                  </>
                ) : (
                  <>
                    <ScanText className="w-4 h-4" />
                    Extract Chapter Content
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Extracted Content & Concept Analysis */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Extracted Editable Text */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h2 className="font-bold text-slate-900 text-base">Extracted Chapter Text</h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                Engine: {result.engine} • {result.analysis?.wordCount || 0} words
              </span>
            </div>

            {result.files?.some((f) => f.warning) && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                {result.files
                  .filter((f) => f.warning)
                  .map((f, i) => (
                    <p key={i}>
                      <strong>{f.filename}:</strong> {f.warning}
                    </p>
                  ))}
              </div>
            )}

            <textarea
              rows={13}
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3.5 text-xs leading-relaxed font-mono bg-slate-50 focus:bg-white focus:border-brand-500 outline-none"
              placeholder="Extracted textbook text appears here — you can review or fix any OCR typos before generating."
            />

            {/* Extracted Concepts / Terms / Definitions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3.5">
                <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 mb-2">
                  <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
                  Detected Key Concepts
                </p>
                <ul className="space-y-1 text-xs text-indigo-950 list-disc pl-4">
                  {(result.analysis?.keyConcepts || []).slice(0, 5).map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-amber-50/60 border border-amber-100 p-3.5">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                  <Tag className="w-3.5 h-3.5 text-amber-600" />
                  Identified Key Terms
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(result.analysis?.keyTerms || []).slice(0, 10).map((t, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-semibold text-amber-900"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Generate Directly or Combine with NCERT */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-600" />
                <h2 className="font-bold text-slate-900 text-base">Generate from Uploaded Chapter</h2>
              </div>
              <p className="text-xs text-slate-500">
                Questions &amp; notes will be generated strictly from your uploaded chapter text.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Class</label>
                  <select
                    value={classNum}
                    onChange={(e) => setClassNum(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Class {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Subject</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    {['English', 'Hindi', 'Mathematics', 'EVS', 'Science', 'Social Science', 'Sanskrit'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Output Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    <option value="mixed">Mixed Questions</option>
                    <option value="objective">Objective Only</option>
                    <option value="practice">Practice Sheet</option>
                    <option value="notes">Revision Notes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Language</label>
                  <select
                    value={outputLanguage}
                    onChange={(e) => setOutputLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                  </select>
                </div>
                {mode !== 'notes' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Questions <span className="font-normal text-slate-400">(unlimited)</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={totalQuestions}
                      onChange={(e) => setTotalQuestions(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={generating}
                onClick={handleDirectGenerate}
                className="w-full py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Worksheet…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    Generate Worksheet Now
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate(`/generate?uploadId=${result.uploadId}&class=${classNum}&mode=${mode}`)}
                className="w-full py-2.5 px-4 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                Combine with NCERT Chapters &amp; Full Options
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
