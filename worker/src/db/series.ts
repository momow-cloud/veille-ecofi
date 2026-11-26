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

/** Remplace les observations reçues (une valeur peut être révisée) et purge les plus anciennes. */
export async function enregistrerSeries(db: D1Database, d: SeriesEntrantes, maintenant = new Date().toISOString()): Promise<{ ecritures: number }> {
  const connues = new Map(TOUTES_LES_SERIES.map((s) => [s.id, s]));
  const instructions: D1PreparedStatement[] = [];
  for (const s of d.series) {
    const serie = connues.get(s.id);
    if (!serie) continue;
    // Insertions groupées par 25 lignes : D1 accepte 100 paramètres par requête, et le relevé
    // historique envoie jusqu'à observationsMax(serie) observations par série.
    for (let i = 0; i < s.observations.length; i += 25) {
      const lot = s.observations.slice(i, i + 25);
      instructions.push(
        db
          .prepare(
            `INSERT INTO series_observations (serie_id, periode, valeur, collecte_le) VALUES ${lot.map(() => '(?, ?, ?, ?)').join(', ')}
             ON CONFLICT (serie_id, periode) DO UPDATE SET valeur = excluded.valeur, collecte_le = excluded.collecte_le`,
          )
          .bind(...lot.flatMap((o) => [s.id, o.periode, o.valeur, maintenant])),
      );
    }
    instructions.push(
      db
        .prepare(
          `DELETE FROM series_observations WHERE serie_id = ? AND periode NOT IN
             (SELECT periode FROM series_observations WHERE serie_id = ? ORDER BY periode DESC LIMIT ?)`,
        )
        .bind(s.id, s.id, observationsMax(serie)),
    );
  }
  if (instructions.length) await db.batch(instructions);
  return { ecritures: d.series.filter((s) => connues.has(s.id)).reduce((n, s) => n + s.observations.length, 0) };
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
  return { parSerie, releveLe };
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
