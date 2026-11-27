/**
 * Chiffres en mode terminal (grand écran) :
 *   gauche : les chiffres (FRED, BCE) en tableau dense (dernier, période, écart, un an, courbe) ;
 *   droite : six onglets. « Graphique » : les séries choisies (un clic sur une série l’affiche
 *            seule, « + » la superpose), puis la description des séries tracées. « Mouvements » :
 *            les séries classées en écarts-types, et ce que le fil en dit (Mouvements). « Carte » :
 *            les séries en tuiles colorées selon leur variation (CarteThermique). « Courbe des
 *            taux » : Treasuries ou AAA zone euro, à plusieurs dates (CourbesTaux). « Banques
 *            centrales » : taux directeurs et cycle (BanquesCentrales). « Positionnement » : les
 *            spéculateurs sur 21 marchés à terme, CFTC (Positionnement).
 */
import { FAMILLES_SERIES, formaterEcart, formaterValeur, libelleEcartPrecedent, libellePeriode, libellePrecedente, lienSerie, lireSerie, nomSource, serieParId, sigleSource, type Observation } from '@ecofi/shared/series';
import { ExternalLink, Plus } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';
import { GraphiqueSeries, MAX_SERIES, TRACES } from './GraphiqueSeries';
import { BanquesCentrales } from './BanquesCentrales';
import { CarteThermique } from './CarteThermique';
import { Mouvements } from './Mouvements';
import { Positionnement } from './Positionnement';
import { CourbesTaux } from './CourbesTaux';
import { Courbe, courbeDe } from './Indicateurs';

/**
 * Grille du tableau des chiffres : au graphique, libellé, dernier, écart, puis un an et courbe à
 * partir de 1280 px. En dessous, la colonne « 1 an » cède sa place au libellé (il passait sur trois
 * lignes à 1024 px) ; l'écart sur un an reste dans la bulle du dernier chiffre.
 */
const GRILLE_CHIFFRES =
  'grid grid-cols-[1.1rem_minmax(0,1fr)_5.6rem_3.7rem] xl:grid-cols-[1.1rem_minmax(0,1fr)_5.6rem_3.9rem_3.9rem_3.5rem] items-center gap-x-2';

type DonneesSeries = { series: { id: string; observations: Observation[] }[]; releveLe: string | null };

const HEURE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });

export function ChiffresTerminal() {
  const chargementSeries = useChargement(() => api.series(), []);
  const [choisies, setChoisies] = useState<string[]>(['ipch', 'ipch-sous-jacente']);
  const tracees = choisies.flatMap((id) => {
    const serie = serieParId(id);
    const obs = chargementSeries.donnees?.series.find((x) => x.id === id)?.observations;
    return serie && obs?.length ? [{ serie, observations: obs }] : [];
  });
  const [vue, setVue] = useState<'series' | 'mouvements' | 'carte' | 'courbes' | 'banques' | 'positions'>('series');
  // Choisir une série ramène au graphique des séries.
  const choisir = (id: string) => {
    setChoisies([id]);
    setVue('series');
  };
  const superposer = (id: string) => {
    setChoisies((c) => (c.includes(id) ? (c.length > 1 ? c.filter((x) => x !== id) : c) : c.length < MAX_SERIES ? [...c, id] : c));
    setVue('series');
  };

  return (
    <div className="grid h-[calc(100dvh-2rem)] grid-cols-[23rem_minmax(0,1fr)] xl:grid-cols-[minmax(24rem,30rem)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden">
      <aside className="min-h-0 overflow-y-auto border-r border-trait" aria-label="Derniers chiffres">
        <Chiffres chargement={chargementSeries} choisies={choisies} choisir={choisir} superposer={superposer} />
      </aside>

      <section
        className="flex min-h-0 min-w-0 flex-col overflow-y-auto"
        aria-label={vue === 'courbes' ? 'Courbe des taux' : vue === 'banques' ? 'Banques centrales' : vue === 'positions' ? 'Positionnement' : vue === 'mouvements' ? 'Mouvements' : vue === 'carte' ? 'Carte thermique' : 'Graphique des séries'}
      >
        <div className="bandeau flex h-8 shrink-0 items-center gap-3 px-3">
          <div role="tablist" aria-label="Vue" className="flex h-full items-stretch gap-3">
            {(
              [
                ['series', 'Graphique'],
                ['mouvements', 'Mouvements'],
                ['carte', 'Carte'],
                ['courbes', 'Courbe des taux'],
                ['banques', 'Banques centrales'],
                ['positions', 'Positionnement'],
              ] as const
            ).map(([id, libelle]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={vue === id}
                onClick={() => setVue(id)}
                className={`border-b-2 font-semibold uppercase ${vue === id ? 'border-[var(--bandeau-encre)]' : 'border-transparent opacity-55 hover:opacity-90'}`}
              >
                {libelle}
              </button>
            ))}
          </div>
          {vue === 'series' && (
            <span className="truncate font-normal text-[var(--bandeau-encre)] opacity-60">
              {tracees.length > 0 && `${tracees.map((t) => t.serie.court).join(' · ')} · `}
              {tracees.length < MAX_SERIES ? '« + » pour superposer' : `${MAX_SERIES} séries au plus`}
            </span>
          )}
        </div>
        {vue === 'courbes' ? (
          <div className="pb-4">
            <CourbesTaux dense hauteur={380} />
          </div>
        ) : vue === 'mouvements' ? (
          <div className="pb-4">
            <Mouvements series={chargementSeries.donnees?.series ?? []} dense />
          </div>
        ) : vue === 'carte' ? (
          <div className="pb-4">
            <CarteThermique series={chargementSeries.donnees?.series ?? []} dense choisir={choisir} />
          </div>
        ) : vue === 'positions' ? (
          <div className="pb-4">
            <Positionnement dense />
          </div>
        ) : vue === 'banques' ? (
          <div className="pb-4">
            <BanquesCentrales dense />
          </div>
        ) : tracees.length > 0 ? (
          <>
            <div className="px-3 pt-2 pb-1">
              <GraphiqueSeries series={tracees} hauteur={420} retirer={(id) => superposer(id)} dense />
            </div>
            <ul className="mt-2 border-t border-trait">
              {tracees.map(({ serie: s }, rang) => (
                <li key={s.id} className="flex items-baseline gap-2.5 border-b border-trait/60 px-3 py-2 text-[0.82rem]">
                  <svg width="14" height="8" aria-hidden className="shrink-0">
                    <line x1="0" y1="4" x2="14" y2="4" stroke={TRACES[rang]?.couleur} strokeWidth="2.2" strokeDasharray={TRACES[rang]?.tirets} />
                  </svg>
                  <span className="min-w-0 flex-1">
                    <strong className="font-semibold">{s.libelle}</strong> <span className="text-encre-2">· {s.detail}</span>
                  </span>
                  <a href={lienSerie(s)} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 font-mono text-[0.66rem] tracking-wider text-encre-3 uppercase hover:text-accent">
                    {sigleSource(s)} <ExternalLink size={11} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          !chargementSeries.chargement && <p className="px-3 py-4 text-[0.85rem] text-encre-3">Choisissez une série à gauche pour l’afficher.</p>
        )}
      </section>
    </div>
  );
}

/** Chiffres en tableau : une ligne par série, sans couleur sur les écarts (une hausse n'est ni bonne ni mauvaise). */
function Chiffres({
  chargement: { donnees, chargement, erreur, recharger },
  choisies,
  choisir,
  superposer,
}: {
  chargement: { donnees: DonneesSeries | null | undefined; chargement: boolean; erreur: string | null | undefined; recharger: () => void };
  choisies: string[];
  choisir: (id: string) => void;
  superposer: (id: string) => void;
}) {
  const lectures = (donnees?.series ?? []).flatMap(({ id, observations }) => {
    const s = serieParId(id);
    const l = s ? lireSerie(s, observations) : null;
    return l ? [{ lecture: l, observations }] : [];
  });

  return (
    <section aria-labelledby="titre-chiffres">
      <h2 id="titre-chiffres" className="bandeau flex items-baseline justify-between px-3 py-1.5">
        Chiffres <span className="font-normal text-[var(--bandeau-encre)] opacity-60">BCE · FRED · OCDE · clôtures</span>
      </h2>
      <div
        aria-hidden
        className={`${GRILLE_CHIFFRES} border-b border-trait bg-surface-2 px-3 py-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}
      >
        <span />
        <span>Série</span>
        <span className="text-right">Dernier</span>
        <span className="text-right">Préc.</span>
        <span className="hidden text-right xl:block">1 an</span>
        <span className="hidden xl:block" />
      </div>
      {chargement && !donnees && <p className="px-3 py-3 font-mono text-[0.72rem] text-encre-3 uppercase">Chargement…</p>}
      {erreur && (
        <p className="px-3 py-3 text-[0.8rem] text-panne">
          {erreur}{' '}
          <button className="underline" onClick={recharger}>
            Réessayer
          </button>
        </p>
      )}
      {donnees && lectures.length === 0 && <p className="px-3 py-3 text-[0.8rem] text-encre-3">Pas encore de chiffres : ils arrivent avec la prochaine collecte.</p>}
      <ul>
        {lectures.map(({ lecture: { serie: s, derniere, precedente, ilYaUnAn }, observations }, i) => {
          const changements = s.frequence === 'changements';
          const rang = choisies.indexOf(s.id);
          // Les séries arrivent dans l'ordre de SERIES, rangées par famille : un titre à chaque changement.
          const nouvelleFamille = i === 0 || lectures[i - 1]?.lecture.serie.famille !== s.famille;
          return (
            <Fragment key={s.id}>
            {nouvelleFamille && (
              <li className="border-b border-trait/60 bg-surface-2/50 px-3 pt-2 pb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-accent uppercase">
                {FAMILLES_SERIES.find((f) => f.id === s.famille)?.libelle}
              </li>
            )}
            <li
              className={`${GRILLE_CHIFFRES} border-b border-l-2 border-b-trait/60 py-[0.35rem] pr-3 pl-1.5 hover:bg-surface-2/70 ${rang >= 0 ? 'border-l-accent bg-accent-doux/60' : 'border-l-transparent'}`}
            >
              <button
                type="button"
                onClick={() => superposer(s.id)}
                aria-pressed={rang >= 0}
                aria-label={rang >= 0 ? `Retirer ${s.libelle} du graphique` : `Superposer ${s.libelle} au graphique`}
                title={rang >= 0 ? 'Retirer du graphique' : 'Superposer au graphique'}
                className="flex h-5 w-5 items-center justify-center text-encre-3 hover:text-accent"
              >
                {rang >= 0 ? (
                  <svg width="14" height="8" aria-hidden>
                    <line x1="0" y1="4" x2="14" y2="4" stroke={TRACES[rang]?.couleur} strokeWidth="2.2" strokeDasharray={TRACES[rang]?.tirets} />
                  </svg>
                ) : (
                  <Plus size={13} />
                )}
              </button>
              <div className="group min-w-0">
                <button type="button" onClick={() => choisir(s.id)} title={`${s.detail} · afficher seule au graphique`} className="block w-full text-left">
                  <span className="block text-[0.82rem] leading-tight font-semibold group-hover:text-accent xl:truncate">{s.libelle}</span>
                </button>
                <span className="flex items-center gap-1 font-mono text-[0.64rem] text-encre-3 uppercase">
                  <span className="truncate">{changements ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode)}</span>
                  <a
                    href={lienSerie(s)}
                    target="_blank"
                    rel="noreferrer"
                    title={nomSource(s)}
                    aria-label={`${s.libelle} : ${nomSource(s)}`}
                    className="opacity-0 group-hover:opacity-100 hover:text-accent focus:opacity-100"
                  >
                    <ExternalLink size={10} />
                  </a>
                </span>
              </div>
              <span
                className="text-right font-mono text-[0.86rem] font-semibold whitespace-nowrap text-accent tabular-nums"
                title={ilYaUnAn ? `Sur un an : ${formaterEcart(s, ilYaUnAn.valeur, derniere.valeur)} (un an avant : ${formaterValeur(s, ilYaUnAn.valeur)})` : undefined}
              >
                {formaterValeur(s, derniere.valeur)}
              </span>
              <span
                className="text-right font-mono text-[0.72rem] text-encre-2 tabular-nums"
                title={precedente ? `${libellePrecedente(s).replace(/^./, (c) => c.toUpperCase())} : ${formaterValeur(s, precedente.valeur)} (${libelleEcartPrecedent(s)})` : undefined}
              >
                {precedente ? formaterEcart(s, precedente.valeur, derniere.valeur) : '—'}
              </span>
              <span className="hidden text-right font-mono text-[0.72rem] text-encre-2 tabular-nums xl:block" title={ilYaUnAn ? `Un an avant : ${formaterValeur(s, ilYaUnAn.valeur)}` : undefined}>
                {ilYaUnAn ? formaterEcart(s, ilYaUnAn.valeur, derniere.valeur) : '—'}
              </span>
              <span className="hidden justify-end xl:flex">{!changements && observations.length > 2 && <Courbe {...courbeDe(s, observations)} L={52} H={18} />}</span>
            </li>
            </Fragment>
          );
        })}
      </ul>
      {donnees?.releveLe && <p className="px-3 pt-2 font-mono text-[0.64rem] text-encre-3 uppercase">Relevé le {HEURE.format(new Date(donnees.releveLe))}</p>}
    </section>
  );
}
