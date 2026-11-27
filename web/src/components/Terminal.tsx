/** Barre d'état du mode terminal (grand écran). */
import { decalerJour, echeancesEntre } from '@ecofi/shared/calendrier';
import { ecartSurPeriode, HORIZONS } from '@ecofi/shared/carte';
import { formaterEcart, formaterValeur, libellePeriode, serieParId, type Observation, type Serie } from '@ecofi/shared/series';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'wouter';
import { depuis } from '@/lib/dates';
import { api, type EtatGeneral } from '@/services/api';
import { useMiseEnPage } from '@/stores';
import { Pastille } from './ui';

/** Aujourd'hui à Paris, AAAA-MM-JJ. */
const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

const JOUR_COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });

/**
 * Barre d'état en haut de l'écran (grand écran) : santé, fraîcheur, volume, derniers chiffres
 * (écart sur la période choisie : 1 J, 1 S, 1 M, 1 A) et prochaine échéance. État actualisé
 * toutes les 5 min, séries toutes les 30 min.
 */
export function BarreEtat() {
  const [etat, setEtat] = useState<EtatGeneral | null>(null);
  const [series, setSeries] = useState<{ serie: Serie; observations: Observation[] }[]>([]);
  const [, forcer] = useState(0);

  useEffect(() => {
    const charger = () => api.etat().then(setEtat, () => {});
    const chargerSeries = () =>
      api.series().then(
        (r) =>
          setSeries(
            r.series.flatMap(({ id, observations }) => {
              const serie = serieParId(id);
              return serie && observations.length > 0 ? [{ serie, observations }] : [];
            }),
          ),
        () => {},
      );
    void charger();
    void chargerSeries();
    const t = setInterval(charger, 5 * 60_000);
    const s = setInterval(chargerSeries, 30 * 60_000);
    const horloge = setInterval(() => forcer((n) => n + 1), 30_000);
    return () => {
      clearInterval(t);
      clearInterval(s);
      clearInterval(horloge);
    };
  }, []);

  const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date());
  const ancienne = etat?.derniereCollecte ? Date.now() - new Date(etat.derniereCollecte).getTime() > 4 * 3_600_000 : false;

  return createPortal(
    <div className="barre-terminal fixed inset-x-0 top-0 z-40 hidden h-8 items-center gap-4 border-b border-trait px-4 font-mono text-[0.7rem] whitespace-nowrap lg:flex">
      <span className="-ml-4 flex h-8 items-center bg-accent px-3 font-bold tracking-wider text-black tabular-nums">{heure}</span>
      {etat && (
        <>
          <Link
            href="/sources"
            title={`${etat.sources.ok} sources ok · ${etat.sources.vide} silencieuse(s) · ${etat.sources.limite} limitée(s) · ${etat.sources.panne} en panne`}
            className="flex shrink-0 items-center gap-1.5 hover:text-encre"
          >
            <Pastille etat={etat.sources.panne > 0 ? 'panne' : etat.sources.limite > 0 || etat.sources.vide > 0 ? 'vide' : 'ok'} />
            <span className="text-accent">SRC</span> {etat.sources.ok}
            {etat.sources.vide > 0 && ` · ${etat.sources.vide} sil.`}
            {etat.sources.limite > 0 && ` · ${etat.sources.limite} lim.`}
            {etat.sources.panne > 0 && ` · ${etat.sources.panne} panne`}
          </Link>
          <span className={`shrink-0 ${ancienne ? 'text-attention' : ''}`} title="Dernière collecte">
            <span className="text-accent">COLL</span> {depuis(etat.derniereCollecte)}
          </span>
          <span className="shrink-0 tabular-nums" title="Articles des dernières 24 h">
            <span className="text-accent">24H</span> {etat.articles24h}
          </span>
          <Link href="/briefing" className={`shrink-0 ${etat.briefingDuJour ? 'text-ok hover:underline' : 'text-encre-3 hover:underline'}`}>
            <span className="text-accent">BRIEF</span> {etat.briefingDuJour ? 'prêt' : 'attente'}
          </Link>
        </>
      )}
      {series.length > 0 && <Periode />}
      <Chiffres series={series} />
      <ProchaineEcheance />
    </div>,
    document.body,
  );
}

/** Choix de la période des écarts (mémorisé sur l'appareil). Des boutons, pas de raccourci clavier. */
function Periode() {
  const { periodeBarre, choisirPeriodeBarre } = useMiseEnPage();
  return (
    <div role="group" aria-label="Période des écarts" className="flex shrink-0 items-center gap-px border-l border-trait pl-3">
      {HORIZONS.map((h) => (
        <button
          key={h.id}
          type="button"
          aria-pressed={periodeBarre === h.id}
          onClick={() => choisirPeriodeBarre(h.id)}
          title={`Écarts ${h.libelle}`}
          className="h-5 px-1.5 font-semibold text-encre-3 hover:text-encre aria-pressed:bg-accent aria-pressed:text-black"
        >
          {h.court.replace(' ', '')}
        </button>
      ))}
    </div>
  );
}

/**
 * Derniers chiffres (marchés puis BCE), en ligne : ceux qui ne tiennent pas dans la largeur ne sont pas
 * montrés (la liste est rangée par importance). Écart sur la période choisie (`ecartSurPeriode` : une
 * série mensuelle sur une séance donne l'écart avec le mois précédent, la bulle le dit), sans
 * couleur : une hausse n'est ni bonne ni mauvaise en soi.
 */
function Chiffres({ series }: { series: { serie: Serie; observations: Observation[] }[] }) {
  const periode = useMiseEnPage((e) => e.periodeBarre);
  if (series.length === 0) return <span className="min-w-0 flex-1" />;
  return (
    <Link
      href="/chiffres"
      aria-label="Derniers chiffres (marchés, BCE), voir le détail"
      // Les chiffres qui ne tiennent pas entiers passent à la ligne, hors de la barre : jamais de chiffre coupé.
      className="flex h-8 min-w-0 flex-1 flex-wrap gap-x-3 overflow-hidden border-l border-trait pl-3"
    >
      {series.map(({ serie: s, observations }) => {
        const derniere = observations.at(-1)!;
        const e = ecartSurPeriode(s, observations, periode);
        const ecart = e ? formaterEcart(s, e.de.valeur, e.a.valeur) : '';
        const quand = s.frequence === 'changements' ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode);
        const titre = `${s.libelle} : ${formaterValeur(s, derniere.valeur)}, ${quand}${e ? ` (${ecart} ${e.libelle}, depuis ${formaterValeur(s, e.de.valeur)} le ${libellePeriode(e.de.periode)})` : ''}`;
        return (
          <span key={s.id} title={titre} className="flex shrink-0 items-baseline gap-1 leading-8 hover:text-encre">
            <span className="text-accent uppercase">{s.court}</span>
            <span className="font-semibold text-encre tabular-nums">{formaterValeur(s, derniere.valeur).replace(' %', '%')}</span>
            {ecart && ecart !== '=' && (
              <span className="text-[0.66rem] text-encre-3 tabular-nums">
                {ecart.startsWith('+') ? '▲' : '▼'}
                {ecart.slice(1).replace(' pt', '')}
              </span>
            )}
          </span>
        );
      })}
    </Link>
  );
}

/** Prochaine échéance du calendrier (60 jours au plus). */
function ProchaineEcheance() {
  const jour = aujourdhui();
  const e = echeancesEntre(jour, decalerJour(jour, 60))[0];
  if (!e) return null;
  const quand = e.date === jour ? 'Aujourd’hui' : e.date === decalerJour(jour, 1) ? 'Demain' : JOUR_COURT.format(new Date(`${e.date}T00:00:00Z`));
  return (
    <Link
      href="/calendrier"
      title={`Prochaine échéance : ${e.institution}, ${e.libelle}${e.verifie ? '' : ' (date à vérifier)'}`}
      className="hidden max-w-[18rem] min-w-0 shrink items-baseline gap-1.5 border-l border-trait pl-4 hover:text-encre xl:flex"
    >
      <span className={`shrink-0 font-semibold uppercase tabular-nums ${e.date === jour ? 'text-accent' : 'text-encre'}`}>{quand}</span>
      {/* Sous 1536 px, l'institution seule : la place va aux chiffres ; l'objet reste dans la bulle. */}
      <span className="truncate">
        {e.institution}
        <span className="hidden 2xl:inline"> · {e.libelle}</span>
        {!e.verifie && ' ?'}
      </span>
    </Link>
  );
}
