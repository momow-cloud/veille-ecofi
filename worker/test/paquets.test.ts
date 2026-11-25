/**
 * D1 en ligne refuse plus de 100 paramètres liés par requête ; la D1 locale des tests, non.
 * On enveloppe donc la base pour compter les paramètres de chaque requête.
 */
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { articlesParIds, avecFavoris, paquets } from '../src/db/articles.ts';

function compteur(db: D1Database) {
  const tailles: number[] = [];
  const enveloppe = new Proxy(db, {
    get(cible, nom) {
      if (nom === 'prepare') {
        return (sql: string) => {
          const requete = cible.prepare(sql);
          return new Proxy(requete, {
            get(r, n) {
              if (n === 'bind') return (...valeurs: unknown[]) => (tailles.push(valeurs.length), r.bind(...valeurs));
              const v = Reflect.get(r, n);
              return typeof v === 'function' ? v.bind(r) : v;
            },
          });
        };
      }
      const v = Reflect.get(cible, nom);
      return typeof v === 'function' ? v.bind(cible) : v;
    },
  });
  return { db: enveloppe, tailles };
}

describe('listes IN (…) par paquets', () => {
  it('découpe une liste', () => {
    expect(paquets([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(paquets([])).toEqual([]);
  });

  it('avecFavoris et articlesParIds restent sous 100 paramètres pour 150 articles', async () => {
    const ids = Array.from({ length: 150 }, (_, i) => `id${i}`);
    await env.DB.prepare('INSERT OR IGNORE INTO favoris (compte_id, article_id, cree_le) VALUES (?, ?, ?)').bind('admin', 'id140', '2026-11-25').run();
    const { db, tailles } = compteur(env.DB);

    const marques = await avecFavoris(
      db,
      'admin',
      ids.map((id) => ({ id, favori: false })),
    );
    expect(marques.filter((a) => a.favori).map((a) => a.id)).toEqual(['id140']);

    expect(await articlesParIds(db, ids)).toEqual([]);
    expect(tailles.length).toBeGreaterThan(2);
    expect(Math.max(...tailles)).toBeLessThanOrEqual(100);
  });
});
