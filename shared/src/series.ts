/**
 * Séries de la BCE (portail de données, sans clé) : quelques indicateurs de la zone euro,
 * relevés par le collecteur et gardés dans D1. Pas de cours ni de données de marché en temps
 * réel : des statistiques mensuelles, le taux directeur, et pour le change et les taux souverains
 * des **moyennes mensuelles** officielles (taux de référence de la BCE, taux longs « de
 * convergence »). Sans zod : le front importe ce fichier par `@ecofi/shared/series`.
 *
 * Clés vérifiées par appel réel le 22/11/2026 (change, taux longs, chômage : le 23/11/2026).
 * L'IPCH a changé de flux en 2026 (`ICP` figé en décembre 2025, `HICP` ensuite, fournisseur `4D0`).
 * Le taux de change effectif de l'euro n'a répondu sous aucune clé essayée (E5, E7, E8, E42, H37,
 * H42) : pas repris.
 */

export type FrequenceSerie = 'mensuelle' | 'changements';

/** Familles, pour regrouper les séries à l'écran (dans l'ordre d'affichage). */
export const FAMILLES_SERIES = [
  { id: 'prix-taux', libelle: 'Prix et taux directeur' },
  { id: 'monnaie-credit', libelle: 'Monnaie et crédit' },
  { id: 'taux-longs', libelle: 'Taux souverains à 10 ans' },
  { id: 'change', libelle: 'Change de l’euro' },
  { id: 'activite', libelle: 'Activité' },
] as const;
export type FamilleSerie = (typeof FAMILLES_SERIES)[number]['id'];

export interface Serie {
  id: string;
  libelle: string;
  /** Quelques lettres, pour la barre d'état du terminal. */
  court: string;
  /** Précision affichée sous le libellé. */
  detail: string;
  /** `FLUX/CLE` de l'API SDMX de la BCE. */
  cle: string;
  /**
   * `mensuelle` : une valeur par mois. `changements` : série quotidienne qui ne bouge qu'aux
   * décisions (taux directeur), réduite à ses dates de changement.
   */
  frequence: FrequenceSerie;
  /** `devise` : unités de devise pour un euro (le symbole est dans `symbole`). */
  unite: '%' | 'pt' | 'devise';
  symbole?: string;
  decimales: number;
  famille: FamilleSerie;
}

export const SERIES: Serie[] = [
  { id: 'bce-depot', court: 'Dépôt', libelle: 'Taux de la facilité de dépôt', detail: 'BCE, taux directeur', cle: 'FM/D.U2.EUR.4F.KR.DFR.LEV', frequence: 'changements', unite: '%', decimales: 2, famille: 'prix-taux' },
  { id: 'ipch', court: 'IPCH', libelle: 'Inflation (IPCH)', detail: 'Zone euro, sur un an', cle: 'HICP/M.U2.N.000000.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-sous-jacente', court: 'Sous-j.', libelle: 'Inflation sous-jacente', detail: 'Hors énergie et alimentation, sur un an', cle: 'HICP/M.U2.N.XEF000.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-services', court: 'Serv.', libelle: 'Inflation des services', detail: 'Zone euro, sur un an', cle: 'HICP/M.U2.N.SERV00.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-energie', court: 'Énerg.', libelle: 'Inflation de l’énergie', detail: 'Zone euro, sur un an', cle: 'HICP/M.U2.N.NRGY00.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'm3', court: 'M3', libelle: 'Masse monétaire M3', detail: 'Croissance sur un an', cle: 'BSI/M.U2.Y.V.M30.X.I.U2.2300.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'credit-entreprises', court: 'Cr. ent.', libelle: 'Crédit aux entreprises', detail: 'Encours ajusté, croissance sur un an', cle: 'BSI/M.U2.Y.U.A20T.A.I.U2.2240.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'credit-menages', court: 'Cr. mén.', libelle: 'Crédit aux ménages', detail: 'Encours ajusté, croissance sur un an', cle: 'BSI/M.U2.Y.U.A20T.A.I.U2.2250.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'cout-credit-entreprises', court: 'Tx ent.', libelle: 'Coût du crédit aux entreprises', detail: 'Nouveaux prêts, taux composite', cle: 'MIR/M.U2.B.A2I.AM.R.A.2240.EUR.N', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'monnaie-credit' },
  { id: 'cout-credit-immobilier', court: 'Tx immo.', libelle: 'Coût du crédit immobilier', detail: 'Nouveaux prêts aux ménages, taux composite', cle: 'MIR/M.U2.B.A2C.AM.R.A.2250.EUR.N', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'monnaie-credit' },
  { id: 'taux-10-france', court: 'OAT 10a', libelle: 'Taux à 10 ans de la France', detail: 'Moyenne mensuelle, taux de convergence', cle: 'IRS/M.FR.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-10-allemagne', court: 'Bund 10a', libelle: 'Taux à 10 ans de l’Allemagne', detail: 'Moyenne mensuelle, taux de convergence', cle: 'IRS/M.DE.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-10-italie', court: 'BTP 10a', libelle: 'Taux à 10 ans de l’Italie', detail: 'Moyenne mensuelle, taux de convergence', cle: 'IRS/M.IT.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'eur-usd', court: 'EUR/USD', libelle: 'Euro en dollars', detail: 'Moyenne mensuelle du taux de référence de la BCE', cle: 'EXR/M.USD.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '$', decimales: 4, famille: 'change' },
  { id: 'eur-gbp', court: 'EUR/GBP', libelle: 'Euro en livres sterling', detail: 'Moyenne mensuelle du taux de référence de la BCE', cle: 'EXR/M.GBP.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '£', decimales: 4, famille: 'change' },
  { id: 'eur-chf', court: 'EUR/CHF', libelle: 'Euro en francs suisses', detail: 'Moyenne mensuelle du taux de référence de la BCE', cle: 'EXR/M.CHF.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: 'CHF', decimales: 4, famille: 'change' },
  { id: 'eur-jpy', court: 'EUR/JPY', libelle: 'Euro en yens', detail: 'Moyenne mensuelle du taux de référence de la BCE', cle: 'EXR/M.JPY.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '¥', decimales: 2, famille: 'change' },
  { id: 'eur-cny', court: 'EUR/CNY', libelle: 'Euro en yuans', detail: 'Moyenne mensuelle du taux de référence de la BCE', cle: 'EXR/M.CNY.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: 'CNY', decimales: 4, famille: 'change' },
  { id: 'chomage', court: 'Chôm.', libelle: 'Taux de chômage', detail: 'Zone euro, corrigé des variations saisonnières', cle: 'LFSI/M.I9.S.UNEHRT.TOTAL0.15_74.T', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'activite' },
];

export const serieParId = (id: string): Serie | undefined => SERIES.find((s) => s.id === id);

/** Page publique d'une série sur le portail de la BCE. */
export const lienSerie = (s: Serie): string => `https://data.ecb.europa.eu/data/datasets/${s.cle.replace('/', '/' + s.cle.split('/')[0] + '.')}`;

export interface Observation {
  /** AAAA-MM pour une série mensuelle, AAAA-MM-JJ pour une date de changement. */
  periode: string;
  valeur: number;
}

/**
 * Relevé courant (à chaque collecte) : les 25 derniers mois, ou les changements des trois dernières
 * années. Une fois par jour, le relevé « historique » rapatrie toute la série (le portail est lent :
 * jusqu'à 40 s pour une série, mesuré le 23/11/2026), et la base garde tout l'historique.
 */
export const OBSERVATIONS_RECENTES = 25;
/** Observations gardées en base par série : 50 ans de mois (M3 remonte à 1980). */
export const OBSERVATIONS_MAX = 600;
/** Début du relevé historique du taux directeur (création de l'euro). */
export const DEBUT_HISTORIQUE = '1999-01-01';

/** Adresse de l'API pour une série : CSV, sans métadonnées ; toute la série en relevé historique. */
export function urlSerie(s: Serie, depuis: string, historique = false): string {
  const base = `https://data-api.ecb.europa.eu/service/data/${s.cle}?format=csvdata&detail=dataonly`;
  if (s.frequence === 'changements') return `${base}&startPeriod=${historique ? DEBUT_HISTORIQUE : depuis}`;
  return historique ? base : `${base}&lastNObservations=${OBSERVATIONS_RECENTES}`;
}

/** Lit le CSV de la BCE (colonnes TIME_PERIOD et OBS_VALUE), trié par période. */
export function lireCsvBce(csv: string): Observation[] {
  const lignes = csv.trim().split(/\r?\n/);
  const entete = (lignes.shift() ?? '').split(',');
  const iPeriode = entete.indexOf('TIME_PERIOD');
  const iValeur = entete.indexOf('OBS_VALUE');
  if (iPeriode < 0 || iValeur < 0) throw new Error('CSV de la BCE sans TIME_PERIOD ni OBS_VALUE');
  const sortie: Observation[] = [];
  for (const ligne of lignes) {
    const champs = ligne.split(',');
    const periode = champs[iPeriode]?.trim() ?? '';
    const valeur = Number(champs[iValeur]);
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(periode) || champs[iValeur] === '' || !Number.isFinite(valeur)) continue;
    sortie.push({ periode, valeur });
  }
  return sortie.sort((a, b) => a.periode.localeCompare(b.periode));
}

/** Série quotidienne réduite à ses changements de niveau (la première observation comprise). */
export function reduireAuxChangements(obs: Observation[]): Observation[] {
  const sortie: Observation[] = [];
  for (const o of obs) if (sortie.at(-1)?.valeur !== o.valeur) sortie.push(o);
  return sortie;
}

/** Observations à envoyer : les plus récentes (tout l'historique en relevé historique), arrondies à 4 décimales. */
export function observationsAGarder(s: Serie, obs: Observation[], historique = false): Observation[] {
  const retenues = s.frequence === 'changements' ? reduireAuxChangements(obs) : obs;
  return retenues.slice(-(historique ? OBSERVATIONS_MAX : OBSERVATIONS_RECENTES)).map((o) => ({ periode: o.periode, valeur: Math.round(o.valeur * 10_000) / 10_000 }));
}

export interface Lecture {
  serie: Serie;
  derniere: Observation;
  precedente?: Observation | undefined;
  /**
   * Un an plus tôt : le même mois (série mensuelle), ou le niveau en vigueur un an avant la
   * dernière décision (série de changements), s'il est connu.
   */
  ilYaUnAn?: Observation | undefined;
}

export function lireSerie(s: Serie, obs: Observation[]): Lecture | null {
  const triees = [...obs].sort((a, b) => a.periode.localeCompare(b.periode));
  const derniere = triees.at(-1);
  if (!derniere) return null;
  const anPasse = `${Number(derniere.periode.slice(0, 4)) - 1}${derniere.periode.slice(4)}`;
  return {
    serie: s,
    derniere,
    precedente: triees.at(-2),
    // Série de changements : la dernière décision prise au plus tard un an avant (le niveau alors en vigueur).
    ilYaUnAn: s.frequence === 'mensuelle' ? triees.find((o) => o.periode === anPasse) : triees.findLast((o) => o.periode <= anPasse),
  };
}

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** « oct. 2026 » pour AAAA-MM, « 12/06/2025 » pour une date. */
export function libellePeriode(periode: string): string {
  const [a, m, j] = periode.split('-');
  if (j) return `${j}/${m}/${a}`;
  return `${MOIS_COURTS[Number(m) - 1] ?? m} ${a}`;
}

export function formaterValeur(s: Serie, v: number): string {
  const unite = s.unite === 'devise' ? (s.symbole ?? '') : s.unite === '%' ? '%' : 'pt';
  return `${v.toLocaleString('fr-FR', { minimumFractionDigits: s.decimales, maximumFractionDigits: s.decimales })} ${unite}`;
}

/**
 * Écart signé : en points pour un taux (« +0,2 pt », « −0,25 pt »), en pourcentage pour un cours
 * de change (« +1,2 % » : l'euro s'est apprécié de 1,2 %), « = » s'il est nul.
 */
export function formaterEcart(s: Serie, de: number, a: number): string {
  if (s.unite === 'devise') {
    const relatif = de === 0 ? 0 : Math.round(((a - de) / de) * 1000) / 10;
    if (relatif === 0) return '=';
    return `${relatif > 0 ? '+' : '−'}${Math.abs(relatif).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
  }
  const ecart = Math.round((a - de) * 10 ** s.decimales) / 10 ** s.decimales;
  if (ecart === 0) return '=';
  const texte = Math.abs(ecart).toLocaleString('fr-FR', { minimumFractionDigits: s.decimales, maximumFractionDigits: s.decimales });
  return `${ecart > 0 ? '+' : '−'}${texte} pt`;
}

/** Bloc des derniers chiffres pour le prompt du briefing (une ligne par série). */
export function blocSeries(lectures: Lecture[]): string {
  return lectures
    .map(({ serie: s, derniere, precedente, ilYaUnAn }) => {
      const quand = s.frequence === 'changements' ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode);
      const morceaux = [`- ${s.libelle} (${s.detail}) : ${formaterValeur(s, derniere.valeur)}, ${quand}`];
      if (s.frequence === 'changements' && precedente) morceaux.push(`avant ${formaterValeur(s, precedente.valeur)}`);
      if (s.frequence === 'mensuelle' && precedente) morceaux.push(`mois précédent ${formaterValeur(s, precedente.valeur)}`);
      if (ilYaUnAn) morceaux.push(`un an plus tôt ${formaterValeur(s, ilYaUnAn.valeur)}`);
      return morceaux.join(' ; ');
    })
    .join('\n');
}
