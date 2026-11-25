# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** **Écran « Chiffres » séparé du calendrier : en ligne (Worker `a1863086`).** **Cours de marché et crypto (FRED, 12 séries) : en ligne (Worker `8930eedf`), historique écrit.** Horloge du Worker en service depuis le 23/11 au soir (voir Journal). **Menu latéral sur téléphone (25/11) : en ligne** (Worker `7db2d7ff`). **Suivi des gros sujets (feuille « … ») : corrigé, en ligne** (Worker `3f4d23b5`). Reste : les dossiers.

1. **Clé Gemini : posée par MOH le 22/11** (autre compte Google que la géopo), comme secret du
   Worker et secret GitHub. Pas dans `worker/.dev.vars` : à y ajouter seulement si MOH veut le tri
   en local. Premier passage complet réussi (voir Journal).
2. **Phrase de passe admin** : choisie par MOH le 22/11 au soir (12 caractères, le minimum),
   posée dans le Worker, connexion en ligne vérifiée (200). Elle a été écrite dans le chat ;
   Claude a conseillé une phrase plus longue. Pour la changer : `npx wrangler secret put
   APP_PASSPHRASE` dans `worker/`.
3. **Connecteur MCP `veille-ecofi`** dans Claude Desktop : **rouvert par MOH, vérifié le 23/11**
   (`lire_indicateurs` répond depuis Claude Code : 10 séries, relevé du 23/11 14:00 UTC).
   **Horloge du Worker : en service.** `GITHUB_DISPATCH_TOKEN` posé par MOH le 23/11,
   variable de dépôt `HORLOGE=worker` posée le 23/11 à 22:18 UTC. **À contrôler le 24/11** : que
   le workflow Briefing parte vers 5 h 35 UTC, lancé par le Worker (`workflow_dispatch`), ce
   serait sa toute première exécution ; regarder aussi quel modèle l'a écrit (un briefing de
   `workers-ai/…` doit être refait par Gemini à la collecte suivante, voir Journal du 24/11).
4. **À juger par MOH (proposé par Claude le 22/11)** :
   - **grands dossiers : mots-clés resserrés le 22/11 (nuit), déployés le 23/11** avec les séries.
     Reste à MOH : un dixième dossier « Dette américaine et Treasuries » ? ;
   - **calendrier : fait le 22/11** (voir Journal). Seule la saison des résultats du 4e trimestre
     (14/01/2027) reste « à vérifier » : la confirmer quand JPMorgan annonce sa date (fin
     décembre). À compléter plus tard : INSEE et Eurostat au-delà de début 2027 (leurs agendas ne
     vont pas plus loin), réunion de décembre 2027 de la Fed (pas encore publiée) ;
   - **séries de la BCE : en ligne le 23/11**, chiffres relevés. Mobile : familles repliables
     (en ligne, Worker `cf70034b`). FRED : fait sans clé (`fredgraph.csv`), 12 clôtures quotidiennes (voir Journal) ; pas de CAC 40, DAX, Euro Stoxx 50 ni d'or (absents de FRED).
5. **Terminal façon Bloomberg** (23/11, nuit) : en ligne avec la deuxième passe (en-têtes de
   colonnes, agenda, bandeau du détail), Worker `ff4afa34`. **Calendrier en mode terminal : en
   ligne** (Worker `9bc6e804`). **Graphiques des séries de la BCE : en ligne**
   (Worker `d5f09880`). **Volume du fil par thème (accueil) : en ligne** (Worker `3a965815`). **Historique long des séries et choix de durée : en ligne** (Worker `95e69cba`, historique écrit le 23/11). **19 séries (taux à 10 ans, change, chômage) : en ligne** (Worker `11e274e4`, historique écrit). **Briefing en mode
   terminal : en ligne** (Worker `9f5c0968`). Écrans encore au style
   éditorial sur grand écran : semaine, dossiers, grands dossiers.
6. Ensuite, comme pour la géopo : **écrire les premiers dossiers** (état des lieux, thèse,
   indicateurs). Sans eux, le briefing sort un digest générique.

## État (22/11/2026)

- **En ligne : https://veille-ecofi.moh-geopo.workers.dev** (même compte Cloudflare que la géopo,
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `3f4d23b5` (25/11, suivi des gros sujets), cron `47 */2 * * *`
  et `35 5 * * *`. D1 `veille-ecofi` (WEUR, id `371452f1-…` dans `worker/wrangler.jsonc`),
  migration `0001_init` appliquée (29 tables) et `0002_series` (23/11). Secrets du Worker : `APP_PASSPHRASE`,
  `SESSION_SECRET`, `INGEST_TOKEN`, `MCP_TOKEN`, générés par Claude sans affichage, et
  `GEMINI_API_KEY` et `GITHUB_DISPATCH_TOKEN` posés par MOH. Variable de dépôt
  `HORLOGE=worker` (le cron de GitHub ne sert plus que de secours). Vérifié par appels
  réels le 22/11 : accueil 200,
  API sans session 401, connexion admin 200, MCP `lire_calendrier` OK.
- **Dépôt privé `momow-cloud/veille-ecofi`**, `main` poussée, CI Tests verte. Secrets GitHub :
  `VEILLE_API_URL`, `VEILLE_INGEST_TOKEN`, `GEMINI_API_KEY`.
- **Dossier local** `C:\Users\ouakl\Desktop\veille éco`, copie des fichiers suivis de
  `veille-geopo` au commit `8bec72f`, sans historique.
- Noms : paquets `@ecofi/*`, Worker et D1 `veille-ecofi`, `GITHUB_DEPOT`
  `momow-cloud/veille-ecofi`, serveur MCP `veille-ecofi`.
- `worker/.dev.vars` créé (ignoré par git) : `SESSION_SECRET`, `INGEST_TOKEN`, `MCP_TOKEN`
  générés sans affichage ; `APP_PASSPHRASE` est une phrase d'essai **locale**, à ne pas reprendre
  en production ; pas de clé Gemini.
- **Vérifié en local le 22/11** : collecte réelle vers `localhost:8787` (1 491 articles, 80
  sources, 1 échec passager), regroupement en sujets sans Gemini ; rendu contrôlé dans le
  navigateur sur grand écran (accueil, fil terminal, calendrier) et sur mobile 375 px (accueil,
  filtres, grand dossier), en clair et en sombre ; aucune erreur console.
- **221 tests verts** (shared 82, collector 45, worker 57, web 37), typecheck propre (24/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 25/11/2026 (2) — Suivi des gros sujets bloqué sur « … » (déployé)

MOH : dans le fil « Du moment », toucher le nombre de sources ouvrait une feuille vide, « … ».
**Cause** : `avecFavoris` liait jusqu'à 400 paramètres dans une requête ; D1 en ligne en refuse
plus de 100 (la D1 locale les accepte, d'où un défaut invisible en local). `/api/sujets/:id`
échouait donc pour tout sujet de 100 articles ou plus (4 en ligne le 25/11, le plus gros à 141,
vu par une requête en lecture seule sur la D1 distante), et la feuille, qui confondait erreur et
chargement, restait sur « … ». **Correction** : `paquets` (`worker/src/db/articles.ts`, 90
identifiants par requête, en `batch`) pour `avecFavoris` et `articlesParIds` ; test
`worker/test/paquets.test.ts` qui compte les paramètres de chaque requête (150 articles,
jamais plus de 100). Côté écran, `useSujet` distingue l'échec : message et « Réessayer ».
Vérifié en local après une collecte et un regroupement sans Gemini : les 60 sujets du moment
s'ouvrent avec le bon nombre d'articles ; feuille d'échec contrôlée à 375 px en forçant une
erreur. 221 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`3f4d23b5` ; accueil 200, `/api/sujets/…` sans session 401, la feuille d'échec est dans le bundle
en ligne. Pas rouvert en ligne connecté (pas de session de MOH ici) : à vérifier sur le téléphone.

### 25/11/2026 — Menu latéral sur téléphone (déployé)

MOH : « sur la version mobile, une barre latérale dépliante [...] au lieu de choisir parmi la barre
du bas ». **La barre du bas disparaît.** `MenuMobile.tsx` : un bouton flottant en bas à gauche
(au pouce), qui affiche la section en cours (« ☰ Fil ») et ouvre un panneau glissant depuis la
gauche avec **toutes** les sections du rôle, rangées en Veille, Analyse, Repères, Suivi (champ
`groupe` des onglets de `Coquille.tsx`, à la place de `mobile`). Le panneau se ferme sur un
lien, un toucher hors du panneau, la croix ou Échap ; nom du compte et déconnexion en bas. Grand
écran inchangé. Les bandeaux posés au-dessus de l'ancienne barre (mise à jour, messages, barre
du catalogue) restent au-dessus du bouton. Vérifié en local à 375 px en clair et en sombre
(ouverture, lien vers Chiffres, Échap, focus rendu au bouton) et à 1440 px ; aucune erreur
console. 219 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`7db2d7ff` ; accueil 200, `/api/briefings` sans session 401, le menu est dans le bundle en ligne
(premier push refusé par GitHub, erreur 500, passé au second essai). Pas regardé en ligne sur un téléphone.

### 24/11/2026 (00 h 30, Paris) — Briefing en mode terminal (déployé)

MOH : « pas de dossier, améliore autre chose ». Le briefing était le dernier écran très lu resté
au style éditorial sur grand écran. **`BriefingTerminal.tsx`**, plein écran à partir de 1024 px :
archive des briefings par date à gauche ; au centre le texte, section par section, sources
regroupées en fin de puce, bandeau collant (date, articles lus, sources citées, âge) ; à droite
le sommaire (points par section, clic = défilement), les échéances des sept prochains jours
(lien vers le calendrier) et les sources citées, classées par nombre de citations. Mobile : même
écran qu'avant, mais sources regroupées en fin de puce (plus de point orphelin après une
étiquette). Fonctions pures `sectionsBriefing` et `sourcesCitees` (`lib/markdown.ts`), testées.
Vérifié en local avec trois briefings d'essai (retirés ensuite) : 1440 px sombre et clair,
sommaire et archive cliqués, 375 px clair et sombre, aucune erreur console. 215 tests verts,
typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `9f5c0968` ; accueil, `/briefing`, `/chiffres` 200, `/api/briefings` sans session 401, le nouvel écran est dans le bundle en ligne. Pas regardé en ligne connecté.
- Contrôle de l'horloge : les collectes de 18 h 47, 20 h 47 et 22 h 47 UTC (23/11) sont parties
  du Worker (`workflow_dispatch`), toutes réussies. **Le briefing de 5 h 35 UTC reste à contrôler.**
- Vu dans le briefing en ligne du 23/11 (rédigé par le secours Workers AI, pas Gemini) : points
  répétés d'une section à l'autre, une source mal attribuée (inflation de l'énergie citée sous
  « Recherche – Fusions-acquisitions »), désaccords sans lien.
- **Pourquoi le secours (vu dans les journaux d'Actions)** : de 13 h 58 à 16 h 24 UTC le 23/11,
  Gemini répondait **HTTP 503 « high demand »** sur les trois modèles, second tour compris ; le
  repli a joué comme prévu. Mais `--si-absent` voyait ensuite « briefing du jour déjà fait » et ne
  le remplaçait jamais. **Corrigé (MOH : « fais-le »)** : le contexte du Worker donne aussi
  `modeleDernierBriefing` (et `…Public`) ; `decisionBriefing` (`collector/src/creneau.ts`) rend
  `ameliorer` si le briefing du jour vient de `workers-ai/…` ; `briefing.ts` retente alors Gemini
  **seul**, une passe sans pause ni secours, et remplace la version du secours s'il répond (sinon
  il la garde et le dit dans le journal ; la version des visiteurs n'est pas retentée). Un Worker
  non redéployé ne donne pas le modèle : comportement d'avant. Tests de la décision et du
  contexte ; 219 tests verts, typecheck propre. Pas d'essai réel (pas de clé Gemini en local).
  **Poussé et déployé à la demande de MOH** : Worker `db9c96e8` ; accueil et `/briefing` 200,
  `/api/ingest/contexte` sans jeton 401. La reprise ne se verra que le jour où le secours écrit
  un briefing : chercher « écrit par le secours » dans le journal des collectes suivantes.
- `worker/.dev.vars` : la phrase d'essai locale fait moins de 12 caractères, la connexion admin
  en local échoue (401). Pour regarder l'écran, un jeton de session a été fabriqué par script.

## Décisions (et pourquoi)

- **Scraping autorisé (25/11, MOH : « tant que c'est gratuit »)** : fin de la règle « RSS
  seulement ». Restent : 0 €, pas de texte intégral dans D1, pas de temps réel, appel réel avant
  d'ajouter une source, respect de `robots.txt` et pas de contournement d'anti-robot. Pistes
  ouvertes par la liste quantleak.zip/bloomberg (25/11) : courbe des taux (FRED + BCE `YC`),
  taux directeurs de la BRI, positions CFTC, Fiscal Data, indices européens et or.
- **Même architecture que la géopo** (Actions pour la collecte, Worker + D1, auth maison, MCP
  dans le Worker) : mêmes contraintes, mêmes raisons (voir le HANDOFF de la géopo, section
  Décisions). Ressources en ligne toutes distinctes.
- **Le type `Region` garde son nom** (colonne `regions` de D1, filtres, MCP) mais l'interface dit
  « Zones » : renommer la colonne n'apportait rien et touchait toute la pile.
- **Thèmes en deux familles** (`FAMILLES_THEMES`) pour l'affichage ; `THEMES` reste une liste plate
  pour la base et les filtres.
- **Classement par mots-clés, sigles sensibles à la casse** : MES, SEC, BIS… ne comptent qu'en
  majuscules ; Fed, BoJ, BoE qu'avec leur majuscule (« fed » anglais, « mes » possessif).
- **Calendrier statique** (`shared/src/calendrier.ts`) : aucune source ne le publie en RSS et on
  ne scrape pas ; marqué « à vérifier » jusqu'au contrôle. Les échéances des 7 jours entrent dans
  le prompt du briefing, sans section dédiée.
- **Carte retirée sans remplaçant géographique** : la géographie d'un dossier éco-fi n'apporte pas
  ce qu'elle apportait en géopo ; le calendrier prend sa place dans la navigation.
- **Fiches risque pays retirées** (Bpifrance) : propres à la géopo.
- **Sources sans flux direct suivies par Google News** (`site:`) quand c'est utile ; une
  recherche qui ne rend que des mentions (OFCE) ou des titres vides (CEPII) est écartée.
- **Une seule migration initiale** : nouvelle base, l'historique des migrations de la géopo
  n'avait pas de raison d'être rejoué ; la suite part de `0002_….sql`.
- **Accent bleu encre et icône courbe-barres** : distinguer les deux PWA sur le téléphone.
- **Recherches Google News thématiques (`gn-*`) citées sous le nom de la recherche**, comme la
  géopo : l'éditeur n'est pas gardé (choix de MOH, 22/11).
- **Séries de la BCE, seule exception au RSS** (portail public sans clé, API statistique, pas de cours) : données mensuelles officielles, repère pour le briefing ; dans la collecte des articles, pour ne pas ajouter de workflow. Une panne du portail ne bloque pas la collecte.
- **Clôtures de marché par FRED** (23/11, demande de MOH) : CSV public sans clé ni compte, clôtures quotidiennes, jamais de temps réel ; relevées à chaque collecte. Stooq écarté (vérification anti-robot), CoinGecko inutile (FRED a BTC et ETH via Coinbase).
- **Horloges décalées de 30 min** : ne pas lancer les deux collectes à la même minute.

## Faits vérifiés (22/11/2026)

- **Sources** : les 80 de `config/sources.yaml` répondaient au 22/11 (79 avec des articles de
  moins de 7 jours ; le blog de la BCE en a un du 12/11). Flux directs écartés : Banque de France
  (403), FMI (404), OCDE (403), Banque mondiale (illisible), Les Échos (503/403), L'Agefi (404),
  Bruegel (figé depuis août 2026), WSJ (figés en janvier 2025), OFCE (404), CEPII (404), CAE
  (illisible), Comité de Bâle (404), Euronext (pas de flux), BLS (403), Zonebourse (403),
  Euractiv (403).
- **INSEE** : `insee.fr/fr/flux/1` = tous les flux nationaux, `flux/2` = publications nationales,
  `flux/3` = publications conjoncturelles ; `flux/5` figé en 2023.
- **Fed** : flux `press_monetary.xml` confirme la réunion du FOMC des 27-28 octobre 2026.
- **Gemini, Cloudflare** : mêmes paliers gratuits que ceux notés dans le HANDOFF de la géopo
  (14/11/2026) ; pas revérifiés ici.
