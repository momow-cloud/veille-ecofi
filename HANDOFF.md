# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** **Écran « Chiffres » séparé du calendrier : en ligne (Worker `a1863086`).** **Cours de marché et crypto (FRED, 12 séries) : en ligne (Worker `8930eedf`), historique écrit.** Horloge du Worker en service depuis le 23/11 au soir (voir Journal). **Menu latéral sur téléphone (25/11) : en ligne** (Worker `7db2d7ff`). **Suivi des gros sujets (feuille « … ») : corrigé, en ligne** (Worker `3f4d23b5`). **Courbe des taux (25/11, soir) : en ligne** (Worker `5878dc1e`, voir Journal) ; historique écrit le 25/11 (courbes complètes en ligne). **Stress et financement (OFR, SOFR, IORB) : en ligne** (Worker `d70ecae4`, voir Journal) ; historique **pas lancé** (MOH, 25/11) : la collecte apporte les 25 dernières séances, les trois ans viendront avec le relevé historique du dimanche. **Banques centrales (BRI, 38 taux directeurs) : en ligne le 26/11** (Worker `fb0f189c`, voir Journal) ; historique lancé à la main le 26/11 (demande de MOH) : les 38 banques en ligne depuis 1999. **Panneau « Mouvements » et « Ce que le fil en dit » : en ligne le 26/11** (Worker `cc30f432`, voir Journal). **Positionnement CFTC (21 marchés) : en ligne le 26/11** (Worker `1ff4dd3c`, historique écrit, voir Journal). Reste : les dossiers.

0. **Les 61 liens quantleak passés au crible le 25/11 : `docs/alternatives-bloomberg.md`**
   (sources vérifiées par appel réel, écartées, idées d'interface, ordre proposé : stress OFR +
   SOFR **(fait le 25/11)**, banques centrales BRI **(fait le 26/11)**, panneau « Mouvements » **(fait le 26/11)**, CFTC **(fait le 26/11)**, CAC/DAX (Boursorama **écarté le 26/11** par ses CGU ; reste les indices mensuels de l’OCDE, à choisir avec MOH ; détail dans le rapport, point 5 de l’ordre), comparaison de communiqués de
   banque centrale (point 6, pas commencé). Suite à choisir avec MOH. SEC (contact dans l'en-tête) et BEA (clé)
   attendent sa décision.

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
   `workers-ai/…` doit être refait par Gemini à la collecte suivante, voir la note du 24/11
   (00 h 30) dans `HANDOFF-archive.md`).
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
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `1ff4dd3c` (26/11, positionnement CFTC), cron `47 */2 * * *`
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
- **253 tests verts** (shared 105, collector 50, worker 61, web 37), typecheck propre (26/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 26/11/2026 (3) — Panneau « Positionnement » (CFTC) (déployé)

MOH : « continue avec la CFTC ». API publique Socrata de la CFTC (`publicreporting.cftc.gov`, jeu
`6dca-aqww`, rapport Legacy, futures seuls), sans clé ; `robots.txt` permet `/resource/` (délai
d'une seconde : un seul appel par passage). **21 codes de contrat vérifiés par appel réel** (rapport
du 17/11) : six devises, Treasuries 2, 10, 30 ans, E-mini S&P 500, Nasdaq, Dow, VIX, WTI, Brent
(NYMEX), gaz, or, argent, cuivre, bitcoin, ether. `shared/src/cftc.ts` : `MARCHES_CFTC`,
`SERIES_CFTC` (source `cftc`, nouvelle fréquence `hebdomadaire`, famille `cftc`, hors liste des
chiffres, dans `TOUTES_LES_SERIES`), `urlCftc` (tous les marchés d'un appel), `lireJsonCftc`
(position nette des non-commerciaux = achats − ventes), `lirePosition` (variation sur la semaine,
indice 0–100 sur 156 semaines, au moins 52), `estExtreme` (≤ 10 ou ≥ 90), `blocPositions`
(briefing). `series.ts` : `nomSource`, `sigleSource`, `libellePrecedente` passent par des tables.
Collecte : `releverCftc` (huit semaines ; dix ans en historique : 1,7 Mo, 1,3 s) ; **les séries
partent par lots de 40** (`main.ts`) : avec la CFTC, un passage dépassait la limite de 60 séries
par envoi du Worker. Worker : `lirePositions`, route `/api/positions` (visiteurs compris), bloc dans
le contexte du briefing et consigne (signal faible seulement si un article touche le marché, « position
encombrée », pas de prédiction), `positions` dans `lire_indicateurs`. Écran : onglet
« Positionnement » (dernier) en mode terminal, avec jauge 0–100 ; section sur téléphone sous les
banques centrales ; filtre Tous / Extrêmes. Données réelles (historique chargé en local) : cinq
extrêmes au 17/11, euro (4), dollar australien (0), gaz (3), WTI (9), franc suisse (90). Vérifié :
1440 px sombre, 375 px clair et sombre ; aucune erreur console après démarrage du serveur.
253 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `1ff4dd3c` (le push a d’abord échoué : DNS de github.com en panne passagère) ; accueil et `/chiffres` 200, `/api/positions` sans session 401, le panneau est dans le bundle en ligne. Workflow Historique des séries lancé ensuite : 112 séries, 48 648 observations, aucun échec (CFTC : 522 semaines depuis 2016, bitcoin depuis 2018, ether depuis 2021) ; `lire_indicateurs` en ligne rend les 21 marchés et les cinq mêmes extrêmes qu’en local. Pas regardé en ligne connecté.

### 26/11/2026 (2) — Panneau « Mouvements » et « Ce que le fil en dit » (déployé)

Troisième piste du rapport, reprise sur « continue ». `shared/src/mouvements.ts` : `lireMouvement`
(dernière variation rapportée à l'écart-type des 250 séances ou des 60 mois précédents ; rendement
logarithmique pour un prix ou un indice, écart en points pour un taux ; séries « changements »
exclues), `classerMouvements` (par |score| ; écarte une série quotidienne en retard de plus de
7 jours), `horsNorme` (≥ 2 σ **sur le score arrondi**, tel qu'il s'affiche), `blocMouvements`
(briefing), `MOTS_SERIES` (mots-clés FTS par série, resserrés après essai : « yuan » seul ramenait le
chiffre d'affaires de Xiaomi), `fenetreArticles` (séance : la veille → trois jours après ; moyenne
mensuelle de marché : le mois même ; statistique : du 25 à la fin du mois suivant). Worker : filtre
`jusque` dans `listerArticles`, route `/api/mouvements/:id/articles?periode=` (visiteurs compris),
bloc « Mouvements hors norme » dans `/api/ingest/contexte` et consigne du briefing (rapporter la
cause **attribuée** ; une seule puce sans explication si aucun article n'en parle), `mouvements` dans
`lire_indicateurs`. Écran : onglet « Mouvements » (deuxième, après Graphique) en mode terminal ;
première section des Chiffres sur téléphone (6 lignes, puis « Toutes les séries ») ; `/api/series`
chargé une seule fois (Indicateurs reçoit le chargement). Vérifié en local avec les vraies données :
1440 px sombre et clair, 375 px clair et sombre ; l'indice de stress (−2,5 σ) et l'euro-yuan
(−2,1 σ) sont hors norme ; articles trouvés pour le stress, état vide honnête sinon ; aucune erreur
console. 245 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `cc30f432` ; accueil et `/chiffres` 200, `/api/mouvements/…/articles` sans session 401, le panneau est dans le bundle en ligne ; `lire_indicateurs` (MCP, en ligne) rend les 33 mouvements, mêmes deux hors norme qu’en local. Pas regardé en ligne connecté.

### 26/11/2026 — Panneau « Banques centrales » (déployé)

Reprise après une coupure (plus de jetons Claude chez MOH). Vérifié avant : collectes réussies,
les trois séries de stress relevées en ligne, briefing du 26/11 écrit par Gemini 3.8 après des
503 passagers (pas le secours). Puis, deuxième piste du rapport : **taux directeurs de 38 banques
centrales** d'après la BRI (jeu WS_CBPOL, sans clé). `shared/src/banques.ts` : la liste (codes
de la BRI, noms, avancées / émergentes), `urlBri` (tous les pays d'un appel, `detail=dataonly`),
`lireCsvBri` (saute les `NaN`), `lireBanque` (taux, date et ampleur du dernier mouvement,
variation et nombre de mouvements sur douze mois), `syntheseBanques`, `blocBanques` (briefing).
Ce sont des séries `source: 'bri'`, `frequence: 'changements'`, famille `banque`, dans
`TOUTES_LES_SERIES` mais hors de la liste des chiffres. Collecte (`releverBri`) : **un seul
appel** pour toutes (400 jours en relevé courant, 268 Ko ; depuis 1999 en historique, 7 Mo,
2 s) ; en relevé courant la valeur du bord de fenêtre n'est pas envoyée (ce n'est pas un
mouvement) et une banque immobile n'envoie rien (`main.ts`, `historique.ts` filtrent les
listes vides). Route `/api/banques-centrales` (visiteurs compris), `lire_indicateurs` (MCP),
contexte du briefing. Écran : onglet « Banques centrales » à droite des Chiffres en mode
terminal ; section sur téléphone (8 mouvements les plus récents, puis « Toutes les banques »).
Synthèse avec les vraies données : sur douze mois, 17 plus haut, 11 plus bas, 10 inchangées ;
sur trente jours, 8 hausses et 1 baisse (Banxico). Vérifié en local (38/38 banques, 4 330
changements) : 1440 px sombre, 375 px clair et sombre (noms sur deux lignes, date courte) ;
aucune erreur console. 237 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `fb0f189c` ; accueil et `/chiffres` 200, `/api/banques-centrales` sans session 401, le panneau est dans le bundle en ligne ; workflow Historique des séries lancé ensuite (MOH) : 91 séries, 37 986 observations, aucun échec ; `lire_indicateurs` en ligne rend les 38 banques et la même synthèse (17 / 11 / 10 ; 8 hausses, 1 baisse sur 30 jours). Pas regardé en ligne connecté.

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
- **CAC 40, DAX, or : pas de clôtures quotidiennes** (26/11). Boursorama (CGU : récupération automatique et rediffusion interdites), Euronext (usage personnel, licence) et la Banque de France (série arrêtée en 2024) écartés. `robots.txt` qui permet une page ne vaut pas autorisation : on lit les conditions.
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
