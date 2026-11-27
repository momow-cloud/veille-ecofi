/**
 * Derniers chiffres : clôtures de marché (FRED) et séries de la BCE, et leurs graphiques.
 * Grand écran : tableau dense et graphique superposable ; téléphone : cartes par famille.
 */
import { BanquesCentrales } from '@/components/BanquesCentrales';
import { CarteThermique } from '@/components/CarteThermique';
import { ChiffresTerminal } from '@/components/ChiffresTerminal';
import { CourbesTaux } from '@/components/CourbesTaux';
import { Indicateurs, useChargementSeries } from '@/components/Indicateurs';
import { Mouvements } from '@/components/Mouvements';
import { Positionnement } from '@/components/Positionnement';
import { EnTete } from '@/components/ui';
import { useGrandEcran } from '@/lib/clavier';

export function Chiffres() {
  return useGrandEcran() ? <ChiffresTerminal /> : <ChiffresMobile />;
}

function ChiffresMobile() {
  const series = useChargementSeries();
  return (
    <>
      <EnTete titre="Chiffres" sousTitre="Mouvements, carte thermique, courbes des taux, banques centrales, positionnement, marchés (clôtures), actions européennes (OCDE, mensuel), stress, crypto, énergie ; BCE : zone euro" />
      <div className="pb-8 lg:max-w-3xl">
        {!series.erreur && (
          <section aria-labelledby="titre-mouvements" className="mb-5 rounded-2xl border border-trait/70 bg-surface p-3 shadow-carte">
            <h2 id="titre-mouvements" className="mb-2 text-[0.95rem] font-semibold">
              Mouvements
            </h2>
            {series.donnees ? (
              <Mouvements series={series.donnees.series} />
            ) : (
              <p className="px-3 py-3 font-mono text-[0.72rem] text-encre-3 uppercase">Chargement…</p>
            )}
          </section>
        )}
        {!series.erreur && series.donnees && (
          <section aria-labelledby="titre-carte" className="mb-5 rounded-2xl border border-trait/70 bg-surface p-3 shadow-carte">
            <h2 id="titre-carte" className="mb-2 text-[0.95rem] font-semibold">
              Carte thermique
            </h2>
            <CarteThermique series={series.donnees.series} />
          </section>
        )}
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
        <section aria-labelledby="titre-positions" className="mb-5 rounded-2xl border border-trait/70 bg-surface p-3 shadow-carte">
          <h2 id="titre-positions" className="mb-2 text-[0.95rem] font-semibold">
            Positionnement des spéculateurs
          </h2>
          <Positionnement />
        </section>
        <Indicateurs chargement={series} />
      </div>
    </>
  );
}
