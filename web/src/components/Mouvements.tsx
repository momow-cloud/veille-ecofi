/**
 * Mouvements : les séries classées par l'ampleur de leur dernière variation, en écarts-types de
 * leurs variations habituelles (`@ecofi/shared/mouvements`). Une ligne s'ouvre sur « Pourquoi ça a
 * bougé » : les articles du fil qui citent la série autour du mouvement. Rien n'est expliqué par
 * l'outil : on montre ce que disent les sources, et on dit quand elles ne disent rien.
 * Pas de couleur de jugement : la barre dit le sens et l'ampleur, l'accent marque le hors-norme.
 */
import { classerMouvements, formaterScore, horsNorme, SEUIL_HORS_NORME, type Mouvement } from '@ecofi/shared/mouvements';
import { formaterEcart, formaterValeur, libelleEcartPrecedent, libellePeriode, type Observation } from '@ecofi/shared/series';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { depuis } from '@/lib/dates';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';

/** Échelle de la barre : au-delà de 4 écarts-types, elle est pleine. */
const ECHELLE = 4;
/** Lignes montrées d'emblée sur téléphone. */
const APERCU = 6;

/** « 24/11 » pour une séance de l'année, « oct. 2026 » pour un mois. */
const quand = (periode: string) => (periode.length === 10 ? libellePeriode(periode).slice(0, 5) : libellePeriode(periode));

export function Mouvements({ series, dense = false }: { series: { id: string; observations: Observation[] }[]; dense?: boolean }) {
  const mouvements = classerMouvements(series);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [tout, setTout] = useState(dense);
  if (mouvements.length === 0) return <p className={`${dense ? 'px-3 py-3' : ''} text-[0.85rem] text-encre-3`}>Pas encore assez d’historique pour classer les mouvements.</p>;
  const nbHorsNorme = mouvements.filter((m) => horsNorme(m)).length;
  const montres = tout ? mouvements : mouvements.slice(0, APERCU);

  return (
    <div className={dense ? 'pt-2' : ''}>
      <p className={`text-encre-2 ${dense ? 'px-3 font-mono text-[0.68rem] uppercase' : 'text-[0.84rem]'}`}>
        {nbHorsNorme === 0 ? 'Aucun mouvement hors norme' : `${nbHorsNorme} mouvement${nbHorsNorme > 1 ? 's' : ''} hors norme`}{' '}
        <span className="text-encre-3 normal-case">
          (au moins {SEUIL_HORS_NORME} σ ; référence : 250 séances ou 60 mois)
        </span>
      </p>
      <ul className={`mt-2 ${dense ? 'border-t border-trait font-mono' : ''}`}>
        {montres.map((m) => (
          <Ligne key={m.serie.id} m={m} dense={dense} ouvert={ouvert === m.serie.id} basculer={() => setOuvert((o) => (o === m.serie.id ? null : m.serie.id))} />
        ))}
      </ul>
      {!tout && mouvements.length > APERCU && (
        <button type="button" onClick={() => setTout(true)} aria-expanded={false} className="mt-2 inline-flex items-center gap-1 text-[0.82rem] font-medium text-accent">
          <ChevronRight size={14} aria-hidden /> Toutes les séries ({mouvements.length})
        </button>
      )}
      <p className={`mt-3 text-encre-3 ${dense ? 'px-3 font-mono text-[0.66rem]' : 'text-xs'}`}>
        Écart à la moyenne des variations, en écarts-types (σ) : rendement pour un prix ou un indice, écart en points pour un taux. Ouvrir une ligne : ce
        que le fil en dit.
      </p>
    </div>
  );
}

function Ligne({ m, dense, ouvert, basculer }: { m: Mouvement; dense: boolean; ouvert: boolean; basculer: () => void }) {
  const fort = horsNorme(m);
  const largeur = `${(Math.min(Math.abs(m.score), ECHELLE) / ECHELLE) * 50}%`;
  const grille = dense
    ? 'grid grid-cols-[0.9rem_minmax(0,1fr)_4.6rem_4.4rem_6rem_3.4rem] items-center gap-x-2'
    : 'grid grid-cols-[0.9rem_minmax(0,1fr)_4.4rem_3.4rem] items-center gap-x-2';
  const Chevron = ouvert ? ChevronDown : ChevronRight;
  return (
    <li className={`border-b border-trait/60 ${fort ? 'border-l-2 border-l-accent bg-accent-doux/40' : 'border-l-2 border-l-transparent'}`}>
      <button
        type="button"
        onClick={basculer}
        aria-expanded={ouvert}
        className={`${grille} w-full py-[0.4rem] pr-3 pl-1.5 text-left hover:bg-surface-2/70`}
        title={`${m.serie.libelle} : ${formaterValeur(m.serie, m.de.valeur)} → ${formaterValeur(m.serie, m.a.valeur)}, ${libelleEcartPrecedent(m.serie)}`}
      >
        <Chevron size={13} aria-hidden className="text-encre-3" />
        <span className="min-w-0">
          <span className={`block font-semibold ${dense ? 'truncate text-[0.78rem]' : 'text-[0.86rem] leading-tight'}`}>{m.serie.libelle}</span>
          {!dense && (
            <span className="block font-mono text-[0.66rem] text-encre-3">
              {quand(m.a.periode)}
            </span>
          )}
        </span>
        <span className="text-right text-[0.8rem] font-semibold tabular-nums">{formaterEcart(m.serie, m.de.valeur, m.a.valeur)}</span>
        {dense && <span className="text-right text-[0.7rem] whitespace-nowrap text-encre-3 tabular-nums">{quand(m.a.periode)}</span>}
        {dense && (
          <span className="relative block h-2 bg-trait/60" aria-hidden>
            <span className="absolute inset-y-0 left-1/2 w-px bg-encre-3" />
            <span className={`absolute inset-y-0 ${fort ? 'bg-accent' : 'bg-encre-3'}`} style={m.score >= 0 ? { left: '50%', width: largeur } : { right: '50%', width: largeur }} />
          </span>
        )}
        <span className={`text-right text-[0.78rem] tabular-nums ${fort ? 'font-semibold text-accent' : 'text-encre-2'}`}>{formaterScore(m.score)}</span>
      </button>
      {ouvert && <PourquoiCaABouge m={m} dense={dense} />}
    </li>
  );
}

/** Articles du fil autour du mouvement ; aucun : on le dit, sans hypothèse. */
function PourquoiCaABouge({ m, dense }: { m: Mouvement; dense: boolean }) {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.articlesMouvement(m.serie.id, m.a.periode), [m.serie.id, m.a.periode]);
  const texte = dense ? 'text-[0.74rem]' : 'text-[0.84rem]';
  return (
    <div className={`pr-3 pb-2.5 pl-6 ${dense ? 'font-sans' : ''}`}>
      <p className="mb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase">Ce que le fil en dit</p>
      {chargement && !donnees && <p className={`${texte} text-encre-3`}>Recherche…</p>}
      {erreur && (
        <p className={`${texte} text-panne`}>
          {erreur}{' '}
          <button className="underline" onClick={recharger}>
            Réessayer
          </button>
        </p>
      )}
      {donnees && donnees.articles.length === 0 && (
        <p className={`${texte} text-encre-3`}>Aucun article du fil ne cite cette série {m.a.periode.length === 10 ? 'autour du' : 'en'} {quand(m.a.periode)}. Pas de cause rapportée.</p>
      )}
      {donnees && donnees.articles.length > 0 && (
        <ul className="space-y-1.5">
          {donnees.articles.map((a) => (
            <li key={a.id} className={`${texte} leading-snug`}>
              <a href={a.url} target="_blank" rel="noreferrer" className="group inline hover:text-accent">
                {a.sujet?.titre ?? a.titre}
                <ExternalLink size={11} aria-hidden className="ml-1 inline opacity-50 group-hover:opacity-100" />
              </a>
              <span className="block font-mono text-[0.64rem] text-encre-3">
                {a.sourceNom} · {depuis(a.publieLe)}
                {a.sujet && a.sujet.nbSources > 1 ? ` · ${a.sujet.nbSources} sources` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
