import { describe, expect, it } from 'vitest';
import markets from '../data/markets.json';
import links from '../data/links.json';
import { CAMPAIGN } from './config.js';

const cardFiles = import.meta.glob('../data/cards/*.json', { eager: true, import: 'default' });
const uiFiles = import.meta.glob('../data/ui/*.json', { eager: true, import: 'default' });

describe('campaign days 27-34 (scripts/add-extra-days.mjs)', () => {
  it.each(markets.map((m) => [m.id, m]))('%s has a card and a location for every campaign day', (id, m) => {
    const { days } = cardFiles[`../data/cards/${id}.json`];
    expect(days.map((d) => d.day)).toEqual(Array.from({ length: CAMPAIGN.days }, (_, i) => i + 1));
    expect(days.map((d) => d.date)).toEqual(links.map((l) => l.date));
    expect(days.at(-1).date).toBe('2027-01-03');
    const { locations } = uiFiles[`../data/ui/${m.uiLang}.json`];
    for (const d of days) expect(d.location, `day ${d.day}`).toBe(locations[d.day]);
  });
  it('the bonus percent is the same in every market (EUR column, owner 2026-12-23)', () => {
    const expected = { 27: 66, 28: 70, 29: 80, 31: 90, 33: 65 };
    for (const m of markets) {
      const { days } = cardFiles[`../data/cards/${m.id}.json`];
      for (const [day, percent] of Object.entries(expected)) {
        const { amount, raw } = days[day - 1];
        expect(amount.percent, `${m.id} day ${day}`).toBe(percent);
        expect(raw.active[2], `${m.id} day ${day}`).toMatch(new RegExp(`(^|%)${percent}(\\s?%| )`));
        expect(raw.expired[2]).toBe(raw.active[2]);
      }
    }
  });
});
