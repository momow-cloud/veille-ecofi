/**
 * Séries relevées par le collecteur et gardées dans D1, de deux sources publiques sans clé :
 * - la BCE (portail de données) : statistiques mensuelles de la zone euro, le taux directeur, et
 *   pour le change et les taux souverains des **moyennes mensuelles** officielles ;
 * - FRED (Fed de Saint-Louis, `fredgraph.csv`) : **clôtures quotidiennes** des grands indices
 *   actions, du VIX, du pétrole et du gaz, des taux américains, du bitcoin et de l'ether
 *   (Coinbase, en dollars).
 * Jamais de cours en temps réel : la dernière clôture publiée, au mieux celle de la veille.
 * Sans zod : le front importe ce fichier par `@ecofi/shared/series`.
 *
 * Clés vérifiées par appel réel le 22/11/2026 (change, taux longs, chômage : le 23/11/2026).
 * L'IPCH a changé de flux en 2026 (`ICP` figé en décembre 2025, `HICP` ensuite, fournisseur `4D0`).
 * Le taux de change effectif de l'euro n'a répondu sous aucune clé essayée (E5, E7, E8, E42, H37,
 * H42) : pas repris.
 * FRED, vérifié par appel réel le 23/11/2026. Pas d'indice européen (CAC 40, DAX, Euro Stoxx 50)
 * ni d'or sur FRED (licences) ; Stooq oppose une vérification anti-robot : pas repris.
 * Stress et financement (25/11/2026, appels réels) : l'indice de stress financier de l'OFR
 * (Office of Financial Research, CSV public quotidien), le SOFR et l'IORB (FRED).
 * Actions européennes (26/11/2026, appels réels) : faute de clôtures quotidiennes permises (CAC 40,
 * DAX : Boursorama et Euronext l'interdisent, la série de la Banque de France est arrêtée), les
 * indices de cours des actions de l'OCDE (`DF_FINMARK`, moyennes mensuelles, base 2015 = 100),
 * API SDMX sans clé, réutilisation permise avec attribution.
 */

export type FrequenceSerie = 'mensuelle' | 'changements' | 'quotidienne' | 'hebdomadaire';
export type SourceSerie = 'bce' | 'fred' | 'ofr' | 'bri' | 'cftc' | 'ocde';

/** Familles, pour regrouper les séries à l'écran (dans l'ordre d'affichage). */
export const FAMILLES_SERIES = [
  { id: 'actions', libelle: 'Actions et volatilité' },
  { id: 'actions-europe', libelle: 'Actions européennes (OCDE, mensuel)' },
  { id: 'stress-financement', libelle: 'Stress et financement' },
  { id: 'crypto', libelle: 'Crypto-actifs' },
  { id: 'energie', libelle: 'Énergie' },
  { id: 'prix-taux', libelle: 'Prix et taux directeur' },
  { id: 'monnaie-credit', libelle: 'Monnaie et crédit' },
  { id: 'taux-longs', libelle: 'Taux souverains' },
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
  source: SourceSerie;
  /** BCE : `FLUX/CLE` de l'API SDMX. FRED : identifiant de la série (`SP500`). OFR : nom de la colonne du CSV. */
  cle: string;
  /**
   * `mensuelle` : une valeur par mois. `changements` : série quotidienne qui ne bouge qu'aux
   * décisions (taux directeur), réduite à ses dates de changement. `quotidienne` : une clôture
   * par séance (FRED). `hebdomadaire` : un rapport par semaine (CFTC, `cftc.ts`).
   */
  frequence: FrequenceSerie;
  /**
   * `devise` : un prix dans la devise de `symbole` (pour le change : unités de devise pour un euro).
   * `indice` : un niveau d'indice, sans unité. Les écarts d'une devise ou d'un indice sont relatifs (%).
   */
  unite: '%' | 'pt' | 'devise' | 'indice';
  symbole?: string;
  decimales: number;
  /** `courbe` : point d'une courbe des taux (`courbes.ts`), hors de la liste des chiffres. */
  famille: FamilleSerie | 'courbe' | 'banque' | 'cftc';
}

export const SERIES: Serie[] = [
  { id: 'sp500', court: 'S&P 500', libelle: 'S&P 500', detail: 'États-Unis, clôture quotidienne', source: 'fred', cle: 'SP500', frequence: 'quotidienne', unite: 'indice', decimales: 0, famille: 'actions' },
  { id: 'nasdaq', court: 'Nasdaq', libelle: 'Nasdaq Composite', detail: 'États-Unis, clôture quotidienne', source: 'fred', cle: 'NASDAQCOM', frequence: 'quotidienne', unite: 'indice', decimales: 0, famille: 'actions' },
  { id: 'dow-jones', court: 'Dow', libelle: 'Dow Jones', detail: 'États-Unis, clôture quotidienne', source: 'fred', cle: 'DJIA', frequence: 'quotidienne', unite: 'indice', decimales: 0, famille: 'actions' },
  { id: 'nikkei', court: 'Nikkei', libelle: 'Nikkei 225', detail: 'Japon, clôture quotidienne', source: 'fred', cle: 'NIKKEI225', frequence: 'quotidienne', unite: 'indice', decimales: 0, famille: 'actions' },
  { id: 'vix', court: 'VIX', libelle: 'VIX', detail: 'Volatilité implicite du S&P 500, clôture', source: 'fred', cle: 'VIXCLS', frequence: 'quotidienne', unite: 'indice', decimales: 2, famille: 'actions' },
  { id: 'actions-france', court: 'Act. FR', libelle: 'Actions françaises', detail: 'OCDE, moyenne mensuelle des cours, base 2015 = 100', source: 'ocde', cle: 'FRA', frequence: 'mensuelle', unite: 'indice', decimales: 1, famille: 'actions-europe' },
  { id: 'actions-allemagne', court: 'Act. DE', libelle: 'Actions allemandes', detail: 'OCDE, moyenne mensuelle des cours, base 2015 = 100', source: 'ocde', cle: 'DEU', frequence: 'mensuelle', unite: 'indice', decimales: 1, famille: 'actions-europe' },
  { id: 'actions-zone-euro', court: 'Act. ZE', libelle: 'Actions de la zone euro', detail: 'OCDE, moyenne mensuelle des cours, base 2015 = 100', source: 'ocde', cle: 'EA20', frequence: 'mensuelle', unite: 'indice', decimales: 1, famille: 'actions-europe' },
  { id: 'actions-italie', court: 'Act. IT', libelle: 'Actions italiennes', detail: 'OCDE, moyenne mensuelle des cours, base 2015 = 100', source: 'ocde', cle: 'ITA', frequence: 'mensuelle', unite: 'indice', decimales: 1, famille: 'actions-europe' },
  { id: 'actions-royaume-uni', court: 'Act. UK', libelle: 'Actions britanniques', detail: 'OCDE, moyenne mensuelle des cours, base 2015 = 100', source: 'ocde', cle: 'GBR', frequence: 'mensuelle', unite: 'indice', decimales: 1, famille: 'actions-europe' },
  { id: 'ofr-stress', court: 'Stress', libelle: 'Indice de stress financier', detail: 'OFR, 33 marchés ; au-dessus de 0 : stress supérieur à la moyenne', source: 'ofr', cle: 'OFR FSI', frequence: 'quotidienne', unite: 'pt', decimales: 2, famille: 'stress-financement' },
  { id: 'sofr', court: 'SOFR', libelle: 'SOFR', detail: 'Repo au jour le jour contre Treasuries (Fed de New York)', source: 'fred', cle: 'SOFR', frequence: 'quotidienne', unite: '%', decimales: 2, famille: 'stress-financement' },
  { id: 'iorb', court: 'IORB', libelle: 'Taux des réserves (IORB)', detail: 'Fed ; un SOFR au-dessus signale des tensions sur le repo', source: 'fred', cle: 'IORB', frequence: 'quotidienne', unite: '%', decimales: 2, famille: 'stress-financement' },
  { id: 'bitcoin', court: 'BTC', libelle: 'Bitcoin', detail: 'En dollars, Coinbase, relevé quotidien', source: 'fred', cle: 'CBBTCUSD', frequence: 'quotidienne', unite: 'devise', symbole: '$', decimales: 0, famille: 'crypto' },
  { id: 'ether', court: 'ETH', libelle: 'Ether', detail: 'En dollars, Coinbase, relevé quotidien', source: 'fred', cle: 'CBETHUSD', frequence: 'quotidienne', unite: 'devise', symbole: '$', decimales: 0, famille: 'crypto' },
  { id: 'brent', court: 'Brent', libelle: 'Pétrole Brent', detail: 'Dollars le baril, prix au comptant (EIA)', source: 'fred', cle: 'DCOILBRENTEU', frequence: 'quotidienne', unite: 'devise', symbole: '$', decimales: 2, famille: 'energie' },
  { id: 'wti', court: 'WTI', libelle: 'Pétrole WTI', detail: 'Dollars le baril, prix au comptant (EIA)', source: 'fred', cle: 'DCOILWTICO', frequence: 'quotidienne', unite: 'devise', symbole: '$', decimales: 2, famille: 'energie' },
  { id: 'gaz-henry-hub', court: 'Gaz US', libelle: 'Gaz naturel (Henry Hub)', detail: 'Dollars le million de BTU, prix au comptant (EIA)', source: 'fred', cle: 'DHHNGSP', frequence: 'quotidienne', unite: 'devise', symbole: '$', decimales: 2, famille: 'energie' },
  { id: 'bce-depot', court: 'Dépôt', libelle: 'Taux de la facilité de dépôt', detail: 'BCE, taux directeur', source: 'bce', cle: 'FM/D.U2.EUR.4F.KR.DFR.LEV', frequence: 'changements', unite: '%', decimales: 2, famille: 'prix-taux' },
  { id: 'ipch', court: 'IPCH', libelle: 'Inflation (IPCH)', detail: 'Zone euro, sur un an', source: 'bce', cle: 'HICP/M.U2.N.000000.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-sous-jacente', court: 'Sous-j.', libelle: 'Inflation sous-jacente', detail: 'Hors énergie et alimentation, sur un an', source: 'bce', cle: 'HICP/M.U2.N.XEF000.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-services', court: 'Serv.', libelle: 'Inflation des services', detail: 'Zone euro, sur un an', source: 'bce', cle: 'HICP/M.U2.N.SERV00.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'ipch-energie', court: 'Énerg.', libelle: 'Inflation de l’énergie', detail: 'Zone euro, sur un an', source: 'bce', cle: 'HICP/M.U2.N.NRGY00.4D0.ANR', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'prix-taux' },
  { id: 'm3', court: 'M3', libelle: 'Masse monétaire M3', detail: 'Croissance sur un an', source: 'bce', cle: 'BSI/M.U2.Y.V.M30.X.I.U2.2300.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'credit-entreprises', court: 'Cr. ent.', libelle: 'Crédit aux entreprises', detail: 'Encours ajusté, croissance sur un an', source: 'bce', cle: 'BSI/M.U2.Y.U.A20T.A.I.U2.2240.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'credit-menages', court: 'Cr. mén.', libelle: 'Crédit aux ménages', detail: 'Encours ajusté, croissance sur un an', source: 'bce', cle: 'BSI/M.U2.Y.U.A20T.A.I.U2.2250.Z01.A', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'monnaie-credit' },
  { id: 'cout-credit-entreprises', court: 'Tx ent.', libelle: 'Coût du crédit aux entreprises', detail: 'Nouveaux prêts, taux composite', source: 'bce', cle: 'MIR/M.U2.B.A2I.AM.R.A.2240.EUR.N', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'monnaie-credit' },
  { id: 'cout-credit-immobilier', court: 'Tx immo.', libelle: 'Coût du crédit immobilier', detail: 'Nouveaux prêts aux ménages, taux composite', source: 'bce', cle: 'MIR/M.U2.B.A2C.AM.R.A.2250.EUR.N', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'monnaie-credit' },
  { id: 'taux-10-france', court: 'OAT 10a', libelle: 'Taux à 10 ans de la France', detail: 'Moyenne mensuelle, taux de convergence', source: 'bce', cle: 'IRS/M.FR.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-10-allemagne', court: 'Bund 10a', libelle: 'Taux à 10 ans de l’Allemagne', detail: 'Moyenne mensuelle, taux de convergence', source: 'bce', cle: 'IRS/M.DE.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-10-italie', court: 'BTP 10a', libelle: 'Taux à 10 ans de l’Italie', detail: 'Moyenne mensuelle, taux de convergence', source: 'bce', cle: 'IRS/M.IT.L.L40.CI.0000.EUR.N.Z', frequence: 'mensuelle', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-10-usa', court: 'UST 10a', libelle: 'Taux à 10 ans des États-Unis', detail: 'Treasuries, rendement quotidien', source: 'fred', cle: 'DGS10', frequence: 'quotidienne', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'taux-2-usa', court: 'UST 2a', libelle: 'Taux à 2 ans des États-Unis', detail: 'Treasuries, rendement quotidien', source: 'fred', cle: 'DGS2', frequence: 'quotidienne', unite: '%', decimales: 2, famille: 'taux-longs' },
  { id: 'eur-usd', court: 'EUR/USD', libelle: 'Euro en dollars', detail: 'Moyenne mensuelle du taux de référence de la BCE', source: 'bce', cle: 'EXR/M.USD.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '$', decimales: 4, famille: 'change' },
  { id: 'eur-gbp', court: 'EUR/GBP', libelle: 'Euro en livres sterling', detail: 'Moyenne mensuelle du taux de référence de la BCE', source: 'bce', cle: 'EXR/M.GBP.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '£', decimales: 4, famille: 'change' },
  { id: 'eur-chf', court: 'EUR/CHF', libelle: 'Euro en francs suisses', detail: 'Moyenne mensuelle du taux de référence de la BCE', source: 'bce', cle: 'EXR/M.CHF.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: 'CHF', decimales: 4, famille: 'change' },
  { id: 'eur-jpy', court: 'EUR/JPY', libelle: 'Euro en yens', detail: 'Moyenne mensuelle du taux de référence de la BCE', source: 'bce', cle: 'EXR/M.JPY.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: '¥', decimales: 2, famille: 'change' },
  { id: 'eur-cny', court: 'EUR/CNY', libelle: 'Euro en yuans', detail: 'Moyenne mensuelle du taux de référence de la BCE', source: 'bce', cle: 'EXR/M.CNY.EUR.SP00.A', frequence: 'mensuelle', unite: 'devise', symbole: 'CNY', decimales: 4, famille: 'change' },
  { id: 'chomage', court: 'Chôm.', libelle: 'Taux de chômage', detail: 'Zone euro, corrigé des variations saisonnières', source: 'bce', cle: 'LFSI/M.I9.S.UNEHRT.TOTAL0.15_74.T', frequence: 'mensuelle', unite: '%', decimales: 1, famille: 'activite' },
];

export const serieParId = (id: string): Serie | undefined => SERIES.find((s) => s.id === id);

const SOURCES: Record<SourceSerie, { nom: string; sigle: string }> = {
  bce: { nom: 'Portail de données de la BCE', sigle: 'BCE' },
  fred: { nom: 'FRED (Fed de Saint-Louis)', sigle: 'FRED' },
  ofr: { nom: 'OFR (Office of Financial Research, Trésor américain)', sigle: 'OFR' },
  bri: { nom: 'BRI (Banque des règlements internationaux)', sigle: 'BRI' },
  ocde: { nom: 'OCDE, indicateurs des marchés financiers', sigle: 'OCDE' },
  cftc: { nom: 'CFTC (Commodity Futures Trading Commission), rapport « Commitments of Traders »', sigle: 'CFTC' },
};

/** Page publique d'une série (portail de la BCE, FRED, OFR, BRI, CFTC, OCDE). */
export const lienSerie = (s: Serie): string =>
  s.source === 'ocde'
    ? 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_STES%40DF_FINMARK&df[ag]=OECD.SDD.STES'
    : s.source === 'fred'
    ? `https://fred.stlouisfed.org/series/${s.cle}`
    : s.source === 'ofr'
      ? 'https://www.financialresearch.gov/financial-stress-index/'
      : s.source === 'bri'
        ? 'https://data.bis.org/topics/CBPOL'
        : s.source === 'cftc'
          ? 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm'
          : `https://data.ecb.europa.eu/data/datasets/${s.cle.replace('/', '/' + s.cle.split('/')[0] + '.')}`;

/** Nom de la source, pour les liens et les mentions. */
export const nomSource = (s: Serie): string => SOURCES[s.source].nom;

/** Sigle de la source, pour les liens courts (« FRED », « BCE », « OFR », « BRI », « CFTC »). */
export const sigleSource = (s: Serie): string => SOURCES[s.source].sigle;

const PRECEDENTE: Record<FrequenceSerie, { libelle: string; ecart: string }> = {
  quotidienne: { libelle: 'séance précédente', ecart: 'sur une séance' },
  hebdomadaire: { libelle: 'semaine précédente', ecart: 'sur une semaine' },
  mensuelle: { libelle: 'mois précédent', ecart: 'sur un mois' },
  changements: { libelle: 'avant', ecart: 'à la dernière décision' },
};

/** Ce qu'est l'observation précédente : la séance, la semaine, le mois, la décision d'avant. */
export const libellePrecedente = (s: Serie): string => PRECEDENTE[s.frequence].libelle;
/** Pour un écart avec la précédente : « sur une séance », « sur un mois ». */
export const libelleEcartPrecedent = (s: Serie): string => PRECEDENTE[s.frequence].ecart;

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
/** Observations gardées en base par série mensuelle : 50 ans de mois (M3 remonte à 1980). */
export const OBSERVATIONS_MAX = 600;
/**
 * Par série quotidienne : environ trois ans de séances (deux ans pour les crypto-actifs, cotés
 * sept jours sur sept). Plus long alourdirait `/api/series`, qui renvoie tout d'un bloc.
 */
export const OBSERVATIONS_MAX_QUOTIDIENNE = 800;
export const observationsMax = (s: Pick<Serie, 'frequence'>): number => (s.frequence === 'quotidienne' ? OBSERVATIONS_MAX_QUOTIDIENNE : OBSERVATIONS_MAX);
/** Début du relevé historique du taux directeur (création de l'euro). */
export const DEBUT_HISTORIQUE = '1999-01-01';

/**
 * Adresse de l'API pour une série : CSV, sans métadonnées ; toute la série en relevé historique.
 * `depuis` (AAAA-MM-JJ) sert au taux directeur ; pour FRED, `maintenant` fixe la fenêtre :
 * 45 jours en relevé courant, 4 ans en relevé historique.
 */
export function urlSerie(s: Serie, depuis: string, historique = false, maintenant = new Date()): string {
  // OFR : un seul fichier, tout l'historique depuis 2000 (500 Ko, 0,2 s, mesuré le 25/11/2026).
  if (s.source === 'ofr') return 'https://www.financialresearch.gov/financial-stress-index/data/fsi.csv';
  // OCDE : indice de cours des actions d'un pays, en CSV (colonnes TIME_PERIOD et OBS_VALUE, comme la BCE).
  if (s.source === 'ocde') {
    const base = `https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/${s.cle}.M.SHARE.IX.....?format=csv`;
    return historique ? base : `${base}&lastNObservations=${OBSERVATIONS_RECENTES}`;
  }
  if (s.source === 'fred') {
    const debut = new Date(maintenant.getTime() - (historique ? 4 * 366 : 45) * 86_400_000).toISOString().slice(0, 10);
    return `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${s.cle}&cosd=${debut}`;
  }
  const base = `https://data-api.ecb.europa.eu/service/data/${s.cle}?format=csvdata&detail=dataonly`;
  if (s.frequence === 'changements') return `${base}&startPeriod=${historique ? DEBUT_HISTORIQUE : depuis}`;
  // Courbe de la BCE (quotidienne) : quatre ans en relevé historique, comme FRED (la base garde 800 séances).
  if (s.frequence === 'quotidienne' && historique) return `${base}&startPeriod=${new Date(maintenant.getTime() - 4 * 366 * 86_400_000).toISOString().slice(0, 10)}`;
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

/**
 * Lit le CSV de FRED (`observation_date,ID`), trié par date. Une séance sans cotation (jour
 * férié) a une valeur vide, ou « . » dans les anciens fichiers : sautée.
 */
export function lireCsvFred(csv: string): Observation[] {
  const lignes = csv.trim().split(/\r?\n/);
  const entete = lignes.shift() ?? '';
  if (!entete.startsWith('observation_date,')) throw new Error('CSV de FRED sans observation_date');
  const sortie: Observation[] = [];
  for (const ligne of lignes) {
    const [periode = '', brute = ''] = ligne.split(',').map((c) => c.trim());
    const valeur = Number(brute);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(periode) || brute === '' || brute === '.' || !Number.isFinite(valeur)) continue;
    sortie.push({ periode, valeur });
  }
  return sortie.sort((a, b) => a.periode.localeCompare(b.periode));
}

/**
 * Lit le CSV de l'OFR (`Date,OFR FSI,Credit,…`) : la colonne `colonne`, triée par date.
 * Le fichier n'a pas de champ entre guillemets (vérifié le 25/11/2026).
 */
export function lireCsvOfr(csv: string, colonne: string): Observation[] {
  const lignes = csv.trim().split(/\r?\n/);
  const entete = (lignes.shift() ?? '').split(',').map((c) => c.trim());
  const iDate = entete.indexOf('Date');
  const iValeur = entete.indexOf(colonne);
  if (iDate < 0 || iValeur < 0) throw new Error(`CSV de l'OFR sans Date ni « ${colonne} »`);
  const sortie: Observation[] = [];
  for (const ligne of lignes) {
    const champs = ligne.split(',');
    const periode = champs[iDate]?.trim() ?? '';
    const brute = champs[iValeur]?.trim() ?? '';
    const valeur = Number(brute);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(periode) || brute === '' || !Number.isFinite(valeur)) continue;
    sortie.push({ periode, valeur });
  }
  return sortie.sort((a, b) => a.periode.localeCompare(b.periode));
}

/** Lit la réponse de la source de la série. */
export const lireCsvSerie = (s: Serie, csv: string): Observation[] =>
  s.source === 'fred' ? lireCsvFred(csv) : s.source === 'ofr' ? lireCsvOfr(csv, s.cle) : lireCsvBce(csv); // BCE et OCDE : même CSV SDMX

/** Série quotidienne réduite à ses changements de niveau (la première observation comprise). */
export function reduireAuxChangements(obs: Observation[]): Observation[] {
  const sortie: Observation[] = [];
  for (const o of obs) if (sortie.at(-1)?.valeur !== o.valeur) sortie.push(o);
  return sortie;
}

/** Observations à envoyer : les plus récentes (tout l'historique en relevé historique), arrondies à 4 décimales. */
export function observationsAGarder(s: Serie, obs: Observation[], historique = false): Observation[] {
  const retenues = s.frequence === 'changements' ? reduireAuxChangements(obs) : obs;
  return retenues.slice(-(historique ? observationsMax(s) : OBSERVATIONS_RECENTES)).map((o) => ({ periode: o.periode, valeur: Math.round(o.valeur * 10_000) / 10_000 }));
}

export interface Lecture {
  serie: Serie;
  derniere: Observation;
  precedente?: Observation | undefined;
  /**
   * Un an plus tôt : le même mois (série mensuelle), le niveau en vigueur un an avant la
   * dernière décision (série de changements), la dernière séance à un an de distance au plus
   * (série quotidienne), s'il est connu.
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
    // Série quotidienne : la dernière séance au plus tard un an avant.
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
  const nombre = v.toLocaleString('fr-FR', { minimumFractionDigits: s.decimales, maximumFractionDigits: s.decimales });
  if (s.unite === 'indice') return nombre;
  const unite = s.unite === 'devise' ? (s.symbole ?? '') : s.unite === '%' ? '%' : 'pt';
  return `${nombre} ${unite}`;
}

/**
 * Écart signé : en points pour un taux (« +0,2 pt », « −0,25 pt »), en pourcentage pour un prix
 * ou un indice (« +1,2 % » : l'euro s'est apprécié de 1,2 %), « = » s'il est nul.
 */
export function formaterEcart(s: Serie, de: number, a: number): string {
  if (s.unite === 'devise' || s.unite === 'indice') {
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
      if (s.frequence !== 'changements' && precedente) morceaux.push(`${libellePrecedente(s)} ${formaterValeur(s, precedente.valeur)}`);
      if (ilYaUnAn) morceaux.push(`un an plus tôt ${formaterValeur(s, ilYaUnAn.valeur)}`);
      return morceaux.join(' ; ');
    })
    .join('\n');
}
