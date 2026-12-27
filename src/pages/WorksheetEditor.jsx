import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Printer,
  Download,
  Image as ImageIcon,
  FileDown,
  Edit3,
  Eye,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Check,
  Loader2,
  AlertCircle,
  X,
  KeyRound,
  Type,
  BookOpenText,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import {
  exportAllPagesImages,
  exportSinglePageImage,
  exportPagesToPdf,
} from '../utils/exportWorksheet';

const TYPE_OPTIONS = [
  { value: 'mcq', label: 'Multiple Choice (MCQ)' },
  { value: 'fill_blanks', label: 'Fill in the Blanks' },
  { value: 'true_false', label: 'True or False' },
  { value: 'one_word', label: 'One-Word Answer' },
  { value: 'very_short', label: 'Very Short Answer' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer' },
  { value: 'give_reasons', label: 'Give Reasons' },
  { value: 'complete_sentences', label: 'Complete the Sentence' },
];

/**
 * Estimates vertical weight of a question based on layout density so each A4 page
 * packs maximum questions cleanly without overflowing page margins.
 */
function questionWeight(q, density = 'compact') {
  const withLines = density === 'lines';
  const textLen = (q.text || '').length;
  const extraLines = textLen > 125 ? Math.ceil((textLen - 125) / 110) * 0.45 : 0;

  if (q.type === 'match_following') {
    const pairCount = q.pairs?.length || 4;
    return (density === 'compact' ? 2.6 : 3.4) + pairCount * 0.35;
  }
  if (q.type === 'mcq' || q.type === 'choose_correct') {
    return (density === 'compact' ? 1.85 : 2.3) + extraLines;
  }
  if (q.type === 'long_answer') {
    return (withLines ? 3.8 : density === 'compact' ? 1.35 : 1.75) + extraLines;
  }
  if (q.type === 'short_answer' || q.type === 'give_reasons') {
    return (withLines ? 2.8 : density === 'compact' ? 1.2 : 1.55) + extraLines;
  }
  if (q.type === 'very_short') {
    return (withLines ? 2.0 : density === 'compact' ? 1.05 : 1.35) + extraLines;
  }
  return (density === 'compact' ? 1.0 : 1.3) + extraLines;
}

function paginateSections(sections, fontSize, density = 'compact') {
  const isCompact = density === 'compact';
  const firstPageLimit = isCompact
    ? fontSize === 'large'
      ? 22
      : fontSize === 'small'
        ? 33
        : 28
    : fontSize === 'large'
      ? 16
      : fontSize === 'small'
        ? 23
        : 19;
  const nextPageLimit = isCompact
    ? fontSize === 'large'
      ? 27
      : fontSize === 'small'
        ? 40
        : 34
    : fontSize === 'large'
      ? 20
      : fontSize === 'small'
        ? 28
        : 24;

  const pages = [];
  let current = [];
  let used = 0;
  let limit = firstPageLimit;
  let globalQNum = 1;

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const sec = sections[sIdx];
    const headerCost = isCompact ? 1.15 : 1.45;
    let secChunk = null;

    for (let qIdx = 0; qIdx < sec.questions.length; qIdx++) {
      const q = sec.questions[qIdx];
      const qCost = questionWeight(q, density);
      const cost = qCost + (secChunk ? 0 : headerCost);

      if (used + cost > limit && current.length > 0) {
        pages.push(current);
        current = [];
        used = 0;
        limit = nextPageLimit;
        secChunk = null;
      }

      if (!secChunk) {
        secChunk = {
          sectionIndex: sIdx,
          id: sec.id,
          heading: qIdx === 0 ? sec.heading : `${sec.heading} (contd.)`,
          instruction: qIdx === 0 ? sec.instruction : '',
          isContinuation: qIdx > 0,
          type: sec.type,
          questions: [],
        };
        current.push(secChunk);
        used += headerCost;
      }

      secChunk.questions.push({ ...q, qIndex: qIdx, displayNumber: globalQNum++ });
      used += qCost;
    }
  }

  if (current.length > 0) pages.push(current);
  return pages.length > 0 ? pages : [[]];
}

export default function WorksheetEditor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [worksheet, setWorksheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const [regenKey, setRegenKey] = useState('');

  // Add Question Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newQ, setNewQ] = useState({
    sectionIndex: 0,
    type: 'short_answer',
    text: '',
    optionsText: '',
    marks: 2,
    answer: '',
  });

  // Bulk Upload / Paste Unlimited Practice Questions Modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkType, setBulkType] = useState('short_answer');
  const [bulkMarks, setBulkMarks] = useState(1);
  const [bulkSectionIdx, setBulkSectionIdx] = useState(0);

  const handleBulkFileSelected = async (file) => {
    if (!file) return;
    const text = await file.text();
    setBulkText((prev) => (prev ? `${prev}\n${text}` : text));
  };

  const handleBulkImportSubmit = (e) => {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const imported = lines.map((line, idx) => {
      // Optional format: "Question text | Answer" or plain "Question text"
      const [qPart, ...ansParts] = line.split('|');
      const cleanQ = qPart.replace(/^(?:Q?\d+[.):\-\s]+)/i, '').trim();
      const ans = ansParts.join('|').trim();
      return {
        id: `q-bulk-${Date.now()}-${idx}`,
        type: bulkType,
        text: cleanQ || line,
        options: [],
        pairs: [],
        marks: Math.max(1, Number(bulkMarks) || 1),
        answer: ans || '',
        explanation: '',
      };
    });

    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      if (nextSections.length === 0) {
        nextSections.push({
          id: 'sec-bulk',
          type: bulkType,
          heading: 'Section A: Practice Questions',
          instruction: 'Answer the following questions.',
          questions: imported,
        });
      } else {
        const idx = Math.min(Number(bulkSectionIdx) || 0, nextSections.length - 1);
        nextSections[idx] = {
          ...nextSections[idx],
          questions: [...nextSections[idx].questions, ...imported],
        };
      }
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });

    setShowBulkModal(false);
    setBulkText('');
    showToast(`Added ${imported.length} practice questions!`);
  };

  const pageRefs = useRef([]);

  useEffect(() => {
    setLoading(true);
    api
      .getWorksheet(id)
      .then((res) => {
        setWorksheet(res.worksheet);
        setError('');
      })
      .catch((err) => setError(err.message || 'Worksheet not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const isNotes = worksheet?.content?.kind === 'notes' || worksheet?.mode === 'notes';
  const customization = worksheet?.customization || {};
  const fontSize = customization.fontSize || 'medium';
  const density = customization.density || 'compact';
  const isCompact = density === 'compact';
  const includeAnswerKey = customization.includeAnswerKey !== false;
  const includeMarks = customization.includeMarks !== false;
  const includeStudentFields = customization.includeStudentFields !== false;

  const sections = worksheet?.content?.sections || [];

  const totalMarks = useMemo(() => {
    if (isNotes) return 0;
    return sections.reduce(
      (sum, sec) => sum + (sec.questions || []).reduce((qs, q) => qs + (Number(q.marks) || 1), 0),
      0
    );
  }, [sections, isNotes]);

  const paginatedPages = useMemo(
    () => (isNotes ? [] : paginateSections(sections, fontSize, density)),
    [sections, fontSize, density, isNotes]
  );

  // Build flat answer key list matching global display numbers, paginated cleanly for large sheets
  const answerKeyRows = useMemo(() => {
    if (isNotes) return [];
    const rows = [];
    let num = 1;
    for (const sec of sections) {
      for (const q of sec.questions || []) {
        rows.push({
          number: num++,
          sectionHeading: sec.heading,
          type: q.type,
          answer: q.answer || 'Teacher / Student response',
          explanation: q.explanation || '',
        });
      }
    }
    return rows;
  }, [sections, isNotes]);

  const answerKeyPages = useMemo(() => {
    if (answerKeyRows.length === 0) return [];
    const perPage = isCompact ? 44 : 26;
    const chunks = [];
    for (let i = 0; i < answerKeyRows.length; i += perPage) {
      chunks.push(answerKeyRows.slice(i, i + perPage));
    }
    return chunks;
  }, [answerKeyRows, isCompact]);

  const showToast = (msg) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2800);
  };

  const updateCustomization = (patch) => {
    setWorksheet((prev) => ({
      ...prev,
      customization: { ...(prev.customization || {}), ...patch },
    }));
  };

  const updateWorksheetField = (field, value) => {
    setWorksheet((prev) => ({ ...prev, [field]: value }));
  };

  const updateContentField = (field, value) => {
    setWorksheet((prev) => ({
      ...prev,
      content: { ...(prev.content || {}), [field]: value },
    }));
  };

  const updateSection = (sIdx, patch) => {
    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      nextSections[sIdx] = { ...nextSections[sIdx], ...patch };
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });
  };

  const updateQuestion = (sIdx, qIdx, patch) => {
    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      const nextQuestions = [...nextSections[sIdx].questions];
      nextQuestions[qIdx] = { ...nextQuestions[qIdx], ...patch };
      nextSections[sIdx] = { ...nextSections[sIdx], questions: nextQuestions };
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });
  };

  const deleteQuestion = (sIdx, qIdx) => {
    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      const nextQuestions = nextSections[sIdx].questions.filter((_, i) => i !== qIdx);
      if (nextQuestions.length === 0) {
        nextSections.splice(sIdx, 1);
      } else {
        nextSections[sIdx] = { ...nextSections[sIdx], questions: nextQuestions };
      }
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });
  };

  const moveQuestion = (sIdx, qIdx, direction) => {
    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      const qs = [...nextSections[sIdx].questions];
      const target = qIdx + direction;
      if (target < 0 || target >= qs.length) return prev;
      [qs[qIdx], qs[target]] = [qs[target], qs[qIdx]];
      nextSections[sIdx] = { ...nextSections[sIdx], questions: qs };
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });
  };

  const handleRegenerateQuestion = async (sIdx, qIdx, q) => {
    const key = `${sIdx}-${qIdx}`;
    setRegenKey(key);
    setError('');
    try {
      const allQuestionTexts = sections.flatMap((s) => (s.questions || []).map((item) => item.text));
      const res = await api.regenerateQuestion({
        classNum: worksheet.classNum,
        subject: worksheet.subject,
        textbookTitle: worksheet.textbookTitle,
        chapters: worksheet.chapters,
        questionType: q.type,
        difficulty: worksheet.difficulty,
        outputLanguage: worksheet.language,
        marks: q.marks,
        existingQuestions: allQuestionTexts,
        uploadId: worksheet.uploadId,
      });
      updateQuestion(sIdx, qIdx, res.question);
      showToast('Question regenerated!');
    } catch (err) {
      setError(err.message || 'Could not regenerate question.');
    } finally {
      setRegenKey('');
    }
  };

  const handleAddQuestionSubmit = (e) => {
    e.preventDefault();
    if (!newQ.text.trim()) return;
    const options =
      newQ.type === 'mcq'
        ? newQ.optionsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const createdQ = {
      id: `q-custom-${Date.now()}`,
      type: newQ.type,
      text: newQ.text.trim(),
      options,
      pairs: [],
      marks: Number(newQ.marks) || 1,
      answer: newQ.answer.trim(),
      explanation: '',
    };

    setWorksheet((prev) => {
      const nextSections = [...(prev.content?.sections || [])];
      if (nextSections.length === 0) {
        nextSections.push({
          id: 'sec-custom',
          type: newQ.type,
          heading: 'Section A: Practice Questions',
          instruction: 'Answer the following questions.',
          questions: [createdQ],
        });
      } else {
        const idx = Math.min(Number(newQ.sectionIndex) || 0, nextSections.length - 1);
        nextSections[idx] = {
          ...nextSections[idx],
          questions: [...nextSections[idx].questions, createdQ],
        };
      }
      return { ...prev, content: { ...prev.content, sections: nextSections } };
    });

    setShowAddModal(false);
    setNewQ({ sectionIndex: 0, type: 'short_answer', text: '', optionsText: '', marks: 2, answer: '' });
    showToast('Question added!');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await api.updateWorksheet(worksheet.id, {
        title: worksheet.title,
        schoolName: worksheet.schoolName,
        customization: worksheet.customization,
        content: {
          ...worksheet.content,
          title: worksheet.title,
          schoolName: worksheet.schoolName,
          totalMarks,
        },
      });
      setWorksheet(res.worksheet);
      showToast('Changes saved to History!');
    } catch (err) {
      setError(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  // Export handlers (force preview mode cleanly before capturing DOM)
  const runExport = async (kind) => {
    const wasEditing = editMode;
    if (wasEditing) setEditMode(false);
    setExportStatus(`Preparing ${kind.toUpperCase()}…`);

    // Allow React to flush clean preview DOM before screenshot capture
    await new Promise((r) => setTimeout(r, 140));

    try {
      const nodes = pageRefs.current.filter(Boolean);
      if (kind === 'pdf') {
        await exportPagesToPdf(nodes, worksheet.title, (cur, tot) =>
          setExportStatus(`Rendering PDF page ${cur}/${tot}…`)
        );
        showToast('PDF downloaded!');
      } else if (kind === 'png' || kind === 'jpeg') {
        const res = await exportAllPagesImages(nodes, worksheet.title, kind, (cur, tot) =>
          setExportStatus(`Exporting ${kind.toUpperCase()} page ${cur}/${tot}…`)
        );
        showToast(
          res.bundledZip
            ? `Exported all ${res.count} pages as ${kind.toUpperCase()} ZIP!`
            : `${kind.toUpperCase()} image downloaded!`
        );
      }
    } catch (err) {
      setError(err.message || `Failed to export ${kind.toUpperCase()}.`);
    } finally {
      setExportStatus('');
      if (wasEditing) setEditMode(true);
    }
  };

  const handleExportSinglePage = async (pageIdx, format) => {
    const wasEditing = editMode;
    if (wasEditing) setEditMode(false);
    await new Promise((r) => setTimeout(r, 120));
    try {
      const node = pageRefs.current[pageIdx];
      if (node) {
        await exportSinglePageImage(node, worksheet.title, pageIdx, format);
        showToast(`Page ${pageIdx + 1} exported as ${format.toUpperCase()}!`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (wasEditing) setEditMode(true);
    }
  };

  // Notes editor helper
  const updateNotesField = (field, value) => {
    setWorksheet((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        notes: { ...(prev.content?.notes || {}), [field]: value },
      },
    }));
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <p className="text-sm font-semibold">Loading printable A4 studio…</p>
      </div>
    );
  }

  if (!worksheet) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Worksheet Not Found</h2>
        <p className="text-sm text-slate-500">{error || 'This worksheet may have been deleted.'}</p>
        <Link to="/history" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">
          Back to Saved History
        </Link>
      </div>
    );
  }

  const fontClass =
    fontSize === 'small' ? 'a4-font-small' : fontSize === 'large' ? 'a4-font-large' : 'a4-font-medium';

  const chapterLabel =
    (worksheet.chapters || []).map((c) => c.displayTitle || c.title).join(', ') ||
    (worksheet.sourceType === 'upload' ? 'Uploaded Chapter' : '');

  // Reset refs array before render
  pageRefs.current = [];
  const registerPageRef = (el, idx) => {
    pageRefs.current[idx] = el;
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar (Hidden when printing) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3.5 sticky top-16 z-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600"
              title="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-extrabold text-slate-900 text-base truncate">{worksheet.title}</h1>
              <p className="text-xs text-slate-500 truncate">
                {worksheet.classNum ? `Class ${worksheet.classNum}` : ''}
                {worksheet.subject ? ` • ${worksheet.subject}` : ''}
                {worksheet.language ? ` • ${worksheet.language}` : ''}
                {!isNotes ? ` • ${totalMarks} Marks` : ' • Revision Notes'}
              </p>
            </div>
          </div>

          {/* Primary Save + Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Changes
            </button>

            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('png')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-xs"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              PNG
            </button>

            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('jpeg')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              JPG
            </button>

            <button
              type="button"
              disabled={Boolean(exportStatus)}
              onClick={() => runExport('pdf')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
            >
              <FileDown className="w-3.5 h-3.5" />
              PDF
            </button>

            <button
              type="button"
              onClick={() => {
                setEditMode(false);
                setTimeout(() => window.print(), 100);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A4
            </button>
          </div>
        </div>

        {/* Secondary Editor Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                editMode
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {editMode ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              {editMode ? 'Switch to Clean Preview' : 'Edit Worksheet Content'}
            </button>

            {!isNotes && (
              <>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Question
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Bulk Upload Questions
                </button>
              </>
            )}

            {/* Font Size Switcher */}
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-xs">
              <Type className="w-3.5 h-3.5 text-slate-500 ml-1" />
              {['small', 'medium', 'large'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updateCustomization({ fontSize: sz })}
                  className={`px-2 py-0.5 rounded font-bold capitalize ${
                    fontSize === sz ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            {/* Page Density Switcher */}
            {!isNotes && (
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-xs">
                {[
                  { id: 'compact', label: 'Max / Page' },
                  { id: 'standard', label: 'Standard' },
                  { id: 'lines', label: 'Writing Lines' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateCustomization({ density: opt.id })}
                    className={`px-2 py-0.5 rounded font-bold ${
                      density === opt.id ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!isNotes && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAnswerKey}
                  onChange={(e) => updateCustomization({ includeAnswerKey: e.target.checked })}
                  className="accent-brand-700"
                />
                Answer Key Page
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMarks}
                  onChange={(e) => updateCustomization({ includeMarks: e.target.checked })}
                  className="accent-brand-700"
                />
                Marks
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeStudentFields}
                  onChange={(e) => updateCustomization({ includeStudentFields: e.target.checked })}
                  className="accent-brand-700"
                />
                Name &amp; Date
              </label>
            </div>
          )}
        </div>

        {/* Status Feedback */}
        {(exportStatus || savedToast || error) && (
          <div className="flex items-center gap-3 text-xs pt-1">
            {exportStatus && (
              <span className="inline-flex items-center gap-1.5 text-brand-700 font-bold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {exportStatus}
              </span>
            )}
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <Check className="w-3.5 h-3.5" />
                {savedToast}
              </span>
            )}
            {error && (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </span>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* A4 PRINTABLE PAGES CONTAINER                                        */}
      {/* =================================================================== */}
      <div className="print-only-container a4-sheet-wrapper w-full overflow-x-auto py-2">
        <div className="w-max min-w-full mx-auto flex flex-col items-center gap-8 px-2">
        {isNotes ? (
          /* -------------------- REVISION NOTES A4 SHEET -------------------- */
          <div className="flex flex-col items-center gap-2">
            <div className="no-print w-[794px] flex items-center justify-between text-xs text-slate-500 px-1">
              <span className="font-bold">Page 1 — Revision Notes (A4 Format)</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportSinglePage(0, 'png')}
                  className="text-brand-700 font-bold hover:underline"
                >
                  Save Page PNG
                </button>
                <span>•</span>
                <button
                  onClick={() => handleExportSinglePage(0, 'jpeg')}
                  className="text-indigo-700 font-bold hover:underline"
                >
                  Save Page JPG
                </button>
              </div>
            </div>

            <article
              ref={(el) => registerPageRef(el, 0)}
              data-page-label="revision-notes"
              className={`a4-sheet ${fontClass}`}
            >
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-3.5 mb-5 text-center">
                {editMode ? (
                  <div className="space-y-2">
                    <input
                      value={worksheet.schoolName || ''}
                      onChange={(e) => updateWorksheetField('schoolName', e.target.value)}
                      placeholder="School / Academy Name (optional)"
                      className="w-full text-center font-bold uppercase tracking-wider text-sm border border-dashed border-brand-300 rounded px-2 py-1"
                    />
                    <input
                      value={worksheet.title || ''}
                      onChange={(e) => updateWorksheetField('title', e.target.value)}
                      className="w-full text-center font-extrabold text-xl border border-dashed border-brand-400 rounded px-2 py-1"
                    />
                  </div>
                ) : (
                  <>
                    {worksheet.schoolName && (
                      <p className="text-sm font-bold uppercase tracking-widest text-slate-700">
                        {worksheet.schoolName}
                      </p>
                    )}
                    <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">{worksheet.title}</h2>
                  </>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-700">
                  {worksheet.classNum && <span>Class: {worksheet.classNum}</span>}
                  {worksheet.subject && <span>Subject: {worksheet.subject}</span>}
                  {chapterLabel && <span>Chapter: {chapterLabel}</span>}
                </div>
              </div>

              {/* Notes Body */}
              <div className="space-y-5 flex-1">
                {/* Summary */}
                {worksheet.content?.notes?.summary && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2 flex items-center gap-1.5">
                      <BookOpenText className="w-3.5 h-3.5" />
                      1. Chapter Summary
                    </h3>
                    {editMode ? (
                      <textarea
                        rows={4}
                        value={worksheet.content.notes.summary}
                        onChange={(e) => updateNotesField('summary', e.target.value)}
                        className="w-full border border-brand-300 rounded-lg p-2 text-inherit"
                      />
                    ) : (
                      <p className="text-slate-800 whitespace-pre-line">{worksheet.content.notes.summary}</p>
                    )}
                  </section>
                )}

                {/* Definitions */}
                {worksheet.content?.notes?.definitions?.length > 0 && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2">
                      2. Important Definitions
                    </h3>
                    <div className="space-y-1.5">
                      {worksheet.content.notes.definitions.map((d, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                          <span className="font-bold text-slate-950">{d.term}: </span>
                          <span className="text-slate-800">{d.definition}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Key Points */}
                {worksheet.content?.notes?.keyPoints?.length > 0 && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2">
                      3. Key Points to Remember
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-slate-800">
                      {worksheet.content.notes.keyPoints.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Important Facts */}
                {worksheet.content?.notes?.importantFacts?.length > 0 && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2">
                      4. Important Facts
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-slate-800">
                      {worksheet.content.notes.importantFacts.map((fact, idx) => (
                        <li key={idx}>{fact}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Important Terms & Meanings */}
                {worksheet.content?.notes?.termsAndMeanings?.length > 0 && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2">
                      5. Important Terms &amp; Meanings
                    </h3>
                    <table className="w-full border-collapse border border-slate-300 text-[0.92em]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-300 px-2.5 py-1.5 text-left w-1/3">Term</th>
                          <th className="border border-slate-300 px-2.5 py-1.5 text-left">Meaning</th>
                        </tr>
                      </thead>
                      <tbody>
                        {worksheet.content.notes.termsAndMeanings.map((tm, idx) => (
                          <tr key={idx}>
                            <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">{tm.term}</td>
                            <td className="border border-slate-300 px-2.5 py-1.5">{tm.meaning}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                )}

                {/* Important Q&A */}
                {worksheet.content?.notes?.importantQA?.length > 0 && (
                  <section>
                    <h3 className="font-extrabold text-brand-900 uppercase tracking-wide text-xs border-b border-slate-300 pb-1 mb-2">
                      6. Important Questions &amp; Answers
                    </h3>
                    <div className="space-y-2.5">
                      {worksheet.content.notes.importantQA.map((qa, idx) => (
                        <div key={idx}>
                          <p className="font-bold text-slate-950">
                            Q{idx + 1}. {qa.question}
                          </p>
                          <p className="text-slate-800 pl-4 mt-0.5">
                            <span className="font-semibold">Ans:</span> {qa.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Quick Revision & Memory Tips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {worksheet.content?.notes?.quickRevision?.length > 0 && (
                    <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
                      <h3 className="font-extrabold text-indigo-900 text-xs uppercase mb-1.5">
                        Quick Revision Checklist
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-[0.92em]">
                        {worksheet.content.notes.quickRevision.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {worksheet.content?.notes?.memoryTips?.length > 0 && (
                    <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                      <h3 className="font-extrabold text-amber-900 text-xs uppercase mb-1.5">
                        Memory Tips
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-[0.92em]">
                        {worksheet.content.notes.memoryTips.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              </div>

              <footer className="mt-6 pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span>{worksheet.textbookTitle || 'NCERT Revision Notes'}</span>
                <span>Page 1</span>
              </footer>
            </article>
          </div>
        ) : (
          /* -------------------- WORKSHEET A4 PAGES -------------------- */
          <>
            {paginatedPages.map((pageSections, pageIdx) => (
              <div key={`page-${pageIdx}`} className="flex flex-col items-center gap-2">
                {/* Per-Page Action Strip (Non-Printable) */}
                <div className="no-print w-[794px] flex items-center justify-between text-xs text-slate-500 px-1">
                  <span className="font-bold">
                    Page {pageIdx + 1} of {paginatedPages.length + (includeAnswerKey ? answerKeyPages.length : 0)} — Question Paper
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExportSinglePage(pageIdx, 'png')}
                      className="text-brand-700 font-bold hover:underline"
                    >
                      Download Page {pageIdx + 1} PNG
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => handleExportSinglePage(pageIdx, 'jpeg')}
                      className="text-indigo-700 font-bold hover:underline"
                    >
                      JPG
                    </button>
                  </div>
                </div>

                {/* Printable A4 Sheet */}
                <article
                  ref={(el) => registerPageRef(el, pageIdx)}
                  data-page-label={`worksheet-p${pageIdx + 1}`}
                  className={`a4-sheet ${isCompact ? 'a4-sheet-compact' : ''} ${fontClass}`}
                >
                  {/* Full School Exam Header on Page 1 */}
                  {pageIdx === 0 ? (
                    <header className={`border-b-2 border-slate-900 ${isCompact ? 'pb-2 mb-3' : 'pb-3.5 mb-5'}`}>
                      <div className="text-center">
                        {editMode ? (
                          <div className="space-y-1.5 mb-2">
                            <input
                              value={worksheet.schoolName || ''}
                              onChange={(e) => updateWorksheetField('schoolName', e.target.value)}
                              placeholder="Enter School Name (optional)"
                              className="w-full text-center font-bold uppercase tracking-wider text-sm border border-dashed border-brand-300 rounded px-2 py-1"
                            />
                            <input
                              value={worksheet.title || ''}
                              onChange={(e) => updateWorksheetField('title', e.target.value)}
                              className="w-full text-center font-extrabold text-xl border border-dashed border-brand-400 rounded px-2 py-1"
                            />
                          </div>
                        ) : (
                          <>
                            {worksheet.schoolName && (
                              <p className={`${isCompact ? 'text-xs' : 'text-sm'} font-bold uppercase tracking-widest text-slate-800`}>
                                {worksheet.schoolName}
                              </p>
                            )}
                            <h2 className={`${isCompact ? 'text-lg' : 'text-xl'} font-extrabold text-slate-950 tracking-tight mt-0.5`}>
                              {worksheet.title}
                            </h2>
                          </>
                        )}
                      </div>

                      <div className={`${isCompact ? 'mt-1.5 pt-1.5 text-[11px]' : 'mt-2.5 pt-2 text-xs'} flex flex-wrap items-center justify-between gap-2 font-bold text-slate-800 border-t border-slate-300`}>
                        <span>
                          Class: {worksheet.classNum || '—'} &nbsp;|&nbsp; Subject: {worksheet.subject || '—'}
                        </span>
                        <span>
                          {worksheet.content?.estimatedTime ? `Time: ${worksheet.content.estimatedTime}` : ''}
                          {includeMarks ? `  |  Max. Marks: ${totalMarks}` : ''}
                        </span>
                      </div>

                      {chapterLabel && (
                        <p className={`${isCompact ? 'text-[11px] mt-0.5' : 'text-xs mt-1'} text-slate-700`}>
                          <span className="font-bold">Chapter(s):</span> {chapterLabel}
                          {worksheet.textbookTitle ? ` (${worksheet.textbookTitle})` : ''}
                        </p>
                      )}

                      {includeStudentFields && (
                        <div className={`${isCompact ? 'mt-2 pt-1.5 text-[11px]' : 'mt-3 pt-2 text-xs'} grid grid-cols-12 gap-3 font-semibold text-slate-800 border-t border-dashed border-slate-300`}>
                          <div className="col-span-6 flex items-end gap-1.5">
                            <span className="shrink-0">Student Name:</span>
                            <span className="flex-1 border-b border-slate-500 h-3.5" />
                          </div>
                          <div className="col-span-3 flex items-end gap-1.5">
                            <span className="shrink-0">Roll No:</span>
                            <span className="flex-1 border-b border-slate-500 h-3.5" />
                          </div>
                          <div className="col-span-3 flex items-end gap-1.5">
                            <span className="shrink-0">Date:</span>
                            <span className="flex-1 border-b border-slate-500 h-3.5" />
                          </div>
                        </div>
                      )}

                      {worksheet.content?.instructions?.length > 0 && (
                        <div className={`${isCompact ? 'mt-1.5 text-[10.5px]' : 'mt-2.5 text-[11.5px]'} text-slate-700 italic`}>
                          <span className="font-bold not-italic">Instructions: </span>
                          {worksheet.content.instructions.join(' • ')}
                        </div>
                      )}
                    </header>
                  ) : (
                    <div className={`border-b border-slate-300 ${isCompact ? 'pb-1.5 mb-2.5 text-[11px]' : 'pb-2 mb-4 text-xs'} flex items-center justify-between font-bold text-slate-600`}>
                      <span>{worksheet.title}</span>
                      <span>
                        Class {worksheet.classNum} • {worksheet.subject} (Page {pageIdx + 1})
                      </span>
                    </div>
                  )}

                  {/* Sections & Questions */}
                  <div className={`${isCompact ? 'space-y-3' : 'space-y-5'} flex-1`}>
                    {pageSections.map((sec) => (
                      <section key={`${sec.id}-${pageIdx}`} className={isCompact ? 'space-y-1.5' : 'space-y-3'}>
                        <div className={`border-b border-slate-800 ${isCompact ? 'pb-0.5' : 'pb-1'} flex items-center justify-between gap-2`}>
                          <div className="flex-1 flex flex-wrap items-baseline justify-between gap-2">
                            {editMode && !sec.isContinuation ? (
                              <input
                                value={sec.heading}
                                onChange={(e) => updateSection(sec.sectionIndex, { heading: e.target.value })}
                                className="font-extrabold text-slate-950 w-full border border-dashed border-brand-300 rounded px-1.5 py-0.5"
                              />
                            ) : (
                              <h3 className="font-extrabold text-slate-950">{sec.heading}</h3>
                            )}
                            {sec.instruction && (
                              <p className="text-[0.86em] text-slate-600 italic">{sec.instruction}</p>
                            )}
                          </div>
                        </div>

                        <div className={isCompact ? 'space-y-1.5' : 'space-y-3.5'}>
                          {sec.questions.map((q) => {
                            const isRegen = regenKey === `${sec.sectionIndex}-${q.qIndex}`;
                            return (
                              <div
                                key={q.id || `${sec.sectionIndex}-${q.qIndex}`}
                                className={`relative ${
                                  editMode ? 'p-2.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/20' : ''
                                }`}
                              >
                                {/* Question Header Row */}
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="flex items-start gap-1.5 flex-1">
                                    <span className="font-bold text-slate-900 shrink-0">Q{q.displayNumber}.</span>
                                    <div className="flex-1">
                                      {editMode ? (
                                        <textarea
                                          rows={2}
                                          value={q.text}
                                          onChange={(e) =>
                                            updateQuestion(sec.sectionIndex, q.qIndex, { text: e.target.value })
                                          }
                                          className="w-full border border-slate-300 rounded px-2 py-1 text-inherit bg-white"
                                        />
                                      ) : (
                                        <p className="text-slate-900 font-medium">
                                          {q.text}
                                          {q.type === 'true_false' && (
                                            <span className="ml-2 text-[0.88em] text-slate-600 font-normal">
                                              [ True / False ]
                                            </span>
                                          )}
                                        </p>
                                      )}

                                      {/* MCQ / Choose Correct Options */}
                                      {q.options?.length > 0 && (
                                        <div
                                          className={`${
                                            isCompact ? 'mt-0.5 gap-x-4 gap-y-0.5' : 'mt-2 gap-x-6 gap-y-1.5'
                                          } grid grid-cols-2 pl-1`}
                                        >
                                          {q.options.map((opt, oIdx) => (
                                            <div key={oIdx} className="flex items-start gap-1">
                                              <span className="font-semibold text-slate-700">
                                                ({String.fromCharCode(97 + oIdx)})
                                              </span>
                                              {editMode ? (
                                                <input
                                                  value={opt}
                                                  onChange={(e) => {
                                                    const nextOpts = [...q.options];
                                                    nextOpts[oIdx] = e.target.value;
                                                    updateQuestion(sec.sectionIndex, q.qIndex, {
                                                      options: nextOpts,
                                                    });
                                                  }}
                                                  className="flex-1 border border-slate-300 rounded px-1.5 py-0.5 text-[0.92em] bg-white"
                                                />
                                              ) : (
                                                <span>{opt}</span>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {/* Match the Following Table */}
                                      {q.type === 'match_following' && q.pairs?.length > 0 && (
                                        <table className={`${isCompact ? 'mt-1 text-[0.9em]' : 'mt-2 text-[0.92em]'} w-full border-collapse border border-slate-400`}>
                                          <thead>
                                            <tr className="bg-slate-100">
                                              <th className="border border-slate-400 px-2 py-0.5 text-left w-1/2">
                                                Column A
                                              </th>
                                              <th className="border border-slate-400 px-2 py-0.5 text-left w-1/2">
                                                Column B
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {q.pairs.map((pair, pIdx) => (
                                              <tr key={pIdx}>
                                                <td className="border border-slate-400 px-2 py-0.5">
                                                  {pIdx + 1}. {pair.left}
                                                </td>
                                                <td className="border border-slate-400 px-2 py-0.5">
                                                  ({String.fromCharCode(97 + pIdx)}) {pair.right}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      )}

                                      {/* Writing space lines ONLY when Writing Lines mode is selected */}
                                      {!editMode &&
                                        density === 'lines' &&
                                        ['very_short', 'short_answer', 'give_reasons', 'long_answer'].includes(
                                          q.type
                                        ) && (
                                          <div className="mt-1.5 space-y-1">
                                            {Array.from({
                                              length: q.type === 'long_answer' ? 3 : q.type === 'very_short' ? 1 : 2,
                                            }).map((_, lIdx) => (
                                              <div key={lIdx} className="answer-line" />
                                            ))}
                                          </div>
                                        )}

                                      {/* Inline Answer Editor when in Edit Mode */}
                                      {editMode && (
                                        <div className="mt-2 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-xs">
                                          <span className="font-bold text-emerald-700">Answer:</span>
                                          <input
                                            value={q.answer || ''}
                                            onChange={(e) =>
                                              updateQuestion(sec.sectionIndex, q.qIndex, { answer: e.target.value })
                                            }
                                            className="flex-1 min-w-[180px] border border-emerald-300 rounded px-2 py-0.5 bg-white"
                                          />
                                          <span className="font-bold text-slate-600">Marks:</span>
                                          <input
                                            type="number"
                                            min="1"
                                            value={q.marks || 1}
                                            onChange={(e) =>
                                              updateQuestion(sec.sectionIndex, q.qIndex, {
                                                marks: Number(e.target.value) || 1,
                                              })
                                            }
                                            className="w-14 border border-slate-300 rounded px-1.5 py-0.5 bg-white text-center font-bold"
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Marks Badge */}
                                  {includeMarks && !editMode && (
                                    <span className="text-[11px] font-bold text-slate-700 shrink-0">
                                      [{q.marks || 1}M]
                                    </span>
                                  )}
                                </div>

                                {/* Floating Edit Controls (No Export / No Print) */}
                                {editMode && (
                                  <div className="no-export no-print mt-2 flex flex-wrap items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => moveQuestion(sec.sectionIndex, q.qIndex, -1)}
                                      className="p-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-600"
                                      title="Move Up"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveQuestion(sec.sectionIndex, q.qIndex, 1)}
                                      className="p-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-600"
                                      title="Move Down"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isRegen}
                                      onClick={() => handleRegenerateQuestion(sec.sectionIndex, q.qIndex, q)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold"
                                      title="Regenerate this question with AI"
                                    >
                                      <RefreshCw className={`w-3 h-3 ${isRegen ? 'animate-spin' : ''}`} />
                                      Regenerate
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteQuestion(sec.sectionIndex, q.qIndex)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-[11px] font-bold"
                                      title="Delete question"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>

                  {/* A4 Footer */}
                  <footer className={`${isCompact ? 'mt-3 pt-2 text-[10px]' : 'mt-6 pt-3 text-[11px]'} border-t border-slate-200 flex items-center justify-between text-slate-500`}>
                    <span>{worksheet.textbookTitle || 'NCERT Practice Material'}</span>
                    <span>
                      Page {pageIdx + 1} of {paginatedPages.length}
                    </span>
                  </footer>
                </article>
              </div>
            ))}

            {/* SEPARATE ANSWER KEY A4 PAGES (2-Column Compact Grid when Max/Page is active) */}
            {includeAnswerKey &&
              answerKeyPages.map((akRows, akIdx) => {
                const refIndex = paginatedPages.length + akIdx;
                return (
                  <div key={`ak-page-${akIdx}`} className="flex flex-col items-center gap-2">
                    <div className="no-print w-[794px] flex items-center justify-between text-xs text-slate-500 px-1">
                      <span className="font-bold flex items-center gap-1.5 text-emerald-700">
                        <KeyRound className="w-3.5 h-3.5" />
                        Separate Answer Key Page {answerKeyPages.length > 1 ? `${akIdx + 1}/${answerKeyPages.length}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleExportSinglePage(refIndex, 'png')}
                          className="text-brand-700 font-bold hover:underline"
                        >
                          Download Answer Key PNG
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => handleExportSinglePage(refIndex, 'jpeg')}
                          className="text-indigo-700 font-bold hover:underline"
                        >
                          JPG
                        </button>
                      </div>
                    </div>

                    <article
                      ref={(el) => registerPageRef(el, refIndex)}
                      data-page-label={`answer-key-${akIdx + 1}`}
                      className={`a4-sheet ${isCompact ? 'a4-sheet-compact' : ''} ${fontClass}`}
                    >
                      <header className={`border-b-2 border-emerald-800 ${isCompact ? 'pb-2 mb-3' : 'pb-3 mb-5'} text-center`}>
                        <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-extrabold uppercase tracking-wider mb-1">
                          Teacher / Parent Answer Key {answerKeyPages.length > 1 ? `(Page ${akIdx + 1})` : ''}
                        </span>
                        <h2 className={`${isCompact ? 'text-base' : 'text-lg'} font-extrabold text-slate-950`}>
                          {worksheet.title}
                        </h2>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Class {worksheet.classNum} • {worksheet.subject} • {chapterLabel}
                        </p>
                      </header>

                      <div
                        className={
                          isCompact
                            ? 'grid grid-cols-2 gap-x-5 gap-y-1.5 content-start flex-1'
                            : 'space-y-2.5 flex-1'
                        }
                      >
                        {akRows.map((row) => (
                          <div
                            key={row.number}
                            className={`flex items-start gap-2 ${isCompact ? 'pb-1 border-b border-slate-100 text-[0.92em]' : 'pb-2 border-b border-slate-100'}`}
                          >
                            <span className="font-extrabold text-emerald-800 shrink-0 w-8">Q{row.number}.</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-slate-900 font-medium break-words">{row.answer}</p>
                              {row.explanation && !isCompact && (
                                <p className="text-[0.86em] text-slate-500 mt-0.5">{row.explanation}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <footer className={`${isCompact ? 'mt-3 pt-2 text-[10px]' : 'mt-6 pt-3 text-[11px]'} border-t border-slate-200 flex items-center justify-between text-slate-500`}>
                        <span>Answer Key — {worksheet.title}</span>
                        <span>
                          Page {akIdx + 1} of {answerKeyPages.length}
                        </span>
                      </footer>
                    </article>
                  </div>
                );
              })}
          </>
        )}
        </div>
      </div>

      {/* Add New Question Modal */}
      {showAddModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Add Custom Question</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddQuestionSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Question Type</label>
                  <select
                    value={newQ.type}
                    onChange={(e) => setNewQ({ ...newQ, type: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    {TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Add to Section</label>
                  <select
                    value={newQ.sectionIndex}
                    onChange={(e) => setNewQ({ ...newQ, sectionIndex: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                  >
                    {sections.length === 0 ? (
                      <option value={0}>Section A (New)</option>
                    ) : (
                      sections.map((s, idx) => (
                        <option key={s.id || idx} value={idx}>
                          {s.heading}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Question Text</label>
                <textarea
                  rows={3}
                  required
                  value={newQ.text}
                  onChange={(e) => setNewQ({ ...newQ, text: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Type your question here..."
                />
              </div>

              {newQ.type === 'mcq' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Options (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={newQ.optionsText}
                    onChange={(e) => setNewQ({ ...newQ, optionsText: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder={'Option A\nOption B\nOption C\nOption D'}
                  />
                </div>
              )}

              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Answer Key Entry</label>
                  <input
                    type="text"
                    value={newQ.answer}
                    onChange={(e) => setNewQ({ ...newQ, answer: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    placeholder="Correct or sample answer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marks</label>
                  <input
                    type="number"
                    min="1"
                    value={newQ.marks}
                    onChange={(e) => setNewQ({ ...newQ, marks: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold"
                >
                  Add to Worksheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload / Paste Unlimited Practice Questions Modal */}
      {showBulkModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Bulk Upload / Paste Unlimited Practice Questions
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paste as many questions as you want (one per line) or upload a .txt / .csv file — no limit!
                </p>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkImportSubmit} className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Question Type</label>
                  <select
                    value={bulkType}
                    onChange={(e) => setBulkType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold bg-white"
                  >
                    {TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Section</label>
                  <select
                    value={bulkSectionIdx}
                    onChange={(e) => setBulkSectionIdx(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold bg-white"
                  >
                    {sections.length === 0 ? (
                      <option value={0}>Section A (New)</option>
                    ) : (
                      sections.map((s, idx) => (
                        <option key={s.id || idx} value={idx}>
                          {s.heading}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marks Each</label>
                  <input
                    type="number"
                    min="1"
                    value={bulkMarks}
                    onChange={(e) => setBulkMarks(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">
                  Questions (1 per line • optional: <code className="bg-slate-100 px-1 rounded">Question | Answer</code>)
                </label>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Load .txt / .csv
                  <input
                    type="file"
                    accept=".txt,.csv,text/plain"
                    onChange={(e) => handleBulkFileSelected(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={9}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed font-mono"
                placeholder={'1. How do ants recognise their friends? | By smell\n2. Which animal sleeps 17 hours a day? | Sloth\n3. Why are tigers endangered? | Due to poaching and habitat loss'}
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold text-brand-700">
                  Detected: {bulkText.split(/\r?\n/).filter((l) => l.trim()).length} questions
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                  >
                    Import All Questions
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
