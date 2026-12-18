# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**Report de la géopo du 05/12 : en ligne** (Worker `a6b8e18b`, voir Journal, 05/12 (2)). Reste :

- **Contrôler à la collecte suivante** : la ligne « Fond de … écrit » dans le journal du job (étape `npm run jalons`), et le briefing du 06/12 (plafond de 1 000 articles, taille du prompt, « Désaccords »).
- **Mail** : attendre le premier mail réel de la géopo par smtp.gmail.com (pas encore vu au 05/12) ; puis MOH crée le **second Gmail « Veille éco »** (décision du 05/12), son mot de passe d’application, et pose `GMAIL_ADRESSE` et `GMAIL_MOT_DE_PASSE` depuis `worker/` (README §3.7). Sans eux, le bloc « Par mail » reste caché.
- **À juger par MOH** : doublons de sources en fin de puce dans le briefing (`sourcesEnFin`, « Reuters Reuters »), la compaction de la géopo n’y joue pas ; et lancer une fois le workflow **Chronologies** pour écrire tous les « fond » d’un coup, ou laisser la collecte les faire un par un.

**Allègement D1 du 05/12 : en ligne** (Worker `81e1542b`), voir Journal. **En ligne depuis le 22/11 (accord de MOH).** **Écran « Chiffres » séparé du calendrier : en ligne (Worker `a1863086`).** **Cours de marché et crypto (FRED, 12 séries) : en ligne (Worker `8930eedf`), historique écrit.** Horloge du Worker en service depuis le 23/11 au soir (voir Journal). **Menu latéral sur téléphone (25/11) : en ligne** (Worker `7db2d7ff`). **Suivi des gros sujets (feuille « … ») : corrigé, en ligne** (Worker `3f4d23b5`). **Courbe des taux (25/11, soir) : en ligne** (Worker `5878dc1e`, voir Journal) ; historique écrit le 25/11 (courbes complètes en ligne). **Stress et financement (OFR, SOFR, IORB) : en ligne** (Worker `d70ecae4`, voir Journal) ; historique **pas lancé** (MOH, 25/11) : la collecte apporte les 25 dernières séances, les trois ans viendront avec le relevé historique du dimanche. **Banques centrales (BRI, 38 taux directeurs) : en ligne le 26/11** (Worker `fb0f189c`, voir Journal) ; historique lancé à la main le 26/11 (demande de MOH) : les 38 banques en ligne depuis 1999. **Panneau « Mouvements » et « Ce que le fil en dit » : en ligne le 26/11** (Worker `cc30f432`, voir Journal). **Positionnement CFTC (21 marchés) : en ligne le 26/11** (Worker `1ff4dd3c`, historique écrit, voir Journal). **Sélecteur de période de la barre d’état : en ligne le 27/11** (Worker `3c756a34`). **Carte thermique (Chiffres) : en ligne le 27/11** (Worker `44f4b927`). **Écran « Communiqués » (BCE, Fed) : en ligne le 27/11** (Worker `856c5ea7`). Reste : les dossiers.

0. **Les 61 liens quantleak passés au crible le 25/11 : `docs/alternatives-bloomberg.md`**
   (sources vérifiées par appel réel, écartées, idées d'interface, ordre proposé : stress OFR +
   SOFR **(fait le 25/11)**, banques centrales BRI **(fait le 26/11)**, panneau « Mouvements » **(fait le 26/11)**, CFTC **(fait le 26/11)**, CAC/DAX (Boursorama **écarté le 26/11** par ses CGU ; remplacé par les indices mensuels de l’OCDE, **déployés le 26/11 (Worker `031274b5`), correctif du quota déployé (Worker `cf3431cf`) ; historique pas encore écrit : relancer après minuit UTC, voir Journal du 27/11**), comparaison de communiqués de
   banque centrale (point 6, **fait le 27/11 : écran « Communiqués », en ligne (Worker `856c5ea7`), explication en haut de l’écran le 27/11 (Worker `1d0766d1`)** ; à contrôler connecté (MOH) : première lecture BCE en 10 à 15 s, voir Journal). Reste du rapport (sources CLI de l’OCDE, IPCH par pays, dette fédérale ; idée citations de l’atelier) : à choisir avec MOH. SEC (contact dans l'en-tête) et BEA (clé)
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
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `a6b8e18b` (05/12 au soir, report de la géopo), cron `47 */2 * * *`
  et `35 5 * * *`. D1 `veille-ecofi` (WEUR, id `371452f1-…` dans `worker/wrangler.jsonc`),
  migration `0001_init` appliquée (29 tables), `0002_series` (23/11) et `0003_abonnements` (05/12). Secrets du Worker : `APP_PASSPHRASE`,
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
- **287 tests verts** (shared 130, collector 51, worker 66, web 40), typecheck propre (05/12).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 18/12/2026 — Dépôt passé en public, délai de la collecte à 20 min

Quota GitHub Actions du compte momow-cloud (2 000 min, partagé avec la géopo) épuisé le 18/12 : collectes en échec
depuis 4 h. Les deux dépôts sont passés en public (minutes illimitées ; historique vérifié sans secret). Collecte de
rattrapage passée, briefing rattrapé, mais « jalons » coupé par `timeout-minutes: 10` : porté à 20 comme en géopo.

### 05/12/2026 (2) — Report des 14 commits de la géopo (déployé, Worker `a6b8e18b`)

Suivi de `C:\Users\ouakl\agent géopo\A-REPORTER-VEILLE-ECO.md` (à relire pour le détail), dans l'ordre
1 → 2 → 3 → 7 → 4 → 6 → 5, un commit par point :

- **1. Recherche** (`9ea6aae`) : « exact » au lieu de « expression » dans l'aide du champ.
- **2. Briefing** (`9d1a88e`) : `filtrerDesaccords` (une puce de « Désaccords » sans deux sources
  distinctes saute) ; prompt (fidélité aux termes avec exemples éco, une puce par désaccord, santé et
  vie privée des personnalités hors champ sauf décision ou succession) ; délai de 180 s par appel
  Gemini (`delaiMs`). **Plafond 350 → 1 000** articles (et non 800 comme en géopo) : mesuré le 05/12,
  2 108 articles sur 24 h à ~165 caractères chacun, soit ~165 000 caractères pour 1 000, loin des
  400 000 du secours ; le Worker en renvoie 1 000.
- **3. Citations compactées** (`2dab108`) : en place, mais l'éco affiche briefing (téléphone et
  terminal) et grands dossiers en `sourcesEnFin` : la compaction n'y joue pas (doublons visibles en
  fin de puce, « Reuters Reuters »). Elle sert la semaine, l'atelier, les précédents.
- **7. Plus de Gemini ni d'IA à l'écran** (`e48ed64`) : `messageRedaction(e)` dans le Worker ;
  `web/dist` contrôlé, zéro occurrence. Aucun écran de l'éco ne lit « quota » dans les erreurs.
- **4. « Le fond » d'office** (`b149915`) : `POST /api/ingest/fond`, étape 4 de `npm run jalons`,
  12 appels dans le workflow Chronologies ; délais 13 à 17 jours (9 grands dossiers).
- **6. Briefing par mail** (`c28cd25`) : état final de la géopo, migration **`0003_abonnements`**
  (appliquée en local seulement), `worker-mailer` 1.3.1, bloc « Par mail » en bas du briefing
  (téléphone **et** terminal), « vers 6 h 45 », README §3.7.
- **5. Synthèse des visiteurs** (`c4c2e23`) : `promptSynthese` éco, `HEBDO_PUBLIC = 'synthese'`.

Vérifié : typecheck propre, **287 tests verts** (shared 130, collector 51, worker 66, web 40) ;
rendu dans le navigateur (instance locale 8787) : briefing téléphone sombre et terminal clair (pied
sans modèle, bloc « Par mail » avec de faux secrets Gmail locaux, retirés ensuite), semaine d'un
visiteur téléphone sombre et terminal clair. Données d'essai locales supprimées. Aucun mail réel envoyé.

**Déployé le 05/12 au soir sur accord de MOH** (« Oui, déploie ») : Worker `a6b8e18b`, migration
`0003_abonnements` appliquée à la D1 distante (tables et index présents), `main` poussée (`57ee9a6`).
Vérifié en ligne sans session : accueil 200, `/api/abonnement` 401, lien de confirmation inconnu 404,
`/api/ingest/fond` sans jeton 401 ; le front en ligne contient « Par mail », `cites-plus`, « Écrire la
synthèse », et aucune mention de Gemini ni de l’IA. Pas testé connecté en ligne.

### 05/12/2026 (1) — Quota D1 du compte : purge des séries ciblée (déployé, Worker `81e1542b`)

Alertes Cloudflare à 76 % (01/12) puis 77 % (03/12) des 5 M lignes lues par jour, quota **commun** aux
deux veilles. Diagnostic depuis la veille géopo (`npx wrangler d1 info <base>`, puis `npx wrangler d1
insights <base> --sort-by reads`) : `veille-ecofi` lisait 2,75 M lignes sur 24 h, `veille` 0,3 M. Coupable
principal : la purge `DELETE FROM series_observations … NOT IN (…)` de `worker/src/db/series.ts`, lancée pour
chaque série à chaque relevé (~900 lignes, 3,3 M en 3 jours). Elle ne tourne plus que pour les séries qui ont
reçu du nouveau, et rogne par `periode < (… OFFSET observationsMax - 1)` sur la clé primaire. Repris de la
veille géopo (correctifs du 02/12) : titres des sujets du regroupement cherchés par identifiants
(`json_each`, ~25 000 lignes par appel avant) ; vue « du moment » en cache dans `meta` (clé
`moment:<sha1 des filtres>`, 10 min, vidé par la collecte et par l'enregistrement des sujets) avec
`+a.sujet_id` ; purge des sujets orphelins seulement si des articles sont purgés ou à 3 h UTC. Typecheck et
tests (276) verts. Déployé sur accord de MOH (« Oui, déploie et pousse »). Le lendemain, vérifier
`npx wrangler d1 info veille-ecofi` (rows_read_24h, 2,75 M avant).


### 27/11/2026 (4) — Sélecteur de période dans la barre d'état (déployé)

Idée 6 du rapport quantleak, demandée par MOH. Dans la barre d'état du terminal, avant les
chiffres : quatre boutons **1J 1S 1M 1A** ; les écarts des chiffres suivent la période choisie,
mémorisée sur l'appareil (`periodeBarre` dans `useMiseEnPage`, clé `veille.mise-en-page`).
Même lecture que la carte thermique (`ecartSurPeriode`, `shared/src/carte.ts`, 3 tests) ;
quand la période ne s'applique pas, l'écart le plus proche : série mensuelle sur 1J ou 1S →
écart avec le mois précédent ; taux directeur → dernière décision, ou niveau un an plus tôt sur
1A. La bulle de chaque chiffre dit toujours ce qui est comparé (« +7,4 % sur un an, depuis 6 705
le 24/11/2025 »). Pas de raccourci clavier : des boutons. Téléphone : pas de barre d'état, rien
ne change.

- Vérifié dans le navigateur (instance de test sur 8789, base locale) à 1440 px : 1J puis 1A,
  écarts et bulles corrects, choix gardé dans le stockage local.
- 276 tests verts, typecheck propre, build OK. **Poussé et déployé le 27/11 à la demande de MOH (Worker `3c756a34`)** ; vérifié en ligne sans session : page 200, sélecteur présent dans le front ; pas testé connecté en ligne.


## Décisions (et pourquoi)

- **Briefing par mail depuis un second Gmail « Veille éco »** (MOH, 05/12) : expéditeur et limites d’envoi séparés de la géopo. Abonnement par adresse, double opt-in, aucune adresse visible des autres visiteurs (repris tel quel de la géopo).
- **Synthèse de la semaine des visiteurs : forme de la géopo, thèmes éco, « Bonnes nouvelles » gardées** (MOH, 05/12) ; pas de texte modèle nommé. Toujours sans conseil ni objectif de cours.
- **Plus aucune mention de Gemini ni de l’IA à l’écran** (MOH, 05/12, comme la géopo) : le détail des erreurs va dans les journaux du Worker.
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
