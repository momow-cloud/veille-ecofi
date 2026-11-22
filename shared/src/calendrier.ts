/**
 * Calendrier des échéances : réunions de banques centrales, publications statistiques,
 * saisons de résultats, étapes budgétaires.
 *
 * Aucune source ne le publie en RSS (vérifié le 22/11/2026 : INSEE flux 5 figé, BLS bloqué),
 * et on ne scrape pas. Il est donc tenu à la main, une fois par an pour les banques centrales,
 * à partir des calendriers officiels (liens dans CALENDRIERS_OFFICIELS).
 *
 * Sans dépendance : le front l'importe via « @ecofi/shared/calendrier ».
 */
import type { Region } from './constantes.ts';

export const TYPES_ECHEANCE = ['banque-centrale', 'statistique', 'resultats', 'budget'] as const;
export type TypeEcheance = (typeof TYPES_ECHEANCE)[number];

export const LIBELLES_TYPES_ECHEANCE: Record<TypeEcheance, string> = {
  'banque-centrale': 'Banque centrale',
  statistique: 'Statistique',
  resultats: 'Résultats',
  budget: 'Budget',
};

export interface Echeance {
  /** AAAA-MM-JJ, jour de l'annonce (heure de Paris). */
  date: string;
  institution: string;
  libelle: string;
  type: TypeEcheance;
  zone: Region;
  /**
   * false tant que la date n'a pas été contrôlée sur le calendrier officiel. L'interface et le
   * briefing l'affichent « à vérifier ».
   */
  verifie: boolean;
}

/** Où contrôler les dates. */
export const CALENDRIERS_OFFICIELS: { institution: string; url: string }[] = [
  { institution: 'BCE', url: 'https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html' },
  { institution: 'Fed', url: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm' },
  { institution: 'Banque d’Angleterre', url: 'https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates' },
  { institution: 'Banque du Japon', url: 'https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm' },
  { institution: 'BNS', url: 'https://www.snb.ch/en/services-events/digital-services/event-schedule' },
  { institution: 'INSEE', url: 'https://www.insee.fr/fr/information/1405540' },
  { institution: 'Eurostat', url: 'https://ec.europa.eu/eurostat/news/release-calendar' },
  { institution: 'BLS', url: 'https://www.bls.gov/schedule/news_release/' },
];

const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Mois de référence d'une publication : celui qui précède la date (« 2027-02-05 » → « janvier »). */
const moisPrecedent = (date: string) => MOIS_FR[(Number(date.slice(5, 7)) + 10) % 12];

const verifiee = (date: string, institution: string, libelle: string, type: TypeEcheance, zone: Region): Echeance => ({ date, institution, libelle, type, zone, verifie: true });
const decisions = (institution: string, libelle: string, zone: Region, dates: string[]) => dates.map((d) => verifiee(d, institution, libelle, 'banque-centrale', zone));

/**
 * Banques centrales : jour de l'annonce (second jour des réunions sur deux jours). Relevé sur les
 * calendriers officiels le 22/11/2026. Le calendrier 2027 de la Fed s'arrête aux 16-17 novembre.
 */
const BANQUES_CENTRALES: Echeance[] = [
  ...decisions('Fed', 'Décision du FOMC', 'etats-unis', ['2026-12-09', '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-28', '2027-09-15', '2027-10-27', '2027-11-17']),
  ...decisions('BCE', 'Décision de politique monétaire et conférence de presse', 'zone-euro', ['2026-12-17', '2027-02-04', '2027-03-18', '2027-04-29', '2027-06-10', '2027-07-22', '2027-09-09', '2027-10-28', '2027-12-16']),
  ...decisions('Banque d’Angleterre', 'Décision du comité de politique monétaire', 'royaume-uni-suisse', ['2026-12-17', '2027-02-04', '2027-03-18', '2027-04-29', '2027-06-17', '2027-07-29', '2027-09-16', '2027-11-04', '2027-12-16']),
  ...decisions('Banque du Japon', 'Décision de politique monétaire', 'japon', ['2026-12-18', '2027-01-22', '2027-03-18', '2027-04-28', '2027-06-11', '2027-07-22', '2027-09-22', '2027-10-29', '2027-12-17']),
  ...decisions('BNS', 'Appréciation de la situation économique et monétaire', 'royaume-uni-suisse', ['2026-12-10', '2027-03-18', '2027-06-24', '2027-09-23', '2027-12-16']),
];

/** Statistiques : agendas de l'INSEE et d'Eurostat (publiés jusqu'à fin 2026 ou début 2027), du BLS (2027 entier). */
const STATISTIQUES: Echeance[] = [
  verifiee('2026-11-27', 'INSEE', 'Inflation de novembre (provisoire) et comptes nationaux du 3e trimestre (détaillés)', 'statistique', 'france'),
  verifiee('2026-12-01', 'Eurostat', 'Inflation de la zone euro en novembre (estimation rapide)', 'statistique', 'zone-euro'),
  verifiee('2026-12-02', 'Eurostat', 'Chômage de la zone euro en octobre', 'statistique', 'zone-euro'),
  verifiee('2026-12-07', 'Eurostat', 'PIB et emploi de la zone euro au 3e trimestre', 'statistique', 'zone-euro'),
  verifiee('2026-12-11', 'INSEE', 'Inflation de novembre (définitive)', 'statistique', 'france'),
  verifiee('2026-12-17', 'Eurostat', 'Inflation de la zone euro en novembre (définitive)', 'statistique', 'zone-euro'),
  verifiee('2026-12-17', 'INSEE', 'Climat des affaires de décembre', 'statistique', 'france'),
  verifiee('2026-12-18', 'INSEE', 'Dette de Maastricht des administrations publiques au 3e trimestre', 'statistique', 'france'),
  verifiee('2027-01-05', 'INSEE', 'Inflation de décembre (provisoire)', 'statistique', 'france'),
  ...['2026-12-04', '2027-01-08', '2027-02-05', '2027-03-05', '2027-04-02', '2027-05-07', '2027-06-04', '2027-07-02', '2027-08-06', '2027-09-03', '2027-10-08', '2027-11-05', '2027-12-03'].map((d) =>
    verifiee(d, 'BLS', `Emploi américain de ${moisPrecedent(d)} (Employment Situation)`, 'statistique', 'etats-unis'),
  ),
  ...['2026-12-10', '2027-01-13', '2027-02-11', '2027-03-10', '2027-04-13', '2027-05-12', '2027-06-10', '2027-07-14', '2027-08-11', '2027-09-14', '2027-10-14', '2027-11-10', '2027-12-10'].map((d) =>
    verifiee(d, 'BLS', `Inflation américaine de ${moisPrecedent(d)} (CPI)`, 'statistique', 'etats-unis'),
  ),
];

/**
 * Banques centrales et statistiques relevées le 22/11/2026 sur les calendriers officiels
 * (CALENDRIERS_OFFICIELS). Reste à vérifier : la saison des résultats, dont la date dépend des
 * annonces des banques américaines (en général fin décembre).
 */
export const ECHEANCES: Echeance[] = [
  ...BANQUES_CENTRALES,
  ...STATISTIQUES,
  { date: '2027-01-14', institution: 'Grandes banques américaines', libelle: 'Ouverture de la saison des résultats du 4e trimestre', type: 'resultats', zone: 'etats-unis', verifie: false },
];

/** Échéances du jour `debut` au jour `fin` inclus, triées par date. */
export function echeancesEntre(debut: string, fin: string, echeances: Echeance[] = ECHEANCES): Echeance[] {
  return echeances.filter((e) => e.date >= debut && e.date <= fin).sort((a, b) => a.date.localeCompare(b.date));
}

/** AAAA-MM-JJ décalé de `jours` (calcul en UTC, sans heure). */
export function decalerJour(date: string, jours: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Bloc pour un prompt : une ligne par échéance, « à vérifier » quand elle l'est. */
export function blocEcheances(echeances: Echeance[]): string {
  return echeances.map((e) => `- ${e.date} · ${e.institution} : ${e.libelle}${e.verifie ? '' : ' (date à vérifier)'}`).join('\n');
}
