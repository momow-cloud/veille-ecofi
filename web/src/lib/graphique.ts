/**
 * Calculs purs du graphique des séries : axe du temps, graduations, valeur à une date.
 * Une période mensuelle « AAAA-MM » est placée au premier du mois ; une date de changement
 * « AAAA-MM-JJ » à son jour. Une série de changements se lit en escalier.
 */
import type { Observation } from '@ecofi/shared/series';

const JOUR_MS = 86_400_000;

/** Instant (ms, UTC) d'une période. */
export function instant(periode: string): number {
  const [a, m, j] = periode.split('-').map(Number);
  return Date.UTC(a ?? 1970, (m ?? 1) - 1, j ?? 1);
}

export interface Courbe {
  id: string;
  escalier: boolean;
  observations: Observation[];
}

/**
 * Fenêtre de temps commune. Les séries mensuelles la fixent (de leur premier mois au mois qui
 * suit leur dernier) ; une série en escalier seule va de son premier changement à aujourd'hui.
 * Les changements anciens d'un escalier mêlé à des séries mensuelles sont coupés à gauche.
 */
export function fenetre(courbes: Courbe[], maintenant: number): [number, number] {
  const mensuelles = courbes.filter((c) => !c.escalier && c.observations.length > 0);
  const debuts = (mensuelles.length ? mensuelles : courbes).map((c) => instant(c.observations[0]?.periode ?? '1970-01'));
  const fins = courbes.map((c) => {
    const d = c.observations.at(-1)?.periode;
    if (!d) return 0;
    return c.escalier ? Math.max(instant(d), maintenant) : instant(d);
  });
  const debut = Math.min(...debuts);
  const fin = Math.max(...fins, debut + JOUR_MS);
  return [debut, fin];
}

/** Valeur à un instant : la dernière observation qui le précède (escalier) ou la plus proche (mensuelle). */
export function valeurA(c: Courbe, t: number): Observation | undefined {
  if (c.escalier) return c.observations.findLast((o) => instant(o.periode) <= t);
  let meilleure: Observation | undefined;
  let ecart = Infinity;
  for (const o of c.observations) {
    const e = Math.abs(instant(o.periode) - t);
    if (e < ecart) {
      ecart = e;
      meilleure = o;
    }
  }
  // Pas plus d'un demi-mois d'écart : au-delà, la série n'a rien à cette date.
  return ecart <= 16 * JOUR_MS ? meilleure : undefined;
}

/** Points d'une courbe dans la fenêtre ; l'escalier commence au niveau en vigueur au début et finit à `fin`. */
export function points(c: Courbe, [debut, fin]: [number, number]): { t: number; v: number }[] {
  const dedans = c.observations.filter((o) => instant(o.periode) >= debut && instant(o.periode) <= fin).map((o) => ({ t: instant(o.periode), v: o.valeur }));
  if (!c.escalier) return dedans;
  const avant = c.observations.findLast((o) => instant(o.periode) < debut);
  const tete = avant && dedans[0]?.t !== debut ? [{ t: debut, v: avant.valeur }] : [];
  const tous = [...tete, ...dedans];
  const dernier = tous.at(-1);
  return dernier && dernier.t < fin ? [...tous, { t: fin, v: dernier.v }] : tous;
}

/** Graduations « rondes » de l'axe des valeurs (pas de 1, 2, 2,5 ou 5 × 10ⁿ), qui encadrent min et max. */
export function graduations(min: number, max: number, cible = 4): number[] {
  if (min === max && min === 0) max = 1;
  if (min === max) {
    min -= 0.5;
    max += 0.5;
  }
  const brut = (max - min) / cible;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = ([1, 2, 2.5, 5, 10].find((m) => m * puissance >= brut) ?? 10) * puissance;
  const premier = Math.floor(min / pas + 1e-9) * pas;
  const sortie: number[] = [];
  for (let v = premier; v < max + pas - 1e-9; v += pas) sortie.push(Math.round(v / pas) * pas);
  return sortie.map((v) => Number(v.toFixed(6)));
}

const JOUR_AXE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const MOIS_AXE = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit', timeZone: 'UTC' });

/**
 * Graduations de l'axe du temps : des lundis (toutes les 1, 2 ou 4 semaines) sur moins de
 * quatre mois, des débuts de mois au-delà. Sept étiquettes au plus.
 */
export function gradesTemps(debut: number, fin: number): { t: number; libelle: string }[] {
  const jours = (fin - debut) / JOUR_MS;
  // Au-delà de quatre ans, les graduations tombent en janvier : l'année seule suffit.
  if (jours > 4 * 365) return moisGradues(debut, fin).map((t) => ({ t, libelle: String(new Date(t).getUTCFullYear()) }));
  if (jours > 120) return moisGradues(debut, fin).map((t) => ({ t, libelle: MOIS_AXE.format(new Date(t)).replace('.', '') }));
  if (jours <= 14) {
    // Fenêtre courte : un jour sur un ou deux, à partir du premier.
    const pasJours = Math.ceil((jours + 1) / 7);
    const tous: { t: number; libelle: string }[] = [];
    for (let t = debut; t <= fin; t += pasJours * JOUR_MS) tous.push({ t, libelle: JOUR_AXE.format(new Date(t)).replace('.', '') });
    return tous;
  }
  const pas = [1, 2, 4].find((s) => jours / (7 * s) <= 7) ?? 4;
  const d = new Date(debut);
  // Premier lundi à partir du début (getUTCDay : 0 = dimanche).
  let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  if (t < debut) t += JOUR_MS;
  while (new Date(t).getUTCDay() !== 1) t += JOUR_MS;
  const sortie: { t: number; libelle: string }[] = [];
  for (; t <= fin; t += pas * 7 * JOUR_MS) sortie.push({ t, libelle: JOUR_AXE.format(new Date(t)).replace('.', '') });
  return sortie;
}

/** Moyenne mobile sur `n` valeurs (les premières sur ce qu'il y a). */
export function moyenneMobile(valeurs: number[], n: number): number[] {
  return valeurs.map((_, i) => {
    const fenetre = valeurs.slice(Math.max(0, i - n + 1), i + 1);
    return fenetre.reduce((a, b) => a + b, 0) / fenetre.length;
  });
}

/** Débuts de mois à étiqueter sur l'axe du temps : tous les 1, 2, 3, 6 ou 12 mois, six au plus. */
export function moisGradues(debut: number, fin: number): number[] {
  const d = new Date(debut);
  const mois = (new Date(fin).getUTCFullYear() - d.getUTCFullYear()) * 12 + new Date(fin).getUTCMonth() - d.getUTCMonth();
  const pas = [1, 2, 3, 6, 12, 24, 60].find((p) => mois / p <= 6) ?? 120;
  const sortie: number[] = [];
  // Premier mois multiple du pas (janvier, avril, juillet… selon le pas), à partir du début.
  const a = d.getUTCFullYear();
  let m = d.getUTCMonth();
  if (Date.UTC(a, m, 1) < debut) m += 1;
  while (m % Math.min(pas, 12) !== 0) m += 1;
  // Au-delà d'un an, on avance d'année en année et on ne garde que les années rondes
  // (multiples de 2 ou de 5) : avancer de 60 mois depuis 1997 ne tomberait jamais sur 2000.
  const avance = Math.min(pas, 12);
  for (let t = Date.UTC(a, m, 1); t <= fin; m += avance, t = Date.UTC(a, m, 1)) {
    if (pas >= 12 && new Date(t).getUTCFullYear() % (pas / 12) !== 0) continue;
    sortie.push(t);
  }
  return sortie;
}
