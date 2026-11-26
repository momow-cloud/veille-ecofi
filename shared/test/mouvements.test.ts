import { describe, expect, it } from 'vitest';
import { blocMouvements, classerMouvements, fenetreArticles, formaterScore, horsNorme, lireMouvement, MOTS_SERIES, serieParId, SERIES, type Observation } from '../src/index.ts';

/** Séances successives à partir du 01/01/2026, une par jour. */
const seances = (valeurs: number[]): Observation[] =>
  valeurs.map((valeur, i) => ({ periode: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), valeur }));

/** Alterne ±pas autour de base, puis ajoute la dernière valeur. */
const zigzag = (n: number, base: number, pas: number, derniere: number) => [...Array.from({ length: n }, (_, i) => base + (i % 2 ? pas : -pas)), derniere];

describe('mouvements', () => {
  const sp500 = serieParId('sp500')!;
  const oat = serieParId('taux-10-france')!;

  it('rapporte la dernière variation aux variations habituelles', () => {
    // Variations habituelles : ±2 pt sur 100 ; la dernière : de 101 à 110.
    const m = lireMouvement(sp500, seances(zigzag(60, 100, 1, 110)))!;
    expect(m.de.valeur).toBe(101);
    expect(m.a.valeur).toBe(110);
    expect(m.variation).toBeCloseTo(Math.log(110 / 101));
    expect(m.score).toBeCloseTo(4.2, 1);
    expect(m.reference).toBe(59);
  });

  it('écart en points pour un taux, sur les mois', () => {
    const obs = zigzag(40, 3, 0.05, 2.5).map((valeur, i) => ({ periode: `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, valeur }));
    const m = lireMouvement(oat, obs)!;
    expect(m.variation).toBeCloseTo(2.5 - 3.05);
    expect(m.score).toBeLessThan(-4);
  });

  it('pas de score sans historique suffisant, ni pour une série figée ou de changements', () => {
    expect(lireMouvement(sp500, seances(zigzag(20, 100, 1, 110)))).toBeNull();
    expect(lireMouvement(sp500, seances(Array(60).fill(100)))).toBeNull();
    expect(lireMouvement(serieParId('bce-depot')!, seances(zigzag(60, 2, 0.25, 2)))).toBeNull();
  });

  it('classe par ampleur et écarte une série quotidienne en retard', () => {
    const fort = seances(zigzag(60, 100, 1, 110));
    const faible = seances(zigzag(60, 100, 1, 99.5));
    const ancien = seances(zigzag(60, 100, 1, 130)).map((o) => ({ ...o, periode: o.periode.replace('2026', '2025') }));
    const classes = classerMouvements([
      { id: 'nasdaq', observations: faible },
      { id: 'sp500', observations: fort },
      { id: 'nikkei', observations: ancien },
      { id: 'inconnue', observations: fort },
    ]);
    expect(classes.map((m) => m.serie.id)).toEqual(['sp500', 'nasdaq']);
  });

  it('bloc du briefing : les seuls mouvements hors norme', () => {
    const classes = classerMouvements([
      { id: 'sp500', observations: seances(zigzag(60, 100, 1, 110)) },
      { id: 'nasdaq', observations: seances(zigzag(60, 100, 1, 99.5)) },
    ]);
    const bloc = blocMouvements(classes);
    expect(bloc).toContain('S&P 500 : +8,9 % sur une séance (02/03/2026), à 110 ; +4,2 σ');
    expect(bloc).not.toContain('Nasdaq');
    expect(blocMouvements(classes.slice(1))).toBe('');
    expect(formaterScore(-2.84)).toBe('−2,8 σ');
    expect(horsNorme({ score: -1.96 })).toBe(true);
    expect(horsNorme({ score: 1.94 })).toBe(false);
  });

  it('fenêtre des articles : autour de la séance, ou après le mois', () => {
    const ipch = serieParId('ipch')!;
    expect(fenetreArticles(sp500, '2026-11-24')).toEqual({ depuis: '2026-11-23', jusque: '2026-11-27' });
    expect(fenetreArticles(ipch, '2026-10')).toEqual({ depuis: '2026-10-25', jusque: '2026-12-01' });
    expect(fenetreArticles(ipch, '2026-12')).toEqual({ depuis: '2026-12-25', jusque: '2027-02-01' });
    expect(fenetreArticles(serieParId('eur-cny')!, '2026-12')).toEqual({ depuis: '2026-12-01', jusque: '2027-01-01' });
  });

  it('chaque série classable a ses mots-clés', () => {
    for (const s of SERIES.filter((x) => x.frequence !== 'changements')) expect(MOTS_SERIES[s.id]?.length, s.id).toBeGreaterThan(0);
  });
});
