/**
 * Collecte de toutes les sources actives, puis envoi au Worker.
 *
 *   npm run collecter                 → collecte et envoie (VEILLE_API_URL + VEILLE_INGEST_TOKEN)
 *   npm run collecter -- --a-sec      → collecte et affiche, sans rien envoyer
 */
import { configDepuisEnv, envoyerIngestion, envoyerSeries } from './api.ts';
import { collecterTout } from './collecte.ts';
import { releverSeries, seriesDuPassage } from './series.ts';
import { lireSources } from './sources.ts';

/** Séries par envoi au Worker (il en refuse plus de 60). */
const LOT_SERIES = 40;

const aSec = process.argv.includes('--a-sec');
const config = configDepuisEnv();
if (!aSec && !config) {
  console.error('VEILLE_API_URL et VEILLE_INGEST_TOKEN sont requis (ou lance avec --a-sec pour un essai).');
  process.exit(1);
}

const sources = (await lireSources()).filter((s) => s.actif);
console.log(`Collecte de ${sources.length} sources…`);
// Séries en parallèle des flux : le portail de la BCE est lent (environ 80 s pour les dix).
// Une moitié des séries de la BCE à chaque passage, à tour de rôle ; celles de FRED à chaque fois.
const enCours = releverSeries({ series: seriesDuPassage(Math.floor(new Date().getUTCHours() / 2), 2) });
const resultats = await collecterTout(sources);

for (const { sante } of resultats) {
  const nom = sante.sourceId.padEnd(26);
  console.log(sante.ok ? `  ✓ ${nom} ${String(sante.nbArticles).padStart(3)} articles  ${sante.dureeMs} ms` : `  ✗ ${nom} ${sante.erreur}`);
}
const articles = resultats.flatMap((r) => r.articles);
const echecs = resultats.filter((r) => !r.sante.ok).length;
console.log(`${articles.length} articles récents, ${echecs} source(s) en échec.`);

// Une panne du portail de la BCE, de FRED, de l'OFR, de la BRI ou de la CFTC ne bloque pas la collecte.
const series = await enCours;
for (const r of series) {
  const derniere = r.observations.at(-1);
  // Un taux directeur sans mouvement dans la fenêtre n'a rien à envoyer : pas de ligne.
  if (!r.erreur && !derniere) continue;
  console.log(r.erreur ? `  ✗ série ${r.serie.id.padEnd(24)} ${r.erreur}` : `  ✓ série ${r.serie.id.padEnd(24)} ${derniere?.periode} ${derniere?.valeur}`);
}
const seriesOk = series.filter((r) => !r.erreur && r.observations.length > 0);

if (aSec || !config) process.exit(0);

if (seriesOk.length) {
  try {
    // Par lots : le Worker refuse plus de 60 séries par envoi (environ 65 par passage avec la CFTC).
    let ecritures = 0;
    for (let i = 0; i < seriesOk.length; i += LOT_SERIES) {
      const lot = seriesOk.slice(i, i + LOT_SERIES);
      ecritures += (await envoyerSeries(config, { series: lot.map((r) => ({ id: r.serie.id, observations: r.observations })) })).ecritures;
    }
    console.log(`Séries : ${seriesOk.length} relevées, ${ecritures} observations écrites.`);
  } catch (e) {
    console.warn(`Séries non envoyées : ${e instanceof Error ? e.message : String(e)}`);
  }
}

const { inseres } = await envoyerIngestion(config, {
  sources,
  sante: resultats.map((r) => r.sante),
  articles,
});
console.log(`${inseres} nouveaux articles enregistrés.`);
// Ne fait pas échouer le workflow pour quelques sources en panne : c'est visible dans l'app.
if (echecs === sources.length) {
  console.error('Toutes les sources ont échoué : problème réseau probable.');
  process.exit(1);
}
