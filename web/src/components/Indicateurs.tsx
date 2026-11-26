/**
 * Derniers chiffres de la zone euro (séries de la BCE relevées par le collecteur) :
 * valeur, période, écart avec la précédente et l'année d'avant, petite courbe.
 * Un toucher sur une carte ouvre le graphique de la série (deux ans de mois).
 */
import { FAMILLES_SERIES, formaterEcart, formaterValeur, libelleEcartPrecedent, libellePeriode, lienSerie, lireSerie, nomSource, serieParId, type Lecture, type Observation, type Serie } from '@ecofi/shared/series';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';
import { Erreur, Feuille, Squelettes } from '@/components/ui';
import { GraphiqueSeries } from './GraphiqueSeries';

const HEURE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });

export type ChargementSeries = ReturnType<typeof useChargementSeries>;
/** Les séries de la liste des chiffres, chargées une fois pour la page (chiffres et mouvements). */
export const useChargementSeries = () => useChargement(() => api.series(), []);

export function Indicateurs({ chargement: { donnees, chargement, erreur, recharger } }: { chargement: ChargementSeries }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  /** Familles ouvertes ou fermées à la main ; absente : réglage par défaut. */
  const [familles, setFamilles] = useState<Record<string, boolean>>({});

  if (chargement && !donnees) return <Squelettes nombre={3} />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;

  const lectures = (donnees?.series ?? []).flatMap(({ id, observations }) => {
    const s = serieParId(id);
    const l = s ? lireSerie(s, observations) : null;
    return l ? [{ lecture: l, observations }] : [];
  });
  if (lectures.length === 0) {
    return <p className="text-[0.9rem] text-encre-3">Pas encore de chiffres : ils arrivent avec la prochaine collecte.</p>;
  }

  return (
    <>
      {FAMILLES_SERIES.map((f, i) => {
        const famille = lectures.filter((l) => l.lecture.serie.famille === f.id);
        if (famille.length === 0) return null;
        // Repliées par défaut sauf la première : avec 19 séries, les échéances arrivaient après près de quatre écrans.
        const deplie = familles[f.id] ?? i === 0;
        return (
          <section key={f.id} className="mb-3" aria-label={f.libelle}>
            <button
              type="button"
              onClick={() => setFamilles((o) => ({ ...o, [f.id]: !deplie }))}
              aria-expanded={deplie}
              className="flex w-full items-center gap-2 py-1.5 text-left"
            >
              <ChevronRight size={15} aria-hidden className={`shrink-0 text-encre-3 transition-transform ${deplie ? 'rotate-90' : ''}`} />
              <span className="text-[0.85rem] font-semibold text-encre-2">{f.libelle}</span>
              <span className="ml-auto shrink-0 text-xs text-encre-3 tabular-nums">
                {famille.length} série{famille.length > 1 ? 's' : ''}
              </span>
            </button>
            {deplie ? (
              <ul className="mt-1 grid gap-px overflow-hidden rounded-2xl border border-trait/70 bg-trait/70 shadow-carte sm:grid-cols-2">
                {famille.map(({ lecture, observations }) => (
                  <Carte key={lecture.serie.id} lecture={lecture} observations={observations} ouvrir={() => setOuverte(lecture.serie.id)} />
                ))}
              </ul>
            ) : (
              // Repliée : les derniers chiffres en une ligne, pour lire sans ouvrir.
              <p className="flex flex-wrap gap-x-3 gap-y-0.5 pl-[1.4rem] text-xs text-encre-3">
                {famille.map(({ lecture: { serie: s, derniere } }) => (
                  <span key={s.id} className="whitespace-nowrap">
                    {s.court} <span className="font-semibold text-encre tabular-nums">{formaterValeur(s, derniere.valeur)}</span>
                  </span>
                ))}
              </p>
            )}
          </section>
        );
      })}
      {donnees?.releveLe && (
        <p className="mt-2 text-xs text-encre-3">
          Portail de données de la BCE, FRED (clôtures de marché) et OFR (stress financier), relevé le {HEURE.format(new Date(donnees.releveLe))}.
        </p>
      )}
      <FeuilleGraphique lecture={lectures.find((l) => l.lecture.serie.id === ouverte)} fermer={() => setOuverte(null)} />
    </>
  );
}

function FeuilleGraphique({ lecture, fermer }: { lecture: { lecture: Lecture; observations: Observation[] } | undefined; fermer: () => void }) {
  const s = lecture?.lecture.serie;
  return (
    <Feuille ouverte={!!lecture} fermer={fermer} titre={s?.libelle ?? ''}>
      {lecture && s && (
        <>
          <p className="mb-3 text-[0.85rem] text-encre-3">{s.detail}</p>
          <GraphiqueSeries series={[{ serie: s, observations: lecture.observations }]} hauteur={210} />
          <a href={lienSerie(s)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[0.85rem] text-encre-2 underline decoration-trait underline-offset-4">
            {nomSource(s)} <ExternalLink size={13} aria-hidden />
          </a>
        </>
      )}
    </Feuille>
  );
}

function Carte({ lecture: { serie: s, derniere, precedente, ilYaUnAn }, observations, ouvrir }: { lecture: Lecture; observations: Observation[]; ouvrir: () => void }) {
  const changements = s.frequence === 'changements';
  return (
    <li className="bg-surface">
      <button
        type="button"
        onClick={ouvrir}
        className="group flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-2/60"
        title="Voir le graphique"
      >
        <span className="block min-w-0 flex-1">
          <span className="block text-[0.92rem] font-semibold leading-snug group-hover:text-accent">{s.libelle}</span>
          <span className="block text-xs text-encre-3">{s.detail}</span>
          <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
            <span className="text-[1.35rem] font-semibold tabular-nums leading-none">{formaterValeur(s, derniere.valeur)}</span>
            <span className="text-xs text-encre-3">{changements ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode)}</span>
          </span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-xs tabular-nums text-encre-2">
            {precedente && (
              <span>
                {formaterEcart(s, precedente.valeur, derniere.valeur)} <span className="text-encre-3">{changements ? `(avant ${formaterValeur(s, precedente.valeur)})` : libelleEcartPrecedent(s)}</span>
              </span>
            )}
            {ilYaUnAn && (
              <span>
                {formaterEcart(s, ilYaUnAn.valeur, derniere.valeur)} <span className="text-encre-3">sur un an</span>
              </span>
            )}
          </span>
        </span>
        {!changements && observations.length > 2 && <Courbe {...courbeDe(s, observations)} />}
      </button>
    </li>
  );
}

/** Petite courbe des observations gardées (deux ans de mois au plus). */
/** Petite courbe d'une série : deux ans de mois, ou un an de séances pour une série quotidienne. */
export function courbeDe(s: Serie, observations: Observation[]): { observations: Observation[]; libelle: string; duree: string } {
  const points = observations.slice(s.frequence === 'quotidienne' ? -260 : -25);
  return { observations: points, libelle: s.libelle, duree: s.frequence === 'quotidienne' ? `${points.length} séances` : `${points.length} mois` };
}

export function Courbe({ observations, libelle, duree, L = 84, H = 32 }: { observations: Observation[]; libelle: string; duree: string; L?: number; H?: number }) {
  const valeurs = observations.map((o) => o.valeur);
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  const etendue = max - min || 1;
  const points = valeurs.map((v, i) => `${((i / (valeurs.length - 1)) * L).toFixed(1)},${(H - 2 - ((v - min) / etendue) * (H - 4)).toFixed(1)}`);
  const dernier = points.at(-1)?.split(',') ?? ['0', '0'];
  return (
    <svg width={L} height={H} viewBox={`-2 0 ${L + 4} ${H}`} className="mt-1 shrink-0 text-accent" role="img" aria-label={`Évolution sur ${duree} : ${libelle}`}>
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={dernier[0]} cy={dernier[1]} r="2.2" fill="currentColor" />
    </svg>
  );
}
