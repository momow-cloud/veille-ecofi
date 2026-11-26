/**
 * Derniers chiffres : clôtures de marché (FRED) et séries de la BCE, et leurs graphiques.
 * Grand écran : tableau dense et graphique superposable ; téléphone : cartes par famille.
 */
import { BanquesCentrales } from '@/components/BanquesCentrales';
import { ChiffresTerminal } from '@/components/ChiffresTerminal';
import { CourbesTaux } from '@/components/CourbesTaux';
import { Indicateurs } from '@/components/Indicateurs';
import { EnTete } from '@/components/ui';
import { useGrandEcran } from '@/lib/clavier';

export function Chiffres() {
  return useGrandEcran() ? <ChiffresTerminal /> : <ChiffresMobile />;
}

function ChiffresMobile() {
  return (
    <>
      <EnTete titre="Chiffres" sousTitre="Courbes des taux, banques centrales, marchés (clôtures), stress, crypto, énergie ; BCE : zone euro" />
      <div className="pb-8 lg:max-w-3xl">
        <section aria-labelledby="titre-courbes" className="mb-5 rounded-2xl border border-trait/70 bg-surface p-3 shadow-carte">
          <h2 id="titre-courbes" className="mb-2 text-[0.95rem] font-semibold">
            Courbe des taux
          </h2>
          <CourbesTaux hauteur={200} />
        </section>
        <section aria-labelledby="titre-banques" className="mb-5 rounded-2xl border border-trait/70 bg-surface p-3 shadow-carte">
          <h2 id="titre-banques" className="mb-2 text-[0.95rem] font-semibold">
            Banques centrales
          </h2>
          <BanquesCentrales />
        </section>
        <Indicateurs />
      </div>
    </>
  );
}
