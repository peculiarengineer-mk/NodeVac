import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { Scanner } from '../features/scanner/Scanner';
import { Settings } from '../features/settings/Settings';

const AppRouterContent: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/scanner" replace />} />
        <Route path="scanner/*" element={<Scanner />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/scanner" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/scanner" replace />} />
    </Routes>
  );
};

export const AppRouter: React.FC = () => {
  return (
    <HashRouter>
      <AppRouterContent />
    </HashRouter>
  );
};