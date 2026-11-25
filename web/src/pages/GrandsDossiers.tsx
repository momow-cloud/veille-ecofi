/** Index des grands dossiers (menu du téléphone, colonne du grand écran). */
import { EnTete } from '@/components/ui';
import { ListeGrandsDossiers } from '@/components/GrandsDossiers';

export function GrandsDossiers() {
  return (
    <>
      <EnTete titre="Grands dossiers" sousTitre="Classés par activité sur 7 jours" />
      <div className="pb-6">
        <ListeGrandsDossiers />
      </div>
    </>
  );
}
