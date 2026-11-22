/**
 * Vérifie des flux par un appel réel, avec le parseur du collecteur : HTTP, articles de moins
 * de 7 jours, date du plus récent, un titre d'exemple. Rien n'est envoyé au Worker.
 *
 *   node collector/scripts/verifier-sources.ts                 → config/sources.yaml
 *   node collector/scripts/verifier-sources.ts candidats.yaml  → un autre fichier au même format
 */
import { readFile } from 'node:fs/promises';
import { parseFeed } from '@rowanmanning/feed-parser';
import { analyserFlux, enParallele, telecharger } from '../src/collecte.ts';
import { CHEMIN_SOURCES, lireSourcesTexte } from '../src/sources.ts';

const chemin = process.argv[2] ?? CHEMIN_SOURCES;
const sources = lireSourcesTexte(await readFile(chemin, 'utf8'));
const maintenant = new Date();

const lignes = await enParallele(sources, 6, async (s) => {
  try {
    const xml = await telecharger(s.url);
    const brut = parseFeed(xml);
    const articles = await analyserFlux(xml, s, maintenant);
    const dates = brut.items.map((i) => (i.published ?? i.updated)?.toISOString() ?? '').filter(Boolean).sort();
    const dernier = dates.at(-1)?.slice(0, 10) ?? '?';
    const etat = articles.length > 0 ? 'OK ' : brut.items.length > 0 ? 'VIEUX' : 'VIDE';
    return `${etat}\t${s.id}\t${brut.items.length} items\t${articles.length} < 7 j\tdernier ${dernier}\t${(articles[0]?.titre ?? brut.items[0]?.title ?? '').slice(0, 70)}`;
  } catch (e) {
    return `ÉCHEC\t${s.id}\t${e instanceof Error ? e.message.slice(0, 120) : String(e)}`;
  }
});
console.log(lignes.join('\n'));
