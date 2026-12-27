import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AiKeyModal from './components/AiKeyModal';
import Dashboard from './pages/Dashboard';
import Generator from './pages/Generator';
import UploadChapter from './pages/UploadChapter';
import WorksheetEditor from './pages/WorksheetEditor';
import History from './pages/History';
import { api } from './api/client';

export default function App() {
  const [aiStatus, setAiStatus] = useState(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const refreshHealth = () => {
    api
      .getHealth()
      .then((res) => setAiStatus(res.ai))
      .catch(() => {});
  };

  useEffect(() => {
    refreshHealth();
  }, []);

  return (
    <BrowserRouter>
      <Layout aiStatus={aiStatus} onOpenAiSettings={() => setAiModalOpen(true)}>
        <Routes>
          <Route
            path="/"
            element={<Dashboard aiStatus={aiStatus} onOpenAiSettings={() => setAiModalOpen(true)} />}
          />
          <Route
            path="/generate"
            element={<Generator aiStatus={aiStatus} onOpenAiSettings={() => setAiModalOpen(true)} />}
          />
          <Route
            path="/upload"
            element={<UploadChapter aiStatus={aiStatus} onOpenAiSettings={() => setAiModalOpen(true)} />}
          />
          <Route
            path="/editor/:id"
            element={<WorksheetEditor onOpenAiSettings={() => setAiModalOpen(true)} />}
          />
          <Route path="/history" element={<History />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <AiKeyModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        aiStatus={aiStatus}
        onStatusUpdated={(next) => setAiStatus(next)}
      />
    </BrowserRouter>
  );
}
