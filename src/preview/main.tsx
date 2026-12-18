import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../design/tokens.css';
import '../design/system.css';
import '../design/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { DeskApp } from '../desk/DeskApp';
import { SignInPage } from '../session/SignInPage';
import { fakeAnswers } from '../fake-server';
import { PREVIEW_SERVER } from './data';

// The clickable preview: the real client, answered by invented data in the browser. Nothing leaves the page.
const { answer } = fakeAnswers(PREVIEW_SERVER);
const real = window.fetch.bind(window);
window.fetch = (input, init) => String(input instanceof Request ? input.url : input).startsWith('/a/v1') ? answer(input, init) : real(input, init);

// Links to the existing onCourse screens lead nowhere in the preview, so they say so and stay put.
const note = 'Preview on invented data. Nothing here is a real person, class or payment, and nothing is saved.';
document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || event.defaultPrevented) return;
  const href = link.getAttribute('href') ?? '';
  if (!href.startsWith('/')) return;
  event.preventDefault();
  const bar = document.querySelector('.preview-note');
  if (!bar) return;
  bar.textContent = 'That link opens the existing onCourse screen, which is not part of this preview.';
  window.setTimeout(() => { bar.textContent = note; }, 4000);
});

// ?at=/list/classes opens the preview on that screen, so one screen can be linked to or photographed.
const at = new URLSearchParams(window.location.search).get('at');
const start = at?.startsWith('/') ? at : '/';
// ?app=desk shows the front desk app in place of the full client, on the same invented data.
const desk = new URLSearchParams(window.location.search).get('app') === 'desk';

// ?view=signin shows the sign-in page as an invented college would see it.
const signInView = new URLSearchParams(window.location.search).get('view') === 'signin';
const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');

createRoot(root).render(
  <StrictMode>
    <p className="preview-note" role="status">{note}</p>
    <p className="preview-switch">
      <button type="button" onClick={() => { const next = new URLSearchParams(window.location.search); if (desk) next.delete('app'); else next.set('app', 'desk'); next.delete('at'); window.location.search = next.toString(); }}>
        {desk ? 'Showing the front desk app. Show the full client' : 'Showing the full client. Show the front desk app'}
      </button>
    </p>
    {signInView
      ? <div className="preview-full"><SignInPage ended={false} onSignedIn={() => undefined} brand={{ name: 'Riverbend Community College' }} /></div>
      : <MemoryRouter initialEntries={[start]}>
          {desk ? <DeskApp /> : <App />}
        </MemoryRouter>}
  </StrictMode>
);
