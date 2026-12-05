/** API de l'app (cookie de session requis, sauf connexion). */
import { Hono, type Context } from 'hono';
import type { z } from 'zod';
import {
  ACTIONS_ATELIER,
  fenetreArticles,
  MOTS_SERIES,
  serieParId,
  avisSchema,
  appelerGemini,
  dateParis,
  dossierSchema,
  ErreurGemini,
  jalonSchema,
  lireModeles,
  lireReponsePropositions,
  lireReponseTraduction,
  MODELES_TRADUCTION,
  noteSchema,
  pieceSchema,
  promptAtelier,
  promptEssentiel,
  promptFond,
  promptHebdo,
  promptSynthese,
  lireReponseSynthese,
  lireReponseHebdo,
  decrireCouverture,
  promptPrecedents,
  promptPropositionsJalons,
  promptTraduction,
  resoudreReferences,
  retirerSection,
  type ActionAtelier,
  type ArticleContexte,
  banqueCommunique,
  idCommuniqueValide,
  type LangueCommunique,
} from '@ecofi/shared';
import { frontParId, frontsDe } from '@ecofi/shared/catalogue';
import { connexion, deconnexion, etatSession, exigerDroits, exigerSession } from '../auth.ts';
import * as comptes from '../db/comptes.ts';
import {
  articlesParIds,
  avecFavoris,
  compterCibles,
  HEURES_JOUR,
  lireSujet,
  listerArticles,
  listerMoment,
  marquerFavori,
  type ArticleVue,
  type PageArticles,
} from '../db/articles.ts';
import * as atelier from '../db/atelier.ts';
import { datesBriefings, etatGeneral, exporter, lireBriefing, listerSources, volumesParTheme } from '../db/lecture.ts';
import { lireBanquesCentrales, lireCourbes, lirePositions, lireSeries } from '../db/series.ts';
import { secoursIa } from '../secours.ts';
import { ErreurCommunique, lireCommunique, listerCommuniques } from '../communiques.ts';
import * as jalons from '../db/jalons.ts';
import * as hebdo from '../db/hebdo.ts';
import * as avis from '../db/avis.ts';
import { enregistrerTraductions, preparerTraductions } from '../db/traductions.ts';
import type { Compte, Contexte, Env } from '../env.ts';
import * as abonnements from '../db/abonnements.ts';
import { courrielBriefing, courrielConfirmation, courrielDisponible, envoyerCourriel } from '../courriel.ts';

/**
 * Message montré à l'écran quand la rédaction échoue : rien n'y nomme le modèle ni le fournisseur
 * (décidé par MOH le 05/12/2026, repris de la veille géopo). Le détail part dans les journaux du
 * Worker. « quota » reste dans le message passager, comme en géopo (aucun écran de l'éco ne s'en sert).
 */
function messageRedaction(e: unknown): string {
  const detail = e instanceof Error ? e.message : String(e);
  console.error(`Rédaction en échec : ${detail}`);
  if (e instanceof ErreurGemini && /\b(429|503)\b|quota|high demand|RESOURCE_EXHAUSTED/i.test(detail)) {
    return 'Service de rédaction saturé (quota) : réessaie dans une minute.';
  }
  return 'La rédaction n’a pas abouti : réessaie dans un moment.';
}

export const app = new Hono<Contexte>();

app.post('/auth/connexion', connexion);
app.post('/auth/deconnexion', deconnexion);
app.get('/auth/etat', etatSession);

app.use('*', exigerSession);
app.use('*', exigerDroits);

/** Compte connecté (posé par exigerSession). */
const moi = (c: Context<Contexte>): Compte => c.get('compte');
const estVisiteur = (c: Context<Contexte>) => moi(c).role === 'visiteur';
/** « Face à ta lecture » confronte l'actualité aux dossiers de MOH : à lui seul. */
const SECTION_LECTURE = 'Face à ta lecture';
const pourLecteur = <T extends { contenu: string } | null>(c: Context<Contexte>, fiche: T): T =>
  fiche && moi(c).role !== 'admin' ? { ...fiche, contenu: retirerSection(fiche.contenu, SECTION_LECTURE) } : fiche;
const pageAvecFavoris = async (c: Context<Contexte>, page: PageArticles): Promise<PageArticles> => ({
  ...page,
  articles: await avecFavoris(c.env.DB, moi(c).id, page.articles),
});

async function corpsValide<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S> | Response> {
  const brut: unknown = await c.req.json().catch(() => undefined);
  const r = schema.safeParse(brut);
  if (!r.success) {
    return c.json(
      {
        erreur: 'données invalides',
        details: r.error.issues.map((i) => `${i.path.join('.')} : ${i.message}`),
      },
      400,
    );
  }
  return r.data;
}

const liste = (v: string | undefined) =>
  v
    ? v
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
    : undefined;
/** « mots=a|b&mots=c » : au moins un mot de chaque groupe. */
const groupesMots = (valeurs: string[] | undefined) => {
  const groupes = (valeurs ?? [])
    .map((v) =>
      v
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 80),
    )
    .filter((g) => g.length);
  return groupes.length ? groupes.slice(0, 6) : undefined;
};

// ── Articles ──────────────────────────────────────────────────────────

// vue=jour : les dernières 24 h ; vue=moment : les affaires en cours (une ligne par sujet) ; sinon tout.
app.get('/articles', async (c) => {
  const q = c.req.query();
  const filtres = {
    q: q.q?.trim() || undefined,
    regions: liste(q.regions),
    themes: liste(q.themes),
    sources: liste(q.sources),
    dossier: q.dossier || undefined,
    mots: groupesMots(c.req.queries('mots')),
    compte: moi(c).id,
  };
  const ecartes = q.ecartes === '1';
  if (q.vue === 'moment' && q.favoris !== '1' && !ecartes) return c.json(await pageAvecFavoris(c, await listerMoment(c.env.DB, filtres)));
  const page = await listerArticles(c.env.DB, {
    ...filtres,
    favoris: q.favoris === '1',
    ecartes,
    depuis: q.vue === 'jour' && !ecartes ? new Date(Date.now() - HEURES_JOUR * 3_600_000).toISOString() : undefined,
    avant: q.avant || undefined,
    limite: q.limite ? Number(q.limite) : undefined,
    // Une ligne par sujet, sauf pour les favoris (on les veut tous) ou si on demande le fil brut.
    grouper: q.favoris !== '1' && q.brut !== '1' && !ecartes,
  });
  return c.json(await pageAvecFavoris(c, page));
});

// Catalogue : volume de chaque cible sur les 7 derniers jours (articles visibles).
app.post('/catalogue/comptes', async (c) => {
  const corps = (await c.req.json().catch(() => ({}))) as {
    cibles?: unknown;
    jours?: unknown;
  };
  if (!Array.isArray(corps.cibles)) return c.json({ erreur: 'cibles attendues' }, 400);
  const texte = (v: unknown) => (typeof v === 'string' ? v.slice(0, 120) : null);
  const textes = (v: unknown) =>
    Array.isArray(v)
      ? v
          .map(texte)
          .filter((x): x is string => Boolean(x))
          .slice(0, 80)
      : undefined;
  // Fenêtre en jours : 7 par défaut (catalogue, accueil), 1 pour la carte. Bornée à 1…30.
  const jours = typeof corps.jours === 'number' && Number.isFinite(corps.jours) ? Math.min(30, Math.max(1, Math.round(corps.jours))) : 7;
  const depuis = new Date(Date.now() - jours * 86_400_000).toISOString();
  const cibles = corps.cibles.slice(0, 120).flatMap((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const id = texte(o.id);
    if (!id) return [];
    const mots = textes(o.mots);
    return [
      {
        id,
        f: {
          regions: textes(o.regions),
          themes: textes(o.themes),
          mots: mots?.length ? [mots] : undefined,
          depuis,
        },
      },
    ];
  });
  return c.json({ comptes: await compterCibles(c.env.DB, cibles) });
});

app.get('/sujets/:id', async (c) => {
  const r = await lireSujet(c.env.DB, c.req.param('id'));
  if (!r) return c.json({ erreur: 'sujet introuvable' }, 404);
  // Grands dossiers dont relève le sujet : un lien vers leur chronologie.
  const fronts = frontsDe(
    r.articles.map((a) => a.titre),
    r.articles.map((a) => a.resume),
  ).map((f) => ({ id: f.id, libelle: f.libelle }));
  return c.json({
    ...r,
    articles: await avecFavoris(c.env.DB, moi(c).id, r.articles),
    fronts,
  });
});

// « Ça rappelle… » : précédents historiques du sujet (mis en cache ; refaire = nouvel appel).
app.get('/sujets/:id/precedents', async (c) =>
  c.json({
    precedents: await jalons.lirePrecedents(c.env.DB, c.req.param('id')),
  }),
);

app.post('/sujets/:id/precedents', async (c) => {
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);
  const db = c.env.DB;
  const id = c.req.param('id');
  const r = await lireSujet(db, id);
  if (!r) return c.json({ erreur: 'sujet introuvable' }, 404);
  const articles = r.articles.slice(0, 20).reverse();
  const fronts = frontsDe(
    articles.map((a) => a.titre),
    articles.map((a) => a.resume),
  );
  const prompt = promptPrecedents({
    titre: r.sujet.titre ?? r.articles[0]?.titre ?? '',
    articles: articles.map((a) => ({
      id: a.id,
      source: a.sourceNom,
      url: a.url,
      titre: a.titre,
      resume: a.resume,
      publieLe: a.publieLe,
      apport: a.apport,
    })),
    chronologies: await jalons.chronologies(db, fronts),
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.5,
      maxSortie: 4096,
    });
    return c.json({
      precedents: await jalons.enregistrerPrecedents(db, id, resoudreReferences(texte, prompt.refs), modele),
    });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

// ── Grands dossiers : chronologie ─────────────────────────────────────

app.get('/jalons/comptes', async (c) => c.json({ comptes: await jalons.compterJalons(c.env.DB) }));

app.get('/fronts/:id/jalons', async (c) => {
  if (!frontParId(c.req.param('id'))) return c.json({ erreur: 'grand dossier inconnu' }, 404);
  return c.json({
    jalons: await jalons.listerJalons(c.env.DB, c.req.param('id')),
  });
});

app.post('/fronts/:id/jalons', async (c) => {
  if (!frontParId(c.req.param('id'))) return c.json({ erreur: 'grand dossier inconnu' }, 404);
  const d = await corpsValide(c, jalonSchema);
  if (d instanceof Response) return d;
  return c.json({ jalon: await jalons.creerJalon(c.env.DB, c.req.param('id'), d) }, 201);
});

// Jalons antérieurs à la veille, proposés de mémoire par Gemini : tous « à vérifier ».
app.post('/fronts/:id/jalons/proposer', async (c) => {
  const front = frontParId(c.req.param('id'));
  if (!front) return c.json({ erreur: 'grand dossier inconnu' }, 404);
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);
  const db = c.env.DB;
  const [chrono] = await jalons.chronologies(db, [front], 80);
  const prompt = promptPropositionsJalons(front, chrono?.jalons ?? []);
  try {
    const { texte } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.2,
      maxSortie: 8192,
      json: true,
    });
    const propositions = lireReponsePropositions(texte);
    if (!propositions) return c.json({ erreur: 'Réponse illisible : réessaie.' }, 502);
    const ajoutes = await jalons.ajouterPropositions(db, front.id, propositions);
    return c.json({ ajoutes, jalons: await jalons.listerJalons(db, front.id) });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

// ── Grands dossiers : page (l'essentiel, affaires, analyses, favoris) ──

/** Sources d'analyse de fond, par opposition à la presse quotidienne. */
const TYPES_ANALYSE = ['revue', 'think-tank', 'institution'];
const ilYaJours = (jours: number) => new Date(Date.now() - jours * 86_400_000).toISOString();
const versContexte = (a: ArticleVue): ArticleContexte => ({
  id: a.id,
  source: a.sourceNom,
  url: a.url,
  titre: a.titre,
  resume: a.resume,
  publieLe: a.publieLe,
});

app.get('/fronts/:id/page', async (c) => {
  const front = frontParId(c.req.param('id'));
  if (!front?.mots) return c.json({ erreur: 'grand dossier inconnu' }, 404);
  const db = c.env.DB;
  const mots = [front.mots];
  const compte = moi(c);
  const visiteur = compte.role === 'visiteur';
  const [essentiel, fond, affaires, analyses, favoris, lecture] = await Promise.all([
    jalons.lireEssentiel(db, front.id),
    jalons.lireFond(db, front.id),
    listerMoment(db, { mots }, 8),
    listerArticles(db, {
      mots,
      typesSources: TYPES_ANALYSE,
      depuis: ilYaJours(90),
      limite: 8,
    }),
    visiteur
      ? Promise.resolve({ articles: [], suivant: null })
      : listerArticles(db, {
          mots,
          favoris: true,
          compte: compte.id,
          limite: 12,
        }),
    visiteur ? Promise.resolve([]) : atelier.dossiersDuFront(db, compte.id, [front.id]),
  ]);
  const [aff, ana, fav] = await Promise.all([affaires, analyses, favoris].map((p) => avecFavoris(db, compte.id, p.articles)));
  return c.json({
    essentiel: pourLecteur(c, essentiel),
    fond,
    affaires: aff,
    analyses: ana,
    favoris: fav,
    lecture,
  });
});

// « L'essentiel » : fiche de situation écrite par Gemini (mise en cache ; refaire = nouvel appel).
app.post('/fronts/:id/essentiel', async (c) => {
  const front = frontParId(c.req.param('id'));
  if (!front?.mots) return c.json({ erreur: 'grand dossier inconnu' }, 404);
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);
  const db = c.env.DB;
  const mots = [front.mots];
  const [recents, analyses, [chrono], lecture] = await Promise.all([
    listerArticles(db, {
      mots,
      depuis: ilYaJours(21),
      grouper: true,
      limite: 80,
    }),
    listerArticles(db, {
      mots,
      typesSources: TYPES_ANALYSE,
      depuis: ilYaJours(90),
      limite: 10,
    }),
    jalons.chronologies(db, [front], 60),
    // Sa lecture n'entre que pour MOH : la fiche est partagée, et « Face à ta lecture » lui est retirée chez les autres.
    moi(c).role === 'admin' ? atelier.dossiersDuFront(db, moi(c).id, [front.id]) : Promise.resolve([]),
  ]);
  // Les affaires les plus couvertes d'abord, puis remises dans l'ordre du temps.
  const affaires = [...recents.articles]
    .sort((a, b) => (b.sujet?.nbSources ?? 1) - (a.sujet?.nbSources ?? 1))
    .slice(0, 35)
    .sort((a, b) => a.publieLe.localeCompare(b.publieLe));
  const vus = new Set(affaires.map((a) => a.id));
  const fond = analyses.articles.filter((a) => !vus.has(a.id));
  if (affaires.length + fond.length === 0) return c.json({ erreur: 'Aucun article récent sur ce dossier : rien à résumer.' }, 409);
  const prompt = promptEssentiel({
    front,
    affaires: affaires.map((a) => ({
      titre: a.sujet?.titre ?? a.titre,
      nbSources: a.sujet?.nbSources ?? 1,
      apport: a.sujet?.dernierApport ?? a.apport,
      article: versContexte(a),
    })),
    analyses: fond.map(versContexte),
    chronologie: chrono?.jalons ?? [],
    aujourdhui: dateParis(),
    dossiers: lecture,
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.3,
      maxSortie: 4096,
    });
    const essentiel = await jalons.enregistrerEssentiel(db, front.id, resoudreReferences(texte, prompt.refs), modele, affaires.length + fond.length);
    return c.json({ essentiel: pourLecteur(c, essentiel) });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

// « Le fond » : acteurs, enjeux, N.B. historiques. Analyses de fond sur un an (revues et think
// tanks d'abord), actualité du mois, chronologie ; l'histoire vient de la mémoire de Gemini, marquée.
app.post('/fronts/:id/fond', async (c) => {
  const r = await construireFond(c.env, c.req.param('id'));
  return 'fond' in r ? c.json({ fond: r.fond }) : c.json({ erreur: r.erreur }, r.statut);
});

/**
 * Écrit « Le fond » d'un grand dossier et l'enregistre. Appelé au clic (« Construire le fond ») et
 * par le collecteur, qui fait d'office les dossiers sans fond ou au fond trop ancien.
 */
export async function construireFond(
  env: Env,
  id: string,
): Promise<{ fond: jalons.Essentiel } | { erreur: string; statut: 404 | 409 | 502 | 503 }> {
  const front = frontParId(id);
  if (!front?.mots) return { erreur: 'grand dossier inconnu', statut: 404 };
  if (!env.GEMINI_API_KEY) return { erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.', statut: 503 };
  const db = env.DB;
  const mots = [front.mots];
  const [analyses, recents, [chrono]] = await Promise.all([
    listerArticles(db, {
      mots,
      typesSources: TYPES_ANALYSE,
      depuis: ilYaJours(365),
      limite: 40,
    }),
    listerArticles(db, {
      mots,
      depuis: ilYaJours(30),
      grouper: true,
      limite: 60,
    }),
    jalons.chronologies(db, [front], 60),
  ]);
  const vus = new Set(analyses.articles.map((a) => a.id));
  const affaires = [...recents.articles]
    .filter((a) => !vus.has(a.id))
    .sort((a, b) => (b.sujet?.nbSources ?? 1) - (a.sujet?.nbSources ?? 1))
    .slice(0, 25)
    .map((a) => ({ ...versContexte(a), titre: a.sujet?.titre ?? a.titre }));
  if (analyses.articles.length + affaires.length === 0) return { erreur: 'Aucun article sur ce dossier : rien sur quoi s’appuyer.', statut: 409 };
  const prompt = promptFond({
    front,
    analyses: analyses.articles.map(versContexte),
    affaires,
    chronologie: chrono?.jalons ?? [],
    aujourdhui: dateParis(),
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: env.GEMINI_API_KEY,
      modeles: lireModeles(env.GEMINI_MODELS),
      secours: secoursIa(env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.3,
      maxSortie: 8192,
    });
    const fond = await jalons.enregistrerFond(db, front.id, resoudreReferences(texte, prompt.refs), modele, analyses.articles.length + affaires.length);
    return { fond };
  } catch (e) {
    return { erreur: messageRedaction(e), statut: 502 };
  }
}

// ── Lecture de la semaine ─────────────────────────────────────────────
// Sept derniers jours glissants, rangés sous le lundi de la semaine en cours (heure de Paris).

const SEMAINE = /^\d{4}-\d{2}-\d{2}$/;
/** Une lecture par compte ; une seule, sans dossiers, pour tous les visiteurs. */
const cleHebdo = (c: Context<Contexte>) => (estVisiteur(c) ? hebdo.HEBDO_PUBLIC : moi(c).id);

app.get('/hebdo', async (c) => {
  const db = c.env.DB;
  const courante = hebdo.lundiDe(dateParis());
  const demandee = c.req.query('semaine');
  if (demandee && !SEMAINE.test(demandee)) return c.json({ erreur: 'semaine invalide' }, 400);
  const [lecture, semaines] = await Promise.all([hebdo.lireHebdo(db, cleHebdo(c), demandee ?? courante), hebdo.semainesLues(db, cleHebdo(c))]);
  return c.json({ courante, lecture, semaines });
});

app.post('/hebdo', async (c) => {
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);
  const db = c.env.DB;
  const fin = dateParis();
  const debut = dateParis(new Date(Date.now() - 6 * 86_400_000));
  const visiteur = estVisiteur(c);
  // Les visiteurs partagent une lecture : la première de la semaine reste, pas de « Refaire ».
  if (visiteur && (await hebdo.lireHebdo(db, hebdo.HEBDO_PUBLIC, hebdo.lundiDe(fin)))) {
    return c.json({ erreur: 'La synthèse de cette semaine est déjà écrite.' }, 409);
  }
  const [recents, analyses, dossiers, pieces] = await Promise.all([
    listerArticles(db, { depuis: ilYaJours(7), grouper: true, limite: visiteur ? 200 : 120 }),
    listerArticles(db, {
      typesSources: TYPES_ANALYSE,
      depuis: ilYaJours(7),
      limite: 15,
    }),
    visiteur ? Promise.resolve([]) : atelier.listerDossiers(db, moi(c).id),
    visiteur ? Promise.resolve([]) : atelier.listerPieces(db, moi(c).id),
  ]);
  const vus = new Set(analyses.articles.map((a) => a.id));
  // Les affaires les plus couvertes de la semaine, remises dans l'ordre du temps.
  const affaires = recents.articles
    .filter((a) => !vus.has(a.id))
    .sort((a, b) => (b.sujet?.nbSources ?? 1) - (a.sujet?.nbSources ?? 1))
    .slice(0, visiteur ? 70 : 45)
    .sort((a, b) => a.publieLe.localeCompare(b.publieLe));
  if (affaires.length + analyses.articles.length === 0) return c.json({ erreur: 'Aucun article cette semaine : rien à relier.' }, 409);
  if (visiteur) return ecrireSynthese(c, { debut, fin, affaires, analyses: analyses.articles });
  const il90j = dateParis(new Date(Date.now() - 90 * 86_400_000));
  const prompt = promptHebdo({
    semaine: { debut, fin },
    affaires: affaires.map((a) => ({
      titre: a.sujet?.titre ?? a.titre,
      nbSources: a.sujet?.nbSources ?? 1,
      apport: a.sujet?.dernierApport ?? a.apport,
      article: versContexte(a),
    })),
    analyses: analyses.articles.map(versContexte),
    dossiers: dossiers.filter((d) => d.actif),
    enCours: pieces.filter((p) => p.statut !== 'publie').slice(0, 12),
    publiees: pieces
      .filter((p) => p.statut === 'publie' && (p.publieLe ?? '') >= il90j)
      .map((p) => p.titre)
      .slice(0, 15),
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.4,
      maxSortie: 6144,
    });
    const { contenu, angles } = lireReponseHebdo(texte, prompt.refs);
    const lecture = await hebdo.enregistrerHebdo(db, cleHebdo(c), {
      semaine: hebdo.lundiDe(fin),
      debut,
      fin,
      contenu,
      angles,
      modele,
      nbArticles: affaires.length + analyses.articles.length,
    });
    return c.json({ lecture });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

/**
 * Synthèse des visiteurs : l'actualité économique et financière de la semaine en prose, pour un public
 * non spécialiste. Plus d'affaires (70), pas de dossiers ni d'angles, aucune référence dans le texte.
 */
async function ecrireSynthese(
  c: Context<Contexte>,
  o: { debut: string; fin: string; affaires: Awaited<ReturnType<typeof listerArticles>>['articles']; analyses: Awaited<ReturnType<typeof listerArticles>>['articles'] },
) {
  const prompt = promptSynthese({
    semaine: { debut: o.debut, fin: o.fin },
    affaires: o.affaires.map((a) => ({
      titre: a.sujet?.titre ?? a.titre,
      nbSources: a.sujet?.nbSources ?? 1,
      apport: a.sujet?.dernierApport ?? a.apport,
      article: versContexte(a),
    })),
    analyses: o.analyses.map(versContexte),
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY!,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.6,
      maxSortie: 8192,
    });
    const lecture = await hebdo.enregistrerHebdo(c.env.DB, hebdo.HEBDO_PUBLIC, {
      semaine: hebdo.lundiDe(o.fin),
      debut: o.debut,
      fin: o.fin,
      contenu: lireReponseSynthese(texte),
      angles: [],
      modele,
      nbArticles: o.affaires.length + o.analyses.length,
    });
    return c.json({ lecture });
  } catch (e) {
    return c.json({ erreur: messageRedaction(e) }, 502);
  }
}

// Un angle devient une idée de l'atelier (titre, thèse, articles d'appui) ; une seule fois.
app.post('/hebdo/:semaine/angles/:n/piece', async (c) => {
  const db = c.env.DB;
  const compte = moi(c).id;
  const lecture = await hebdo.lireHebdo(db, compte, c.req.param('semaine'));
  const n = Number(c.req.param('n'));
  const angle = lecture?.angles[n];
  if (!lecture || !angle) return c.json({ erreur: 'angle introuvable' }, 404);
  const existante = angle.pieceId ? await atelier.lirePiece(db, compte, angle.pieceId) : null;
  if (existante) return c.json({ piece: existante, existante: true });
  const piece = await atelier.creerPiece(
    db,
    compte,
    pieceSchema.parse({
      titre: angle.titre.slice(0, 200),
      these: angle.these,
      articleIds: angle.articleIds.slice(0, 40),
    }),
  );
  await hebdo.lierAngle(
    db,
    compte,
    lecture.semaine,
    lecture.angles.map((a, i) => (i === n ? { ...a, pieceId: piece.id } : a)),
  );
  return c.json({ piece, existante: false }, 201);
});

app.put('/jalons/:id', async (c) => {
  const d = await corpsValide(c, jalonSchema);
  if (d instanceof Response) return d;
  const jalon = await jalons.modifierJalon(c.env.DB, c.req.param('id'), d);
  return jalon ? c.json({ jalon }) : c.json({ erreur: 'jalon introuvable' }, 404);
});

app.delete('/jalons/:id', async (c) =>
  (await jalons.supprimerJalon(c.env.DB, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ erreur: 'jalon introuvable' }, 404),
);

app.get('/articles/par-ids', async (c) => {
  const ids = (liste(c.req.query('ids')) ?? []).slice(0, 100);
  return c.json({
    articles: await avecFavoris(c.env.DB, moi(c).id, await articlesParIds(c.env.DB, ids)),
  });
});

app.post('/articles/:id/favori', async (c) => {
  const corps = (await c.req.json().catch(() => ({}))) as { favori?: unknown };
  const ok = await marquerFavori(c.env.DB, moi(c).id, c.req.param('id'), corps.favori === true);
  return ok ? c.json({ ok: true }) : c.json({ erreur: 'article introuvable' }, 404);
});

// Traduction en français, à la demande : titre et extrait seulement, mise en cache en base.
// Réponse : id → { titre, resume }, ou null si l'article est déjà en français.
app.post('/traductions', async (c) => {
  const corps = (await c.req.json().catch(() => ({}))) as { ids?: unknown };
  if (!Array.isArray(corps.ids)) return c.json({ erreur: 'ids attendus' }, 400);
  const ids = [...new Set(corps.ids.filter((x): x is string => typeof x === 'string' && x.length <= 64))].slice(0, 40);
  const db = c.env.DB;
  const { connues, aFaire } = await preparerTraductions(db, ids);
  if (aFaire.length === 0) return c.json({ traductions: connues });
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);

  const prompt = promptTraduction(aFaire);
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: [...new Set([...MODELES_TRADUCTION, ...lireModeles(c.env.GEMINI_MODELS)])],
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.1,
      maxSortie: 4096,
      json: true,
    });
    const nouvelles = lireReponseTraduction(texte, prompt);
    await enregistrerTraductions(db, nouvelles, modele);
    return c.json({
      traductions: { ...connues, ...Object.fromEntries(nouvelles) },
    });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

// ── Avis sur les sorties de l'IA ──────────────────────────────────────

app.get('/avis', async (c) => {
  const cles = (liste(c.req.query('cles')) ?? []).slice(0, 40);
  return c.json({ avis: await avis.lireAvis(c.env.DB, cles) });
});

app.get('/avis/bilan', async (c) => c.json(await avis.bilanAvis(c.env.DB)));

app.put('/avis', async (c) => {
  const a = await corpsValide(c, avisSchema);
  if (a instanceof Response) return a;
  return c.json({ avis: await avis.enregistrerAvis(c.env.DB, a) });
});

app.delete('/avis/:cle', async (c) =>
  (await avis.supprimerAvis(c.env.DB, c.req.param('cle'))) ? c.json({ ok: true }) : c.json({ erreur: 'avis introuvable' }, 404),
);

// ── Sources, briefings, export ────────────────────────────────────────


app.get('/sources', async (c) => c.json({ sources: await listerSources(c.env.DB) }));

// Séries de la BCE (taux directeur, inflation, monnaie, crédit) : lecture pour tous les comptes.
app.get('/series', async (c) => c.json(await lireSeries(c.env.DB)));

// Courbes des taux (Treasuries, AAA zone euro) : lecture pour tous les comptes.
app.get('/courbes', async (c) => c.json(await lireCourbes(c.env.DB)));

// Banques centrales (taux directeurs, BRI) : lecture pour tous les comptes.
app.get('/banques-centrales', async (c) => c.json(await lireBanquesCentrales(c.env.DB)));

// Positionnement des spéculateurs (CFTC) : lecture pour tous les comptes.
app.get('/positions', async (c) => c.json(await lirePositions(c.env.DB)));

// Communiqués de politique monétaire (BCE, Fed), lus à la demande sur le site de la banque :
// la liste, puis deux textes à comparer (la comparaison se fait dans le navigateur). Rien dans D1.
app.get('/communiques/:banque', async (c) => {
  const banque = banqueCommunique(c.req.param('banque'));
  if (!banque) return c.json({ erreur: 'banque inconnue' }, 404);
  try {
    const entrees = await listerCommuniques(banque.id);
    c.header('cache-control', 'private, max-age=3600');
    return c.json({ banque: banque.id, entrees });
  } catch (e) {
    return c.json({ erreur: e instanceof ErreurCommunique ? e.message : 'site de la banque injoignable' }, 502);
  }
});

app.get('/communiques/:banque/textes', async (c) => {
  const banque = banqueCommunique(c.req.param('banque'));
  if (!banque) return c.json({ erreur: 'banque inconnue' }, 404);
  const langue = (c.req.query('langue') ?? banque.langues[0]) as LangueCommunique;
  if (!banque.langues.includes(langue)) return c.json({ erreur: 'langue non publiée' }, 400);
  const ids = [c.req.query('ancien') ?? '', c.req.query('nouveau') ?? ''];
  if (!ids.every((id) => idCommuniqueValide(banque.id, id))) return c.json({ erreur: 'identifiant de communiqué invalide' }, 400);
  try {
    // L'un après l'autre : les appels au même site sont de toute façon espacés.
    const ancien = await lireCommunique(banque.id, ids[0]!, langue);
    const nouveau = await lireCommunique(banque.id, ids[1]!, langue);
    // Un texte publié ne change plus.
    c.header('cache-control', 'private, max-age=604800');
    return c.json({ ancien, nouveau });
  } catch (e) {
    return c.json({ erreur: e instanceof ErreurCommunique ? e.message : 'site de la banque injoignable' }, 502);
  }
});

// « Pourquoi ça a bougé » : articles du fil qui citent la série autour de la période du mouvement
// (mots-clés de MOTS_SERIES, fenêtre de fenetreArticles). Une ligne par sujet.
app.get('/mouvements/:id/articles', async (c) => {
  const serie = serieParId(c.req.param('id'));
  const mots = MOTS_SERIES[c.req.param('id')];
  const periode = c.req.query('periode') ?? '';
  if (!mots || !serie) return c.json({ erreur: 'série inconnue' }, 404);
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(periode)) return c.json({ erreur: 'période invalide' }, 400);
  const { depuis, jusque } = fenetreArticles(serie, periode);
  return c.json(await pageAvecFavoris(c, await listerArticles(c.env.DB, { mots: [mots], depuis, jusque, limite: 8, grouper: true, compte: moi(c).id })));
});

// Volume du fil par jour et par thème (7 à 400 jours, 60 par défaut) : lecture pour tous les comptes.
app.get('/volumes', async (c) => {
  const jours = Math.min(400, Math.max(7, Math.trunc(Number(c.req.query('jours') ?? 60)) || 60));
  return c.json(await volumesParTheme(c.env.DB, jours));
});

app.get('/etat', async (c) => c.json(await etatGeneral(c.env.DB, dateParis(), moi(c).id)));

// Les visiteurs lisent la version sans les dossiers de MOH.
app.get('/briefings', async (c) => c.json({ dates: await datesBriefings(c.env.DB, estVisiteur(c)) }));

app.get('/briefings/dernier', async (c) => c.json({ briefing: await lireBriefing(c.env.DB, undefined, estVisiteur(c)) }));

app.get('/briefings/:date', async (c) => {
  const briefing = await lireBriefing(c.env.DB, c.req.param('date'), estVisiteur(c));
  return briefing ? c.json({ briefing }) : c.json({ erreur: 'aucun briefing à cette date' }, 404);
});

app.get('/export', async (c) => {
  const donnees = await exporter(c.env.DB, moi(c).id, moi(c).role === 'admin');
  return c.json(donnees, 200, {
    'content-disposition': `attachment; filename="veille-export-${donnees.exporteLe.slice(0, 10)}.json"`,
  });
});

// ── Dossiers ──────────────────────────────────────────────────────────

app.get('/dossiers', async (c) => c.json({ dossiers: await atelier.listerDossiers(c.env.DB, moi(c).id) }));

app.post('/dossiers', async (c) => {
  const d = await corpsValide(c, dossierSchema);
  if (d instanceof Response) return d;
  return c.json({ dossier: await atelier.creerDossier(c.env.DB, moi(c).id, d) }, 201);
});

app.get('/dossiers/:id', async (c) => {
  const dossier = await atelier.lireDossier(c.env.DB, moi(c).id, c.req.param('id'));
  return dossier ? c.json({ dossier }) : c.json({ erreur: 'dossier introuvable' }, 404);
});

app.put('/dossiers/:id', async (c) => {
  const d = await corpsValide(c, dossierSchema);
  if (d instanceof Response) return d;
  const dossier = await atelier.modifierDossier(c.env.DB, moi(c).id, c.req.param('id'), d);
  return dossier ? c.json({ dossier }) : c.json({ erreur: 'dossier introuvable' }, 404);
});

app.delete('/dossiers/:id', async (c) =>
  (await atelier.supprimerDossier(c.env.DB, moi(c).id, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ erreur: 'dossier introuvable' }, 404),
);

// ── Notes ─────────────────────────────────────────────────────────────

app.get('/notes', async (c) => {
  const q = c.req.query();
  return c.json({
    notes: await atelier.listerNotes(c.env.DB, moi(c).id, {
      dossier: q.dossier,
      piece: q.piece,
      article: q.article,
    }),
  });
});

app.post('/notes', async (c) => {
  const n = await corpsValide(c, noteSchema);
  if (n instanceof Response) return n;
  return c.json({ note: await atelier.creerNote(c.env.DB, moi(c).id, n) }, 201);
});

app.put('/notes/:id', async (c) => {
  const n = await corpsValide(c, noteSchema);
  if (n instanceof Response) return n;
  const note = await atelier.modifierNote(c.env.DB, moi(c).id, c.req.param('id'), n);
  return note ? c.json({ note }) : c.json({ erreur: 'note introuvable' }, 404);
});

app.delete('/notes/:id', async (c) =>
  (await atelier.supprimerNote(c.env.DB, moi(c).id, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ erreur: 'note introuvable' }, 404),
);

// ── Pièces ────────────────────────────────────────────────────────────

app.get('/pieces', async (c) => c.json({ pieces: await atelier.listerPieces(c.env.DB, moi(c).id) }));

app.post('/pieces', async (c) => {
  const p = await corpsValide(c, pieceSchema);
  if (p instanceof Response) return p;
  return c.json({ piece: await atelier.creerPiece(c.env.DB, moi(c).id, p) }, 201);
});

app.get('/pieces/:id', async (c) => {
  const db = c.env.DB;
  const piece = await atelier.lirePiece(db, moi(c).id, c.req.param('id'));
  if (!piece) return c.json({ erreur: 'pièce introuvable' }, 404);
  const [articles, notes, ia] = await Promise.all([
    articlesParIds(db, piece.articleIds).then((a) => avecFavoris(db, moi(c).id, a)),
    atelier.listerNotes(db, moi(c).id, { piece: piece.id }),
    atelier.listerSortiesIa(db, piece.id),
  ]);
  return c.json({ piece, articles, notes, ia });
});

app.put('/pieces/:id', async (c) => {
  const p = await corpsValide(c, pieceSchema);
  if (p instanceof Response) return p;
  const piece = await atelier.modifierPiece(c.env.DB, moi(c).id, c.req.param('id'), p);
  return piece ? c.json({ piece }) : c.json({ erreur: 'pièce introuvable' }, 404);
});

app.delete('/pieces/:id', async (c) =>
  (await atelier.supprimerPiece(c.env.DB, moi(c).id, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ erreur: 'pièce introuvable' }, 404),
);

app.post('/pieces/:id/ia', async (c) => {
  const corps = (await c.req.json().catch(() => ({}))) as { action?: unknown };
  const action = corps.action as ActionAtelier;
  if (!ACTIONS_ATELIER.includes(action)) return c.json({ erreur: 'action inconnue' }, 400);
  if (!c.env.GEMINI_API_KEY) return c.json({ erreur: 'GEMINI_API_KEY n’est pas configurée sur le Worker.' }, 503);

  const db = c.env.DB;
  const piece = await atelier.lirePiece(db, moi(c).id, c.req.param('id'));
  if (!piece) return c.json({ erreur: 'pièce introuvable' }, 404);
  const [articles, notes] = await Promise.all([articlesParIds(db, piece.articleIds), atelier.listerNotes(db, moi(c).id, { piece: piece.id })]);

  // Les grands dossiers dont parle la pièce : chronologie (précédents), lecture de l'utilisateur (oublis).
  const fronts = frontsDe(
    [piece.titre, piece.these, ...articles.map((a) => a.titre)],
    articles.map((a) => a.resume),
  );
  const chronologies = action === 'precedents' ? await jalons.chronologies(db, fronts) : [];
  let couverture: string | undefined;
  let lecture: atelier.DossierVue[] = [];
  if (action === 'oublis') {
    const [sources, dossiers] = await Promise.all([
      listerSources(db),
      atelier.dossiersDuFront(
        db,
        moi(c).id,
        fronts.map((f) => f.id),
      ),
    ]);
    const parId = new Map(sources.map((s) => [s.id, s]));
    couverture = decrireCouverture(
      articles.map((a) => ({
        source: a.sourceNom,
        langue: parId.get(a.sourceId)?.langue ?? '?',
        type: parId.get(a.sourceId)?.type ?? '?',
      })),
    );
    lecture = dossiers;
  }
  const prompt = promptAtelier({
    action,
    titre: piece.titre,
    these: piece.these,
    brouillon: piece.brouillon,
    notes: notes.map((n) => n.texte),
    articles: articles.map((a) => ({
      id: a.id,
      source: a.sourceNom,
      url: a.url,
      titre: a.titre,
      resume: a.resume,
      publieLe: a.publieLe,
    })),
    chronologies,
    couverture,
    dossiers: lecture,
  });
  try {
    const { texte, modele } = await appelerGemini({
      cle: c.env.GEMINI_API_KEY,
      modeles: lireModeles(c.env.GEMINI_MODELS),
      secours: secoursIa(c.env),
      systeme: prompt.systeme,
      message: prompt.message,
      temperature: 0.6,
      maxSortie: 4096,
    });
    const sortie = await atelier.enregistrerSortieIa(db, piece.id, action, modele, resoudreReferences(texte, prompt.refs));
    return c.json({ sortie });
  } catch (e) {
    const message = messageRedaction(e);
    return c.json({ erreur: message }, 502);
  }
});

// ── Les autres : pièces publiées des autres membres (lecture seule) ───

app.get('/publications', async (c) =>
  c.json({
    publications: await atelier.listerPublications(c.env.DB, moi(c).id),
  }),
);

app.get('/publications/:id', async (c) => {
  const db = c.env.DB;
  const publication = await atelier.lirePublication(db, moi(c).id, c.req.param('id'));
  if (!publication) return c.json({ erreur: 'pièce introuvable' }, 404);
  return c.json({
    publication,
    articles: await avecFavoris(db, moi(c).id, await articlesParIds(db, publication.articleIds)),
  });
});

// ── Comptes (MOH seul : voir exigerDroits) ────────────────────────────

app.get('/comptes', async (c) => c.json({ comptes: await comptes.listerComptes(c.env.DB) }));

app.post('/comptes', async (c) => {
  const d = await corpsValide(c, comptes.nouveauCompteSchema);
  if (d instanceof Response) return d;
  const r = await comptes.creerCompte(c.env, d);
  return 'erreur' in r ? c.json(r, 409) : c.json({ compte: r }, 201);
});

app.put('/comptes/:id', async (c) => {
  const d = await corpsValide(c, comptes.majCompteSchema);
  if (d instanceof Response) return d;
  const r = await comptes.modifierCompte(c.env, c.req.param('id'), d);
  if (r === null) return c.json({ erreur: 'compte introuvable' }, 404);
  return 'erreur' in r ? c.json(r, 409) : c.json({ compte: r });
});

app.delete('/comptes/:id', async (c) =>
  (await comptes.supprimerCompte(c.env.DB, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ erreur: 'compte introuvable' }, 404),
);

// ── Briefing par mail ─────────────────────────────────────────────────
// Un abonnement par adresse. Le compte visiteur est partagé : il ne relit jamais les adresses
// inscrites, et les réponses ne disent pas si une adresse l'est déjà (pas de fuite entre visiteurs).

const MESSAGE_DEMANDE = 'Si cette adresse n’était pas déjà inscrite, un mail de confirmation vient de partir (regarde aussi dans les indésirables).';
const MESSAGE_ENVOI = 'Si cette adresse est inscrite, le briefing part maintenant (regarde aussi dans les indésirables).';

async function vueAbonnement(c: Context<Contexte>) {
  const partage = estVisiteur(c);
  const adresses = partage ? [] : await abonnements.abonnementsDuCompte(c.env.DB, moi(c).id);
  return {
    disponible: courrielDisponible(c.env),
    partage,
    adresses: adresses.map((a) => ({ email: a.email, confirme: Boolean(a.confirmeLe) })),
  };
}

app.get('/abonnement', async (c) => c.json(await vueAbonnement(c)));

app.put('/abonnement', async (c) => {
  if (!courrielDisponible(c.env)) return c.json({ erreur: 'L’envoi de mails n’est pas encore configuré.' }, 503);
  const d = await corpsValide(c, abonnements.abonnementSchema);
  if (d instanceof Response) return d;
  const r = await abonnements.demanderAbonnement(c.env.DB, moi(c).id, d.email);
  if (r === 'trop_de_demandes') return c.json({ erreur: 'Trop de demandes depuis ce compte : réessaie dans dix minutes.' }, 429);
  if (typeof r === 'object') {
    try {
      await envoyerCourriel(c.env, courrielConfirmation(new URL(c.req.url).origin, r.aConfirmer.email, r.aConfirmer.jeton));
    } catch (e) {
      console.error(`Mail de confirmation non envoyé : ${(e as Error).message}`);
      await abonnements.desinscrireParJeton(c.env.DB, r.aConfirmer.jeton);
      return c.json({ erreur: 'Le mail de confirmation n’a pas pu partir : réessaie plus tard.' }, 502);
    }
  }
  return c.json({ ...(await vueAbonnement(c)), message: MESSAGE_DEMANDE });
});

// Comptes personnels seulement (voir exigerDroits) : un visiteur se désinscrit par le lien de ses mails.
app.delete('/abonnement', async (c) => {
  const d = await corpsValide(c, abonnements.abonnementSchema);
  if (d instanceof Response) return d;
  await abonnements.desinscrireAdresse(c.env.DB, moi(c).id, d.email);
  return c.json(await vueAbonnement(c));
});

// « Recevoir celui d'aujourd'hui » : le dernier briefing (version de l'adresse), une fois par jour et par adresse.
app.post('/abonnement/envoi', async (c) => {
  const d = await corpsValide(c, abonnements.abonnementSchema);
  if (d instanceof Response) return d;
  const a = await abonnements.abonnementParEmail(c.env.DB, d.email);
  // Un compte personnel n'envoie qu'à ses propres adresses ; un visiteur n'apprend rien de la base.
  const valable = a?.confirmeLe && (estVisiteur(c) || a.compteId === moi(c).id);
  if (!a || !valable) return estVisiteur(c) ? c.json({ ok: true, message: MESSAGE_ENVOI }) : c.json({ erreur: 'Adresse non confirmée.' }, 409);
  const briefing = await lireBriefing(c.env.DB, undefined, await abonnements.versionPublique(c.env.DB, a));
  if (!briefing) return c.json({ erreur: 'Pas encore de briefing.' }, 404);
  const cle = `maintenant:${dateParis()}`;
  if (!(await abonnements.reserverEnvoi(c.env.DB, a.email, cle))) return c.json({ ok: true, message: MESSAGE_ENVOI });
  try {
    await envoyerCourriel(c.env, courrielBriefing(new URL(c.req.url).origin, a.email, a.jeton, briefing.date, briefing.contenu));
  } catch (e) {
    console.error(`Envoi immédiat du briefing en échec : ${(e as Error).message}`);
    await abonnements.annulerEnvoi(c.env.DB, a.email, cle);
    return c.json({ erreur: 'Le mail n’a pas pu partir : réessaie plus tard.' }, 502);
  }
  return c.json({ ok: true, message: MESSAGE_ENVOI });
});
