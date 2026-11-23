/** Séries (BCE, FRED) : dernières observations de chaque série (liste dans shared/src/series.ts). */
import { lireSerie, observationsMax, SERIES, type Lecture, type Observation, type SeriesEntrantes } from '@ecofi/shared';

/** Remplace les observations reçues (une valeur peut être révisée) et purge les plus anciennes. */
export async function enregistrerSeries(db: D1Database, d: SeriesEntrantes, maintenant = new Date().toISOString()): Promise<{ ecritures: number }> {
  const connues = new Map(SERIES.map((s) => [s.id, s]));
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

/** Toutes les séries connues, dans l'ordre de SERIES ; une série jamais relevée a une liste vide. */
export async function lireSeries(db: D1Database): Promise<{ series: SerieLue[]; releveLe: string | null }> {
  const { results } = await db
    .prepare('SELECT serie_id AS id, periode, valeur, collecte_le AS collecteLe FROM series_observations ORDER BY serie_id, periode')
    .all<{ id: string; periode: string; valeur: number; collecteLe: string }>();
  const parSerie = new Map<string, Observation[]>();
  let releveLe: string | null = null;
  for (const l of results ?? []) {
    const liste = parSerie.get(l.id);
    if (liste) liste.push({ periode: l.periode, valeur: l.valeur });
    else parSerie.set(l.id, [{ periode: l.periode, valeur: l.valeur }]);
    if (!releveLe || l.collecteLe > releveLe) releveLe = l.collecteLe;
  }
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
