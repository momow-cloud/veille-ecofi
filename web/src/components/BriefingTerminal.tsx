/**
 * Briefing en mode terminal (grand écran) :
 *   gauche : les briefings précédents, par date ;
 *   centre : le briefing, section par section, sources regroupées en fin de puce ;
 *   droite : sommaire (points par section), échéances des sept prochains jours, sources citées.
 */
import { decalerJour, ECHEANCES } from '@ecofi/shared/calendrier';
import { Link } from 'wouter';
import { AbonnementCourriel } from '@/components/AbonnementCourriel';
import { AvisIa, cleAvis } from '@/components/AvisIa';
import { Markdown } from '@/components/ui';
import { depuis } from '@/lib/dates';
import { sectionsBriefing, sourcesCitees } from '@/lib/markdown';
import type { Briefing } from '@/services/types';

const enDate = (jour: string) => new Date(`${jour}T00:00:00Z`);
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const jourCourt = (jour: string) => JOUR.format(enDate(jour)).replace('.', '');

export function BriefingTerminal({ briefing, dates }: { briefing: Briefing; dates: string[] }) {
  const sections = sectionsBriefing(briefing.contenu);
  const sources = sourcesCitees(briefing.contenu);
  const jour = aujourdhui();
  const echeances = ECHEANCES.filter((e) => e.date >= jour && e.date <= decalerJour(jour, 7)).sort((a, b) => a.date.localeCompare(b.date));
  const ancre = (i: number) => `section-${i}`;
  const aller = (i: number) => document.getElementById(ancre(i))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="grid h-[calc(100dvh-2rem)] grid-cols-[8.5rem_minmax(0,1fr)_15rem] grid-rows-[minmax(0,1fr)] overflow-hidden xl:grid-cols-[9.5rem_minmax(0,1fr)_18rem]">
      <nav className="min-h-0 overflow-y-auto border-r border-trait" aria-labelledby="titre-archives">
        <h2 id="titre-archives" className="bandeau sticky top-0 z-10 px-3 py-1.5">
          Briefings
        </h2>
        <ul>
          {dates.map((d) => (
            <li key={d}>
              <Link
                href={`/briefing/${d}`}
                aria-current={d === briefing.date ? 'page' : undefined}
                className="block border-b border-l-2 border-b-trait/60 border-l-transparent px-2.5 py-[0.4rem] font-mono text-[0.74rem] text-encre-2 tabular-nums hover:bg-surface-2/70 hover:text-accent aria-[current=page]:border-l-accent aria-[current=page]:bg-accent-doux aria-[current=page]:font-bold aria-[current=page]:text-accent"
              >
                {d === jour ? 'AUJ.' : jourCourt(d)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="min-h-0 min-w-0 overflow-y-auto" aria-labelledby="titre-briefing">
        <header className="sticky top-0 z-10 flex items-baseline gap-3 border-b border-trait bg-fond/95 px-6 py-2 backdrop-blur-sm">
          <h1 id="titre-briefing" className="font-texte text-[1.15rem] font-semibold first-letter:uppercase">
            {LONG.format(enDate(briefing.date))}
          </h1>
          <span className="ml-auto font-mono text-[0.66rem] tracking-wider whitespace-nowrap text-encre-3 uppercase tabular-nums">
            {briefing.nbArticles} articles · {sources.length} sources citées · généré {depuis(briefing.creeLe)}
          </span>
        </header>
        <article className="px-6 pt-5 pb-10">
          {sections.map((s, i) => (
            <div key={i} id={ancre(i)} className="scroll-mt-12">
              <Markdown source={s.source} sourcesEnFin className={i > 0 ? 'mt-8' : ''} />
            </div>
          ))}
          <div className="mt-8 max-w-[68ch]">
            <AvisIa type="briefing" cle={cleAvis('briefing', briefing.date, briefing.creeLe)} detail={briefing.date} modele={briefing.modele} contenu={briefing.contenu} />
          </div>
          <p className="mt-8 max-w-[68ch] border-t border-trait pt-3 font-mono text-[0.66rem] tracking-wider text-encre-3 uppercase">
            Rédigé à partir de titres et chapôs · vérifier à la source avant de citer
          </p>
          <div className="max-w-[68ch]">
            <AbonnementCourriel />
          </div>
        </article>
      </section>

      <aside className="min-h-0 overflow-y-auto border-l border-trait">
        <h2 className="bandeau px-3 py-1.5">Sommaire</h2>
        <ul className="py-1">
          {sections.map((s, i) =>
            s.titre ? (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => aller(i)}
                  className="flex w-full items-baseline gap-2 px-3 py-[0.3rem] text-left text-[0.8rem] text-encre-2 hover:bg-surface-2/70 hover:text-accent"
                >
                  <span className="min-w-0 flex-1 truncate">{s.titre}</span>
                  {s.points > 0 && <span className="font-mono text-[0.68rem] text-encre-3 tabular-nums">{s.points}</span>}
                </button>
              </li>
            ) : null,
          )}
        </ul>

        <h2 className="bandeau px-3 py-1.5">
          <Link href="/calendrier" className="hover:text-accent">
            Sept prochains jours
          </Link>
        </h2>
        {echeances.length === 0 ? (
          <p className="px-3 py-2 text-[0.78rem] text-encre-3">Aucune échéance au calendrier.</p>
        ) : (
          <ul className="py-1">
            {echeances.map((e) => (
              <li key={`${e.date}-${e.institution}-${e.libelle}`} className="grid grid-cols-[3.6rem_minmax(0,1fr)] gap-x-2 px-3 py-[0.3rem] text-[0.76rem] leading-snug">
                <time dateTime={e.date} className={`font-mono text-[0.7rem] tabular-nums ${e.date === jour ? 'font-bold text-accent' : 'text-encre-3'}`}>
                  {e.date === jour ? 'AUJ.' : jourCourt(e.date)}
                </time>
                <span className="min-w-0 text-encre-2">
                  <span className="font-semibold text-encre">{e.institution}</span> {e.libelle}
                  {!e.verifie && <span className="ml-1 font-mono text-[0.6rem] font-semibold tracking-wider text-attention uppercase">à vérifier</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        {sources.length > 0 && (
          <>
            <h2 className="bandeau px-3 py-1.5">Sources citées</h2>
            <ul className="py-1">
              {sources.map((s) => (
                <li key={s.nom} className="flex items-baseline gap-2 px-3 py-[0.2rem] text-[0.76rem] text-encre-2">
                  <span className="min-w-0 flex-1 truncate" title={s.nom}>
                    {s.nom}
                  </span>
                  <span className="font-mono text-[0.68rem] text-encre-3 tabular-nums">{s.citations}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
