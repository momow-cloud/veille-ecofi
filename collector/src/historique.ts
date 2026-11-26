/**
 * Relevé de tout l'historique des séries (BCE, FRED), sans les flux (workflow « Historique des
 * séries », chaque semaine et à la main). La collecte courante ne rapatrie que les derniers mois :
 * le portail est trop lent pour tout relever toutes les deux heures.
 *
 *   npm run historique-series             → relève et envoie (VEILLE_API_URL + VEILLE_INGEST_TOKEN)
 *   npm run historique-series -- --a-sec  → relève et affiche, sans rien envoyer
 */
import { configDepuisEnv, envoyerSeries } from './api.ts';
import { releverSeries } from './series.ts';

const aSec = process.argv.includes('--a-sec');
const config = configDepuisEnv();
if (!aSec && !config) {
  console.error('VEILLE_API_URL et VEILLE_INGEST_TOKEN sont requis (ou lance avec --a-sec pour un essai).');
  process.exit(1);
}

const series = await releverSeries({ historique: true });
for (const r of series) {
  const premiere = r.observations[0];
  const derniere = r.observations.at(-1);
  console.log(r.erreur ? `  ✗ ${r.serie.id.padEnd(24)} ${r.erreur}` : `  ✓ ${r.serie.id.padEnd(24)} ${r.observations.length} obs., ${premiere?.periode} → ${derniere?.periode}`);
}
const ok = series.filter((r) => !r.erreur && r.observations.length > 0);
if (aSec || !config) process.exit(0);
if (!ok.length) {
  console.error('Aucune série relevée : portail de la BCE et FRED indisponibles ?');
  process.exit(1);
}
// Une série par envoi : tout d'un bloc (vingt mille observations) chargerait trop une seule requête du Worker.
// Un envoi en échec (500 passager de D1, vu le 26/11/2026) est refait une fois après 5 s ; s'il échoue
// encore, la série est nommée et les autres partent quand même ; le script sort en erreur à la fin.
let ecritures = 0;
const enEchec: string[] = [];
for (const r of ok) {
  const envoi = () => envoyerSeries(config, { series: [{ id: r.serie.id, observations: r.observations }] });
  try {
    ecritures += (await envoi().catch(async () => (await new Promise((p) => setTimeout(p, 5_000)), envoi()))).ecritures;
  } catch (e) {
    enEchec.push(r.serie.id);
    console.error(`  ✗ envoi ${r.serie.id} : ${e instanceof Error ? e.message : String(e)}`);
  }
}
console.log(`Historique des séries : ${ok.length - enEchec.length} séries, ${ecritures} observations écrites.`);
if (enEchec.length) {
  console.error(`Envoi en échec : ${enEchec.join(', ')}.`);
  process.exit(1);
}
