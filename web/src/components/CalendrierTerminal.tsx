/**
 * Calendrier en mode terminal (grand écran), façon écran d'agenda économique :
 *   gauche : les échéances en lignes, par mois, filtrables par type, compte à rebours en jours ;
 *            les quinze derniers jours en bas, atténués ;
 *   droite : les calendriers officiels.
 * Les chiffres de la BCE et leurs graphiques ont leur propre écran (`/chiffres`).
 */
import { CALENDRIERS_OFFICIELS, decalerJour, ECHEANCES, LIBELLES_TYPES_ECHEANCE, type Echeance, type TypeEcheance } from '@ecofi/shared/calendrier';
import { LIBELLES_REGIONS } from '@ecofi/shared/constantes';
import { ExternalLink } from 'lucide-react';
import { Fragment, useState } from 'react';

/**
 * Grille des lignes d'échéance et de leurs en-têtes : date, J-n, institution, événement, type, zone.
 * Sous 1280 px, type et zone quittent leurs colonnes et passent sous l'événement.
 */
const GRILLE =
  'grid grid-cols-[4.4rem_1.8rem_minmax(5rem,8rem)_minmax(0,1fr)] xl:grid-cols-[4.6rem_2.4rem_minmax(7rem,11rem)_minmax(0,1fr)_6.5rem_7.5rem] items-baseline gap-x-2.5 xl:gap-x-3';

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const enDate = (jour: string) => new Date(`${jour}T00:00:00Z`);
const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const ecartJours = (de: string, a: string) => Math.round((enDate(a).getTime() - enDate(de).getTime()) / 86_400_000);
const cle = (e: Echeance) => `${e.date}-${e.institution}-${e.libelle}`;

const FILTRES: { valeur: TypeEcheance | null; libelle: string }[] = [
  { valeur: null, libelle: 'Tout' },
  { valeur: 'banque-centrale', libelle: 'Banques centrales' },
  { valeur: 'statistique', libelle: 'Statistiques' },
  { valeur: 'resultats', libelle: 'Résultats' },
  { valeur: 'budget', libelle: 'Budget' },
];

export function CalendrierTerminal() {
  const jour = aujourdhui();
  const [type, setType] = useState<TypeEcheance | null>(null);
  const retenue = (e: Echeance) => !type || e.type === type;
  const avenir = ECHEANCES.filter((e) => e.date >= jour && retenue(e)).sort((a, b) => a.date.localeCompare(b.date));
  const passees = ECHEANCES.filter((e) => e.date < jour && e.date >= decalerJour(jour, -15) && retenue(e)).sort((a, b) => b.date.localeCompare(a.date));
  const aVerifier = avenir.filter((e) => !e.verifie).length;
  const parType = (t: TypeEcheance | null) => ECHEANCES.filter((e) => e.date >= jour && (!t || e.type === t)).length;

  return (
    <div className="grid h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[minmax(0,1fr)_16rem] grid-rows-[minmax(0,1fr)] overflow-hidden">
      <section className="flex min-h-0 min-w-0 flex-col" aria-label="Échéances">
        <div className="flex items-center gap-3 border-b border-trait px-3 py-2">
          <div role="tablist" aria-label="Type d’échéance" className="flex gap-px">
            {FILTRES.map((f) => (
              <button
                key={f.libelle}
                role="tab"
                aria-selected={type === f.valeur}
                onClick={() => setType(f.valeur)}
                className="h-7 bg-surface-2 px-3 font-mono text-[0.7rem] font-semibold tracking-wider whitespace-nowrap text-encre-2 uppercase hover:text-accent aria-selected:bg-accent aria-selected:text-accent-encre"
              >
                {f.libelle} <span className="hidden font-normal opacity-70 tabular-nums xl:inline">{parType(f.valeur)}</span>
              </button>
            ))}
          </div>
          <span className="ml-auto text-right font-mono text-[0.66rem] tracking-wider text-encre-3 uppercase tabular-nums">
            {aVerifier > 0 && <span className="text-attention" title="Dates encore à contrôler sur les calendriers officiels">{aVerifier} à vérifier · </span>}
            {avenir.length} à venir
          </span>
        </div>

        <div
          aria-hidden
          className={`${GRILLE} border-b border-trait bg-surface-2 py-1 pr-3 pl-3 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}
        >
          <span>Date</span>
          <span className="text-right">J−</span>
          <span>Institution</span>
          <span>Événement</span>
          <span className="hidden xl:block">Type</span>
          <span className="hidden xl:block">Zone</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {avenir.length === 0 && <p className="px-3 py-4 text-[0.85rem] text-encre-3">Aucune échéance à venir pour ce type.</p>}
          {avenir.map((e, i) => {
            const mois = e.date.slice(0, 7);
            const nouveauMois = i === 0 || avenir[i - 1]?.date.slice(0, 7) !== mois;
            return (
              <Fragment key={cle(e)}>
                {nouveauMois && <div className="bandeau sticky top-0 z-10 px-3 py-[0.45rem]">{MOIS.format(enDate(`${mois}-01`))}</div>}
                <Ligne echeance={e} jour={jour} />
              </Fragment>
            );
          })}
          {passees.length > 0 && (
            <>
              <div className="bandeau sticky top-0 z-10 px-3 py-[0.45rem]">Quinze derniers jours</div>
              <div className="opacity-60">
                {passees.map((e) => (
                  <Ligne key={cle(e)} echeance={e} jour={jour} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <aside className="min-h-0 overflow-y-auto border-l border-trait" aria-labelledby="titre-officiels">
        <h2 id="titre-officiels" className="bandeau px-3 py-1.5">
          Calendriers officiels
        </h2>
        <ul className="px-3 py-2">
          {CALENDRIERS_OFFICIELS.map((c) => (
            <li key={c.url}>
              <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 py-0.5 text-[0.78rem] text-encre-2 hover:text-accent">
                {c.institution} <ExternalLink size={11} aria-hidden className="text-encre-3" />
              </a>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function Ligne({ echeance: e, jour }: { echeance: Echeance; jour: string }) {
  const n = ecartJours(jour, e.date);
  const cejour = n === 0;
  const proche = n > 0 && n <= 7;
  return (
    <div
      className={`${GRILLE} border-b border-l-2 border-b-trait/60 py-[0.4rem] pr-3 pl-2.5 text-[0.84rem] hover:bg-surface-2/70 ${cejour ? 'border-l-accent bg-accent-doux' : 'border-l-transparent'}`}
    >
      <time dateTime={e.date} className={`font-mono text-[0.74rem] tabular-nums ${cejour ? 'font-bold text-accent' : 'text-encre-2'}`}>
        {cejour ? 'AUJ.' : JOUR.format(enDate(e.date)).replace('.', '')}
      </time>
      <span className={`text-right font-mono text-[0.74rem] tabular-nums ${cejour || proche ? 'font-semibold text-accent' : 'text-encre-3'}`}>
        {n === 0 ? '0' : n > 0 ? n : `+${-n}`}
      </span>
      <span className="truncate font-semibold" title={e.institution}>
        {e.institution}
      </span>
      <span className="min-w-0 leading-snug text-encre-2">
        {e.libelle}
        {!e.verifie && (
          <span className="ml-2 font-mono text-[0.62rem] font-semibold tracking-wider text-attention uppercase" title="Date à contrôler sur le calendrier officiel">
            à vérifier
          </span>
        )}
        <span className="block font-mono text-[0.62rem] tracking-wider text-encre-3 uppercase xl:hidden">
          {LIBELLES_TYPES_ECHEANCE[e.type]} · {LIBELLES_REGIONS[e.zone]}
        </span>
      </span>
      <span className="hidden truncate font-mono text-[0.66rem] tracking-wider text-encre-3 uppercase xl:block">{LIBELLES_TYPES_ECHEANCE[e.type]}</span>
      <span className="hidden truncate text-[0.76rem] text-encre-3 xl:block">{LIBELLES_REGIONS[e.zone]}</span>
    </div>
  );
}
