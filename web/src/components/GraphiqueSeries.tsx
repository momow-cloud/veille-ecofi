/**
 * Graphique des séries (BCE, FRED) : le graphique générique, avec l'escalier pour le taux directeur,
 * les valeurs formatées selon la série, la période en complément, et le choix de la durée
 * (la base garde tout l'historique : depuis 1981 pour M3, 1997 pour l'inflation, 1999 pour le taux).
 */
import { formaterValeur, libellePeriode, type Observation, type Serie } from '@ecofi/shared/series';
import { useState } from 'react';
import { Graphique, MAX_COURBES, TRACES } from './Graphique';

export { TRACES };
export const MAX_SERIES = MAX_COURBES;

export interface SerieTracee {
  serie: Serie;
  observations: Observation[];
}

/** Durées proposées, en années ; null = tout l'historique. */
export const DUREES: { annees: number | null; libelle: string }[] = [
  { annees: 1, libelle: '1 an' },
  { annees: 2, libelle: '2 ans' },
  { annees: 5, libelle: '5 ans' },
  { annees: 10, libelle: '10 ans' },
  { annees: 20, libelle: '20 ans' },
  { annees: null, libelle: 'Tout' },
];

export function GraphiqueSeries({
  series,
  hauteur = 220,
  retirer,
  dense = false,
}: {
  series: SerieTracee[];
  hauteur?: number;
  retirer?: (id: string) => void;
  /** Boutons de durée façon terminal (capitales, chasse fixe). */
  dense?: boolean;
}) {
  const [annees, setAnnees] = useState<number | null>(5);
  // Dates au mois dès qu'une série est mensuelle, au jour si une est quotidienne (ou s'il n'y a que le taux directeur).
  const mensuelles = series.some((s) => s.serie.frequence === 'mensuelle') && !series.some((s) => s.serie.frequence === 'quotidienne');
  const debutMin = annees === null ? undefined : Date.now() - annees * 365.25 * 86_400_000;
  // Début de l'historique disponible : une durée qui le dépasse revient à « Tout ».
  const plusAncien = Math.min(...series.map((s) => Date.parse(`${(s.observations[0]?.periode ?? '9999-12').slice(0, 7)}-01T00:00:00Z`)));
  const classeBouton = dense
    ? 'h-6 bg-surface-2 px-2 font-mono text-[0.64rem] font-semibold tracking-wider text-encre-2 uppercase hover:text-accent aria-pressed:bg-accent aria-pressed:text-accent-encre disabled:opacity-35'
    : 'h-7 rounded-md px-2 text-[0.78rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm disabled:opacity-35';

  return (
    <div>
      <div role="group" aria-label="Durée affichée" className={`mb-2 flex flex-wrap ${dense ? 'gap-px' : 'w-fit rounded-lg bg-surface-2 p-0.5'}`}>
        {DUREES.map((d) => {
          // Inutile si l'historique est plus court que la durée précédente.
          const precedente = DUREES[DUREES.indexOf(d) - 1]?.annees;
          const superflue = d.annees !== null && precedente != null && Date.now() - precedente * 365.25 * 86_400_000 <= plusAncien;
          return (
            <button key={d.libelle} type="button" aria-pressed={annees === d.annees} disabled={superflue} onClick={() => setAnnees(d.annees)} className={classeBouton}>
              {d.libelle}
            </button>
          );
        })}
      </div>
      <Graphique
        hauteur={hauteur}
        retirer={retirer}
        debutMin={debutMin}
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
    </div>
  );
}
