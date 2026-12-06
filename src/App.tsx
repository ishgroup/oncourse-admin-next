import { Navigate, Route, Routes } from 'react-router-dom';
import { AllAreasPage } from './pages/AllAreasPage';
import { ListPage } from './lists/ListPage';
import { AreaPage } from './pages/AreaPage';
import { DeskPage } from './quote/DeskPage';
import { QuotePage } from './quote/QuotePage';
import { RecordRoute } from './records/RecordRoute';
import { ReferencePage } from './reference/ReferencePage';
import { TimetablePage } from './timetable/TimetablePage';
import { TodayPage } from './pages/TodayPage';
import { SessionProvider } from './session/SessionContext';
import { SessionGate } from './session/SessionGate';
import { Shell } from './shell/Shell';

export const App = () => (
  <SessionProvider>
    <SessionGate>
      <Shell>
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/areas" element={<AllAreasPage />} />
          <Route path="/area/:areaKey" element={<AreaPage />} />
          <Route path="/list/:listKey" element={<ListPage />} />
          <Route path="/list/:listKey/:id" element={<RecordRoute />} />
          <Route path="/reference/:key" element={<ReferencePage />} />
          <Route path="/timetable" element={<TimetablePage />} />
          <Route path="/quote" element={<QuotePage />} />
          <Route path="/desk" element={<DeskPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </SessionGate>
  </SessionProvider>
);
