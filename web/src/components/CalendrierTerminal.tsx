/**
 * Calendrier en mode terminal (grand écran), façon écran d'agenda économique :
 *   gauche : les chiffres de la BCE en tableau dense (dernier, période, écart, un an, courbe),
 *            puis les calendriers officiels ;
 *   droite : les échéances en lignes, par mois, filtrables par type, compte à rebours en jours ;
 *            les quinze derniers jours en bas, atténués.
 */
import { CALENDRIERS_OFFICIELS, decalerJour, ECHEANCES, LIBELLES_TYPES_ECHEANCE, type Echeance, type TypeEcheance } from '@ecofi/shared/calendrier';
import { LIBELLES_REGIONS } from '@ecofi/shared/constantes';
import { formaterEcart, formaterValeur, libellePeriode, lienSerie, lireSerie, serieParId } from '@ecofi/shared/series';
import { ExternalLink } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';
import { Courbe } from './Indicateurs';

/**
 * Grille des lignes d'échéance et de leurs en-têtes : date, J-n, institution, événement, type, zone.
 * Sous 1280 px, type et zone quittent leurs colonnes et passent sous l'événement.
 */
const GRILLE =
  'grid grid-cols-[4.4rem_1.8rem_minmax(5rem,8rem)_minmax(0,1fr)] xl:grid-cols-[4.6rem_2.4rem_minmax(7rem,11rem)_minmax(0,1fr)_6.5rem_7.5rem] items-baseline gap-x-2.5 xl:gap-x-3';
/** Grille du tableau des chiffres : libellé, dernier, écart, un an, courbe (à partir de 1280 px). */
const GRILLE_CHIFFRES = 'grid grid-cols-[minmax(0,1fr)_4.2rem_3.7rem_3.7rem] xl:grid-cols-[minmax(0,1fr)_4.4rem_3.9rem_3.9rem_3.5rem] items-center gap-x-2';

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const HEURE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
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
    <div className="grid h-[calc(100dvh-2rem)] grid-cols-[23rem_minmax(0,1fr)] xl:grid-cols-[minmax(24rem,30rem)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden">
      <aside className="flex min-h-0 flex-col overflow-y-auto border-r border-trait" aria-label="Derniers chiffres">
        <Chiffres />
        <section className="mt-auto pt-4" aria-labelledby="titre-officiels">
          <h2 id="titre-officiels" className="bandeau px-3 py-1.5">
            Calendriers officiels
          </h2>
          <ul className="grid grid-cols-2 gap-x-3 px-3 py-2">
            {CALENDRIERS_OFFICIELS.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 py-0.5 text-[0.78rem] text-encre-2 hover:text-accent">
                  {c.institution} <ExternalLink size={11} aria-hidden className="text-encre-3" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </aside>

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

/** Chiffres de la BCE en tableau : une ligne par série, sans couleur sur les écarts (une hausse n'est ni bonne ni mauvaise). */
function Chiffres() {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.series(), []);
  const lectures = (donnees?.series ?? []).flatMap(({ id, observations }) => {
    const s = serieParId(id);
    const l = s ? lireSerie(s, observations) : null;
    return l ? [{ lecture: l, observations }] : [];
  });

  return (
    <section aria-labelledby="titre-chiffres">
      <h2 id="titre-chiffres" className="bandeau flex items-baseline justify-between px-3 py-1.5">
        Chiffres · zone euro <span className="font-normal text-[var(--bandeau-encre)] opacity-60">BCE</span>
      </h2>
      <div
        aria-hidden
        className={`${GRILLE_CHIFFRES} border-b border-trait bg-surface-2 px-3 py-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}
      >
        <span>Série</span>
        <span className="text-right">Dernier</span>
        <span className="text-right">Préc.</span>
        <span className="text-right">1 an</span>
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
        {lectures.map(({ lecture: { serie: s, derniere, precedente, ilYaUnAn }, observations }) => {
          const changements = s.frequence === 'changements';
          return (
            <li key={s.id} className={`${GRILLE_CHIFFRES} border-b border-trait/60 px-3 py-[0.35rem] hover:bg-surface-2/70`}>
              <a href={lienSerie(s)} target="_blank" rel="noreferrer" title={`${s.detail} · portail de la BCE`} className="group min-w-0">
                <span className="block text-[0.82rem] leading-tight font-semibold group-hover:text-accent xl:truncate">{s.libelle}</span>
                <span className="block truncate font-mono text-[0.64rem] text-encre-3 uppercase">
                  {changements ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode)}
                </span>
              </a>
              <span className="text-right font-mono text-[0.86rem] font-semibold text-accent tabular-nums">{formaterValeur(s, derniere.valeur)}</span>
              <span
                className="text-right font-mono text-[0.72rem] text-encre-2 tabular-nums"
                title={precedente ? `${changements ? 'Avant' : 'Mois précédent'} : ${formaterValeur(s, precedente.valeur)}` : undefined}
              >
                {precedente ? formaterEcart(s, precedente.valeur, derniere.valeur) : '—'}
              </span>
              <span className="text-right font-mono text-[0.72rem] text-encre-2 tabular-nums" title={ilYaUnAn ? `Un an avant : ${formaterValeur(s, ilYaUnAn.valeur)}` : undefined}>
                {ilYaUnAn ? formaterEcart(s, ilYaUnAn.valeur, derniere.valeur) : '—'}
              </span>
              <span className="hidden justify-end xl:flex">{!changements && observations.length > 2 && <Courbe observations={observations} libelle={s.libelle} L={52} H={18} />}</span>
            </li>
          );
        })}
      </ul>
      {donnees?.releveLe && <p className="px-3 pt-2 font-mono text-[0.64rem] text-encre-3 uppercase">Relevé le {HEURE.format(new Date(donnees.releveLe))}</p>}
    </section>
  );
}
