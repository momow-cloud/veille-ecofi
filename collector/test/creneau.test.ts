import { describe, expect, it } from 'vitest';
import { decisionBriefing, heureParis, raisonDeSauter } from '../src/creneau.ts';

describe('raisonDeSauter', () => {
  // 15/11/2026 : heure d'hiver, Paris = UTC + 1.
  const matin = new Date('2026-11-15T09:30:00Z');
  const nuit = new Date('2026-11-15T03:30:00Z');

  it('lit l’heure de Paris', () => {
    expect(heureParis(matin)).toBe(10);
    expect(heureParis(new Date('2026-11-14T23:30:00Z'))).toBe(0);
  });

  it('génère si le briefing du jour manque et qu’il est assez tard', () => {
    expect(raisonDeSauter('2026-11-14', matin)).toBeNull();
    expect(raisonDeSauter(null, matin)).toBeNull();
  });

  it('saute si le briefing du jour existe, ou avant 6 h à Paris', () => {
    expect(raisonDeSauter('2026-11-15', matin)).toMatch(/déjà fait/);
    expect(raisonDeSauter('2026-11-14', nuit)).toMatch(/trop tôt/);
    expect(raisonDeSauter(undefined, matin)).toMatch(/Worker/);
  });
});

describe('decisionBriefing', () => {
  const matin = new Date('2026-11-15T09:30:00Z');

  it('génère si le briefing du jour manque', () => {
    expect(decisionBriefing('2026-11-14', 'gemini-3.8-flash', matin)).toEqual({ action: 'generer' });
  });

  it('retente Gemini si le briefing du jour vient du secours', () => {
    const d = decisionBriefing('2026-11-15', 'workers-ai/mistral-small-3.1', matin);
    expect(d.action).toBe('ameliorer');
  });

  it('saute si le briefing du jour vient de Gemini, ou si le modèle est inconnu', () => {
    expect(decisionBriefing('2026-11-15', 'gemini-3.5-flash-lite', matin).action).toBe('sauter');
    expect(decisionBriefing('2026-11-15', undefined, matin).action).toBe('sauter');
  });

  it('ne retente pas un briefing du secours d’un autre jour', () => {
    expect(decisionBriefing('2026-11-14', 'workers-ai/mistral-small-3.1', new Date('2026-11-15T03:30:00Z')).action).toBe('sauter');
  });
});
