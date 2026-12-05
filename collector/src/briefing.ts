/**
 * Génère le briefing quotidien : lit les articles des dernières 24 h et les
 * dossiers suivis depuis le Worker, interroge Gemini, renvoie le résultat.
 *
 *   npm run briefing                 (VEILLE_API_URL, VEILLE_INGEST_TOKEN, GEMINI_API_KEY)
 *   npm run briefing -- --a-sec      → affiche le briefing sans l'enregistrer
 *   npm run briefing -- --si-absent  → ne fait rien si le briefing du jour existe ou avant 6 h
 *                                      (rattrapage lancé après chaque collecte, voir creneau.ts) ;
 *                                      si celui du jour vient du secours, retente Gemini seul
 */
import {
  appelerGemini,
  appelerGeminiExigeant,
  blocEcheances,
  dateParis,
  decalerJour,
  DELAI_GEMINI_BRIEFING_MS,
  echeancesEntre,
  ErreurGemini,
  filtrerDesaccords,
  lireModeles,
  promptBriefing,
  type ReponseGemini,
  resoudreReferences,
  retirerSection,
  SECOND_TOUR_COLLECTEUR_MS,
} from '@ecofi/shared';
import { configDepuisEnv, envoyerBriefing, lireContexte, secoursParWorker, type ContexteBriefing } from './api.ts';
import { decisionBriefing, estModeleSecours, type DecisionBriefing } from './creneau.ts';

/**
 * Au-delà, on garde les plus récents. 350 jusqu'au 05/12 : la fenêtre de 24 h comptait 2 108 articles
 * le 05/12, à ~165 caractères en moyenne (titre, extrait, source et date). 1 000 articles font ~165 000
 * caractères, sous les 400 000 qu'accepte le secours (/api/ingest/ia). C'est aussi ce que le Worker
 * renvoie au plus. Si les extraits s'allongent, baisser pour rester sous 400 000.
 */
const MAX_ARTICLES = 1000;

const config = configDepuisEnv();
const cle = process.env.GEMINI_API_KEY;
if (!config || !cle) {
  console.error('VEILLE_API_URL, VEILLE_INGEST_TOKEN et GEMINI_API_KEY sont requis.');
  process.exit(1);
}
const aSec = process.argv.includes('--a-sec');

const contexte = await lireContexte(config, 24);
// Deux versions : la commune (membres, avec les dossiers de MOH) et celle des visiteurs (sans).
// « ameliorer » : la version du jour vient du secours ; on retente Gemini seul, sinon on la garde.
type Mode = 'generer' | 'ameliorer' | null;
let modeCommun: Mode = 'generer';
let modePublic: Mode = 'generer';
if (process.argv.includes('--si-absent')) {
  const commun = decisionBriefing(contexte.dernierBriefing, contexte.modeleDernierBriefing);
  const visiteurs = decisionBriefing(contexte.dernierBriefingPublic, contexte.modeleDernierBriefingPublic);
  modeCommun = commun.action === 'sauter' ? null : commun.action;
  modePublic = visiteurs.action === 'sauter' ? null : visiteurs.action;
  const dire = (d: DecisionBriefing) => (d.action === 'generer' ? 'absent : rattrapage' : d.raison);
  if (!modeCommun && !modePublic) {
    console.log(`Pas de briefing : ${dire(commun)} ; version visiteurs : ${dire(visiteurs)}.`);
    process.exit(0);
  }
  console.log(`Briefing du jour : ${dire(commun)} ; version visiteurs : ${dire(visiteurs)}.`);
}
const articles = contexte.articles.slice(0, MAX_ARTICLES);
if (articles.length === 0) {
  console.log('Aucun article sur 24 h : pas de briefing.');
  process.exit(0);
}

const date = dateParis();
// Échéances du calendrier tenu à la main (shared/src/calendrier.ts), aujourd'hui compris.
const echeances = echeancesEntre(date, decalerJour(date, 7));
console.log(`Briefing du ${date} : ${articles.length} articles, ${contexte.dossiers.length} dossiers, ${echeances.length} échéances à 7 jours.`);
// Mesure : combien d'articles le plafond écarte, et la taille du prompt (le Worker en renvoie 1 000 au plus).
const ecartes = contexte.articles.length - articles.length;
if (ecartes > 0) {
  const total = contexte.articles.length >= 1000 ? '1 000 ou plus' : String(contexte.articles.length);
  const coupure = articles.at(-1)?.publieLe ?? '?';
  console.log(`Fenêtre de 24 h : ${total} articles, ${ecartes} écartés (gardés : publiés après ${coupure}).`);
}

/** Vrai dès qu'un nouvel essai sur Gemini a échoué : inutile de retenter pour la version des visiteurs. */
let geminiMuet = false;

async function generer(
  dossiers: ContexteBriefing['dossiers'],
  briefingPrecedent: string | null,
  mode: 'generer' | 'ameliorer',
): Promise<{ contenu: string; modele: string } | null> {
  if (mode === 'ameliorer' && geminiMuet) return null;
  const prompt = promptBriefing({
    date,
    articles,
    dossiers,
    briefingPrecedent,
    echeances: echeances.length ? blocEcheances(echeances) : undefined,
    indicateurs: contexte.indicateurs || undefined,
  });
  console.log(`Prompt : ${(prompt.systeme.length + prompt.message.length).toLocaleString('fr-FR')} caractères.`);
  const base = { cle: cle as string, modeles: lireModeles(process.env.GEMINI_MODELS), systeme: prompt.systeme, message: prompt.message, temperature: 0.3, delaiMs: DELAI_GEMINI_BRIEFING_MS };
  let reponse: ReponseGemini;
  if (mode === 'ameliorer') {
    // Une seule passe, sans secours ni pause : la collecte suivante retentera dans deux heures.
    try {
      reponse = await appelerGemini(base);
    } catch (e) {
      if (!(e instanceof ErreurGemini)) throw e;
      geminiMuet = true;
      console.log(`Gemini toujours indisponible, version du secours gardée : ${e.tentatives.join(' | ')}`.slice(0, 600));
      return null;
    }
  } else {
    reponse = await appelerGeminiExigeant({ ...base, secondTourApresMs: SECOND_TOUR_COLLECTEUR_MS, secours: secoursParWorker(config!) });
  }
  const { texte, modele, jetons, echecs } = reponse;
  for (const e of echecs ?? []) console.warn(`Modèle écarté : ${e}`);
  if (jetons) console.log(`Tokens Gemini : ${jetons.entree} en entrée, ${jetons.sortie} en sortie.`);
  const brut = filtrerDesaccords(resoudreReferences(texte, prompt.refs));
  // Garde-fou : sans dossier, le modèle a déjà inventé une section « Dossiers suivis ».
  return {
    contenu: dossiers.length > 0 ? brut : retirerSection(brut, 'Dossiers suivis'),
    modele,
  };
}

async function publier(contenu: string, modele: string, publique: boolean) {
  const libelle = publique ? 'Briefing des visiteurs' : 'Briefing';
  if (aSec) console.log(`\n── ${libelle} (modèle : ${modele})\n\n${contenu}`);
  else {
    await envoyerBriefing(config!, {
      date,
      modele,
      contenu,
      nbArticles: articles.length,
      ...(publique ? { public: true } : {}),
    });
    console.log(`${libelle} enregistré (modèle : ${modele}).`);
  }
}

let commun: { contenu: string; modele: string } | null = null;
if (modeCommun) {
  commun = await generer(contexte.dossiers, contexte.briefingPrecedent, modeCommun);
  if (commun) await publier(commun.contenu, commun.modele, false);
}
if (modePublic) {
  // Sans dossier chez MOH, la version commune est déjà neutre : pas d'appel de plus. Sauf si elle
  // vient du secours alors qu'on cherche justement à remplacer la version du secours.
  const reprendre = commun && contexte.dossiers.length === 0 && (modePublic === 'generer' || !estModeleSecours(commun.modele));
  const neutre = reprendre ? commun : await generer([], contexte.briefingPrecedentPublic ?? null, modePublic);
  if (neutre) await publier(neutre.contenu, neutre.modele, true);
}
