/**
 * Derniers chiffres de la zone euro (séries de la BCE), puis calendrier des échéances
 * (réunions de banques centrales, publications, résultats, budget).
 * Tenu à la main dans `shared/src/calendrier.ts` : aucune source ne le publie en RSS.
 * À venir d'abord, par mois ; les quinze derniers jours ensuite, atténués.
 */
import { CALENDRIERS_OFFICIELS, decalerJour, ECHEANCES, LIBELLES_TYPES_ECHEANCE, type Echeance } from '@ecofi/shared/calendrier';
import { LIBELLES_REGIONS } from '@ecofi/shared/constantes';
import { CalendarDays, ExternalLink } from 'lucide-react';
import { CalendrierTerminal } from '@/components/CalendrierTerminal';
import { Indicateurs } from '@/components/Indicateurs';
import { useGrandEcran } from '@/lib/clavier';
import { EnTete, EtatVide } from '@/components/ui';

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const enDate = (jour: string) => new Date(`${jour}T00:00:00Z`);

/** Aujourd'hui à Paris, AAAA-MM-JJ. */
function aujourdhui(): string {
  return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
}

function parMois(liste: Echeance[]): [string, Echeance[]][] {
  const groupes = new Map<string, Echeance[]>();
  for (const e of liste) groupes.set(e.date.slice(0, 7), [...(groupes.get(e.date.slice(0, 7)) ?? []), e]);
  return [...groupes];
}

export function Calendrier() {
  return useGrandEcran() ? <CalendrierTerminal /> : <CalendrierMobile />;
}

function CalendrierMobile() {
  const jour = aujourdhui();
  const avenir = ECHEANCES.filter((e) => e.date >= jour).sort((a, b) => a.date.localeCompare(b.date));
  const passees = ECHEANCES.filter((e) => e.date < jour && e.date >= decalerJour(jour, -15)).sort((a, b) => b.date.localeCompare(a.date));
  const aVerifier = ECHEANCES.filter((e) => !e.verifie && e.date >= jour).length;

  return (
    <>
      <EnTete titre="Calendrier" sousTitre="Derniers chiffres de la zone euro, échéances à venir" />
      <div className="pb-8 lg:max-w-3xl">
        <section className="mb-8" aria-labelledby="titre-chiffres">
          <h2 id="titre-chiffres" className="etiquette mb-2">
            Derniers chiffres · zone euro
          </h2>
          <Indicateurs />
        </section>

        {aVerifier > 0 && (
          <p className="mb-4 rounded-xl border border-attention/40 bg-attention/10 px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-encre-2">
            {aVerifier} date{aVerifier > 1 ? 's' : ''} à venir {aVerifier > 1 ? 'sont' : 'est'} encore à vérifier sur les calendriers officiels (liens en bas de page).
          </p>
        )}

        {avenir.length === 0 ? (
          <EtatVide icone={<CalendarDays size={22} />} titre="Aucune échéance à venir">
            Le calendrier se tient à la main dans <code>shared/src/calendrier.ts</code>.
          </EtatVide>
        ) : (
          parMois(avenir).map(([mois, liste]) => (
            <section key={mois} className="mb-6" aria-labelledby={`mois-${mois}`}>
              <h2 id={`mois-${mois}`} className="etiquette mb-2 first-letter:uppercase">
                {MOIS.format(enDate(`${mois}-01`))}
              </h2>
              <ul className="divide-y divide-trait/70 rounded-2xl border border-trait/70 bg-surface shadow-carte">
                {liste.map((e) => (
                  <Ligne key={`${e.date}-${e.institution}-${e.libelle}`} echeance={e} aujourdhui={jour} />
                ))}
              </ul>
            </section>
          ))
        )}

        {passees.length > 0 && (
          <section className="mb-6 opacity-70" aria-labelledby="titre-passees">
            <h2 id="titre-passees" className="etiquette mb-2">
              Ces quinze derniers jours
            </h2>
            <ul className="divide-y divide-trait/70 rounded-2xl border border-trait/70 bg-surface">
              {passees.map((e) => (
                <Ligne key={`${e.date}-${e.institution}-${e.libelle}`} echeance={e} aujourdhui={jour} />
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8 border-t border-trait pt-5" aria-labelledby="titre-officiels">
          <h2 id="titre-officiels" className="etiquette mb-2">
            Calendriers officiels
          </h2>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {CALENDRIERS_OFFICIELS.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[0.9rem] text-encre-2 underline decoration-trait underline-offset-4 hover:text-encre">
                  {c.institution} <ExternalLink size={13} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function Ligne({ echeance: e, aujourdhui }: { echeance: Echeance; aujourdhui: string }) {
  const cejour = e.date === aujourdhui;
  return (
    <li className="flex gap-3 px-4 py-3">
      <time dateTime={e.date} className={`w-16 shrink-0 pt-0.5 text-[0.82rem] font-semibold tabular-nums ${cejour ? 'text-accent' : 'text-encre-3'}`}>
        {cejour ? 'Aujourd’hui' : JOUR.format(enDate(e.date))}
      </time>
      <div className="min-w-0 flex-1">
        <p className="text-[0.95rem] leading-snug">
          <strong className="font-semibold">{e.institution}</strong> · {e.libelle}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-encre-3">
          <span>{LIBELLES_TYPES_ECHEANCE[e.type]}</span>
          <span aria-hidden>·</span>
          <span>{LIBELLES_REGIONS[e.zone]}</span>
          {!e.verifie && <span className="rounded-full bg-attention/15 px-2 py-0.5 font-medium text-attention">à vérifier</span>}
        </p>
      </div>
    </li>
  );
}
