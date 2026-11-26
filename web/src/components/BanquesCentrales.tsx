/**
 * Banques centrales (BRI) : le cycle en un coup d'œil (combien sont plus haut, plus bas,
 * inchangées sur douze mois ; mouvements des trente derniers jours), puis le tableau des
 * taux directeurs, mouvements les plus récents en tête. Filtre avancées / émergentes.
 * Pas de couleur de jugement : une hausse n'est ni bonne ni mauvaise ; les flèches disent le sens.
 */
import { formaterMouvement, type GroupeBanque, type LectureBanque, type SyntheseBanques } from '@ecofi/shared/banques';
import { libellePeriode } from '@ecofi/shared/series';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';

const JOUR_MS = 86_400_000;
/** Lignes montrées d'emblée sur téléphone. */
const APERCU = 8;
const TAUX = (v: number) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} %`;
const ilYa = (date: string) => Math.max(0, Math.round((Date.now() - Date.parse(`${date}T00:00:00Z`)) / JOUR_MS));
const fleche = (x: number | null) => (x == null || x === 0 ? '' : x > 0 ? '▲ ' : '▼ ');

const FILTRES: { id: GroupeBanque | 'toutes'; libelle: string }[] = [
  { id: 'toutes', libelle: 'Toutes' },
  { id: 'avancee', libelle: 'Avancées' },
  { id: 'emergente', libelle: 'Émergentes' },
];

export function BanquesCentrales({ dense = false }: { dense?: boolean }) {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.banquesCentrales(), []);
  const [filtre, setFiltre] = useState<GroupeBanque | 'toutes'>('toutes');
  // Téléphone : les mouvements les plus récents seulement, pour ne pas repousser les chiffres de trois écrans.
  const [tout, setTout] = useState(dense);

  if (chargement && !donnees) return <p className="px-3 py-3 font-mono text-[0.72rem] text-encre-3 uppercase">Chargement…</p>;
  if (erreur)
    return (
      <p className="px-3 py-3 text-[0.8rem] text-panne">
        {erreur}{' '}
        <button className="underline" onClick={recharger}>
          Réessayer
        </button>
      </p>
    );
  if (!donnees || donnees.banques.length === 0)
    return <p className="px-3 py-3 text-[0.85rem] text-encre-3">Pas encore de taux directeurs : ils arrivent avec la prochaine collecte.</p>;

  const banques = donnees.banques.filter((l) => filtre === 'toutes' || l.banque.groupe === filtre);
  const bouton = dense
    ? 'h-6 bg-surface-2 px-2 font-mono text-[0.64rem] font-semibold tracking-wider text-encre-2 uppercase hover:text-accent aria-pressed:bg-accent aria-pressed:text-accent-encre'
    : 'h-7 rounded-md px-2.5 text-[0.8rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

  return (
    <div className={dense ? 'px-3 pt-2' : ''}>
      <Synthese s={donnees.synthese} total={donnees.banques.length} dense={dense} />

      <div role="group" aria-label="Banques affichées" className={`mt-3 mb-2 flex w-fit ${dense ? 'gap-px' : 'rounded-lg bg-surface-2 p-0.5'}`}>
        {FILTRES.map((f) => (
          <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)} className={bouton}>
            {f.libelle}
          </button>
        ))}
      </div>

      <Tableau banques={tout ? banques : banques.slice(0, APERCU)} dense={dense} />
      {!tout && banques.length > APERCU && (
        <button type="button" onClick={() => setTout(true)} aria-expanded={false} className="mt-2 inline-flex items-center gap-1 text-[0.82rem] font-medium text-accent">
          <ChevronRight size={14} aria-hidden /> Toutes les banques ({banques.length})
        </button>
      )}

      <p className={`mt-3 flex flex-wrap items-center gap-x-1 text-encre-3 ${dense ? 'font-mono text-[0.64rem] uppercase' : 'text-xs'}`}>
        Taux directeurs publiés par la BRI ; États-Unis : milieu de la fourchette ; zone euro : refinancement principal.
        <a href="https://data.bis.org/topics/CBPOL" target="_blank" rel="noreferrer" aria-label="Source : BRI" className="inline-flex items-center hover:text-accent">
          <ExternalLink size={11} aria-hidden />
        </a>
      </p>
    </div>
  );
}

/** Le cycle : une barre proportionnelle (plus haut / inchangées / plus bas sur douze mois) et les trente derniers jours. */
function Synthese({ s, total, dense }: { s: SyntheseBanques; total: number; dense: boolean }) {
  const part = (n: number) => `${(n / Math.max(total, 1)) * 100}%`;
  return (
    <div>
      <p className={`flex flex-wrap gap-x-4 gap-y-1 ${dense ? 'font-mono text-[0.72rem] uppercase' : 'text-[0.84rem]'}`}>
        <span className="text-encre-2">Sur douze mois</span>
        <span>
          <strong className="font-semibold text-accent tabular-nums">▲ {s.enHausse}</strong> plus haut
        </span>
        <span>
          <strong className="font-semibold tabular-nums">▼ {s.enBaisse}</strong> plus bas
        </span>
        <span>
          <strong className="font-semibold text-encre-2 tabular-nums">= {s.inchangees}</strong> inchangées
        </span>
      </p>
      <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-sm bg-trait" role="img" aria-label={`${s.enHausse} plus haut, ${s.inchangees} inchangées, ${s.enBaisse} plus bas sur douze mois`}>
        <span className="bg-accent" style={{ width: part(s.enHausse) }} />
        <span className="bg-trait" style={{ width: part(s.inchangees) }} />
        <span className="bg-encre-2" style={{ width: part(s.enBaisse) }} />
      </div>
      <p className={`mt-1.5 text-encre-3 ${dense ? 'font-mono text-[0.66rem] uppercase' : 'text-xs'}`}>
        Trente derniers jours : {s.hausses30j} hausse{s.hausses30j > 1 ? 's' : ''}, {s.baisses30j} baisse{s.baisses30j > 1 ? 's' : ''}.
      </p>
    </div>
  );
}

function Tableau({ banques, dense }: { banques: LectureBanque[]; dense: boolean }) {
  // Téléphone : colonnes de chiffres serrées, et le nom de la banque passe à la ligne au lieu d'être coupé.
  const grille = dense
    ? 'grid grid-cols-[minmax(0,1fr)_4.4rem_4.6rem_4.2rem] items-baseline gap-x-2'
    : 'grid grid-cols-[minmax(0,1fr)_3.7rem_4.3rem_3.7rem] items-baseline gap-x-1.5';
  return (
    <div role="table" aria-label="Taux directeurs" className={dense ? 'font-mono' : ''}>
      <div role="row" className={`${grille} border-b border-trait pb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}>
        <span role="columnheader">Banque</span>
        <span role="columnheader" className="text-right">
          Taux
        </span>
        <span role="columnheader" className="text-right" title="Dernier mouvement, en points de base">
          Dernier
        </span>
        <span role="columnheader" className="text-right" title="Variation sur douze mois, en points de base">
          12 mois
        </span>
      </div>
      {banques.map((l) => {
        const jours = ilYa(l.depuis);
        const recent = !l.depuisLeDebut && jours <= 30;
        return (
          <div
            key={l.banque.code}
            role="row"
            className={`${grille} border-b border-l-2 border-b-trait/50 py-[0.35rem] pl-1.5 ${recent ? 'border-l-accent bg-accent-doux/40' : 'border-l-transparent'}`}
          >
            <span role="cell" className="min-w-0">
              <span className={`block font-semibold ${dense ? 'truncate text-[0.78rem]' : 'text-[0.84rem] leading-tight'}`} title={l.banque.detail ?? undefined}>
                {l.banque.nom}
              </span>
              <span className={`block font-mono text-[0.64rem] text-encre-3 ${dense ? 'truncate' : ''}`} title={`Depuis le ${libellePeriode(l.depuis)}`}>
                {l.banque.zone} ·{' '}
                {l.depuisLeDebut
                  ? `inchangé depuis ${dense ? `au moins le ${libellePeriode(l.depuis)}` : l.depuis.slice(0, 4)}`
                  : dense
                    ? `${libellePeriode(l.depuis)}, il y a ${jours} j`
                    : `il y a ${jours} j`}
              </span>
            </span>
            <span role="cell" className="text-right text-[0.84rem] font-semibold text-accent tabular-nums">
              {TAUX(l.taux)}
            </span>
            <span role="cell" className="text-right text-[0.76rem] text-encre-2 tabular-nums">
              {l.dernierMouvement == null ? '—' : `${fleche(l.dernierMouvement)}${formaterMouvement(l.dernierMouvement)}`}
            </span>
            <span
              role="cell"
              className="text-right text-[0.76rem] text-encre-2 tabular-nums"
              title={l.douzeMois == null ? undefined : `${l.hausses12m} hausse(s), ${l.baisses12m} baisse(s) sur douze mois`}
            >
              {l.douzeMois == null ? '—' : formaterMouvement(l.douzeMois)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
