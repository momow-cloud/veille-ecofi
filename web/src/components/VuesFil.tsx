/** Les trois vues du fil : ce qui est paru aujourd'hui, les affaires en cours, tout. */
import type { VueFil } from '@/services/api';
import { useFiltres } from '@/stores';

export const VUES: { valeur: VueFil; libelle: string; aide: string }[] = [
  { valeur: 'jour', libelle: 'Du jour', aide: 'Paru ces dernières 24 h' },
  { valeur: 'moment', libelle: 'Du moment', aide: 'Affaires suivies sur plusieurs jours (3 articles, 2 sources au moins, actives sur 7 jours)' },
  { valeur: 'tout', libelle: 'Tout', aide: 'Le fil complet, pour remonter dans le temps' },
];


/** Onglets segmentés. Grisés quand les favoris sont affichés (ils ignorent la vue) ; un clic les quitte. */
export function OngletsVue({ dense = false }: { dense?: boolean }) {
  const vue = useFiltres((s) => s.vue);
  const favoris = useFiltres((s) => s.favoris || s.ecartes);
  const modifier = useFiltres((s) => s.modifier);
  // Dense (terminal) : touches de fonction, capitales en chasse fixe, l'active en ambre.
  if (dense)
    return (
      <div role="tablist" aria-label="Vue du fil" className={`flex gap-px ${favoris ? 'opacity-50' : ''}`}>
        {VUES.map((v) => (
          <button
            key={v.valeur}
            role="tab"
            aria-selected={vue === v.valeur}
            title={v.aide}
            onClick={() => modifier({ vue: v.valeur, favoris: false, ecartes: false })}
            className="h-7 bg-surface-2 px-3 font-mono text-[0.7rem] font-semibold tracking-wider whitespace-nowrap text-encre-2 uppercase hover:text-accent aria-selected:bg-accent aria-selected:text-accent-encre"
          >
            {v.libelle}
          </button>
        ))}
      </div>
    );
  return (
    <div role="tablist" aria-label="Vue du fil" className={`flex rounded-lg bg-surface-2 p-0.5 ${favoris ? 'opacity-50' : ''} w-full`}>
      {VUES.map((v) => (
        <button
          key={v.valeur}
          role="tab"
          aria-selected={vue === v.valeur}
          title={v.aide}
          onClick={() => modifier({ vue: v.valeur, favoris: false, ecartes: false })}
          className="h-9 flex-1 rounded-md px-2 text-[0.88rem] font-medium whitespace-nowrap text-encre-3 transition-colors hover:text-encre aria-selected:bg-surface aria-selected:text-encre aria-selected:shadow-sm"
        >
          {v.libelle}
        </button>
      ))}
    </div>
  );
}
