import { Navigate, Route, Routes } from 'react-router-dom';
import { AllAreasPage } from './pages/AllAreasPage';
import { AreaPage } from './pages/AreaPage';
import { TodayPage } from './pages/TodayPage';
import { Shell } from './shell/Shell';

export const App = () => (
  <Shell>
    <Routes>
      <Route path="/" element={<TodayPage />} />
      <Route path="/areas" element={<AllAreasPage />} />
      <Route path="/area/:areaKey" element={<AreaPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Shell>
);
