/**
 * Positionnement des spéculateurs (CFTC, non-commerciaux) sur 21 marchés à terme, par groupe :
 * position nette en contrats, variation sur la semaine, et l'indice sur trois ans (0 = la plus
 * vendeuse des 156 dernières semaines, 100 = la plus acheteuse). Les extrêmes (≤ 10, ≥ 90) sont
 * marqués : un signal faible, pas une prévision. Pas de couleur de jugement.
 */
import { estExtreme, formaterContrats, GROUPES_CFTC, SEUIL_EXTREME, type LecturePosition } from '@ecofi/shared/cftc';
import { libellePeriode } from '@ecofi/shared/series';
import { ExternalLink } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';

/** Ajouter trois jours au mardi des positions : la CFTC les publie le vendredi. */
const publication = (mardi: string) => new Date(Date.parse(`${mardi}T00:00:00Z`) + 3 * 86_400_000).toISOString().slice(0, 10);

export function Positionnement({ dense = false }: { dense?: boolean }) {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.positions(), []);
  const [extremesSeuls, setExtremesSeuls] = useState(false);

  if (chargement && !donnees) return <p className="px-3 py-3 font-mono text-[0.72rem] text-encre-3 uppercase">Chargement…</p>;
  if (erreur)
    return (
      <p className="px-3 py-3 text-[0.8rem] text-panne">
        {erreur}{' '}
        <button className="underline" onClick={recharger}>
          Réessayer
        </button>
      </p>
    );
  if (!donnees || donnees.positions.length === 0)
    return <p className="px-3 py-3 text-[0.85rem] text-encre-3">Pas encore de positions : elles arrivent avec la prochaine collecte.</p>;

  const date = donnees.positions.map((l) => l.date).sort().at(-1)!;
  const extremes = donnees.positions.filter(estExtreme);
  const montrees = extremesSeuls ? extremes : donnees.positions;
  const bouton = dense
    ? 'h-6 bg-surface-2 px-2 font-mono text-[0.64rem] font-semibold tracking-wider text-encre-2 uppercase hover:text-accent aria-pressed:bg-accent aria-pressed:text-accent-encre'
    : 'h-7 rounded-md px-2.5 text-[0.8rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

  return (
    <div className={dense ? 'px-3 pt-2' : ''}>
      <p className={dense ? 'font-mono text-[0.72rem] uppercase' : 'text-[0.84rem]'}>
        <span className="text-encre-2">Positions du {libellePeriode(date)}</span>{' '}
        <span className="text-encre-3">(publiées le {libellePeriode(publication(date)).slice(0, 5)})</span> ·{' '}
        <strong className="font-semibold text-accent">
          {extremes.length} marché{extremes.length > 1 ? 's' : ''} à un extrême
        </strong>
      </p>

      <div role="group" aria-label="Marchés affichés" className={`mt-3 mb-2 flex w-fit ${dense ? 'gap-px' : 'rounded-lg bg-surface-2 p-0.5'}`}>
        <button type="button" aria-pressed={!extremesSeuls} onClick={() => setExtremesSeuls(false)} className={bouton}>
          Tous
        </button>
        <button type="button" aria-pressed={extremesSeuls} onClick={() => setExtremesSeuls(true)} className={bouton}>
          Extrêmes
        </button>
      </div>

      <Tableau positions={montrees} dense={dense} />

      <p className={`mt-3 flex flex-wrap items-center gap-x-1 text-encre-3 ${dense ? 'font-mono text-[0.66rem]' : 'text-xs'}`}>
        Non-commerciaux (fonds, CTA), futures seuls ; position nette en contrats. Indice : où se situe la position entre la plus vendeuse (0) et la plus
        acheteuse (100) des trois dernières années ; extrême sous {SEUIL_EXTREME} ou au-dessus de {100 - SEUIL_EXTREME}. Un extrême peut durer.
        <a
          href="https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm"
          target="_blank"
          rel="noreferrer"
          aria-label="Source : CFTC"
          className="inline-flex items-center hover:text-accent"
        >
          <ExternalLink size={11} aria-hidden />
        </a>
      </p>
    </div>
  );
}

function Tableau({ positions, dense }: { positions: LecturePosition[]; dense: boolean }) {
  const grille = dense
    ? 'grid grid-cols-[minmax(0,1fr)_5.6rem_5rem_7.5rem] items-center gap-x-2'
    : 'grid grid-cols-[minmax(0,1fr)_5.2rem_4.6rem] items-center gap-x-2';
  if (positions.length === 0) return <p className="py-2 text-[0.84rem] text-encre-3">Aucun marché à un extrême cette semaine.</p>;
  return (
    <div role="table" aria-label="Positionnement des spéculateurs" className={dense ? 'font-mono' : ''}>
      <div role="row" className={`${grille} border-b border-trait pb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}>
        <span role="columnheader">Marché</span>
        <span role="columnheader" className="text-right" title="Position nette des spéculateurs, en contrats">
          Net
        </span>
        {dense && (
          <span role="columnheader" className="text-right" title="Variation sur une semaine, en contrats">
            Semaine
          </span>
        )}
        <span role="columnheader" className="text-right" title="Indice sur trois ans : 0 = la plus vendeuse, 100 = la plus acheteuse">
          3 ans
        </span>
      </div>
      {GROUPES_CFTC.map((g) => {
        const lignes = positions.filter((l) => l.marche.groupe === g.id);
        if (lignes.length === 0) return null;
        return (
          <Fragment key={g.id}>
            <div role="row" className="border-b border-trait/60 pt-2 pb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-accent uppercase">
              <span role="cell">{g.libelle}</span>
            </div>
            {lignes.map((l) => (
              <Ligne key={l.marche.id} l={l} dense={dense} grille={grille} />
            ))}
          </Fragment>
        );
      })}
    </div>
  );
}

function Ligne({ l, dense, grille }: { l: LecturePosition; dense: boolean; grille: string }) {
  const extreme = estExtreme(l);
  return (
    <div
      role="row"
      className={`${grille} border-b border-l-2 border-b-trait/50 py-[0.35rem] pl-1.5 ${extreme ? 'border-l-accent bg-accent-doux/40' : 'border-l-transparent'}`}
    >
      <span role="cell" className="min-w-0">
        <span className={`block font-semibold ${dense ? 'truncate text-[0.78rem]' : 'text-[0.86rem] leading-tight'}`}>{l.marche.nom}</span>
        <span className={`block font-mono text-[0.64rem] text-encre-3 ${dense ? 'truncate' : ''}`}>
          {dense ? l.marche.contrat : l.variation == null ? l.marche.contrat : `${formaterContrats(l.variation)} sur la semaine`}
        </span>
      </span>
      <span role="cell" className="text-right text-[0.8rem] font-semibold tabular-nums">
        {formaterContrats(l.net)}
      </span>
      {dense && (
        <span role="cell" className="text-right text-[0.74rem] text-encre-2 tabular-nums">
          {l.variation == null ? '—' : formaterContrats(l.variation)}
        </span>
      )}
      <span role="cell" className="flex items-center justify-end gap-1.5">
        {l.indice == null ? (
          <span className="text-[0.74rem] text-encre-3" title={`${l.semaines} semaines de rapports : moins d’un an`}>
            —
          </span>
        ) : (
          <>
            {dense && <Jauge indice={l.indice} extreme={extreme} />}
            <span className={`w-7 text-right text-[0.78rem] tabular-nums ${extreme ? 'font-semibold text-accent' : 'text-encre-2'}`}>{l.indice}</span>
          </>
        )}
      </span>
    </div>
  );
}

/** Jauge 0–100 : les zones extrêmes en fond, un trait à la position. */
function Jauge({ indice, extreme }: { indice: number; extreme: boolean }) {
  return (
    <span className="relative block h-2 w-16 bg-trait/60" aria-hidden>
      <span className="absolute inset-y-0 left-0 bg-trait" style={{ width: `${SEUIL_EXTREME}%` }} />
      <span className="absolute inset-y-0 right-0 bg-trait" style={{ width: `${SEUIL_EXTREME}%` }} />
      <span className={`absolute -inset-y-0.5 w-[3px] ${extreme ? 'bg-accent' : 'bg-encre-2'}`} style={{ left: `calc(${indice}% - 1.5px)` }} />
    </span>
  );
}
