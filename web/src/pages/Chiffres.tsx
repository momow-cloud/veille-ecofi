/**
 * Derniers chiffres : clôtures de marché (FRED) et séries de la BCE, et leurs graphiques.
 * Grand écran : tableau dense et graphique superposable ; téléphone : cartes par famille.
 */
import { ChiffresTerminal } from '@/components/ChiffresTerminal';
import { Indicateurs } from '@/components/Indicateurs';
import { EnTete } from '@/components/ui';
import { useGrandEcran } from '@/lib/clavier';

export function Chiffres() {
  return useGrandEcran() ? <ChiffresTerminal /> : <ChiffresMobile />;
}

function ChiffresMobile() {
  return (
    <>
      <EnTete titre="Chiffres" sousTitre="Marchés (clôtures), crypto, énergie ; BCE : zone euro, taux, change" />
      <div className="pb-8 lg:max-w-3xl">
        <Indicateurs />
      </div>
    </>
  );
}
