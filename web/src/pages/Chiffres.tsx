/**
 * Derniers chiffres de la BCE (zone euro, taux souverains, change) et leurs graphiques.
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
      <EnTete titre="Chiffres" sousTitre="BCE : zone euro, taux souverains, change" />
      <div className="pb-8 lg:max-w-3xl">
        <Indicateurs />
      </div>
    </>
  );
}
