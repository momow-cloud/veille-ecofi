/**
 * Carte thermique des chiffres : une tuile par série, colorée selon sa variation sur une séance,
 * une semaine, un mois ou un an. La couleur ne dit pas « bien » ou « mal » : bleu pour une
 * hausse, ambre pour une baisse, plus soutenue quand le mouvement est grand **pour cette série**.
 *
 * L'ampleur se mesure en écarts-types (σ) des variations de même horizon de la série (comme
 * `mouvements.ts`) : un VIX à +8 % sur une séance est banal, un Bund à +15 pb ne l'est pas. Ici
 * l'écart-type est pris autour de zéro (moyenne quadratique), pas de la moyenne : le signe du
 * score reste celui de la variation, une hausse ordinaire sur un an reste une hausse.
 *
 * - Variation : rendement logarithmique pour un prix ou un indice, écart en points pour un taux.
 * - Séries quotidiennes : la dernière séance comparée à la dernière séance au plus tard 7 jours,
 *   un mois ou un an avant ; référence : les mêmes variations sur les ~3 ans gardés en base.
 * - Séries mensuelles : seulement sur un mois et un an (référence : les dix dernières années).
 * - Exclues : taux directeur (`changements`, panneau « Banques centrales ») et séries
 *   hebdomadaires (CFTC, panneau « Positionnement »).
 * Sans zod : le front importe ce fichier par `@ecofi/shared/carte`.
 */
import { FAMILLES_SERIES, SERIES, type FamilleSerie, type Observation, type Serie } from './series.ts';

export type Horizon = '1j' | '1s' | '1m' | '1a';

export const HORIZONS: { id: Horizon; court: string; libelle: string }[] = [
  { id: '1j', court: '1 J', libelle: 'sur une séance' },
  { id: '1s', court: '1 S', libelle: 'sur une semaine' },
  { id: '1m', court: '1 M', libelle: 'sur un mois' },
  { id: '1a', court: '1 A', libelle: 'sur un an' },
];

/** Variations de référence au plus (fenêtre glissante). */
const REFERENCE_QUOTIDIENNE = 750;
const REFERENCE_MENSUELLE = 120;
const MINIMUM_QUOTIDIENNE = 30;
const MINIMUM_MENSUELLE = 24;
/** Au-delà, la couleur est pleine. */
export const ECHELLE_CARTE = 3;
/** Une série quotidienne en retard de plus de 7 jours sur la plus récente est marquée « figée ». */
const RETARD_MAX_JOURS = 7;

export interface Tuile {
  serie: Serie;
  de: Observation;
  a: Observation;
  /** Rendement logarithmique (prix, indice) ou écart (taux, points). */
  variation: number;
  /** Variation rapportée à l'écart-type (autour de zéro) des variations de même horizon ; null sans assez d'historique. */
  score: number | null;
  /** Série quotidienne dont la dernière séance est en retard de plus de 7 jours sur les autres. */
  figee: boolean;
}

export interface FamilleCarte {
  id: FamilleSerie;
  libelle: string;
  tuiles: Tuile[];
}

const relatif = (s: Pick<Serie, 'unite'>) => s.unite === 'devise' || s.unite === 'indice';

function variationEntre(s: Serie, de: number, a: number): number | null {
  if (!relatif(s)) return a - de;
  return de > 0 && a > 0 ? Math.log(a / de) : null;
}

export const horizonApplicable = (s: Pick<Serie, 'frequence'>, h: Horizon): boolean =>
  s.frequence === 'quotidienne' || (s.frequence === 'mensuelle' && (h === '1m' || h === '1a'));

/** Date (AAAA-MM-JJ) reculée de l'horizon ; le 31 mars moins un mois donne le 28 ou 29 février. */
function reculer(date: string, h: Exclude<Horizon, '1j'>): string {
  const [a, m, j] = date.split('-').map(Number) as [number, number, number];
  if (h === '1s') return new Date(Date.UTC(a, m - 1, j - 7)).toISOString().slice(0, 10);
  const mois = h === '1m' ? 1 : 12;
  const fin = new Date(Date.UTC(a, m - 1 - mois + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 - mois, Math.min(j, fin))).toISOString().slice(0, 10);
}

/** Mois (AAAA-MM) reculé de n mois. */
function moisAvant(periode: string, n: number): string {
  const [a, m] = periode.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(a, m - 1 - n, 1)).toISOString().slice(0, 7);
}

/**
 * Pour chaque observation (à partir de la deuxième), l'indice de l'observation de départ de
 * l'horizon, ou -1. Séries triées par période.
 */
function departs(s: Serie, triees: Observation[], h: Horizon): number[] {
  if (h === '1j') return triees.map((_, i) => i - 1);
  if (s.frequence === 'mensuelle') {
    const n = h === '1m' ? 1 : 12;
    const index = new Map(triees.map((o, i) => [o.periode, i]));
    return triees.map((o) => index.get(moisAvant(o.periode, n)) ?? -1);
  }
  // Quotidienne : dernière séance au plus tard à la date reculée (deux curseurs, tout est trié).
  const sortie: number[] = [];
  let k = -1;
  for (let i = 0; i < triees.length; i++) {
    const cible = reculer(triees[i]!.periode, h);
    while (k + 1 < i && triees[k + 1]!.periode <= cible) k++;
    sortie.push(k >= 0 && triees[k]!.periode <= cible ? k : -1);
  }
  return sortie;
}

/** Tuile d'une série à un horizon ; null si l'horizon ne s'applique pas ou si l'historique manque. */
export function lireTuile(s: Serie, obs: Observation[], h: Horizon): Omit<Tuile, 'figee'> | null {
  if (!horizonApplicable(s, h)) return null;
  const triees = [...obs].sort((x, y) => x.periode.localeCompare(y.periode));
  if (triees.length < 2) return null;
  const debuts = departs(s, triees, h);
  const fin = triees.length - 1;
  const iDe = debuts[fin]!;
  if (iDe < 0) return null;
  const de = triees[iDe]!;
  const a = triees[fin]!;
  const variation = variationEntre(s, de.valeur, a.valeur);
  if (variation === null) return null;

  const quotidienne = s.frequence === 'quotidienne';
  const premier = Math.max(1, fin - (quotidienne ? REFERENCE_QUOTIDIENNE : REFERENCE_MENSUELLE));
  const reference: number[] = [];
  for (let i = premier; i < fin; i++) {
    const j = debuts[i]!;
    if (j < 0) continue;
    const v = variationEntre(s, triees[j]!.valeur, triees[i]!.valeur);
    if (v !== null) reference.push(v);
  }
  const minimum = quotidienne ? MINIMUM_QUOTIDIENNE : MINIMUM_MENSUELLE;
  const ecart = reference.length >= minimum ? Math.sqrt(reference.reduce((x, v) => x + v * v, 0) / reference.length) : 0;
  return { serie: s, de, a, variation, score: ecart > 0 ? variation / ecart : null };
}

const jours = (de: string, a: string) => (Date.parse(a) - Date.parse(de)) / 86_400_000;

/** Les familles de la liste des chiffres, chacune avec ses tuiles à cet horizon ; familles vides omises. */
export function carteThermique(series: { id: string; observations: Observation[] }[], h: Horizon): FamilleCarte[] {
  const parId = new Map(series.map((x) => [x.id, x.observations]));
  const tuiles = SERIES.flatMap((s) => {
    const t = lireTuile(s, parId.get(s.id) ?? [], h);
    return t ? [t] : [];
  });
  const recente = tuiles
    .filter((t) => t.serie.frequence === 'quotidienne')
    .map((t) => t.a.periode)
    .sort()
    .at(-1);
  const completes: Tuile[] = tuiles.map((t) => ({
    ...t,
    figee: t.serie.frequence === 'quotidienne' && !!recente && jours(t.a.periode, recente) > RETARD_MAX_JOURS,
  }));
  return FAMILLES_SERIES.flatMap((f) => {
    const dans = completes.filter((t) => t.serie.famille === f.id);
    return dans.length ? [{ id: f.id, libelle: f.libelle, tuiles: dans }] : [];
  });
}

/** Intensité de la couleur, de 0 à 1 (score borné à ECHELLE_CARTE). */
export const intensite = (score: number | null): number => (score === null ? 0 : Math.min(Math.abs(score), ECHELLE_CARTE) / ECHELLE_CARTE);

/**
 * Écart d'une série sur la période choisie (barre d'état du terminal) : la même lecture que la
 * carte quand la période s'applique ; sinon, ce que la série a de plus proche. Mensuelle sur une
 * séance ou une semaine : l'écart avec le mois précédent. Taux directeur : la dernière décision,
 * ou le niveau d'un an plus tôt sur un an. `libelle` dit toujours ce qui est comparé.
 */
export function ecartSurPeriode(s: Serie, obs: Observation[], h: Horizon): { de: Observation; a: Observation; libelle: string } | null {
  const tuile = lireTuile(s, obs, h);
  if (tuile) return { de: tuile.de, a: tuile.a, libelle: HORIZONS.find((x) => x.id === h)!.libelle };
  const triees = [...obs].sort((x, y) => x.periode.localeCompare(y.periode));
  const a = triees.at(-1);
  if (!a) return null;
  if (h === '1a') {
    const anPasse = `${Number(a.periode.slice(0, 4)) - 1}${a.periode.slice(4)}`;
    const de = s.frequence === 'mensuelle' ? triees.find((o) => o.periode === anPasse) : triees.findLast((o) => o.periode <= anPasse);
    if (de) return { de, a, libelle: 'sur un an' };
  }
  const de = triees.at(-2);
  if (!de) return null;
  const libelle = s.frequence === 'mensuelle' ? 'sur un mois' : s.frequence === 'changements' ? 'à la dernière décision' : s.frequence === 'hebdomadaire' ? 'sur une semaine' : 'sur une séance';
  return { de, a, libelle };
}
