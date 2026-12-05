import { describe, expect, it } from 'vitest';
import {
  lienArchive,
  nettoyerUrl,
  lireReponseTraduction,
  promptTraduction,
  appelerGemini,
  appelerGeminiExigeant,
  classer,
  extrait,
  idArticle,
  normaliserUrl,
  promptBriefing,
  promptAtelier,
  promptEssentiel,
  promptFond,
  promptHebdo,
  promptSynthese,
  lireReponseSynthese,
  dateEnLettres,
  lireReponseHebdo,
  decrireCouverture,
  retirerSection,
  filtrerDesaccords,
  requeteFts,
  resoudreReferences,
  sansLiens,
  texteBrut,
} from '../src/index.ts';

describe('normaliserUrl', () => {
  it('retire le pistage, le fragment, le www et le slash final', () => {
    expect(
      normaliserUrl('http://www.Lemonde.fr/international/article/x.html/?utm_source=rss&xtor=RSS-3208#foo'),
    ).toBe('https://lemonde.fr/international/article/x.html');
  });
  it('garde les paramètres utiles et les trie', () => {
    expect(normaliserUrl('https://ex.org/a?id=3&b=1&utm_medium=x')).toBe('https://ex.org/a?b=1&id=3');
  });
});

describe('idArticle', () => {
  it('donne le même identifiant pour deux variantes de la même URL', async () => {
    const a = await idArticle('https://www.ex.org/a?utm_source=x');
    const b = await idArticle('http://ex.org/a/');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('extrait', () => {
  it('nettoie le HTML et les entités', () => {
    expect(texteBrut('<p>L&rsquo;Iran &amp; l&#8217;AIEA</p><script>x()</script>')).toBe('L’Iran & l’AIEA');
  });
  it('tronque plus court pour une source payante', () => {
    const long = 'mot '.repeat(400);
    expect(extrait(long, true).length).toBeLessThanOrEqual(301);
    expect(extrait(long, false).length).toBeLessThanOrEqual(601);
    expect(extrait(long, true).endsWith('…')).toBe(true);
  });
});

describe('classer', () => {
  it('reconnaît zones et thèmes en français et en anglais', () => {
    const c = classer('La BCE maintient ses taux directeurs, Lagarde prudente sur l’inflation');
    expect(c.regions).toEqual(['zone-euro']);
    expect(c.themes).toEqual(expect.arrayContaining(['politique-monetaire', 'inflation']));
    const d = classer('Fed’s Powell signals rate cut as US payrolls slow');
    expect(d.regions).toContain('etats-unis');
    expect(d.themes).toEqual(expect.arrayContaining(['politique-monetaire', 'emploi']));
    const e = classer('Moody’s dégrade la note de la France, les OAT sous pression');
    expect(e.regions).toContain('france');
    expect(e.themes).toEqual(expect.arrayContaining(['finances-publiques', 'taux-obligations']));
  });
  it('ne confond pas « mes » possessif et le MES, ni « sec » et la SEC', () => {
    const c = classer('Mes amis trouvent le vin trop sec');
    expect(c.regions).toEqual([]);
    expect(c.themes).toEqual([]);
    expect(classer('Le MES et la SEC').regions).toEqual(expect.arrayContaining(['zone-euro', 'etats-unis']));
    expect(classer('La SEC ouvre une enquête').themes).toContain('regulation');
  });
  it('ne prend « Fed » et « BoJ » qu’avec leur majuscule', () => {
    expect(classer('He fed the cat').regions).toEqual([]);
    expect(classer('Le yen chute, la BoJ intervient').themes).toEqual(expect.arrayContaining(['politique-monetaire', 'change']));
  });
  it('n’attrape pas un mot qui commence pareil', () => {
    expect(classer('Une bourse d’études pour les étudiants').themes).toContain('actions');
    expect(classer('Les bananes du marché').themes).not.toContain('banques');
  });
  it('ajoute les zones imposées par la source', () => {
    expect(classer('Analyse hebdomadaire', ['france']).regions).toEqual(['france']);
  });
});

describe('requeteFts', () => {
  it('transforme une saisie en requête sûre', () => {
    expect(requeteFts('mer Rouge')).toBe('"mer"* AND "Rouge"*');
    expect(requeteFts('"mer Rouge" -Houthis')).toBe('"mer Rouge" NOT "Houthis"*');
    expect(requeteFts('a " ) OR')).toBe('"OR"*');
    expect(requeteFts('  ')).toBeNull();
  });
});

describe('prompts', () => {
  const articles = [
    { id: '1', source: 'RFI', url: 'https://rfi.fr/1', titre: 'T1', resume: 'R1', publieLe: '2026-11-14T08:00:00Z' },
    { id: '2', source: 'BBC', url: 'https://bbc.co.uk/2', titre: 'T2', resume: '', publieLe: '2026-11-14T09:00:00Z' },
  ];
  it('numérote les articles et résout les références, en supprimant les inventées', () => {
    const p = promptBriefing({ date: '2026-11-14', articles, dossiers: [] });
    expect(p.message).toContain('[a1] (RFI');
    expect(resoudreReferences('Fait [a1][a2]. Autre [a1, a2]. Faux [a9].', p.refs)).toBe(
      'Fait [RFI](https://rfi.fr/1)[BBC](https://bbc.co.uk/2). Autre [RFI](https://rfi.fr/1) [BBC](https://bbc.co.uk/2). Faux.',
    );
  });
});

describe('briefing économique et financier', () => {
  it('sépare macro et marchés, exige deux sources pour un désaccord et interdit le conseil', () => {
    const p = promptBriefing({ date: '2026-11-16', articles: [], dossiers: [] });
    for (const section of ['## Macro', '## Marchés et finance', '## Désaccords entre sources', 'au moins DEUX sources distinctes', 'jamais de recommandation', 'objectif de cours']) {
      expect(p.systeme).toContain(section);
    }
    expect(p.systeme).not.toMatch(/géopoliti/i);
  });
});

describe('références du briefing écrites en noms de source', () => {
  const articles = [
    { id: '1', source: 'BBC World', url: 'https://bbc.co.uk/aden', titre: 'Houthis close in on Aden', resume: 'Government forces redeploy', publieLe: '2026-11-17T08:00:00Z' },
    { id: '2', source: 'BBC World', url: 'https://bbc.co.uk/estonie', titre: 'Estonia closes Russia border', resume: 'Sabotage of drone maker', publieLe: '2026-11-17T08:00:00Z' },
    { id: '3', source: 'Reuters – World', url: 'https://reuters.com/r', titre: 'Missiles fired at Riyadh', resume: '', publieLe: '2026-11-17T08:00:00Z' },
  ];
  const { refs } = promptBriefing({ date: '2026-11-17', articles, dossiers: [] });
  it('relie [Nom] à l’article de cette source le plus proche de la phrase', () => {
    expect(resoudreReferences('- Estonia border closed after sabotage [BBC World][Reuters – World].\n- Aden threatened by Houthis [BBC World].', refs)).toBe(
      '- Estonia border closed after sabotage [BBC World](https://bbc.co.uk/estonie).\n- Aden threatened by Houthis [BBC World](https://bbc.co.uk/aden).',
    );
  });
  it('retire la citation quand aucun article de la source ne parle du fait', () => {
    expect(resoudreReferences('- Ebola spreads in Congo [BBC World].', refs)).toBe('- Ebola spreads in Congo.');
  });
  it('laisse les crochets inconnus et les liens déjà résolus', () => {
    expect(resoudreReferences('Voir [note] et [a1].', refs)).toBe('Voir [note] et [BBC World](https://bbc.co.uk/aden).');
  });
  it('envoie le briefing de la veille sans ses liens', () => {
    const p = promptBriefing({ date: '2026-11-17', articles, dossiers: [], briefingPrecedent: '- Fait [BBC World](https://bbc.co.uk/x)[RFI](https://rfi.fr/y).' });
    expect(p.message).toContain('- Fait.');
    expect(p.message).not.toContain('https://bbc.co.uk/x');
  });
  it('sansLiens', () => {
    expect(sansLiens('A [x](https://a.fr) b [y](https://b.fr).')).toBe('A b.');
  });
});

describe('briefing sans dossier', () => {
  const articles = [{ id: '1', source: 'RFI', url: 'https://rfi.fr/1', titre: 'T1', resume: '', publieLe: '2026-11-14T08:00:00Z' }];
  it('ne demande pas de section « Dossiers suivis » quand il n’y en a aucun', () => {
    const sans = promptBriefing({ date: '2026-11-14', articles, dossiers: [] });
    expect(sans.systeme).not.toContain('## Dossiers suivis');
    expect(sans.systeme).toContain('AUCUN dossier');
    expect(sans.message).not.toContain('Dossiers suivis');
    const avec = promptBriefing({ date: '2026-11-14', articles, dossiers: [{ id: 'd1', titre: 'Sahel', motsCles: ['sahel'], etat: 'Retrait français acté.' }] });
    expect(avec.systeme).toContain('## Dossiers suivis');
    expect(avec.message).toContain('### Sahel');
  });
  it('retire une section inventée, séparateur compris', () => {
    const texte = '## L\'essentiel\n* a\n\n---\n\n## Dossiers suivis\n### Inventé\n- x\n\n---\n\n## Signaux faibles\n* b';
    expect(retirerSection(texte, 'Dossiers suivis')).toBe('## L\'essentiel\n* a\n\n---\n\n## Signaux faibles\n* b');
    expect(retirerSection('## A\nx', 'Dossiers suivis')).toBe('## A\nx');
  });
});

describe('thèse et indicateurs', () => {
  const articles = [{ id: '1', source: 'RFI', url: 'https://rfi.fr/1', titre: 'T1', resume: '', publieLe: '2026-11-14T08:00:00Z' }];
  const dossier = { id: 'd1', titre: 'Ukraine', motsCles: ['kyiv'], etat: 'Front figé.', these: 'Gel sans accord.', indicateurs: ['Force européenne acceptée', 'Aide US suspendue'] };

  it('le briefing reçoit la thèse et les indicateurs numérotés, et sait les signaler', () => {
    const p = promptBriefing({ date: '2026-11-14', articles, dossiers: [dossier] });
    expect(p.message).toContain('Sa thèse :\nGel sans accord.');
    expect(p.message).toContain('I2. Aide US suspendue');
    expect(p.systeme).toContain('⚑ Indicateur');
  });

  it('« Le fond » demande acteurs, mécanismes et N.B. historiques, et trace la mémoire du modèle', () => {
    const p = promptFond({
      front: { libelle: 'Cycle de taux de la BCE', depuis: 'juillet 2022' },
      analyses: articles,
      affaires: [{ ...articles[0]!, id: '2', url: 'https://rfi.fr/2', titre: 'Pourparlers' }],
      chronologie: [{ date: '2022-07-21', texte: 'Première hausse des taux depuis 2011', majeur: true }],
      aujourdhui: '2026-11-16',
    });
    for (const section of ['## Les acteurs', '**Fonction de réaction**', '## Les mécanismes', '## N.B. historiques', '*Aujourd\'hui :*', '(mémoire)']) expect(p.systeme).toContain(section);
    expect(p.message).toMatch(/## Analyses de fond[^#]*\[a1\][^#]*## Actualité récente[^#]*\[a2\] .*Pourparlers/s);
    expect(p.message).toContain('2022-07-21 : Première hausse des taux depuis 2011 (grand moment)');
    expect([...p.refs.keys()]).toEqual(['a1', 'a2']);
  });

  it('« L’essentiel » ne confronte à sa lecture que si un dossier est rattaché', () => {
    const base = { front: { libelle: 'Guerre en Ukraine' }, affaires: [], analyses: articles, chronologie: [], aujourdhui: '2026-11-16' };
    const sans = promptEssentiel(base);
    expect(sans.systeme).not.toContain('Face à ta lecture');
    expect(sans.message).not.toContain('Sa lecture');
    const avec = promptEssentiel({ ...base, dossiers: [dossier] });
    expect(avec.systeme).toContain('## Face à ta lecture');
    expect(avec.systeme).toContain('**A vieilli**');
    expect(avec.systeme).toContain('## Ses indicateurs');
    expect(avec.message).toContain('Gel sans accord.');
    const sansIndicateurs = promptEssentiel({ ...base, dossiers: [{ ...dossier, indicateurs: [] }] });
    expect(sansIndicateurs.systeme).not.toContain('## Ses indicateurs');
  });

  it('« Qu’est-ce que j’oublie ? » passe la grille et la couverture des sources', () => {
    const couverture = decrireCouverture([
      { source: 'BBC', langue: 'en', type: 'media' },
      { source: 'BBC', langue: 'en', type: 'media' },
      { source: 'RFI', langue: 'fr', type: 'media' },
    ]);
    expect(couverture).toContain('3 article(s), 2 source(s).');
    expect(couverture).toContain('Langues : en 2, fr 1.');
    expect(couverture).toContain('aucun : revue, think-tank, institution');
    expect(decrireCouverture([])).toBe('Aucun article sélectionné.');
    const p = promptAtelier({ action: 'oublis', titre: 'Kyiv', these: 'x', brouillon: '', notes: [], articles, couverture, dossiers: [dossier] });
    expect(p.systeme).toContain('Mécanismes de transmission');
    expect(p.systeme).toContain("## À combler d'abord");
    expect(p.message).toContain('## Couverture de sa sélection');
    expect(p.message).toContain('Gel sans accord.');
    expect(promptAtelier({ action: 'plan', titre: 'Kyiv', these: '', brouillon: '', notes: [], articles }).message).not.toContain('Couverture');
  });
});

describe('appelerGeminiExigeant', () => {
  const ok = (t: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }));
  it('redonne un tour aux modèles forts après une pause avant d’accepter le léger', async () => {
    const appels: string[] = [];
    const pauses: number[] = [];
    const faux: typeof fetch = async (url) => {
      const m = String(url).match(/models\/([^:]+)/)![1]!;
      appels.push(m);
      // fort : 503 au premier essai, répond au second tour
      if (m === 'fort' && appels.filter((a) => a === 'fort').length === 1) return new Response('{"error":{"message":"high demand"}}', { status: 503 });
      return ok(m);
    };
    const r = await appelerGeminiExigeant({ cle: 'k', modeles: ['fort', 'modele-lite'], systeme: 's', message: 'm', fetch: faux, secondTourApresMs: 60_000, attendre: async (ms) => void pauses.push(ms) });
    expect(r.modele).toBe('fort');
    expect(appels).toEqual(['fort', 'fort']);
    expect(pauses).toEqual([60_000]);
    expect(r.echecs).toEqual(['fort : HTTP 503 high demand']);
  });
  it('tombe sur le léger, puis le secours, si les forts échouent deux fois', async () => {
    const appels: string[] = [];
    const faux: typeof fetch = async (url) => {
      const m = String(url).match(/models\/([^:]+)/)![1]!;
      appels.push(m);
      return m === 'fort' ? new Response('{}', { status: 429 }) : ok(m);
    };
    const r = await appelerGeminiExigeant({ cle: 'k', modeles: ['fort', 'modele-lite'], systeme: 's', message: 'm', fetch: faux, secondTourApresMs: 1, attendre: async () => {}, secours: async () => ({ texte: 'x', modele: 'secours' }) });
    expect(r.modele).toBe('modele-lite');
    expect(appels).toEqual(['fort', 'fort', 'fort', 'modele-lite']);
    expect(r.echecs).toHaveLength(3);
  });
  it('se comporte comme appelerGemini sans modèle léger dans la liste', async () => {
    const r = await appelerGeminiExigeant({ cle: 'k', modeles: ['fort'], systeme: 's', message: 'm', fetch: async () => ok('fort') });
    expect(r).toEqual({ texte: 'fort', modele: 'fort' });
  });
});

describe('filtrerDesaccords', () => {
  const essentiel = "## L'essentiel\n- Fait [Les Échos](https://a.fr/1).";
  const debut = `${essentiel}\n\n## Désaccords entre sources\n`;
  const fin = '\n\n## Angles possibles\n- Piste.';
  it('retire une puce qui ne cite qu’une seule source, même deux fois', () => {
    const texte = `${debut}- Lagarde contre Schnabel [Reuters](https://r.com/1) ; Schnabel nuance [Reuters](https://r.com/1).${fin}`;
    const r = filtrerDesaccords(texte);
    expect(r).not.toContain('Désaccords');
    expect(r).toContain('## Angles possibles');
  });
  it('garde une puce qui oppose deux sources, sous-puces comprises', () => {
    const bonne = '- Inflation de novembre :\n  - 2,1 % selon [Reuters](https://r.com/1)\n  - 2,3 % selon [Les Échos](https://e.fr/1)';
    const r = filtrerDesaccords(`${debut}${bonne}\n- Seul [FT](https://ft.com/1) le dit.${fin}`);
    expect(r).toContain(bonne);
    expect(r).not.toContain('Seul');
    expect(r).toContain('## Angles possibles');
  });
  it('ne touche pas un texte sans la section', () => {
    expect(filtrerDesaccords(essentiel)).toBe(essentiel);
  });
});

describe('appelerGemini', () => {
  it('écarte un modèle qui dépasse le délai et passe au suivant', async () => {
    const faux: typeof fetch = async (url, init) => {
      if (String(url).includes('lent'))
        return new Promise<Response>((_, refuser) => init?.signal?.addEventListener('abort', () => refuser(init.signal!.reason)));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
    };
    const r = await appelerGemini({ cle: 'k', modeles: ['lent', 'vif'], systeme: 's', message: 'm', fetch: faux, delaiMs: 20 });
    expect(r).toEqual({ texte: 'ok', modele: 'vif', echecs: ['lent : délai dépassé (0 s)'] });
  });
  it('passe au modèle suivant en cas de quota épuisé', async () => {
    const appels: string[] = [];
    const faux: typeof fetch = async (url) => {
      appels.push(String(url));
      if (String(url).includes('modele-a')) return new Response('{"error":{"message":"quota"}}', { status: 429 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
    };
    const r = await appelerGemini({ cle: 'k', modeles: ['modele-a', 'modele-b'], systeme: 's', message: 'm', fetch: faux });
    expect(r).toEqual({ texte: 'ok', modele: 'modele-b', echecs: ['modele-a : HTTP 429 quota'] });
    expect(appels).toHaveLength(2);
  });
  it('s’arrête net sur une clé invalide', async () => {
    const faux: typeof fetch = async () => new Response('{}', { status: 403 });
    await expect(
      appelerGemini({ cle: 'k', modeles: ['a', 'b'], systeme: 's', message: 'm', fetch: faux }),
    ).rejects.toThrow(/a : HTTP 403/);
  });
  it('passe au secours quand tous les modèles Gemini échouent, avant le second tour', async () => {
    const pauses: number[] = [];
    const demandes: unknown[] = [];
    const faux: typeof fetch = async () => new Response('{"error":{"message":"quota"}}', { status: 429 });
    const r = await appelerGemini({
      cle: 'k',
      modeles: ['a'],
      systeme: 's',
      message: 'm',
      json: true,
      fetch: faux,
      secondTourApresMs: 60_000,
      attendre: async (ms) => void pauses.push(ms),
      secours: async (d) => (demandes.push(d), { texte: ' {"ok":1} ', modele: 'workers-ai' }),
    });
    expect(r).toEqual({ texte: '{"ok":1}', modele: 'workers-ai', echecs: expect.any(Array) });
    expect(demandes).toEqual([{ systeme: 's', message: 'm', json: true }]);
    expect(pauses).toEqual([]);
  });
  it('secours en échec : second tour quand même, et l’erreur le mentionne', async () => {
    const faux: typeof fetch = async () => new Response('{}', { status: 503 });
    await expect(
      appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fetch: faux, secondTourApresMs: 1, attendre: async () => {}, secours: async () => { throw new Error('quota neurones'); } }),
    ).rejects.toThrow(/secours : quota neurones.*2e tour, a : HTTP 503/);
  });
  it('pas de secours pour une demande avec fichier joint', async () => {
    let appele = false;
    const faux: typeof fetch = async () => new Response('{}', { status: 503 });
    await expect(
      appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fichiers: [{ mimeType: 'application/pdf', donnees: 'eA==' }], fetch: faux, secours: async () => ((appele = true), { texte: 'x', modele: 'y' }) }),
    ).rejects.toThrow();
    expect(appele).toBe(false);
  });
  it('refait un tour après une pause si tous les modèles sont saturés', async () => {
    let n = 0;
    const pauses: number[] = [];
    const faux: typeof fetch = async () =>
      ++n <= 2
        ? new Response('{"error":{"message":"high demand"}}', { status: 503 })
        : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }));
    const attendre = async (ms: number) => void pauses.push(ms);
    const r = await appelerGemini({ cle: 'k', modeles: ['a', 'b'], systeme: 's', message: 'm', fetch: faux, secondTourApresMs: 60_000, attendre });
    expect(r.modele).toBe('a');
    expect(pauses).toEqual([60_000]);
    expect(n).toBe(3);
  });
  it('sans second tour demandé, ou sur une clé invalide, pas de pause', async () => {
    const pauses: number[] = [];
    const attendre = async (ms: number) => void pauses.push(ms);
    const sature: typeof fetch = async () => new Response('{}', { status: 503 });
    await expect(appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fetch: sature, attendre })).rejects.toThrow(/a : HTTP 503/);
    const refuse: typeof fetch = async () => new Response('{}', { status: 403 });
    await expect(
      appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fetch: refuse, secondTourApresMs: 1, attendre }),
    ).rejects.toThrow(/a : HTTP 403/);
    expect(pauses).toEqual([]);
    await expect(
      appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fetch: sature, secondTourApresMs: 1, attendre }),
    ).rejects.toThrow(/2e tour, a : HTTP 503/);
  });
  it('remonte les tokens comptés par Gemini', async () => {
    const faux: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'ok' }] }, finishReason: 'STOP' }],
          usageMetadata: { promptTokenCount: 41000, candidatesTokenCount: 2100 },
        }),
      );
    const r = await appelerGemini({ cle: 'k', modeles: ['a'], systeme: 's', message: 'm', fetch: faux });
    expect(r.jetons).toEqual({ entree: 41000, sortie: 2100 });
    expect(r.fin).toBe('STOP');
  });
});

describe('sigles anglais', () => {
  it('« US » en majuscules compte, « us » pronom non', () => {
    expect(classer('Tariffs on US imports from Mexico').regions).toContain('etats-unis');
    expect(classer('Let us talk about it').regions).toEqual([]);
  });
});

import { lireReponseApports, motsPorteurs as motsSujet, promptApports, regrouper } from '../src/index.ts';

describe('regroupement en sujets', () => {
  const h = (heures: number) => new Date(Date.UTC(2026, 10, 14, heures)).toISOString();
  const lot = [
    { id: 'a', sourceId: 'bbc', titre: 'US floats Nato membership for Donbas withdrawal, Zelensky says', resume: '', publieLe: h(1) },
    { id: 'b', sourceId: 'ft', titre: 'Zelenskyy: US suggested Ukraine could give up Donbas for NATO membership', resume: '', publieLe: h(2) },
    { id: 'c', sourceId: 'rfi', titre: 'Zelensky : Washington propose le Donbass contre une adhésion à l’Otan', resume: '', publieLe: h(3) },
    { id: 'd', sourceId: 'bbc', titre: 'Microsoft says services restored after global outage', resume: '', publieLe: h(2) },
    { id: 'e', sourceId: 'dw', titre: 'Pope Leo XIV welcomed in Chiclayo, Peru', resume: '', publieLe: h(4) },
  ];

  it('unifie les graphies françaises et anglaises courantes', () => {
    expect(motsSujet('Les États-Unis et l’OTAN')).toEqual(['usa', 'nato']);
    expect(motsSujet('Russian strikes')).toEqual(['russia', 'strike']);
  });

  it('rassemble le même événement, y compris entre langues, et sépare le reste', () => {
    const r = regrouper(lot);
    expect(r.get('b')).toBe('a');
    expect(r.get('c')).toBe('a');
    expect(r.get('d')).toBe('d');
    expect(r.get('e')).toBe('e');
  });

  it('ne déplace jamais un article déjà rattaché et rattache les nouveaux aux sujets existants', () => {
    const r = regrouper([{ ...lot[0]!, sujetId: 'ancien' }, lot[1]!, { ...lot[3]!, sujetId: 'autre' }]);
    expect(r.has('a')).toBe(false);
    expect(r.get('b')).toBe('ancien');
  });

  it('ferme un sujet resté sans nouvel article au-delà de la fenêtre', () => {
    const r = regrouper([lot[0]!, { ...lot[1]!, publieLe: h(1 + 100) }]);
    expect(r.get('b')).toBe('b');
  });
});

describe('apports de Gemini', () => {
  const art = (id: string) => ({ id, source: 'BBC', titre: `Titre ${id}`, resume: '', publieLe: '2026-11-14T10:00:00Z' });
  const prompt = promptApports([{ id: 'sujet1', connus: [art('x1')], nouveaux: [art('x2'), art('x3')] }], [{ id: 'sujet2', titre: 'Autre' }]);

  it('numérote sujets et articles', () => {
    expect(prompt.message).toContain('### S1');
    expect(prompt.message).toContain('[a2] (BBC, 2026-11-14 10:00) Titre x2');
    expect(prompt.message).toContain('[S2] Autre');
  });

  it('lit la réponse, y compris entourée de texte, et ignore les références inventées', () => {
    const texte = '```json\n{"sujets":[{"ref":"S1","titre":"Donbass contre OTAN.","meme_que":"S2","apports":[{"ref":"a2","neuf":"Chiffre inédit"},{"ref":"a3","neuf":null},{"ref":"a99","neuf":"x"}]},{"ref":"S7","titre":"?"}]}\n```';
    const r = lireReponseApports(texte, prompt);
    expect(r.titres.get('sujet1')).toBe('Donbass contre OTAN');
    expect(r.apports.get('x2')).toBe('Chiffre inédit');
    expect(r.apports.get('x3')).toBeNull();
    expect(r.apports.size).toBe(2);
    expect(r.fusions.get('sujet1')).toBe('sujet2');
  });

  it('renvoie une réponse vide sur un JSON illisible', () => {
    expect(lireReponseApports('pas de json', prompt).apports.size).toBe(0);
  });
});

describe('réponse Gemini imparfaite', () => {
  const art = (id: string) => ({ id, source: 'BBC', titre: id, resume: '', publieLe: '2026-11-14T10:00:00Z' });
  const prompt = promptApports([{ id: 's', connus: [art('x1')], nouveaux: [art('x2')] }]);
  it('corrige \\\' , les retours à la ligne bruts et retire les références', () => {
    const texte = '{"sujets":[{"ref":"S1","titre":"L\\\'OTAN","apports":[{"ref":"a2","neuf":"Ligne un\nligne deux [a2]."},]}]}';
    const r = lireReponseApports(texte, prompt);
    expect(r.titres.get('s')).toBe("L'OTAN");
    expect(r.apports.get('x2')).toBe('Ligne un ligne deux.');
  });
});

describe('réponse Gemini cassée', () => {
  const art = (id: string) => ({ id, source: 'BBC', titre: id, resume: '', publieLe: '2026-11-14T10:00:00Z' });
  const prompt = promptApports([{ id: 's', connus: [art('x1')], nouveaux: [art('x2'), art('x3'), art('x4')] }]);
  it('récupère tout sauf l’objet abîmé', () => {
    const texte =
      '{"sujets":[{"ref":"S1","titre":"Titre \\"cité\\"","meme_que":null,"apports":[{"ref":"a2","neuf":"Fait A [a2]."},{"ref><suppressed due to overlap>","neuf":"x"},{"ref":"a4","neuf":null}]}]}';
    const r = lireReponseApports(texte, prompt);
    expect(r.titres.get('s')).toBe('Titre "cité"');
    expect(lireReponseApports('{"sujets":[{"ref":"S1","titre":"T","apports":[{"ref":"a3","neuf":"HORS_SUJET"}]}]}', prompt).horsSujet.has('x3')).toBe(true);
    expect(r.apports.get('x2')).toBe('Fait A.');
    expect(r.apports.has('x3')).toBe(false);
    expect(r.apports.get('x4')).toBeNull();
  });
});

import { estRevueDePresse, lireReponseTri, nettoyerApport, promptTri, sujetsVoisins } from '../src/index.ts';

describe('sujets : faux regroupements', () => {
  const a = (id: string, sourceId: string, titre: string, h: number) => ({
    id, sourceId, titre, resume: '', publieLe: `2026-11-14T${String(h).padStart(2, '0')}:00:00Z`,
  });
  it('reconnaît les revues de presse, pas les articles à énumération', () => {
    expect(estRevueDePresse('Rugby, réunion Trump-Xi-Poutine et Léon XIV au Pérou : les informations de la nuit')).toBe(true);
    expect(estRevueDePresse('Paul Biya mobilise le RDPC, Dangote… Les 5 infos qu’il ne fallait pas manquer')).toBe(true);
    expect(estRevueDePresse('Ukraine war latest: Ex-PM press secretary injured in Moscow')).toBe(true);
    expect(estRevueDePresse('Lichfield quoted in a Reuters on the midterm impact')).toBe(true);
    expect(estRevueDePresse('Lithium, or, uranium… Face à la Chine, la contre-offensive des États-Unis')).toBe(false);
    expect(estRevueDePresse('À la Une: démission de Jensen Huang, patron de Nvidia')).toBe(false);
  });
  it('une revue de presse reste seule et rien ne s’y rattache', () => {
    const r = regrouper([
      a('1', 'ci', 'Léon XIV au Pérou, sommet Trump-Xi : les informations de la nuit', 1),
      a('2', 'bbc', 'Pope Leo XIV in Peru: Chiclayo welcomes Léon XIV', 2),
      a('3', 'nyt', 'Pope Leo XIV returns to Chiclayo, Peru', 3),
    ]);
    expect(r.get('1')).toBe('1');
    expect(r.get('2')).toBe(r.get('3'));
    expect(r.get('2')).not.toBe('1');
  });
  it('deux articles d’une même source demandent plus de mots rares en commun', () => {
    const r = regrouper([
      a('1', 'sipri', 'SIPRI hosts discussion on human security and AI', 1),
      a('2', 'sipri', 'SIPRI co-hosts side events at UN First Committee', 2),
    ]);
    expect(r.get('2')).toBe('2');
  });
});

describe('sujets voisins', () => {
  it('relie un même événement en français et en anglais, pas les sujets sans nom commun', () => {
    const v = sujetsVoisins([
      { id: 'fr', textes: ['Meta écope d’une amende de 805 millions en Italie'] },
      { id: 'en', textes: ['Italy hits Meta with €805m fine over privacy'] },
      { id: 'x', textes: ['Ebola : le Kenya lance le compte à rebours'] },
      { id: 'y', textes: ['Starship : SpaceX échoue à récupérer le premier étage'] },
    ]);
    expect(v.get('fr')).toEqual(['en']);
    expect(v.has('x')).toBe(false);
  });
  it('les signale à Gemini sous le sujet', () => {
    const art = (id: string) => ({ id, source: 'BBC', titre: `Titre ${id}`, resume: '', publieLe: '2026-11-14T10:00:00Z' });
    const p = promptApports([{ id: 's1', connus: [art('x1')], nouveaux: [art('x2')], voisins: ['s2'] }], [{ id: 's2', titre: 'Autre' }]);
    expect(p.message).toContain('Sujets proches à comparer pour "meme_que" : S2');
    expect(p.message).toContain('[S2] Autre');
  });
});

describe('nettoyage des apports', () => {
  it('retire le « me » parasite et les références, garde le reste', () => {
    expect(nettoyerApport('Kallas interpelle Israël sur l’accès de l’aide. me')).toBe('Kallas interpelle Israël sur l’accès de l’aide.');
    expect(nettoyerApport('Selon [a3] le bilan monte. me')).toBe('Selon le bilan monte.');
    expect(nettoyerApport('Il cite un mot de la langue me')).toBe('Il cite un mot de la langue me');
  });
});

describe('tri géopolitique', () => {
  const articles = [
    { id: 'id-eurovision', source: 'BBC', titre: 'Philippines wins Eurovision Asia', resume: '' },
    { id: 'id-ukraine', source: 'RFI', titre: 'Pourparlers sur l’Ukraine', resume: 'x'.repeat(400) },
  ];
  it('numérote les articles et tronque les extraits', () => {
    const p = promptTri(articles);
    expect(p.refs.get('a1')).toBe('id-eurovision');
    expect(p.message).toContain('[a2] (RFI) Pourparlers');
    expect(p.message).not.toContain('x'.repeat(221));
  });
  it('ne retient que les références connues', () => {
    const p = promptTri(articles);
    expect(lireReponseTri('```json\n{"hors_champ":["a1","a9","[a1]"]}\n```', p)).toEqual(new Set(['id-eurovision']));
    expect(lireReponseTri('{"hors_champ":[]}', p)).toEqual(new Set());
  });
  it('renvoie null sur une réponse illisible : rien n’est décidé', () => {
    const p = promptTri(articles);
    expect(lireReponseTri('pas de json', p)).toBeNull();
    expect(lireReponseTri('{"autre":1}', p)).toBeNull();
    expect(lireReponseTri('{"a":["a1"],"b":["a2"]}', p)).toBeNull();
  });
  it('tolère une liste nue, une clé renommée ou des objets', () => {
    const p = promptTri(articles);
    const eurovision = new Set(['id-eurovision']);
    expect(lireReponseTri('["a1"]', p)).toEqual(eurovision);
    expect(lireReponseTri('{"horsChamp":["a1"]}', p)).toEqual(eurovision);
    expect(lireReponseTri('{"hors_champ":[{"ref":"a1","raison":"concours"}]}', p)).toEqual(eurovision);
  });
});

describe('catalogue', () => {
  it('croise les familles (ET) et additionne dans une famille (OU)', async () => {
    const { CATALOGUE, filtresSelection } = await import('../src/catalogue.ts');
    const prendre = (...ids: string[]) => CATALOGUE.filter((c) => ids.includes(c.id));
    const f = filtresSelection(prendre('italie', 'espagne', 'banques-fr', 'r-zone-euro', 't-credit'));
    expect(f.regions).toEqual(['zone-euro']);
    expect(f.themes).toEqual(['credit']);
    expect(f.mots).toHaveLength(2);
    expect(f.mots[0]).toEqual(expect.arrayContaining(['meloni', 'spain']));
    expect(f.mots[1]).toContain('bnp paribas');
  });

  it('a des identifiants uniques et des mots-clés valides pour la recherche', async () => {
    const { CATALOGUE } = await import('../src/catalogue.ts');
    const { requeteFts } = await import('../src/texte.ts');
    expect(new Set(CATALOGUE.map((c) => c.id)).size).toBe(CATALOGUE.length);
    for (const c of CATALOGUE) for (const m of c.mots ?? []) expect(requeteFts(m.includes(' ') ? `"${m}"` : m), `${c.id} : ${m}`).not.toBeNull();
  });
});

describe('traduction', () => {
  it('relie les références aux articles et ignore les entrées vides ou inventées', () => {
    const prompt = promptTraduction([
      { id: 'x1', titre: 'NATO summit', resume: 'Leaders meet.' },
      { id: 'x2', titre: 'Gaza truce', resume: '' },
    ]);
    expect(prompt.message).toContain('"ref":"a2"');
    const r = lireReponseTraduction(
      'Voici : {"traductions":[{"ref":"a1","titre":"Sommet de l’OTAN","resume":"Les dirigeants se réunissent."},{"ref":"a2","titre":""},{"ref":"a9","titre":"Inventé"}]}',
      prompt,
    );
    expect([...r]).toEqual([['x1', { titre: 'Sommet de l’OTAN', resume: 'Les dirigeants se réunissent.' }]]);
    expect(lireReponseTraduction('pas de json', prompt).size).toBe(0);
  });
});

describe('profondeur historique', async () => {
  const { correspondMots, frontsDe } = await import('../src/catalogue.ts');
  const { dateJalonSchema, lireReponseJalons, lireReponsePropositions, lireReponseRattrapage, promptJalons, promptRattrapage } = await import('../src/index.ts');

  it('applique aux textes la règle des mots-clés de la recherche', () => {
    expect(correspondMots('Les Ukrainiens résistent', ['ukrain'])).toBe(true);
    expect(correspondMots('Indépendance de l’Inde', ['"inde"'])).toBe(true);
    expect(correspondMots('Indépendance proclamée', ['"inde"'])).toBe(false);
    expect(correspondMots('La flotte fantôme russe', ['flotte fantome'])).toBe(true);
    expect(correspondMots('Les semi-conducteurs chinois', ['semi-conducteur'])).toBe(true);
    expect(correspondMots('La flotte russe, fantôme', ['flotte fantome'])).toBe(false);
    expect(frontsDe(['Le Brent recule sous 60 dollars']).map((f) => f.id)).toEqual(['f-energie']);
    // Un seul extrait qui cite le pétrole en passant ne suffit pas.
    expect(frontsDe(['Sommet du G20'], ['Il a aussi parlé du pétrole.'])).toEqual([]);
  });

  it('rattrapage : jalons ancrés sur les titres cités, sans titre connu écartés', () => {
    const prompt = promptRattrapage({ libelle: 'Guerre en Ukraine' }, [{ date: '2024-08-06', texte: 'Incursion dans Koursk', aVerifier: true }], [
      { mois: '2025-03', titres: [{ date: '2025-03-12', source: 'Le Monde', titre: 'Kiev accepte le cessez-le-feu proposé par Washington', lien: 'https://exemple.fr/a' }] },
      { mois: '2025-04', titres: [] },
    ]);
    expect(prompt.systeme).toContain('2025-03 à 2025-04');
    expect(prompt.message).toContain('[t1] (2025-03-12, Le Monde) Kiev accepte');
    expect(prompt.message).toContain('## 2025-04\n(aucun titre)');
    expect(prompt.message).toContain('2024-08-06 : Incursion dans Koursk');
    const jalons = lireReponseRattrapage(
      '{"jalons":[{"date":"2025-03-11","texte":"Kiev accepte une trêve de 30 jours","titres":["t1"],"majeur":true},{"date":"2025-04","texte":"Sans titre cité","titres":["t9"]},{"date":"mars","texte":"abc","titres":["t1"]}]}',
      prompt,
    );
    expect(jalons).toEqual([{ date: '2025-03-11', texte: 'Kiev accepte une trêve de 30 jours', portee: '', majeur: true, lien: 'https://exemple.fr/a' }]);
    expect(lireReponseRattrapage('pas du json', prompt)).toBeNull();
  });

  it('dates de jalon à la précision connue', () => {
    for (const d of ['2022', '2022-02', '2022-02-24']) expect(dateJalonSchema.safeParse(d).success).toBe(true);
    for (const d of ['22', '2022-13', '2022-02-30x', 'février 2022']) expect(dateJalonSchema.safeParse(d).success).toBe(false);
  });

  it('lit les jalons du modèle et ignore les références inconnues', () => {
    const prompt = promptJalons([
      {
        id: 'f-ukraine',
        libelle: 'Guerre en Ukraine',
        depuis: 'février 2022',
        recents: [{ date: '2022-02-24', texte: 'Invasion', aVerifier: true }],
        sujets: [{ id: 'su1', titre: 'Trêve', nbSources: 3, articles: [{ id: 'a', source: 'RFI', titre: 'Trêve signée', resume: '', publieLe: '2026-11-14T08:00:00Z' }] }],
      },
    ]);
    expect(prompt.message).toContain('2022-02-24 : Invasion (non vérifié)');
    expect(prompt.message).toContain('[S1] Trêve (3 sources)');
    const jalons = lireReponseJalons(
      '{"jalons":[{"dossier":"F1","sujet":"S1","date":"2026-11-14","texte":"Trêve signée","portee":"Première"},{"dossier":"F9","date":"2026-11-14","texte":"x y z"},{"dossier":"F1","date":"hier","texte":"abc"}]}',
      prompt,
    );
    expect(jalons).toEqual([{ front: 'f-ukraine', sujetId: 'su1', date: '2026-11-14', texte: 'Trêve signée', portee: 'Première' }]);
    expect(lireReponseJalons('pas de json', prompt)).toBeNull();
    expect(lireReponsePropositions('{"jalons":[{"date":"2014","texte":"Crimée annexée"},{"date":"?","texte":"x"}]}')).toEqual([{ date: '2014', texte: 'Crimée annexée', portee: '', majeur: false }]);
  });
});

describe('lienArchive', () => {
  const instantane = (url: string) => `https://archive.ph/newest/${url}`;
  it('garde l’adresse publiée, sans paramètres', () => {
    expect(lienArchive('https://www.ft.com/content/675941c1?syn-25a6b1a6=1')).toBe(instantane('https://www.ft.com/content/675941c1'));
    expect(lienArchive('https://www.washingtonpost.com/world/2026/11/16/x/')).toBe(instantane('https://www.washingtonpost.com/world/2026/11/16/x/'));
  });
  it('rétablit le www et le slash final perdus par les anciennes collectes', () => {
    expect(lienArchive('https://nytimes.com/2026/11/16/world/x.html')).toBe(instantane('https://www.nytimes.com/2026/11/16/world/x.html'));
    expect(lienArchive('https://washingtonpost.com/world/2026/11/16/x')).toBe(instantane('https://www.washingtonpost.com/world/2026/11/16/x/'));
  });
});

describe('lienArchive : sites retenus seulement', () => {
  it('aucun lien pour un site sans instantané lisible', () => {
    expect(lienArchive('https://www.lemonde.fr/international/article/2026/11/16/x.html')).toBeUndefined();
    expect(lienArchive('https://economist.com/international/2026/11/12/x')).toBeUndefined();
    expect(lienArchive('pas une url')).toBeUndefined();
  });
});

describe('nettoyerUrl', () => {
  it('retire le pistage mais garde le www et le slash final', () => {
    expect(nettoyerUrl('http://www.Liberation.fr/a/b/?utm_source=rss#x')).toBe('https://www.liberation.fr/a/b/');
  });
});

describe('lecture de la semaine', () => {
  const art = (id: string, source: string) => ({ id, source, url: `https://${source.toLowerCase()}.fr/${id}`, titre: `Titre ${id}`, resume: 'Extrait', publieLe: '2026-11-12T08:00:00Z' });

  it('ne demande les rubriques dossiers et analyses en cours que si elles existent', () => {
    const base = { semaine: { debut: '2026-11-09', fin: '2026-11-15' }, affaires: [], analyses: [art('x1', 'IRIS')], publiees: [] };
    const nu = promptHebdo({ ...base, dossiers: [], enCours: [] });
    expect(nu.systeme).not.toContain('## Pour tes dossiers');
    expect(nu.systeme).not.toContain('## Pour tes analyses en cours');
    const plein = promptHebdo({ ...base, dossiers: [{ id: 'd', titre: 'Ukraine', etat: 'Je sais', motsCles: ['ukraine'] }], enCours: [{ titre: 'Sahel', these: 'T', statut: 'plan' }] });
    expect(plein.systeme).toContain('## Pour tes dossiers');
    expect(plein.message).toContain('- Sahel (plan) : T');
    expect(plein.refs.get('a1')?.id).toBe('x1');
  });

  it('sépare la lecture des angles, résout les références et écarte l’invention', () => {
    const refs = new Map([
      ['a1', art('id00000000000001', 'RFI')],
      ['a2', art('id00000000000002', 'IRIS')],
    ]);
    const texte = `## Ce qui relie la semaine
- **Le Golfe arbitre** [a1][a9].

## Angles
\`\`\`json
{"angles":[{"titre":"Le Golfe, nouveau courtier","these":"Riyad gagne à la médiation","pourquoi":"Trois rencontres [a2]","contrePied":"On y voit un suiveur","refs":["a1","[a2]","a9","a1"]},{"titre":"","these":"vide"}]}
\`\`\``;
    const { contenu, angles } = lireReponseHebdo(texte, refs);
    expect(contenu).toBe('## Ce qui relie la semaine\n- **Le Golfe arbitre** [RFI](https://rfi.fr/id00000000000001).');
    expect(angles).toEqual([
      {
        titre: 'Le Golfe, nouveau courtier',
        these: 'Riyad gagne à la médiation',
        pourquoi: 'Trois rencontres [IRIS](https://iris.fr/id00000000000002)',
        contrePied: 'On y voit un suiveur',
        articleIds: ['id00000000000001', 'id00000000000002'],
      },
    ]);
  });

  it('garde la lecture si le JSON est cassé', () => {
    const r = lireReponseHebdo('## Signaux faibles\n- Rien.\n\n```json\n{"angles":[\n```', new Map());
    expect(r).toEqual({ contenu: '## Signaux faibles\n- Rien.', angles: [] });
  });
});
import { blocEcheances, decalerJour, ECHEANCES, echeancesEntre } from '../src/calendrier.ts';

describe('calendrier', () => {
  it('filtre une fenêtre de dates et la met en forme pour le prompt', () => {
    const liste = [
      { date: '2026-12-17', institution: 'BCE', libelle: 'Décision', type: 'banque-centrale' as const, zone: 'zone-euro' as const, verifie: true },
      { date: '2026-12-09', institution: 'Fed', libelle: 'FOMC', type: 'banque-centrale' as const, zone: 'etats-unis' as const, verifie: false },
      { date: '2027-01-14', institution: 'Banques', libelle: 'Résultats', type: 'resultats' as const, zone: 'etats-unis' as const, verifie: false },
    ];
    expect(decalerJour('2026-12-28', 7)).toBe('2027-01-04');
    const fenetre = echeancesEntre('2026-12-09', decalerJour('2026-12-09', 8), liste);
    expect(fenetre.map((e) => e.institution)).toEqual(['Fed', 'BCE']);
    expect(blocEcheances(fenetre)).toBe('- 2026-12-09 · Fed : FOMC (date à vérifier)\n- 2026-12-17 · BCE : Décision');
  });
  it('a des dates valides, relevées sur les calendriers officiels', () => {
    for (const e of ECHEANCES) expect(e.date, e.libelle).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(ECHEANCES.filter((e) => !e.verifie).map((e) => e.type)).toEqual(['resultats']);
    const cles = ECHEANCES.map((e) => `${e.date} ${e.institution} ${e.libelle}`);
    expect(new Set(cles).size).toBe(cles.length);
    // Le mois de référence d'une publication est celui qui précède sa date, y compris en janvier.
    expect(ECHEANCES.find((e) => e.date === '2027-01-08')?.libelle).toBe('Emploi américain de décembre (Employment Situation)');
    expect(ECHEANCES.find((e) => e.date === '2027-02-11')?.libelle).toBe('Inflation américaine de janvier (CPI)');
    expect(ECHEANCES.filter((e) => e.institution === 'BCE' && e.date.startsWith('2027'))).toHaveLength(8);
  });
  it('donne les échéances au briefing, sans section dédiée', () => {
    const p = promptBriefing({ date: '2026-12-08', articles: [], dossiers: [], echeances: '- 2026-12-09 · Fed : FOMC' });
    expect(p.message).toContain('## Échéances des sept prochains jours');
    expect(p.systeme).toContain("rattache-le à l'échéance");
    expect(promptBriefing({ date: '2026-12-08', articles: [], dossiers: [] }).message).not.toContain('Échéances');
  });
});

import { blocSeries, formaterEcart, formaterValeur, libellePeriode, lienSerie, lireCsvBce, lireCsvFred, lireCsvSerie, lireSerie, observationsAGarder, OBSERVATIONS_MAX, OBSERVATIONS_MAX_QUOTIDIENNE, OBSERVATIONS_RECENTES, serieParId, SERIES, urlSerie } from '../src/series.ts';

describe('séries de la BCE', () => {
  const ipch = serieParId('ipch')!;
  const depot = serieParId('bce-depot')!;

  it('a des identifiants uniques et des clés SDMX bien formées', () => {
    expect(new Set(SERIES.map((s) => s.id)).size).toBe(SERIES.length);
    for (const s of SERIES) if (s.source !== 'ofr') expect(s.cle, s.id).toMatch(s.source === 'fred' ? /^[A-Z0-9]+$/ : s.source === 'ocde' ? /^[A-Z0-9]{3,4}$/ : /^[A-Z]+\/[A-Z0-9._]+$/);
    // BCE et OCDE : mensuelles (ou changements) ; FRED et OFR : quotidiennes.
    for (const s of SERIES) expect(s.source !== 'bce' && s.source !== 'ocde', s.id).toBe(s.frequence === 'quotidienne');
    for (const s of SERIES) expect(s.unite !== 'devise' || Boolean(s.symbole), s.id).toBe(true);
    expect(lienSerie(depot)).toBe('https://data.ecb.europa.eu/data/datasets/FM/FM.D.U2.EUR.4F.KR.DFR.LEV');
    expect(urlSerie(ipch, '2023-01-01')).toContain(`lastNObservations=${OBSERVATIONS_RECENTES}`);
    expect(urlSerie(ipch, '2023-01-01', true)).not.toContain('lastNObservations');
    expect(urlSerie(depot, '2023-01-01', true)).toContain('startPeriod=1999-01-01');
    expect(urlSerie(depot, '2023-01-01')).toContain('startPeriod=2023-01-01');
  });

  it('lit le CSV du portail, saute les valeurs vides et trie', () => {
    const csv = [
      'KEY,FREQ,REF_AREA,ADJUSTMENT,ICP_ITEM,DATA_PROVIDER,ICP_SUFFIX,TIME_PERIOD,OBS_VALUE',
      'HICP.M.U2.N.000000.4D0.ANR,M,U2,N,000000,4D0,ANR,2026-10,4',
      'HICP.M.U2.N.000000.4D0.ANR,M,U2,N,000000,4D0,ANR,2026-08,3.2',
      'HICP.M.U2.N.000000.4D0.ANR,M,U2,N,000000,4D0,ANR,2026-09,',
      '',
    ].join('\r\n');
    expect(lireCsvBce(csv)).toEqual([
      { periode: '2026-08', valeur: 3.2 },
      { periode: '2026-10', valeur: 4 },
    ]);
    expect(() => lireCsvBce('<html>erreur</html>')).toThrow();
  });

  it('réduit le taux directeur à ses changements', () => {
    const jours = [
      { periode: '2025-06-10', valeur: 2.25 },
      { periode: '2025-06-11', valeur: 2.25 },
      { periode: '2025-06-12', valeur: 2 },
      { periode: '2025-06-13', valeur: 2 },
      { periode: '2026-11-01', valeur: 2.5 },
    ];
    expect(observationsAGarder(depot, jours).map((o) => o.periode)).toEqual(['2025-06-10', '2025-06-12', '2026-11-01']);
    const mois = Array.from({ length: 30 }, (_, i) => ({ periode: `20${24 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, valeur: i / 3 }));
    const gardees = observationsAGarder(ipch, mois);
    expect(gardees).toHaveLength(OBSERVATIONS_RECENTES);
    expect(observationsAGarder(ipch, mois, true)).toHaveLength(30);
    expect(OBSERVATIONS_MAX).toBeGreaterThanOrEqual(600);
    expect(gardees.at(-1)).toEqual({ periode: '2026-06', valeur: 9.6667 });
  });

  it('lit la dernière valeur, la précédente et celle d’un an plus tôt', () => {
    const l = lireSerie(ipch, [
      { periode: '2026-10', valeur: 4 },
      { periode: '2025-10', valeur: 2.1 },
      { periode: '2026-09', valeur: 3.8 },
    ])!;
    expect(l.derniere.periode).toBe('2026-10');
    expect(l.precedente?.valeur).toBe(3.8);
    expect(l.ilYaUnAn?.valeur).toBe(2.1);
    expect(lireSerie(ipch, [])).toBeNull();
    // Taux directeur : le niveau en vigueur un an avant la dernière décision.
    const taux = [
      { periode: '2025-03-12', valeur: 2.5 },
      { periode: '2025-06-11', valeur: 2 },
      { periode: '2026-06-17', valeur: 2.25 },
      { periode: '2026-09-16', valeur: 2.5 },
    ];
    expect(lireSerie(depot, taux)!.ilYaUnAn).toEqual({ periode: '2025-06-11', valeur: 2 });
    expect(lireSerie(depot, taux.slice(2))!.ilYaUnAn).toBeUndefined();
  });

  it('met en forme en français et donne un bloc au briefing', () => {
    expect(libellePeriode('2026-10')).toBe('oct. 2026');
    expect(libellePeriode('2026-11-01')).toBe('01/11/2026');
    expect(formaterValeur(depot, 2.5)).toBe('2,50 %');
    expect(formaterEcart(ipch, 3.8, 4)).toBe('+0,2 pt');
    expect(formaterEcart(depot, 2.5, 2.25)).toBe('−0,25 pt');
    const usd = serieParId('eur-usd')!;
    expect(formaterValeur(usd, 1.12016)).toBe('1,1202 $');
    expect(formaterEcart(usd, 1.1513, 1.1202)).toBe('−2,7 %');
    expect(formaterEcart(usd, 1.12, 1.12)).toBe('=');
    expect(formaterValeur(serieParId('eur-jpy')!, 176.911)).toBe('176,91 ¥');
    expect(formaterEcart(ipch, 4, 4.01)).toBe('=');
    const bloc = blocSeries([
      { serie: depot, derniere: { periode: '2026-11-01', valeur: 2.5 }, precedente: { periode: '2025-06-12', valeur: 2 } },
      { serie: ipch, derniere: { periode: '2026-10', valeur: 4 }, precedente: { periode: '2026-09', valeur: 3.8 }, ilYaUnAn: { periode: '2025-10', valeur: 2.1 } },
    ]);
    expect(bloc).toBe(
      '- Taux de la facilité de dépôt (BCE, taux directeur) : 2,50 %, depuis le 01/11/2026 ; avant 2,00 %\n' +
        '- Inflation (IPCH) (Zone euro, sur un an) : 4,0 %, oct. 2026 ; mois précédent 3,8 % ; un an plus tôt 2,1 %',
    );
  });

  it('passe les chiffres au briefing comme repère, pas comme section', () => {
    const p = promptBriefing({ date: '2026-11-23', articles: [], dossiers: [], indicateurs: '- Inflation : 4,0 %' });
    expect(p.message).toContain('## Derniers chiffres (BCE, FRED, OFR, BRI, CFTC)\n- Inflation : 4,0 %');
    expect(p.systeme).toContain('jamais comme une nouvelle en soi');
    expect(promptBriefing({ date: '2026-11-23', articles: [], dossiers: [] }).message).not.toContain('Derniers chiffres');
    expect(p.systeme).not.toContain('mouvements hors norme');
    const avecMouvements = promptBriefing({ date: '2026-11-23', articles: [], dossiers: [], indicateurs: '- Mouvements hors norme (au moins 2 écarts-types…) :\n  - Brent : −6,0 %' });
    expect(avecMouvements.systeme).toContain('sans avancer d\'explication');
    expect(avecMouvements.systeme).not.toContain('position encombrée');
    const avecPositions = promptBriefing({ date: '2026-11-23', articles: [], dossiers: [], indicateurs: '- Positionnement des spéculateurs (CFTC…), marchés à un extrême sur trois ans (indice…) :' });
    expect(avecPositions.systeme).toContain('sans prédire de retournement');
  });
});

describe('séries de FRED (clôtures quotidiennes)', () => {
  const sp = serieParId('sp500')!;
  const btc = serieParId('bitcoin')!;
  const ust = serieParId('taux-10-usa')!;

  it('a ses adresses et ses liens', () => {
    const maintenant = new Date('2026-11-23T12:00:00Z');
    expect(urlSerie(sp, '', false, maintenant)).toBe('https://fred.stlouisfed.org/graph/fredgraph.csv?id=SP500&cosd=2026-10-09');
    expect(urlSerie(sp, '', true, maintenant)).toContain('cosd=2022-11-');
    expect(lienSerie(btc)).toBe('https://fred.stlouisfed.org/series/CBBTCUSD');
  });

  it('lit le CSV, saute les séances sans cotation et trie', () => {
    const csv = 'observation_date,SP500\r\n2026-11-20,6910.39\r\n2026-11-19,7175.83\r\n2026-11-18,\r\n2026-11-17,.\r\n';
    expect(lireCsvFred(csv)).toEqual([
      { periode: '2026-11-19', valeur: 7175.83 },
      { periode: '2026-11-20', valeur: 6910.39 },
    ]);
    expect(lireCsvSerie(sp, csv)).toHaveLength(2);
    expect(() => lireCsvFred('<html>erreur</html>')).toThrow();
    const jours = Array.from({ length: 900 }, (_, i) => ({ periode: new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10), valeur: i }));
    expect(observationsAGarder(sp, jours, true)).toHaveLength(OBSERVATIONS_MAX_QUOTIDIENNE);
    expect(observationsAGarder(sp, jours)).toHaveLength(OBSERVATIONS_RECENTES);
  });

  it('prend la séance d’un an plus tôt, ou celle d’avant si ce jour-là n’a pas coté', () => {
    const obs = [
      { periode: '2025-11-20', valeur: 5000 },
      { periode: '2025-11-21', valeur: 5100 },
      { periode: '2026-11-20', valeur: 6000 },
      { periode: '2026-11-22', valeur: 6100 },
    ];
    const l = lireSerie(sp, obs)!;
    expect(l.precedente?.periode).toBe('2026-11-20');
    expect(l.ilYaUnAn).toEqual({ periode: '2025-11-21', valeur: 5100 });
    expect(lireSerie(sp, obs.slice(2))!.ilYaUnAn).toBeUndefined();
  });

  it('met en forme indices, prix et taux, et les nomme au briefing', () => {
    expect(formaterValeur(sp, 6910.39)).toBe('6 910');
    expect(formaterEcart(sp, 7175.83, 6910.39)).toBe('−3,7 %');
    expect(formaterValeur(btc, 60991.86)).toBe('60 992 $');
    expect(formaterEcart(ust, 5.04, 4.92)).toBe('−0,12 pt');
    expect(blocSeries([{ serie: sp, derniere: { periode: '2026-11-20', valeur: 6910.39 }, precedente: { periode: '2026-11-19', valeur: 7175.83 } }])).toBe(
      '- S&P 500 (États-Unis, clôture quotidienne) : 6 910, 20/11/2026 ; séance précédente 7 176',
    );
  });
});

import { COURBES, formaterPb, formaterPente, lireCourbe, SERIES_COURBES, TOUTES_LES_SERIES, valeurAuPlusTard } from '../src/index.ts';

describe('courbes des taux', () => {
  const usa = COURBES.find((c) => c.id === 'usa')!;

  it('chaque point de courbe renvoie à une série connue, sans doublon', () => {
    const ids = TOUTES_LES_SERIES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of COURBES) for (const p of c.points) expect(ids).toContain(p.serieId);
    expect(SERIES_COURBES.every((s) => s.famille === 'courbe' && s.frequence === 'quotidienne')).toBe(true);
  });

  it('prend la dernière valeur au plus tard à la date, dans les dix jours', () => {
    const obs = [{ periode: '2026-10-01', valeur: 1 }, { periode: '2026-11-20', valeur: 2 }];
    expect(valeurAuPlusTard(obs, '2026-11-24')?.valeur).toBe(2);
    expect(valeurAuPlusTard(obs, '2026-11-19')).toBeUndefined();
    expect(valeurAuPlusTard(obs, '2026-10-05')?.valeur).toBe(1);
  });

  it('cale les comparaisons sur la séance la plus récente de la courbe', () => {
    const obs = new Map([
      ['taux-2-usa', [{ periode: '2025-11-24', valeur: 4 }, { periode: '2026-11-21', valeur: 3.5 }]],
      ['taux-10-usa', [{ periode: '2025-11-24', valeur: 4.1 }, { periode: '2026-11-24', valeur: 4.4 }]],
    ]);
    const l = lireCourbe(usa, obs)!;
    const derniere = l.courbes.find((c) => c.id === 'derniere')!;
    expect(derniere.date).toBe('2026-11-24');
    expect(derniere.points.find((p) => p.mois === 24)).toMatchObject({ valeur: 3.5, periode: '2026-11-21' });
    expect(l.courbes.find((c) => c.id === 'an')!.date).toBe('2025-11-24');
    expect(l.pentes[0]!.valeurs).toMatchObject({ derniere: 90, an: 10 });
    expect(l.pentes[1]!.valeurs.derniere).toBeNull();
    expect(lireCourbe(usa, new Map())).toBeNull();
  });

  it('écrit les écarts et les pentes en points de base', () => {
    expect(formaterPb(12)).toBe('+12 pb');
    expect(formaterPb(-3)).toBe('−3 pb');
    expect(formaterPb(0)).toBe('=');
    expect(formaterPente(-35)).toBe('−35 pb');
    expect(formaterPente(0)).toBe('0 pb');
  });
});

import { lireCsvOfr, nomSource, sigleSource } from '../src/index.ts';

describe('séries de l’OFR', () => {
  it('lit la colonne demandée, saute les vides, refuse un fichier sans la colonne', () => {
    const csv = 'Date,OFR FSI,Credit\r\n2026-11-23,-1.082,-0.806\r\n2026-11-20,,0.1\r\n2026-11-19,0.5,0.2\r\n';
    expect(lireCsvOfr(csv, 'OFR FSI')).toEqual([{ periode: '2026-11-19', valeur: 0.5 }, { periode: '2026-11-23', valeur: -1.082 }]);
    expect(() => lireCsvOfr(csv, 'Volatilite')).toThrow();
  });

  it('écrit l’indice et ses écarts en points, cite l’OFR', () => {
    const s = serieParId('ofr-stress')!;
    expect(formaterValeur(s, -1.082)).toBe('-1,08 pt');
    expect(formaterEcart(s, -0.9, -1.082)).toBe('−0,18 pt');
    expect(sigleSource(s)).toBe('OFR');
    expect(nomSource(s)).toContain('Office of Financial Research');
  });
});

import { BANQUES_CENTRALES, blocBanques, formaterMouvement, idSerieBanque, lireBanque, lireCsvBri, SERIES_BANQUES, syntheseBanques } from '../src/index.ts';

describe('banques centrales (BRI)', () => {
  const fed = BANQUES_CENTRALES.find((x) => x.code === 'US')!;
  const bns = BANQUES_CENTRALES.find((x) => x.code === 'CH')!;

  it('une série par banque, codes uniques', () => {
    expect(new Set(BANQUES_CENTRALES.map((x) => x.code)).size).toBe(BANQUES_CENTRALES.length);
    expect(SERIES_BANQUES.map((s) => s.id)).toContain(idSerieBanque('XM'));
    expect(SERIES_BANQUES.every((s) => s.source === 'bri' && s.frequence === 'changements' && s.famille === 'banque')).toBe(true);
  });

  it('lit le CSV par pays, saute les vides et les NaN', () => {
    const m = lireCsvBri('FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\r\nD,US,2026-09-17,3.875\r\nD,US,2026-09-16,NaN\r\nD,US,2026-09-15,3.625\r\nD,PH,2026-11-22,\r\n');
    expect(m.get('US')).toEqual([{ periode: '2026-09-15', valeur: 3.625 }, { periode: '2026-09-17', valeur: 3.875 }]);
    expect(m.has('PH')).toBe(false);
    expect(() => lireCsvBri('a,b\n1,2')).toThrow();
  });

  it('dernier mouvement, douze mois, hausses et baisses', () => {
    const obs = [
      { periode: '1999-01-01', valeur: 4.75 },
      { periode: '2025-09-17', valeur: 4.125 },
      { periode: '2025-12-10', valeur: 3.625 },
      { periode: '2026-09-17', valeur: 3.875 },
    ];
    expect(lireBanque(fed, obs, '2026-11-26')).toMatchObject({ taux: 3.875, depuis: '2026-09-17', depuisLeDebut: false, dernierMouvement: 25, douzeMois: -25, hausses12m: 1, baisses12m: 1 });
    expect(lireBanque(bns, [{ periode: '1999-01-01', valeur: 0 }], '2026-11-26')).toMatchObject({ depuisLeDebut: true, dernierMouvement: null, douzeMois: 0 });
    expect(lireBanque(bns, [], '2026-11-26')).toBeNull();
  });

  it('synthèse du cycle et lignes du briefing', () => {
    const l = [
      lireBanque(fed, [{ periode: '2025-01-01', valeur: 3.625 }, { periode: '2026-11-10', valeur: 3.875 }], '2026-11-26')!,
      lireBanque(bns, [{ periode: '1999-01-01', valeur: 0 }], '2026-11-26')!,
    ];
    expect(syntheseBanques(l, '2026-11-26')).toEqual({ enHausse: 1, enBaisse: 0, inchangees: 1, hausses30j: 1, baisses30j: 0 });
    const bloc = blocBanques(l, '2026-11-26');
    expect(bloc).toContain('sur douze mois, 1 plus haut, 0 plus bas, 1 inchangées');
    expect(bloc).toContain('- Fed (États-Unis) : +25 pb le 2026-11-10, à 3,875 %');
    expect(formaterMouvement(-50)).toBe('−50 pb');
  });
});

describe('joursFraicheurFond', () => {
  it('étale le délai du fond : deux grands dossiers par jour, à partir de 13, puis en boucle', async () => {
    const { FRONTS, joursFraicheurFond } = await import('../src/catalogue.ts');
    const delais = FRONTS.map((f) => joursFraicheurFond(f.id));
    expect(delais.slice(0, 4)).toEqual([13, 13, 14, 14]);
    expect(delais.every((d) => d >= 13 && d <= 18)).toBe(true);
    // Rangs 12 et plus (grands dossiers ajoutés) : la boucle reprend à 13.
    const ajout = { ...FRONTS[0]!, id: 'f-ajout-test' };
    FRONTS.push(...Array.from({ length: 12 - FRONTS.length }, (_, i) => ({ ...ajout, id: `f-bourrage-${i}` })), ajout);
    try {
      expect(joursFraicheurFond('f-ajout-test')).toBe(13);
    } finally {
      FRONTS.splice(FRONTS.findIndex((f) => f.id.startsWith('f-bourrage-') || f.id === 'f-ajout-test'));
    }
  });
});

describe('synthèse de la semaine des visiteurs', () => {
  const art = (id: string, source: string) => ({ id, source, url: `https://${source.toLowerCase()}.fr/${id}`, titre: `Titre ${id}`, resume: 'Extrait', publieLe: '2026-11-12T08:00:00Z' });
  it('forme géopo, thèmes éco, dates en lettres, aucune référence ni titre, aucun conseil', () => {
    expect(dateEnLettres('2026-12-01')).toBe('1er décembre 2026');
    expect(dateEnLettres('2026-11-29')).toBe('29 novembre 2026');
    const p = promptSynthese({ semaine: { debut: '2026-11-29', fin: '2026-12-05' }, affaires: [], analyses: [art('x1', 'OFCE')] });
    expect(p.systeme).toContain('actualité économique et financière de la semaine du 29 novembre 2026 au 5 décembre 2026');
    for (const attendu of ['## Ne pas oublier', '## Bonnes nouvelles', 'Au sommaire', 'jamais de recommandation', 'objectif de cours']) expect(p.systeme).toContain(attendu);
    expect(p.systeme).not.toMatch(/géopoliti|Diploweb/i);
    expect(p.message).toContain('[a1] (OFCE');
    expect(lireReponseSynthese('# Synthèse\nAux États-Unis, la Fed [a1][a2] , puis [a3, a4].\n\n\n## Bonnes nouvelles\nBravo !')).toBe('Aux États-Unis, la Fed, puis.\n\n## Bonnes nouvelles\nBravo !');
  });
});
