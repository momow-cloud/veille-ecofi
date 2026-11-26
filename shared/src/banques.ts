/**
 * Banques centrales : taux directeurs de 38 banques centrales, d'après la BRI (jeu WS_CBPOL,
 * API SDMX publique, sans clé). Un seul appel rapporte tous les pays (CSV `detail=dataonly` :
 * 268 Ko pour un an, 7 Mo depuis 1999, mesuré le 26/11/2026).
 * Chaque taux est une série ordinaire (`source: 'bri'`, réduite à ses dates de changement),
 * gardée dans la même table que les autres, mais hors de la liste des chiffres : le panneau
 * « Banques centrales » en montre le niveau, le dernier mouvement et le cycle sur douze mois.
 * Sans zod : le front importe ce fichier par `@ecofi/shared/banques`.
 *
 * Codes et valeurs vérifiés par appel réel le 26/11/2026. États-Unis : milieu de la fourchette
 * des fonds fédéraux ; zone euro : taux des opérations principales de refinancement (la BRI ne
 * publie pas le taux de dépôt, suivi à part dans les chiffres).
 */
import type { Observation, Serie } from './series.ts';

export type GroupeBanque = 'avancee' | 'emergente';

export interface BanqueCentrale {
  /** Code pays de la BRI (`REF_AREA`) : US, XM, GB… */
  code: string;
  /** « Fed », « BCE », « Banque d'Angleterre ». */
  nom: string;
  /** « États-Unis », « Zone euro ». */
  zone: string;
  groupe: GroupeBanque;
  /** Précision sur le taux suivi, quand ce n'est pas l'évidence. */
  detail?: string;
}

const b = (code: string, nom: string, zone: string, groupe: GroupeBanque, detail?: string): BanqueCentrale => ({ code, nom, zone, groupe, ...(detail ? { detail } : {}) });

/** Économies avancées d'abord (classement du FMI), puis émergentes ; ordre alphabétique des zones. */
export const BANQUES_CENTRALES: BanqueCentrale[] = [
  b('US', 'Fed', 'États-Unis', 'avancee', 'Milieu de la fourchette des fonds fédéraux'),
  b('XM', 'BCE', 'Zone euro', 'avancee', 'Opérations principales de refinancement'),
  b('JP', 'Banque du Japon', 'Japon', 'avancee'),
  b('GB', 'Banque d’Angleterre', 'Royaume-Uni', 'avancee'),
  b('CA', 'Banque du Canada', 'Canada', 'avancee'),
  b('CH', 'BNS', 'Suisse', 'avancee'),
  b('AU', 'RBA', 'Australie', 'avancee'),
  b('NZ', 'RBNZ', 'Nouvelle-Zélande', 'avancee'),
  b('SE', 'Riksbank', 'Suède', 'avancee'),
  b('NO', 'Norges Bank', 'Norvège', 'avancee'),
  b('DK', 'Danmarks Nationalbank', 'Danemark', 'avancee'),
  b('CZ', 'Banque nationale tchèque', 'Tchéquie', 'avancee'),
  b('IS', 'Banque centrale d’Islande', 'Islande', 'avancee'),
  b('IL', 'Banque d’Israël', 'Israël', 'avancee'),
  b('KR', 'Banque de Corée', 'Corée du Sud', 'avancee'),
  b('HK', 'HKMA', 'Hong Kong', 'avancee'),
  b('CN', 'PBoC', 'Chine', 'emergente'),
  b('IN', 'RBI', 'Inde', 'emergente'),
  b('BR', 'Banque centrale du Brésil', 'Brésil', 'emergente'),
  b('MX', 'Banxico', 'Mexique', 'emergente'),
  b('ID', 'Bank Indonesia', 'Indonésie', 'emergente'),
  b('TR', 'Banque centrale de Turquie', 'Turquie', 'emergente'),
  b('RU', 'Banque de Russie', 'Russie', 'emergente'),
  b('ZA', 'SARB', 'Afrique du Sud', 'emergente'),
  b('SA', 'SAMA', 'Arabie saoudite', 'emergente'),
  b('PL', 'Banque nationale de Pologne', 'Pologne', 'emergente'),
  b('HU', 'Banque nationale de Hongrie', 'Hongrie', 'emergente'),
  b('RO', 'Banque nationale de Roumanie', 'Roumanie', 'emergente'),
  b('RS', 'Banque nationale de Serbie', 'Serbie', 'emergente'),
  b('MK', 'Banque nationale de Macédoine du Nord', 'Macédoine du Nord', 'emergente'),
  b('CL', 'Banque centrale du Chili', 'Chili', 'emergente'),
  b('CO', 'Banque de la République', 'Colombie', 'emergente'),
  b('PE', 'Banque centrale de réserve du Pérou', 'Pérou', 'emergente'),
  b('TH', 'Banque de Thaïlande', 'Thaïlande', 'emergente'),
  b('MY', 'Bank Negara Malaysia', 'Malaisie', 'emergente'),
  b('PH', 'Bangko Sentral ng Pilipinas', 'Philippines', 'emergente'),
  b('KW', 'Banque centrale du Koweït', 'Koweït', 'emergente'),
  b('MA', 'Bank Al-Maghrib', 'Maroc', 'emergente'),
];

export const idSerieBanque = (code: string): string => `bri-${code.toLowerCase()}`;

/** Les taux directeurs comme séries (pour la collecte et la base). */
export const SERIES_BANQUES: Serie[] = BANQUES_CENTRALES.map((x) => ({
  id: idSerieBanque(x.code),
  court: x.code,
  libelle: `Taux directeur, ${x.nom}`,
  detail: x.detail ?? x.zone,
  source: 'bri',
  cle: x.code,
  frequence: 'changements',
  unite: '%',
  decimales: 2,
  famille: 'banque',
}));

/** Début du relevé historique : comme pour le taux de la BCE. */
export const DEBUT_HISTORIQUE_BRI = '1999-01-01';

/** Tous les pays d'un coup, données seules (sans les longues notes de la BRI). */
export const urlBri = (depuis: string): string =>
  `https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/D.?startPeriod=${depuis}&format=csv&detail=dataonly`;

/**
 * Lit le CSV de la BRI (`FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE`) : observations par code pays,
 * triées par date. Les jours sans valeur (champ vide, « NaN ») sont sautés.
 */
export function lireCsvBri(csv: string): Map<string, Observation[]> {
  const lignes = csv.trim().split(/\r?\n/);
  const entete = (lignes.shift() ?? '').split(',').map((c) => c.trim());
  const iPays = entete.indexOf('REF_AREA');
  const iDate = entete.indexOf('TIME_PERIOD');
  const iValeur = entete.indexOf('OBS_VALUE');
  if (iPays < 0 || iDate < 0 || iValeur < 0) throw new Error('CSV de la BRI sans REF_AREA, TIME_PERIOD ni OBS_VALUE');
  const parPays = new Map<string, Observation[]>();
  for (const ligne of lignes) {
    const champs = ligne.split(',');
    const pays = champs[iPays]?.trim() ?? '';
    const periode = champs[iDate]?.trim() ?? '';
    const brute = champs[iValeur]?.trim() ?? '';
    const valeur = Number(brute);
    if (!pays || !/^\d{4}-\d{2}-\d{2}$/.test(periode) || brute === '' || !Number.isFinite(valeur)) continue;
    const liste = parPays.get(pays);
    if (liste) liste.push({ periode, valeur });
    else parPays.set(pays, [{ periode, valeur }]);
  }
  for (const liste of parPays.values()) liste.sort((a, c) => a.periode.localeCompare(c.periode));
  return parPays;
}

export interface LectureBanque {
  banque: BanqueCentrale;
  /** Taux en vigueur. */
  taux: number;
  /** Date du dernier changement (ou de la première valeur connue, voir `depuisLeDebut`). */
  depuis: string;
  /** Vrai si aucun changement n'est connu : `depuis` est alors le début des données. */
  depuisLeDebut: boolean;
  /** Dernier mouvement en points de base (null sans changement connu). */
  dernierMouvement: number | null;
  /** Variation sur douze mois, en points de base (null si l'historique ne remonte pas si loin). */
  douzeMois: number | null;
  /** Nombre de hausses et de baisses sur douze mois. */
  hausses12m: number;
  baisses12m: number;
}

const JOUR_MS = 86_400_000;
const decaler = (date: string, jours: number): string => new Date(Date.parse(`${date}T00:00:00Z`) - jours * JOUR_MS).toISOString().slice(0, 10);
const pb = (de: number, a: number): number => Math.round((a - de) * 100);

/** Lecture d'une banque à partir de ses changements (série réduite), à la date `aujourdHui` (AAAA-MM-JJ). */
export function lireBanque(banque: BanqueCentrale, changements: Observation[], aujourdHui: string): LectureBanque | null {
  const obs = [...changements].sort((a, c) => a.periode.localeCompare(c.periode));
  // Deux observations successives de même valeur (bord de fenêtre) ne sont pas un mouvement.
  const reels: Observation[] = [];
  for (const o of obs) if (reels.at(-1)?.valeur !== o.valeur) reels.push(o);
  const dernier = reels.at(-1);
  if (!dernier) return null;
  const avant = reels.at(-2);
  const ilYaUnAn = decaler(aujourdHui, 365);
  const niveauIlYaUnAn = reels.findLast((o) => o.periode <= ilYaUnAn);
  const recents = reels.filter((o) => o.periode > ilYaUnAn);
  let hausses12m = 0;
  let baisses12m = 0;
  for (const o of recents) {
    const prec = reels[reels.indexOf(o) - 1];
    if (!prec) continue;
    if (o.valeur > prec.valeur) hausses12m++;
    else baisses12m++;
  }
  return {
    banque,
    taux: dernier.valeur,
    depuis: dernier.periode,
    depuisLeDebut: !avant,
    dernierMouvement: avant ? pb(avant.valeur, dernier.valeur) : null,
    douzeMois: niveauIlYaUnAn ? pb(niveauIlYaUnAn.valeur, dernier.valeur) : null,
    hausses12m,
    baisses12m,
  };
}

export interface SyntheseBanques {
  /** Banques dont le taux est plus haut, plus bas, égal à il y a douze mois. */
  enHausse: number;
  enBaisse: number;
  inchangees: number;
  /** Mouvements des trente derniers jours. */
  hausses30j: number;
  baisses30j: number;
}

/** Le cycle en un coup d'œil : combien montent, baissent, attendent. */
export function syntheseBanques(lectures: LectureBanque[], aujourdHui: string): SyntheseBanques {
  const mois = decaler(aujourdHui, 30);
  const s: SyntheseBanques = { enHausse: 0, enBaisse: 0, inchangees: 0, hausses30j: 0, baisses30j: 0 };
  for (const l of lectures) {
    if (l.douzeMois == null || l.douzeMois === 0) s.inchangees++;
    else if (l.douzeMois > 0) s.enHausse++;
    else s.enBaisse++;
    if (l.dernierMouvement != null && l.depuis > mois) {
      if (l.dernierMouvement > 0) s.hausses30j++;
      else s.baisses30j++;
    }
  }
  return s;
}

/** Mouvement signé en points de base : « +25 pb », « −50 pb ». */
export const formaterMouvement = (x: number): string => (x === 0 ? '=' : `${x > 0 ? '+' : '−'}${Math.abs(x).toLocaleString('fr-FR')} pb`);

/** Lignes pour le briefing : la synthèse, puis les mouvements des trente derniers jours. */
export function blocBanques(lectures: LectureBanque[], aujourdHui: string): string {
  if (lectures.length === 0) return '';
  const s = syntheseBanques(lectures, aujourdHui);
  const mois = decaler(aujourdHui, 30);
  const lignes = [
    `- Banques centrales (BRI, ${lectures.length} suivies) : sur douze mois, ${s.enHausse} plus haut, ${s.enBaisse} plus bas, ${s.inchangees} inchangées ; sur trente jours, ${s.hausses30j} hausses et ${s.baisses30j} baisses`,
  ];
  for (const l of lectures)
    if (l.dernierMouvement != null && l.depuis > mois)
      lignes.push(`- ${l.banque.nom} (${l.banque.zone}) : ${formaterMouvement(l.dernierMouvement)} le ${l.depuis}, à ${l.taux.toLocaleString('fr-FR')} %`);
  return lignes.join('\n');
}
