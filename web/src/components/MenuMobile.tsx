/**
 * Navigation du téléphone : un bouton « Menu » flottant en bas à gauche (au pouce), qui ouvre un
 * panneau latéral avec toutes les sections du rôle, rangées par groupe. Remplace la barre du bas.
 * Se ferme sur un lien, un toucher hors du panneau, le bouton de fermeture ou Échap.
 */
import { LogOut, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'wouter';
import type { Role } from '@/stores';
import type { Onglet } from './Coquille';

const GROUPES: { cle: Onglet['groupe']; titre: string }[] = [
  { cle: 'veille', titre: 'Veille' },
  { cle: 'analyse', titre: 'Analyse' },
  { cle: 'reperes', titre: 'Repères' },
  { cle: 'suivi', titre: 'Suivi' },
];

export function MenuMobile({
  onglets,
  chemin,
  nom,
  role,
  seDeconnecter,
}: {
  onglets: Onglet[];
  chemin: string;
  nom: string | undefined;
  role: Role;
  seDeconnecter: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const panneau = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const courant = onglets.find((o) => o.actif(chemin));

  // Un changement de page (lien du panneau, retour arrière) referme le menu.
  useEffect(() => setOuvert(false), [chemin]);

  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('keydown', touche);
    document.body.style.overflow = 'hidden';
    panneau.current?.querySelector<HTMLElement>('[aria-current=page], a')?.focus();
    const retour = bouton.current;
    return () => {
      document.removeEventListener('keydown', touche);
      document.body.style.overflow = '';
      retour?.focus();
    };
  }, [ouvert]);

  return (
    <>
      <button
        ref={bouton}
        type="button"
        onClick={() => setOuvert(true)}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-4 z-30 flex h-12 max-w-[60vw] items-center gap-2 rounded-full border border-trait bg-surface/95 pr-4 pl-3.5 text-[0.9rem] font-semibold text-encre shadow-[var(--ombre)] backdrop-blur-md active:scale-[0.97] lg:hidden"
      >
        <Menu size={20} strokeWidth={2} className="shrink-0 text-accent" aria-hidden />
        <span className="truncate">{courant?.libelle ?? 'Menu'}</span>
        <span className="sr-only">, ouvrir le menu</span>
      </button>

      {ouvert &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
            <div className="absolute inset-0 animate-[apparaitre_0.15s_ease-out] bg-black/40" onClick={() => setOuvert(false)} />
            <div
              ref={panneau}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="absolute inset-y-0 left-0 flex w-[min(82vw,20rem)] animate-[glisser_0.22s_cubic-bezier(0.2,0.8,0.2,1)] flex-col bg-surface shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-trait px-4 pt-[max(env(safe-area-inset-top),0.9rem)] pb-3">
                <img src="/icone.svg" alt="" className="h-8 w-8 rounded-lg" />
                <span className="flex-1 font-texte text-lg font-semibold">Veille éco-fi</span>
                <button type="button" className="bouton-icone -mr-2" onClick={() => setOuvert(false)} aria-label="Fermer le menu">
                  <X size={20} />
                </button>
              </div>

              <nav aria-label="Navigation principale" className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
                {GROUPES.map(({ cle, titre }) => {
                  const liste = onglets.filter((o) => o.groupe === cle);
                  if (!liste.length) return null;
                  return (
                    <section key={cle} className="mb-1">
                      <h2 className="px-3 pt-2 pb-1 text-[0.68rem] font-bold tracking-[0.09em] text-encre-3 uppercase">{titre}</h2>
                      <ul>
                        {liste.map(({ href, libelle, icone: Icone, actif }) => (
                          <li key={href}>
                            <Link
                              href={href}
                              onClick={() => setOuvert(false)}
                              aria-current={actif(chemin) ? 'page' : undefined}
                              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[1rem] font-medium text-encre-2 active:bg-surface-2 aria-[current=page]:bg-accent-doux aria-[current=page]:text-accent"
                            >
                              <Icone size={20} strokeWidth={actif(chemin) ? 2.2 : 1.8} className="shrink-0" aria-hidden />
                              {libelle}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </nav>

              <div className="border-t border-trait px-4 pt-2 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
                {nom && (
                  <p className="truncate pt-1 text-sm text-encre-3" title={nom}>
                    {nom}
                    {role === 'visiteur' ? ' · lecture' : ''}
                  </p>
                )}
                <button type="button" onClick={seDeconnecter} className="-mx-1 flex min-h-11 items-center gap-2 rounded-xl px-1 text-sm text-encre-2 active:bg-surface-2">
                  <LogOut size={17} aria-hidden />
                  Se déconnecter
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
