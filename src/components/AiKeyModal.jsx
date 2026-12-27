import React, { useState } from 'react';
import {
  KeyRound,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, getStoredAiKey, setStoredAiKey, clearStoredAiKey } from '../api/client';

export default function AiKeyModal({ open, onClose, aiStatus, onStatusUpdated }) {
  const [keyInput, setKeyInput] = useState(() => getStoredAiKey());
  const [showKey, setShowKey] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!open) return null;

  const hasSavedKey = Boolean(getStoredAiKey());

  const handleVerifyAndSave = async (e) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) {
      setError('Please paste your Google Gemini API key (or OpenAI key).');
      return;
    }

    setError('');
    setSuccessMsg('');
    setVerifying(true);

    try {
      const result = await api.verifyAiKey(cleaned);
      setStoredAiKey(cleaned);
      onStatusUpdated?.(result);
      setSuccessMsg('Connected! You can now generate NCERT worksheets, practice sheets, and revision notes.');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(err.message || 'This API key could not be verified. Please double-check and try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleRemove = async () => {
    clearStoredAiKey();
    setKeyInput('');
    setError('');
    setSuccessMsg('');
    try {
      const h = await api.getHealth();
      onStatusUpdated?.(h.ai);
    } catch {
      onStatusUpdated?.({ configured: false, ready: false });
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-800 to-indigo-700 text-white px-6 py-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base leading-tight">Connect Free Google Gemini AI Key</h2>
              <p className="text-xs text-indigo-100 mt-0.5">
                Enables AI worksheet generation, revision notes &amp; Vision OCR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-indigo-100 hover:bg-white/15"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Current Status Pill */}
          {aiStatus?.ready && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900 font-semibold">
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
              <span>
                AI Connected ({aiStatus.provider === 'openai' ? 'OpenAI' : 'Google Gemini'} • {aiStatus.model})
              </span>
            </div>
          )}

          {/* 3 Simple Steps */}
          <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4 space-y-2.5">
            <p className="text-xs font-extrabold text-brand-900 uppercase tracking-wider">
              How to get your free key in 30 seconds:
            </p>
            <ol className="text-xs text-slate-700 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>
                Open{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand-700 underline inline-flex items-center gap-1"
                >
                  Google AI Studio (aistudio.google.com/apikey)
                  <ExternalLink className="w-3 h-3" />
                </a>{' '}
                and sign in with Gmail.
              </li>
              <li>
                Click <strong>"Create API Key"</strong> and copy the key (starts with <code className="bg-white px-1 rounded">AIza...</code>).
              </li>
              <li>Paste it below and click <strong>Verify &amp; Connect</strong>.</li>
            </ol>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-900 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleVerifyAndSave} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Gemini API Key <span className="font-normal text-slate-400">(or OpenAI key)</span>
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm font-mono focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Saved privately in your browser only — never stored in the database.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {hasSavedKey ? (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Key
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm disabled:opacity-60"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Verifying…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verify &amp; Connect
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
