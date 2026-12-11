import { Navigate, Route, Routes } from 'react-router-dom';
import { FULL_CLIENT_PATH } from '../apps';
import { DeskPage } from '../quote/DeskPage';
import { SessionProvider } from '../session/SessionContext';
import { SessionGate } from '../session/SessionGate';
import { OutsideFullClient } from '../shell/FullLink';
import { DeskShell } from './DeskShell';

/**
 * The front desk app: the same front desk screen the full client shows at /desk, in a frame of its own.
 * Sign-in, the layer that talks to onCourse and the enrolment logic are the full client's own, imported, not copied.
 */
export const DeskApp = () => (
  <SessionProvider>
    <SessionGate>
      <OutsideFullClient at={FULL_CLIENT_PATH}>
        <DeskShell>
          <Routes>
            <Route path="/" element={<DeskPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </DeskShell>
      </OutsideFullClient>
    </SessionGate>
  </SessionProvider>
);
