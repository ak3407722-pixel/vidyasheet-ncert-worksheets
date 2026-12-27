import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
  CheckSquare,
  Square,
  Search,
  Sparkles,
  SlidersHorizontal,
  Layers,
  AlertCircle,
  Loader2,
  Plus,
  Upload,
  FileText,
  CheckCircle2,
  BookOpenText,
  ClipboardCheck,
  X,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api/client';

const MIXED_TYPES = [
  { key: 'mcq', label: 'Multiple Choice (MCQs)', defaultCount: 4 },
  { key: 'fill_blanks', label: 'Fill in the Blanks', defaultCount: 3 },
  { key: 'true_false', label: 'True or False', defaultCount: 3 },
  { key: 'match_following', label: 'Match the Following', defaultCount: 1 },
  { key: 'one_word', label: 'One-Word Answers', defaultCount: 2 },
  { key: 'very_short', label: 'Very Short Answer', defaultCount: 2 },
  { key: 'short_answer', label: 'Short Answer Questions', defaultCount: 2 },
  { key: 'long_answer', label: 'Long Answer Questions', defaultCount: 1 },
  { key: 'give_reasons', label: 'Give Reasons', defaultCount: 1 },
  { key: 'complete_sentences', label: 'Complete the Sentences', defaultCount: 0 },
];

const OBJECTIVE_TYPES = [
  { key: 'mcq', label: 'Multiple Choice (MCQs)', defaultCount: 5 },
  { key: 'true_false', label: 'True or False', defaultCount: 3 },
  { key: 'fill_blanks', label: 'Fill in the Blanks', defaultCount: 3 },
  { key: 'match_following', label: 'Match the Following', defaultCount: 1 },
  { key: 'choose_correct', label: 'Choose the Correct Answer', defaultCount: 2 },
  { key: 'one_word', label: 'One-Word Answers', defaultCount: 3 },
];

const NOTES_SECTIONS = [
  { key: 'summary', label: 'Chapter Summary' },
  { key: 'definitions', label: 'Important Definitions' },
  { key: 'keyPoints', label: 'Key Points' },
  { key: 'importantFacts', label: 'Important Facts' },
  { key: 'termsAndMeanings', label: 'Important Terms & Meanings' },
  { key: 'importantQA', label: 'Important Questions & Answers' },
  { key: 'quickRevision', label: 'Quick Revision Section' },
  { key: 'memoryTips', label: 'Memory Tips' },
];

function buildDefaultCounts(list) {
  return list.reduce((acc, item) => {
    acc[item.key] = item.defaultCount;
    return acc;
  }, {});
}

export default function Generator({ onOpenAiSettings }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialClass = Number(searchParams.get('class')) || 5;
  const initialMode = searchParams.get('mode') || 'mixed';
  const initialSubject = searchParams.get('subject') || '';
  const initialUploadId = searchParams.get('uploadId') || '';

  // 4-Step Curriculum State
  const [edition, setEdition] = useState('classic_rationalised');
  const [classNum, setClassNum] = useState(initialClass);
  const [language, setLanguage] = useState('English');
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState(initialSubject);
  const [chapterData, setChapterData] = useState(null);
  const [selectedChapterIds, setSelectedChapterIds] = useState([]);
  const [chapterSearch, setChapterSearch] = useState('');
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // Add Syllabus Update Modal
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChNum, setNewChNum] = useState('');
  const [newChTitle, setNewChTitle] = useState('');
  const [newChUnit, setNewChUnit] = useState('');

  // Optional Uploaded Chapter Combining
  const [uploads, setUploads] = useState([]);
  const [selectedUploadId, setSelectedUploadId] = useState(initialUploadId);
  const [selectedUploadObj, setSelectedUploadObj] = useState(null);

  // Generation Mode & Breakdown
  const [mode, setMode] = useState(initialMode);
  const [mixedCounts, setMixedCounts] = useState(() => buildDefaultCounts(MIXED_TYPES));
  const [objectiveCounts, setObjectiveCounts] = useState(() => buildDefaultCounts(OBJECTIVE_TYPES));
  const [notesSections, setNotesSections] = useState(() => NOTES_SECTIONS.map((s) => s.key));

  // Customization
  const [difficulty, setDifficulty] = useState('Medium');
  const [outputLanguage, setOutputLanguage] = useState('English');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [includeMarks, setIncludeMarks] = useState(true);
  const [includeStudentFields, setIncludeStudentFields] = useState(true);
  const [worksheetTitle, setWorksheetTitle] = useState('');
  const [schoolName, setSchoolName] = useState('');

  // Status
  const [generating, setGenerating] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState('');

  // Sync mode when navigating sidebar links
  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode && ['mixed', 'objective', 'notes', 'practice'].includes(paramMode)) {
      setMode(paramMode);
    }
    const paramClass = Number(searchParams.get('class'));
    if (paramClass >= 1 && paramClass <= 8) {
      setClassNum(paramClass);
    }
    const paramUpload = searchParams.get('uploadId');
    if (paramUpload) setSelectedUploadId(paramUpload);
  }, [searchParams]);

  // Load recent uploads for optional combining
  useEffect(() => {
    api
      .getUploads()
      .then((res) => setUploads(res.uploads || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedUploadId) {
      setSelectedUploadObj(null);
      return;
    }
    api
      .getUploadById(selectedUploadId)
      .then(setSelectedUploadObj)
      .catch(() => setSelectedUploadObj(null));
  }, [selectedUploadId]);

  // Step 3: Load Subjects dynamically whenever Class, Language, or Edition changes
  useEffect(() => {
    let active = true;
    setLoadingSubjects(true);
    setSelectedChapterIds([]);
    api
      .getSubjects({ classNum, language, edition })
      .then((res) => {
        if (!active) return;
        const list = res.subjects || [];
        setSubjects(list);
        if (list.length > 0) {
          const keep = list.find((s) => s.subject === subject);
          setSubject(keep ? keep.subject : list[0].subject);
        } else {
          setSubject('');
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoadingSubjects(false));

    // Sync default output language with medium
    if (language === 'Hindi') setOutputLanguage('Hindi');
    else if (language === 'English') setOutputLanguage('English');
    else if (language === 'Sanskrit') setOutputLanguage('Sanskrit');

    return () => {
      active = false;
    };
  }, [classNum, language, edition]);

  // Step 4: Load ALL NCERT Chapters dynamically whenever Subject changes
  useEffect(() => {
    if (!subject) {
      setChapterData(null);
      return;
    }
    let active = true;
    setLoadingChapters(true);
    setSelectedChapterIds([]);
    setChapterSearch('');
    api
      .getChapters({ classNum, language, subject, edition })
      .then((res) => {
        if (!active) return;
        setChapterData(res);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoadingChapters(false));
    return () => {
      active = false;
    };
  }, [classNum, language, subject, edition]);

  const chapters = chapterData?.chapters || [];

  const filteredChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter(
      (c) =>
        (c.displayTitle || c.title).toLowerCase().includes(q) ||
        String(c.number).includes(q) ||
        (c.unit || '').toLowerCase().includes(q) ||
        (c.bookPart || '').toLowerCase().includes(q)
    );
  }, [chapters, chapterSearch]);

  const selectedChapters = useMemo(
    () => chapters.filter((c) => selectedChapterIds.includes(c.id)),
    [chapters, selectedChapterIds]
  );

  const toggleChapter = (id) => {
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllChapters = () => {
    setSelectedChapterIds(filteredChapters.map((c) => c.id));
  };

  const clearChapters = () => setSelectedChapterIds([]);

  const activeBreakdown = mode === 'objective' ? objectiveCounts : mixedCounts;
  const totalQuestions = useMemo(
    () => Object.values(activeBreakdown).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [activeBreakdown]
  );

  const updateCount = (key, delta) => {
    const setter = mode === 'objective' ? setObjectiveCounts : setMixedCounts;
    setter((prev) => ({
      ...prev,
      [key]: Math.max(0, (Number(prev[key]) || 0) + delta),
    }));
  };

  const setExactCount = (key, rawVal) => {
    const setter = mode === 'objective' ? setObjectiveCounts : setMixedCounts;
    const parsed = Math.max(0, Math.floor(Number(rawVal) || 0));
    setter((prev) => ({
      ...prev,
      [key]: parsed,
    }));
  };

  const applyPresetTotal = (target) => {
    if (mode === 'objective') {
      const mcq = Math.round(target * 0.35);
      const fill = Math.round(target * 0.2);
      const tf = Math.round(target * 0.15);
      const choose = Math.round(target * 0.15);
      const oneWord = Math.max(0, target - mcq - fill - tf - choose - 1);
      setObjectiveCounts({
        mcq,
        true_false: tf,
        fill_blanks: fill,
        match_following: target >= 10 ? 1 : 0,
        choose_correct: choose,
        one_word: oneWord,
      });
    } else {
      const mcq = Math.round(target * 0.25);
      const fill = Math.round(target * 0.15);
      const tf = Math.round(target * 0.12);
      const oneWord = Math.round(target * 0.12);
      const veryShort = Math.round(target * 0.12);
      const shortAns = Math.round(target * 0.12);
      const longAns = Math.max(1, Math.round(target * 0.06));
      const match = target >= 10 ? 1 : 0;
      const giveReasons = Math.max(0, target - mcq - fill - tf - oneWord - veryShort - shortAns - longAns - match);
      setMixedCounts({
        mcq,
        fill_blanks: fill,
        true_false: tf,
        match_following: match,
        one_word: oneWord,
        very_short: veryShort,
        short_answer: shortAns,
        long_answer: longAns,
        give_reasons: giveReasons,
        complete_sentences: 0,
      });
    }
  };

  const toggleNoteSection = (key) => {
    setNotesSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddCustomChapter = async (e) => {
    e.preventDefault();
    if (!newChNum || !newChTitle.trim()) return;
    try {
      await api.addCustomChapter({
        edition: chapterData?.edition || edition,
        classNum,
        language,
        subject,
        textbookTitle: chapterData?.textbookTitle || `NCERT Class ${classNum} ${subject}`,
        chapterNumber: Number(newChNum),
        chapterTitle: newChTitle.trim(),
        unit: newChUnit.trim(),
      });
      const refreshed = await api.getChapters({ classNum, language, subject, edition });
      setChapterData(refreshed);
      setNewChNum('');
      setNewChTitle('');
      setNewChUnit('');
      setShowAddChapter(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerate = async () => {
    setError('');
    if (selectedChapters.length === 0 && !selectedUploadObj?.extractedText) {
      setError('Please select at least one NCERT chapter (or attach an uploaded chapter) to continue.');
      return;
    }
    if (mode !== 'notes' && totalQuestions === 0) {
      setError('Please set at least 1 question in the question breakdown.');
      return;
    }

    setGenerating(true);
    setLoadingStep(0);
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 1800);

    try {
      const defaultTitle =
        worksheetTitle.trim() ||
        `${
          mode === 'notes'
            ? 'Revision Notes'
            : mode === 'objective'
              ? 'Objective Question Paper'
              : mode === 'practice'
                ? 'Practice Sheet'
                : 'Chapter Worksheet'
        }: ${
          selectedChapters.length === 1
            ? selectedChapters[0].title
            : selectedChapters.length > 1
              ? `${selectedChapters[0].title} + ${selectedChapters.length - 1} more`
              : selectedUploadObj?.analysis?.chapterTitleGuess || 'Uploaded Chapter'
        }`;

      const res = await api.generateContent({
        classNum,
        language,
        edition: chapterData?.edition || edition,
        subject,
        textbookTitle: chapterData?.textbookTitle || '',
        chapters: selectedChapters,
        mode,
        difficulty,
        outputLanguage,
        includeAnswerKey,
        includeMarks,
        includeStudentFields,
        worksheetTitle: defaultTitle,
        schoolName: schoolName.trim(),
        questionBreakdown: activeBreakdown,
        totalQuestions,
        notesSections,
        uploadId: selectedUploadId || null,
        uploadedText: selectedUploadObj?.extractedText || '',
      });

      navigate(`/editor/${res.worksheet.id}`);
    } catch (err) {
      setError(err.message || 'Failed to generate worksheet. Please check your configuration.');
      if (err.code === 'AI_NOT_CONFIGURED' || err.code === 'AI_KEY_INVALID') {
        onOpenAiSettings?.();
      }
    } finally {
      clearInterval(interval);
      setGenerating(false);
    }
  };

  const LOADING_MESSAGES = [
    'Reading NCERT syllabus & selected chapter concepts…',
    'Crafting age-appropriate, factually accurate questions…',
    'Preparing separate Answer Key & marks distribution…',
    'Formatting printable A4 exam layout & saving to history…',
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading & Edition Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            NCERT Worksheet &amp; Notes Generator
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Follow the 4-step NCERT selector, customize question types, and generate an editable A4 sheet.
          </p>
        </div>

        {/* Textbook Edition Selector */}
        <div className="inline-flex items-center p-1 rounded-xl bg-white border border-slate-200 shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setEdition('classic_rationalised')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              edition === 'classic_rationalised'
                ? 'bg-brand-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Classic / Rationalised NCERT
          </button>
          <button
            type="button"
            onClick={() => setEdition('ncf_2024')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              edition === 'ncf_2024'
                ? 'bg-brand-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            New NCF-SE (2024–27)
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 flex items-start justify-between gap-3 text-rose-900"
        >
          <div className="flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Generation Notice</p>
              <p className="text-rose-800 mt-0.5">{error}</p>
            </div>
          </div>
          <button onClick={() => setError('')} className="p-1 text-rose-500 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* FOUR-STEP NCERT SELECTION CARD */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-600" />
            <h2 className="font-bold text-slate-900 text-base">Four-Step NCERT Curriculum Selection</h2>
          </div>
          {chapterData?.textbookTitle && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-bold border border-brand-200">
              Textbook: {chapterData.textbookTitle}
            </span>
          )}
        </div>

        <div className="p-5 space-y-6">
          {/* Steps 1, 2, 3 Dropdown Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {/* Step 1: Select Class */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 whitespace-nowrap">
                Step 1: Select Class
              </label>
              <select
                aria-label="Select Class"
                value={classNum}
                onChange={(e) => setClassNum(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    Class {n}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Select Language */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 whitespace-nowrap">
                Step 2: Select Language
              </label>
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                {classNum >= 6 && <option value="Sanskrit">Sanskrit (संस्कृतम्)</option>}
              </select>
            </div>

            {/* Step 3: Select Subject */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 whitespace-nowrap">
                Step 3: Select Subject
              </label>
              <select
                aria-label="Select Subject"
                value={subject}
                disabled={loadingSubjects || subjects.length === 0}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none disabled:bg-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.subject} value={s.subject}>
                    {s.subject} — {s.chapterCount} Chapters
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Alternate Edition Notice if available */}
          {chapterData?.alternateEditions?.length > 1 && (
            <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-900">
              <span>
                <strong>2 NCERT Editions Available</strong> for Class {classNum} {subject}:{' '}
                {chapterData.alternateEditions.map((e) => `${e.textbookTitle} (${e.chapterCount} ch)`).join(' • ')}
              </span>
              <button
                type="button"
                onClick={() =>
                  setEdition(edition === 'ncf_2024' ? 'classic_rationalised' : 'ncf_2024')
                }
                className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline"
              >
                <RefreshCw className="w-3 h-3" />
                Switch Edition
              </button>
            </div>
          )}

          {/* Step 4: Select Chapter */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Step 4: Select Chapter(s) — {chapters.length} Available in {chapterData?.textbookTitle || 'Textbook'}
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select one, multiple, or all chapters. ({selectedChapterIds.length} selected)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllChapters}
                  className="px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors"
                >
                  Select All ({filteredChapters.length})
                </button>
                <button
                  type="button"
                  onClick={clearChapters}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddChapter(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Revised Syllabus Ch.
                </button>
              </div>
            </div>

            {/* Search bar */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                placeholder="Search chapter by name, number, or unit..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
              />
            </div>

            {/* Chapter Grid */}
            {loadingChapters ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                Loading NCERT chapters…
              </div>
            ) : filteredChapters.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No chapters match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
                {filteredChapters.map((ch) => {
                  const isSelected = selectedChapterIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleChapter(ch.id)}
                      className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-brand-50 border-brand-500 ring-1 ring-brand-500/30 text-brand-950'
                          : 'bg-white border-slate-200 hover:border-brand-300 hover:bg-slate-50/80 text-slate-800'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4.5 h-4.5 text-brand-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4.5 h-4.5 text-slate-300 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-brand-600">Ch {ch.number}</span>
                          {(ch.bookPart || ch.unit) && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 truncate max-w-[160px]">
                              {ch.bookPart || ch.unit}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold leading-snug mt-0.5">{ch.displayTitle || ch.title}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional Combine with Uploaded Chapter Content */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-cyan-50/60 border border-cyan-200/70 rounded-xl p-3.5">
              <div className="flex items-start gap-2.5">
                <Upload className="w-4.5 h-4.5 text-cyan-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-cyan-950">
                    Combine with Uploaded Textbook Photos / PDF (Optional)
                  </p>
                  <p className="text-[11px] text-cyan-800 mt-0.5">
                    Attach OCR-extracted textbook pages to prioritize their exact content alongside or instead of NCERT chapters.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Attach Uploaded Chapter"
                  value={selectedUploadId}
                  onChange={(e) => setSelectedUploadId(e.target.value)}
                  className="rounded-lg border border-cyan-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 max-w-[200px]"
                >
                  <option value="">None attached</option>
                  {uploads.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.analysis?.chapterTitleGuess?.slice(0, 28) || 'Uploaded Chapter'} ({u.files?.length || 1} file)
                    </option>
                  ))}
                </select>
                <Link
                  to="/upload"
                  className="px-3 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold"
                >
                  Upload New
                </Link>
              </div>
            </div>
            {selectedUploadObj && (
              <div className="mt-2 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <span>
                  <strong>Attached Upload:</strong> {selectedUploadObj.files?.map((f) => f.filename).join(', ')} (
                  {selectedUploadObj.analysis?.wordCount || 0} words extracted)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUploadId('')}
                  className="text-emerald-700 font-bold hover:underline"
                >
                  Detach
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* GENERATION MODE & CUSTOMIZATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Mode Selection + Question Breakdown */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-600" />
            <h2 className="font-bold text-slate-900 text-base">Generation Mode &amp; Question Structure</h2>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'mixed', label: 'Mixed Questions', icon: FileText },
              { id: 'practice', label: 'Practice Sheet', icon: ClipboardCheck },
              { id: 'objective', label: 'Objective Only', icon: CheckCircle2 },
              { id: 'notes', label: 'Revision Notes', icon: BookOpenText },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-bold transition-all ${
                    active
                      ? 'bg-brand-700 text-white border-brand-700 shadow-md shadow-brand-700/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {mode === 'notes' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Choose the sections to include in your student-friendly NCERT Revision Notes:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {NOTES_SECTIONS.map((sec) => {
                  const checked = notesSections.includes(sec.key);
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => toggleNoteSection(sec.key)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all ${
                        checked
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          checked ? 'bg-rose-600 text-white' : 'border border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {mode === 'objective'
                    ? 'Objective mode generates ONLY objective-type questions (no limit on count).'
                    : 'Type any number of questions per category — no upper limit:'}
                </p>
                <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-extrabold">
                  Total: {totalQuestions} Questions
                </span>
              </div>

              {/* Quick Fill Presets for Mega Practice Sheets */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-slate-500 mr-1">Quick Set:</span>
                {[15, 25, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPresetTotal(preset)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-100 hover:text-brand-800 text-slate-700 font-bold transition-colors"
                  >
                    {preset} Questions
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(mode === 'objective' ? OBJECTIVE_TYPES : MIXED_TYPES).map((item) => {
                  const count = activeBreakdown[item.key] || 0;
                  return (
                    <div
                      key={item.key}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        count > 0 ? 'bg-indigo-50/40 border-indigo-200' : 'bg-slate-50/50 border-slate-200'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-800">{item.label}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCount(item.key, -1)}
                          className="w-6 h-6 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center"
                          aria-label={`Decrease ${item.label}`}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          aria-label={`${item.label} count`}
                          value={count}
                          onChange={(e) => setExactCount(item.key, e.target.value)}
                          className="w-12 h-6 text-center text-xs font-extrabold text-slate-900 bg-white border border-slate-300 rounded-md focus:border-brand-500 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateCount(item.key, 1)}
                          className="w-6 h-6 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center"
                          aria-label={`Increase ${item.label}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right 5 Cols: Customization Options */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-brand-600" />
              <h2 className="font-bold text-slate-900 text-base">Worksheet Customization</h2>
            </div>

            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 whitespace-nowrap">Difficulty</label>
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
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 whitespace-nowrap">Output Language</label>
                <select
                  value={outputLanguage}
                  onChange={(e) => setOutputLanguage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                  {classNum >= 6 && <option value="Sanskrit">Sanskrit (संस्कृतम्)</option>}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Worksheet Title (Optional)</label>
              <input
                type="text"
                value={worksheetTitle}
                onChange={(e) => setWorksheetTitle(e.target.value)}
                placeholder="Auto-generated from selected chapter(s)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">School Name (Optional)</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g., Kendriya Vidyalaya / Delhi Public School"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
              />
            </div>

            {mode !== 'notes' && (
              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-700">Include Separate Answer Key</span>
                  <input
                    type="checkbox"
                    checked={includeAnswerKey}
                    onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                    className="w-4 h-4 accent-brand-700 rounded"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-700">Include Marks for Each Question</span>
                  <input
                    type="checkbox"
                    checked={includeMarks}
                    onChange={(e) => setIncludeMarks(e.target.checked)}
                    className="w-4 h-4 accent-brand-700 rounded"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-700">Include Student Name &amp; Date Fields</span>
                  <input
                    type="checkbox"
                    checked={includeStudentFields}
                    onChange={(e) => setIncludeStudentFields(e.target.checked)}
                    className="w-4 h-4 accent-brand-700 rounded"
                  />
                </label>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-brand-700 to-indigo-600 hover:from-brand-800 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-brand-700/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="w-4.5 h-4.5 text-amber-300" />
                Generate {mode === 'notes' ? 'Revision Notes' : mode === 'practice' ? 'Practice Sheet' : mode === 'objective' ? 'Objective Paper' : 'Worksheet'}
              </>
            )}
          </button>
        </section>
      </div>

      {/* Animated Generation Loading Overlay */}
      {generating && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-50 flex items-center justify-center">
              <Loader2 className="w-9 h-9 text-brand-700 animate-spin" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Creating Your NCERT {mode === 'notes' ? 'Revision Notes' : 'Worksheet'}
            </h3>
            <p className="text-sm text-brand-700 font-semibold min-h-[20px]">
              {LOADING_MESSAGES[loadingStep]}
            </p>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-brand-600 to-amber-500 h-full transition-all duration-700"
                style={{ width: `${(loadingStep + 1) * 24}%` }}
              />
            </div>
            <p className="text-xs text-slate-500">
              Class {classNum} • {subject} • {outputLanguage}
            </p>
          </div>
        </div>
      )}

      {/* Add Revised Syllabus Chapter Modal */}
      {showAddChapter && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add Revised Syllabus / Edition Chapter</h3>
              <button onClick={() => setShowAddChapter(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Add a newly released or revised chapter to Class {classNum} {subject} ({chapterData?.textbookTitle}).
            </p>
            <form onSubmit={handleAddCustomChapter} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chapter Number</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newChNum}
                  onChange={(e) => setNewChNum(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  placeholder="e.g., 15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official Chapter Title</label>
                <input
                  type="text"
                  required
                  value={newChTitle}
                  onChange={(e) => setNewChTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Enter exact NCERT chapter title"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unit / Theme (Optional)</label>
                <input
                  type="text"
                  value={newChUnit}
                  onChange={(e) => setNewChUnit(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  placeholder="e.g., Unit 3: Environment"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddChapter(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold"
                >
                  Save Chapter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
