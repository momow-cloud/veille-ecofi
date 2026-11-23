/**
 * Fil en mode terminal (grand écran) : trois colonnes.
 *   gauche  : dossiers, zones, thèmes avec le volume des dernières 24 h
 *   centre  : une ligne par sujet, avec ce qu'il y a de neuf
 *   droite  : le sujet sélectionné, ses articles (seul le neuf est montré), tes notes
 */
import { decalerJour, echeancesEntre } from '@ecofi/shared/calendrier';
import { Link } from 'wouter';
import { LIBELLES_REGIONS, LIBELLES_THEMES, REGIONS, THEMES, lienArchive, type Region, type Theme } from '@ecofi/shared/constantes';
import {
  Archive,
  Bookmark,
  ChevronRight,
  ExternalLink,
  Languages,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  FilePlus2,
  Lock,
  NotebookPen,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { cleDuJour, depuis, heureDe, joursDepuis, libelleJour } from '@/lib/dates';
import { useDiffere, useVisible } from '@/lib/hooks';
import { basculerTraduction, useTraduits } from '@/lib/traduction';
import { useFil } from '@/lib/useFil';
import { api, type EtatGeneral } from '@/services/api';
import type { Article, Note } from '@/services/types';
import { signalerErreur, useDroits, useFiltres, useMiseEnPage } from '@/stores';
import { FeuilleAjoutPiece, FeuilleNote } from './articles';
import { SuiviSujet, titreLigne } from './Sujet';
import { OngletsVue } from './VuesFil';

/** Grille commune aux lignes du fil et à leurs en-têtes : n°, heure (ou durée), titre, source. */
const GRILLE = 'grid grid-cols-[1.9rem_2.6rem_minmax(0,1fr)_auto] items-baseline gap-x-2.5';

/** Moins d'une heure : l'heure passe en ambre, comme une dépêche fraîche. */
const FRAICHEUR_MS = 60 * 60_000;

export function FilTerminal() {
  const filtres = useFiltres();
  const q = useDiffere(filtres.q, 300);
  const fil = useFil({
    vue: filtres.vue,
    ecartes: filtres.ecartes,
    q,
    regions: filtres.regions,
    themes: filtres.themes,
    sources: filtres.sources,
    favoris: filtres.favoris,
    ...(filtres.dossier ? { dossier: filtres.dossier } : {}),
  });
  const [selection, setSelection] = useState(0);
  const [feuille, setFeuille] = useState<'note' | 'piece' | null>(null);
  const [etat, setEtat] = useState<EtatGeneral | null>(null);
  const recherche = useRef<HTMLInputElement>(null);
  const liste = useRef<HTMLDivElement>(null);
  const article = fil.articles[selection];
  const { detailReplie, basculerDetail, detailAgrandi, montrerDetail, reduireDetail } = useMiseEnPage();
  const momentActif = filtres.vue === 'moment' && !filtres.favoris && !filtres.ecartes;

  useEffect(() => {
    api.etat().then(setEtat, () => {});
  }, [fil.articles.length === 0]);

  useEffect(() => setSelection(0), [filtres.vue, filtres.ecartes, q, filtres.regions, filtres.themes, filtres.sources, filtres.favoris, filtres.dossier]);

  useEffect(() => {
    liste.current?.querySelector(`[data-index="${selection}"]`)?.scrollIntoView({ block: 'nearest' });
    if (selection >= fil.articles.length - 5) fil.chargerSuite();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection]);

  async function basculerFavori(a: Article) {
    const maj = { ...a, favori: !a.favori };
    fil.mettreAJour(maj);
    try {
      await api.favori(a.id, maj.favori);
    } catch (e) {
      fil.mettreAJour(a);
      signalerErreur(e);
    }
  }

  return (
    <div
      className={`grid h-[calc(100dvh-2rem)] grid-rows-[minmax(0,1fr)] overflow-hidden ${detailAgrandi ? 'grid-cols-[12.5rem_minmax(0,1fr)]' : detailReplie ? 'grid-cols-[12.5rem_minmax(0,1fr)_2.75rem]' : 'grid-cols-[12.5rem_minmax(0,1fr)_minmax(24rem,34vw)]'}`}
    >
      <PanneauFiltresTerminal etat={etat} />

      <section className={`min-w-0 flex-col border-r border-trait ${detailAgrandi ? 'hidden' : 'flex'}`} aria-label="Fil d’articles">
        <div className="flex items-center gap-3 border-b border-trait px-3 py-2">
          <OngletsVue dense />
          <span className="ml-auto font-mono text-[0.66rem] tracking-wider text-encre-3 uppercase tabular-nums">
            {fil.articles.length > 0 && `${fil.articles.length}${fil.suivant ? '+' : ''} lignes`}
          </span>
        </div>
        <div className="flex items-center gap-2 border-b border-trait px-3 py-2">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-accent" aria-hidden />
            <input
              ref={recherche}
              type="search"
              value={filtres.q}
              onChange={(e) => filtres.modifier({ q: e.target.value })}
              placeholder="Rechercher   « expression »   -exclure"
              aria-label="Rechercher dans les articles"
              className="h-8 w-full rounded-sm border border-trait bg-surface pr-3 pl-8 font-mono text-[0.8rem] caret-accent outline-none placeholder:text-encre-3 focus:border-accent"
            />
          </div>
          <FiltresActifs etat={etat} />
          <button className="bouton-icone h-8 w-8" onClick={fil.recharger} aria-label="Actualiser" title="Actualiser">
            <RotateCw size={16} />
          </button>
        </div>

        {/* En-têtes de colonnes, alignés sur la grille des lignes. */}
        <div
          aria-hidden
          className={`${GRILLE} border-b border-trait bg-surface-2 py-1 pr-3 pl-2 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}
        >
          <span className="text-right">N°</span>
          <span>{momentActif ? 'Durée' : 'Heure'}</span>
          <span>{momentActif ? 'Affaire' : 'Titre'}</span>
          <span>{momentActif ? 'Sources' : 'Source'}</span>
        </div>

        <ListeDense
          moment={momentActif}
          fil={fil}
          selection={selection}
          choisir={(i, grand) => {
            setSelection(i);
            montrerDetail(grand);
          }}
          refListe={liste}
        />
      </section>

      {detailReplie ? (
        <aside className="flex flex-col items-center bg-surface py-2" aria-label="Détail replié">
          <button className="bouton-icone h-9 w-9" onClick={basculerDetail} aria-label="Déplier le détail" title="Déplier le détail">
            <PanelRightOpen size={17} />
          </button>
        </aside>
      ) : (
        <Detail
          article={article}
          basculerFavori={basculerFavori}
          actionFeuille={setFeuille}
          replier={basculerDetail}
          agrandi={detailAgrandi}
          basculerGrand={() => (detailAgrandi ? reduireDetail() : montrerDetail(true))}
        />
      )}

      {feuille === 'note' && article && <FeuilleNote articles={[article]} fermer={() => setFeuille(null)} />}
      {feuille === 'piece' && article && <FeuilleAjoutPiece article={article} fermer={() => setFeuille(null)} />}
    </div>
  );
}

function FiltresActifs({ etat }: { etat: EtatGeneral | null }) {
  const f = useFiltres();
  const dossier = etat?.dossiers.find((d) => d.id === f.dossier);
  const puces = [
    ...(dossier
      ? [
          {
            cle: 'd',
            libelle: `Dossier : ${dossier.titre}`,
            retirer: () => f.modifier({ dossier: null }),
          },
        ]
      : []),
    ...(f.favoris
      ? [
          {
            cle: 'fav',
            libelle: 'Favoris',
            retirer: () => f.modifier({ favoris: false }),
          },
        ]
      : []),
    ...(f.ecartes
      ? [
          {
            cle: 'ecartes',
            libelle: 'Écartés par le tri',
            retirer: () => f.modifier({ ecartes: false }),
          },
        ]
      : []),
    ...f.regions.map((r) => ({
      cle: r,
      libelle: LIBELLES_REGIONS[r as Region],
      retirer: () => f.basculer('regions', r),
    })),
    ...f.themes.map((t) => ({
      cle: t,
      libelle: LIBELLES_THEMES[t as Theme],
      retirer: () => f.basculer('themes', t),
    })),
  ];
  if (puces.length === 0) return null;
  return (
    <div className="flex max-w-[55%] items-center gap-1.5 overflow-hidden">
      {puces.slice(0, 3).map((p) => (
        <button
          key={p.cle}
          onClick={p.retirer}
          className="flex h-7 shrink-0 items-center gap-1 rounded-sm bg-accent px-2 font-mono text-[0.68rem] font-semibold tracking-wide text-accent-encre uppercase"
        >
          <span className="max-w-40 truncate">{p.libelle}</span> <X size={12} />
        </button>
      ))}
      {puces.length > 3 && <span className="font-mono text-xs text-encre-3">+{puces.length - 3}</span>}
      <button onClick={f.reinitialiser} className="shrink-0 font-mono text-[0.68rem] text-encre-3 uppercase hover:text-accent" title="Effacer les filtres">
        Effacer
      </button>
    </div>
  );
}

function ListeDense({
  moment,
  fil,
  selection,
  choisir,
  refListe,
}: {
  moment: boolean;
  fil: ReturnType<typeof useFil>;
  selection: number;
  /** Clic : montre le sujet à droite ; double-clic (grand) : l'affiche en grand. */
  choisir: (i: number, grand?: boolean) => void;
  refListe: React.RefObject<HTMLDivElement | null>;
}) {
  const sentinelle = useVisible(fil.chargerSuite, Boolean(fil.suivant) && !fil.chargement);
  // Mode traduction : seuls les articles hors sujet (le titre d'un sujet est déjà rédigé en français).
  const traduits = useTraduits(fil.articles.filter((a) => !a.sujet).map((a) => a.id));
  let jourPrecedent = '';
  const maintenant = Date.now();

  if (fil.erreur && fil.articles.length === 0) return <p className="p-6 text-sm text-panne">{fil.erreur}</p>;
  if (fil.chargement && fil.articles.length === 0) return <p className="p-6 text-sm text-encre-3">Chargement…</p>;
  if (fil.articles.length === 0)
    return (
      <p className="p-6 text-sm text-encre-3">
        {moment ? 'Aucune affaire en cours ne correspond (3 articles de 2 sources au moins, actifs ces 7 jours).' : 'Aucun article ne correspond.'} Élargis les
        filtres ou change de vue.
      </p>
    );

  return (
    <div
      ref={refListe}
      role="listbox"
      aria-label="Articles"
      className="min-h-0 flex-1 overflow-y-auto"
      // Filet de sécurité de la sentinelle : à 600 px du bas, on charge la suite.
      onScroll={(e) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 600) fil.chargerSuite();
      }}
    >
      {fil.articles.map((a, i) => {
        const jour = cleDuJour(a.publieLe);
        // Du moment : classé par activité, pas par date.
        const separateur = !moment && jour !== jourPrecedent;
        jourPrecedent = jour;
        const duree = a.sujet ? joursDepuis(a.sujet.debut) : 0;
        return (
          <Fragment key={a.id}>
            {moment && i === 0 && <div className="bandeau sticky top-0 z-10 px-3 py-[0.45rem]">Affaires en cours · les plus actives sur 72 h</div>}
            {separateur && <div className="bandeau sticky top-0 z-10 px-3 py-[0.45rem]">{libelleJour(a.publieLe)}</div>}
            <div
              role="option"
              data-index={i}
              aria-selected={i === selection}
              onClick={() => choisir(i)}
              onDoubleClick={() => choisir(i, true)}
              title="Clic : détail à droite · double-clic : en grand"

              className={`${GRILLE} cursor-default border-b border-l-2 border-b-trait/60 border-l-transparent py-[0.4rem] pr-3 pl-2 hover:bg-surface-2/70 aria-selected:border-l-accent aria-selected:bg-accent-doux`}
            >
              <span className="text-right font-mono text-[0.68rem] font-semibold text-accent tabular-nums" aria-hidden>
                {i + 1})
              </span>
              {moment ? (
                <span
                  className="font-mono text-[0.72rem] text-encre-3 tabular-nums"
                  title={`Suivi depuis ${duree} jour${duree > 1 ? 's' : ''} ; ${a.sujet?.recents ?? 0} articles en 72 h`}
                >
                  J+{duree}
                </span>
              ) : (
                <time
                  className={`font-mono text-[0.72rem] tabular-nums ${maintenant - new Date(a.publieLe).getTime() < FRAICHEUR_MS ? 'font-bold text-accent' : 'text-encre-2'}`}
                  title={depuis(a.publieLe)}
                >
                  {heureDe(a.publieLe)}
                </time>
              )}
              <span className="truncate text-[0.88rem] text-encre" title={traduits.de(a.id) ? a.titre : undefined}>
                {a.sujet ? titreLigne(a) : (traduits.de(a.id)?.titre ?? a.titre)}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[0.68rem] text-encre-3 uppercase">
                {a.favori && <Bookmark size={11} className="text-accent" fill="currentColor" aria-label="favori" />}
                {!moment && duree > 0 && (
                  <span className="text-accent normal-case" title={`Affaire suivie depuis ${duree} jour${duree > 1 ? 's' : ''} (voir « Du moment »)`}>
                    ↺ {duree} j
                  </span>
                )}
                {moment && a.sujet?.recents ? <span title="Articles des dernières 72 h">+{a.sujet.recents}</span> : null}
                {a.sujet ? (
                  <span
                    className="rounded-sm border border-trait px-1.5 py-px font-semibold text-encre-2 tabular-nums"
                    title={`${a.sujet.nbArticles} articles, ${a.sujet.nbSources} sources`}
                  >
                    {a.sujet.nbSources > 1 ? `${a.sujet.nbSources} src` : `${a.sujet.nbArticles} art`}
                  </span>
                ) : (
                  <span className="max-w-16 truncate xl:max-w-32" title={a.sourceNom}>{a.sourceNom}</span>
                )}
              </span>
              {a.sujet?.dernierApport && (
                <span className="col-start-3 col-end-5 truncate text-[0.78rem] text-encre-3">
                  <span className="text-accent">↳ </span>
                  {a.sujet.dernierApport}
                </span>
              )}
            </div>
          </Fragment>
        );
      })}
      <div ref={sentinelle} className="h-px" />
      {fil.chargement && <p className="p-3 text-sm text-encre-3">Chargement…</p>}
    </div>
  );
}

function Detail({
  article,
  basculerFavori,
  actionFeuille,
  replier,
  agrandi,
  basculerGrand,
}: {
  article: Article | undefined;
  basculerFavori: (a: Article) => Promise<void>;
  actionFeuille: (f: 'note' | 'piece') => void;
  replier: () => void;
  agrandi: boolean;
  basculerGrand: () => void;
}) {
  const id = useDiffere(article?.id, 180);
  const sujetId = useDiffere(article?.sujet?.id, 180);
  const [notes, setNotes] = useState<Note[]>([]);
  const traduits = useTraduits([article && !article.sujet ? id : undefined]);
  const traduction = article && !article.sujet ? traduits.de(article.id) : undefined;

  const { ecrire } = useDroits();
  useEffect(() => {
    if (!id || !ecrire) return;
    let actif = true;
    api.notes({ article: id }).then(
      (r) => actif && setNotes(r.notes),
      () => {},
    );
    return () => {
      actif = false;
    };
  }, [id, ecrire]);

  const iconeBandeau = 'flex h-7 w-7 items-center justify-center text-[var(--bandeau-encre)] opacity-70 hover:text-[var(--ambre)] hover:opacity-100';
  const bandeau = (nature: string) => (
    <div className="bandeau sticky top-0 z-10 flex h-8 items-center gap-2 pr-1 pl-4">
      <span>{nature}</span>
      <span className="ml-auto" />
      <button
        className={iconeBandeau}
        onClick={basculerGrand}
        aria-label={agrandi ? 'Revenir au fil' : 'Afficher en grand'}
        title={agrandi ? 'Revenir au fil' : 'Afficher en grand (ou double-clic sur la ligne)'}
      >
        {agrandi ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
      </button>
      {!agrandi && (
        <button className={iconeBandeau} onClick={replier} aria-label="Replier le détail" title="Replier le détail">
          <PanelRightClose size={14} />
        </button>
      )}
    </div>
  );

  if (!article)
    return (
      <aside className="min-w-0 bg-surface text-sm text-encre-3">
        {bandeau('Détail')}
        <p className="p-7">Sélectionne une ligne.</p>
      </aside>
    );

  const date = new Date(article.publieLe).toLocaleString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  });
  const bouton = (libelle: string, Icone: typeof Bookmark, action: () => void, actifEtat = false) => (
    <button
      onClick={action}
      className={`flex h-7 items-center gap-1.5 rounded-sm border px-2 font-mono text-[0.68rem] font-semibold tracking-wide uppercase hover:border-accent hover:text-accent ${actifEtat ? 'border-accent text-accent' : 'border-trait text-encre-2'}`}
    >
      <Icone size={13} fill={actifEtat ? 'currentColor' : 'none'} /> {libelle}
    </button>
  );

  return (
    <aside className="min-w-0 overflow-y-auto bg-surface" aria-label="Sujet sélectionné">
      {bandeau(article.sujet ? 'Affaire suivie' : article.payant ? 'Article · abonné' : 'Article')}
      <div className={`px-7 py-5 ${agrandi ? 'mx-auto max-w-3xl' : ''}`}>
        <div className="font-mono text-[0.7rem] tracking-wide text-encre-3 uppercase">
          {article.sujet ? (
            <>
              <span className="font-semibold text-accent">{article.sujet.nbSources} sources</span> · {article.sujet.nbArticles} articles · depuis{' '}
              {depuis(article.sujet.debut)}
            </>
          ) : (
            <>
              <span className="font-semibold text-accent">{article.sourceNom}</span> · {date}
              {article.payant && (
                <>
                  {' · '}
                  <Lock size={10} className="inline" aria-hidden /> abonné
                </>
              )}
            </>
          )}
        </div>
        <h2 className="mt-2.5 text-[1.3rem] leading-snug font-bold tracking-[-0.01em]">{traduction?.titre ?? titreLigne(article)}</h2>
        {!article.sujet &&
          (article.resume ? (
            <p className="mt-3 text-[0.95rem] leading-relaxed text-encre-2">{traduction?.resume || article.resume}</p>
          ) : (
            <p className="mt-3 text-sm text-encre-3">Pas de chapô dans le flux.</p>
          ))}
        {traduction && (
          <p className="mt-2 text-[0.8rem] leading-snug text-encre-3">
            <span className="font-mono text-[0.66rem] font-semibold tracking-wider text-accent uppercase">Traduit · original </span>
            {article.titre}
          </p>
        )}
        {!article.sujet && traduits.attente && <p className="mt-2 font-mono text-[0.68rem] text-encre-3">TRADUCTION…</p>}
        <div className="mt-4 flex flex-wrap gap-1">
          {bouton('Voir l’original', ExternalLink, () => window.open(article.url, '_blank', 'noopener,noreferrer'))}
          {article.payant &&
            lienArchive(article.url) &&
            bouton('Lire archivé', Archive, () => window.open(lienArchive(article.url), '_blank', 'noopener,noreferrer'))}
          {ecrire && bouton('Favori', Bookmark, () => void basculerFavori(article), article.favori)}
          {ecrire && bouton('Note', NotebookPen, () => actionFeuille('note'))}
          {ecrire && bouton('Analyse', FilePlus2, () => actionFeuille('piece'))}
          {bouton('Traduire', Languages, basculerTraduction, traduits.actif)}
        </div>

        {article.sujet && (
          <section className="mt-6">{sujetId ? <SuiviSujet id={sujetId} courant={article.id} /> : <p className="font-mono text-xs text-encre-3">…</p>}</section>
        )}

        {notes.length > 0 && (
          <section className="mt-8">
            <h3 className="bandeau px-2 py-1.5">Tes notes · {notes.length}</h3>
            <ul className="mt-2 space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="border-l-2 border-accent pl-3 font-texte text-[0.95rem] leading-relaxed">
                  {n.texte}
                  <span className="ml-2 font-mono text-[0.68rem] text-encre-3">{depuis(n.creeLe)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}

function PanneauFiltresTerminal({ etat }: { etat: EtatGeneral | null }) {
  const { ecrire } = useDroits();
  const f = useFiltres();
  const [ouverts, setOuverts] = useState({ regions: false, themes: false });
  const ligne = (cle: string, libelle: string, compte: number | undefined, actif: boolean, action: () => void) => (
    <button
      key={cle}
      onClick={action}
      aria-pressed={actif}
      className="flex w-full items-center gap-2 rounded-sm px-2 py-[0.3rem] text-left text-[0.82rem] text-encre-2 hover:bg-surface-2 hover:text-encre aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-accent-encre"
    >
      <span className="min-w-0 flex-1 truncate">{libelle}</span>
      {compte !== undefined && <span className={`font-mono text-[0.72rem] tabular-nums ${compte === 0 ? 'opacity-40' : ''}`}>{compte}</span>}
    </button>
  );

  const titre = (t: string, aide?: string) => (
    <h2 className="bandeau -mx-2 mt-4 mb-1 flex items-baseline justify-between px-4 py-1.5 first:-mt-3">
      {t} {aide && <span className="font-normal text-[var(--bandeau-encre)] opacity-60">{aide}</span>}
    </h2>
  );

  // Zones et thèmes : repliés par défaut, et seulement ce qui a bougé en 24 h (ou ce qui est coché).
  const repliable = (
    cle: 'regions' | 'themes',
    t: string,
    valeurs: readonly string[],
    libelles: Record<string, string>,
    comptes: Record<string, number> | undefined,
  ) => {
    const actifs = f[cle];
    const visibles = valeurs.filter((v) => (comptes?.[v] ?? 0) > 0 || actifs.includes(v));
    const ouvert = ouverts[cle] || actifs.length > 0;
    return (
      <div className="mt-4">
        <button
          onClick={() => setOuverts((o) => ({ ...o, [cle]: !o[cle] }))}
          aria-expanded={ouvert}
          className="bandeau -mx-2 flex w-[calc(100%+1rem)] items-center gap-1 px-3 py-1.5 hover:brightness-125"
        >
          <ChevronRight size={12} className={`transition-transform ${ouvert ? 'rotate-90' : ''}`} />
          {t}
          {actifs.length > 0 && (
            <span className="ml-auto font-normal text-[var(--bandeau-encre)]">
              {actifs.length} actif{actifs.length > 1 ? 's' : ''}
            </span>
          )}
        </button>
        {ouvert && <div className="mt-1">{visibles.map((v) => ligne(v, libelles[v] ?? v, comptes?.[v], actifs.includes(v), () => f.basculer(cle, v)))}</div>}
      </div>
    );
  };

  return (
    <nav aria-label="Filtres du fil" className="flex flex-col overflow-y-auto border-r border-trait px-2 py-3">
      {ecrire && (
        <>
          {titre('Dossiers', '24 h')}
          {etat?.dossiers.length ? (
            etat.dossiers.map((d) => ligne(d.id, d.titre, d.nouveaux24h, f.dossier === d.id, () => f.modifier({ dossier: f.dossier === d.id ? null : d.id })))
          ) : (
            <p className="px-2 text-xs text-encre-3">Aucun dossier suivi.</p>
          )}
        </>
      )}
      <div className={ecrire ? 'mt-2' : ''}>
        {ecrire && ligne('favoris', 'Favoris', undefined, f.favoris, () => f.modifier({ favoris: !f.favoris, ecartes: false }))}
        <span title="Faits divers, sport, culture… écartés du fil par le tri économique et financier (24 h). Pour vérifier le tri.">
          {ligne('ecartes', 'Écartés', etat?.ecartes24h, f.ecartes, () => f.modifier({ ecartes: !f.ecartes, favoris: false }))}
        </span>
      </div>
      {repliable('regions', 'Zones', REGIONS, LIBELLES_REGIONS, etat?.regions24h)}
      {repliable('themes', 'Thèmes', THEMES, LIBELLES_THEMES, etat?.themes24h)}
      <Agenda />
    </nav>
  );
}

/** Aujourd'hui à Paris, AAAA-MM-JJ. */
const aujourdhui = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

/** Échéances des 14 prochains jours, en bas de la colonne de gauche (six au plus). */
function Agenda() {
  const jour = aujourdhui();
  const echeances = echeancesEntre(jour, decalerJour(jour, 14)).slice(0, 6);
  return (
    <section className="mt-auto pt-4" aria-label="Prochaines échéances">
      <Link href="/calendrier" className="bandeau -mx-2 flex items-baseline justify-between px-4 py-1.5 hover:brightness-125">
        Agenda <span className="font-normal text-[var(--bandeau-encre)] opacity-60">14 j</span>
      </Link>
      <ul className="mt-1 space-y-px">
        {echeances.length === 0 && <li className="px-2 text-xs text-encre-3">Rien dans les 14 jours.</li>}
        {echeances.map((e) => (
          <li key={`${e.date}-${e.institution}-${e.libelle}`}>
            <Link
              href="/calendrier"
              title={`${e.institution} : ${e.libelle}${e.verifie ? '' : ' (date à vérifier)'}`}
              className="grid grid-cols-[2.6rem_minmax(0,1fr)] gap-x-1.5 rounded-sm px-2 py-[0.2rem] text-[0.74rem] leading-snug hover:bg-surface-2"
            >
              <span className={`font-mono text-[0.68rem] tabular-nums ${e.date === jour ? 'font-bold text-accent' : 'text-encre-2'}`}>
                {e.date === jour ? 'AUJ.' : `${e.date.slice(8)}/${e.date.slice(5, 7)}`}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-encre">
                  {e.institution}
                  {!e.verifie && <span className="text-encre-3"> ?</span>}
                </span>
                <span className="line-clamp-2 text-encre-3">{e.libelle}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
