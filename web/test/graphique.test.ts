import { describe, expect, it } from 'vitest';
import { fenetre, gradesTemps, graduations, instant, moisGradues, moyenneMobile, points, valeurA, type Courbe } from '../src/lib/graphique';

const mensuelle: Courbe = { id: 'ipch', escalier: false, observations: [{ periode: '2025-01', valeur: 2.5 }, { periode: '2025-02', valeur: 2.3 }, { periode: '2025-03', valeur: 2.2 }] };
const escalier: Courbe = { id: 'depot', escalier: true, observations: [{ periode: '2024-06-12', valeur: 3.75 }, { periode: '2025-01-29', valeur: 2.75 }, { periode: '2025-03-12', valeur: 2.5 }] };

describe('graphique des séries', () => {
  it('place un mois au premier du mois et une date à son jour', () => {
    expect(instant('2025-02')).toBe(Date.UTC(2025, 1, 1));
    expect(instant('2025-02-14')).toBe(Date.UTC(2025, 1, 14));
  });

  it('cale la fenêtre sur les séries mensuelles quand un escalier est mêlé', () => {
    const maintenant = Date.UTC(2025, 3, 10);
    expect(fenetre([mensuelle, escalier], maintenant)).toEqual([instant('2025-01'), maintenant]);
    expect(fenetre([escalier], maintenant)).toEqual([instant('2024-06-12'), maintenant]);
    expect(fenetre([mensuelle], maintenant)).toEqual([instant('2025-01'), instant('2025-03')]);
  });

  it("lit l'escalier au niveau en vigueur et la série mensuelle au mois le plus proche", () => {
    expect(valeurA(escalier, instant('2025-02-01'))?.valeur).toBe(2.75);
    expect(valeurA(escalier, instant('2024-01-01'))).toBeUndefined();
    expect(valeurA(mensuelle, instant('2025-02-10'))?.valeur).toBe(2.3);
    expect(valeurA(mensuelle, instant('2025-06-01'))).toBeUndefined();
  });

  it("fait partir l'escalier du niveau en vigueur au début de la fenêtre et le prolonge jusqu'à la fin", () => {
    const f: [number, number] = [instant('2025-01'), instant('2025-04')];
    expect(points(escalier, f)).toEqual([
      { t: instant('2025-01'), v: 3.75 },
      { t: instant('2025-01-29'), v: 2.75 },
      { t: instant('2025-03-12'), v: 2.5 },
      { t: instant('2025-04'), v: 2.5 },
    ]);
  });

  it('donne des graduations rondes qui encadrent les valeurs', () => {
    expect(graduations(1.7, 2.6)).toEqual([1.5, 1.75, 2, 2.25, 2.5, 2.75]);
    expect(graduations(-0.4, 21.9)).toEqual([-10, 0, 10, 20, 30]);
    expect(graduations(2, 2)).toEqual([1.5, 1.75, 2, 2.25, 2.5]);
  });

  it("étiquette l'axe du temps sans dépasser six mois gradués", () => {
    const g = moisGradues(instant('2024-10'), instant('2026-10'));
    expect(g.length).toBeLessThanOrEqual(6);
    expect(g.map((t) => new Date(t).toISOString().slice(0, 7))).toEqual(['2025-01', '2025-07', '2026-01', '2026-07']);
    expect(moisGradues(instant('2025-01'), instant('2025-04')).map((t) => new Date(t).toISOString().slice(0, 7))).toEqual(['2025-01', '2025-02', '2025-03', '2025-04']);
  });
});

describe('axe des jours et moyenne mobile', () => {
  it('gradue par lundis sur moins de quatre mois', () => {
    const g = gradesTemps(instant('2026-09-25'), instant('2026-11-23'));
    expect(g.length).toBeLessThanOrEqual(7);
    expect(g.every(({ t }) => new Date(t).getUTCDay() === 1)).toBe(true);
    expect(g[0]?.t).toBe(instant('2026-09-28'));
    expect(gradesTemps(instant('2025-01'), instant('2026-10')).every(({ t }) => new Date(t).getUTCDate() === 1)).toBe(true);
    expect(gradesTemps(instant('1997-01'), instant('2026-10')).map((g) => g.libelle)).toEqual(['2000', '2005', '2010', '2015', '2020', '2025']);
  });

  it('lisse sur sept jours, en commençant sur ce qui existe', () => {
    expect(moyenneMobile([7, 0, 7, 0, 7, 0, 7, 0], 7).map((v) => Math.round(v * 100) / 100)).toEqual([7, 3.5, 4.67, 3.5, 4.2, 3.5, 4, 3]);
  });

  it('gradue une série toute à zéro', () => {
    expect(graduations(0, 0)[0]).toBe(0);
  });
});

describe('axe des jours sur une fenêtre courte', () => {
  it('gradue un jour sur un ou deux, sept étiquettes au plus', () => {
    const g = gradesTemps(instant('2026-11-16'), instant('2026-11-22'));
    expect(g).toHaveLength(7);
    expect(gradesTemps(instant('2026-11-09'), instant('2026-11-22')).length).toBeLessThanOrEqual(7);
  });
});

describe('axe du temps sur des décennies', () => {
  it('étiquette des années rondes, quel que soit le début', () => {
    const an = (t: number) => new Date(t).getUTCFullYear();
    expect(moisGradues(instant('1997-01'), instant('2026-10')).map(an)).toEqual([2000, 2005, 2010, 2015, 2020, 2025]);
    expect(moisGradues(instant('1981-01'), instant('2026-09')).map(an).every((a) => a % 10 === 0)).toBe(true);
    expect(moisGradues(instant('2016-11'), instant('2026-10')).map(an)).toEqual([2018, 2020, 2022, 2024, 2026]);
  });
});
