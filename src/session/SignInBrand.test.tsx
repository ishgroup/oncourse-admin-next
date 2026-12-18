import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SignInPage } from './SignInPage';

afterEach(() => { vi.unstubAllGlobals(); });
const brandFile = (body: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => String(input).endsWith('brand.json') ? { ok, text: async () => JSON.stringify(body) } : { ok: false, status: 401, text: async () => '' }));

describe('the sign-in page says whose onCourse it is', () => {
  it('shows the college from the file beside the client, with initials where it has no logo', async () => {
    brandFile({ name: 'Riverbend Community College' });
    const { container } = render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    expect(await screen.findByText('Riverbend Community College')).toBeTruthy();
    expect(container.querySelector('.sign-in-mark')?.textContent).toBe('RC');
    expect(container.querySelector('img')).toBeNull();
    // onCourse is still named, under the card.
    expect(container.querySelector('.sign-in-product')?.textContent).toBe('onCourse');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
  });

  it('shows the logo when the file names a picture beside the client, as decoration since the name is in text', async () => {
    brandFile({ name: 'Riverbend Community College', logo: 'logo.svg' });
    const { container } = render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    await screen.findByText('Riverbend Community College');
    const logo = container.querySelector('img');
    expect(logo?.getAttribute('src')).toMatch(/\/logo\.svg$/);
    expect(logo?.getAttribute('alt')).toBe('');
  });

  it('never loads a picture from anywhere else, whatever the file says', async () => {
    brandFile({ name: 'Riverbend', logo: 'https://elsewhere.example/track.png' });
    const { container } = render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    await screen.findByText('Riverbend');
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows text from the file as text, never as markup', async () => {
    brandFile({ name: '<img src=x onerror=alert(1)> College' });
    const { container } = render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    expect(await screen.findByText('<img src=x onerror=alert(1)> College')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });

  it('is plain onCourse where there is no file', async () => {
    brandFile({}, false);
    const { container } = render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    expect(await screen.findByText('onCourse')).toBeTruthy();
    expect(container.querySelector('.sign-in-product')).toBeNull();
  });

  it('keeps help one press away, naming the college', async () => {
    brandFile({ name: 'Riverbend Community College' });
    render(<SignInPage ended={false} onSignedIn={() => undefined} />);
    await screen.findByText('Riverbend Community College');
    await userEvent.click(screen.getByText("Can't sign in?"));
    expect(screen.getByText(/Ask whoever manages onCourse at Riverbend Community College to reset it/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Use the existing onCourse sign-in page' }).getAttribute('href')).toBe('/login');
  });
});
