/**
 * Volume du fil par thème, jour après jour : de quoi voir un thème monter avant qu'il fasse la une.
 * Moyenne mobile sur sept jours (les week-ends creusent le fil), aujourd'hui exclu (incomplet).
 * En « part du fil », chaque thème est rapporté au total du jour : un jour de grosse collecte ne
 * fait pas monter tous les thèmes à la fois.
 */
import { FAMILLES_THEMES, LIBELLES_THEMES, THEMES, type Theme } from '@ecofi/shared/constantes';
import { useState } from 'react';
import { moyenneMobile } from '@/lib/graphique';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';
import { Erreur, Squelettes } from './ui';
import { Graphique, MAX_COURBES, TRACES } from './Graphique';

const PERIODES = [30, 90, 180, 365] as const;
type Mesure = 'nombre' | 'part';
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const nombre = (v: number, d = 1) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

export function VolumesThemes() {
  const [periode, setPeriode] = useState<(typeof PERIODES)[number]>(90);
  const [mesure, setMesure] = useState<Mesure>('nombre');
  const [choisis, setChoisis] = useState<Theme[] | null>(null);
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.volumes(periode + 1), [periode]);

  if (chargement && !donnees) return <Squelettes nombre={2} />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (!donnees) return null;

  // Aujourd'hui est retiré : la journée n'est pas finie. Les jours d'avant le premier article
  // (début de la collecte, ou purge) aussi : une longue ligne à zéro ne dirait rien.
  const premier = Math.max(0, donnees.total.findIndex((n) => n > 0));
  const coupe = premier > 0;
  const jours = donnees.jours.slice(premier, -1);
  const total = donnees.total.slice(premier, -1);
  const brut = (t: Theme) => (donnees.themes[t] ?? []).slice(premier, -1);
  const somme = (t: Theme) => brut(t).reduce((a, b) => a + b, 0);
  // Par défaut : les trois thèmes les plus présents sur la période.
  const retenus = choisis ?? [...THEMES].sort((a, b) => somme(b) - somme(a)).slice(0, 3);
  const totalLisse = moyenneMobile(total, 7);

  function basculer(t: Theme) {
    setChoisis((c) => {
      const actuels = c ?? retenus;
      if (actuels.includes(t)) return actuels.length > 1 ? actuels.filter((x) => x !== t) : actuels;
      return actuels.length < MAX_COURBES ? [...actuels, t] : actuels;
    });
  }

  const courbes = retenus.map((t) => {
    const valeurs = brut(t);
    const lisse = moyenneMobile(valeurs, 7);
    const serie = mesure === 'nombre' ? lisse : lisse.map((v, i) => ((totalLisse[i] ?? 0) > 0 ? (v / (totalLisse[i] ?? 1)) * 100 : 0));
    const parJour = new Map(jours.map((j, i) => [j, i]));
    return {
      id: t,
      libelle: LIBELLES_THEMES[t],
      escalier: false,
      observations: jours.map((j, i) => ({ periode: j, valeur: serie[i] ?? 0 })),
      formater: (v: number) => (mesure === 'nombre' ? `${nombre(v)} /j` : `${nombre(v)} %`),
      complement: (o: { periode: string }, survolee: boolean) => {
        if (!survolee) return 'moy. 7 j';
        const i = parJour.get(o.periode) ?? -1;
        return `${valeurs[i] ?? 0} ce jour sur ${total[i] ?? 0}`;
      },
    };
  });

  const segment = 'h-8 rounded-md px-2.5 text-[0.82rem] font-medium whitespace-nowrap text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

  return (
    <div className="rounded-2xl border border-trait/70 bg-surface p-4 shadow-carte lg:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-surface-2 p-0.5" role="group" aria-label="Mesure">
          <button type="button" aria-pressed={mesure === 'nombre'} onClick={() => setMesure('nombre')} className={segment} title="Articles par jour, moyenne sur sept jours">
            Articles / jour
          </button>
          <button type="button" aria-pressed={mesure === 'part'} onClick={() => setMesure('part')} className={segment} title="Part du fil du jour, moyenne sur sept jours">
            Part du fil
          </button>
        </div>
        <div className="flex rounded-lg bg-surface-2 p-0.5" role="group" aria-label="Période">
          {PERIODES.map((p) => (
            <button key={p} type="button" aria-pressed={periode === p} onClick={() => setPeriode(p)} className={segment}>
              {p === 365 ? '1 an' : p + ' j'}
            </button>
          ))}
        </div>
        <span className="text-xs text-encre-3">
          Moyenne sur 7 jours, jusqu’à hier{coupe && jours[0] ? ` · articles depuis le ${JOUR.format(new Date(`${jours[0]}T00:00:00Z`)).replace(/\./g, '')}` : ''}
        </span>
      </div>

      <Graphique courbes={courbes} hauteur={220} depuisZero libelleDate={(t) => JOUR.format(new Date(t)).replace(/\./g, '')} retirer={(id) => basculer(id as Theme)} vide="Pas encore d’articles sur la période." />

      <div className="mt-3 space-y-2">
        {FAMILLES_THEMES.map((f) => (
          <div key={f.id} className="flex flex-wrap items-center gap-1.5">
            <span className="etiquette mr-1 w-16 shrink-0">{f.libelle}</span>
            {f.themes.map((t) => {
              const rang = retenus.indexOf(t);
              const plein = rang < 0 && retenus.length >= MAX_COURBES;
              return (
                <button
                  key={t}
                  type="button"
                  className="puce h-auto min-h-7 gap-1.5 px-2.5 py-1 text-left text-[0.78rem] whitespace-normal disabled:opacity-40 aria-pressed:border-encre-3 aria-pressed:bg-surface-2 aria-pressed:text-encre"
                  aria-pressed={rang >= 0}
                  disabled={plein}
                  onClick={() => basculer(t)}
                  title={plein ? `${MAX_COURBES} thèmes au plus : retire-en un` : `${somme(t)} articles sur ${periode} jours`}
                >
                  {rang >= 0 && (
                    <svg width="12" height="6" aria-hidden>
                      <line x1="0" y1="3" x2="12" y2="3" stroke={TRACES[rang]?.couleur} strokeWidth="2.4" strokeDasharray={TRACES[rang]?.tirets} />
                    </svg>
                  )}
                  {LIBELLES_THEMES[t]}
                  <span className="tabular-nums opacity-60">{somme(t)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
