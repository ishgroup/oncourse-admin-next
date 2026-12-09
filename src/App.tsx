import { CLASSES } from './lists/system/classes';
import { CONTACTS, COURSES, ENROLMENTS, INVOICES } from './lists/system/others';
import { SystemListPage } from './lists/system/SystemListPage';
import { GalleryPage } from './ui/GalleryPage';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AllAreasPage } from './pages/AllAreasPage';
import { ListPage } from './lists/ListPage';
import { AreaPage } from './pages/AreaPage';
import { MessagesSentPage } from './marketing/MessagesSentPage';
import { ScheduledPage } from './automation/ScheduledPage';
import { DeskPage } from './quote/DeskPage';
import { QuotePage } from './quote/QuotePage';
import { RecordRoute } from './records/RecordRoute';
import { ReferencePage } from './reference/ReferencePage';
import { RollPage } from './roll/RollPage';
import { RolloverPage } from './rollover/RolloverPage';
import { TimetablePage } from './timetable/TimetablePage';
import { DashboardPage } from './pages/DashboardPage';
import { AddPersonPage } from './people/AddPersonPage';
import { UsersPage } from './users/UsersPage';
import { SessionProvider, useSession } from './session/SessionContext';
import { SessionGate } from './session/SessionGate';
import { Shell } from './shell/Shell';

/**
 * Where the client opens. A front-line role opens on the front desk, since that is its work; it can still
 * choose Today from the menu. Everyone else opens on Today.
 */
const Home = () => {
  const { deskFirst } = useSession();
  const location = useLocation();
  const asked = (location.state as { today?: boolean } | null)?.today === true;
  return deskFirst && !asked ? <Navigate to="/desk" replace /> : <DashboardPage />;
};

export const App = () => (
  <SessionProvider>
    <SessionGate>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/areas" element={<AllAreasPage />} />
          <Route path="/design" element={<GalleryPage />} />
          <Route path="/area/:areaKey" element={<AreaPage />} />
          <Route path="/list/classes" element={<SystemListPage spec={CLASSES} />} />
          <Route path="/list/courses" element={<SystemListPage spec={COURSES} />} />
          <Route path="/list/contacts" element={<SystemListPage spec={CONTACTS} />} />
          <Route path="/list/enrolments" element={<SystemListPage spec={ENROLMENTS} />} />
          <Route path="/list/invoices" element={<SystemListPage spec={INVOICES} />} />
          <Route path="/list/:listKey" element={<ListPage />} />
          {/* Every list in the full form, with all its filters, tags, columns and sorting: reached from a rebuilt list. */}
          <Route path="/lists/:listKey" element={<ListPage />} />
          <Route path="/list/:listKey/:id" element={<RecordRoute />} />
          <Route path="/reference/:key" element={<ReferencePage />} />
          <Route path="/timetable" element={<TimetablePage />} />
          <Route path="/scheduled" element={<ScheduledPage />} />
          <Route path="/marketing" element={<MessagesSentPage />} />
          <Route path="/roll/:classId/:sessionId" element={<RollPage />} />
          <Route path="/quote" element={<QuotePage />} />
          <Route path="/desk" element={<DeskPage />} />
          <Route path="/people/new" element={<AddPersonPage />} />
          <Route path="/rollover" element={<RolloverPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </SessionGate>
  </SessionProvider>
);
