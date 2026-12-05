/** Séries (BCE, FRED) : dernières observations de chaque série (liste dans shared/src/series.ts et courbes.ts). */
import {
  BANQUES_CENTRALES,
  COURBES,
  idSerieBanque,
  idSerieCftc,
  IDS_SERIES_COURBES,
  lireBanque,
  lireCourbe,
  lirePosition,
  MARCHES_CFTC,
  lireSerie,
  observationsMax,
  SERIES,
  SERIES_BANQUES,
  SERIES_CFTC,
  syntheseBanques,
  TOUTES_LES_SERIES,
  type CourbeLue,
  type Lecture,
  type LectureBanque,
  type LecturePosition,
  type Observation,
  type SeriesEntrantes,
  type SyntheseBanques,
} from '@ecofi/shared';

/** Clé de `meta` : heure du dernier envoi de séries (« Relevé le » à l'écran). */
const CLE_RELEVE = 'series:releve';

/**
 * Enregistre les observations reçues et purge les plus anciennes. **N'écrit que ce qui change** :
 * une observation déjà connue avec la même valeur n'est pas réécrite (une valeur révisée l'est).
 * Le quota gratuit de D1 compte les lignes écrites **pour tout le compte Cloudflare**, géopo
 * comprise (100 000 par jour) : le 26/11/2026, deux relevés historiques qui réécrivaient tout
 * (~50 000 lignes chacun) l'ont épuisé, et les collectes des deux veilles ont échoué jusqu'à minuit
 * UTC. `ecritures` est le nombre de lignes réellement écrites.
 */
export async function enregistrerSeries(db: D1Database, d: SeriesEntrantes, maintenant = new Date().toISOString()): Promise<{ ecritures: number }> {
  const connues = new Map(TOUTES_LES_SERIES.map((s) => [s.id, s]));
  const instructions: D1PreparedStatement[] = [];
  /** Rang des instructions d'insertion dans le lot (pour compter leurs lignes écrites). */
  const insertions: number[] = [];
  /** Séries à rogner, avec le rang de leurs insertions : on ne purge que celles qui ont changé. */
  const aRogner: { id: string; max: number; rangs: number[] }[] = [];
  for (const s of d.series) {
    const serie = connues.get(s.id);
    if (!serie) continue;
    // Insertions groupées par 25 lignes : D1 accepte 100 paramètres par requête, et le relevé
    // historique envoie jusqu'à observationsMax(serie) observations par série.
    const rangs: number[] = [];
    for (let i = 0; i < s.observations.length; i += 25) {
      const lot = s.observations.slice(i, i + 25);
      rangs.push(instructions.length);
      insertions.push(instructions.length);
      instructions.push(
        db
          .prepare(
            `INSERT INTO series_observations (serie_id, periode, valeur, collecte_le) VALUES ${lot.map(() => '(?, ?, ?, ?)').join(', ')}
             ON CONFLICT (serie_id, periode) DO UPDATE SET valeur = excluded.valeur, collecte_le = excluded.collecte_le
             WHERE series_observations.valeur IS NOT excluded.valeur`,
          )
          .bind(...lot.flatMap((o) => [s.id, o.periode, o.valeur, maintenant])),
      );
    }
    aRogner.push({ id: s.id, max: observationsMax(serie), rangs });
  }
  if (instructions.length === 0) return { ecritures: 0 };
  // Une seule ligne pour l'heure du relevé, au lieu de réécrire `collecte_le` partout.
  instructions.push(db.prepare('INSERT INTO meta (cle, valeur) VALUES (?1, ?2) ON CONFLICT (cle) DO UPDATE SET valeur = ?2').bind(CLE_RELEVE, maintenant));
  const resultats = await db.batch(instructions);
  // Purge au-delà des observationsMax(serie) plus récentes, seulement pour les séries qui ont reçu
  // du nouveau. L'ancienne purge (NOT IN, à chaque série et chaque relevé) lisait ~900 lignes par
  // série : 3,3 M lignes en 3 jours début décembre, l'essentiel du quota D1 commun au compte.
  // Celle-ci lit les observationsMax lignes de la série par l'index de la clé primaire.
  const purges = aRogner
    .filter((s) => s.rangs.some((i) => (resultats[i]?.meta.changes ?? 0) > 0))
    .map((s) =>
      db
        .prepare(
          `DELETE FROM series_observations WHERE serie_id = ?1 AND periode <
             (SELECT periode FROM series_observations WHERE serie_id = ?1 ORDER BY periode DESC LIMIT 1 OFFSET ?2)`,
        )
        .bind(s.id, s.max - 1),
    );
  if (purges.length) await db.batch(purges);
  return { ecritures: insertions.reduce((n, i) => n + (resultats[i]?.meta.changes ?? 0), 0) };
}

/** Heure du dernier envoi de séries ; à défaut (base d'avant le 27/11/2026), la plus récente écriture. */
async function heureReleve(db: D1Database, plusRecenteEcriture: string | null): Promise<string | null> {
  const ligne = await db.prepare('SELECT valeur FROM meta WHERE cle = ?').bind(CLE_RELEVE).first<string>('valeur');
  return ligne ?? plusRecenteEcriture;
}

export interface SerieLue {
  id: string;
  observations: Observation[];
}

/**
 * Observations des séries demandées (moins de 100 : D1 refuse plus de 100 paramètres), triées
 * par période, à partir de `depuis` (AAAA-MM-JJ) s'il est donné.
 */
async function observationsDe(db: D1Database, ids: string[], depuis?: string): Promise<{ parSerie: Map<string, Observation[]>; releveLe: string | null }> {
  const { results } = await db
    .prepare(
      `SELECT serie_id AS id, periode, valeur, collecte_le AS collecteLe FROM series_observations
       WHERE serie_id IN (${ids.map(() => '?').join(', ')})${depuis ? ' AND periode >= ?' : ''} ORDER BY serie_id, periode`,
    )
    .bind(...ids, ...(depuis ? [depuis] : []))
    .all<{ id: string; periode: string; valeur: number; collecteLe: string }>();
  const parSerie = new Map<string, Observation[]>();
  let releveLe: string | null = null;
  for (const l of results ?? []) {
    const liste = parSerie.get(l.id);
    if (liste) liste.push({ periode: l.periode, valeur: l.valeur });
    else parSerie.set(l.id, [{ periode: l.periode, valeur: l.valeur }]);
    if (!releveLe || l.collecteLe > releveLe) releveLe = l.collecteLe;
  }
  return { parSerie, releveLe: await heureReleve(db, releveLe) };
}

/** Toutes les séries de la liste des chiffres, dans l'ordre de SERIES ; une série jamais relevée a une liste vide. */
export async function lireSeries(db: D1Database): Promise<{ series: SerieLue[]; releveLe: string | null }> {
  const { parSerie, releveLe } = await observationsDe(db, SERIES.map((s) => s.id));
  return { series: SERIES.map((s) => ({ id: s.id, observations: parSerie.get(s.id) ?? [] })), releveLe };
}

/** Dernière valeur, précédente et un an plus tôt, pour le briefing et le MCP. */
export async function lecturesSeries(db: D1Database): Promise<Lecture[]> {
  const { series } = await lireSeries(db);
  return series.flatMap(({ id, observations }) => {
    const s = SERIES.find((x) => x.id === id);
    const l = s ? lireSerie(s, observations) : null;
    return l ? [l] : [];
  });
}

/**
 * Banques centrales : taux directeur, dernier mouvement et cycle sur douze mois de chacune, plus la
 * synthèse. Les plus récents mouvements d'abord ; une banque sans donnée est omise.
 */
export async function lireBanquesCentrales(
  db: D1Database,
  maintenant = new Date(),
): Promise<{ banques: LectureBanque[]; synthese: SyntheseBanques; releveLe: string | null }> {
  const aujourdHui = maintenant.toISOString().slice(0, 10);
  const { parSerie, releveLe } = await observationsDe(db, SERIES_BANQUES.map((s) => s.id));
  const banques = BANQUES_CENTRALES.flatMap((b) => lireBanque(b, parSerie.get(idSerieBanque(b.code)) ?? [], aujourdHui) ?? []).sort((a, c) =>
    c.depuis.localeCompare(a.depuis),
  );
  return { banques, synthese: syntheseBanques(banques, aujourdHui), releveLe };
}

/**
 * Positionnement des spéculateurs (CFTC) : position nette, variation sur la semaine et indice
 * sur trois ans de chaque marché, dans l'ordre de MARCHES_CFTC ; un marché sans donnée est omis.
 * Trois ans et demi d'observations suffisent à l'indice.
 */
export async function lirePositions(db: D1Database, maintenant = new Date()): Promise<{ positions: LecturePosition[]; releveLe: string | null }> {
  const depuis = new Date(maintenant.getTime() - 1_280 * 86_400_000).toISOString().slice(0, 10);
  const { parSerie, releveLe } = await observationsDe(db, SERIES_CFTC.map((s) => s.id), depuis);
  return { positions: MARCHES_CFTC.flatMap((m) => lirePosition(m, parSerie.get(idSerieCftc(m.id)) ?? []) ?? []), releveLe };
}

/**
 * Courbes des taux (États-Unis, zone euro) à la dernière séance et aux dates de comparaison.
 * Quatorze mois d'observations suffisent pour la comparaison à un an.
 */
export async function lireCourbes(db: D1Database, maintenant = new Date()): Promise<{ courbes: CourbeLue[]; releveLe: string | null }> {
  const depuis = new Date(maintenant.getTime() - 425 * 86_400_000).toISOString().slice(0, 10);
  const { parSerie, releveLe } = await observationsDe(db, IDS_SERIES_COURBES, depuis);
  return { courbes: COURBES.flatMap((c) => lireCourbe(c, parSerie) ?? []), releveLe };
}
