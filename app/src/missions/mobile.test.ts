import { describe, expect, it } from 'vitest';
import { MISSIONS, MISSIONS_BY_ID, linesForDevice } from './catalog';
import { createEngine } from './create-engine';

describe('touch wording', () => {
  it('swaps key instructions for button instructions on touch devices', () => {
    const lines = MISSIONS_BY_ID.m01.briefing;
    expect(linesForDevice(lines, false)).toBe(lines);
    const touch = linesForDevice(lines, true).map((l) => l.text).join(' ');
    expect(touch).not.toMatch(/\bTab\b|middle mouse/i);
    expect(touch).toMatch(/Tap a company/);
  });

  it('every briefing line that names a key has a touch version', () => {
    for (const m of MISSIONS) {
      for (const l of m.briefing) {
        if (/\b(press [A-Z]|Tab selects|middle mouse)\b/.test(l.text)) expect(l.touchText, `${m.id}: ${l.text}`).toBeTruthy();
      }
    }
  });

  it('the open-field opening banner names buttons on touch', () => {
    const keys = createEngine('m01', { playerName: 'T', seed: 1 }).hud().banner?.subtitle;
    const touch = createEngine('m01', { playerName: 'T', seed: 1, touch: true }).hud().banner?.subtitle;
    expect(keys).toMatch(/Tab/);
    expect(touch).toBe('Tap a company, then give it an order');
  });
});
