import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  ClipboardCheck,
  CheckCircle2,
  Layers,
  BookOpenText,
  Upload,
  History,
  Menu,
  X,
  GraduationCap,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/generate?mode=mixed', label: 'Create Worksheet', icon: FileText, matchMode: 'mixed' },
  { to: '/generate?mode=practice', label: 'Practice Sheet', icon: ClipboardCheck, matchMode: 'practice' },
  { to: '/generate?mode=objective', label: 'Objective Questions', icon: CheckCircle2, matchMode: 'objective' },
  { to: '/generate?mode=notes', label: 'Revision Notes', icon: BookOpenText, matchMode: 'notes' },
  { to: '/upload', label: 'Upload Chapter', icon: Upload },
  { to: '/history', label: 'Saved History', icon: History },
];

export default function Layout({ children, aiStatus, onOpenAiSettings }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const currentMode = new URLSearchParams(location.search).get('mode');

  const isNavActive = (item) => {
    if (item.exact) return location.pathname === '/';
    if (item.matchMode) {
      return location.pathname === '/generate' && (currentMode || 'mixed') === item.matchMode;
    }
    return location.pathname.startsWith(item.to);
  };

  return (
    <div className="min-h-screen flex bg-[#f6f8fc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-slate-200/80 shadow-sm">
        <div className="p-5 border-b border-slate-100">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-700 to-brand-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900 block leading-none">
                VidyaSheet
              </span>
              <span className="text-[11px] font-semibold text-brand-600 tracking-wide uppercase">
                NCERT Classes 1–8
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-200/70'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="rounded-xl bg-gradient-to-br from-indigo-50 via-white to-amber-50 p-3.5 border border-indigo-100">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-700 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-saffron-600" />
              <span>NCERT Curriculum Studio</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Supports New NCF-SE (2024–27) &amp; Classic Rationalised textbooks in English, Hindi &amp; Sanskrit.
            </p>
            <button
              type="button"
              onClick={onOpenAiSettings}
              className="mt-2.5 pt-2 w-full border-t border-indigo-100/80 flex items-center justify-between gap-2 text-[11px] hover:opacity-80"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    aiStatus?.ready ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className={aiStatus?.ready ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                  {aiStatus?.ready ? 'AI Connected' : 'Connect AI Key'}
                </span>
              </span>
              <span className="text-brand-700 font-bold underline">Setup</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-700 flex items-center justify-center text-white">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-extrabold text-base text-slate-900 block leading-none">VidyaSheet</span>
                  <span className="text-[10px] font-semibold text-brand-600 uppercase">NCERT Classes 1–8</span>
                </div>
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                      active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile / Compact Header */}
        <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="lg:hidden font-extrabold text-brand-700">VidyaSheet</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-semibold">
                <Layers className="w-3.5 h-3.5" />
                NCERT Curriculum • Classes 1 to 8
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiSettings}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                aiStatus?.ready
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${aiStatus?.ready ? 'bg-emerald-500' : 'bg-amber-500'}`}
              />
              {aiStatus?.ready ? 'AI Ready' : 'Connect AI Key'}
            </button>
            <Link
              to="/upload"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-brand-600" />
              Upload Photo
            </Link>
            <Link
              to="/generate?mode=mixed"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              New Worksheet
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
