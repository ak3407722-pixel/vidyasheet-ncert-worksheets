import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Trash2,
  Edit3,
  Copy,
  Clock,
  FileText,
  BookOpenText,
  Upload,
  Layers,
  Plus,
  Loader2,
  Filter,
} from 'lucide-react';
import { api } from '../api/client';

export default function History() {
  const navigate = useNavigate();
  const [worksheets, setWorksheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');

  const loadHistory = () => {
    setLoading(true);
    api
      .listWorksheets({
        classNum: classFilter || undefined,
        subject: subjectFilter || undefined,
        mode: modeFilter || undefined,
        search: search || undefined,
      })
      .then((res) => setWorksheets(res.worksheets || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(loadHistory, 180);
    return () => clearTimeout(timer);
  }, [search, classFilter, subjectFilter, modeFilter]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    await api.deleteWorksheet(item.id);
    setWorksheets((prev) => prev.filter((w) => w.id !== item.id));
  };

  const handleDuplicate = async (item) => {
    const { id: _ignore, createdAt: _c, updatedAt: _u, ...rest } = item;
    const res = await api.saveWorksheet({
      ...rest,
      title: `${item.title} (Copy)`,
    });
    navigate(`/editor/${res.worksheet.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Previously Generated Worksheets &amp; Notes
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search, edit, re-download as PNG/JPG/PDF, or manage your saved educational library.
          </p>
        </div>
        <Link
          to="/generate?mode=mixed"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm self-start"
        >
          <Plus className="w-4 h-4" />
          New Worksheet
        </Link>
      </div>

      {/* Filter Bar */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="sm:col-span-2 lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, chapter, or subject..."
            className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm outline-none focus:border-brand-500"
          />
        </div>

        <select
          aria-label="Filter by Class"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Classes</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n}>
              Class {n}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="lg:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Subjects</option>
          {['English', 'Hindi', 'Mathematics', 'EVS', 'Science', 'Social Science', 'Sanskrit'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Mode"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Types</option>
          <option value="mixed">Mixed Worksheets</option>
          <option value="practice">Practice Sheets</option>
          <option value="objective">Objective Papers</option>
          <option value="notes">Revision Notes</option>
        </select>
      </section>

      {/* Results List */}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          Loading saved history…
        </div>
      ) : worksheets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Filter className="w-8 h-8 text-slate-300 mx-auto" />
          <h2 className="font-bold text-slate-800">No saved worksheets found</h2>
          <p className="text-xs text-slate-500">
            Generate a worksheet or revision notes — every sheet is saved here automatically for future editing and export.
          </p>
          <Link
            to="/generate?mode=mixed"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold"
          >
            Create Your First Worksheet
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {worksheets.map((item) => {
            const isNotes = item.mode === 'notes';
            const qCount = isNotes
              ? null
              : (item.content?.sections || []).reduce((sum, s) => sum + (s.questions?.length || 0), 0);
            const chapterNames = (item.chapters || []).map((c) => c.title || c.displayTitle).join(', ');

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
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
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold capitalize ${
                          isNotes ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isNotes ? 'Revision Notes' : `${item.mode} Sheet`}
                      </span>
                      {item.sourceType === 'upload' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-100 text-cyan-800 text-[11px] font-semibold">
                          <Upload className="w-3 h-3" />
                          Photo OCR
                        </span>
                      )}
                      {item.sourceType === 'combined' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 text-[11px] font-semibold">
                          <Layers className="w-3 h-3" />
                          NCERT + Photo
                        </span>
                      )}
                    </div>
                    {isNotes ? (
                      <BookOpenText className="w-5 h-5 text-rose-500 shrink-0" />
                    ) : (
                      <FileText className="w-5 h-5 text-brand-500 shrink-0" />
                    )}
                  </div>

                  <h3 className="font-bold text-slate-900 text-base leading-snug">{item.title}</h3>
                  {chapterNames && (
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      <span className="font-semibold">Chapters:</span> {chapterNames}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.updatedAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {qCount !== null && <span>{qCount} Questions</span>}
                    <span>{item.language}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    to={`/editor/${item.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Open, Edit &amp; Export
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(item)}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                      title="Duplicate"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
