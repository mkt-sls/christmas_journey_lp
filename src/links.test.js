import { describe, expect, it } from 'vitest';
import links from '../data/links.json';
import { depositLinkFor, linkFor, links as cfgLinks } from './config.js';
import enc from 'virtual:links-enc';
import { decodeLink, encodeLink } from './obfuscate.js';

describe('per-day deposit links', () => {
  it('has 34 days', () => {
    expect(links).toHaveLength(34);
    expect(links.map((l) => l.day)).toEqual(Array.from({ length: 34 }, (_, i) => i + 1));
  });
  it('each link ends with promocode=<that day promo code>, no whitespace', () => {
    for (const l of links) {
      expect(l.promo).toMatch(/^[A-Z0-9]+$/);
      expect(l.deposit.endsWith('promocode=' + l.promo), `day ${l.day}`).toBe(true);
      expect(l.deposit).not.toMatch(/\s/);
      expect(l.deposit.startsWith('https://track.jack-pot.io/?modal=signIn&back=/%3Fmodal=deposit%26promocode=')).toBe(true);
    }
  });
  it('promo codes are unique and depositLinkFor returns the day link for every market', () => {
    expect(new Set(links.map((l) => l.promo)).size).toBe(34);
    expect(depositLinkFor(1, 'DE')).toBe(links[0].deposit);
    expect(depositLinkFor(1, 'TR')).toBe(depositLinkFor(1, 'EN_GBP'));
    expect(depositLinkFor(1, 'DE').endsWith('promocode=FROST')).toBe(true);
  });
});

describe('obfuscated deposit links', () => {
  const MARKETS = ['DE', 'EN_GBP', 'EN_USD', 'EN_AUD', 'EN_CAD', 'FR_CA', 'NL', 'BG', 'IT', 'NO', 'RU', 'SV', 'TR', 'DA', 'PL'];
  it('encode/decode round-trips for all 34 days', () => {
    for (const l of links) expect(decodeLink(l.day, encodeLink(l.day, l.deposit)), `day ${l.day}`).toBe(l.deposit);
  });
  it('the encoded table holds no plaintext', () => {
    const blob = JSON.stringify(enc);
    expect(blob).not.toMatch(/promocode|track.jack-pot|https?:/i);
    for (const l of links) expect(blob.toLowerCase()).not.toContain(l.promo.toLowerCase());
  });
  it('depositLinkFor returns the exact data/links.json URL for every day x market', () => {
    for (const l of links) for (const m of MARKETS) expect(depositLinkFor(l.day, m), `${l.day} ${m}`).toBe(l.deposit);
  });
});

describe('header logo link', () => {
  const LOGO = 'https://jack-pot.cc/';
  it('logo is the jack-pot.cc homepage', () => {
    expect(cfgLinks.logo).toBe(LOGO);
  });
  it('every market renders the logo with the same URL and no target attribute (same tab)', async () => {
    const { renderHeader } = await import('./render/header.js');
    const { MARKETS } = await import('./market.js');
    expect(MARKETS.length).toBeGreaterThan(0);
    for (const market of MARKETS) {
      const html = renderHeader({ ui: { brand: 'JACKPOT' }, market });
      const tag = html.match(/<a class="header__logo"[^>]*>/)?.[0] ?? '';
      expect(tag, market.id).toContain(`href="${LOGO}"`);
      expect(tag, market.id).not.toContain('target=');
      expect(tag, market.id).not.toContain('rel=');
    }
  });
});

describe('T&C links', () => {
  const TC = 'https://jack-pot-uk.top/bonus-policy';
  it('terms and campaignTerms are the bonus-policy URL', () => {
    expect(cfgLinks.terms).toBe(TC);
    expect(cfgLinks.campaignTerms).toBe(TC);
  });
  it('every market gets the same URL (no override)', () => {
    for (const m of ['DE', 'EN_GBP', 'EN_CAD', 'FR_CA', 'NL']) {
      expect(linkFor('terms', m)).toBe(TC);
      expect(linkFor('campaignTerms', m)).toBe(TC);
    }
  });
});

describe('every outbound link opens in the same tab (owner 2026-12-02)', () => {
  it('no render module sets target or window.open', () => {
    const files = import.meta.glob('./render/*.js', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(3);
    for (const [name, src] of Object.entries(files)) {
      expect(src, name).not.toMatch(/target=|_blank|noopener|window\.open/);
    }
  });
  it('legal line link has no target attribute', async () => {
    const { renderLegal } = await import('./render/legal.js');
    const html = renderLegal({ ui: { responsible: 'r', campaign_terms: 't' }, market: { id: 'EN_GBP' } });
    expect(html).toContain('href="https://jack-pot-uk.top/bonus-policy"');
    expect(html).not.toContain('target=');
  });
});

describe('final page (from 4 January)', () => {
  it('every language has its texts and the button opens the homepage', async () => {
    const { renderEnded } = await import('./render/ended.js');
    const files = import.meta.glob('../data/ui/*.json', { import: 'default', eager: true });
    expect(Object.keys(files).length).toBe(13);
    for (const [name, { strings: ui }] of Object.entries(files)) {
      for (const k of ['ended_title', 'ended_text', 'ended_cta']) expect(ui[k], `${name} ${k}`).toBeTruthy();
      for (const layout of ['desktop', 'mobile']) expect(renderEnded({ ui, marketId: 'EN_GBP', layout }), name).toContain('href="https://jack-pot.cc/"');
    }
  });
});
