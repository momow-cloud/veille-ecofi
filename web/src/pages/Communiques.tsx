/**
 * Ce qui a changé d'un communiqué de politique monétaire au suivant (BCE, Fed), mot à mot :
 * retraits barrés, ajouts soulignés. Un classique des desks de taux.
 *
 * Les textes sont lus à la demande sur le site de la banque par le Worker (rien dans D1) ; la
 * comparaison se fait ici (`comparerCommuniques`). Par défaut : les deux derniers communiqués.
 * BCE : l'anglais fait foi (le français est une traduction) ; la Fed ne publie qu'en anglais.
 */
import {
  BANQUES_COMMUNIQUES,
  banqueCommunique,
  comparerCommuniques,
  type BanqueCommunique,
  type LangueCommunique,
  type Morceau,
  type ParagrapheCompare,
} from '@ecofi/shared/communiques';
import { ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EnTete, Erreur } from '@/components/ui';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';

const JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateLongue = (date: string) => JOUR.format(new Date(`${date}T00:00:00Z`));
const LANGUES: Record<LangueCommunique, string> = { en: 'Anglais', fr: 'Français' };

const segment =
  'h-8 rounded-md px-3 text-[0.85rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

export function Communiques() {
  const [banque, setBanque] = useState<BanqueCommunique>('bce');
  const info = banqueCommunique(banque)!;
  const [langue, setLangue] = useState<LangueCommunique>('en');
  const langueLue = info.langues.includes(langue) ? langue : info.langues[0]!;
  const liste = useChargement(() => api.communiques(banque), [banque]);
  // Choix de l'utilisateur ; à défaut, les deux derniers communiqués.
  const [choix, setChoix] = useState<{ banque: BanqueCommunique; ancien: string; nouveau: string } | null>(null);
  const entrees = liste.donnees?.banque === banque ? liste.donnees.entrees : [];
  const ancien = choix?.banque === banque ? choix.ancien : entrees[1]?.id;
  const nouveau = choix?.banque === banque ? choix.nouveau : entrees[0]?.id;

  const changerBanque = (b: BanqueCommunique) => {
    setBanque(b);
    setChoix(null);
  };

  return (
    <>
      <EnTete titre="Communiqués" sousTitre="Ce qui a changé d’un communiqué de politique monétaire au suivant" />
      <div className="pb-8">
        <p className="mb-4 max-w-2xl text-[0.88rem] leading-relaxed text-encre-2">
          D’une réunion à l’autre, une banque centrale reprend presque tout son communiqué : le signal est dans ce qui change. Ici, le dernier texte
          avec les passages retirés barrés et les ajouts soulignés, pour voir en quelques secondes un mot qui durcit, une phrase qui disparaît ou un
          vote qui bouge.
        </p>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Banque centrale" className="inline-flex rounded-lg bg-surface-2 p-0.5">
            {BANQUES_COMMUNIQUES.map((b) => (
              <button key={b.id} type="button" aria-pressed={banque === b.id} onClick={() => changerBanque(b.id)} className={segment} title={b.nom}>
                {b.sigle}
              </button>
            ))}
          </div>
          {info.langues.length > 1 && (
            <div role="group" aria-label="Langue du texte" className="inline-flex rounded-lg bg-surface-2 p-0.5">
              {info.langues.map((l, i) => (
                <button key={l} type="button" aria-pressed={langueLue === l} onClick={() => setLangue(l)} className={segment} title={i === 0 ? 'Version qui fait foi' : 'Traduction'}>
                  {LANGUES[l]}
                  {i === 0 ? ' (fait foi)' : ''}
                </button>
              ))}
            </div>
          )}
        </div>

        {liste.erreur ? (
          <Erreur message={`Liste des communiqués indisponible : ${liste.erreur}`} reessayer={liste.recharger} />
        ) : entrees.length < 2 ? (
          <p className="py-6 font-mono text-[0.72rem] text-encre-3 uppercase">
            {liste.chargement ? `Lecture de la liste sur le site de la ${info.sigle}…` : 'Pas assez de communiqués pour comparer.'}
          </p>
        ) : (
          <>
            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Choix
                libelle="Ancien"
                valeur={ancien!}
                entrees={entrees}
                changer={(id) => setChoix({ banque, ancien: id, nouveau: nouveau! })}
              />
              <Choix
                libelle="Nouveau"
                valeur={nouveau!}
                entrees={entrees}
                changer={(id) => setChoix({ banque, ancien: ancien!, nouveau: id })}
              />
            </div>
            {ancien === nouveau ? (
              <p className="py-4 text-[0.9rem] text-encre-3">Choisissez deux communiqués différents.</p>
            ) : (
              <Comparaison key={`${banque}-${ancien}-${nouveau}-${langueLue}`} banque={banque} ancien={ancien!} nouveau={nouveau!} langue={langueLue} />
            )}
          </>
        )}
      </div>
    </>
  );
}

function Choix({ libelle, valeur, entrees, changer }: { libelle: string; valeur: string; entrees: { id: string; date: string }[]; changer: (id: string) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-trait/70 bg-surface px-3 py-2 shadow-carte">
      <span className="etiquette w-16 shrink-0">{libelle}</span>
      <select
        value={valeur}
        onChange={(e) => changer(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-[0.92rem] font-medium text-encre outline-none"
      >
        {entrees.map((e) => (
          <option key={e.id} value={e.id}>
            {dateLongue(e.date)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Comparaison({ banque, ancien, nouveau, langue }: { banque: BanqueCommunique; ancien: string; nouveau: string; langue: LangueCommunique }) {
  const textes = useChargement(() => api.textesCommuniques(banque, ancien, nouveau, langue), [banque, ancien, nouveau, langue]);
  const [changementsSeuls, setChangementsSeuls] = useState(false);
  const comparaison = useMemo(
    () => (textes.donnees ? comparerCommuniques(textes.donnees.ancien.paragraphes, textes.donnees.nouveau.paragraphes) : null),
    [textes.donnees],
  );
  const info = banqueCommunique(banque)!;

  if (textes.erreur) return <Erreur message={`Communiqués illisibles : ${textes.erreur}`} reessayer={textes.recharger} />;
  if (!textes.donnees || !comparaison)
    return (
      <p className="py-6 font-mono text-[0.72rem] leading-relaxed text-encre-3 uppercase">
        Lecture des deux textes sur le site de la {info.sigle}…
        {banque === 'bce' && <span className="block normal-case">La BCE demande 5 secondes entre deux requêtes : la première lecture prend un moment.</span>}
      </p>
    );

  const { bilan } = comparaison;
  const { ancien: a, nouveau: n } = textes.donnees;
  const rien = bilan.modifies + bilan.ajoutes + bilan.retires === 0;
  const montres = changementsSeuls ? comparaison.paragraphes.filter((p) => p.sorte !== 'egal' || p.titre) : comparaison.paragraphes;

  return (
    <section aria-label="Comparaison des deux communiqués">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-trait/70 bg-surface px-3.5 py-2.5 text-[0.85rem] shadow-carte">
        {rien ? (
          <span className="text-encre-2">Aucun changement entre les deux textes.</span>
        ) : (
          <span className="text-encre-2">
            {[
              bilan.modifies && `${bilan.modifies} paragraphe${bilan.modifies > 1 ? 's' : ''} modifié${bilan.modifies > 1 ? 's' : ''}`,
              bilan.ajoutes && `${bilan.ajoutes} ajouté${bilan.ajoutes > 1 ? 's' : ''}`,
              bilan.retires && `${bilan.retires} retiré${bilan.retires > 1 ? 's' : ''}`,
            ]
              .filter(Boolean)
              .join(', ')}
            <span className="ml-2 font-mono text-[0.78rem] whitespace-nowrap">
              <ins className="text-ok no-underline">+{bilan.motsAjoutes}</ins> <del className="text-panne no-underline">−{bilan.motsRetires}</del> mots
            </span>
          </span>
        )}
        <label className="ml-auto flex items-center gap-1.5 text-encre-3">
          <input type="checkbox" checked={changementsSeuls} onChange={(e) => setChangementsSeuls(e.target.checked)} className="accent-[var(--accent)]" />
          Changements seuls
        </label>
      </div>

      <p className="mb-3 text-[0.78rem] text-encre-3">
        <del className="diff-retrait">Barré</del> : retiré du communiqué du {dateLongue(a.date)}. <ins className="diff-ajout">Souligné</ins> : ajouté le {dateLongue(n.date)}.
      </p>

      <article className="space-y-3 rounded-2xl border border-trait/70 bg-surface p-4 text-[0.95rem] leading-relaxed shadow-carte lg:p-6" lang={langue}>
        {montres.map((p, i) => (
          <Paragraphe key={i} p={p} />
        ))}
      </article>

      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] text-encre-3">
        <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
          Texte du {dateLongue(a.date)} <ExternalLink size={12} />
        </a>
        <a href={n.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
          Texte du {dateLongue(n.date)} <ExternalLink size={12} />
        </a>
        <span>Source : {info.nom}</span>
      </p>
    </section>
  );
}

function Paragraphe({ p }: { p: ParagrapheCompare }) {
  const contenu = p.morceaux.map((m, i) => <MorceauTexte key={i} m={m} espace={i > 0} />);
  const ton = p.sorte === 'egal' ? 'text-encre-3' : 'text-encre';
  if (p.titre) return <h2 className={`pt-2 text-[0.95rem] font-semibold ${ton}`}>{contenu}</h2>;
  const marge = p.sorte === 'ajout' ? 'border-ok/60' : p.sorte === 'retrait' ? 'border-panne/60' : p.sorte === 'modifie' ? 'border-accent/50' : 'border-transparent';
  return <p className={`-ml-3 border-l-2 pl-2.5 lg:-ml-4 lg:pl-3.5 ${marge} ${ton}`}>{contenu}</p>;
}

function MorceauTexte({ m, espace }: { m: Morceau; espace: boolean }) {
  const avant = espace ? ' ' : '';
  if (m.sorte === 'ajout')
    return (
      <>
        {avant}
        <ins className="diff-ajout">{m.texte}</ins>
      </>
    );
  if (m.sorte === 'retrait')
    return (
      <>
        {avant}
        <del className="diff-retrait">{m.texte}</del>
      </>
    );
  return (
    <>
      {avant}
      {m.texte}
    </>
  );
}
