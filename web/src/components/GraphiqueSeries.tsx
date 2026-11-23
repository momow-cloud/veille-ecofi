/**
 * Graphique des séries de la BCE : le graphique générique, avec l'escalier pour le taux directeur,
 * les valeurs formatées selon la série et la période en complément.
 */
import { formaterValeur, libellePeriode, type Observation, type Serie } from '@ecofi/shared/series';
import { Graphique, MAX_COURBES, TRACES } from './Graphique';

export { TRACES };
export const MAX_SERIES = MAX_COURBES;

export interface SerieTracee {
  serie: Serie;
  observations: Observation[];
}

export function GraphiqueSeries({ series, hauteur = 220, retirer }: { series: SerieTracee[]; hauteur?: number; retirer?: (id: string) => void }) {
  const mensuelles = series.some((s) => s.serie.frequence !== 'changements');
  return (
    <Graphique
      hauteur={hauteur}
      retirer={retirer}
      vide="Pas de données pour cette série."
      libelleDate={(t) => libellePeriode(new Date(t).toISOString().slice(0, mensuelles ? 7 : 10))}
      courbes={series.map(({ serie, observations }) => {
        const escalier = serie.frequence === 'changements';
        return {
          id: serie.id,
          libelle: serie.libelle,
          escalier,
          observations,
          formater: (v) => formaterValeur(serie, v),
          complement: (o, survolee) => (survolee ? '' : escalier ? `depuis le ${libellePeriode(o.periode)}` : libellePeriode(o.periode)),
        };
      })}
    />
  );
}
