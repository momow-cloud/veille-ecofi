/**
 * Courbes des taux (la fonction GC d'un terminal) : rendement par maturité, aujourd'hui et à des
 * dates de comparaison. Deux courbes, de sources déjà suivies :
 * - États-Unis : rendements des Treasuries à maturité constante (FRED, DGS1MO … DGS30) ;
 * - zone euro : courbe des emprunts d'État notés AAA, taux au comptant (BCE, jeu `YC`).
 * Les points de la courbe sont des séries comme les autres (même collecte, même table), mais ne
 * s'affichent pas dans la liste des chiffres : le 2 et le 10 ans américains y sont déjà.
 * Sans zod : le front importe ce fichier par `@ecofi/shared/courbes`.
 *
 * Clés vérifiées par appel réel le 25/11/2026 (relevé du 24/11 pour chaque maturité).
 */
import { SERIES_BANQUES } from './banques.ts';
import { SERIES_CFTC } from './cftc.ts';
import { SERIES, type Observation, type Serie } from './series.ts';

const fred = (id: string, cle: string, court: string, libelle: string): Serie => ({
  id,
  court,
  libelle,
  detail: 'Treasuries, maturité constante, rendement quotidien',
  source: 'fred',
  cle,
  frequence: 'quotidienne',
  unite: '%',
  decimales: 2,
  famille: 'courbe',
});

const bce = (maturite: string, court: string, libelle: string): Serie => ({
  id: `yc-euro-${maturite.toLowerCase()}`,
  court,
  libelle,
  detail: 'Zone euro, emprunts d’État notés AAA, taux au comptant',
  source: 'bce',
  cle: `YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_${maturite}`,
  frequence: 'quotidienne',
  unite: '%',
  decimales: 2,
  famille: 'courbe',
});

/** Séries propres aux courbes (le 2 et le 10 ans américains sont dans SERIES). */
export const SERIES_COURBES: Serie[] = [
  fred('ust-1m', 'DGS1MO', 'UST 1m', 'Treasuries à 1 mois'),
  fred('ust-3m', 'DGS3MO', 'UST 3m', 'Treasuries à 3 mois'),
  fred('ust-6m', 'DGS6MO', 'UST 6m', 'Treasuries à 6 mois'),
  fred('ust-1a', 'DGS1', 'UST 1a', 'Treasuries à 1 an'),
  fred('ust-3a', 'DGS3', 'UST 3a', 'Treasuries à 3 ans'),
  fred('ust-5a', 'DGS5', 'UST 5a', 'Treasuries à 5 ans'),
  fred('ust-7a', 'DGS7', 'UST 7a', 'Treasuries à 7 ans'),
  fred('ust-20a', 'DGS20', 'UST 20a', 'Treasuries à 20 ans'),
  fred('ust-30a', 'DGS30', 'UST 30a', 'Treasuries à 30 ans'),
  bce('3M', '€ 3m', 'AAA zone euro à 3 mois'),
  bce('6M', '€ 6m', 'AAA zone euro à 6 mois'),
  bce('1Y', '€ 1a', 'AAA zone euro à 1 an'),
  bce('2Y', '€ 2a', 'AAA zone euro à 2 ans'),
  bce('3Y', '€ 3a', 'AAA zone euro à 3 ans'),
  bce('5Y', '€ 5a', 'AAA zone euro à 5 ans'),
  bce('7Y', '€ 7a', 'AAA zone euro à 7 ans'),
  bce('10Y', '€ 10a', 'AAA zone euro à 10 ans'),
  bce('20Y', '€ 20a', 'AAA zone euro à 20 ans'),
  bce('30Y', '€ 30a', 'AAA zone euro à 30 ans'),
];

/**
 * Tout ce que la collecte relève et que la base garde : les chiffres, les points des courbes et
 * les taux directeurs (relevés d'un seul appel à la BRI, à la fin).
 */
export const TOUTES_LES_SERIES: Serie[] = [...SERIES, ...SERIES_COURBES, ...SERIES_BANQUES, ...SERIES_CFTC];
export const serieOuPointParId = (id: string): Serie | undefined => TOUTES_LES_SERIES.find((s) => s.id === id);

export interface PointCourbe {
  /** Maturité en mois (l'axe du graphique est logarithmique). */
  mois: number;
  /** « 3m », « 10a ». */
  libelle: string;
  serieId: string;
}

export interface DefinitionCourbe {
  id: 'usa' | 'euro';
  libelle: string;
  detail: string;
  source: string;
  lien: string;
  points: PointCourbe[];
}

const p = (mois: number, libelle: string, serieId: string): PointCourbe => ({ mois, libelle, serieId });

export const COURBES: DefinitionCourbe[] = [
  {
    id: 'usa',
    libelle: 'États-Unis',
    detail: 'Treasuries, rendements à maturité constante',
    source: 'FRED (Fed de Saint-Louis), d’après le Trésor américain',
    lien: 'https://fred.stlouisfed.org/categories/115',
    points: [
      p(1, '1m', 'ust-1m'),
      p(3, '3m', 'ust-3m'),
      p(6, '6m', 'ust-6m'),
      p(12, '1a', 'ust-1a'),
      p(24, '2a', 'taux-2-usa'),
      p(36, '3a', 'ust-3a'),
      p(60, '5a', 'ust-5a'),
      p(84, '7a', 'ust-7a'),
      p(120, '10a', 'taux-10-usa'),
      p(240, '20a', 'ust-20a'),
      p(360, '30a', 'ust-30a'),
    ],
  },
  {
    id: 'euro',
    libelle: 'Zone euro',
    detail: 'Emprunts d’État notés AAA, taux au comptant',
    source: 'Portail de données de la BCE',
    lien: 'https://data.ecb.europa.eu/data/datasets/YC',
    points: [
      p(3, '3m', 'yc-euro-3m'),
      p(6, '6m', 'yc-euro-6m'),
      p(12, '1a', 'yc-euro-1y'),
      p(24, '2a', 'yc-euro-2y'),
      p(36, '3a', 'yc-euro-3y'),
      p(60, '5a', 'yc-euro-5y'),
      p(84, '7a', 'yc-euro-7y'),
      p(120, '10a', 'yc-euro-10y'),
      p(240, '20a', 'yc-euro-20y'),
      p(360, '30a', 'yc-euro-30y'),
    ],
  },
];

/** Identifiants de toutes les séries qui servent aux courbes. */
export const IDS_SERIES_COURBES = [...new Set(COURBES.flatMap((c) => c.points.map((x) => x.serieId)))];

/** Dates de comparaison, de la plus récente à la plus ancienne. */
export const COMPARAISONS = [
  { id: 'derniere', libelle: 'Dernière séance', jours: 0 },
  { id: 'semaine', libelle: 'Il y a une semaine', jours: 7 },
  { id: 'mois', libelle: 'Il y a un mois', jours: 30 },
  { id: 'an', libelle: 'Il y a un an', jours: 365 },
] as const;
export type IdComparaison = (typeof COMPARAISONS)[number]['id'];

export interface PointLu {
  mois: number;
  libelle: string;
  /** Rendement en %, ou null si la série n'a pas de valeur à cette date (ou dans les 10 jours d'avant). */
  valeur: number | null;
  /** Séance de la valeur retenue. */
  periode: string | null;
}

export interface CourbeDatee {
  id: IdComparaison;
  libelle: string;
  /** Date visée (AAAA-MM-JJ). */
  date: string;
  points: PointLu[];
}

export interface CourbeLue {
  id: DefinitionCourbe['id'];
  libelle: string;
  detail: string;
  source: string;
  lien: string;
  courbes: CourbeDatee[];
  /** Pentes en points de base (10 ans − 2 ans, 10 ans − 3 mois), à chaque date. */
  pentes: { id: string; libelle: string; valeurs: Partial<Record<IdComparaison, number | null>> }[];
}

const JOUR_MS = 86_400_000;
/** Au-delà, une valeur est trop vieille pour représenter la date (jours fériés compris). */
const TOLERANCE_JOURS = 10;

const decaler = (date: string, jours: number): string => new Date(Date.parse(`${date}T00:00:00Z`) - jours * JOUR_MS).toISOString().slice(0, 10);

/** Dernière observation au plus tard à `date`, et pas plus de dix jours avant. */
export function valeurAuPlusTard(obs: Observation[], date: string): Observation | undefined {
  const o = obs.findLast((x) => x.periode <= date);
  return o && o.periode >= decaler(date, TOLERANCE_JOURS) ? o : undefined;
}

/**
 * Courbe à chaque date de comparaison. La date de référence est la séance la plus récente
 * connue de la courbe ; les autres en sont décalées. `observations` : par identifiant de série,
 * triées par période.
 */
export function lireCourbe(def: DefinitionCourbe, observations: Map<string, Observation[]>): CourbeLue | null {
  const dernieres = def.points.map((x) => observations.get(x.serieId)?.at(-1)?.periode).filter((d): d is string => !!d);
  if (dernieres.length === 0) return null;
  const reference = dernieres.sort().at(-1)!;
  const courbes: CourbeDatee[] = COMPARAISONS.map((c) => {
    const date = decaler(reference, c.jours);
    return {
      id: c.id,
      libelle: c.libelle,
      date,
      points: def.points.map((x) => {
        const o = valeurAuPlusTard(observations.get(x.serieId) ?? [], date);
        return { mois: x.mois, libelle: x.libelle, valeur: o?.valeur ?? null, periode: o?.periode ?? null };
      }),
    };
  });
  const ecart = (c: CourbeDatee, long: number, court: number): number | null => {
    const a = c.points.find((x) => x.mois === long)?.valeur;
    const b = c.points.find((x) => x.mois === court)?.valeur;
    return a == null || b == null ? null : Math.round((a - b) * 100);
  };
  const pente = (id: string, libelle: string, long: number, court: number) => ({
    id,
    libelle,
    valeurs: Object.fromEntries(courbes.map((c) => [c.id, ecart(c, long, court)])) as Partial<Record<IdComparaison, number | null>>,
  });
  return {
    id: def.id,
    libelle: def.libelle,
    detail: def.detail,
    source: def.source,
    lien: def.lien,
    courbes,
    pentes: [pente('10a-2a', '10 ans − 2 ans', 120, 24), pente('10a-3m', '10 ans − 3 mois', 120, 3)],
  };
}

/** Écart en points de base, signé (« +12 pb », « −3 pb », « = »). */
export function formaterPb(pb: number): string {
  if (pb === 0) return '=';
  return `${pb > 0 ? '+' : '−'}${Math.abs(pb).toLocaleString('fr-FR')} pb`;
}

/** Pente en points de base, avec son signe (« −35 pb » = courbe inversée). */
export const formaterPente = (pb: number): string => `${pb > 0 ? '+' : pb < 0 ? '−' : ''}${Math.abs(pb).toLocaleString('fr-FR')} pb`;

/** Lignes pour le briefing : la pente de chaque courbe, aujourd'hui et un an plus tôt. */
export function blocCourbes(courbes: CourbeLue[]): string {
  return courbes
    .flatMap((c) =>
      c.pentes.map((p) => {
        const auj = p.valeurs.derniere;
        const an = p.valeurs.an;
        if (auj == null) return [];
        return [`- Courbe ${c.libelle} (${c.detail}), pente ${p.libelle} : ${formaterPente(auj)}${an != null ? ` ; un an plus tôt ${formaterPente(an)}` : ''}`];
      }).flat(),
    )
    .join('\n');
}
