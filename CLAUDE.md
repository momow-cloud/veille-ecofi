# CLAUDE.md

Règles du projet, à appliquer à chaque session.

## Reprise de session

**Quand l'utilisateur écrit « reprends » (ou « on reprend », « continue ») :**

1. Lire ce fichier, puis `HANDOFF.md` en entier (il est court exprès).
2. Repartir de la section **« Prochaine étape »** de `HANDOFF.md`, sans redemander ce qui y est
   déjà décidé. Annoncer en une ou deux phrases où on en est et ce qu'on fait.
3. Vérifier l'état réel avant d'agir : `git status`, `git log --oneline -5`, et pour un service
   annoncé « en ligne », un appel réel (`curl`).

**En fin de session, ou dès qu'une étape importante est franchie, mettre `HANDOFF.md` à jour**
(pas besoin qu'on le demande) :

- une note datée **en haut** de « Journal » : ce qui a été fait, vérifié, laissé en suspens ;
- la section « Prochaine étape » réécrite ;
- « État » et « Décisions » corrigés si quelque chose a changé ;
- garder les **trois** dernières notes ; la quatrième descend en tête de `HANDOFF-archive.md`
  (à créer au besoin). L'archive ne se lit jamais en entier : `grep -n`, puis `sed -n`.
- puis committer `HANDOFF.md` avec le reste du travail.

## Le produit

Outil de veille **économique et financière personnel** de MOH, copie adaptée de sa veille
géopolitique (dépôt privé `momow-cloud/veille-geopo`, clone local `C:\Users\ouakl\agent géopo`).
**Ne jamais toucher au dossier de la géopo ni à ses ressources en ligne** (Worker `veille-geopo`,
D1 `veille`, ses secrets, son dépôt GitHub, son connecteur MCP `veille`).

L'outil fait gagner du temps sur la veille et **challenge** l'analyse de MOH ; il ne pense pas à sa
place. Comptes : MOH (admin), membres (leurs propres dossiers, notes, pièces, favoris ; « Les
autres » = pièces publiées des autres), visiteurs (lecture : fil, briefing sans dossiers,
catalogue, calendrier, semaine, grands dossiers). Toute donnée personnelle est filtrée par
`compte_id` ; droits dans `worker/src/auth.ts` (`permis`), côté front `useDroits()`.

**Ton de tout ce que produit l'IA** (briefing, atelier, MCP) : lecteur expert en économie et en
finance. Jamais de définitions ni de rappel des bases. Le delta par rapport à ses dossiers, les
signaux faibles, les désaccords entre sources (deux sources distinctes au moins), les angles.
L'atelier éprouve son analyse, il ne la rédige pas. Les consignes sont dans `shared/src/prompts.ts`.

**Outil d'analyse, pas de conseil** : l'IA ne donne jamais de recommandation d'achat, de vente ou
d'allocation, ni d'objectif de cours. Elle analyse des mécanismes, des acteurs, des risques. Une
recommandation d'analyste peut être rapportée comme un fait, attribuée à sa source.

Pour relire un texte rédigé, la skill `humanizer` (dans `.claude/skills`) chasse les tics d'écriture
d'IA ; en français, garder les guillemets « » et le tiret d'incise quand il est correct.

**Contraintes non négociables** : 0 €, aucun service qui exige une carte bancaire ; interface en
français ; **scraping autorisé depuis le 25/11/2026** (décision de MOH : « tant que c'est
gratuit ») : le collecteur peut lire des pages web et des API publiques, pas seulement des flux
RSS ; rester poli (`robots.txt`, peu de requêtes, pas de contournement d'anti-robot ni de
connexion) ; jamais le texte intégral d'un article (titre, extrait ≤ 600 caractères, ≤ 300 si
payant, lien), scraping ou pas : rien du texte complet n'entre dans D1 ; pour lire un article en
entier, MOH passe par Firecrawl Local en MCP, hors de l'outil ; pas de cours ni de
données de marché en temps réel (les clôtures quotidiennes de FRED, demandées par MOH le 23/11,
sont la limite) ; une source n'entre dans `config/sources.yaml` qu'après un appel
réel réussi (`npm run verifier-sources`) ; aucun secret committé, aucun secret affiché.

**Clé Gemini** : une clé à part, créée par MOH sur un autre compte Google que celle de la géopo
(quota séparé). Ne jamais la demander dans le chat : MOH la pose lui-même (secret GitHub
`GEMINI_API_KEY`, secret du Worker, `worker/.dev.vars`).

**Ne déployer, ne pousser, ne créer aucune ressource en ligne** (dépôt, D1, secrets, Worker) sans
que MOH le demande.

## Stack

- Monorepo npm workspaces, **TypeScript partout**, Node ≥ 24 (exécution `.ts` native, sans build).
- `shared/` : schémas zod, taxonomie, catalogue, calendrier, prompts, client Gemini.
  `shared/src/constantes.ts`, `catalogue.ts`, `calendrier.ts` et `series.ts` sont sans zod : le
  front les importe par `@ecofi/shared/constantes`, `/catalogue`, `/calendrier`, `/series`.
- `collector/` : collecte RSS (`@rowanmanning/feed-parser`), sujets, briefing, jalons, lancés par
  GitHub Actions ; `scripts/verifier-sources.ts` pour l'appel réel des flux.
- `worker/` : Cloudflare Worker (Hono) + D1 (SQLite, FTS5) : API, auth, MCP, sert la PWA.
- `web/` : React 19, Vite 8, Tailwind 4, zustand, wouter, lucide. PWA (manifest + `public/sw.js`).
- Tests : vitest partout ; le Worker via `@cloudflare/vitest-plugin` (D1 réelle en local).
- Fins de ligne : LF (`.gitattributes`).

## Architecture du front

```
web/src/pages/       un fichier par écran
web/src/components/  ui.tsx (génériques), Coquille, FilTerminal, Terminal (barre d'état)…
web/src/services/    api.ts : TOUT l'I/O. Un écran n'appelle jamais fetch.
web/src/stores/      zustand (session, filtres, messages, thème, interface)
web/src/lib/         fonctions pures et hooks (dates, markdown, useFil…)
web/src/styles.css   jetons de design (clair / sombre) en tête de fichier ; accent bleu encre
```

Deux vues : **mobile** (une colonne, à une main) et, à partir de 1024 px, **mode terminal**
façon Bloomberg (fil en trois colonnes, barre d'état). Toute nouvelle fonction du fil doit marcher
dans les deux. **Pas de raccourcis clavier ni de palette de commandes** : tout passe par des
boutons visibles. Échap ferme une fenêtre, c'est tout.

## Commandes

```bash
npm install
npm run dev                  # construit le front puis lance wrangler dev sur :8787 (D1 locale)
npm run dev:web              # front avec rechargement sur :5173 (l'API passe par :8787)
npm run collecter -- --a-sec # essai de collecte sans rien envoyer
npm run historique-series    # tout l'historique des séries de la BCE (--a-sec : sans envoyer)
npm run verifier-sources     # appel réel de chaque flux de config/sources.yaml
npm test && npm run typecheck
npm run deployer             # construit, migre D1 distante, déploie le Worker (sur demande de MOH)
```

Secrets locaux : `worker/.dev.vars` (copie de `.dev.vars.exemple`, ignoré par git).

Piège du shell : dans un heredoc passé par l'outil Bash, les antislashs (`\s`, `\d`, `\n`) sont
parfois avalés. Pour écrire une regex ou un `\n` dans un fichier, utiliser Edit ou Write.

## Workflow

1. Lire ce fichier et `HANDOFF.md`.
2. Construire. Petites étapes, tests au fur et à mesure.
3. `npm run build -w web`, puis `npm run typecheck` et `npm test` (230 tests au 25/11/2026).
4. Vérifier le rendu dans le navigateur, mobile **et** grand écran, clair **et** sombre.
5. Mettre à jour `HANDOFF.md`, committer.

Le README (en français) est le guide de déploiement pour l'utilisateur : le tenir à jour quand
une commande, un secret ou un écran change.
