import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Generator from './pages/Generator';
import UploadChapter from './pages/UploadChapter';
import WorksheetEditor from './pages/WorksheetEditor';
import History from './pages/History';
import { api } from './api/client';

export default function App() {
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    api
      .getHealth()
      .then((res) => setAiStatus(res.ai))
      .catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <Layout aiStatus={aiStatus}>
        <Routes>
          <Route path="/" element={<Dashboard aiStatus={aiStatus} />} />
          <Route path="/generate" element={<Generator aiStatus={aiStatus} />} />
          <Route path="/upload" element={<UploadChapter aiStatus={aiStatus} />} />
          <Route path="/editor/:id" element={<WorksheetEditor />} />
          <Route path="/history" element={<History />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
