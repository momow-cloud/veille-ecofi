/**
 * Serveur MCP distant (transport « Streamable HTTP », mode sans état, réponses JSON).
 *
 * Il permet à Claude (Desktop, Code), Hermes Agent ou tout client MCP de
 * chercher dans la base d'articles, lire les briefings, créer, modifier et supprimer
 * les dossiers, et écrire des notes. Authentification : en-tête « Authorization: Bearer <MCP_TOKEN> »,
 * ou, pour les clients qui ne savent pas envoyer d'en-tête, /mcp/<MCP_TOKEN>.
 *
 * Pour ajouter un outil : une entrée dans OUTILS, avec un schéma zod et une fonction.
 */
import { Hono } from 'hono';
import { z } from 'zod';
import { lireBanquesCentrales, lireCourbes, lirePositions, lireSeries } from './db/series.ts';
import { classerMouvements, dateParis, decalerJour, dossierSchema, echeancesEntre, formaterEcart, GRILLE_ANALYSE, LIBELLES_REGIONS, LIBELLES_THEMES, lienArchive, lienSerie, lireSerie, nomSource, OBSERVATIONS_RECENTES, REGIONS, serieParId, THEMES } from '@ecofi/shared';
import { FRONTS } from '@ecofi/shared/catalogue';
import { bearerValide } from './auth.ts';
import { listerArticles, type ArticleVue } from './db/articles.ts';
import { creerDossier, creerNote, listerDossiers, listerNotes, lireDossier, modifierDossier, supprimerDossier } from './db/atelier.ts';
import { lireHebdo, lundiDe, semainesLues } from './db/hebdo.ts';
import { lireEssentiel, lireFond, listerJalons } from './db/jalons.ts';
import { lireBriefing, listerSources } from './db/lecture.ts';
import type { Contexte, Env } from './env.ts';
import { ID_ADMIN } from './auth.ts';

/** Le MCP (jeton de MOH) lit et écrit les dossiers et notes de MOH. */
const MOH = ID_ADMIN;

const VERSIONS_PROTOCOLE = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

interface Outil<S extends z.ZodObject> {
  description: string;
  entree: S;
  lectureSeule: boolean;
  destructif?: boolean;
  executer: (env: Env, args: z.infer<S>) => Promise<unknown>;
}

const definir = <S extends z.ZodObject>(o: Outil<S>) => o;

const articleCompact = (a: ArticleVue) => ({
  id: a.id,
  source: a.sourceNom,
  date: a.publieLe,
  titre: a.titre,
  resume: a.resume || undefined,
  url: a.url,
  // Source payante : version archivée à lire pour aller au-delà de l'extrait.
  archive: a.payant ? lienArchive(a.url) : undefined,
  regions: a.regions,
  themes: a.themes,
  favori: a.favori || undefined,
});

export const OUTILS = {
  rechercher_articles: definir({
    description:
      "Cherche dans la base d'articles économiques et financiers collectés (titres et chapôs, jamais le texte intégral). " +
      'Pour certaines sources payantes, le champ archive donne la version archivée (archive.ph), lisible en entier. ' +
      'Recherche plein texte insensible aux accents ; "guillemets" pour une expression exacte, -mot pour exclure. ' +
      `Régions : ${REGIONS.join(', ')}. Thèmes : ${THEMES.join(', ')}.`,
    entree: z.object({
      requete: z.string().optional().describe('Mots à chercher'),
      regions: z.array(z.enum(REGIONS)).optional(),
      themes: z.array(z.enum(THEMES)).optional(),
      sources: z.array(z.string()).optional().describe('Identifiants de sources (voir etat_des_sources)'),
      dossier_id: z.string().optional().describe("Restreint aux articles correspondant aux mots-clés d'un dossier"),
      favoris: z.boolean().optional(),
      depuis_jours: z.number().int().min(1).max(365).optional().describe('Ancienneté maximale en jours'),
      limite: z.number().int().min(1).max(100).optional().describe('30 par défaut'),
      curseur: z.string().optional().describe('Valeur « suivant » de la page précédente'),
    }),
    lectureSeule: true,
    async executer(env, a) {
      const page = await listerArticles(env.DB, {
        q: a.requete,
        regions: a.regions,
        themes: a.themes,
        sources: a.sources,
        dossier: a.dossier_id,
        favoris: a.favoris,
        depuis: a.depuis_jours ? new Date(Date.now() - a.depuis_jours * 86_400_000).toISOString() : undefined,
        avant: a.curseur,
        limite: a.limite,
      });
      return {
        articles: page.articles.map(articleCompact),
        suivant: page.suivant,
      };
    },
  }),

  lire_briefing: definir({
    description: 'Renvoie le briefing quotidien (Markdown) du jour indiqué, ou le plus récent.',
    entree: z.object({
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .describe('AAAA-MM-JJ'),
    }),
    lectureSeule: true,
    async executer(env, a) {
      return (
        (await lireBriefing(env.DB, a.date)) ?? {
          message: 'Aucun briefing pour cette date.',
        }
      );
    },
  }),

  lire_grand_dossier: definir({
    description:
      'Un grand dossier économique ou financier en cours (cycle, crise, rivalité) : sa fiche de fond (acteurs avec objectif, fonction de réaction, leviers, ' +
      'contraintes ; mécanismes ; N.B. historiques), sa fiche de situation « L’essentiel » et ses grands moments. ' +
      'Les éléments marqués « (mémoire) » ou « à vérifier » viennent de la mémoire d’un modèle, pas d’un article. ' +
      `Grands dossiers : ${FRONTS.map((f) => `${f.id} (${f.libelle})`).join(', ')}.`,
    entree: z.object({
      id: z.enum(FRONTS.map((f) => f.id) as [string, ...string[]]),
    }),
    lectureSeule: true,
    async executer(env, a) {
      const front = FRONTS.find((f) => f.id === a.id);
      const [fond, essentiel, jalons] = await Promise.all([lireFond(env.DB, a.id), lireEssentiel(env.DB, a.id), listerJalons(env.DB, a.id)]);
      return {
        id: a.id,
        libelle: front?.libelle,
        depuis: front?.depuis,
        fond: fond ?? 'Pas encore de fiche de fond : à générer depuis la page du grand dossier.',
        essentiel: essentiel ?? 'Pas encore de fiche « L’essentiel ».',
        grands_moments: jalons
          .filter((j) => j.majeur)
          .reverse()
          .map((j) => ({
            date: j.date,
            texte: j.texte,
            portee: j.portee || undefined,
            a_verifier: j.aVerifier || undefined,
          })),
      };
    },
  }),

  lire_semaine: definir({
    description:
      'La dernière lecture de la semaine de l’utilisateur (ou celle d’une semaine donnée par son lundi, AAAA-MM-JJ) : ce qui relie les affaires, ' +
      'signaux faibles, ce que les sources ne disent pas, delta pour ses dossiers, et les angles d’analyse proposés (avec, s’il existe, l’id de la pièce ' +
      'de l’atelier qui en est née). Utile pour l’aider à choisir ou éprouver son analyse de la semaine.',
    entree: z.object({ semaine: z.iso.date().optional() }),
    lectureSeule: true,
    async executer(env, a) {
      const semaine = a.semaine ? lundiDe(a.semaine) : (await semainesLues(env.DB, MOH, 1))[0];
      const lecture = semaine ? await lireHebdo(env.DB, MOH, semaine) : null;
      return (
        lecture ?? {
          message: 'Pas de lecture pour cette semaine : elle se fait depuis l’écran « La semaine » de l’app.',
        }
      );
    },
  }),

  lire_calendrier: definir({
    description:
      'Les échéances à venir : réunions de banques centrales, publications statistiques, saisons de résultats, étapes budgétaires. ' +
      'Calendrier tenu à la main ; une échéance « verifie: false » est une date à contrôler sur le calendrier officiel avant de s’y fier.',
    entree: z.object({ jours: z.number().int().min(1).max(120).optional().describe('Fenêtre en jours à partir d’aujourd’hui (30 par défaut).') }),
    lectureSeule: true,
    async executer(_env, a) {
      const debut = dateParis();
      return { echeances: echeancesEntre(debut, decalerJour(debut, a.jours ?? 30)) };
    },
  }),

  lire_indicateurs: definir({
    description:
      'Marchés, clôtures quotidiennes (FRED) : S&P 500, Nasdaq, Dow Jones, Nikkei 225, VIX ; actions européennes (OCDE, moyennes mensuelles des cours, base 2015 = 100 : France, Allemagne, zone euro, Italie, Royaume-Uni ; pas de clôtures quotidiennes du CAC 40 ni du DAX) ; bitcoin et ether en dollars, Brent, WTI, gaz Henry Hub, taux à 2 et 10 ans des États-Unis. Stress et financement : indice de stress financier de l’OFR (quotidien ; au-dessus de 0, stress supérieur à la moyenne), SOFR et taux des réserves de la Fed (IORB ; un SOFR au-dessus de l’IORB signale des tensions sur le repo). Chiffres officiels du portail de données de la BCE : taux de la facilité de dépôt, inflation (totale, sous-jacente, services, énergie), M3, crédit et coût du crédit, taux à 10 ans de la France, de l’Allemagne et de l’Italie, euro contre dollar, livre, franc suisse, yen et yuan (moyennes mensuelles), chômage de la zone euro. ' +
      'Pour chaque série : la dernière valeur, la précédente (séance ou mois), celle d’un an plus tôt et l’historique récent (jusqu’à 25 observations). Données mensuelles pour la BCE (le change en moyenne mensuelle), dernière clôture publiée pour FRED : jamais de cours en temps réel. ' +
      'En plus, `courbes` : les courbes des taux des États-Unis (Treasuries, 1 mois à 30 ans) et de la zone euro (emprunts d’État AAA, BCE, 3 mois à 30 ans) à la dernière séance, il y a une semaine, un mois et un an, avec les pentes 10 ans − 2 ans et 10 ans − 3 mois en points de base. ' +
      'Et `banquesCentrales` : le taux directeur de 38 banques centrales (BRI), la date et l’ampleur du dernier mouvement, la variation sur douze mois, et la synthèse du cycle (combien plus haut, plus bas, inchangées sur douze mois ; hausses et baisses des trente derniers jours). ' +
      'Et `mouvements` : les séries classées par l’ampleur de leur dernière variation rapportée à leurs variations habituelles (score en écarts-types sur 250 séances ou 60 mois) ; au-delà de 2, le mouvement est hors norme. rechercher_articles retrouve ce que les sources en disent. ' +
      'Et `positions` : le positionnement des spéculateurs (CFTC, non-commerciaux, futures) sur 21 marchés (devises, Treasuries, actions, VIX, pétrole, gaz, métaux, bitcoin, ether) : position nette en contrats, variation sur la semaine, indice sur trois ans (0 = la plus vendeuse, 100 = la plus acheteuse ; sous 10 ou au-dessus de 90, un extrême). Positions arrêtées le mardi, publiées le vendredi.',
    entree: z.object({}),
    lectureSeule: true,
    async executer(env) {
      const { series, releveLe } = await lireSeries(env.DB);
      return {
        releveLe,
        sources: 'BCE, portail de données (data.ecb.europa.eu) ; FRED, Fed de Saint-Louis (fred.stlouisfed.org)',
        series: series.map(({ id, observations }) => {
          const s = serieParId(id)!;
          const l = lireSerie(s, observations);
          return {
            id,
            libelle: s.libelle,
            detail: s.detail,
            unite: s.unite,
            frequence: s.frequence,
            source: nomSource(s),
            lien: lienSerie(s),
            derniere: l?.derniere ?? null,
            precedente: l?.precedente ?? null,
            ilYaUnAn: l?.ilYaUnAn ?? null,
            historique: observations.slice(-OBSERVATIONS_RECENTES),
          };
        }),
        mouvements: classerMouvements(series).map((m) => ({
          id: m.serie.id,
          libelle: m.serie.libelle,
          de: m.de,
          a: m.a,
          ecart: formaterEcart(m.serie, m.de.valeur, m.a.valeur),
          score: Math.round(m.score * 10) / 10,
        })),
        positions: await (async () => {
          const { positions } = await lirePositions(env.DB);
          return {
            source: 'CFTC, rapport Commitments of Traders (Legacy, futures seuls), publicreporting.cftc.gov',
            positions: positions.map((l) => ({ marche: l.marche.nom, contrat: l.marche.contrat, date: l.date, net: l.net, variationSemaine: l.variation, indiceTroisAns: l.indice })),
          };
        })(),
        courbes: (await lireCourbes(env.DB)).courbes,
        banquesCentrales: await (async () => {
          const { banques, synthese } = await lireBanquesCentrales(env.DB);
          return {
            source: 'BRI (Banque des règlements internationaux), jeu WS_CBPOL',
            synthese,
            banques: banques.map((l) => ({
              banque: l.banque.nom,
              zone: l.banque.zone,
              taux: l.taux,
              depuis: l.depuisLeDebut ? `au moins le ${l.depuis}` : l.depuis,
              dernierMouvementPb: l.dernierMouvement,
              douzeMoisPb: l.douzeMois,
            })),
          };
        })(),
      };
    },
  }),

  lister_dossiers: definir({
    description:
      "Liste les dossiers suivis par l'utilisateur, avec son état des lieux (ce qu'il sait déjà) et leurs mots-clés. " +
      "À lire avant d'analyser un sujet, pour ne pas lui répéter ce qu'il sait.",
    entree: z.object({}),
    lectureSeule: true,
    async executer(env) {
      return { dossiers: await listerDossiers(env.DB, MOH) };
    },
  }),

  lire_dossier: definir({
    description: 'Un dossier, ses notes et ses articles les plus récents.',
    entree: z.object({
      id: z.string(),
      limite_articles: z.number().int().min(1).max(50).optional(),
    }),
    lectureSeule: true,
    async executer(env, a) {
      const dossier = await lireDossier(env.DB, MOH, a.id);
      if (!dossier) throw new Error('Dossier introuvable.');
      const [articles, notes] = await Promise.all([
        listerArticles(env.DB, {
          dossier: a.id,
          limite: a.limite_articles ?? 20,
        }),
        listerNotes(env.DB, MOH, { dossier: a.id, limite: 50 }),
      ]);
      return {
        dossier,
        notes,
        articles: articles.articles.map(articleCompact),
      };
    },
  }),

  creer_dossier: definir({
    description:
      "Crée un dossier suivi. L'état des lieux est le texte de l'utilisateur (ce qu'il sait, sa thèse, ses questions ouvertes) : " +
      'reprends ses mots, ne le rédige pas à sa place. Le briefing ne lui signale que le delta par rapport à cet état. ' +
      'Mots-clés en français ET en anglais : ils rattachent les articles au dossier. Vérifie avec lister_dossiers qu’il n’existe pas déjà. ' +
      `Pour l'état des lieux, pose-lui les questions de la grille, une dimension à la fois : ${GRILLE_ANALYSE.map((g) => g.libelle).join(', ')}. ` +
      'Demande-lui aussi sa thèse (2 à 5 lignes) et 3 à 5 indicateurs concrets et observables qui le feraient changer d’avis : ' +
      'le briefing signale chaque jour quand l’un bouge, et la fiche « L’essentiel » du grand dossier rattaché confronte l’actualité à sa thèse.',
    entree: z.object({
      titre: dossierSchema.shape.titre,
      etat: dossierSchema.shape.etat.describe('État des lieux, en Markdown'),
      mots_cles: dossierSchema.shape.motsCles,
      actif: dossierSchema.shape.actif,
      these: dossierSchema.shape.these.describe('Sa thèse provisoire, ses mots'),
      indicateurs: dossierSchema.shape.indicateurs.describe("Signaux observables qui le feraient changer d'avis (8 au plus)"),
      front_id: z
        .string()
        .nullable()
        .optional()
        .describe(`Grand dossier du catalogue que ce dossier éclaire : ${FRONTS.map((f) => `${f.id} (${f.libelle})`).join(', ')}`),
    }),
    lectureSeule: false,
    async executer(env, a) {
      const doublon = (await listerDossiers(env.DB, MOH)).find((d) => d.titre.trim().toLowerCase() === a.titre.trim().toLowerCase());
      if (doublon) throw new Error(`Un dossier porte déjà ce titre (id ${doublon.id}) : utilise modifier_dossier.`);
      const verifie = dossierSchema.safeParse({
        titre: a.titre,
        etat: a.etat,
        motsCles: a.mots_cles,
        actif: a.actif,
        these: a.these,
        indicateurs: a.indicateurs,
        frontId: a.front_id ?? null,
      });
      if (!verifie.success) throw new Error(`Dossier invalide : ${verifie.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join(' ; ')}`);
      return { dossier: await creerDossier(env.DB, MOH, verifie.data) };
    },
  }),

  modifier_dossier: definir({
    description:
      "Modifie un dossier : seuls les champs fournis changent. « etat » et « mots_cles » remplacent l'existant " +
      '(relis le dossier avant, pour ne rien perdre) ; ajouter_mots_cles et retirer_mots_cles évitent de tout renvoyer. ' +
      'actif=false met le dossier en sommeil (il sort du briefing) sans le supprimer.',
    entree: z.object({
      id: z.string(),
      titre: dossierSchema.shape.titre.optional(),
      etat: z.string().max(6000).optional().describe('Nouvel état des lieux complet, en Markdown'),
      mots_cles: dossierSchema.shape.motsCles.unwrap().optional(),
      ajouter_mots_cles: z.array(z.string().min(2).max(60)).max(30).optional(),
      retirer_mots_cles: z.array(z.string()).max(30).optional(),
      actif: z.boolean().optional(),
      these: z.string().max(2000).optional().describe('Nouvelle thèse complète'),
      indicateurs: z.array(z.string().min(3).max(200)).max(8).optional().describe('Remplace la liste des indicateurs'),
      front_id: z.string().nullable().optional().describe('Grand dossier rattaché (null pour détacher)'),
    }),
    lectureSeule: false,
    async executer(env, a) {
      const actuel = await lireDossier(env.DB, MOH, a.id);
      if (!actuel) throw new Error('Dossier introuvable.');
      const cle = (m: string) => m.trim().toLowerCase();
      const retires = new Set((a.retirer_mots_cles ?? []).map(cle));
      const mots = [...(a.mots_cles ?? actuel.motsCles), ...(a.ajouter_mots_cles ?? [])]
        .map((m) => m.trim())
        .filter((m, i, t) => !retires.has(cle(m)) && t.findIndex((x) => cle(x) === cle(m)) === i);
      const verifie = dossierSchema.safeParse({
        titre: a.titre ?? actuel.titre,
        etat: a.etat ?? actuel.etat,
        motsCles: mots,
        actif: a.actif ?? actuel.actif,
        these: a.these ?? actuel.these,
        indicateurs: a.indicateurs ?? actuel.indicateurs,
        frontId: a.front_id === undefined ? actuel.frontId : a.front_id,
      });
      if (!verifie.success) throw new Error(`Dossier invalide : ${verifie.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join(' ; ')}`);
      return {
        dossier: await modifierDossier(env.DB, MOH, a.id, verifie.data),
      };
    },
  }),

  supprimer_dossier: definir({
    description:
      'Supprime définitivement un dossier (irréversible). Ses notes sont conservées, détachées du dossier ; ' +
      "les articles ne sont pas touchés. À n'utiliser que sur demande explicite de l'utilisateur ; " +
      'pour une simple mise en sommeil, préférer modifier_dossier avec actif=false. ' +
      'Le titre exact est demandé en confirmation, pour ne pas supprimer le mauvais dossier.',
    entree: z.object({
      id: z.string(),
      titre: z.string().describe('Titre exact du dossier, en confirmation'),
    }),
    lectureSeule: false,
    destructif: true,
    async executer(env, a) {
      const actuel = await lireDossier(env.DB, MOH, a.id);
      if (!actuel) throw new Error('Dossier introuvable.');
      if (actuel.titre.trim().toLowerCase() !== a.titre.trim().toLowerCase())
        throw new Error(`Le titre ne correspond pas : ce dossier s'appelle « ${actuel.titre} ». Rien n'a été supprimé.`);
      const notes = await listerNotes(env.DB, MOH, {
        dossier: a.id,
        limite: 200,
      });
      await supprimerDossier(env.DB, MOH, a.id);
      return {
        supprime: { id: actuel.id, titre: actuel.titre },
        notes_detachees: notes.length,
      };
    },
  }),

  lister_notes: definir({
    description: "Notes de l'utilisateur, les plus récentes d'abord, éventuellement filtrées par dossier ou par article.",
    entree: z.object({
      dossier_id: z.string().optional(),
      article_id: z.string().optional(),
      limite: z.number().int().min(1).max(200).optional(),
    }),
    lectureSeule: true,
    async executer(env, a) {
      return {
        notes: await listerNotes(env.DB, MOH, {
          dossier: a.dossier_id,
          article: a.article_id,
          limite: a.limite ?? 50,
        }),
      };
    },
  }),

  ajouter_note: definir({
    description:
      "Ajoute une note dans le carnet de l'utilisateur (visible dans l'app, marquée « MCP »). " +
      'Rattache-la si possible à des articles (ids de rechercher_articles) et/ou à un dossier.',
    entree: z.object({
      texte: z.string().min(1).max(10_000),
      article_ids: z.array(z.string().length(16)).max(50).optional(),
      dossier_id: z.string().optional(),
    }),
    lectureSeule: false,
    async executer(env, a) {
      if (a.dossier_id && !(await lireDossier(env.DB, MOH, a.dossier_id))) throw new Error('Dossier introuvable.');
      const note = await creerNote(
        env.DB,
        MOH,
        {
          texte: a.texte,
          articleIds: a.article_ids ?? [],
          dossierId: a.dossier_id ?? null,
          pieceId: null,
        },
        'mcp',
      );
      return { note };
    },
  }),

  etat_des_sources: definir({
    description: 'Liste les sources suivies avec leur état de santé (dernier succès, erreurs, volume sur 7 jours).',
    entree: z.object({}),
    lectureSeule: true,
    async executer(env) {
      return {
        sources: await listerSources(env.DB),
        regions: LIBELLES_REGIONS,
        themes: LIBELLES_THEMES,
      };
    },
  }),
};

type NomOutil = keyof typeof OUTILS;

interface RequeteJsonRpc {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const resultat = (id: RequeteJsonRpc['id'], result: unknown) => ({
  jsonrpc: '2.0',
  id: id ?? null,
  result,
});
const erreur = (id: RequeteJsonRpc['id'], code: number, message: string) => ({
  jsonrpc: '2.0',
  id: id ?? null,
  error: { code, message },
});

export async function traiterMessage(env: Env, m: RequeteJsonRpc): Promise<object | null> {
  // Une notification (pas d'id) n'appelle pas de réponse.
  if (m.id === undefined) return null;
  switch (m.method) {
    case 'initialize': {
      const demandee = typeof m.params?.protocolVersion === 'string' ? m.params.protocolVersion : '';
      return resultat(m.id, {
        protocolVersion: VERSIONS_PROTOCOLE.includes(demandee) ? demandee : VERSIONS_PROTOCOLE[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: 'veille-ecofi',
          title: 'Veille économique et financière',
          version: '1.0.0',
        },
        instructions:
          "Base de veille économique et financière personnelle d'un analyste confirmé. Commence par lister_dossiers pour connaître ce qu'il sait déjà ; " +
          'ne lui répète pas le contexte connu, concentre-toi sur le nouveau, les signaux faibles et les désaccords entre sources. ' +
          'Sur un grand dossier (cycle de taux, dette française, droits de douane américains…), lire_grand_dossier donne les acteurs, les mécanismes et les N.B. historiques. ' +
          'Outil d’analyse, pas de conseil : jamais de recommandation d’achat, de vente ou d’allocation, ni d’objectif de cours. ' +
          'Cite toujours les articles par leur source et leur URL.',
      });
    }
    case 'ping':
      return resultat(m.id, {});
    case 'tools/list':
      return resultat(m.id, {
        tools: Object.entries(OUTILS).map(([nom, o]) => ({
          name: nom,
          description: o.description,
          inputSchema: z.toJSONSchema(o.entree, { io: 'input' }),
          annotations: {
            readOnlyHint: o.lectureSeule,
            destructiveHint: o.destructif ?? false,
            openWorldHint: false,
          },
        })),
      });
    case 'tools/call': {
      const nom = m.params?.name as NomOutil;
      const outil = OUTILS[nom] as Outil<z.ZodObject> | undefined;
      if (!outil) return erreur(m.id, -32602, `Outil inconnu : ${String(nom)}`);
      const args = outil.entree.safeParse(m.params?.arguments ?? {});
      if (!args.success) {
        return resultat(m.id, {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Arguments invalides : ${args.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join(' ; ')}`,
            },
          ],
        });
      }
      try {
        const donnees = await outil.executer(env, args.data);
        return resultat(m.id, {
          content: [{ type: 'text', text: JSON.stringify(donnees, null, 1) }],
          structuredContent: donnees,
        });
      } catch (e) {
        return resultat(m.id, {
          isError: true,
          content: [{ type: 'text', text: (e as Error).message }],
        });
      }
    }
    default:
      return erreur(m.id, -32601, `Méthode non prise en charge : ${String(m.method)}`);
  }
}

export const mcp = new Hono<Contexte>();

mcp.all('/:jeton?', async (c) => {
  const autorise = (await bearerValide(c, c.env.MCP_TOKEN, c.req.param('jeton') ?? undefined)) || (await bearerValide(c, c.env.MCP_TOKEN));
  if (!autorise) return c.json(erreur(null, -32001, 'Non autorisé'), 401);
  if (c.req.method === 'DELETE') return c.body(null, 204);
  // Pas de flux SSE côté serveur : mode sans état.
  if (c.req.method !== 'POST') return c.body(null, 405, { allow: 'POST' });

  const corps: unknown = await c.req.json().catch(() => undefined);
  if (corps === undefined) return c.json(erreur(null, -32700, 'JSON invalide'), 400);
  const messages = (Array.isArray(corps) ? corps : [corps]) as RequeteJsonRpc[];
  const reponses = (await Promise.all(messages.map((m) => traiterMessage(c.env, m)))).filter((r) => r !== null);
  if (reponses.length === 0) return c.body(null, 202);
  return c.json(Array.isArray(corps) ? reponses : reponses[0]);
});
