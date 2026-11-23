/** Barre d'état du mode terminal (grand écran). */
import { decalerJour, echeancesEntre } from '@ecofi/shared/calendrier';
import { formaterEcart, formaterValeur, libellePeriode, lireSerie, serieParId, type Lecture } from '@ecofi/shared/series';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'wouter';
import { depuis } from '@/lib/dates';
import { api, type EtatGeneral } from '@/services/api';
import { Pastille } from './ui';

/** Aujourd'hui à Paris, AAAA-MM-JJ. */
const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

const JOUR_COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });

/**
 * Barre d'état en haut de l'écran (grand écran) : santé, fraîcheur, volume, derniers chiffres
 * de la BCE et prochaine échéance. État actualisé toutes les 5 min, séries toutes les 30 min.
 */
export function BarreEtat() {
  const [etat, setEtat] = useState<EtatGeneral | null>(null);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [, forcer] = useState(0);

  useEffect(() => {
    const charger = () => api.etat().then(setEtat, () => {});
    const chargerSeries = () =>
      api.series().then(
        (r) =>
          setLectures(
            r.series.flatMap(({ id, observations }) => {
              const s = serieParId(id);
              const l = s ? lireSerie(s, observations) : null;
              return l ? [l] : [];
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
    <div className="fixed inset-x-0 top-0 z-40 hidden h-8 items-center gap-5 border-b border-trait bg-surface-2/95 px-4 text-[0.76rem] whitespace-nowrap text-encre-2 backdrop-blur lg:flex">
      <span className="font-semibold text-encre tabular-nums">{heure}</span>
      {etat && (
        <>
          <Link href="/sources" className="flex shrink-0 items-center gap-1.5 hover:text-encre">
            <Pastille etat={etat.sources.panne > 0 ? 'panne' : etat.sources.limite > 0 || etat.sources.vide > 0 ? 'vide' : 'ok'} />
            {etat.sources.ok} sources ok{etat.sources.vide > 0 && ` · ${etat.sources.vide} silencieuse${etat.sources.vide > 1 ? 's' : ''}`}
            {etat.sources.limite > 0 && ` · ${etat.sources.limite} limitée${etat.sources.limite > 1 ? 's' : ''}`}
            {etat.sources.panne > 0 && ` · ${etat.sources.panne} en panne`}
          </Link>
          <span className={`shrink-0 ${ancienne ? 'text-attention' : ''}`}>Collecte {depuis(etat.derniereCollecte)}</span>
          <span className="shrink-0 tabular-nums">{etat.articles24h} articles en 24 h</span>
          <Link href="/briefing" className={`shrink-0 ${etat.briefingDuJour ? 'text-ok hover:underline' : 'text-encre-3 hover:underline'}`}>
            Briefing {etat.briefingDuJour ? 'prêt' : 'en attente'}
          </Link>
        </>
      )}
      <Chiffres lectures={lectures} />
      <ProchaineEcheance />
    </div>,
    document.body,
  );
}

/**
 * Derniers chiffres de la BCE, en ligne : ceux qui ne tiennent pas dans la largeur ne sont pas
 * montrés (la liste est rangée par importance). Écart avec la valeur précédente, sans couleur :
 * une hausse n'est ni bonne ni mauvaise en soi.
 */
function Chiffres({ lectures }: { lectures: Lecture[] }) {
  if (lectures.length === 0) return <span className="min-w-0 flex-1" />;
  return (
    <Link
      href="/calendrier"
      aria-label="Derniers chiffres de la BCE, voir le détail"
      // Les chiffres qui ne tiennent pas entiers passent à la ligne, hors de la barre : jamais de chiffre coupé.
      className="flex h-8 min-w-0 flex-1 flex-wrap gap-x-3 overflow-hidden border-l border-trait pl-3"
    >
      {lectures.map(({ serie: s, derniere, precedente }) => {
        const ecart = precedente ? formaterEcart(s, precedente.valeur, derniere.valeur) : '';
        const quand = s.frequence === 'changements' ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode);
        const titre = `${s.libelle} : ${formaterValeur(s, derniere.valeur)}, ${quand}${precedente ? ` (${ecart} ${s.frequence === 'changements' ? 'à la dernière décision' : 'sur un mois'})` : ''}`;
        return (
          <span key={s.id} title={titre} className="flex shrink-0 items-baseline gap-1 leading-8 hover:text-encre">
            <span className="text-encre-3">{s.court}</span>
            <span className="font-semibold text-encre tabular-nums">{formaterValeur(s, derniere.valeur).replace(' %', '%')}</span>
            {ecart && ecart !== '=' && (
              <span className="font-mono text-[0.68rem] text-encre-3 tabular-nums">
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
      <span className={`shrink-0 font-semibold tabular-nums ${e.date === jour ? 'text-accent' : 'text-encre'}`}>{quand}</span>
      {/* Sous 1536 px, l'institution seule : la place va aux chiffres ; l'objet reste dans la bulle. */}
      <span className="truncate">
        {e.institution}
        <span className="hidden 2xl:inline"> · {e.libelle}</span>
        {!e.verifie && ' ?'}
      </span>
    </Link>
  );
}
