/**
 * Mouvements : chaque série de la liste des chiffres, classée par l'ampleur de sa dernière
 * variation rapportée à ses variations habituelles (en écarts-types), pas en pourcentage brut :
 * un VIX à +8 % est banal, un Bund à +15 pb sur une séance ne l'est pas.
 *
 * - Variation : rendement logarithmique pour un prix ou un indice, écart en points pour un taux.
 * - Référence : les 250 variations précédentes (une séance) ou les 60 précédentes (un mois),
 *   la dernière exclue ; au moins 30 (séances) ou 24 (mois), sinon la série n'est pas classée.
 * - Les séries « changements » (taux directeur) n'ont pas de variation habituelle : exclues
 *   (le panneau « Banques centrales » les suit).
 *
 * Chaque série a ses mots-clés pour retrouver dans le fil les articles du jour du mouvement
 * (« Pourquoi ça a bougé ») : français et anglais, les sources mêlant les deux.
 * Sans zod : le front importe ce fichier par `@ecofi/shared/mouvements`.
 */
import { formaterEcart, formaterValeur, libelleEcartPrecedent, libellePeriode, SERIES, type Observation, type Serie } from './series.ts';

export const REFERENCE_QUOTIDIENNE = 250;
export const REFERENCE_MENSUELLE = 60;
const MINIMUM_QUOTIDIENNE = 30;
const MINIMUM_MENSUELLE = 24;
/** Au-delà de ce score (en valeur absolue), le mouvement est hors norme. */
export const SEUIL_HORS_NORME = 2;
/** Hors norme, jugé sur le score arrondi au dixième, tel qu'il s'affiche (−1,96 s'affiche −2,0 σ). */
export const horsNorme = (m: Pick<Mouvement, 'score'>, seuil = SEUIL_HORS_NORME): boolean => Math.abs(Math.round(m.score * 10) / 10) >= seuil;

export interface Mouvement {
  serie: Serie;
  de: Observation;
  a: Observation;
  /** Rendement logarithmique (prix, indice) ou écart (taux, points). */
  variation: number;
  /** Variation rapportée à l'écart-type des variations de référence, centrée sur leur moyenne. */
  score: number;
  /** Nombre de variations de référence. */
  reference: number;
}

const relatif = (s: Pick<Serie, 'unite'>) => s.unite === 'devise' || s.unite === 'indice';

function variationEntre(s: Serie, de: number, a: number): number | null {
  if (!relatif(s)) return a - de;
  return de > 0 && a > 0 ? Math.log(a / de) : null;
}

/** Dernier mouvement d'une série et son score ; null si l'historique est trop court ou figé. */
export function lireMouvement(s: Serie, obs: Observation[]): Mouvement | null {
  if (s.frequence === 'changements') return null;
  const triees = [...obs].sort((x, y) => x.periode.localeCompare(y.periode));
  const quotidienne = s.frequence === 'quotidienne';
  const taille = quotidienne ? REFERENCE_QUOTIDIENNE : REFERENCE_MENSUELLE;
  const minimum = quotidienne ? MINIMUM_QUOTIDIENNE : MINIMUM_MENSUELLE;
  const fenetre = triees.slice(-(taille + 2));
  const variations: number[] = [];
  for (let i = 1; i < fenetre.length; i++) {
    const v = variationEntre(s, fenetre[i - 1]!.valeur, fenetre[i]!.valeur);
    if (v !== null) variations.push(v);
  }
  const derniere = variations.pop();
  const a = fenetre.at(-1);
  const de = fenetre.at(-2);
  if (derniere === undefined || !a || !de || variations.length < minimum) return null;
  const moyenne = variations.reduce((x, y) => x + y, 0) / variations.length;
  const variance = variations.reduce((x, v) => x + (v - moyenne) ** 2, 0) / (variations.length - 1);
  const ecartType = Math.sqrt(variance);
  if (!(ecartType > 0)) return null;
  return { serie: s, de, a, variation: derniere, score: (derniere - moyenne) / ecartType, reference: variations.length };
}

/** Écart de jours entre deux dates AAAA-MM-JJ. */
const jours = (de: string, a: string) => (Date.parse(a) - Date.parse(de)) / 86_400_000;

/**
 * Toutes les séries de la liste des chiffres, de la plus forte à la plus faible ampleur. Une série
 * quotidienne dont la dernière séance a plus de sept jours de retard sur la plus récente de toutes
 * (cotation arrêtée, relevé en panne) est écartée : son mouvement n'est plus d'actualité.
 */
export function classerMouvements(series: { id: string; observations: Observation[] }[]): Mouvement[] {
  const lus = series.flatMap(({ id, observations }) => {
    const s = SERIES.find((x) => x.id === id);
    const m = s ? lireMouvement(s, observations) : null;
    return m ? [m] : [];
  });
  const recente = lus
    .filter((m) => m.serie.frequence === 'quotidienne')
    .map((m) => m.a.periode)
    .sort()
    .at(-1);
  return lus
    .filter((m) => m.serie.frequence !== 'quotidienne' || !recente || jours(m.a.periode, recente) <= 7)
    .sort((x, y) => Math.abs(y.score) - Math.abs(x.score));
}

/** « 2,8 σ » (signe compris : « −2,8 σ »). */
export const formaterScore = (score: number): string =>
  `${score < 0 ? '−' : score > 0 ? '+' : ''}${Math.abs(score).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} σ`;

/** Lignes pour le briefing : les mouvements hors norme seulement ; vide s'il n'y en a pas. */
export function blocMouvements(mouvements: Mouvement[], seuil = SEUIL_HORS_NORME): string {
  const forts = mouvements.filter((m) => horsNorme(m, seuil));
  if (forts.length === 0) return '';
  return [
    `- Mouvements hors norme (au moins ${seuil} écarts-types de leurs variations habituelles) :`,
    ...forts.map(
      (m) =>
        `  - ${m.serie.libelle} : ${formaterEcart(m.serie, m.de.valeur, m.a.valeur)} ${libelleEcartPrecedent(m.serie)} (${libellePeriode(m.a.periode)}), à ${formaterValeur(m.serie, m.a.valeur)} ; ${formaterScore(m.score)}`,
    ),
  ].join('\n');
}

/**
 * Mots-clés de chaque série pour la recherche dans le fil (au moins un mot doit apparaître).
 * Pas de mot trop vague (« taux », « inflation » seuls ramèneraient la moitié du fil un jour de
 * publication) : on préfère manquer un article qu'en noyer dix.
 */
export const MOTS_SERIES: Record<string, string[]> = {
  sp500: ['S&P 500', 'Wall Street', 'actions américaines', 'US stocks'],
  nasdaq: ['Nasdaq', 'valeurs technologiques', 'tech stocks'],
  'dow-jones': ['Dow Jones', 'Wall Street'],
  nikkei: ['Nikkei', 'Bourse de Tokyo', 'Japanese stocks'],
  vix: ['VIX', 'volatilité', 'volatility'],
  'actions-france': ['CAC 40', 'Bourse de Paris', 'Paris Bourse'],
  'actions-allemagne': ['DAX', 'Bourse de Francfort', 'German stocks'],
  'actions-zone-euro': ['Euro Stoxx', 'Stoxx 600', 'actions européennes', 'European stocks', 'European shares'],
  'actions-italie': ['FTSE MIB', 'Bourse de Milan', 'Piazza Affari'],
  'actions-royaume-uni': ['FTSE 100', 'Bourse de Londres', 'London stocks'],
  'ofr-stress': ['stress financier', 'financial stress', 'liquidité', 'liquidity'],
  sofr: ['SOFR', 'repo', 'marché monétaire', 'money market'],
  iorb: ['IORB', 'réserves bancaires', 'bank reserves', 'repo'],
  bitcoin: ['bitcoin', 'crypto', 'cryptomonnaie', 'cryptocurrency'],
  ether: ['ether', 'ethereum', 'crypto'],
  brent: ['Brent', 'pétrole', 'oil', 'OPEP', 'OPEC'],
  wti: ['WTI', 'pétrole', 'oil', 'brut', 'crude'],
  'gaz-henry-hub': ['Henry Hub', 'gaz naturel', 'natural gas', 'GNL', 'LNG'],
  ipch: ['inflation en zone euro', 'eurozone inflation', 'euro area inflation', 'IPCH', 'HICP'],
  'ipch-sous-jacente': ['inflation sous-jacente', 'core inflation', 'IPCH', 'HICP'],
  'ipch-services': ['inflation des services', 'services inflation', 'IPCH', 'HICP'],
  'ipch-energie': ['prix de l’énergie', 'energy prices', 'IPCH', 'HICP'],
  m3: ['M3', 'masse monétaire', 'money supply'],
  'credit-entreprises': ['crédit aux entreprises', 'corporate lending', 'prêts aux entreprises'],
  'credit-menages': ['crédit aux ménages', 'household lending', 'crédit immobilier'],
  'cout-credit-entreprises': ['coût du crédit', 'taux des prêts', 'lending rates'],
  'cout-credit-immobilier': ['crédit immobilier', 'taux immobiliers', 'mortgage rates'],
  'taux-10-france': ['OAT', 'dette française', 'French bonds', 'spread français', 'écart OAT-Bund'],
  'taux-10-allemagne': ['Bund', 'German bonds', 'taux allemand'],
  'taux-10-italie': ['BTP', 'Italian bonds', 'spread italien'],
  'taux-10-usa': ['Treasuries', 'Treasury', 'T-note', 'bond yields', 'taux américains'],
  'taux-2-usa': ['Treasuries', 'Treasury', 'two-year', 'taux américains'],
  'eur-usd': ['euro-dollar', 'EUR/USD', 'billet vert', 'dollar faible', 'weak dollar', 'strong dollar', 'dollar index'],
  'eur-gbp': ['livre sterling', 'sterling', 'EUR/GBP', 'BoE'],
  'eur-chf': ['franc suisse', 'Swiss franc', 'BNS', 'SNB'],
  'eur-jpy': ['yen faible', 'weak yen', 'yen fort', 'strong yen', 'intervention sur le yen', 'BoJ', 'Banque du Japon'],
  'eur-cny': ['renminbi', 'PBoC', 'taux de change du yuan', 'yuan exchange rate', 'offshore yuan', 'onshore yuan', 'dévaluation du yuan'],
  chomage: ['chômage en zone euro', 'eurozone unemployment', 'euro area unemployment', 'taux de chômage'],
};

/**
 * Fenêtre de recherche des articles d'un mouvement : la veille de la période et les deux jours
 * suivants (une clôture américaine est commentée le lendemain en Europe). Pour une série mensuelle
 * (AAAA-MM) :
 * - une moyenne mensuelle de marché (change, taux à 10 ans, actions de l'OCDE) bouge pendant le mois : le
 *   mois lui-même ;
 * - une statistique, du 25 du mois à la fin du mois suivant : la BCE publie l'estimation rapide de
 *   l'inflation en fin de mois ou au début du suivant, M3 et le crédit environ quatre semaines après.
 * `jusque` est exclu.
 */
export function fenetreArticles(s: Pick<Serie, 'famille'>, periode: string): { depuis: string; jusque: string } {
  const decale = (date: string, n: number) => new Date(Date.parse(date) + n * 86_400_000).toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}$/.test(periode)) {
    const [a, m] = periode.split('-').map(Number) as [number, number];
    const mois = (n: number) => `${a + Math.floor((m - 1 + n) / 12)}-${String(((m - 1 + n) % 12) + 1).padStart(2, '0')}`;
    if (s.famille === 'change' || s.famille === 'taux-longs' || s.famille === 'actions-europe') return { depuis: `${periode}-01`, jusque: `${mois(1)}-01` };
    return { depuis: `${periode}-25`, jusque: `${mois(2)}-01` };
  }
  return { depuis: decale(periode, -1), jusque: decale(periode, 3) };
}
