import { describe, expect, it } from 'vitest';
import {
  blocPositions,
  estExtreme,
  formaterContrats,
  lireJsonCftc,
  lirePosition,
  MARCHES_CFTC,
  SERIES_CFTC,
  TOUTES_LES_SERIES,
  urlCftc,
  type Observation,
} from '../src/index.ts';

const euro = MARCHES_CFTC.find((m) => m.id === 'euro')!;
const or = MARCHES_CFTC.find((m) => m.id === 'or')!;

/** Séparateur de milliers français (espace fine insécable) ramené à une espace ordinaire. */
const espaces = (t: string) => t.replace(/[  ]/g, ' ');

/** Rapports hebdomadaires (mardis) à partir du 06/01/2026, une valeur nette chacun. */
const semaines = (valeurs: number[]): Observation[] =>
  valeurs.map((valeur, i) => ({ periode: new Date(Date.UTC(2026, 0, 6 + 7 * i)).toISOString().slice(0, 10), valeur }));

describe('positionnement CFTC', () => {
  it('lit la réponse de l’API : position nette par contrat, triée, doublons fusionnés', () => {
    const r = lireJsonCftc([
      { report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', cftc_contract_market_code: '099741', noncomm_positions_long_all: '230074', noncomm_positions_short_all: '372784' },
      { report_date_as_yyyy_mm_dd: '2026-11-10T00:00:00.000', cftc_contract_market_code: '099741', noncomm_positions_long_all: '240000', noncomm_positions_short_all: '350000' },
      { report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', cftc_contract_market_code: '088691', noncomm_positions_long_all: '210051', noncomm_positions_short_all: '43919' },
      { report_date_as_yyyy_mm_dd: 'pas une date', cftc_contract_market_code: '088691', noncomm_positions_long_all: '1', noncomm_positions_short_all: '1' },
      { report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', cftc_contract_market_code: '096742', noncomm_positions_long_all: '' },
    ]);
    expect(r.get('099741')).toEqual([
      { periode: '2026-11-10', valeur: -110_000 },
      { periode: '2026-11-17', valeur: -142_710 },
    ]);
    expect(r.get('088691')).toEqual([{ periode: '2026-11-17', valeur: 166_132 }]);
    expect(r.has('096742')).toBe(false);
    expect(() => lireJsonCftc({ erreur: 'x' })).toThrow();
  });

  it('demande tous les marchés d’un coup, depuis une date', () => {
    const u = decodeURIComponent(urlCftc('2026-10-01')).replaceAll('+', ' ');
    expect(u).toContain('publicreporting.cftc.gov/resource/6dca-aqww.json');
    expect(u).toContain("'099741'");
    expect(u).toContain("report_date_as_yyyy_mm_dd >= '2026-10-01T00:00:00'");
  });

  it('variation sur la semaine et indice sur trois ans', () => {
    // De −100 000 à +100 000 sur 60 semaines, puis −90 000 : près du plus bas.
    const valeurs = [...Array.from({ length: 60 }, (_, i) => -100_000 + (200_000 * i) / 59), -90_000];
    const l = lirePosition(euro, semaines(valeurs))!;
    expect(l.net).toBe(-90_000);
    expect(l.variation).toBe(-190_000);
    expect(l.indice).toBe(5);
    expect(estExtreme(l)).toBe(true);
    expect(l.semaines).toBe(61);
  });

  it('pas d’indice avant un an de rapports, et la fenêtre s’arrête à trois ans', () => {
    expect(lirePosition(euro, semaines([1, 2, 3]))!.indice).toBeNull();
    // Un plus bas très ancien (au-delà de 156 semaines) ne compte plus.
    const valeurs = [-1_000_000, ...Array.from({ length: 156 }, (_, i) => i)];
    expect(lirePosition(euro, semaines(valeurs))!.indice).toBe(100);
    expect(lirePosition(euro, [])).toBeNull();
  });

  it('bloc du briefing : la date du rapport et les seuls extrêmes', () => {
    const bas = lirePosition(euro, semaines([...Array.from({ length: 60 }, (_, i) => i * 1000), -5000]))!;
    const milieu = lirePosition(or, semaines([...Array.from({ length: 60 }, (_, i) => i * 1000), 30_000]))!;
    const bloc = espaces(blocPositions([bas, milieu]));
    expect(bloc).toContain('positions du 02/03/2027');
    expect(bloc).toContain('Euro : −5 000 contrats nets (−64 000 sur la semaine), indice 0/100');
    expect(bloc).not.toContain('Or');
    expect(blocPositions([milieu])).toContain('aucun marché à un extrême');
    expect(blocPositions([])).toBe('');
    expect(espaces(formaterContrats(142710))).toBe('+142 710');
  });

  it('séries hebdomadaires dans la liste complète, identifiants uniques', () => {
    expect(SERIES_CFTC).toHaveLength(MARCHES_CFTC.length);
    expect(SERIES_CFTC.every((s) => s.frequence === 'hebdomadaire' && s.source === 'cftc' && TOUTES_LES_SERIES.includes(s))).toBe(true);
    expect(new Set(TOUTES_LES_SERIES.map((s) => s.id)).size).toBe(TOUTES_LES_SERIES.length);
  });
});
