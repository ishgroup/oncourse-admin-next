import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialsFor, loadBrand, readBrand } from './brand';

describe('whose onCourse this is', () => {
  it('reads a name, and a logo only when it is a picture beside the client', () => {
    expect(readBrand({ name: 'Riverbend Community College', logo: 'logo.svg' })).toEqual({ name: 'Riverbend Community College', logo: 'logo.svg' });
    expect(readBrand({ name: '  Riverbend   College ' })).toEqual({ name: 'Riverbend College' });
    for (const logo of ['https://elsewhere.example/logo.png', '//elsewhere.example/a.png', '../secret.png', 'a/b.png', 'logo.js', 'javascript:alert(1)', 'data:image/png;base64,AAAA', '', 7]) {
      expect(readBrand({ name: 'Riverbend', logo }), String(logo)).toEqual({ name: 'Riverbend' });
    }
  });

  it('gives no brand at all for anything unexpected', () => {
    for (const value of [null, undefined, 'Riverbend', 7, [], {}, { name: '' }, { name: '   ' }, { name: 7 }, { name: 'x'.repeat(81) }]) expect(readBrand(value)).toBeUndefined();
  });

  it('makes initials from the words that matter', () => {
    expect(initialsFor('Riverbend Community College')).toBe('RC');
    expect(initialsFor('The College of Riverbend')).toBe('CR');
    expect(initialsFor('Riverbend')).toBe('R');
    expect(initialsFor('étoile du nord')).toBe('ÉD');
  });

  describe('loading', () => {
    afterEach(() => vi.unstubAllGlobals());
    const answerWith = (body: string, ok = true) => { const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => ({ ok, text: async () => body })); vi.stubGlobal('fetch', fetchMock); return fetchMock; };

    it('asks for the file beside the client and sends no cookies', async () => {
      const fetchMock = answerWith(JSON.stringify({ name: 'Riverbend Community College' }));
      expect(await loadBrand('/next/')).toEqual({ name: 'Riverbend Community College' });
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/next/brand.json');
      expect(fetchMock.mock.calls[0]?.[1]?.credentials).toBe('omit');
      await loadBrand('/desk');
      expect(fetchMock.mock.calls[1]?.[0]).toBe('/desk/brand.json');
    });

    it('treats a missing file, a web page in its place, or no answer as no brand', async () => {
      answerWith('', false); expect(await loadBrand('/next/')).toBeUndefined();
      answerWith('<!doctype html><html></html>'); expect(await loadBrand('/next/')).toBeUndefined();
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); })); expect(await loadBrand('/next/')).toBeUndefined();
    });
  });
});
