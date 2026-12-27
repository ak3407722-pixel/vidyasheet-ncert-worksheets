const API_BASE = '/api';
const AI_KEY_STORAGE = 'vidyasheet_ai_api_key';

export function getStoredAiKey() {
  try {
    return window.localStorage.getItem(AI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredAiKey(key) {
  try {
    const trimmed = (key || '').trim();
    if (trimmed) {
      window.localStorage.setItem(AI_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(AI_KEY_STORAGE);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredAiKey() {
  setStoredAiKey('');
}

async function request(path, options = {}) {
  const hasJsonBody = options.body !== undefined && !(options.body instanceof FormData);
  const storedKey = getStoredAiKey();

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(storedKey ? { 'X-AI-Api-Key': storedKey } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),

  verifyAiKey: (apiKey) =>
    request('/ai/verify', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    }),

  getCurriculumSummary: () => request('/curriculum/summary'),

  getSubjects: ({ classNum, language, edition }) => {
    const qs = new URLSearchParams({ classNum: String(classNum), language, edition });
    return request(`/curriculum/subjects?${qs.toString()}`);
  },

  getChapters: ({ classNum, language, subject, edition }) => {
    const qs = new URLSearchParams({ classNum: String(classNum), language, subject, edition });
    return request(`/curriculum/chapters?${qs.toString()}`);
  },

  addCustomChapter: (payload) =>
    request('/curriculum/custom-chapter', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  extractChapterFiles: (files, ocrLanguage = 'eng') => {
    const form = new FormData();
    for (const file of files) {
      form.append('files', file);
    }
    form.append('ocrLanguage', ocrLanguage);
    return request('/ocr/extract', {
      method: 'POST',
      body: form,
    });
  },

  getUploads: () => request('/uploads'),
  getUploadById: (id) => request(`/uploads/${encodeURIComponent(id)}`),

  generateContent: (payload) =>
    request('/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  regenerateQuestion: (payload) =>
    request('/regenerate-question', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listWorksheets: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.classNum) params.set('classNum', String(filters.classNum));
    if (filters.subject) params.set('subject', filters.subject);
    if (filters.mode) params.set('mode', filters.mode);
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    return request(`/worksheets${qs ? `?${qs}` : ''}`);
  },

  getWorksheet: (id) => request(`/worksheets/${encodeURIComponent(id)}`),

  saveWorksheet: (payload) =>
    request('/worksheets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWorksheet: (id, payload) =>
    request(`/worksheets/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteWorksheet: (id) =>
    request(`/worksheets/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
