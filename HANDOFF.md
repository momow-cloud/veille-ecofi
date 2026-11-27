# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** **Écran « Chiffres » séparé du calendrier : en ligne (Worker `a1863086`).** **Cours de marché et crypto (FRED, 12 séries) : en ligne (Worker `8930eedf`), historique écrit.** Horloge du Worker en service depuis le 23/11 au soir (voir Journal). **Menu latéral sur téléphone (25/11) : en ligne** (Worker `7db2d7ff`). **Suivi des gros sujets (feuille « … ») : corrigé, en ligne** (Worker `3f4d23b5`). **Courbe des taux (25/11, soir) : en ligne** (Worker `5878dc1e`, voir Journal) ; historique écrit le 25/11 (courbes complètes en ligne). **Stress et financement (OFR, SOFR, IORB) : en ligne** (Worker `d70ecae4`, voir Journal) ; historique **pas lancé** (MOH, 25/11) : la collecte apporte les 25 dernières séances, les trois ans viendront avec le relevé historique du dimanche. **Banques centrales (BRI, 38 taux directeurs) : en ligne le 26/11** (Worker `fb0f189c`, voir Journal) ; historique lancé à la main le 26/11 (demande de MOH) : les 38 banques en ligne depuis 1999. **Panneau « Mouvements » et « Ce que le fil en dit » : en ligne le 26/11** (Worker `cc30f432`, voir Journal). **Positionnement CFTC (21 marchés) : en ligne le 26/11** (Worker `1ff4dd3c`, historique écrit, voir Journal). **Écran « Communiqués » (BCE, Fed) : en ligne le 27/11** (Worker `856c5ea7`). Reste : les dossiers.

0. **Les 61 liens quantleak passés au crible le 25/11 : `docs/alternatives-bloomberg.md`**
   (sources vérifiées par appel réel, écartées, idées d'interface, ordre proposé : stress OFR +
   SOFR **(fait le 25/11)**, banques centrales BRI **(fait le 26/11)**, panneau « Mouvements » **(fait le 26/11)**, CFTC **(fait le 26/11)**, CAC/DAX (Boursorama **écarté le 26/11** par ses CGU ; remplacé par les indices mensuels de l’OCDE, **déployés le 26/11 (Worker `031274b5`), correctif du quota déployé (Worker `cf3431cf`) ; historique pas encore écrit : relancer après minuit UTC, voir Journal du 27/11**), comparaison de communiqués de
   banque centrale (point 6, **fait le 27/11 : écran « Communiqués », en ligne (Worker `856c5ea7`), explication en haut de l’écran le 27/11 (Worker `1d0766d1`)** ; à contrôler connecté (MOH) : première lecture BCE en 10 à 15 s, voir Journal). Reste du rapport (sources CLI de l’OCDE, IPCH par pays, dette fédérale ; idées carte thermique, sélecteur de période, citations de l’atelier) : à choisir avec MOH. SEC (contact dans l'en-tête) et BEA (clé)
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
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `cf3431cf` (26/11, 23 h 04 UTC, séries : n’écrire que ce qui change), cron `47 */2 * * *`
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
  générés sans affichage ; `APP_PASSPHRASE` est une phrase d'essai **locale** (24 caractères depuis le 26/11), à ne pas reprendre
  en production ; pas de clé Gemini.
- **Vérifié en local le 22/11** : collecte réelle vers `localhost:8787` (1 491 articles, 80
  sources, 1 échec passager), regroupement en sujets sans Gemini ; rendu contrôlé dans le
  navigateur sur grand écran (accueil, fil terminal, calendrier) et sur mobile 375 px (accueil,
  filtres, grand dossier), en clair et en sombre ; aucune erreur console.
- **255 tests verts** (shared 105, collector 51, worker 62, web 37), typecheck propre (26/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 27/11/2026 (2) — Écran « Communiqués » : ce qui a changé d’un communiqué au suivant (déployé)

Point 6 du rapport quantleak, demandé par MOH. Nouvel écran **Communiqués** (onglet après
Chiffres) : BCE ou Fed, deux communiqués de politique monétaire au choix (par défaut les deux
derniers), le texte du plus récent avec les **retraits barrés** et les **ajouts soulignés**,
un bilan (paragraphes modifiés, ajoutés, retirés ; mots), « Changements seuls », liens vers
les deux originaux. BCE : anglais par défaut (la version qui fait foi), français au choix ; la
Fed ne publie qu’en anglais.

- **Sources vérifiées par appel réel le 27/11.** Fed : liens « Statement » de
  `fomccalendars.htm` (47 communiqués depuis 2021), page `monetaryAAAAMMJJa.htm` ; pas de
  `robots.txt` (404). BCE : `press/govcdec/mopo/AAAA/html/index_include.en.html` (liens
  `ecb.mpAAMMJJ~hash`), page en 24 langues ; `robots.txt` permet ces chemins, **Crawl-delay 5**.
- **Rien dans D1.** Le Worker lit les pages à la demande (`worker/src/communiques.ts`), les
  garde en mémoire (liste 6 h, textes une semaine) et pose `cache-control: private` (liste 1 h,
  textes 7 jours) ; le middleware de `index.ts` ne remet plus `no-store` sur une réponse qui a
  déjà un cache privé. `caches.default` ne marche pas sur workers.dev (doc Cloudflare), d’où la
  mémoire. Appels au même site en file, **5 s d’écart pour la BCE**, 1 s pour la Fed : une
  première lecture BCE prend 10 à 15 s (l’écran le dit).
- **Comparaison dans le navigateur** (`shared/src/communiques.ts`) : paragraphes identiques
  alignés, les autres appariés par ressemblance (seuil 0,4), puis mot à mot ; deux changements
  séparés par un ou deux mots communs sont fondus en un bloc (sinon un paragraphe réécrit est
  illisible).
- Vérifié dans le navigateur (instance locale sur 8789 avec une phrase de passe de test, pas
  celle de MOH) : BCE anglais et français, Fed, grand écran sombre, téléphone 375 px clair ;
  console propre. Exemple Fed 16/09 → 28/10 : « raise … by 1/4 percentage point to » devient
  « maintain … at », vote 12–0 devenu 10–2. Écran au style éditorial (pas de mode terminal
  propre). Visiteurs : lecture permise. Pas d’outil MCP pour l’instant.
- 268 tests verts (13 nouveaux), typecheck propre, build OK. **Poussé et déployé le 27/11 à la demande de MOH (Worker `856c5ea7`).** Vérifié en ligne sans session : page 200, écran présent dans le front, API 401 (session requise) ; pas testé connecté en ligne (phrase de passe de MOH).

### 27/11/2026 — Quota d'écriture de D1 épuisé ; séries : n'écrire que ce qui change (local)

**Incident.** Après le déploiement des actions européennes (Worker `031274b5`, poussé à la
demande de MOH), le workflow Historique des séries a échoué (500 du Worker à l'envoi), deux fois.
`wrangler tail` (lecture seule) a donné la cause : « Your account has exceeded D1's free tier
daily row write limit » (100 000 lignes par jour, **pour tout le compte Cloudflare**). Les deux
relevés historiques du 26/11 (banques centrales le matin, ~38 000 observations ; CFTC à 14 h 06,
~48 600), qui **réécrivaient toutes les observations**, plus les collectes, l'ont épuisé.
Conséquence : **les collectes de l'éco-fi échouent depuis 14 h 47 UTC et celles de la géopo depuis
16 h 17 UTC** (même compte ; vu en lecture seule, rien touché côté géopo). Le quota revient à
minuit UTC ; rien n'est perdu en base, les articles encore dans les flux seront repris.

**Correctif (poussé, Tests verts, déployé le 26/11 à 23 h 04 UTC : Worker `cf3431cf`).** `enregistrerSeries` : l'upsert ne réécrit plus une
observation inchangée (`WHERE series_observations.valeur IS NOT excluded.valeur`) ; mesuré en
local : un envoi identique écrit 0 ligne (contre 2 lignes par observation avant : la ligne et
l'index de clé primaire). L'heure du relevé (« Relevé le ») passe par une seule ligne de `meta`
(`series:releve`) ; `ecritures` rend les lignes réellement écrites. `historique.ts` : un envoi en
échec est refait une fois après 5 s, puis nommé, et les autres séries partent quand même. Test
ajouté (worker). 255 tests verts, typecheck propre. Après déploiement, un relevé historique
n'écrira plus que les observations nouvelles (les ~3 000 mois de l'OCDE) ou révisées.

**À faire dès minuit UTC (quota revenu)** : vérifier que la collecte de 0 h 47 UTC passe (et celle de la géopo), puis relancer le workflow Historique des séries (sur demande de MOH) pour écrire l’historique de l’OCDE.

### 26/11/2026 (4) — Actions européennes, indices mensuels de l’OCDE (déployé, historique bloqué)

Après l'écart de Boursorama (CGU), MOH a choisi les indices mensuels de l'OCDE. API SDMX sans clé
(`OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/{pays}.M.SHARE.IX.....?format=csv`), pas de `robots.txt`
(404), conditions de l'OCDE : réutilisation et rediffusion permises en citant la source ; l'OCDE peut
couper une IP qui charge trop l'API. Cinq séries (`source: 'ocde'`, mensuelles, base 2015 = 100,
famille « Actions européennes (OCDE, mensuel) », dans la liste des chiffres) : France, Allemagne,
zone euro (EA20), Italie, Royaume-Uni ; CSV lu comme celui de la BCE. Elles tournent par moitié
comme la BCE (`seriesDuPassage`). Mots-clés des mouvements (CAC 40, DAX, Euro Stoxx…) ; fenêtre des
articles : le mois même. **Piège trouvé** : le `fetch` de Node envoie `Accept-Language: *`, que
l'OCDE refuse par une **erreur 500** (curl passait) ; le collecteur envoie désormais
`accept-language: fr` (testé). Les essais ont aussi déclenché un **429** de l'OCDE : rester poli.
Historique chargé en local par le collecteur corrigé : 600 mois chacune depuis 1976 (zone euro 479,
depuis 1986), dernier point oct. 2026. Vérifié par le MCP local : les cinq séries sortent de
`lire_indicateurs` (dernier, précédent, un an), et sont classées parmi les 38 mouvements (Italie
−3,6 %, −1,3 σ, la plus forte). La session locale avait expiré, et la phrase d'essai de
`worker/.dev.vars` ne faisait qu'un caractère : le Worker en exige 12 (`LONGUEUR_MIN_PHRASE`),
la connexion admin locale était donc impossible. **Remplacée le 26/11** (MOH avait levé les
permissions) par une phrase d'essai locale de 24 caractères, seule ligne modifiée du fichier.
Écran vérifié ensuite : 1440 px sombre (famille sous les indices, France et Allemagne superposées,
source OCDE sous le graphique), 375 px clair (famille repliée, « 5 séries ») et sombre (graphique
de l'Italie sur 5 ans) ; sous-titre des Chiffres complété ; seule erreur console : le 401 d'avant
la connexion. 254 tests verts, typecheck propre. **Ni poussé ni déployé.**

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
- **Quota d’écriture de D1 partagé par tout le compte** (27/11) : 100 000 lignes par jour pour la géopo et l’éco-fi ensemble. Ne jamais réécrire des données inchangées (les séries ne le font plus) ; ne pas enchaîner les relevés historiques dans la journée.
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
