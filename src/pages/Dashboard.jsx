import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  ClipboardCheck,
  CheckCircle2,
  Shuffle,
  BookOpenText,
  Upload,
  History,
  ArrowRight,
  BookMarked,
  GraduationCap,
  Sparkles,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api/client';

const FEATURE_CARDS = [
  {
    title: 'Create Worksheet',
    description: 'Build chapter-wise NCERT worksheets with custom marks, difficulty & answer keys.',
    to: '/generate?mode=mixed',
    icon: FileText,
    color: 'from-blue-600 to-indigo-700',
    badge: 'Most Popular',
  },
  {
    title: 'Create Practice Sheet',
    description: 'Generate structured exam-style practice sheets for home revision and class tests.',
    to: '/generate?mode=practice',
    icon: ClipboardCheck,
    color: 'from-emerald-600 to-teal-700',
    badge: 'Exam Ready',
  },
  {
    title: 'Objective Questions',
    description: 'MCQs, True/False, Fill in the Blanks, Match the Following & One-word quizzes only.',
    to: '/generate?mode=objective',
    icon: CheckCircle2,
    color: 'from-violet-600 to-purple-700',
    badge: 'Auto-Graded',
  },
  {
    title: 'Mixed Questions',
    description: 'Customize exact counts across 10 question types from MCQs to Long Answers & Give Reasons.',
    to: '/generate?mode=mixed&customize=1',
    icon: Shuffle,
    color: 'from-amber-500 to-orange-600',
    badge: '10 Question Types',
  },
  {
    title: 'Revision Notes',
    description: 'Clear summaries, definitions, key points, important Q&A, quick revision & memory tips.',
    to: '/generate?mode=notes',
    icon: BookOpenText,
    color: 'from-rose-500 to-pink-600',
    badge: 'Study Guide',
  },
  {
    title: 'Upload Chapter Images',
    description: 'Upload photos, scanned textbook pages, or PDFs — OCR extracts text to build tailored sheets.',
    to: '/upload',
    icon: Upload,
    color: 'from-cyan-600 to-sky-700',
    badge: 'OCR + PDF',
  },
  {
    title: 'Previously Generated Worksheets',
    description: 'Open, edit, re-export as PNG/JPG/PDF, or search saved worksheets by class & chapter.',
    to: '/history',
    icon: History,
    color: 'from-slate-700 to-slate-900',
    badge: 'Saved Library',
  },
];

export default function Dashboard({ aiStatus, onOpenAiSettings }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    api.getCurriculumSummary().then(setSummary).catch(() => {});
    api
      .listWorksheets()
      .then((res) => setRecent((res.worksheets || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      {/* Friendly AI Key Setup Prompt */}
      {aiStatus && !aiStatus.ready && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-amber-950 shadow-xs"
        >
          <div className="flex items-start gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Connect Your Free Google Gemini API Key to Generate Worksheets</p>
              <p className="text-amber-800 text-xs mt-0.5 leading-relaxed">
                Takes 30 seconds — get a free key from Google AI Studio and paste it once to unlock AI Worksheets, Practice Sheets, Objective Papers, and Revision Notes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Connect Free AI Key
          </button>
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-indigo-600 text-white p-6 sm:p-9 shadow-xl shadow-brand-900/15">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-16 w-56 h-56 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold text-amber-200 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              NCERT Aligned • Classes 1 to 8 • English, Hindi &amp; Sanskrit
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              NCERT Worksheet, Practice Sheet &amp; Revision Notes Generator
            </h1>
            <p className="mt-3 text-indigo-100 text-sm sm:text-base leading-relaxed">
              Pick any class, language, subject, and chapter — or upload photos of your textbook pages — to create editable, printable A4 worksheets with separate answer keys and instant PNG, JPG, and PDF downloads.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/generate?mode=mixed"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all"
              >
                Start Generating
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm backdrop-blur-xs border border-white/20 transition-all"
              >
                <Upload className="w-4 h-4" />
                Upload Chapter Photos
              </Link>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 shrink-0 lg:w-56">
            <div className="rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15 px-4 py-3">
              <div className="text-2xl font-extrabold">1–8</div>
              <div className="text-xs text-indigo-100 font-medium">NCERT Classes</div>
            </div>
            <div className="rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15 px-4 py-3">
              <div className="text-2xl font-extrabold">{summary?.totalChapters || '520+'}</div>
              <div className="text-xs text-indigo-100 font-medium">Verified Chapters</div>
            </div>
            <div className="rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15 px-4 py-3">
              <div className="text-2xl font-extrabold">{recent.length}</div>
              <div className="text-xs text-indigo-100 font-medium">Saved Worksheets</div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Class Jump Strip */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-brand-600" />
            <h2 className="font-bold text-slate-900 text-base">Quick Jump by Class</h2>
          </div>
          <span className="text-xs text-slate-500">Select a class to load its NCERT subjects &amp; chapters</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((cls) => (
            <button
              key={cls}
              onClick={() => navigate(`/generate?class=${cls}&mode=mixed`)}
              className="group flex flex-col items-center justify-center py-3 px-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-brand-600 hover:border-brand-600 hover:text-white transition-all shadow-2xs"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-indigo-200">
                Class
              </span>
              <span className="text-xl font-extrabold text-slate-800 group-hover:text-white leading-tight">
                {cls}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 7 Main Feature Cards */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">What would you like to create today?</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Choose a worksheet mode, upload textbook pages, or open your saved library
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group bg-white rounded-2xl border border-slate-200/80 p-5 hover:shadow-lg hover:shadow-slate-200/70 hover:border-brand-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{card.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-brand-600">
                  <span>Open Tool</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Saved Worksheets */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Recently Generated Worksheets &amp; Notes</h2>
          </div>
          <Link to="/history" className="text-xs font-bold text-brand-600 hover:text-brand-800 inline-flex items-center gap-1">
            View All History
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">No saved worksheets yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Generate your first NCERT worksheet, objective test, or revision notes to see it saved here automatically.
            </p>
            <Link
              to="/generate?class=5&subject=EVS&mode=mixed"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
            >
              Try Class 5 EVS Worksheet
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {recent.map((item) => (
              <Link
                key={item.id}
                to={`/editor/${item.id}`}
                className="flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition-all"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {item.classNum && (
                      <span className="px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 text-[11px] font-bold">
                        Class {item.classNum}
                      </span>
                    )}
                    {item.subject && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {item.subject}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-semibold capitalize">
                      {item.mode === 'notes' ? 'Revision Notes' : `${item.mode} Sheet`}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 truncate">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(item.updatedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
