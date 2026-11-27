import { describe, expect, it } from 'vitest';
import { carteThermique, ecartSurPeriode, horizonApplicable, intensite, lireTuile, serieParId, type Observation } from '../src/index.ts';

/** Séances quotidiennes (tous les jours) à partir du 01/01/2025. */
const seances = (valeurs: number[], debut = Date.UTC(2025, 0, 1)): Observation[] =>
  valeurs.map((valeur, i) => ({ periode: new Date(debut + i * 86_400_000).toISOString().slice(0, 10), valeur }));

/** Mois successifs à partir de janvier 2015. */
const mois = (valeurs: number[]): Observation[] =>
  valeurs.map((valeur, i) => ({ periode: new Date(Date.UTC(2015, i, 1)).toISOString().slice(0, 7), valeur }));

/** Alterne ±pas autour de base, puis la dernière valeur. */
const zigzag = (n: number, base: number, pas: number, derniere: number) => [...Array.from({ length: n }, (_, i) => base + (i % 2 ? pas : -pas)), derniere];

describe('carte thermique', () => {
  const sp500 = serieParId('sp500')!;
  const oat = serieParId('taux-10-france')!;

  it('une séance : rapporte la variation à sa taille habituelle, signe conservé', () => {
    // Variations habituelles de ±2 % environ ; la dernière : de 101 à 110.
    const t = lireTuile(sp500, seances(zigzag(100, 100, 1, 110)), '1j')!;
    expect(t.de.valeur).toBe(101);
    expect(t.variation).toBeCloseTo(Math.log(110 / 101));
    expect(t.score!).toBeGreaterThan(3);
    expect(lireTuile(sp500, seances(zigzag(100, 100, 1, 92)), '1j')!.score!).toBeLessThan(-3);
  });

  it('une semaine et un mois : la dernière séance au plus tard 7 jours ou un mois avant', () => {
    const obs = seances(Array.from({ length: 120 }, (_, i) => 100 + i));
    const derniere = obs.at(-1)!.periode; // 2025-04-30
    const s = lireTuile(sp500, obs, '1s')!;
    expect(s.a.periode).toBe(derniere);
    expect(s.de.periode).toBe('2025-04-23');
    const m = lireTuile(sp500, obs, '1m')!;
    expect(m.de.periode).toBe('2025-03-30');
    // Le 31 mars moins un mois : le 28 février.
    const mars = seances(Array.from({ length: 90 }, () => 100));
    expect(lireTuile(sp500, mars, '1m')!.de.periode).toBe('2025-02-28');
  });

  it('séries mensuelles : seulement sur un mois et un an, le même mois un an avant', () => {
    expect(horizonApplicable(oat, '1j')).toBe(false);
    expect(horizonApplicable(oat, '1s')).toBe(false);
    const obs = mois([...Array.from({ length: 40 }, (_, i) => 3 + 0.2 * Math.sin(i * 0.7)), 3.6]);
    expect(lireTuile(oat, obs, '1j')).toBeNull();
    const a = lireTuile(oat, obs, '1a')!;
    expect(a.de.periode).toBe(moisAvant(a.a.periode));
    expect(a.variation).toBeCloseTo(3.6 - obs.at(-13)!.valeur);
    expect(a.score!).toBeGreaterThan(0);
  });

  it('pas assez d’historique : la tuile existe, sans score', () => {
    const t = lireTuile(sp500, seances([100, 101, 103]), '1j')!;
    expect(t.variation).toBeCloseTo(Math.log(103 / 101));
    expect(t.score).toBeNull();
    expect(intensite(t.score)).toBe(0);
    expect(intensite(-7)).toBe(1);
  });

  it('regroupe par famille, écarte taux directeur et séries figées', () => {
    const vif = seances(zigzag(100, 100, 1, 104));
    const fige = seances(zigzag(100, 100, 1, 104), Date.UTC(2024, 11, 1));
    const carte = carteThermique(
      [
        { id: 'sp500', observations: vif },
        { id: 'nikkei', observations: fige },
        { id: 'bce-depot', observations: mois([2, 2.25, 2.5]) },
        { id: 'taux-10-france', observations: mois(zigzag(40, 3, 0.05, 3.6)) },
      ],
      '1j',
    );
    expect(carte.map((f) => f.id)).toEqual(['actions']);
    expect(carte[0]!.tuiles.map((t) => [t.serie.id, t.figee])).toEqual([
      ['sp500', false],
      ['nikkei', true],
    ]);
    const unAn = carteThermique([{ id: 'taux-10-france', observations: mois(zigzag(40, 3, 0.05, 3.6)) }, { id: 'bce-depot', observations: mois([2, 2.5]) }], '1a');
    expect(unAn.map((f) => f.id)).toEqual(['taux-longs']);
  });
});

function moisAvant(periode: string): string {
  const [a, m] = periode.split('-');
  return `${Number(a) - 1}-${m}`;
}

describe('écart sur la période choisie (barre d’état)', () => {
  const sp500 = serieParId('sp500')!;
  const oat = serieParId('taux-10-france')!;
  const depot = serieParId('bce-depot')!;

  it('séries quotidiennes : la même lecture que la carte', () => {
    const obs = seances(Array.from({ length: 120 }, (_, i) => 100 + i));
    expect(ecartSurPeriode(sp500, obs, '1s')).toMatchObject({ de: { periode: '2025-04-23' }, libelle: 'sur une semaine' });
  });

  it('séries mensuelles sur une séance : le mois précédent, et le libellé le dit', () => {
    const obs = mois([3, 3.1, 3.3]);
    expect(ecartSurPeriode(oat, obs, '1j')).toMatchObject({ de: { valeur: 3.1 }, a: { valeur: 3.3 }, libelle: 'sur un mois' });
  });

  it('taux directeur : la dernière décision, ou le niveau un an plus tôt', () => {
    const obs = [
      { periode: '2024-06-12', valeur: 3.75 },
      { periode: '2025-06-11', valeur: 2 },
      { periode: '2026-10-29', valeur: 2.25 },
    ];
    expect(ecartSurPeriode(depot, obs, '1m')).toMatchObject({ de: { valeur: 2 }, libelle: 'à la dernière décision' });
    expect(ecartSurPeriode(depot, obs, '1a')).toMatchObject({ de: { valeur: 2 }, libelle: 'sur un an' });
    expect(ecartSurPeriode(depot, [obs[2]!], '1j')).toBeNull();
  });
});
