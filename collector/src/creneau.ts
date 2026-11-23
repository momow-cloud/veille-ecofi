/**
 * Rattrapage du briefing : GitHub Actions saute parfois un cron (celui de 5 h 20 UTC le
 * 15/11/2026). Chaque collecte lance donc `briefing --si-absent`, qui ne fait rien tant que
 * le briefing du jour existe ou qu'il est trop tôt.
 */
import { dateParis } from '@ecofi/shared';

/** Avant cette heure (Paris), on attend le cron du matin plutôt que de briefer sur la nuit. */
export const HEURE_MIN_PARIS = 6;

export function heureParis(date: Date): number {
  // formatToParts : selon la version d'ICU, fr-FR écrit « 06 » ou « 06 h ».
  const heure = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(date)
    .find((p) => p.type === 'hour')?.value;
  return Number(heure) % 24;
}

/** Raison de ne pas générer, ou null s'il faut générer. */
export function raisonDeSauter(dernierBriefing: string | null | undefined, maintenant = new Date()): string | null {
  // Champ absent = Worker pas encore redéployé : sans lui, on rebrieferait à chaque collecte.
  if (dernierBriefing === undefined) return 'le Worker ne donne pas la date du dernier briefing';
  const jour = dateParis(maintenant);
  if (dernierBriefing === jour) return `briefing du ${jour} déjà fait`;
  if (heureParis(maintenant) < HEURE_MIN_PARIS) return `trop tôt (avant ${HEURE_MIN_PARIS} h à Paris)`;
  return null;
}

/** Briefing rédigé par le fournisseur de secours (Workers AI), quand Gemini a tout refusé. */
export const estModeleSecours = (modele: string | null | undefined): boolean => !!modele && modele.startsWith('workers-ai/');

export type DecisionBriefing = { action: 'generer' } | { action: 'ameliorer'; raison: string } | { action: 'sauter'; raison: string };

/**
 * Rattrapage, et reprise d'un briefing du secours : le 23/11/2026, Gemini a répondu 503 « high
 * demand » plus de deux heures ; le briefing du jour, écrit par Workers AI, restait en place toute
 * la journée. Désormais chaque collecte retente Gemini seul et remplace la version du secours.
 */
export function decisionBriefing(dernierBriefing: string | null | undefined, modeleDernier: string | null | undefined, maintenant = new Date()): DecisionBriefing {
  const raison = raisonDeSauter(dernierBriefing, maintenant);
  if (!raison) return { action: 'generer' };
  const jour = dateParis(maintenant);
  if (dernierBriefing === jour && estModeleSecours(modeleDernier)) {
    return { action: 'ameliorer', raison: `briefing du ${jour} écrit par le secours (${modeleDernier}) : nouvel essai avec Gemini` };
  }
  return { action: 'sauter', raison };
}
