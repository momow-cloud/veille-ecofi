/**
 * Positionnement des spéculateurs sur les marchés à terme américains, d'après la CFTC (rapport
 * « Commitments of Traders », version Legacy, futures seuls ; API publique Socrata, sans clé,
 * jeu `6dca-aqww`). Positions arrêtées le mardi, publiées le vendredi suivant.
 *
 * Mesure suivie : la position nette des « non-commerciaux » (achats − ventes, en contrats), la
 * définition classique des spéculateurs (fonds, CTA, gérants). Pour la lire :
 * - la variation sur une semaine ;
 * - l'**indice sur trois ans** (0 à 100) : où se situe la position nette entre le plus bas et le
 *   plus haut des 156 dernières semaines. Sous 10 ou au-dessus de 90, le positionnement est à un
 *   extrême, ce qui est un signal faible (pas une prévision : un extrême peut durer).
 *
 * Chaque marché est une série ordinaire (`source: 'cftc'`, hebdomadaire), gardée dans la même
 * table que les autres mais hors de la liste des chiffres. Un seul appel rapporte tous les marchés.
 * Sans zod : le front importe ce fichier par `@ecofi/shared/cftc`.
 *
 * Codes de contrat vérifiés par appel réel le 26/11/2026 (rapport du 17/11/2026). `robots.txt`
 * de l'API : `/resource/` permis, un délai d'une seconde entre requêtes (on n'en fait qu'une).
 */
import { libellePeriode, type Observation, type Serie } from './series.ts';

export type GroupeCftc = 'devises' | 'taux' | 'actions' | 'matieres' | 'crypto';

export const GROUPES_CFTC: { id: GroupeCftc; libelle: string }[] = [
  { id: 'devises', libelle: 'Devises (contre dollar)' },
  { id: 'taux', libelle: 'Treasuries' },
  { id: 'actions', libelle: 'Actions et volatilité' },
  { id: 'matieres', libelle: 'Matières premières' },
  { id: 'crypto', libelle: 'Crypto-actifs' },
];

export interface MarcheCftc {
  /** Code de contrat de la CFTC (`cftc_contract_market_code`). */
  code: string;
  /** Identifiant court, pour la série (`cftc-euro`). */
  id: string;
  nom: string;
  groupe: GroupeCftc;
  /** Bourse et contrat, tel que la CFTC le nomme. */
  contrat: string;
}

const m = (code: string, id: string, nom: string, groupe: GroupeCftc, contrat: string): MarcheCftc => ({ code, id, nom, groupe, contrat });

export const MARCHES_CFTC: MarcheCftc[] = [
  m('099741', 'euro', 'Euro', 'devises', 'Euro FX, CME'),
  m('097741', 'yen', 'Yen', 'devises', 'Japanese Yen, CME'),
  m('096742', 'livre', 'Livre sterling', 'devises', 'British Pound, CME'),
  m('092741', 'franc-suisse', 'Franc suisse', 'devises', 'Swiss Franc, CME'),
  m('090741', 'dollar-canadien', 'Dollar canadien', 'devises', 'Canadian Dollar, CME'),
  m('232741', 'dollar-australien', 'Dollar australien', 'devises', 'Australian Dollar, CME'),
  m('042601', 'ust-2a', 'Treasuries à 2 ans', 'taux', 'UST 2Y Note, CBOT'),
  m('043602', 'ust-10a', 'Treasuries à 10 ans', 'taux', 'UST 10Y Note, CBOT'),
  m('020601', 'ust-30a', 'Treasuries à 30 ans', 'taux', 'UST Bond, CBOT'),
  m('13874A', 'sp500', 'S&P 500', 'actions', 'E-mini S&P 500, CME'),
  m('209742', 'nasdaq', 'Nasdaq 100', 'actions', 'Nasdaq Mini, CME'),
  m('124603', 'dow', 'Dow Jones', 'actions', 'DJIA x $5, CBOT'),
  m('1170E1', 'vix', 'VIX', 'actions', 'VIX Futures, Cboe'),
  m('067651', 'wti', 'Pétrole WTI', 'matieres', 'WTI-Physical, NYMEX'),
  m('06765T', 'brent', 'Pétrole Brent', 'matieres', 'Brent Last Day, NYMEX'),
  m('023651', 'gaz', 'Gaz naturel', 'matieres', 'Nat Gas, NYMEX'),
  m('088691', 'or', 'Or', 'matieres', 'Gold, COMEX'),
  m('084691', 'argent', 'Argent', 'matieres', 'Silver, COMEX'),
  m('085692', 'cuivre', 'Cuivre', 'matieres', 'Copper #1, COMEX'),
  m('133741', 'bitcoin', 'Bitcoin', 'crypto', 'Bitcoin, CME'),
  m('146021', 'ether', 'Ether', 'crypto', 'Ether Cash Settled, CME'),
];

export const idSerieCftc = (id: string): string => `cftc-${id}`;

/** Les positions nettes comme séries (pour la collecte et la base). */
export const SERIES_CFTC: Serie[] = MARCHES_CFTC.map((x) => ({
  id: idSerieCftc(x.id),
  court: x.nom,
  libelle: `Position nette des spéculateurs, ${x.nom}`,
  detail: `${x.contrat}, en contrats`,
  source: 'cftc',
  cle: x.code,
  frequence: 'hebdomadaire',
  unite: 'indice',
  decimales: 0,
  famille: 'cftc',
}));

/** Fenêtre de l'indice : trois ans de rapports. */
export const SEMAINES_INDICE = 156;
/** Au moins un an de rapports pour calculer l'indice. */
const SEMAINES_MINIMUM = 52;
/** Sous ce seuil ou au-dessus de 100 moins ce seuil, le positionnement est à un extrême. */
export const SEUIL_EXTREME = 10;
/** Relevé historique : dix ans de rapports (520 semaines, la base en garde 600). */
export const ANNEES_HISTORIQUE_CFTC = 10;

/** Tous les marchés d'un coup, depuis `depuis` (AAAA-MM-JJ) : date, code, achats et ventes. */
export function urlCftc(depuis: string): string {
  const codes = MARCHES_CFTC.map((x) => `'${x.code}'`).join(',');
  const params = new URLSearchParams({
    $select: 'report_date_as_yyyy_mm_dd,cftc_contract_market_code,noncomm_positions_long_all,noncomm_positions_short_all',
    $where: `cftc_contract_market_code in(${codes}) AND report_date_as_yyyy_mm_dd >= '${depuis}T00:00:00'`,
    $order: 'report_date_as_yyyy_mm_dd',
    $limit: '50000',
  });
  return `https://publicreporting.cftc.gov/resource/6dca-aqww.json?${params}`;
}

/** Lit la réponse JSON de la CFTC : positions nettes par code de contrat, triées par date. */
export function lireJsonCftc(donnees: unknown): Map<string, Observation[]> {
  if (!Array.isArray(donnees)) throw new Error('réponse de la CFTC qui n’est pas une liste');
  const parCode = new Map<string, Map<string, number>>();
  for (const ligne of donnees as Record<string, unknown>[]) {
    const code = String(ligne.cftc_contract_market_code ?? '').trim();
    const periode = String(ligne.report_date_as_yyyy_mm_dd ?? '').slice(0, 10);
    const achats = Number(ligne.noncomm_positions_long_all);
    const ventes = Number(ligne.noncomm_positions_short_all);
    if (!code || !/^\d{4}-\d{2}-\d{2}$/.test(periode) || !Number.isFinite(achats) || !Number.isFinite(ventes)) continue;
    const dates = parCode.get(code) ?? new Map<string, number>();
    dates.set(periode, achats - ventes);
    parCode.set(code, dates);
  }
  const sortie = new Map<string, Observation[]>();
  for (const [code, dates] of parCode)
    sortie.set(
      code,
      [...dates].map(([periode, valeur]) => ({ periode, valeur })).sort((a, b) => a.periode.localeCompare(b.periode)),
    );
  return sortie;
}

export interface LecturePosition {
  marche: MarcheCftc;
  /** Date des positions (un mardi). */
  date: string;
  /** Position nette, en contrats (positive : acheteurs nets). */
  net: number;
  /** Variation sur une semaine, en contrats (null sans rapport précédent). */
  variation: number | null;
  /** Indice sur trois ans, 0 à 100 (null avec moins d'un an de rapports). */
  indice: number | null;
  /** Rapports pris en compte dans l'indice. */
  semaines: number;
}

export function lirePosition(marche: MarcheCftc, obs: Observation[]): LecturePosition | null {
  const triees = [...obs].sort((a, b) => a.periode.localeCompare(b.periode));
  const derniere = triees.at(-1);
  if (!derniere) return null;
  const fenetre = triees.slice(-SEMAINES_INDICE).map((o) => o.valeur);
  const bas = Math.min(...fenetre);
  const haut = Math.max(...fenetre);
  const indice = fenetre.length < SEMAINES_MINIMUM ? null : haut === bas ? 50 : Math.round(((derniere.valeur - bas) / (haut - bas)) * 100);
  const precedente = triees.at(-2);
  return { marche, date: derniere.periode, net: derniere.valeur, variation: precedente ? derniere.valeur - precedente.valeur : null, indice, semaines: fenetre.length };
}

export const estExtreme = (l: Pick<LecturePosition, 'indice'>): boolean => l.indice != null && (l.indice <= SEUIL_EXTREME || l.indice >= 100 - SEUIL_EXTREME);

/** « +142 710 », « −142 710 », en contrats. */
export const formaterContrats = (x: number): string => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('fr-FR')}`;

/** Lignes pour le briefing : la date du rapport, puis les seuls marchés à un extrême sur trois ans. */
export function blocPositions(lectures: LecturePosition[]): string {
  const date = lectures.map((l) => l.date).sort().at(-1);
  if (!date) return '';
  const extremes = lectures.filter(estExtreme);
  const tete = `- Positionnement des spéculateurs (CFTC, non-commerciaux, positions du ${libellePeriode(date)})`;
  if (extremes.length === 0) return `${tete} : aucun marché à un extrême sur trois ans`;
  return [
    `${tete}, marchés à un extrême sur trois ans (indice 0 = position nette la plus vendeuse, 100 = la plus acheteuse) :`,
    ...extremes.map(
      (l) =>
        `  - ${l.marche.nom} : ${formaterContrats(l.net)} contrats nets${l.variation != null ? ` (${formaterContrats(l.variation)} sur la semaine)` : ''}, indice ${l.indice}/100`,
    ),
  ].join('\n');
}
